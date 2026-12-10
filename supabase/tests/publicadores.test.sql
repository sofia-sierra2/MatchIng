-- Publicar solo con autorización, postulaciones completas, hojas de vida y propuestas.
-- Corre con: npx supabase test db
begin;
select plan(23);

insert into dominio_permitido (dominio) values ('prueba.test');

-- admin (equipo/Facultad), pia (publicadora de semilleros), est (estudiante), otro (ajeno).
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000d1', 'admin@prueba.test'),
  ('00000000-0000-0000-0000-0000000000d2', 'pia@prueba.test'),
  ('00000000-0000-0000-0000-0000000000d3', 'est@prueba.test'),
  ('00000000-0000-0000-0000-0000000000d4', 'otro@prueba.test');
insert into perfil (id, nombre, programa, semestre) values
  ('00000000-0000-0000-0000-0000000000d1', 'Admin', 'Ingeniería de Sistemas', 9),
  ('00000000-0000-0000-0000-0000000000d2', 'Pía', 'Ingeniería Electrónica', 8),
  ('00000000-0000-0000-0000-0000000000d3', 'Esteban', 'Ingeniería Civil', 4),
  ('00000000-0000-0000-0000-0000000000d4', 'Otro', 'Ingeniería Industrial', 6);
insert into contacto (perfil_id, correo) values
  ('00000000-0000-0000-0000-0000000000d1', 'admin@prueba.test'),
  ('00000000-0000-0000-0000-0000000000d2', 'pia@prueba.test'),
  ('00000000-0000-0000-0000-0000000000d3', 'est@prueba.test'),
  ('00000000-0000-0000-0000-0000000000d4', 'otro@prueba.test');
insert into administrador (perfil_id) values ('00000000-0000-0000-0000-0000000000d1');

create function pg_temp.como(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- ---------------------------------------------------------------------------
-- 1. Quién publica
-- ---------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-0000000000d3');
select throws_ok($$insert into oportunidad (creador, tipo, titulo, descripcion, modalidad)
  values ('00000000-0000-0000-0000-0000000000d3', 'equipo', 'Equipo sin permiso', 'x', 'virtual')$$,
  '42501', null, 'Un estudiante sin autorización no puede publicar ni un equipo');
select throws_ok($$insert into publicador (perfil_id, organizacion) values ('00000000-0000-0000-0000-0000000000d3', 'Yo mismo')$$,
  '42501', null, 'Nadie se autoriza a sí mismo');
select throws_ok($$select autorizar_publicador('est@prueba.test', '{semillero}', 'Yo mismo')$$,
  '42501', null, 'Un estudiante no puede usar la función de autorizar');

select pg_temp.como('00000000-0000-0000-0000-0000000000d1');
select lives_ok($$select autorizar_publicador('PIA@prueba.test', '{semillero}', 'Semillero de robótica')$$,
  'El admin autoriza por correo (sin importar mayúsculas)');
select results_eq($$select organizacion, tipos::text, autorizado_por::text from publicador where perfil_id = '00000000-0000-0000-0000-0000000000d2'$$,
  $$values ('Semillero de robótica', '{semillero}', '00000000-0000-0000-0000-0000000000d1')$$,
  'Queda registrado quién autorizó y para qué tipos');
select throws_ok($$select autorizar_publicador('nadie@prueba.test', '{semillero}', 'X')$$,
  'No hay ningún perfil con ese correo', 'No se autoriza un correo sin perfil');

select pg_temp.como('00000000-0000-0000-0000-0000000000d2');
select lives_ok($$insert into oportunidad (id, creador, tipo, titulo, descripcion, modalidad, pide_hoja_vida, fecha_cierre)
  values ('00000000-0000-0000-0000-0000000000a9', '00000000-0000-0000-0000-0000000000d2', 'semillero', 'Semillero de robótica', 'Descripción', 'presencial', false, current_date + 30)$$,
  'La publicadora publica un semillero');
select throws_ok($$insert into oportunidad (creador, tipo, titulo, descripcion, modalidad)
  values ('00000000-0000-0000-0000-0000000000d2', 'proyecto', 'Proyecto no autorizado', 'x', 'virtual')$$,
  '42501', null, 'Pero no un tipo para el que no tiene autorización');
select is((select count(*)::int from publicador), 1, 'La publicadora solo ve su propia autorización');

select pg_temp.como('00000000-0000-0000-0000-0000000000d1');
insert into oportunidad (id, creador, tipo, titulo, descripcion, modalidad, pide_hoja_vida, fecha_cierre) values
  ('00000000-0000-0000-0000-0000000000b9', '00000000-0000-0000-0000-0000000000d1', 'empresa', 'Práctica en empresa aliada', 'Descripción', 'virtual', true, current_date + 30),
  ('00000000-0000-0000-0000-0000000000c9', '00000000-0000-0000-0000-0000000000d1', 'empresa', 'Convocatoria vencida', 'Descripción', 'virtual', false, current_date - 1);
select pass('El admin publica cualquier tipo, incluso empresas');

-- ---------------------------------------------------------------------------
-- 2. Postulaciones
-- ---------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-0000000000d3');
select throws_ok($$insert into solicitud (solicitante, oportunidad_id, mensaje)
  values ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000a9', 'Me interesa mucho este semillero')$$,
  '23514', null, 'Sin nombre, correo, teléfono y semestre no hay postulación');
select throws_ok($$insert into solicitud (solicitante, oportunidad_id, nombre_completo, correo_contacto, telefono, semestre, mensaje)
  values ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000a9', 'Esteban Prueba', 'est@prueba.test', '3001234567', 4, 'Corto')$$,
  '23514', null, 'El motivo necesita al menos 20 caracteres');
select throws_ok($$insert into solicitud (solicitante, oportunidad_id, nombre_completo, correo_contacto, telefono, semestre, mensaje)
  values ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000b9', 'Esteban Prueba', 'est@prueba.test', '3001234567', 4, 'Quiero hacer la práctica con ustedes')$$,
  'Esta oportunidad pide hoja de vida', 'Si la oportunidad pide hoja de vida, es obligatoria');
select throws_ok($$insert into solicitud (solicitante, oportunidad_id, nombre_completo, correo_contacto, telefono, semestre, mensaje, hoja_vida)
  values ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000b9', 'Esteban Prueba', 'est@prueba.test', '3001234567', 4, 'Quiero hacer la práctica con ustedes',
          '00000000-0000-0000-0000-0000000000d4/00000000-0000-0000-0000-0000000000b9.pdf')$$,
  'La hoja de vida debe ser tuya', 'No se puede adjuntar la hoja de vida de otra persona');
