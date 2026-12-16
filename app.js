/*
 * Ciudad Responde — pantallas.
 *   #ciudadano (o sin #)  App del ciudadano: reportar, mis reportes, seguimiento, calificar, reabrir.
 *   #municipio            Panel del municipio (con inicio de sesión): bandeja, detalle con acciones, indicadores.
 * Los datos pasan por datos.js (Supabase o modo local).
 */
'use strict';
{
const API = window.CR_DATOS;
const CFG = window.CR_CONFIG || {};
const ZONA = 'America/Guayaquil';

// Catálogo del municipio: tema, dirección responsable y plazo en días hábiles.
const CATS = [
  { id: 'via', nombre: 'Vías y aceras', sub: 'Baches, aceras rotas', dir: 'Obras Públicas', plazo: 10, comp: true, ico: 'via' },
  { id: 'basura', nombre: 'Basura y limpieza', sub: 'Basura acumulada, falta de recolección', dir: 'Higiene', plazo: 2, comp: true, ico: 'basura' },
  { id: 'espacios', nombre: 'Espacios públicos', sub: 'Parques, juegos, áreas verdes', dir: 'Espacio Público', plazo: 15, comp: true, ico: 'arbol' },
  { id: 'control', nombre: 'Control municipal', sub: 'Comercio informal, ruido, construcciones', dir: 'Control', plazo: 10, comp: true, ico: 'escudo' },
  { id: 'alumbrado', nombre: 'Alumbrado público', sub: 'Luminarias apagadas, cables', dir: 'Empresa eléctrica distribuidora', plazo: 5, comp: false, emerg: true, ico: 'foco' },
];
const BARRIOS = ['Centro', 'La Floresta', 'San Juan', 'El Ejido', 'Las Acacias', 'Otro'];
const FERIADOS = new Set(['2026-12-25', '2027-01-01', '2027-02-08', '2027-02-09', '2027-03-26', '2027-05-01', '2027-05-24', '2027-08-10', '2027-10-09', '2027-11-02', '2027-11-03', '2027-12-25']);
const cat = (id) => CATS.find((c) => c.id === id) || { nombre: id || 'Reporte', dir: '—', plazo: 10, comp: true, ico: 'punto' };
const TXT = { Recibido: 'Recibido', Asignado: 'Asignado', EnAtencion: 'En atención', EnEspera: 'En espera', Resuelto: 'Resuelto', Cerrado: 'Cerrado', Derivado: 'Derivado', Rechazado: 'Rechazado' };
const ABIERTOS = ['Recibido', 'Asignado', 'EnAtencion', 'EnEspera'];

const ICO = {
  via: '<path d="M8 3L5 21M16 3l3 18M12 4v3M12 10v3M12 16v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  basura: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>',
  arbol: '<path d="M12 3l6 8h-3l4 5H5l4-5H6zM12 16v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>',
  escudo: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  foco: '<path d="M9 17h6M10 20.5h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>',
  camara: '<path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/>',
  galeria: '<rect x="3.5" y="4.5" width="17" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 17l5-5 4 4 3-3 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  mas: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  lista: '<path d="M9 6h11M9 12h11M9 18h11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="4.5" cy="6" r="1.5" fill="currentColor"/><circle cx="4.5" cy="12" r="1.5" fill="currentColor"/><circle cx="4.5" cy="18" r="1.5" fill="currentColor"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  gps: '<circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  atras: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  bandeja: '<path d="M3 13l3-8h12l3 8v6H3zM3 13h5l1 3h6l1-3h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  punto: '<circle cx="12" cy="12" r="5" fill="currentColor"/>',
};

/* ---------------- utilidades ---------------- */
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;           // solo íconos fijos de este archivo
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
const ico = (n, t = 24) => h('span', { 'aria-hidden': 'true', style: 'display:inline-flex', html: `<svg viewBox="0 0 24 24" width="${t}" height="${t}">${ICO[n] || ICO.punto}</svg>` });
const leer = (k) => { try { return localStorage.getItem('cr.' + k); } catch { return null; } };
const guardar = (k, v) => { try { v === null ? localStorage.removeItem('cr.' + k) : localStorage.setItem('cr.' + k, v); } catch { /* modo privado */ } };
const fFecha = new Intl.DateTimeFormat('es-EC', { timeZone: ZONA, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const fDia = new Intl.DateTimeFormat('es-EC', { timeZone: ZONA, weekday: 'long', day: 'numeric', month: 'long' });
const fecha = (iso) => (iso ? fFecha.format(new Date(iso)) : '');
const dia = (iso) => (iso ? fDia.format(new Date(iso)) : '');
function normalTel(t) { let d = (t || '').replace(/\D/g, ''); if (d.startsWith('593')) d = '0' + d.slice(3); if (d.length === 9 && d[0] === '9') d = '0' + d; return d; }
const telValido = (t) => { const d = normalTel(t); return d.length >= 9 && d.length <= 12; };
async function hashTel(t) {
  const txt = 'cr|' + normalTel(t);
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
function aviso(t) {
  document.querySelectorAll('.aviso').forEach((a) => a.remove());
  const a = h('div', { class: 'aviso', role: 'status' }, t);
  document.body.append(a);
  setTimeout(() => a.remove(), 3500);
}
const ymdLocal = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
/** Suma días hábiles (sin fines de semana ni feriados); vence a las 17:00 de Ecuador. */
function sumarHabiles(desde, dias) {
  let d = new Date(desde), n = 0;
  while (n < dias) {
    d = new Date(d.getTime() + 864e5);
    const ymd = ymdLocal(d), wd = new Date(ymd + 'T12:00:00Z').getUTCDay();
    if (wd !== 0 && wd !== 6 && !FERIADOS.has(ymd)) n++;
  }
  return new Date(ymdLocal(d) + 'T17:00:00-05:00').toISOString();
}
const vencido = (c) => ABIERTOS.includes(c.estado) && c.venceEn && new Date(c.venceEn) < new Date();

/* La foto se achica en el celular. Al redibujarla se pierden los datos EXIF (incluida la ubicación GPS de la foto). */
async function prepararFoto(file) {
  let img;
  try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('No se pudo leer la foto. Prueba con otra.')); i.src = URL.createObjectURL(file); }); }
  for (const [lado, cal] of [[1200, 0.65], [1000, 0.6], [800, 0.55], [640, 0.5]]) {
    const e = Math.min(1, lado / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * e); c.height = Math.round(img.height * e);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', cal);
    if (url.length < 280000) return url;
  }
  throw new Error('La foto es muy pesada. Prueba con otra.');
}

