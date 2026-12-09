-- Pruebas del acceso con correo institucional y de las reglas por fila entre
-- dos usuarios reales al publicar, solicitar, aceptar y eliminar la cuenta.
-- Corren con: npx supabase test db  (todo se revierte al final)
begin;
select plan(40);

-- ---------------------------------------------------------------------------
-- 1. Solo correos @javeriana.edu.co (hook y trigger en auth.users)
-- ---------------------------------------------------------------------------
select is(hook_antes_de_crear_usuario('{"user":{"email":"ana@javeriana.edu.co"}}'), '{}'::jsonb,
  'El hook deja pasar un correo @javeriana.edu.co');
select is(hook_antes_de_crear_usuario('{"user":{"email":"ana@gmail.com"}}') -> 'error' ->> 'http_code', '403',
  'El hook rechaza un correo de otro dominio con 403');
select is(hook_antes_de_crear_usuario('{"user":{"email":"ana@javeriana.edu.co.evil.com"}}') -> 'error' ->> 'http_code', '403',
  'El hook rechaza un dominio que solo empieza igual');
select is(hook_antes_de_crear_usuario('{"user":{}}') -> 'error' ->> 'http_code', '403',
  'El hook rechaza un usuario sin correo');

select throws_ok($$insert into auth.users (id, email) values (gen_random_uuid(), 'intruso@gmail.com')$$,
  '23514', null, 'El trigger impide crear un usuario con otro dominio, aunque sea con SQL o la API de administración');
select throws_ok($$insert into auth.users (id, email) values (gen_random_uuid(), 'x@estudiantes.javeriana.edu.co')$$,
  '23514', null, 'El trigger no acepta subdominios');
select lives_ok($$insert into auth.users (id, email) values (gen_random_uuid(), 'Mayusculas@JAVERIANA.EDU.CO')$$,
  'El dominio se compara sin importar mayúsculas');

-- Dos estudiantes reales (A publica, B solicita) y una tercera ajena (C).
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'a@javeriana.edu.co'),
  ('00000000-0000-0000-0000-0000000000b1', 'b@javeriana.edu.co'),
  ('00000000-0000-0000-0000-0000000000c1', 'c@javeriana.edu.co');

select throws_ok($$update auth.users set email = 'a@gmail.com' where id = '00000000-0000-0000-0000-0000000000a1'$$,
  '23514', null, 'Tampoco se puede cambiar el correo a otro dominio');

-- ---------------------------------------------------------------------------
-- 2. Límite de intentos
-- ---------------------------------------------------------------------------
select is((select bool_and(registrar_intento_acceso('limite@javeriana.edu.co', '10.0.0.1')) from generate_series(1, 5)), true,
  'Los primeros 5 intentos por correo se permiten');
select is(registrar_intento_acceso('LIMITE@javeriana.edu.co', '10.0.0.2'), false,
  'El sexto intento en 15 minutos se bloquea (sin importar mayúsculas)');
select is(registrar_intento_acceso('otro@javeriana.edu.co', '10.0.0.2'), true,
  'El límite es por correo: otro correo sí puede');
select is((select count(*)::int from intento_acceso where huella like '%@%'), 0,
  'Los intentos guardan una huella, no el correo en claro');

