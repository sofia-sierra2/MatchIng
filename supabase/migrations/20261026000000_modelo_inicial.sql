-- MatchIng · Migración 1: modelo de datos inicial (documento técnico, sección 6)
--
-- Cambios respecto al documento técnico v0.1:
--   * El consentimiento NO vive en perfil: tiene su propia tabla (consentimiento)
--     para poder borrar el perfil sin perder la prueba de autorización, si
--     Jurídica confirma que debe conservarse.
--   * El aviso de privacidad es contenido versionado (aviso_privacidad).
--   * El correo vive en la tabla contacto, que solo se puede leer tras una
--     solicitud aceptada (RF-10).
--   * Para el algoritmo de match (sección 7) la oportunidad guarda las franjas
--     que requiere, el programa objetivo y el rango de semestres.
--   * Los administradores se definen en una tabla aparte que ningún usuario
--     puede escribir.

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
create type visibilidad_perfil as enum ('visible', 'oculto');
create type tipo_oportunidad as enum ('equipo', 'proyecto', 'semillero', 'egresado', 'empresa', 'intercambio');
create type modalidad as enum ('presencial', 'virtual', 'hibrida');
create type estado_oportunidad as enum ('abierta', 'cerrada');
create type estado_solicitud as enum ('pendiente', 'aceptada', 'rechazada', 'cancelada');
create type estado_sugerencia as enum ('nueva', 'vista', 'descartada');
create type estado_reporte as enum ('abierto', 'en_revision', 'resuelto', 'descartado');
create type clase_etiqueta as enum ('interes', 'habilidad');
create type franja_horaria as enum ('manana', 'tarde', 'noche');
create type estado_aviso as enum ('borrador', 'vigente', 'retirado');

-- ---------------------------------------------------------------------------
-- Aviso de privacidad versionado y consentimiento
-- ---------------------------------------------------------------------------
create table aviso_privacidad (
  version     text primary key,                -- p. ej. '0.1-borrador'
  estado      estado_aviso not null default 'borrador',
  responsable text not null,                   -- quién figura como responsable (ruta A o B, pendiente)
  texto       text not null,
  creado      timestamptz not null default now()
);

-- Prueba de autorización (RF-02). Sin llave foránea hacia perfil a propósito:
-- al eliminar la cuenta, este registro mínimo puede sobrevivir. Cuánto tiempo
-- se conserva lo define Jurídica (tablas de retención documental).
create table consentimiento (
  id            bigint generated always as identity primary key,
  usuario_id    uuid not null,
  aviso_version text not null references aviso_privacidad(version),
  aceptado_en   timestamptz not null default now(),
  revocado_en   timestamptz
);
create index on consentimiento (usuario_id);

-- ---------------------------------------------------------------------------
-- Perfil y contacto
-- ---------------------------------------------------------------------------
create table perfil (
  id           uuid primary key references auth.users(id) on delete cascade,
  nombre       text not null check (char_length(nombre) between 2 and 80),
  programa     text not null,
  semestre     smallint not null check (semestre between 1 and 12),
  presentacion text check (char_length(presentacion) <= 500),
  visibilidad  visibilidad_perfil not null default 'visible',
  creado       timestamptz not null default now(),
  eliminado    timestamptz
);

create table contacto (
  perfil_id uuid primary key references perfil(id) on delete cascade,
  correo    text not null
);

create table administrador (
  perfil_id uuid primary key references perfil(id) on delete cascade
);

-- ---------------------------------------------------------------------------
-- Etiquetas (intereses y habilidades) y disponibilidad
-- ---------------------------------------------------------------------------
create table etiqueta (
  id     smallint generated always as identity primary key,
  nombre text not null unique
);

create table perfil_etiqueta (
  perfil_id   uuid not null references perfil(id) on delete cascade,
  etiqueta_id smallint not null references etiqueta(id) on delete cascade,
  clase       clase_etiqueta not null,
  primary key (perfil_id, etiqueta_id, clase)
);

create table disponibilidad (
  perfil_id uuid not null references perfil(id) on delete cascade,
  dia       smallint not null check (dia between 1 and 7),  -- 1 = lunes
  franja    franja_horaria not null,
  primary key (perfil_id, dia, franja)
);

-- ---------------------------------------------------------------------------
-- Oportunidades
-- ---------------------------------------------------------------------------
create table oportunidad (
  id                uuid primary key default gen_random_uuid(),
  creador           uuid not null references perfil(id) on delete cascade,
  tipo              tipo_oportunidad not null,
  titulo            text not null check (char_length(titulo) between 5 and 120),
  descripcion       text not null check (char_length(descripcion) <= 2000),
  requisitos        text check (char_length(requisitos) <= 1000),
  modalidad         modalidad not null,
  cupos             smallint check (cupos > 0),
  fecha_cierre      date,
  estado            estado_oportunidad not null default 'abierta',
  enlace_externo    text check (enlace_externo ~ '^https://'),
  programa_objetivo text,          -- null = abierta a todos los programas
  semestre_min      smallint check (semestre_min between 1 and 12),
  semestre_max      smallint check (semestre_max between 1 and 12),
  creado            timestamptz not null default now(),
  check (semestre_min is null or semestre_max is null or semestre_min <= semestre_max)
);
create index on oportunidad (estado, tipo);