/* ---------------- estado ---------------- */
const S = {
  vista: 'inicio', numero: null, b: nuevoBorrador(), ultimo: null, enviando: false,
  mis: null, misError: null, caso: null, casoError: null, telHash: null,
  sesion: undefined, casos: [], casosListos: false, casosError: null, fotos: {},
  tab: 'porValidar', sel: null, muniVista: 'bandeja', pendiente: false, instalar: null,
};
function nuevoBorrador() { return { paso: 1, cat: null, foto: null, ref: '', barrio: '', lat: null, lon: null, desc: '', tel: leer('tel') || '', nombre: '', acepta: false }; }
const app = document.getElementById('app');
const modo = () => (location.hash === '#municipio' ? 'municipio' : 'ciudadano');

/* ---------------- render ---------------- */
// Si alguien está escribiendo, se espera a que termine antes de redibujar.
function pedirRender() {
  const a = document.activeElement;
  if (a && app.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { S.pendiente = true; return; }
  render();
}
app.addEventListener('focusout', () => setTimeout(() => { if (S.pendiente) { S.pendiente = false; pedirRender(); } }, 60));
let ultimaPantalla = '';
function render() {
  const m = modo();
  document.getElementById('modo-ciudadano').setAttribute('aria-current', m === 'ciudadano' ? 'page' : 'false');
  document.getElementById('modo-municipio').setAttribute('aria-current', m === 'municipio' ? 'page' : 'false');
  const c = m === 'municipio' ? vistaMunicipio() : vistaCiudadano();
  app.replaceChildren(...[c].flat().filter(Boolean));
  const p = [m, S.vista, S.b.paso, S.muniVista, S.sel || '', S.numero || ''].join('|');
  if (p !== ultimaPantalla) { ultimaPantalla = p; window.scrollTo(0, 0); }
}
const avisoModoLocal = () => API.modo === 'local'
  ? h('div', { class: 'nota ambar small' }, h('b', {}, 'Modo de prueba'), 'Los datos se guardan solo en este navegador. Para compartirlos entre celulares y computadoras, conecta Supabase en config.js.')
  : null;

/* ================= CIUDADANO ================= */
function vistaCiudadano() {
  const v = S.vista;
  const partes = v === 'reportar' ? pasoReporte() : v === 'listo' ? pantallaListo() : v === 'mis' ? misReportes() : v === 'caso' ? seguimiento() : inicio();
  return h('div', { class: 'cel' }, partes);
}
let sondeo = null;
function ir(vista, extra = {}) {
  clearInterval(sondeo); sondeo = null;
  Object.assign(S, { vista }, extra);
  if (vista === 'mis') cargarMis();
  if (vista === 'caso') { S.caso = null; S.casoError = null; cargarCaso(); sondeo = setInterval(() => cargarCaso(true), 15000); }
  render();
}
const volver = (accion, txt = 'Volver') => h('button', { class: 'btn link', type: 'button', onclick: accion, style: 'margin:-6px 0 6px -4px' }, ico('atras', 20), txt);

function inicio() {
  const esIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const verInstalar = !instalada && leer('instalar-oculto') !== '1' && (S.instalar || esIos);
  return [
    avisoModoLocal(),
    h('section', { class: 'hero' },
      h('h1', {}, '¿Viste un problema en tu barrio?'),
      h('p', {}, 'Repórtalo con una foto. Te decimos quién lo atiende y te avisamos cuando esté resuelto.'),
      h('div', { html: HERO_SVG })),
    h('button', { class: 'accion prin', type: 'button', onclick: () => { S.b = nuevoBorrador(); ir('reportar'); } },
      h('span', { class: 'ico' }, ico('mas', 26)), h('span', {}, h('b', {}, 'Reportar un problema'), h('small', {}, 'Toma un minuto'))),
    h('button', { class: 'accion', type: 'button', onclick: () => ir('mis') },
      h('span', { class: 'ico' }, ico('lista')), h('span', {}, h('b', {}, 'Mis reportes'), h('small', { class: 'soft' }, 'Mira en qué va cada caso'))),
    verInstalar && h('div', { class: 'card instalar' },
      h('img', { src: 'iconos/icono-192.png', alt: '' }),
      h('div', {}, h('b', {}, 'Instala la app'), h('br'), S.instalar ? 'Tenla en tu pantalla de inicio, como cualquier app.' : 'En Safari toca Compartir y luego "Agregar a inicio".'),
      S.instalar
        ? h('button', { class: 'btn chico', type: 'button', onclick: async () => { S.instalar.prompt(); await S.instalar.userChoice; S.instalar = null; render(); } }, 'Instalar')
        : h('button', { class: 'btn link small', type: 'button', onclick: () => { guardar('instalar-oculto', '1'); render(); } }, 'Ocultar')),
  ];
}
const HERO_SVG = `<svg viewBox="0 0 400 150" aria-hidden="true">
  <rect x="0" y="92" width="400" height="58" fill="#163F87"/><rect x="0" y="88" width="400" height="8" fill="#9FB6DE"/>
  <g fill="#2B66CC"><rect x="18" y="30" width="62" height="58" rx="3"/><rect x="92" y="10" width="48" height="78" rx="3"/><rect x="290" y="22" width="56" height="66" rx="3"/><rect x="352" y="44" width="40" height="44" rx="3"/></g>
  <g fill="#5C8DE0"><rect x="28" y="42" width="10" height="10"/><rect x="48" y="42" width="10" height="10"/><rect x="28" y="62" width="10" height="10"/><rect x="102" y="22" width="9" height="9"/><rect x="121" y="22" width="9" height="9"/><rect x="102" y="42" width="9" height="9"/><rect x="300" y="34" width="10" height="10"/><rect x="320" y="34" width="10" height="10"/></g>
  <rect x="200" y="30" width="5" height="62" fill="#DDE6F5"/><path d="M203 32h22" stroke="#DDE6F5" stroke-width="4" stroke-linecap="round"/><circle cx="226" cy="38" r="6" fill="#FFD54A"/>
  <g stroke="#fff" stroke-width="4" stroke-dasharray="22 18" opacity=".55"><path d="M0 122h400"/></g>
  <ellipse cx="150" cy="128" rx="36" ry="9" fill="#0B2559"/><ellipse cx="150" cy="126" rx="28" ry="6" fill="#071A40"/>
  <g transform="translate(150 66)"><path d="M0-34a17 17 0 0 0-17 17C-17-4 0 14 0 14S17-4 17-17A17 17 0 0 0 0-34z" fill="#FF7A1A"/><circle cy="-17" r="6.5" fill="#fff"/></g>
  <g transform="translate(258 104)"><rect x="-20" y="-16" width="40" height="32" rx="6" fill="#fff"/><circle r="9" fill="none" stroke="#1E56B8" stroke-width="3"/><rect x="-8" y="-21" width="16" height="7" rx="2" fill="#fff"/></g></svg>`;

function encabezado(n, titulo) {
  return [
    volver(() => { if (n === 1) ir('inicio'); else { S.b.paso--; render(); } }, n === 1 ? 'Inicio' : 'Atrás'),
    h('div', { class: 'prog', 'aria-hidden': 'true' }, [1, 2, 3, 4].map((i) => h('i', { class: i <= n ? 'on' : '' }))),
    h('div', { class: 'pasode' }, `Paso ${n} de 4`),
    h('h1', {}, titulo),
  ];
}
const pie = (...b) => h('div', { class: 'pie' }, h('div', { class: 'fila-btn' + (b.length > 1 ? ' dos' : '') }, b));

function pasoReporte() {
  const b = S.b;
  if (b.paso === 1) {
    const c = b.cat && cat(b.cat);
    return [...encabezado(1, '¿Qué tipo de problema es?'),
      c?.emerg && h('div', { class: 'nota roja', role: 'alert' }, h('b', {}, '¿Hay peligro ahora mismo?'), 'Si hay cables caídos, fuego o alguien en riesgo, llama al ', h('a', { href: 'tel:911' }, 'ECU 911'), '. Este reporte no reemplaza una emergencia.'),
      c && !c.comp && h('div', { class: 'nota azul' }, h('b', {}, 'Este tema lo atiende otra institución'), `Igual puedes reportarlo: lo enviamos a ${c.dir} y te contamos qué pasó.`),
      h('div', { class: 'opts', role: 'radiogroup' }, CATS.map((x) => h('button', {
        type: 'button', role: 'radio', 'aria-checked': String(b.cat === x.id), class: 'opt' + (b.cat === x.id ? ' on' : ''),
        onclick: () => { b.cat = x.id; render(); if (x.emerg || !x.comp) window.scrollTo({ top: 0, behavior: 'smooth' }); },
      }, h('span', { class: 'ico' }, ico(x.ico)), h('span', {}, h('b', {}, x.nombre), h('small', {}, x.sub))))),
      pie(h('button', { class: 'btn', type: 'button', disabled: !b.cat, onclick: () => { b.paso = 2; render(); } }, 'Continuar'))];
  }
  if (b.paso === 2) {
    const err = h('p', { class: 'nota roja', hidden: true, role: 'alert' });
    const elegir = async (ev) => {
      const f = ev.target.files && ev.target.files[0]; ev.target.value = ''; if (!f) return; err.hidden = true;
      try { b.foto = await prepararFoto(f); render(); } catch (e) { err.textContent = e.message; err.hidden = false; }
    };
    // "capture" abre la cámara trasera directamente en iPhone y Android; el otro botón abre la galería.
    const cam = h('input', { type: 'file', accept: 'image/*', capture: 'environment', class: 'oculto', tabindex: '-1', 'aria-hidden': 'true', onchange: elegir });
    const gal = h('input', { type: 'file', accept: 'image/*', class: 'oculto', tabindex: '-1', 'aria-hidden': 'true', onchange: elegir });
    return [...encabezado(2, 'Toma una foto del problema'),
      h('p', { class: 'soft' }, 'Una buena foto ayuda a que la cuadrilla llegue con lo necesario. Toma el daño de cerca y algo alrededor como referencia.'),
      b.foto ? h('div', { class: 'foto' }, h('img', { src: b.foto, alt: 'Foto del problema' }), h('span', {}, Math.round(b.foto.length * 0.75 / 1024) + ' KB'))
             : h('div', { class: 'foto-vacia' }, ico('camara', 42), h('div', {}, 'Aún no hay foto')),
      err, cam, gal,
      h('div', { class: 'fila-btn dos' },
        h('button', { class: 'btn sec', type: 'button', onclick: () => cam.click() }, ico('camara', 20), b.foto ? 'Otra foto' : 'Cámara'),
        h('button', { class: 'btn sec', type: 'button', onclick: () => gal.click() }, ico('galeria', 20), 'Galería')),
      h('p', { class: 'tiny soft', style: 'margin-top:10px' }, 'Antes de guardarla le quitamos a la foto la ubicación y los datos del celular.'),
      pie(h('button', { class: 'btn sec', type: 'button', onclick: () => { b.paso = 3; render(); } }, b.foto ? 'Saltar' : 'Seguir sin foto'),
          h('button', { class: 'btn', type: 'button', disabled: !b.foto, onclick: () => { b.paso = 3; render(); } }, 'Continuar'))];
  }
  if (b.paso === 3) {
    const sigue = h('button', { class: 'btn', type: 'button', disabled: b.ref.trim().length < 4, onclick: () => { b.paso = 4; render(); } }, 'Continuar');
    const gpsTxt = h('span', { class: 'small soft' }, b.lat !== null ? `GPS: ${b.lat.toFixed(5)}, ${b.lon.toFixed(5)}` : 'Opcional, ayuda a la cuadrilla a llegar.');
    const pedirGps = () => {
      if (!navigator.geolocation) { gpsTxt.textContent = 'Este navegador no da la ubicación.'; return; }
      gpsTxt.textContent = 'Buscando tu ubicación…';
      navigator.geolocation.getCurrentPosition(
        (p) => { b.lat = p.coords.latitude; b.lon = p.coords.longitude; gpsTxt.textContent = `GPS: ${b.lat.toFixed(5)}, ${b.lon.toFixed(5)} (± ${Math.round(p.coords.accuracy)} m)`; },
        (e) => { gpsTxt.textContent = e.code === 1 ? 'No diste permiso de ubicación. Con la dirección es suficiente.' : 'No logramos ubicarte. Con la dirección es suficiente.'; },
        { enableHighAccuracy: true, timeout: 15000 });
    };
    if (b.lat === null && !b.gpsPedido) { b.gpsPedido = true; setTimeout(pedirGps, 300); }
    return [...encabezado(3, '¿Dónde está?'),
      h('div', { class: 'card', style: 'display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap' },
        h('div', {}, h('b', {}, 'Ubicación GPS'), h('div', {}, gpsTxt)),
        h('button', { class: 'btn sec chico', type: 'button', onclick: pedirGps }, ico('gps', 18), 'Usar mi GPS')),
      h('label', { class: 'campo' }, h('span', {}, 'Calle o dirección'),
        h('input', { type: 'text', id: 'ref', maxlength: '160', value: b.ref, autocomplete: 'street-address', placeholder: 'Ej.: Av. Libertadores y Olmedo',
          oninput: (e) => { b.ref = e.target.value; sigue.disabled = b.ref.trim().length < 4; } }),
        h('small', {}, 'Agrega una referencia: frente a la escuela, junto al poste…')),
      h('label', { class: 'campo' }, h('span', {}, 'Barrio (opcional)'),
        h('select', { id: 'barrio', onchange: (e) => { b.barrio = e.target.value; } }, ['', ...BARRIOS].map((x) => h('option', { value: x, selected: b.barrio === x }, x || 'Elige tu barrio')))),
      pie(sigue)];
  }
  // Paso 4
  const err = h('p', { class: 'nota roja', hidden: true, role: 'alert' });
  const enviar = h('button', { class: 'btn', type: 'button' }, 'Enviar reporte');
  const validar = () => { enviar.disabled = S.enviando || !(telValido(b.tel) && b.acepta); };
  enviar.addEventListener('click', async () => {
    S.enviando = true; validar(); enviar.textContent = b.foto ? 'Subiendo foto…' : 'Enviando…'; err.hidden = true;
    try {
      guardar('tel', b.tel.trim());
      const c = cat(b.cat);
      const datos = { categoria: b.cat, descripcion: b.desc.trim(), referencia: b.ref.trim(), barrio: b.barrio, lat: b.lat, lon: b.lon,
        telFin: normalTel(b.tel).slice(-3), nombre: b.nombre.trim(), direccion: c.dir, plazo: c.plazo };
      S.ultimo = await API.crearCaso(await hashTel(b.tel), datos, b.foto);
      S.enviando = false; S.b = nuevoBorrador(); ir('listo');
    } catch (e) {
      S.enviando = false; enviar.textContent = 'Enviar reporte';
      err.textContent = e.message; err.hidden = false; validar();
    }
  });
  validar();
  const c = cat(b.cat);
  return [...encabezado(4, 'Cuéntanos un poco más'),
    h('div', { class: 'card small' }, h('div', { class: 'tiny soft' }, 'Tu reporte'), h('b', {}, c.nombre), h('div', { class: 'soft' }, b.foto ? 'Con foto' : 'Sin foto', ' · ', b.ref)),
    h('label', { class: 'campo' }, h('span', {}, '¿Qué pasa? (opcional)'),
      h('textarea', { id: 'desc', maxlength: '600', placeholder: 'Ej.: el bache tiene casi un metro y ya se cayó una moto.', oninput: (e) => { b.desc = e.target.value; } }, b.desc)),
    h('label', { class: 'campo' }, h('span', {}, 'Tu celular'),
      h('input', { type: 'tel', id: 'tel', inputmode: 'tel', autocomplete: 'tel', value: b.tel, placeholder: '099 123 4567', oninput: (e) => { b.tel = e.target.value; validar(); } }),
      h('small', {}, 'Con este número verás tus reportes. No lo mostramos a nadie.')),
    h('label', { class: 'campo' }, h('span', {}, 'Tu nombre (opcional)'),
      h('input', { type: 'text', id: 'nombre', maxlength: '60', autocomplete: 'given-name', value: b.nombre, oninput: (e) => { b.nombre = e.target.value; } })),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', id: 'acepta', checked: b.acepta, onchange: (e) => { b.acepta = e.target.checked; validar(); } }),
      h('span', {}, 'Acepto que el Municipio use mi número y la foto solo para atender este reporte y avisarme de su avance (Ley Orgánica de Protección de Datos Personales).')),
    err, pie(enviar)];
}