create function pg_temp.como(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

set local role anon;
select throws_ok($$select registrar_intento_acceso('x@javeriana.edu.co')$$, '42501', null,
  'Un visitante anónimo no puede llamar el contador de intentos');
reset role;
select pg_temp.como('00000000-0000-0000-0000-0000000000b1');
select throws_ok($$select registrar_intento_acceso('x@javeriana.edu.co')$$, '42501', null,
  'Un usuario autenticado tampoco (solo el servidor con la llave de servicio)');
select is((select count(*)::int from dominio_permitido), 0, 'Los usuarios no leen la tabla de dominios');
select is((select count(*)::int from intento_acceso), 0, 'Los usuarios no leen los intentos');
reset role;

-- ---------------------------------------------------------------------------
-- 3. Registro: cada quien crea solo su perfil, su contacto y su consentimiento
-- ---------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
insert into consentimiento (usuario_id, aviso_version) values ('00000000-0000-0000-0000-0000000000a1', '0.1-borrador');
insert into perfil (id, nombre, programa, semestre) values ('00000000-0000-0000-0000-0000000000a1', 'Ana', 'Ingeniería de Sistemas', 6);
insert into contacto (perfil_id, correo) values ('00000000-0000-0000-0000-0000000000a1', 'a@javeriana.edu.co');

select pg_temp.como('00000000-0000-0000-0000-0000000000b1');
select throws_ok($$insert into perfil (id, nombre, programa, semestre) values ('00000000-0000-0000-0000-0000000000c1', 'Falsa', 'Ingeniería Civil', 2)$$,
  '42501', null, 'B no puede crear el perfil de C');
select throws_ok($$insert into consentimiento (usuario_id, aviso_version) values ('00000000-0000-0000-0000-0000000000a1', '0.1-borrador')$$,
  '42501', null, 'B no puede registrar consentimiento a nombre de A');
insert into consentimiento (usuario_id, aviso_version) values ('00000000-0000-0000-0000-0000000000b1', '0.1-borrador');
insert into perfil (id, nombre, programa, semestre) values ('00000000-0000-0000-0000-0000000000b1', 'Beto', 'Ingeniería Civil', 4);
insert into contacto (perfil_id, correo) values ('00000000-0000-0000-0000-0000000000b1', 'b@javeriana.edu.co');
select is((select count(*)::int from consentimiento), 1, 'B solo ve su propio consentimiento');
update perfil set nombre = 'Hackeado' where id = '00000000-0000-0000-0000-0000000000a1';
reset role;
select is((select nombre from perfil where id = '00000000-0000-0000-0000-0000000000a1'), 'Ana', 'B no puede editar el perfil de A');

insert into perfil (id, nombre, programa, semestre) values ('00000000-0000-0000-0000-0000000000c1', 'Carla', 'Ingeniería Industrial', 8);
insert into contacto (perfil_id, correo) values ('00000000-0000-0000-0000-0000000000c1', 'c@javeriana.edu.co');

-- ---------------------------------------------------------------------------
-- 4. Publicar (A está autorizada; ver publicadores.test.sql)
-- ---------------------------------------------------------------------------
insert into publicador (perfil_id, organizacion) values ('00000000-0000-0000-0000-0000000000a1', 'Grupo de prueba');
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
insert into oportunidad (id, creador, tipo, titulo, descripcion, modalidad) values
  ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000a1', 'proyecto', 'Proyecto de Ana', 'Descripción', 'virtual');

select pg_temp.como('00000000-0000-0000-0000-0000000000b1');
select throws_ok($$insert into oportunidad (creador, tipo, titulo, descripcion, modalidad)
  values ('00000000-0000-0000-0000-0000000000a1', 'equipo', 'Publicado por otro', 'x', 'virtual')$$,
  '42501', null, 'B no puede publicar a nombre de A');
select throws_ok($$insert into oportunidad_etiqueta (oportunidad_id, etiqueta_id, clase)
  values ('00000000-0000-0000-0000-0000000000f2', (select min(id) from etiqueta), 'interes')$$,
  '42501', null, 'B no puede agregar etiquetas a la publicación de A');
update oportunidad set estado = 'cerrada' where id = '00000000-0000-0000-0000-0000000000f2';
delete from oportunidad where id = '00000000-0000-0000-0000-0000000000f2';
reset role;
select is((select estado::text from oportunidad where id = '00000000-0000-0000-0000-0000000000f2'), 'abierta',
  'B no puede cerrar ni borrar la publicación de A');

-- ---------------------------------------------------------------------------
-- 5. Solicitar
-- ---------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-0000000000b1');
select throws_ok($$insert into solicitud (solicitante, oportunidad_id, nombre_completo, correo_contacto, telefono, semestre, mensaje) values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000f2', 'Nombre Prueba', 'x@prueba.test', '300 123 4567', 4, 'Quiero postularme a este proyecto')$$,
  '42501', null, 'B no puede enviar una solicitud a nombre de C');
select throws_ok($$insert into solicitud (solicitante, oportunidad_id, estado, nombre_completo, correo_contacto, telefono, semestre, mensaje) values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000f2', 'aceptada', 'Nombre Prueba', 'x@prueba.test', '300 123 4567', 4, 'Quiero postularme a este proyecto')$$,
  '42501', null, 'B no puede crear su solicitud ya aceptada');
insert into solicitud (id, solicitante, oportunidad_id, nombre_completo, correo_contacto, telefono, semestre, mensaje)
values ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000f2',
        'Beto Prueba', 'b@javeriana.edu.co', '300 123 4567', 4, 'Hola Ana, me interesa tu proyecto');

