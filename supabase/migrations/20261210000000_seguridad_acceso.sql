-- MatchIng · Migración 5: refuerzo del ingreso
--
--   * Correo más estricto en la base de datos (además de la validación en Next.js):
--     solo letras, números y . _ + - antes de la @, sin empezar ni terminar en punto,
--     sin «..» y con los largos máximos del estándar (64 antes de la @, 254 en total).
--   * Límite de intentos al escribir el código de 6 dígitos: 5 códigos equivocados
--     por correo en 15 minutos bloquean ese correo durante 15 minutos. Así nadie puede
--     probar el millón de combinaciones posibles (fuerza bruta). Se guarda solo la
--     huella (hash) del correo, nunca el correo en claro.

-- ---------------------------------------------------------------------------
-- Correo permitido (reemplaza la versión de la migración 2)
-- ---------------------------------------------------------------------------
create or replace function correo_permitido(correo text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    length(correo) <= 254
    and length(split_part(correo, '@', 1)) <= 64
    and lower(correo) ~ '^[a-z0-9]([a-z0-9._+-]*[a-z0-9])?@[a-z0-9.-]+$'
    and position('..' in correo) = 0
    and exists (select 1 from dominio_permitido d where d.dominio = lower(split_part(correo, '@', 2))),
    false);
$$;

-- ---------------------------------------------------------------------------
-- Intentos fallidos del código de 6 dígitos
-- ---------------------------------------------------------------------------
create table fallo_codigo (
  id      bigint generated always as identity primary key,
  huella  text not null,                   -- sha256 del correo en minúsculas
  creado  timestamptz not null default now()
);
create index on fallo_codigo (huella, creado);
alter table fallo_codigo enable row level security;
-- Sin políticas: solo las funciones de abajo la tocan.

create function huella_correo(correo text) returns text
language sql immutable set search_path = public, extensions as $$
  select encode(digest(lower(trim(correo)), 'sha256'), 'hex');
$$;

-- Verdadero si el correo ya acumuló 5 códigos equivocados en los últimos 15 minutos.
create function codigo_bloqueado(correo text) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select count(*) >= 5 from fallo_codigo
  where huella = huella_correo(correo) and creado > now() - interval '15 minutes';
$$;

-- Anota un código equivocado y devuelve cuántos intentos le quedan (0 = bloqueado).
create function registrar_fallo_codigo(correo text) returns integer
language plpgsql security definer set search_path = public, extensions as $$
declare
  fallos integer;
begin
  delete from fallo_codigo where creado < now() - interval '1 day';
  insert into fallo_codigo (huella) values (huella_correo(correo));
  select count(*) into fallos from fallo_codigo
  where huella = huella_correo(correo) and creado > now() - interval '15 minutes';
  return greatest(5 - fallos, 0);
end;
$$;

-- Al entrar bien se borran los fallos de ese correo.
create function limpiar_fallos_codigo(correo text) returns void
language sql security definer set search_path = public, extensions as $$
  delete from fallo_codigo where huella = huella_correo(correo);
$$;

-- Solo el servidor de Next.js (llave de servicio) las usa.
revoke execute on function huella_correo(text) from public, anon, authenticated;
revoke execute on function codigo_bloqueado(text) from public, anon, authenticated;
revoke execute on function registrar_fallo_codigo(text) from public, anon, authenticated;
revoke execute on function limpiar_fallos_codigo(text) from public, anon, authenticated;
grant execute on function huella_correo(text) to service_role;
grant execute on function codigo_bloqueado(text) to service_role;
grant execute on function registrar_fallo_codigo(text) to service_role;
grant execute on function limpiar_fallos_codigo(text) to service_role;
