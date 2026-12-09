-- Roles, historial de postulaciones y de permisos, moderación y resumen.
-- Corre con: npx supabase test db
begin;
select plan(28);

insert into dominio_permitido (dominio) values ('prueba.test');

-- fac (administración general), pia (publicadora), est (estudiante), otro (ajeno).
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000e1', 'fac@prueba.test'),
  ('00000000-0000-0000-0000-0000000000e2', 'pia@prueba.test'),
  ('00000000-0000-0000-0000-0000000000e3', 'est@prueba.test'),
  ('00000000-0000-0000-0000-0000000000e4', 'otro@prueba.test');
insert into perfil (id, nombre, programa, semestre) values
  ('00000000-0000-0000-0000-0000000000e1', 'Facultad', 'Ingeniería de Sistemas', 9),
  ('00000000-0000-0000-0000-0000000000e2', 'Pía', 'Ingeniería Electrónica', 8),
  ('00000000-0000-0000-0000-0000000000e3', 'Esteban', 'Ingeniería Civil', 4),
  ('00000000-0000-0000-0000-0000000000e4', 'Otro', 'Ingeniería Industrial', 6);
insert into contacto (perfil_id, correo) values
  ('00000000-0000-0000-0000-0000000000e1', 'fac@prueba.test'),
  ('00000000-0000-0000-0000-0000000000e2', 'pia@prueba.test'),
  ('00000000-0000-0000-0000-0000000000e3', 'est@prueba.test'),
  ('00000000-0000-0000-0000-0000000000e4', 'otro@prueba.test');
insert into administrador (perfil_id, cargo) values ('00000000-0000-0000-0000-0000000000e1', 'Decanatura de Ingeniería');

create function pg_temp.como(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- ---------------------------------------------------------------------------
-- 1. Rol y permisos con historial
-- ---------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-0000000000e2');
select is(mi_rol(), 'estudiante', 'Sin permiso, Pía es estudiante');

select pg_temp.como('00000000-0000-0000-0000-0000000000e1');
select is(mi_rol(), 'admin', 'La Facultad tiene rol de administración');
select lives_ok($$select autorizar_publicador('pia@prueba.test', '{semillero}', 'Semillero de robótica')$$,
  'La administración da permiso a Pía');

select pg_temp.como('00000000-0000-0000-0000-0000000000e2');
select is(mi_rol(), 'publicador', 'Con permiso, Pía pasa a publicadora');
select results_eq($$select accion::text, actor::text, organizacion from historial_permiso$$,
  $$values ('autorizado', '00000000-0000-0000-0000-0000000000e1', 'Semillero de robótica')$$,
  'Pía ve en su historial quién la autorizó');
select is((select actor_nombre(h) from historial_permiso h limit 1), 'Administración (Decanatura de Ingeniería)',
  'Y lo ve como la administración, aunque no pueda leer su perfil');
select throws_ok($$insert into historial_permiso (perfil_id, accion, tipos, organizacion)
  values ('00000000-0000-0000-0000-0000000000e2', 'autorizado', '{empresa}', 'Falso')$$,
  '42501', null, 'Nadie escribe el historial a mano');

select pg_temp.como('00000000-0000-0000-0000-0000000000e3');
select is((select count(*)::int from historial_permiso), 0, 'Un estudiante no ve los permisos de otros');
select throws_ok($$select resumen_administracion()$$, '42501', null, 'Un estudiante no ve el resumen de la administración');

-- ---------------------------------------------------------------------------
-- 2. Historial de una postulación
-- ---------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-0000000000e2');
insert into oportunidad (id, creador, tipo, titulo, descripcion, modalidad, fecha_cierre)
  values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000e2', 'semillero',
          'Semillero de robótica', 'Descripción', 'presencial', current_date + 30);

select pg_temp.como('00000000-0000-0000-0000-0000000000e3');
insert into solicitud (id, solicitante, oportunidad_id, nombre_completo, correo_contacto, telefono, semestre, mensaje)
  values ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000e3', '00000000-0000-0000-0000-0000000000f1',
          'Esteban Pérez', 'est@prueba.test', '3001234567', 4, 'Me interesa mucho la robótica móvil y quiero aprender.');
select results_eq($$select estado_anterior::text, estado_nuevo::text, actor::text from historial_solicitud$$,
  $$values (null::text, 'pendiente', '00000000-0000-0000-0000-0000000000e3')$$,
  'Al postularse queda registrado quién la creó');

select pg_temp.como('00000000-0000-0000-0000-0000000000e2');
update solicitud set estado = 'aceptada' where id = '00000000-0000-0000-0000-0000000000f2';
select results_eq($$select estado_anterior::text, estado_nuevo::text, actor::text from historial_solicitud order by id$$,
  $$values (null::text, 'pendiente', '00000000-0000-0000-0000-0000000000e3'),
           ('pendiente', 'aceptada', '00000000-0000-0000-0000-0000000000e2')$$,
  'Quien publicó ve el historial completo, con quién aceptó');