create table oportunidad_etiqueta (
  oportunidad_id uuid not null references oportunidad(id) on delete cascade,
  etiqueta_id    smallint not null references etiqueta(id) on delete cascade,
  clase          clase_etiqueta not null,
  primary key (oportunidad_id, etiqueta_id, clase)
);

create table oportunidad_franja (
  oportunidad_id uuid not null references oportunidad(id) on delete cascade,
  dia            smallint not null check (dia between 1 and 7),
  franja         franja_horaria not null,
  primary key (oportunidad_id, dia, franja)
);

-- ---------------------------------------------------------------------------
-- Solicitudes, sugerencias, reportes y métricas
-- ---------------------------------------------------------------------------
create table solicitud (
  id             uuid primary key default gen_random_uuid(),
  solicitante    uuid not null references perfil(id) on delete cascade,
  oportunidad_id uuid not null references oportunidad(id) on delete cascade,
  mensaje        text check (char_length(mensaje) <= 1000),
  estado         estado_solicitud not null default 'pendiente',
  creada         timestamptz not null default now(),
  actualizada    timestamptz not null default now(),
  unique (solicitante, oportunidad_id)
);

create table sugerencia (
  perfil_id      uuid not null references perfil(id) on delete cascade,
  oportunidad_id uuid not null references oportunidad(id) on delete cascade,
  puntaje        smallint not null check (puntaje between 0 and 100),
  razones        text[] not null default '{}',
  estado         estado_sugerencia not null default 'nueva',
  actualizada    timestamptz not null default now(),
  primary key (perfil_id, oportunidad_id)
);

create table reporte (
  id            uuid primary key default gen_random_uuid(),
  autor         uuid references perfil(id) on delete set null,
  objetivo_tipo text not null check (objetivo_tipo in ('perfil', 'oportunidad')),
  objetivo_id   uuid not null,
  motivo        text not null check (char_length(motivo) <= 1000),
  estado        estado_reporte not null default 'abierto',
  creado        timestamptz not null default now()
);

-- Sin datos personales: solo tipo y fecha, para indicadores agregados.
create table evento_metrica (
  id    bigint generated always as identity primary key,
  tipo  text not null,
  fecha timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Funciones auxiliares para las reglas de acceso
-- ---------------------------------------------------------------------------
create function es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from administrador where perfil_id = auth.uid());
$$;

create function es_creador(op uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from oportunidad where id = op and creador = auth.uid());
$$;

-- Verdadero si hay una solicitud aceptada entre el usuario actual y "otro"
-- (en cualquier dirección). Es la única puerta al correo (RF-10).
create function conexion_aceptada(otro uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from solicitud s join oportunidad o on o.id = s.oportunidad_id
    where s.estado = 'aceptada'
      and ((s.solicitante = auth.uid() and o.creador = otro)
        or (s.solicitante = otro and o.creador = auth.uid()))
  );
$$;

-- Solo el creador puede aceptar o rechazar; el solicitante solo puede cancelar.
create function validar_cambio_solicitud() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.solicitante <> old.solicitante or new.oportunidad_id <> old.oportunidad_id then
    raise exception 'No se puede cambiar el solicitante ni la oportunidad';
  end if;
  if new.estado <> old.estado then
    if old.estado <> 'pendiente' then
      raise exception 'La solicitud ya fue respondida';
    end if;
    if new.estado in ('aceptada', 'rechazada') and not es_creador(old.oportunidad_id) then
      raise exception 'Solo el creador puede aceptar o rechazar';
    end if;
    if new.estado = 'cancelada' and old.solicitante <> auth.uid() then
      raise exception 'Solo el solicitante puede cancelar';
    end if;
  end if;
  new.actualizada := now();
  return new;
end;
$$;

create trigger solicitud_cambio before update on solicitud
for each row execute function validar_cambio_solicitud();

-- ---------------------------------------------------------------------------
-- Reglas de acceso por fila (RLS)
-- ---------------------------------------------------------------------------
alter table aviso_privacidad     enable row level security;
alter table consentimiento       enable row level security;
alter table perfil               enable row level security;
alter table contacto             enable row level security;
alter table administrador        enable row level security;
alter table etiqueta             enable row level security;
alter table perfil_etiqueta      enable row level security;
alter table disponibilidad       enable row level security;
alter table oportunidad          enable row level security;
alter table oportunidad_etiqueta enable row level security;
alter table oportunidad_franja   enable row level security;
alter table solicitud            enable row level security;
alter table sugerencia           enable row level security;
alter table reporte              enable row level security;
alter table evento_metrica       enable row level security;