select throws_ok($$insert into solicitud (solicitante, oportunidad_id, nombre_completo, correo_contacto, telefono, semestre, mensaje)
  values ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000c9', 'Esteban Prueba', 'est@prueba.test', '3001234567', 4, 'Quiero postularme aunque ya cerró')$$,
  '42501', null, 'No se postula a una convocatoria vencida');

select lives_ok($$insert into solicitud (solicitante, oportunidad_id, nombre_completo, correo_contacto, telefono, semestre, mensaje, hoja_vida)
  values ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000b9', 'Esteban Prueba', 'est@prueba.test', '300 123 4567', 4, 'Quiero hacer la práctica con ustedes',
          '00000000-0000-0000-0000-0000000000d3/00000000-0000-0000-0000-0000000000b9.pdf')$$,
  'Postulación completa con hoja de vida propia');
-- Archivo de la hoja de vida (como lo dejaría Storage al subirlo).
select lives_ok($$insert into storage.objects (bucket_id, name, owner_id)
  values ('hojas-de-vida', '00000000-0000-0000-0000-0000000000d3/00000000-0000-0000-0000-0000000000b9.pdf', '00000000-0000-0000-0000-0000000000d3')$$,
  'El estudiante sube su hoja de vida a su carpeta');
select throws_ok($$insert into storage.objects (bucket_id, name, owner_id)
  values ('hojas-de-vida', '00000000-0000-0000-0000-0000000000d4/x.pdf', '00000000-0000-0000-0000-0000000000d3')$$,
  '42501', null, 'Pero no en la carpeta de otra persona');

select pg_temp.como('00000000-0000-0000-0000-0000000000d1');
select is((select telefono from solicitud where oportunidad_id = '00000000-0000-0000-0000-0000000000b9'), '300 123 4567',
  'Quien publicó ve el teléfono de la postulación');
select is((select count(*)::int from storage.objects where bucket_id = 'hojas-de-vida'), 1,
  'Y puede leer la hoja de vida adjunta');

select pg_temp.como('00000000-0000-0000-0000-0000000000d4');
select is((select count(*)::int from storage.objects where bucket_id = 'hojas-de-vida'), 0,
  'Un tercero no ve hojas de vida ajenas');

-- ---------------------------------------------------------------------------
-- 3. Propuestas a la Facultad
-- ---------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-0000000000d3');
insert into propuesta (autor, tipo, titulo, mensaje)
values ('00000000-0000-0000-0000-0000000000d3', 'tema', 'Computación cuántica', 'Me gustaría que hubiera un semillero de computación cuántica.');
update propuesta set estado = 'respondida';
select pg_temp.como('00000000-0000-0000-0000-0000000000d4');
select is((select count(*)::int from propuesta), 0, 'Otro estudiante no ve la propuesta');
select pg_temp.como('00000000-0000-0000-0000-0000000000d1');
select results_eq($$select titulo, estado::text from propuesta$$, $$values ('Computación cuántica', 'nueva')$$,
  'El admin la ve, y el autor no pudo cambiarle el estado');

select * from finish();
rollback;
