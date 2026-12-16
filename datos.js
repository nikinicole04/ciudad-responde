/*
 * Ciudad Responde — acceso a datos.
 * Dos modos con las mismas funciones:
 *   - "supabase": datos en línea, compartidos entre todos los celulares y computadoras (config.js con URL y clave).
 *   - "local":    datos solo en este navegador (para probar sin servidor).
 * El ciudadano nunca lee la tabla de casos: usa funciones que piden su teléfono (ver supabase/esquema.sql).
 */
'use strict';
window.CR_DATOS = (() => {
  const cfg = window.CR_CONFIG || {};
  const usarSupabase = !!(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase);

  /** Errores de la base con un mensaje entendible. */
  const mensaje = (e) => {
    const m = (e && (e.message || e.error_description)) || '';
    if (/fetch|network|Failed/i.test(m)) return 'Sin conexión. Revisa tu internet e inténtalo otra vez.';
    if (/Invalid login/i.test(m)) return 'Correo o contraseña incorrectos.';
    return m || 'Algo salió mal. Inténtalo otra vez.';
  };
  const fallar = (e) => { throw new Error(mensaje(e)); };

  // ------------------------------------------------------------------ Supabase
  function crearSupabase() {
    const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
    const rpc = async (fn, args) => { const { data, error } = await sb.rpc(fn, args); if (error) fallar(error); return data; };

    return {
      modo: 'supabase',
      // Ciudadano
      crearCaso: (telHash, datos, foto) => rpc('crear_caso', { p_tel_hash: telHash, p_datos: datos, p_foto: foto || null }),
      misCasos: (telHash) => rpc('mis_casos', { p_tel_hash: telHash }),
      verCaso: (numero, telHash) => rpc('ver_caso', { p_numero: numero, p_tel_hash: telHash }),
      calificar: (numero, telHash, n) => rpc('calificar_caso', { p_numero: numero, p_tel_hash: telHash, p_calificacion: n }),
      reabrir: (numero, telHash, motivo) => rpc('reabrir_caso', { p_numero: numero, p_tel_hash: telHash, p_motivo: motivo }),

      // Personal del municipio
      async sesion() {
        const { data } = await sb.auth.getSession();
        const email = data.session?.user?.email;
        if (!email) return null;
        const { data: ok } = await sb.rpc('es_personal');
        return { email, autorizado: !!ok };
      },
      async entrar(email, clave) { const { error } = await sb.auth.signInWithPassword({ email, password: clave }); if (error) fallar(error); },
      async salir() { await sb.auth.signOut(); },
      escucharCasos(alCambiar, alError) {
        let vivo = true;
        const traer = async () => {
          const { data, error } = await sb.from('casos').select('datos').order('creado_en', { ascending: false }).limit(1000);
          if (!vivo) return;
          if (error) { alError(mensaje(error)); return; }
          alCambiar(data.map((r) => r.datos));
        };
        traer();
        // En vivo: cualquier cambio en la tabla vuelve a traer la lista. Si el canal falla, cada 20 s.
        const canal = sb.channel('casos-cambios')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'casos' }, () => traer())
          .subscribe();
        const reloj = setInterval(traer, 20000);
        return () => { vivo = false; clearInterval(reloj); sb.removeChannel(canal); };
      },
      async guardarCaso(c) {
        const { numero, fotoReporteData, fotoDespuesData, ...datos } = c;
        const { error } = await sb.from('casos').update({ datos, actualizado_en: new Date().toISOString() }).eq('numero', numero);
        if (error) fallar(error);
      },
      async subirFoto(id, numero, data) {
        const { error } = await sb.from('fotos').upsert({ id, numero, data });
        if (error) fallar(error);
      },
      async leerFoto(id) {
        const { data, error } = await sb.from('fotos').select('data').eq('id', id).maybeSingle();
        if (error) return null;
        return data?.data || null;
      },
    };
  }

  // ------------------------------------------------------------------ Local (este navegador)
  function crearLocal() {
    const K = 'cr.plataforma';
    const cargar = () => { try { return JSON.parse(localStorage.getItem(K)) || { seq: 0, casos: {}, fotos: {} }; } catch { return { seq: 0, casos: {}, fotos: {} }; } };
    let bd = cargar();
    const oyentes = new Set();
    const grabar = () => {
      try { localStorage.setItem(K, JSON.stringify(bd)); } catch { throw new Error('El navegador se quedó sin espacio para fotos. Borra datos de prueba.'); }
      oyentes.forEach((f) => f());
    };
    window.addEventListener('storage', (e) => { if (e.key === K) { bd = cargar(); oyentes.forEach((f) => f()); } });
    const copia = (x) => JSON.parse(JSON.stringify(x));
    const ahora = () => new Date().toISOString();
    const delCiudadano = (numero, telHash) => {
      const c = bd.casos[String(numero).toUpperCase()];
      if (!c || c.telHash !== telHash) throw new Error('No encontramos un caso con ese número para este teléfono.');
      return c;
    };
    const anotar = (d, estado, texto) => { d.historial = [...(d.historial || []), { en: ahora(), estado, texto }]; };

    return {
      modo: 'local',
      async crearCaso(telHash, datos, foto) {
        bd.seq += 1;
        const numero = 'SA-' + new Date().getFullYear() + '-' + String(bd.seq).padStart(4, '0');
        const d = { ...copia(datos), numero, estado: 'Recibido', prioridad: 'Normal', recibidoEn: ahora(), fotoReporte: !!foto, fotoDespues: false,
          historial: [{ en: ahora(), estado: 'Recibido', texto: 'Reporte recibido desde la app' }] };
        bd.casos[numero] = { telHash, datos: d };
        if (foto) bd.fotos[numero + '-reporte'] = foto;
        grabar();
        return copia(d);
      },
      async misCasos(telHash) {
        return Object.values(bd.casos).filter((c) => c.telHash === telHash).map((c) => copia(c.datos))
          .sort((a, b) => b.recibidoEn.localeCompare(a.recibidoEn));
      },
      async verCaso(numero, telHash) {
        try { const c = delCiudadano(numero, telHash); return { ...copia(c.datos), fotoReporteData: bd.fotos[c.datos.numero + '-reporte'] || null, fotoDespuesData: bd.fotos[c.datos.numero + '-despues'] || null }; }
        catch { return null; }
      },
      async calificar(numero, telHash, n) {
        const c = delCiudadano(numero, telHash);
        if (c.datos.estado !== 'Resuelto') throw new Error('Solo se puede calificar un caso resuelto');
        Object.assign(c.datos, { estado: 'Cerrado', calificacion: n, cerradoEn: ahora() });
        anotar(c.datos, 'Cerrado', `El ciudadano calificó con ${n} de 5`);
        grabar(); return copia(c.datos);
      },
      async reabrir(numero, telHash, motivo) {
        const c = delCiudadano(numero, telHash);
        if (c.datos.estado !== 'Resuelto') throw new Error('Solo se puede reabrir un caso resuelto');
        Object.assign(c.datos, { estado: 'Asignado', resueltoEn: null, atencionEn: null, fotoDespues: false, reaperturas: (c.datos.reaperturas || 0) + 1 });
        anotar(c.datos, 'Asignado', 'El ciudadano reabrió: ' + motivo.trim());
        delete bd.fotos[c.datos.numero + '-despues'];
        grabar(); return copia(c.datos);
      },
      async sesion() { return sessionStorage.getItem('cr.local.sesion') ? { email: 'modo local', autorizado: true } : null; },
      async entrar() { sessionStorage.setItem('cr.local.sesion', '1'); },
      async salir() { sessionStorage.removeItem('cr.local.sesion'); },
      escucharCasos(alCambiar) {
        const f = () => alCambiar(Object.values(bd.casos).map((c) => copia(c.datos)));
        oyentes.add(f); setTimeout(f, 0);
        return () => oyentes.delete(f);
      },
      async guardarCaso(c) {
        const { fotoReporteData, fotoDespuesData, ...datos } = c;
        if (!bd.casos[c.numero]) throw new Error('El caso ya no existe.');
        bd.casos[c.numero].datos = copia(datos); grabar();
      },
      async subirFoto(id, numero, data) { bd.fotos[id] = data; grabar(); },
      async leerFoto(id) { return bd.fotos[id] || null; },
    };
  }

  return usarSupabase ? crearSupabase() : crearLocal();
})();
