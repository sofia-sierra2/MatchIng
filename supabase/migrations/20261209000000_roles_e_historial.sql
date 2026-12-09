-- MatchIng · Migración 4: roles con interfaces distintas e historial de cambios.
--
-- Tres roles, de mayor a menor alcance:
--   * Administración general (tabla administrador): la Facultad o Decanatura.
--     Da y quita permisos, lee propuestas, modera oportunidades y ve el resumen.
--   * Estudiante con permiso para publicar (tabla publicador): lo autoriza un
--     administrador para ciertos tipos y en nombre de una organización.
--   * Estudiante: explora, se postula y propone. No publica.
--
-- La base de datos es la que decide: la interfaz solo muestra lo que cada rol
-- puede hacer, pero aunque alguien se la salte, las reglas RLS lo impiden.
--
-- Historial: cada cambio de estado de una postulación y cada permiso dado,
-- cambiado o quitado queda registrado con quién lo hizo y cuándo. Nadie puede
-- escribir el historial a mano: solo los triggers.

-- ---------------------------------------------------------------------------
-- Rol de cada persona
-- ---------------------------------------------------------------------------
alter table administrador
  add column cargo text not null default 'Facultad de Ingeniería' check (char_length(cargo) between 2 and 120);

create function mi_rol() returns text
language sql stable security definer set search_path = public as $$
  select case
    when es_admin() then 'admin'
    when exists (select 1 from publicador where perfil_id = auth.uid()) then 'publicador'
    else 'estudiante'
  end;
$$;
revoke execute on function mi_rol() from public, anon;
grant execute on function mi_rol() to authenticated;

-- ---------------------------------------------------------------------------
-- Historial de postulaciones
-- ---------------------------------------------------------------------------
create table historial_solicitud (
  id              bigint generated always as identity primary key,
  solicitud_id    uuid not null references solicitud(id) on delete cascade,
  oportunidad_id  uuid not null references oportunidad(id) on delete cascade,
  actor           uuid references perfil(id) on delete set null,  -- null = sistema (p. ej. datos de prueba)
  estado_anterior estado_solicitud,                                -- null = la postulación se creó
  estado_nuevo    estado_solicitud not null,
  fecha           timestamptz not null default now()
);
create index on historial_solicitud (solicitud_id, fecha);
create index on historial_solicitud (fecha desc);

create function registrar_historial_solicitud() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.estado is distinct from old.estado then
    insert into historial_solicitud (solicitud_id, oportunidad_id, actor, estado_anterior, estado_nuevo)
    values (new.id, new.oportunidad_id, auth.uid(),
            case when tg_op = 'UPDATE' then old.estado end, new.estado);
  end if;
  return null;
end;
$$;

create trigger solicitud_historial after insert or update of estado on solicitud
for each row execute function registrar_historial_solicitud();

