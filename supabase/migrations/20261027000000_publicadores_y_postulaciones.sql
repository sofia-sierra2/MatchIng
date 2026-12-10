-- MatchIng · Migración 3: quién publica, oportunidades completas, postulaciones
-- y propuestas a la Facultad.
--
--   * Publicar ya no es para cualquiera: solo administradores y personas en
--     la tabla publicador, que gestionan el equipo y la Facultad (admins).
--   * La oportunidad guarda requisitos como lista, horario con días y horas,
--     fecha de inicio, lugar, a quién va dirigida y si pide hoja de vida.
--   * La solicitud pasa a ser una postulación: nombre completo, correo y
--     teléfono de contacto, semestre y motivo. Quien publica ve esos datos
--     desde que llega la postulación (el aviso 0.2-borrador lo explica).
--   * Hojas de vida en un bucket privado (solo PDF, máximo 5 MB).
--   * propuesta: temas o ideas que un estudiante le envía a la Facultad.

-- ---------------------------------------------------------------------------
-- Publicadores autorizados
-- ---------------------------------------------------------------------------
create table publicador (
  perfil_id     uuid primary key references perfil(id) on delete cascade,
  tipos         tipo_oportunidad[] not null default '{equipo,proyecto,semillero}' check (cardinality(tipos) > 0),
  organizacion  text not null check (char_length(organizacion) between 2 and 120),  -- p. ej. «Semillero de robótica»
  autorizado_por uuid references perfil(id) on delete set null,
  autorizado_en timestamptz not null default now()
);
alter table publicador enable row level security;

create function puede_publicar(t tipo_oportunidad) returns boolean
language sql stable security definer set search_path = public as $$
  select es_admin() or exists (select 1 from publicador where perfil_id = auth.uid() and t = any(tipos));
$$;

-- Cada quien sabe si está autorizado; los admins ven y gestionan a todos.
create policy publicador_lectura on publicador for select to authenticated
  using (perfil_id = auth.uid() or es_admin());
create policy publicador_admin on publicador for all to authenticated
  using (es_admin()) with check (es_admin() and autorizado_por = auth.uid());