update solicitud set mensaje = 'Me interesa mucho la robótica móvil, quiero aprender y aportar.' where id = '00000000-0000-0000-0000-0000000000f2';
select is((select count(*)::int from historial_solicitud), 2, 'Un cambio que no es de estado no llena el historial');

select pg_temp.como('00000000-0000-0000-0000-0000000000e3');
select is((select count(*)::int from historial_solicitud), 2, 'Quien se postuló ve su historial');

select pg_temp.como('00000000-0000-0000-0000-0000000000e4');
select is((select count(*)::int from historial_solicitud), 0, 'Una persona ajena no ve el historial');

select pg_temp.como('00000000-0000-0000-0000-0000000000e1');
select is((select count(*)::int from historial_solicitud where solicitud_id = '00000000-0000-0000-0000-0000000000f2'), 2,
  'La administración ve el historial para auditar');
select is((select count(*)::int from solicitud), 0, 'Pero no ve los datos de contacto de la postulación');

-- ---------------------------------------------------------------------------
-- 3. Moderación y resumen
-- ---------------------------------------------------------------------------
select lives_ok($$update oportunidad set estado = 'cerrada' where id = '00000000-0000-0000-0000-0000000000f1'$$,
  'La administración puede cerrar una convocatoria ajena');
select is((select estado::text from oportunidad where id = '00000000-0000-0000-0000-0000000000f1'), 'cerrada', 'Y queda cerrada');
-- Totales reales (la base local puede tener datos de prueba), calculados sin RLS.
reset role;
create temp table totales as
  select (select count(*)::int from publicador) as publicadores,
         (select count(*)::int from solicitud where estado = 'aceptada') as aceptadas;
grant select on totales to authenticated;
select pg_temp.como('00000000-0000-0000-0000-0000000000e1');
select is((resumen_administracion() ->> 'publicadores')::int, (select publicadores from totales), 'El resumen cuenta los publicadores');
select is((resumen_administracion() -> 'postulaciones' ->> 'aceptada')::int, (select aceptadas from totales), 'El resumen cuenta postulaciones por estado');

update oportunidad set estado = 'abierta' where id = '00000000-0000-0000-0000-0000000000f1';
select throws_ok($$insert into solicitud (solicitante, oportunidad_id, nombre_completo, correo_contacto, telefono, semestre, mensaje)
  values ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000f1', 'Facultad', 'fac@prueba.test', '3001234567', 9,
          'La administración no se postula a las convocatorias.')$$,
  '42501', null, 'La administración no se postula');

select pg_temp.como('00000000-0000-0000-0000-0000000000e4');
update oportunidad set estado = 'cerrada' where id = '00000000-0000-0000-0000-0000000000f1';
select is((select estado::text from oportunidad where id = '00000000-0000-0000-0000-0000000000f1'), 'abierta', 'Un estudiante no cierra convocatorias ajenas');

-- ---------------------------------------------------------------------------
-- 4. Quitar el permiso
-- ---------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-0000000000e1');
delete from publicador where perfil_id = '00000000-0000-0000-0000-0000000000e2';

select pg_temp.como('00000000-0000-0000-0000-0000000000e3');
select throws_ok($$select autorizar_perfil('00000000-0000-0000-0000-0000000000e3', '{equipo}', 'Yo mismo')$$,
  '42501', null, 'Un estudiante no se autoriza por id');
select pg_temp.como('00000000-0000-0000-0000-0000000000e1');
select lives_ok($$select autorizar_perfil('00000000-0000-0000-0000-0000000000e3', '{equipo}', 'Grupo de Civil')$$,
  'La administración aprueba una solicitud de permiso por id');
select pg_temp.como('00000000-0000-0000-0000-0000000000e3');
select is(mi_rol(), 'publicador', 'Y el estudiante pasa a publicador');

select pg_temp.como('00000000-0000-0000-0000-0000000000e2');
select is(mi_rol(), 'estudiante', 'Sin el permiso, Pía vuelve a ser estudiante');
select results_eq($$select accion::text from historial_permiso order by id$$,
  $$values ('autorizado'), ('revocado')$$, 'Y ve en su historial que se lo quitaron');
select throws_ok($$insert into oportunidad (creador, tipo, titulo, descripcion, modalidad)
  values ('00000000-0000-0000-0000-0000000000e2', 'semillero', 'Otro semillero', 'x', 'virtual')$$,
  '42501', null, 'Ya no puede publicar');

select * from finish();
rollback;
