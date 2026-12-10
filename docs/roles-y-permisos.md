# Roles, permisos y quién cambia qué

MatchIng tiene tres roles. La base de datos es la que decide qué puede hacer cada uno, con reglas por fila
(RLS) y funciones en `supabase/migrations/`. La interfaz solo le muestra a cada rol las páginas que le sirven,
pero aunque alguien se la salte, la base de datos rechaza lo que no le corresponde.

1. **Administración general** (Facultad o Decanatura). Da y quita el permiso para publicar. Tabla `administrador`.
2. **Estudiante con permiso para publicar.** Publica convocatorias a nombre de una organización y solo de los
   tipos que le autorizaron. Tabla `publicador`. Si le quitan el permiso, vuelve a ser estudiante.
3. **Estudiante.** Cualquier persona con correo @javeriana.edu.co.

La función `mi_rol()` devuelve `admin`, `publicador` o `estudiante` para la persona que consulta.

## Qué ve cada rol

| | Estudiante | Estudiante con permiso | Administración general |
|---|---|---|---|
| Página de inicio | Descubrir (tarjetas sugeridas) | Descubrir | Panel de resumen |
| Menú | Descubrir, Explorar, Proponer, Mis postulaciones y Perfil | Descubrir, Explorar, Crear, Conexiones y Perfil | Resumen, Permisos, Publicar, Propuestas, Convocatorias, Postulaciones, Actividad y Perfil |
| Perfil | Datos, intereses, habilidades, horario y progreso | Lo mismo, más sus publicaciones | Solo datos básicos y cargo |
| Conexiones | Enviadas y aceptadas | Recibidas, enviadas y aceptadas | Recibidas y aceptadas de lo que publica |
| Detalle de una convocatoria | Afinidad, cómo se calcula y formulario para postularse | Postulaciones recibidas con su contacto | Opción de cerrar o reabrir, sin datos de contacto |

En el computador el menú está en una barra lateral. En el celular se abre con el botón de tres rayitas de la
esquina superior izquierda. El menú de cada rol está en `src/lib/roles.ts`.

## Quién puede hacer cada cosa

| Acción | Estudiante | Con permiso | Administración |
|---|---|---|---|
| Postularse | Sí | Sí, menos a lo propio | No |
| Cancelar su postulación pendiente | Sí | Sí | No aplica |
| Publicar convocatorias | No | Solo de sus tipos | De todos los tipos |
| Aceptar o rechazar postulaciones | No | Solo de lo suyo | Solo de lo suyo |
| Cerrar o reabrir una convocatoria | No | Solo las suyas | Cualquiera |
| Ver los datos de contacto de una postulación | No | Solo de lo suyo | No |
| Proponer ideas o pedir permiso para publicar | Sí | Sí | No aplica |
| Leer y responder propuestas | No | No | Sí |
| Dar o quitar el permiso para publicar | No | No | Sí |
| Ver el resumen de la plataforma | No | No | Sí, solo cifras |
| Ver el historial de una postulación | La suya | Las suyas y las que recibe | Todas |
| Nombrar administradores | No | No | No, solo desde la base de datos |

## Ciclo de una postulación

Una postulación empieza **pendiente** y pasa a uno de tres estados finales:

- **Aceptada:** la acepta quien publicó. Desde ese momento los dos ven el correo del otro.
- **Rechazada:** la rechaza quien publicó.
- **Cancelada:** la cancela el estudiante. Se borra su hoja de vida.

Una postulación respondida ya no cambia. Cada cambio queda guardado en `historial_solicitud` con quién lo hizo
y cuándo. Ese historial lo escribe la base de datos y nadie lo puede editar. Se ve en «Ver historial» bajo cada
postulación y, para la administración, en Actividad.

## Ciclo del permiso para publicar

1. El estudiante lo pide en Proponer, con la opción «Quiero publicar», o desde su perfil.
2. La administración lo ve en Permisos, elige a nombre de qué organización publica y qué tipos, y lo aprueba.
   También puede darlo directamente con el correo de la persona.
3. Sin recargar la página, el estudiante ve Crear en lugar de Proponer y un aviso de que ya puede publicar.
   La aplicación revisa el rol al cambiar de página, al volver a la pestaña y cada 30 segundos.
4. Si la administración le quita el permiso, vuelve a la vista de estudiante. Conserva lo que ya publicó y puede
   responder esas postulaciones, pero no puede crear nada nuevo.
5. Cada paso queda en `historial_permiso`, y la persona lo ve en su perfil, en la sección «Tu rol».

