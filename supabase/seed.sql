-- Datos base que se cargan con `supabase db reset`.
-- Los perfiles y oportunidades falsos los crea `npm run seed` (scripts/seed.ts).

insert into aviso_privacidad (version, estado, responsable, texto) values (
  '0.1-borrador',
  'borrador',
  'PENDIENTE: ruta A (Pontificia Universidad Javeriana) o ruta B (equipo MatchIng), según concepto de la Dirección Jurídica',
  'BORRADOR, PENDIENTE DE JURÍDICA. Este texto no es el aviso definitivo y no debe mostrarse a estudiantes reales.

MatchIng trata tu correo institucional, nombre, programa, semestre, intereses, habilidades, disponibilidad y los mensajes de tus solicitudes con la finalidad de mostrar tu perfil a otros estudiantes autenticados y sugerirte oportunidades y compañeros. No pedimos datos sensibles. Tu correo solo se muestra a otra persona cuando ambos aceptan una conexión.

Puedes conocer, actualizar, rectificar y suprimir tus datos desde tu perfil, y eliminar tu cuenta en cualquier momento. Responsable del tratamiento y canal de consultas: por definir.'
);

-- 0.2: la postulación comparte datos de contacto con quien publica y puede incluir hoja de vida.
insert into aviso_privacidad (version, estado, responsable, texto) values (
  '0.2-borrador',
  'borrador',
  'PENDIENTE: ruta A (Pontificia Universidad Javeriana) o ruta B (equipo MatchIng), según concepto de la Dirección Jurídica',
  'BORRADOR, PENDIENTE DE JURÍDICA. Este texto no es el aviso definitivo y no debe mostrarse a estudiantes reales.

MatchIng trata tu correo institucional, nombre, programa, semestre, intereses, habilidades, disponibilidad y los mensajes de tus solicitudes con la finalidad de mostrar tu perfil a otros estudiantes autenticados y sugerirte oportunidades y compañeros. No pedimos datos sensibles. Tu correo institucional solo se muestra a otra persona cuando ambos aceptan una conexión.

Cuando te postulas a una oportunidad, la persona o grupo que la publicó recibe el nombre completo, el correo y el teléfono de contacto, el semestre y el motivo que escribas en esa postulación, y tu hoja de vida si la oportunidad la pide. Los usa solo para evaluar tu postulación y contactarte. Puedes cancelar una postulación pendiente.

Puedes proponer temas o ideas a la Facultad; la propuesta la leen únicamente los administradores de MatchIng y la Facultad.

Puedes conocer, actualizar, rectificar y suprimir tus datos desde tu perfil, y eliminar tu cuenta en cualquier momento; al hacerlo se borran tus postulaciones y hojas de vida. Responsable del tratamiento y canal de consultas: por definir.'
);

insert into etiqueta (nombre) values
  ('Inteligencia artificial'), ('Ciencia de datos'), ('Desarrollo web'), ('Desarrollo móvil'),
  ('Ciberseguridad'), ('Robótica'), ('Internet de las cosas'), ('Energías renovables'),
  ('Sostenibilidad'), ('Emprendimiento'), ('Bioingeniería'), ('Logística'),
  ('Finanzas'), ('Diseño UX'), ('Videojuegos'), ('Construcción'),
  ('Python'), ('JavaScript'), ('SQL'), ('Java'), ('C++'), ('MATLAB'),
  ('Excel avanzado'), ('AutoCAD'), ('Arduino'), ('Figma'),
  ('Machine learning'), ('Estadística'), ('Gestión de proyectos'), ('Inglés'),
  ('Comunicación'), ('Investigación');

-- Dominio de los usuarios falsos del demo (scripts/seed.ts). Corre en local y en el
-- sitio de demostración (`supabase db push --include-seed`). En producción NO se carga
-- seed.sql y únicamente se acepta javeriana.edu.co.
insert into dominio_permitido (dominio, nota) values
  ('demo.matching.test', 'Usuarios falsos del demo, solo en local');
