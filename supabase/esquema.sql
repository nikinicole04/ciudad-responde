-- =====================================================================
-- Ciudad Responde · base de datos en Supabase
-- Cómo usarlo: Supabase → SQL Editor → New query → pegar TODO este archivo → Run.
-- Se puede volver a ejecutar sin perder datos.
--
-- Seguridad:
--  * El ciudadano NO lee las tablas directamente. Solo usa las funciones de abajo
--    (crear, ver sus casos con su teléfono, calificar, reabrir).
--  * El personal del municipio inicia sesión y debe estar en la tabla "personal".
-- =====================================================================

create table if not exists public.casos (
  numero          text primary key,
  tel_hash        text not null,
  datos           jsonb not null,
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now()
);
create index if not exists casos_tel_hash on public.casos (tel_hash);

create table if not exists public.fotos (
  id         text primary key,              -- "<numero>-reporte" o "<numero>-despues"
  numero     text not null references public.casos(numero) on delete cascade,
  data       text not null,                 -- imagen JPEG reducida (data URL), sin datos EXIF
  creado_en  timestamptz not null default now()
);

-- Correos del personal municipal autorizado a usar el panel del municipio.
create table if not exists public.personal (
  email   text primary key,
  nombre  text,
  rol     text not null default 'operador'
);

create sequence if not exists public.casos_seq;

alter table public.casos    enable row level security;
alter table public.fotos    enable row level security;
alter table public.personal enable row level security;

