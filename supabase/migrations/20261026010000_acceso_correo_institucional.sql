-- MatchIng · Migración 2: acceso con correo institucional (RF-01)
--
--   * Solo se crean cuentas con correo @javeriana.edu.co. Se valida en la base
--     de datos con dos capas: el hook «before user created» de Supabase Auth
--     (devuelve un error legible al cliente) y un trigger en auth.users que
--     bloquea cualquier otra vía (API de administración, SQL directo).
--   * Límite de intentos para pedir el enlace, con huellas (hash) del correo y
--     de la IP: no se guarda el correo en claro.
--   * eliminar_mi_cuenta(): cada quien borra solo su propia cuenta (RF-14).
--
-- No modifica tablas ni reglas de la migración 1.

-- ---------------------------------------------------------------------------
-- Dominios permitidos
-- ---------------------------------------------------------------------------
-- En producción solo existe javeriana.edu.co. El dominio de los usuarios
-- falsos del demo (demo.matching.test) lo agrega supabase/seed.sql, que solo
-- corre en local.
create table dominio_permitido (
  dominio text primary key check (dominio = lower(dominio)),
  nota    text
);
alter table dominio_permitido enable row level security;
-- Sin políticas: ningún cliente (anon o authenticated) la lee ni la escribe.

insert into dominio_permitido (dominio, nota) values
  ('javeriana.edu.co', 'Correo institucional de la Pontificia Universidad Javeriana');

-- Verdadero si el correo tiene exactamente la forma usuario@dominio-permitido.
-- No acepta subdominios ni sufijos («x@javeriana.edu.co.otro.com»).
create function correo_permitido(correo text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    correo ~ '^[^@\s]+@[^@\s]+$'
    and exists (select 1 from dominio_permitido d where d.dominio = lower(split_part(correo, '@', 2))),
    false);
$$;

-- Capa 1: hook de Supabase Auth (config.toml → [auth.hook.before_user_created]).
create function hook_antes_de_crear_usuario(event jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if correo_permitido(event -> 'user' ->> 'email') then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object(
    'http_code', 403,
    'message', 'Solo se puede entrar con un correo @javeriana.edu.co'));
end;
$$;

grant execute on function hook_antes_de_crear_usuario(jsonb) to supabase_auth_admin;
revoke execute on function hook_antes_de_crear_usuario(jsonb) from public, anon, authenticated;
grant usage on schema public to supabase_auth_admin;

-- Capa 2: trigger en auth.users, también al cambiar el correo.
create function validar_correo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not correo_permitido(new.email) then
    raise exception 'Solo se permiten correos @javeriana.edu.co (recibido: %)', coalesce(new.email, 'sin correo')
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger validar_correo before insert or update of email on auth.users
for each row execute function public.validar_correo_usuario();

-- ---------------------------------------------------------------------------
-- Límite de intentos para pedir el enlace o el código
-- ---------------------------------------------------------------------------
create table intento_acceso (
  id          bigint generated always as identity primary key,
  huella      text not null,               -- sha256 del correo en minúsculas
  huella_ip   text,                        -- sha256 de la IP, si se conoce
  creado      timestamptz not null default now()
);
create index on intento_acceso (huella, creado);
create index on intento_acceso (huella_ip, creado);
alter table intento_acceso enable row level security;
-- Sin políticas: solo la función de abajo la toca.

-- Registra un intento y devuelve false si se superó el límite:
--   5 por correo y 20 por IP en 15 minutos.
-- Solo la llama el servidor de Next.js con la llave de servicio.
create function registrar_intento_acceso(correo text, ip text default null) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare
  h    text := encode(digest(lower(trim(correo)), 'sha256'), 'hex');
  h_ip text := case when ip is null or ip = '' then null else encode(digest(ip, 'sha256'), 'hex') end;
  desde timestamptz := now() - interval '15 minutes';
begin
  delete from intento_acceso where creado < now() - interval '1 day';
  if (select count(*) from intento_acceso where huella = h and creado > desde) >= 5
     or (h_ip is not null and (select count(*) from intento_acceso where huella_ip = h_ip and creado > desde) >= 20) then
    return false;
  end if;
  insert into intento_acceso (huella, huella_ip) values (h, h_ip);
  return true;
end;
$$;

revoke execute on function registrar_intento_acceso(text, text) from public, anon, authenticated;
grant execute on function registrar_intento_acceso(text, text) to service_role;

-- ---------------------------------------------------------------------------
-- Eliminar la cuenta propia (RF-14)
-- ---------------------------------------------------------------------------
-- Borra el usuario de Auth; el perfil, contacto, etiquetas, publicaciones y
-- solicitudes caen en cascada. El consentimiento se conserva (ver migración 1).
create function eliminar_mi_cuenta() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Sin sesión';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function eliminar_mi_cuenta() from public, anon;
grant execute on function eliminar_mi_cuenta() to authenticated;