function pantallaListo() {
  const c = S.ultimo; if (!c) return inicio();
  const k = cat(c.categoria);
  return [h('section', { class: 'ok' },
      h('div', { class: 'sello' }, ico('check', 38)),
      h('h1', {}, '¡Recibimos tu reporte!'),
      h('div', { class: 'soft' }, 'Tu número de caso es'),
      h('div', { class: 'num' }, c.numero),
      h('p', { class: 'soft' }, k.comp ? `Lo revisará ${k.dir}. El plazo para atenderlo es de ${k.plazo} días hábiles desde que se asigna.` : `Lo enviaremos a ${k.dir} y te contaremos qué respondieron.`)),
    h('div', { class: 'fila-btn' },
      h('button', { class: 'btn', type: 'button', onclick: () => ir('caso', { numero: c.numero }) }, 'Ver el avance'),
      h('button', { class: 'btn sec', type: 'button', onclick: () => ir('inicio') }, 'Volver al inicio'))];
}

async function telActualHash() { const t = leer('tel'); return t ? hashTel(t) : null; }
async function cargarMis() {
  S.mis = null; S.misError = null;
  const hsh = await telActualHash(); if (!hsh) { render(); return; }
  try { S.mis = await API.misCasos(hsh); } catch (e) { S.misError = e.message; }
  if (S.vista === 'mis') render();
}
async function cargarCaso(silencioso) {
  const hsh = await telActualHash(); if (!hsh) { render(); return; }
  try { const c = await API.verCaso(S.numero, hsh); S.caso = c; S.casoError = c ? null : 'No encontramos un caso con ese número para este teléfono.'; }
  catch (e) { if (!silencioso) S.casoError = e.message; }
  if (S.vista === 'caso') pedirRender();
}
function formTelefono(alGuardar) {
  let v = '';
  const b = h('button', { class: 'btn', type: 'submit', disabled: true }, 'Continuar');
  return h('form', { class: 'card', onsubmit: (e) => { e.preventDefault(); guardar('tel', v.trim()); alGuardar(); } },
    h('label', { class: 'campo' }, h('span', {}, 'Tu celular'),
      h('input', { type: 'tel', id: 'tel-mis', inputmode: 'tel', autocomplete: 'tel', placeholder: '099 123 4567', oninput: (e) => { v = e.target.value; b.disabled = !telValido(v); } }),
      h('small', {}, 'El mismo número con el que reportaste.')), b);
}
function misReportes() {
  const tel = leer('tel');
  const cab = [volver(() => ir('inicio'), 'Inicio'), h('h1', {}, 'Mis reportes')];
  if (!tel) return [...cab, formTelefono(() => ir('mis'))];
  return [...cab,
    h('p', { class: 'small soft' }, 'Reportes hechos con el número terminado en ', normalTel(tel).slice(-3), '. ',
      h('button', { class: 'btn link small', type: 'button', onclick: () => { guardar('tel', null); ir('mis'); } }, 'Cambiar número')),
    S.misError ? h('div', { class: 'nota roja' }, S.misError) :
    !S.mis ? h('p', { class: 'soft' }, 'Buscando…') :
    S.mis.length === 0 ? h('div', { class: 'card vacio' }, h('p', {}, 'Aún no tienes reportes con este número.'), h('button', { class: 'btn', type: 'button', onclick: () => { S.b = nuevoBorrador(); ir('reportar'); } }, 'Reportar un problema')) :
    h('div', { class: 'lista' }, S.mis.map((c) => h('button', { class: 'item', type: 'button', onclick: () => ir('caso', { numero: c.numero }) },
      h('div', { class: 'f' }, h('span', { class: 'n' }, c.numero), chip(c)),
      h('b', {}, cat(c.categoria).nombre),
      h('div', { class: 'small soft' }, c.referencia, ' · ', fecha(c.recibidoEn)))))];
}
function chip(c) { return vencido(c) ? h('span', { class: 'est vencido' }, 'Vencido') : h('span', { class: 'est ' + c.estado }, TXT[c.estado] || c.estado); }

