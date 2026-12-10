-- Pruebas de las reglas de acceso por fila. Corren con: npx supabase test db
-- Crean sus propios usuarios dentro de una transacción que se revierte al final.
begin;
select plan(11);

-- Estas pruebas usan correos @prueba.test: se permite ese dominio solo dentro de la transacción.
insert into dominio_permitido (dominio) values ('prueba.test');

-- Tres usuarios: ana publica, beto solicita y ana acepta, carla es ajena.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@prueba.test'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@prueba.test'),
  ('00000000-0000-0000-0000-00000000000c', 'carla@prueba.test');
insert into perfil (id, nombre, programa, semestre) values
  ('00000000-0000-0000-0000-00000000000a', 'Ana', 'Ingeniería de Sistemas', 6),
  ('00000000-0000-0000-0000-00000000000b', 'Beto', 'Ingeniería Civil', 4),
  ('00000000-0000-0000-0000-00000000000c', 'Carla', 'Ingeniería Industrial', 8);
insert into contacto (perfil_id, correo) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@prueba.test'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@prueba.test'),
  ('00000000-0000-0000-0000-00000000000c', 'carla@prueba.test');
insert into oportunidad (id, creador, tipo, titulo, descripcion, modalidad) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000000a',
   'equipo', 'Equipo de prueba', 'Descripción', 'virtual');
insert into consentimiento (usuario_id, aviso_version) values
  ('00000000-0000-0000-0000-00000000000c', '0.1-borrador');

create function pg_temp.como(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- Beto solicita conexión.
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
insert into solicitud (solicitante, oportunidad_id, nombre_completo, correo_contacto, telefono, semestre, mensaje)
values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000f1',
        'Beto Prueba', 'beto@prueba.test', '300 123 4567', 4, 'Hola, me interesa mucho el equipo de Ana');

select is((select count(*)::int from contacto where perfil_id = '00000000-0000-0000-0000-00000000000a'), 0,
  'Sin solicitud aceptada, Beto no ve el correo de Ana');

select throws_ok(
  $$update solicitud set estado = 'aceptada' where solicitante = '00000000-0000-0000-0000-00000000000b'$$,
  'Solo el creador puede aceptar o rechazar', 'Beto no puede aceptar su propia solicitud');

select throws_ok(
  $$insert into oportunidad (creador, tipo, titulo, descripcion, modalidad)
    values ('00000000-0000-0000-0000-00000000000b', 'empresa', 'Práctica falsa', 'x', 'virtual')$$,
  '42501', null, 'Un estudiante no puede publicar oportunidades de empresa');

update oportunidad set titulo = 'Hackeado' where id = '00000000-0000-0000-0000-0000000000f1';
reset role;
select is((select titulo from oportunidad where id = '00000000-0000-0000-0000-0000000000f1'), 'Equipo de prueba',
  'Beto no puede editar la oportunidad de Ana');

-- Ana acepta.
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select lives_ok(
  $$update solicitud set estado = 'aceptada' where solicitante = '00000000-0000-0000-0000-00000000000b'$$,
  'Ana, como creadora, acepta la solicitud');
select is((select correo from contacto where perfil_id = '00000000-0000-0000-0000-00000000000b'), 'beto@prueba.test',
  'Tras aceptar, Ana ve el correo de Beto');
select throws_ok(
  $$update solicitud set estado = 'rechazada' where solicitante = '00000000-0000-0000-0000-00000000000b'$$,
  'La solicitud ya fue respondida', 'Una solicitud respondida no cambia de estado');

select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select is((select correo from contacto where perfil_id = '00000000-0000-0000-0000-00000000000a'), 'ana@prueba.test',
  'Tras aceptar, Beto ve el correo de Ana');

-- Carla no tiene conexiones.
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from contacto where perfil_id <> '00000000-0000-0000-0000-00000000000c'), 0,
  'Carla no ve ningún correo ajeno');
select is((select count(*)::int from solicitud), 0, 'Carla no ve solicitudes ajenas');

-- Eliminar la cuenta borra el perfil pero conserva la prueba de consentimiento.
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000c';
select is((select count(*)::int from consentimiento where usuario_id = '00000000-0000-0000-0000-00000000000c'), 1,
  'El consentimiento sobrevive a la eliminación de la cuenta (retención pendiente de Jurídica)');

select * from finish();
rollback;
