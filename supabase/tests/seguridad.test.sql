-- Pruebas del refuerzo del ingreso: correo estricto y límite de códigos equivocados.
-- Corren con: npx supabase test db  (todo se revierte al final)
begin;
select plan(18);

-- ---------------------------------------------------------------------------
-- 1. Correo permitido
-- ---------------------------------------------------------------------------
select ok(correo_permitido('ana.perez@javeriana.edu.co'), 'Acepta nombre.apellido');
select ok(correo_permitido('ana_perez-2+x@javeriana.edu.co'), 'Acepta _ - + y números');
select ok(correo_permitido('Ana@JAVERIANA.EDU.CO'), 'No importan las mayúsculas');
select ok(not correo_permitido('.ana@javeriana.edu.co'), 'Rechaza un punto al inicio');
select ok(not correo_permitido('ana.@javeriana.edu.co'), 'Rechaza un punto al final del usuario');
select ok(not correo_permitido('ana..perez@javeriana.edu.co'), 'Rechaza dos puntos seguidos');
select ok(not correo_permitido('ana perez@javeriana.edu.co'), 'Rechaza espacios');
select ok(not correo_permitido('ana"<script>@javeriana.edu.co'), 'Rechaza comillas y símbolos');
select ok(not correo_permitido('ana''--@javeriana.edu.co'), 'Rechaza el apóstrofo de una inyección SQL');
select ok(not correo_permitido(repeat('a', 65) || '@javeriana.edu.co'), 'Rechaza más de 64 caracteres antes de la @');
select ok(not correo_permitido('ana@javeriana.edu.co.evil.com'), 'Sigue rechazando otros dominios');

-- ---------------------------------------------------------------------------
-- 2. Límite de códigos equivocados
-- ---------------------------------------------------------------------------
select ok(not codigo_bloqueado('victima@javeriana.edu.co'), 'Sin fallos no hay bloqueo');
select is(registrar_fallo_codigo('victima@javeriana.edu.co'), 4, 'Tras un fallo quedan 4 intentos');
select registrar_fallo_codigo('victima@javeriana.edu.co') from generate_series(1, 3);
select is(registrar_fallo_codigo(' VICTIMA@javeriana.edu.co '), 0, 'El quinto fallo agota los intentos (con espacios y mayúsculas cuenta igual)');
select ok(codigo_bloqueado('victima@javeriana.edu.co'), 'Con 5 fallos el correo queda bloqueado');
select ok(not codigo_bloqueado('otra@javeriana.edu.co'), 'El bloqueo es solo para ese correo');
select is((select count(*)::int from fallo_codigo where huella like '%victima%'), 0, 'No se guarda el correo en claro');

select limpiar_fallos_codigo('victima@javeriana.edu.co');
select ok(not codigo_bloqueado('victima@javeriana.edu.co'), 'Al entrar bien se borran los fallos');

select * from finish();
rollback;