select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select throws_ok($$insert into solicitud (solicitante, oportunidad_id, nombre_completo, correo_contacto, telefono, semestre, mensaje) values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000f2', 'Nombre Prueba', 'x@prueba.test', '300 123 4567', 4, 'Quiero postularme a este proyecto')$$,
  '42501', null, 'A no puede solicitar su propia publicación');
select is((select mensaje from solicitud where id = '00000000-0000-0000-0000-0000000000e1'), 'Hola Ana, me interesa tu proyecto',
  'A, como creadora, ve la solicitud de B');

select pg_temp.como('00000000-0000-0000-0000-0000000000c1');
select is((select count(*)::int from solicitud where id = '00000000-0000-0000-0000-0000000000e1'), 0, 'C no ve la solicitud de B');
update solicitud set mensaje = 'Mensaje cambiado' where id = '00000000-0000-0000-0000-0000000000e1';

-- ---------------------------------------------------------------------------
-- 6. Aceptar
-- ---------------------------------------------------------------------------
update solicitud set estado = 'aceptada' where id = '00000000-0000-0000-0000-0000000000e1';
reset role;
select results_eq($$select estado::text, mensaje from solicitud where id = '00000000-0000-0000-0000-0000000000e1'$$,
  $$values ('pendiente', 'Hola Ana, me interesa tu proyecto')$$, 'C no puede aceptar ni modificar la solicitud de B');

select pg_temp.como('00000000-0000-0000-0000-0000000000b1');
select is((select count(*)::int from contacto where perfil_id = '00000000-0000-0000-0000-0000000000a1'), 0,
  'Antes de aceptar, B no ve el correo de A');
select throws_ok($$update solicitud set estado = 'aceptada' where id = '00000000-0000-0000-0000-0000000000e1'$$,
  'Solo el creador puede aceptar o rechazar', 'B no puede aceptarse a sí mismo');

select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select lives_ok($$update solicitud set estado = 'aceptada' where id = '00000000-0000-0000-0000-0000000000e1'$$,
  'A acepta la solicitud de B');
select is((select correo from contacto where perfil_id = '00000000-0000-0000-0000-0000000000b1'), 'b@javeriana.edu.co',
  'Tras aceptar, A ve el correo de B');
select pg_temp.como('00000000-0000-0000-0000-0000000000c1');
select is((select count(*)::int from contacto where perfil_id <> '00000000-0000-0000-0000-0000000000c1'), 0,
  'C sigue sin ver ningún correo ajeno');

-- ---------------------------------------------------------------------------
-- 7. Eliminar la cuenta
-- ---------------------------------------------------------------------------
-- C intenta borrar a A por todas las vías posibles.
delete from perfil where id = '00000000-0000-0000-0000-0000000000a1';
delete from contacto where perfil_id = '00000000-0000-0000-0000-0000000000a1';
select throws_ok($$delete from auth.users where id = '00000000-0000-0000-0000-0000000000a1'$$,
  '42501', null, 'C no puede borrar usuarios de Auth directamente');
reset role;
select is((select count(*)::int from perfil where id = '00000000-0000-0000-0000-0000000000a1'), 1,
  'C no puede borrar el perfil de A');

set local role anon;
select throws_ok($$select eliminar_mi_cuenta()$$, '42501', null, 'Sin sesión no se puede llamar eliminar_mi_cuenta');
reset role;

-- B elimina su propia cuenta: solo desaparece lo suyo.
select pg_temp.como('00000000-0000-0000-0000-0000000000b1');
select lives_ok($$select eliminar_mi_cuenta()$$, 'B elimina su propia cuenta');
reset role;
select results_eq(
  $$select (select count(*)::int from auth.users where id = '00000000-0000-0000-0000-0000000000b1'),
           (select count(*)::int from perfil where id = '00000000-0000-0000-0000-0000000000b1'),
           (select count(*)::int from solicitud where id = '00000000-0000-0000-0000-0000000000e1')$$,
  $$values (0, 0, 0)$$, 'Se borran el usuario, el perfil y las solicitudes de B');
select results_eq(
  $$select (select count(*)::int from auth.users where id in ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c1')),
           (select count(*)::int from oportunidad where id = '00000000-0000-0000-0000-0000000000f2')$$,
  $$values (2, 1)$$, 'Las cuentas y la publicación de A y C siguen intactas');

select * from finish();
rollback;