const MENSAJE = {
  Recibido: 'Recibimos tu reporte. La mesa de servicios lo está revisando.',
  Asignado: 'Ya está asignado al área responsable, que debe atenderlo dentro del plazo.',
  EnAtencion: 'Una cuadrilla está trabajando en tu reporte.',
  EnEspera: 'El trabajo está en pausa por un motivo justificado.',
  Resuelto: '¡Listo! El área marcó tu reporte como resuelto. Cuéntanos si quedó bien.',
  Cerrado: 'Caso cerrado. Gracias por ayudar a mejorar tu ciudad.',
  Derivado: 'Este tema lo atiende otra institución. Ya le enviamos tu reporte.',
  Rechazado: 'No pudimos procesar este reporte. Abajo verás el motivo.',
};
function seguimiento() {
  const cab = volver(() => ir('mis'), 'Mis reportes');
  if (!leer('tel')) return [cab, h('h1', {}, 'Caso ' + S.numero), h('p', { class: 'soft' }, 'Escribe el celular con el que reportaste.'), formTelefono(() => ir('caso', { numero: S.numero }))];
  if (S.casoError) return [cab, h('div', { class: 'nota roja' }, S.casoError)];
  const c = S.caso;
  if (!c) return [cab, h('p', { class: 'soft' }, 'Buscando el caso…')];
  const k = cat(c.categoria);
  const pasos = [['Recibido', c.recibidoEn], ['Asignado a ' + c.direccion, c.asignadoEn], ['En atención', c.atencionEn], ['Resuelto', c.resueltoEn], ['Cerrado', c.cerradoEn]];
  let cal = 0;
  const enviarCal = h('button', { class: 'btn', type: 'button', disabled: true, onclick: async () => {
    enviarCal.disabled = true;
    try { S.caso = { ...c, ...(await API.calificar(c.numero, await telActualHash(), cal)) }; aviso('¡Gracias por calificar!'); render(); }
    catch (e) { aviso(e.message); enviarCal.disabled = false; }
  } }, 'Enviar calificación');
  const estrellas = [1, 2, 3, 4, 5].map((n) => h('button', { type: 'button', 'aria-label': n + ' de 5', onclick: () => { cal = n; estrellas.forEach((s, i) => s.classList.toggle('on', i < n)); enviarCal.disabled = false; } }, '★'));
  let motivo = '';
  const reabrir = h('button', { class: 'btn sec', type: 'button', disabled: true, onclick: async () => {
    reabrir.disabled = true;
    try { S.caso = { ...(await API.reabrir(c.numero, await telActualHash(), motivo)), fotoReporteData: c.fotoReporteData }; aviso('Reabrimos tu caso.'); render(); }
    catch (e) { aviso(e.message); reabrir.disabled = false; }
  } }, 'Sigue el problema: reabrir');
  return [cab,
    h('div', { class: 'tiny soft' }, 'Caso ' + c.numero),
    h('h1', {}, k.nombre),
    h('div', { style: 'margin:4px 0 10px' }, chip(c)),
    h('div', { class: 'nota ' + (['Resuelto', 'Cerrado'].includes(c.estado) ? 'verde' : c.estado === 'EnEspera' ? 'ambar' : c.estado === 'Rechazado' ? 'roja' : 'azul') }, MENSAJE[c.estado] || '',
      c.motivo && ['EnEspera', 'Rechazado'].includes(c.estado) ? h('div', { style: 'margin-top:4px' }, h('b', { style: 'display:inline' }, 'Motivo: '), c.motivo) : null),
    h('div', { class: 'card' },
      h('p', { class: 'small' }, h('span', { class: 'soft' }, 'Lo atiende: '), h('b', {}, c.direccion)),
      c.venceEn && ABIERTOS.includes(c.estado) ? h('p', { class: 'small' }, h('span', { class: 'soft' }, vencido(c) ? 'Plazo vencido el ' : 'Plazo hasta el '), dia(c.venceEn)) : null,
      ['Derivado', 'Rechazado'].includes(c.estado) ? null : h('ol', { class: 'linea' }, pasos.map(([t, f]) => h('li', { class: f ? 'on' : '' }, h('span', { class: 'p' }), h('b', {}, t), f ? h('small', {}, fecha(f)) : null)))),
    (c.fotoReporteData || c.fotoDespuesData) && h('div', { class: 'card' }, h('h3', {}, 'Fotos'), h('div', { class: 'fotos' },
      c.fotoReporteData && h('figure', {}, h('img', { src: c.fotoReporteData, alt: 'Foto del reporte' }), h('figcaption', {}, 'Tu reporte')),
      c.fotoDespuesData && h('figure', {}, h('img', { src: c.fotoDespuesData, alt: 'Foto después del arreglo' }), h('figcaption', {}, 'Después del arreglo')))),
    c.calificacion ? h('p', { class: 'small soft' }, `Calificaste la atención con ${c.calificacion} de 5.`) : null,
    c.estado === 'Resuelto' && h('div', { class: 'card' }, h('h2', {}, '¿Quedó bien resuelto?'), h('p', { class: 'small soft' }, 'Tu calificación sirve para medir al área responsable.'), h('div', { class: 'estrellas' }, estrellas), enviarCal),
    c.estado === 'Resuelto' && h('details', { class: 'card' }, h('summary', { style: 'cursor:pointer;font-weight:600' }, '¿El problema sigue ahí?'),
      h('label', { class: 'campo', style: 'margin-top:12px' }, h('span', {}, 'Cuéntanos qué sigue mal'),
        h('textarea', { id: 'motivo-reabrir', maxlength: '300', oninput: (e) => { motivo = e.target.value; reabrir.disabled = motivo.trim().length < 5; } })), reabrir),
    h('p', { class: 'tiny soft' }, 'Reportado el ', fecha(c.recibidoEn), ' · ', c.referencia, ' · se actualiza solo')];
}