## Demostración: dar y quitar permisos

Antes: `npx supabase start`, `npx supabase db reset`, `npm run seed` y `npm run dev`.

| Cuenta | Rol inicial |
|---|---|
| prueba1, prueba2 y prueba4 @javeriana.edu.co | Estudiante |
| prueba3@javeriana.edu.co | Con permiso (Semillero de robótica móvil) |
| prueba5@javeriana.edu.co | Administración general |

Los códigos de ingreso llegan al buzón de prueba en http://127.0.0.1:54324.

1. En una ventana normal, entra con `prueba5`. Llegas al resumen de la administración.
2. En una ventana de incógnito, entra con `prueba1`. Ves Proponer y «Mis postulaciones», pero no puedes publicar.
3. Con `prueba1`, ve a Proponer, elige «Quiero publicar» y escribe por qué.
4. Con `prueba5`, ve a Permisos. Aparece la solicitud: elige los tipos y apruébala.
5. En menos de 30 segundos, o al cambiar de página, `prueba1` ve Crear y, en su perfil, quién le dio el permiso.
6. Con `prueba5`, quítale el permiso a `prueba1`. `prueba1` vuelve a ver Proponer, también sin recargar.

### Ver la base de datos

Supabase Studio (http://127.0.0.1:54323), en Table Editor, muestra todas las tablas. Lo que cambies ahí se ve
en la página al recargar. Por ejemplo:

- Agregar una fila en `publicador` le da permiso a esa persona, y borrarla se lo quita.
- Agregar una fila en `administrador` convierte a alguien en administración general. Es la única forma de
  nombrar administradores, a propósito.
- En `historial_solicitud` e `historial_permiso` se ve cada cambio con su autor. Lo que se cambia desde Studio
  aparece como hecho por «el sistema», porque no lo hizo nadie desde la plataforma.

Studio se salta las reglas de seguridad: es una herramienta para el equipo de desarrollo, no para usuarios.

## Respuestas a los comentarios del profesor

**Autenticación, autorización y seguridad (C0 y C7)**

- Solo se entra con correo @javeriana.edu.co. Se revisa en la aplicación y otra vez en la base de datos:
  se limpian los espacios, solo se aceptan letras, números y los signos . _ + - antes de la @, y el dominio
  debe ser exactamente javeriana.edu.co.
- El ingreso es con un enlace o un código de 6 dígitos que vence a los 15 minutos.
- Límites contra abuso: se pueden pedir 5 códigos por correo y 20 por conexión cada 15 minutos. Con 5 códigos
  equivocados, ese correo queda bloqueado 15 minutos, para que nadie pueda adivinar el código probando.
- Las contraseñas de las cuentas de prueba se guardan cifradas con bcrypt, nunca en texto plano. Los códigos
  de ingreso también se guardan cifrados.
- Autorización: los tres roles de este documento, comprobados por la base de datos en todas las tablas.
- Inyección SQL: la aplicación nunca arma consultas con el texto que escribe el usuario. Todas pasan por el
  cliente de Supabase, que separa los datos de la consulta, y la base además valida los formatos.
- Pendiente: ingreso con la cuenta institucional de la universidad (Microsoft), que se debe solicitar a la
  Dirección de Tecnología, y un servicio de correo propio para los avisos.

**¿Cómo se calcula la afinidad y dónde se ven los pesos? (C1, C2 y C5)**

En el detalle de cada convocatoria, la opción «¿Cómo se calcula?» muestra los cuatro componentes, su peso y
cuánto aporta cada uno: intereses en común (40 %), habilidades pedidas (30 %), horario compatible (20 %) y
programa y semestre (10 %). El cálculo está en `src/lib/match.ts`.

**¿Se analiza la hoja de vida? (C3)**

No. El algoritmo usa solo lo que el estudiante llena en su perfil: intereses, habilidades y horario. La hoja
de vida solo la lee quien publicó la convocatoria. Analizarla automáticamente implicaría tratar más datos
personales de los necesarios, y eso habría que consultarlo con la Dirección Jurídica.

**La propuesta necesita su propio perfil (C4)**

Pendiente para la siguiente etapa: darle a cada propuesta y a cada semillero una página propia con temas y
habilidades, para relacionarla con estudiantes usando el mismo algoritmo.

**Usar tecnologías de la universidad (C6)**

Es una decisión de la Facultad y de Tecnología: dónde se aloja la aplicación, la base de datos y el ingreso
institucional. Los datos están en PostgreSQL estándar, así que se pueden migrar.