-- Lo ven quien se postuló, quien publicó la oportunidad y la administración.
create function puede_ver_solicitud(sol uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select es_admin() or exists (
    select 1 from solicitud s
    where s.id = sol and (s.solicitante = auth.uid() or es_creador(s.oportunidad_id))
  );
$$;

alter table historial_solicitud enable row level security;
create policy historial_solicitud_lectura on historial_solicitud for select to authenticated
  using (puede_ver_solicitud(solicitud_id));
-- Sin políticas de insert, update ni delete: solo escribe el trigger.

-- ---------------------------------------------------------------------------
-- Historial de permisos para publicar
-- ---------------------------------------------------------------------------
create type accion_permiso as enum ('autorizado', 'modificado', 'revocado');

create table historial_permiso (
  id           bigint generated always as identity primary key,
  perfil_id    uuid not null references perfil(id) on delete cascade,
  actor        uuid references perfil(id) on delete set null,
  accion       accion_permiso not null,
  tipos        tipo_oportunidad[] not null,
  organizacion text not null,
  fecha        timestamptz not null default now()
);
create index on historial_permiso (perfil_id, fecha desc);
create index on historial_permiso (fecha desc);

create function registrar_historial_permiso() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    -- Si se borra porque se eliminó la cuenta, no queda nada que registrar.
    if exists (select 1 from perfil where id = old.perfil_id) then
      insert into historial_permiso (perfil_id, actor, accion, tipos, organizacion)
      values (old.perfil_id, auth.uid(), 'revocado', old.tipos, old.organizacion);
    end if;
    return old;
  end if;
  insert into historial_permiso (perfil_id, actor, accion, tipos, organizacion)
  values (new.perfil_id, coalesce(auth.uid(), new.autorizado_por),
          case when tg_op = 'INSERT' then 'autorizado' else 'modificado' end::accion_permiso,
          new.tipos, new.organizacion);
  return new;
end;
$$;

create trigger publicador_historial after insert or update or delete on publicador
for each row execute function registrar_historial_permiso();

alter table historial_permiso enable row level security;
create policy historial_permiso_lectura on historial_permiso for select to authenticated
  using (perfil_id = auth.uid() or es_admin());

-- Aprobar una solicitud de permiso: la administración no ve el correo de quien
-- la pidió (contacto es privado), así que autoriza por el id del perfil.
create function autorizar_perfil(destino uuid, tipos tipo_oportunidad[], organizacion text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_admin() then
    raise exception 'Solo un administrador puede autorizar publicadores' using errcode = '42501';
  end if;
  if not exists (select 1 from perfil where id = destino and eliminado is null) then
    raise exception 'No hay ningún perfil con ese id';
  end if;
  insert into publicador (perfil_id, tipos, organizacion, autorizado_por)
  values (destino, autorizar_perfil.tipos, trim(autorizar_perfil.organizacion), auth.uid())
  on conflict (perfil_id) do update
    set tipos = excluded.tipos, organizacion = excluded.organizacion,
        autorizado_por = excluded.autorizado_por, autorizado_en = now();
end;
$$;
revoke execute on function autorizar_perfil(uuid, tipo_oportunidad[], text) from public, anon;
grant execute on function autorizar_perfil(uuid, tipo_oportunidad[], text) to authenticated;

-- ---------------------------------------------------------------------------
-- Nombre de quien hizo cada cambio
-- ---------------------------------------------------------------------------
-- Quien lee su historial no siempre puede leer el perfil del autor (p. ej. el de
-- la administración puede estar oculto). Estas columnas calculadas (PostgREST las
-- expone como `actor_nombre`) dan el nombre, o «Administración (cargo)» si el
-- cambio lo hizo la administración. Si la cuenta se eliminó, actor es null.
create function nombre_de_actor(actor uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select 'Administración (' || a.cargo || ')' from administrador a where a.perfil_id = actor),
    (select p.nombre from perfil p where p.id = actor and p.eliminado is null)
  );
$$;
revoke execute on function nombre_de_actor(uuid) from public, anon;

create function actor_nombre(h historial_solicitud) returns text
language sql stable security definer set search_path = public as $$ select nombre_de_actor(h.actor) $$;
create function actor_nombre(h historial_permiso) returns text
language sql stable security definer set search_path = public as $$ select nombre_de_actor(h.actor) $$;

-- ---------------------------------------------------------------------------
-- Moderación: la administración puede cerrar o reabrir cualquier convocatoria
-- ---------------------------------------------------------------------------
create policy oportunidad_moderacion on oportunidad for update to authenticated
  using (es_admin()) with check (es_admin());

-- La administración publica como Facultad y no se postula a convocatorias.
drop policy solicitud_alta on solicitud;
create policy solicitud_alta on solicitud for insert to authenticated
  with check (solicitante = auth.uid() and estado = 'pendiente'
    and not es_creador(oportunidad_id)
    and not es_admin()
    and exists (select 1 from oportunidad o where o.id = oportunidad_id and o.estado = 'abierta'
                and (o.fecha_cierre is null or o.fecha_cierre >= current_date)));

-- ---------------------------------------------------------------------------
-- Resumen para el panel de la administración (solo cifras, sin datos personales)
-- ---------------------------------------------------------------------------
create function resumen_administracion() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_admin() then
    raise exception 'Solo la administración puede ver el resumen' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'perfiles',              (select count(*) from perfil where eliminado is null),
    'publicadores',          (select count(*) from publicador),
    'oportunidades_abiertas',(select count(*) from oportunidad where estado = 'abierta' and (fecha_cierre is null or fecha_cierre >= current_date)),
    'oportunidades_cerradas',(select count(*) from oportunidad where not (estado = 'abierta' and (fecha_cierre is null or fecha_cierre >= current_date))),
    'postulaciones',         (select coalesce(jsonb_object_agg(estado, n), '{}') from (select estado, count(*) n from solicitud group by estado) x),
    'propuestas_nuevas',     (select count(*) from propuesta where estado = 'nueva'),
    'por_tipo',              (select coalesce(jsonb_object_agg(tipo, n), '{}') from (select tipo, count(*) n from oportunidad group by tipo) x),
    'postulaciones_por_oportunidad',
      (select coalesce(jsonb_object_agg(oportunidad_id, n), '{}') from (select oportunidad_id, count(*) n from solicitud group by oportunidad_id) x)
  );
end;
$$;
revoke execute on function resumen_administracion() from public, anon;
grant execute on function resumen_administracion() to authenticated;