/* ================= MUNICIPIO ================= */
const TABS = [
  ['porValidar', 'Por validar', (c) => c.estado === 'Recibido'],
  ['enCurso', 'En curso', (c) => ['Asignado', 'EnAtencion', 'EnEspera'].includes(c.estado)],
  ['vencidos', 'Vencidos', vencido],
  ['resueltos', 'Resueltos', (c) => ['Resuelto', 'Cerrado'].includes(c.estado)],
  ['todos', 'Todos', () => true],
];
let dejarDeEscuchar = null;
async function revisarSesion() {
  try { S.sesion = await API.sesion(); } catch { S.sesion = null; }
  if (S.sesion?.autorizado && !dejarDeEscuchar) {
    dejarDeEscuchar = API.escucharCasos((lista) => { S.casos = lista; S.casosListos = true; S.casosError = null; if (modo() === 'municipio') pedirRender(); },
      (m) => { S.casosError = m; if (modo() === 'municipio') render(); });
  }
  if (modo() === 'municipio') render();
}
function vistaMunicipio() {
  const wrap = h('div', { class: 'ancho' });
  if (API.modo === 'local') wrap.append(h('div', { class: 'modo-local' }, avisoModoLocal()));
  if (S.sesion === undefined) { wrap.append(h('p', { class: 'soft' }, 'Cargando…')); return wrap; }
  if (!S.sesion) { wrap.append(login()); return wrap; }
  if (!S.sesion.autorizado) {
    wrap.append(h('div', { class: 'card login' }, h('h2', {}, 'Sin permiso'),
      h('p', {}, 'La cuenta ', h('b', {}, S.sesion.email), ' no está registrada como personal del municipio.'),
      h('p', { class: 'small soft' }, 'Pide al administrador que la agregue a la tabla "personal" en Supabase.'),
      h('button', { class: 'btn sec', type: 'button', onclick: salir }, 'Cerrar sesión')));
    return wrap;
  }
  wrap.append(h('div', { class: 'barra-sesion' },
    h('div', { class: 'tabs', role: 'tablist', style: 'margin:0' }, [['bandeja', 'Bandeja de casos'], ['indicadores', 'Indicadores']].map(([k, t]) =>
      h('button', { type: 'button', role: 'tab', 'aria-selected': String(S.muniVista === k), class: S.muniVista === k ? 'on' : '', onclick: () => { S.muniVista = k; render(); } }, t))),
    h('span', { class: 'small soft' }, S.sesion.email, ' · ', h('button', { class: 'btn link small', type: 'button', onclick: salir }, 'Salir'))));
  if (S.casosError) wrap.append(h('div', { class: 'nota roja' }, S.casosError));
  if (!S.casosListos) { wrap.append(h('p', { class: 'soft' }, 'Trayendo los casos…')); return wrap; }
  wrap.append(S.muniVista === 'indicadores' ? indicadores() : bandeja());
  return wrap;
}
async function salir() { await API.salir(); if (dejarDeEscuchar) { dejarDeEscuchar(); dejarDeEscuchar = null; } S.casos = []; S.casosListos = false; S.sel = null; revisarSesion(); }
function login() {
  let email = '', clave = '';
  const err = h('p', { class: 'nota roja', hidden: true, role: 'alert' });
  const b = h('button', { class: 'btn', type: 'submit' }, 'Entrar');
  return h('form', { class: 'card login', onsubmit: async (e) => {
      e.preventDefault(); b.disabled = true; err.hidden = true;
      try { await API.entrar(email.trim(), clave); await revisarSesion(); }
      catch (x) { err.textContent = x.message; err.hidden = false; b.disabled = false; }
    } },
    h('h2', {}, 'Panel del municipio'),
    h('p', { class: 'small soft' }, API.modo === 'local' ? 'En modo de prueba no hace falta contraseña: pulsa Entrar.' : 'Solo para el personal autorizado.'),
    API.modo === 'local' ? null : h('label', { class: 'campo' }, h('span', {}, 'Correo'), h('input', { type: 'email', id: 'email', autocomplete: 'username', required: true, oninput: (e) => { email = e.target.value; } })),
    API.modo === 'local' ? null : h('label', { class: 'campo' }, h('span', {}, 'Contraseña'), h('input', { type: 'password', id: 'clave', autocomplete: 'current-password', required: true, oninput: (e) => { clave = e.target.value; } })),
    err, b);
}