-- Los admins autorizan por correo institucional (la tabla contacto es privada).
create function autorizar_publicador(correo text, tipos tipo_oportunidad[], organizacion text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  destino uuid;
begin
  if not es_admin() then
    raise exception 'Solo un administrador puede autorizar publicadores' using errcode = '42501';
  end if;
  select perfil_id into destino from contacto where lower(contacto.correo) = lower(trim(autorizar_publicador.correo));
  if destino is null then
    raise exception 'No hay ningún perfil con ese correo';
  end if;
  insert into publicador (perfil_id, tipos, organizacion, autorizado_por)
  values (destino, autorizar_publicador.tipos, trim(autorizar_publicador.organizacion), auth.uid())
  on conflict (perfil_id) do update
    set tipos = excluded.tipos, organizacion = excluded.organizacion,
        autorizado_por = excluded.autorizado_por, autorizado_en = now();
  return destino;
end;
$$;
revoke execute on function autorizar_publicador(text, tipo_oportunidad[], text) from public, anon;
grant execute on function autorizar_publicador(text, tipo_oportunidad[], text) to authenticated;

drop policy oportunidad_alta on oportunidad;
create policy oportunidad_alta on oportunidad for insert to authenticated
  with check (creador = auth.uid() and puede_publicar(tipo));

-- ---------------------------------------------------------------------------
-- Oportunidad con datos completos
-- ---------------------------------------------------------------------------
alter table oportunidad drop constraint oportunidad_requisitos_check;
alter table oportunidad alter column requisitos type text[]
  using (case when requisitos is null then '{}' else array[requisitos] end);
alter table oportunidad alter column requisitos set default '{}';
alter table oportunidad alter column requisitos set not null;
alter table oportunidad add constraint oportunidad_requisitos_check
  check (cardinality(requisitos) <= 20 and char_length(array_to_string(requisitos, '')) <= 2000);
alter table oportunidad drop constraint oportunidad_descripcion_check;
alter table oportunidad add constraint oportunidad_descripcion_check check (char_length(descripcion) <= 4000);

alter table oportunidad
  add column fecha_inicio   date,
  add column lugar          text check (char_length(lugar) <= 200),
  add column dirigida_a     text check (char_length(dirigida_a) <= 300),
  add column pide_hoja_vida boolean not null default false,
  add constraint oportunidad_fechas_check check (fecha_inicio is null or fecha_cierre is null or fecha_inicio <= fecha_cierre);

-- Horario preciso: bloques de día y hora. oportunidad_franja se sigue usando
-- para el match y la app la deriva de estos bloques.
create table oportunidad_horario (
  id             bigint generated always as identity primary key,
  oportunidad_id uuid not null references oportunidad(id) on delete cascade,
  dia            smallint not null check (dia between 1 and 7),  -- 1 = lunes
  hora_inicio    time not null,
  hora_fin       time not null,
  check (hora_inicio < hora_fin)
);
create index on oportunidad_horario (oportunidad_id);
alter table oportunidad_horario enable row level security;
create policy oportunidad_horario_lectura on oportunidad_horario for select to authenticated using (true);
create policy oportunidad_horario_escritura on oportunidad_horario for all to authenticated
  using (es_creador(oportunidad_id)) with check (es_creador(oportunidad_id));

-- ---------------------------------------------------------------------------
-- Postulación (la solicitud trae los datos de contacto)
-- ---------------------------------------------------------------------------
alter table solicitud
  add column nombre_completo text check (char_length(nombre_completo) between 3 and 120),
  add column correo_contacto text check (correo_contacto ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  add column telefono        text check (telefono ~ '^\+?[0-9 ]{7,20}$'),
  add column semestre        smallint check (semestre between 1 and 12),
  add column hoja_vida       text,  -- ruta en el bucket hojas-de-vida
  add constraint solicitud_postulacion_completa check (
    nombre_completo is not null and correo_contacto is not null and telefono is not null
    and semestre is not null and char_length(mensaje) >= 20);

-- La hoja de vida es obligatoria si la oportunidad la pide y debe estar en la
-- carpeta del propio solicitante.
create function validar_postulacion() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.hoja_vida is not null and split_part(new.hoja_vida, '/', 1) <> new.solicitante::text then
    raise exception 'La hoja de vida debe ser tuya';
  end if;
  if new.hoja_vida is null and exists (select 1 from oportunidad where id = new.oportunidad_id and pide_hoja_vida) then
    raise exception 'Esta oportunidad pide hoja de vida';
  end if;
  return new;
end;
$$;
create trigger solicitud_postulacion before insert on solicitud
for each row execute function validar_postulacion();

-- No se puede postular a una convocatoria cerrada o vencida.
drop policy solicitud_alta on solicitud;
create policy solicitud_alta on solicitud for insert to authenticated
  with check (solicitante = auth.uid() and estado = 'pendiente'
    and not es_creador(oportunidad_id)
    and exists (select 1 from oportunidad o where o.id = oportunidad_id and o.estado = 'abierta'
                and (o.fecha_cierre is null or o.fecha_cierre >= current_date)));

-- ---------------------------------------------------------------------------
-- Hojas de vida (Storage)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hojas-de-vida', 'hojas-de-vida', false, 5242880, array['application/pdf']);

-- Ruta: <id del usuario>/<id de la oportunidad>.pdf
create policy hoja_vida_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'hojas-de-vida' and (storage.foldername(name))[1] = auth.uid()::text);
create policy hoja_vida_reemplazar on storage.objects for update to authenticated
  using (bucket_id = 'hojas-de-vida' and (storage.foldername(name))[1] = auth.uid()::text);
create policy hoja_vida_borrar on storage.objects for delete to authenticated
  using (bucket_id = 'hojas-de-vida' and (storage.foldername(name))[1] = auth.uid()::text);
-- La lee su dueño y quien publicó la oportunidad a la que se postuló.
create policy hoja_vida_leer on storage.objects for select to authenticated
  using (bucket_id = 'hojas-de-vida' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.solicitud s where s.hoja_vida = name and public.es_creador(s.oportunidad_id))));

-- ---------------------------------------------------------------------------
-- Propuestas a la Facultad
-- ---------------------------------------------------------------------------
create type tipo_propuesta as enum ('tema', 'proyecto', 'publicar', 'otro');
create type estado_propuesta as enum ('nueva', 'en_revision', 'respondida', 'archivada');

create table propuesta (
  id      uuid primary key default gen_random_uuid(),
  autor   uuid references perfil(id) on delete set null,
  tipo    tipo_propuesta not null,
  titulo  text not null check (char_length(titulo) between 5 and 120),
  mensaje text not null check (char_length(mensaje) between 20 and 2000),
  estado  estado_propuesta not null default 'nueva',
  creada  timestamptz not null default now()
);
create index on propuesta (estado, creada desc);
alter table propuesta enable row level security;

create policy propuesta_alta on propuesta for insert to authenticated
  with check (autor = auth.uid() and estado = 'nueva');
create policy propuesta_lectura on propuesta for select to authenticated
  using (autor = auth.uid() or es_admin());
create policy propuesta_admin on propuesta for update to authenticated using (es_admin());