-- ¿La persona con sesión iniciada es personal del municipio?
create or replace function public.es_personal() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.personal p where lower(p.email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

drop policy if exists personal_casos on public.casos;
create policy personal_casos on public.casos for all to authenticated
  using (public.es_personal()) with check (public.es_personal());

drop policy if exists personal_fotos on public.fotos;
create policy personal_fotos on public.fotos for all to authenticated
  using (public.es_personal()) with check (public.es_personal());

drop policy if exists personal_lee_personal on public.personal;
create policy personal_lee_personal on public.personal for select to authenticated
  using (public.es_personal());

-- Cambios en vivo para el panel del municipio
do $$ begin
  alter publication supabase_realtime add table public.casos;
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- Funciones del ciudadano (no necesitan sesión)
-- ---------------------------------------------------------------------

create or replace function public.crear_caso(p_tel_hash text, p_datos jsonb, p_foto text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_num   text;
  v_ahora timestamptz := now();
  v_datos jsonb;
begin
  if p_tel_hash is null or length(p_tel_hash) < 16 then raise exception 'Teléfono no válido'; end if;
  if p_foto is not null and (length(p_foto) > 300000 or p_foto not like 'data:image/jpeg;base64,%') then
    raise exception 'La foto no es válida o es muy pesada';
  end if;
  if length(coalesce(p_datos ->> 'referencia', '')) < 4 then raise exception 'Falta la dirección'; end if;

  v_num := 'SA-' || to_char(v_ahora at time zone 'America/Guayaquil', 'YYYY') || '-' || lpad(nextval('public.casos_seq')::text, 4, '0');

  -- Solo se aceptan estos campos del ciudadano; el resto lo pone el servidor.
  v_datos := jsonb_build_object(
    'numero',      v_num,
    'categoria',   left(coalesce(p_datos ->> 'categoria', ''), 30),
    'descripcion', left(coalesce(p_datos ->> 'descripcion', ''), 600),
    'referencia',  left(p_datos ->> 'referencia', 160),
    'barrio',      left(coalesce(p_datos ->> 'barrio', ''), 40),
    'lat',         p_datos -> 'lat',
    'lon',         p_datos -> 'lon',
    'nombre',      left(coalesce(p_datos ->> 'nombre', ''), 60),
    'telFin',      left(coalesce(p_datos ->> 'telFin', ''), 3),
    'direccion',   left(coalesce(p_datos ->> 'direccion', ''), 60),
    'plazo',       least(greatest(coalesce((p_datos ->> 'plazo')::int, 10), 1), 60),
    'estado',      'Recibido',
    'prioridad',   'Normal',
    'recibidoEn',  v_ahora,
    'fotoReporte', p_foto is not null,
    'fotoDespues', false,
    'historial',   jsonb_build_array(jsonb_build_object('en', v_ahora, 'estado', 'Recibido', 'texto', 'Reporte recibido desde la app'))
  );

  insert into public.casos (numero, tel_hash, datos) values (v_num, p_tel_hash, v_datos);
  if p_foto is not null then
    insert into public.fotos (id, numero, data) values (v_num || '-reporte', v_num, p_foto);
  end if;
  return v_datos;
end $$;

create or replace function public.mis_casos(p_tel_hash text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(c.datos order by c.creado_en desc), '[]'::jsonb)
  from (select datos, creado_en from public.casos where tel_hash = p_tel_hash order by creado_en desc limit 50) c;
$$;

create or replace function public.ver_caso(p_numero text, p_tel_hash text)
returns jsonb language sql stable security definer set search_path = public as $$
  select c.datos || jsonb_build_object(
      'fotoReporteData', (select f.data from public.fotos f where f.id = c.numero || '-reporte'),
      'fotoDespuesData', (select f.data from public.fotos f where f.id = c.numero || '-despues'))
  from public.casos c
  where c.numero = upper(p_numero) and c.tel_hash = p_tel_hash;
$$;

create or replace function public.calificar_caso(p_numero text, p_tel_hash text, p_calificacion int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_ahora timestamptz := now(); v_datos jsonb;
begin
  if p_calificacion not between 1 and 5 then raise exception 'La calificación va de 1 a 5'; end if;
  update public.casos c set
    datos = c.datos || jsonb_build_object('estado', 'Cerrado', 'calificacion', p_calificacion, 'cerradoEn', v_ahora,
              'historial', coalesce(c.datos -> 'historial', '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
                 'en', v_ahora, 'estado', 'Cerrado', 'texto', 'El ciudadano calificó con ' || p_calificacion || ' de 5'))),
    actualizado_en = v_ahora
  where c.numero = upper(p_numero) and c.tel_hash = p_tel_hash and c.datos ->> 'estado' = 'Resuelto'
  returning datos into v_datos;
  if v_datos is null then raise exception 'Solo se puede calificar un caso resuelto'; end if;
  return v_datos;
end $$;

create or replace function public.reabrir_caso(p_numero text, p_tel_hash text, p_motivo text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_ahora timestamptz := now(); v_datos jsonb;
begin
  if length(trim(coalesce(p_motivo, ''))) < 5 then raise exception 'Cuéntanos qué sigue mal'; end if;
  update public.casos c set
    datos = c.datos || jsonb_build_object('estado', 'Asignado', 'resueltoEn', null, 'atencionEn', null, 'fotoDespues', false,
              'reaperturas', coalesce((c.datos ->> 'reaperturas')::int, 0) + 1,
              'historial', coalesce(c.datos -> 'historial', '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
                 'en', v_ahora, 'estado', 'Asignado', 'texto', 'El ciudadano reabrió: ' || left(trim(p_motivo), 300)))),
    actualizado_en = v_ahora
  where c.numero = upper(p_numero) and c.tel_hash = p_tel_hash and c.datos ->> 'estado' = 'Resuelto'
  returning datos into v_datos;
  if v_datos is null then raise exception 'Solo se puede reabrir un caso resuelto'; end if;
  delete from public.fotos where id = upper(p_numero) || '-despues';
  return v_datos;
end $$;

revoke all on function public.crear_caso(text, jsonb, text)        from public;
revoke all on function public.mis_casos(text)                      from public;
revoke all on function public.ver_caso(text, text)                 from public;
revoke all on function public.calificar_caso(text, text, int)      from public;
revoke all on function public.reabrir_caso(text, text, text)       from public;
grant execute on function public.crear_caso(text, jsonb, text)     to anon, authenticated;
grant execute on function public.mis_casos(text)                   to anon, authenticated;
grant execute on function public.ver_caso(text, text)              to anon, authenticated;
grant execute on function public.calificar_caso(text, text, int)   to anon, authenticated;
grant execute on function public.reabrir_caso(text, text, text)    to anon, authenticated;
grant execute on function public.es_personal()                     to authenticated;

-- ---------------------------------------------------------------------
-- PERSONAL DEL MUNICIPIO
-- 1) Supabase → Authentication → Users → Add user → Create new user (correo y contraseña, marca "Auto Confirm User").
-- 2) Agrega aquí ese mismo correo (cambia el ejemplo) y ejecuta solo esta línea:
-- insert into public.personal (email, nombre) values ('tu.correo@ejemplo.com', 'Tu nombre') on conflict do nothing;
-- ---------------------------------------------------------------------