function bandeja() {
  const tab = TABS.find((t) => t[0] === S.tab) || TABS[0];
  const lista = S.casos.filter(tab[2]).sort((a, b) => (vencido(b) - vencido(a)) || b.recibidoEn.localeCompare(a.recibidoEn));
  const sel = S.casos.find((c) => c.numero === S.sel);
  const col1 = h('div', { class: 'col-lista' },
    h('div', { class: 'tabs' }, TABS.map(([k, t, f]) => h('button', { type: 'button', class: S.tab === k ? 'on' : '', onclick: () => { S.tab = k; render(); } }, t, h('span', {}, String(S.casos.filter(f).length))))),
    lista.length ? h('div', { class: 'lista' }, lista.map((c) => h('button', { type: 'button', class: 'item' + (c.numero === S.sel ? ' sel' : ''), onclick: () => { S.sel = c.numero; render(); } },
      h('div', { class: 'f' }, h('span', { class: 'n' }, c.numero), chip(c)),
      h('b', {}, cat(c.categoria).nombre),
      h('div', { class: 'small soft' }, c.referencia, c.barrio ? ' · ' + c.barrio : '', ' · ', fecha(c.recibidoEn)))))
    : vacioBandeja());
  const col2 = h('div', { class: 'col-det' }, sel ? detalle(sel) : h('div', { class: 'card vacio soft' }, ico('bandeja', 40), h('p', {}, 'Elige un caso de la lista para ver el detalle y atenderlo.')));
  return h('div', { class: 'muni' + (sel ? ' detalle-abierto' : '') }, col1, col2);
}
function vacioBandeja() {
  if (S.casos.length) return h('div', { class: 'card vacio soft' }, h('p', {}, 'No hay casos en esta pestaña.'));
  return h('div', { class: 'card vacio' }, ico('bandeja', 40), h('h3', {}, 'Todavía no hay reportes'),
    h('p', { class: 'soft small' }, 'Haz un reporte desde la vista Ciudadano (en tu celular) y aparecerá aquí al instante.'),
    h('button', { class: 'btn sec', type: 'button', onclick: cargarEjemplos }, 'Cargar 6 casos de ejemplo'));
}
async function cargarEjemplos(ev) {
  const btn = ev.currentTarget; btn.disabled = true; btn.textContent = 'Cargando…';
  const base = Date.now(), hd = (d) => new Date(base - d * 864e5).toISOString();
  const ej = [
    ['via', 'Av. Libertadores y Olmedo', 'Centro', 'Bache de casi un metro frente a la escuela.', 'Recibido', 0.2],
    ['basura', 'Calle Bolívar, junto al mercado', 'San Juan', 'Basura acumulada desde el lunes.', 'Asignado', 1.5],
    ['espacios', 'Parque La Floresta', 'La Floresta', 'Columpio roto en el área infantil.', 'EnAtencion', 4],
    ['control', 'Av. 10 de Agosto y Sucre', 'El Ejido', 'Comercio en la vereda impide pasar.', 'EnEspera', 6],
    ['via', 'Calle Rocafuerte 3-21', 'Las Acacias', 'Acera hundida, peligro para adultos mayores.', 'Cerrado', 12],
    ['alumbrado', 'Pasaje Los Pinos', 'San Juan', 'Tres luminarias apagadas.', 'Derivado', 3],
  ];
  try {
    const hEj = await hashTel('0990000000');
    for (const [k, ref, barrio, desc, estado, hace] of ej) {
      const c = cat(k);
      const nuevo = await API.crearCaso(hEj, { categoria: k, descripcion: desc, referencia: ref, barrio, lat: null, lon: null, telFin: '000', nombre: '', direccion: c.dir, plazo: c.plazo }, null);
      if (estado === 'Recibido') continue;
      const rec = hd(hace), asig = ['Asignado', 'EnAtencion', 'EnEspera', 'Cerrado'].includes(estado) ? hd(hace - 0.1) : null;
      await API.guardarCaso({ ...nuevo, ejemplo: true, estado, recibidoEn: rec, asignadoEn: asig, venceEn: asig ? sumarHabiles(asig, c.plazo) : null,
        atencionEn: ['EnAtencion', 'EnEspera', 'Cerrado'].includes(estado) ? hd(hace - 0.5) : null,
        resueltoEn: estado === 'Cerrado' ? hd(hace - 4) : null, cerradoEn: ['Cerrado', 'Derivado'].includes(estado) ? hd(hace - 4.5) : null,
        calificacion: estado === 'Cerrado' ? 5 : null, motivo: estado === 'EnEspera' ? 'Se espera operativo conjunto con la Policía.' : null,
        historial: [...nuevo.historial, { en: asig || rec, estado, texto: 'Caso de ejemplo' }] });
    }
    aviso('Se cargaron 6 casos de ejemplo (celular 0990000000).');
  } catch (e) { aviso(e.message); btn.disabled = false; btn.textContent = 'Cargar 6 casos de ejemplo'; }
}
function imgFoto(id, alt) {
  const img = h('img', { alt, loading: 'lazy' });
  const poner = (u) => { if (u) img.src = u; else img.closest('figure')?.remove(); };
  if (id in S.fotos) setTimeout(() => poner(S.fotos[id]), 0);
  else API.leerFoto(id).then((u) => { S.fotos[id] = u; poner(u); });
  return img;
}
function detalle(c) {
  const k = cat(c.categoria);
  const ahora = () => new Date().toISOString();
  const cambiar = async (cambios, texto) => {
    const nuevo = { ...c, ...cambios, historial: [...(c.historial || []), { en: ahora(), estado: cambios.estado || c.estado, texto }] };
    await API.guardarCaso(nuevo);
  };
  let ocupado = false;
  const accion = (txt, cls, fn) => {
    const b = h('button', { class: 'btn ' + (cls || ''), type: 'button', onclick: async () => {
      if (ocupado) return; ocupado = true; b.disabled = true;
      try { await fn(); } catch (e) { aviso(e.message || 'No se pudo guardar.'); } finally { ocupado = false; b.disabled = false; }
    } }, txt);
    return b;
  };
  let motivo = '', prioridad = c.prioridad || 'Normal';
  const campoMotivo = (ph) => h('label', { class: 'campo', style: 'grid-column:1/-1;margin:0' }, h('span', { class: 'small' }, 'Motivo (lo verá el ciudadano)'),
    h('input', { type: 'text', id: 'motivo-' + c.numero, maxlength: '160', placeholder: ph, oninput: (e) => { motivo = e.target.value; } }));
  const pideMotivo = () => { if (motivo.trim().length < 4) throw new Error('Escribe el motivo primero.'); return motivo.trim(); };
  const subir = h('input', { type: 'file', accept: 'image/*', class: 'oculto', tabindex: '-1', 'aria-hidden': 'true', onchange: async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      aviso('Subiendo foto…');
      const u = await prepararFoto(f), id = c.numero + '-despues';
      await API.subirFoto(id, c.numero, u); S.fotos[id] = u;
      await cambiar({ fotoDespues: true }, 'Se subió la foto del después');
      aviso('Foto del después guardada.');
    } catch (er) { aviso(er.message || 'No se pudo subir la foto.'); }
  } });
  let acciones = [];
  if (c.estado === 'Recibido') {
    acciones = [
      h('label', { class: 'campo', style: 'margin:0' }, h('span', { class: 'small' }, 'Prioridad'),
        h('select', { id: 'prio-' + c.numero, onchange: (e) => { prioridad = e.target.value; } }, ['Normal', 'Alta', 'Urgente'].map((p) => h('option', { selected: p === prioridad }, p)))),
      k.comp
        ? accion('Validar y asignar a ' + c.direccion, '', async () => { const a = ahora(); await cambiar({ estado: 'Asignado', prioridad, asignadoEn: a, venceEn: sumarHabiles(a, c.plazo || k.plazo) }, `Asignado a ${c.direccion} · prioridad ${prioridad}`); aviso('Caso asignado.'); })
        : accion('Derivar a ' + k.dir, '', async () => { await cambiar({ estado: 'Derivado', cerradoEn: ahora() }, 'Derivado a ' + k.dir); aviso('Caso derivado.'); }),
      campoMotivo('Ej.: está fuera del cantón'),
      accion('Rechazar', 'peligro', async () => { const m = pideMotivo(); await cambiar({ estado: 'Rechazado', motivo: m, cerradoEn: ahora() }, 'Rechazado: ' + m); aviso('Caso rechazado.'); }),
    ];
  } else if (c.estado === 'Asignado') {
    acciones = [accion('Iniciar atención (cuadrilla en camino)', '', async () => { await cambiar({ estado: 'EnAtencion', atencionEn: ahora() }, 'La cuadrilla inició la atención'); aviso('Atención iniciada.'); })];
  } else if (c.estado === 'EnAtencion') {
    acciones = [subir,
      h('button', { class: 'btn ' + (c.fotoDespues ? 'sec' : ''), type: 'button', onclick: () => subir.click() }, ico('camara', 20), c.fotoDespues ? 'Cambiar foto del después' : 'Subir foto del después'),
      accion('Marcar como resuelto', c.fotoDespues ? '' : 'sec', async () => {
        if (!c.fotoDespues) throw new Error('Para resolver hace falta la foto del después.');
        await cambiar({ estado: 'Resuelto', resueltoEn: ahora() }, 'Resuelto con evidencia fotográfica'); aviso('Caso resuelto: el ciudadano ya lo ve.');
      }),
      campoMotivo('Ej.: se espera material'),
      accion('Poner en espera', 'sec', async () => { const m = pideMotivo(); await cambiar({ estado: 'EnEspera', motivo: m }, 'En espera: ' + m); aviso('Caso en espera.'); })];
  } else if (c.estado === 'EnEspera') {
    acciones = [accion('Reanudar atención', '', async () => { await cambiar({ estado: 'EnAtencion', motivo: null }, 'Se reanudó la atención'); aviso('Atención reanudada.'); })];
  } else if (c.estado === 'Resuelto') {
    acciones = [h('p', { class: 'small soft', style: 'grid-column:1/-1;margin:0' }, 'Esperando la calificación del ciudadano.'),
      accion('Cerrar sin calificación', 'sec', async () => { await cambiar({ estado: 'Cerrado', cerradoEn: ahora() }, 'Cerrado por el municipio'); aviso('Caso cerrado.'); })];
  }
  return h('div', {},
    h('button', { class: 'btn link solo-cel', type: 'button', onclick: () => { S.sel = null; render(); }, style: 'margin:-6px 0 4px -4px' }, ico('atras', 20), 'Volver a la bandeja'),
    h('div', { class: 'card' },
      h('div', { style: 'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center' }, h('span', { class: 'tiny soft' }, 'Caso ' + c.numero + (c.ejemplo ? ' · ejemplo' : '')), chip(c)),
      h('h2', { style: 'margin-top:6px' }, k.nombre),
      c.descripcion ? h('p', {}, c.descripcion) : h('p', { class: 'soft' }, 'Sin descripción.'),
      h('div', { class: 'datos' },
        h('div', {}, h('small', {}, 'Dónde'), c.referencia, c.barrio ? ' · ' + c.barrio : ''),
        h('div', {}, h('small', {}, 'Responsable'), c.direccion),
        h('div', {}, h('small', {}, 'Recibido'), fecha(c.recibidoEn)),
        h('div', {}, h('small', {}, 'Plazo'), c.venceEn ? dia(c.venceEn) : `${c.plazo || k.plazo} días hábiles al asignar`),
        h('div', {}, h('small', {}, 'Prioridad'), c.prioridad || 'Normal'),
        h('div', {}, h('small', {}, 'Ciudadano'), (c.nombre || 'Sin nombre') + ' · cel. ***' + (c.telFin || '')),
        c.lat != null ? h('div', {}, h('small', {}, 'GPS'), h('a', { href: `https://www.google.com/maps?q=${Number(c.lat)},${Number(c.lon)}`, target: '_blank', rel: 'noopener' }, 'Ver en el mapa')) : null),
      k.emerg && ABIERTOS.includes(c.estado) ? h('div', { class: 'nota roja small' }, 'Posible emergencia: si hay riesgo, coordinar con ECU 911.') : null,
      vencido(c) ? h('div', { class: 'nota roja small' }, h('b', {}, 'Plazo vencido'), 'Venció el ' + dia(c.venceEn) + '.') : null),
    (c.fotoReporte || c.fotoDespues) && h('div', { class: 'card' }, h('h3', {}, 'Fotos'), h('div', { class: 'fotos' },
      c.fotoReporte && h('figure', {}, imgFoto(c.numero + '-reporte', 'Foto del reporte'), h('figcaption', {}, 'Reporte del ciudadano')),
      c.fotoDespues && h('figure', {}, imgFoto(c.numero + '-despues', 'Foto del después'), h('figcaption', {}, 'Después')))),
    acciones.length ? h('div', { class: 'card' }, h('h3', {}, 'Acciones'), h('div', { class: 'acciones' }, acciones)) : null,
    c.calificacion ? h('div', { class: 'card' }, h('b', {}, 'Calificación del ciudadano: '), '★'.repeat(c.calificacion) + '☆'.repeat(5 - c.calificacion)) : null,
    h('div', { class: 'card' }, h('h3', {}, 'Historial'), h('ul', { class: 'hist' }, [...(c.historial || [])].reverse().map((x) =>
      h('li', {}, h('b', {}, TXT[x.estado] || x.estado), ' · ', x.texto, h('div', { class: 'tiny soft' }, fecha(x.en)))))));
}
function indicadores() {
  const cs = S.casos;
  if (!cs.length) return h('div', { class: 'card vacio' }, ico('bandeja', 40), h('h3', {}, 'Aún no hay datos'), h('p', { class: 'soft small' }, 'Los indicadores se llenan con los reportes.'));
  const abiertos = cs.filter((c) => ABIERTOS.includes(c.estado)).length;
  const venc = cs.filter(vencido).length;
  const resueltos = cs.filter((c) => c.resueltoEn);
  const aTiempo = resueltos.filter((c) => !c.venceEn || new Date(c.resueltoEn) <= new Date(c.venceEn)).length;
  const cals = cs.filter((c) => c.calificacion).map((c) => c.calificacion);
  const prom = cals.length ? cals.reduce((a, b) => a + b, 0) / cals.length : null;
  const porCat = CATS.map((k) => [k.nombre, cs.filter((c) => c.categoria === k.id).length]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
  const porEst = Object.keys(TXT).map((e) => [TXT[e], cs.filter((c) => c.estado === e).length]).filter((x) => x[1]);
  const max = Math.max(1, ...porCat.map((x) => x[1]), ...porEst.map((x) => x[1]));
  const barras = (arr) => h('div', { class: 'barras' }, arr.map(([t, n]) => h('div', { class: 'barra' }, h('div', { class: 't' }, h('span', {}, t), h('b', {}, String(n))), h('div', { class: 'b' }, h('i', { style: `width:${Math.round(n / max * 100)}%` })))));
  return h('div', {},
    h('h1', { style: 'margin-bottom:12px' }, resueltos.length ? `${Math.round(aTiempo / resueltos.length * 100)}% de los casos resueltos se atendieron a tiempo` : `${cs.length} reportes recibidos`),
    h('div', { class: 'kpis' },
      h('div', { class: 'kpi dest' }, h('b', {}, String(cs.length)), 'Reportes recibidos'),
      h('div', { class: 'kpi' }, h('b', {}, String(abiertos)), 'Abiertos'),
      h('div', { class: 'kpi' }, h('b', { style: venc ? 'color:var(--red)' : '' }, String(venc)), 'Vencidos'),
      h('div', { class: 'kpi' }, h('b', {}, String(resueltos.length)), 'Resueltos'),
      h('div', { class: 'kpi' }, h('b', {}, prom ? prom.toFixed(1) : '—'), 'Calificación promedio (de 5)')),
    h('div', { class: 'dos-col' },
      h('div', { class: 'card' }, h('h3', {}, 'Reportes por tema'), barras(porCat)),
      h('div', { class: 'card' }, h('h3', {}, 'Casos por estado'), barras(porEst))),
    h('p', { class: 'tiny soft' }, 'Se actualiza solo cuando llegan o cambian reportes.'));
}

/* ---------------- arranque ---------------- */
document.querySelector('.marca span').textContent = CFG.municipio || 'Municipio';
window.addEventListener('hashchange', () => { S.sel = null; if (modo() === 'municipio') revisarSesion(); render(); });
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.instalar = e; if (modo() === 'ciudadano' && S.vista === 'inicio') render(); });
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
render();
revisarSesion();
}