-- Aviso: lectura pública (hay que poder leerlo antes de registrarse).
create policy aviso_lectura on aviso_privacidad for select using (true);

-- Consentimiento: cada quien ve y registra el suyo. Sin update ni delete desde
-- el cliente; la revocación se hará con una función cuando se defina el flujo.
create policy consentimiento_propio_lectura on consentimiento for select
  to authenticated using (usuario_id = auth.uid());
create policy consentimiento_propio_alta on consentimiento for insert
  to authenticated with check (usuario_id = auth.uid());

-- Perfil: visible para autenticados si es visible y no está eliminado; cada
-- quien edita solo el suyo.
create policy perfil_lectura on perfil for select to authenticated
  using (id = auth.uid() or (visibilidad = 'visible' and eliminado is null));
create policy perfil_alta on perfil for insert to authenticated
  with check (id = auth.uid());
create policy perfil_edicion on perfil for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy perfil_borrado on perfil for delete to authenticated
  using (id = auth.uid());

-- Contacto: el propio, o el de alguien con quien hay conexión aceptada.
create policy contacto_lectura on contacto for select to authenticated
  using (perfil_id = auth.uid() or conexion_aceptada(perfil_id));
create policy contacto_alta on contacto for insert to authenticated
  with check (perfil_id = auth.uid());
create policy contacto_edicion on contacto for update to authenticated
  using (perfil_id = auth.uid()) with check (perfil_id = auth.uid());

-- Administrador: cada quien puede saber si es admin; nadie escribe desde el cliente.
create policy admin_lectura on administrador for select to authenticated
  using (perfil_id = auth.uid());

-- Etiquetas: catálogo de solo lectura (lo gestiona el equipo).
create policy etiqueta_lectura on etiqueta for select to authenticated using (true);

-- Etiquetas y disponibilidad del perfil: se leen si el perfil se puede leer.
create policy perfil_etiqueta_lectura on perfil_etiqueta for select to authenticated
  using (exists (select 1 from perfil p where p.id = perfil_id));
create policy perfil_etiqueta_escritura on perfil_etiqueta for all to authenticated
  using (perfil_id = auth.uid()) with check (perfil_id = auth.uid());

create policy disponibilidad_lectura on disponibilidad for select to authenticated
  using (exists (select 1 from perfil p where p.id = perfil_id));
create policy disponibilidad_escritura on disponibilidad for all to authenticated
  using (perfil_id = auth.uid()) with check (perfil_id = auth.uid());

-- Oportunidades: todos los autenticados las leen; solo el creador las gestiona.
-- Las de egresados, empresas e intercambios solo las publica un admin (curaduría).
create policy oportunidad_lectura on oportunidad for select to authenticated using (true);
create policy oportunidad_alta on oportunidad for insert to authenticated
  with check (creador = auth.uid()
    and (tipo in ('equipo', 'proyecto', 'semillero') or es_admin()));
create policy oportunidad_edicion on oportunidad for update to authenticated
  using (creador = auth.uid()) with check (creador = auth.uid());
create policy oportunidad_borrado on oportunidad for delete to authenticated
  using (creador = auth.uid());

create policy oportunidad_etiqueta_lectura on oportunidad_etiqueta for select to authenticated using (true);
create policy oportunidad_etiqueta_escritura on oportunidad_etiqueta for all to authenticated
  using (es_creador(oportunidad_id)) with check (es_creador(oportunidad_id));

create policy oportunidad_franja_lectura on oportunidad_franja for select to authenticated using (true);
create policy oportunidad_franja_escritura on oportunidad_franja for all to authenticated
  using (es_creador(oportunidad_id)) with check (es_creador(oportunidad_id));

-- Solicitudes: las ven el solicitante y el creador de la oportunidad.
create policy solicitud_lectura on solicitud for select to authenticated
  using (solicitante = auth.uid() or es_creador(oportunidad_id));
create policy solicitud_alta on solicitud for insert to authenticated
  with check (solicitante = auth.uid() and estado = 'pendiente'
    and not es_creador(oportunidad_id)
    and exists (select 1 from oportunidad o where o.id = oportunidad_id and o.estado = 'abierta'));
create policy solicitud_edicion on solicitud for update to authenticated
  using (solicitante = auth.uid() or es_creador(oportunidad_id));

-- Sugerencias: cada quien ve y descarta las suyas.
create policy sugerencia_propia on sugerencia for all to authenticated
  using (perfil_id = auth.uid()) with check (perfil_id = auth.uid());

-- Reportes: cualquiera reporta; solo el admin los lee y gestiona.
create policy reporte_alta on reporte for insert to authenticated
  with check (autor = auth.uid());
create policy reporte_admin on reporte for select to authenticated using (es_admin());
create policy reporte_admin_edicion on reporte for update to authenticated using (es_admin());

-- Métricas: cualquiera registra eventos; solo el admin los lee.
create policy metrica_alta on evento_metrica for insert to authenticated with check (true);
create policy metrica_admin on evento_metrica for select to authenticated using (es_admin());
