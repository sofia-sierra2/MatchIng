# Roles, permisos y quién cambia qué

MatchIng tiene tres roles. **La base de datos es la que decide** qué puede hacer cada uno (reglas RLS y
funciones en `supabase/migrations/`): la interfaz solo muestra a cada rol las páginas que le sirven, pero
aunque alguien se la salte, PostgreSQL rechaza lo que no le corresponde.

```
Administración general  (Facultad / Decanatura)        tabla: administrador
        │  da y quita el permiso para publicar
        ▼
Estudiante con permiso para publicar                    tabla: publicador (tipos + organización)
        │  (si se lo quitan, vuelve a ser estudiante)
        ▼
Estudiante                                               cualquier perfil @javeriana.edu.co
```

La función `mi_rol()` devuelve `admin`, `publicador` o `estudiante` para la persona que consulta.

## Qué ve cada rol

| | Estudiante | Estudiante con permiso | Administración general |
|---|---|---|---|
| Página de inicio | Descubrir (tarjetas sugeridas) | Descubrir | Panel → Resumen |
| Menú | Descubrir · Explorar · **Proponer** · Mis postulaciones · Perfil | Descubrir · Explorar · **Crear** · Conexiones · Perfil | Resumen · Permisos · **Publicar** · Propuestas · Convocatorias · Postulaciones · Actividad · Perfil |
| Perfil | Datos, intereses, habilidades, horario, progreso | Igual + «Mis publicaciones» | Solo datos básicos y cargo |
| Conexiones | Enviadas y aceptadas | Recibidas, enviadas y aceptadas | Recibidas y aceptadas (de lo que publica) |
| Detalle de convocatoria | Afinidad, desglose y formulario para postularse | Postulaciones recibidas con contacto | Caja de moderación (cerrar o reabrir), sin datos de contacto |

El menú de cada rol está en `src/lib/roles.ts` (`enlacesPara`) y tiene pruebas en `src/lib/roles.test.ts`.

## Quién puede hacer cada cosa

| Acción | Estudiante | Con permiso | Administración | Dónde se hace cumplir |
|---|:-:|:-:|:-:|---|
| Postularse | ✔ | ✔ (no a lo propio) | ✘ | política `solicitud_alta` |
| Cancelar su postulación pendiente | ✔ | ✔ | — | trigger `validar_cambio_solicitud` |
| Publicar convocatorias | ✘ | solo sus tipos | todos los tipos | `puede_publicar()` en `oportunidad_alta` |
| Aceptar o rechazar postulaciones | ✘ | solo de lo suyo | solo de lo suyo | trigger `validar_cambio_solicitud` |
| Cerrar o reabrir una convocatoria | ✘ | solo las suyas | cualquiera (moderación) | `oportunidad_edicion` y `oportunidad_moderacion` |
| Ver datos de contacto de una postulación | — | de lo suyo | ✘ | `solicitud_lectura` |
| Proponer ideas o pedir permiso | ✔ | ✔ | — | `propuesta_alta` |
| Leer y responder propuestas | ✘ | ✘ | ✔ | `propuesta_lectura`, `propuesta_admin` |
| Dar o quitar el permiso para publicar | ✘ | ✘ | ✔ | `autorizar_publicador()`, `autorizar_perfil()`, `publicador_admin` |
| Ver el resumen de la plataforma | ✘ | ✘ | ✔ (solo cifras) | `resumen_administracion()` |
| Ver el historial de una postulación | la suya | las suyas y las que recibe | todas | `historial_solicitud_lectura` |
| Nombrar administradores | ✘ | ✘ | ✘ | Solo desde la base de datos (Supabase Studio o SQL) |

## Ciclo de una postulación (quién hace cada cambio)

```
            (estudiante se postula)
                    │
                    ▼
               ┌─────────┐   quien publicó acepta    ┌──────────┐
               │pendiente│ ────────────────────────► │ aceptada │ → ambos ven el correo del otro
               └─────────┘                           └──────────┘
                │      │     quien publicó rechaza   ┌───────────┐
                │      └───────────────────────────► │ rechazada │
                │                                    └───────────┘
                │   el estudiante cancela            ┌───────────┐
                └──────────────────────────────────► │ cancelada │ → se borra su hoja de vida
                                                     └───────────┘
```

- Una postulación respondida ya no cambia de estado.
- Cada cambio queda en `historial_solicitud` con **quién** lo hizo y **cuándo**, escrito por un trigger.
  Nadie puede escribir ni editar el historial a mano. Se ve en «Ver historial» bajo cada postulación y,
  para la administración, en **Actividad**.

## Ciclo del permiso para publicar

1. El estudiante pide permiso: **Proponer → «Quiero publicar»** (o desde su perfil, «Pedir autorización»).
2. La administración lo ve en **Permisos → Solicitudes de permiso**, define a nombre de qué organización publica
   y qué tipos, y pulsa **Aprobar y dar permiso**. También puede darlo directamente con el correo de la persona.
3. Sin recargar ni volver a entrar, el estudiante ve **Crear** en lugar de **Proponer**, «Mis publicaciones» en su
   perfil y un aviso: «¡La administración te dio permiso para publicar!». La app revisa el rol al cambiar de página,
   al volver a la pestaña y cada 30 segundos (`src/components/vigilante-rol.tsx`).
4. Si la administración pulsa **Quitar permiso**, vuelve a la interfaz de estudiante. Conserva las convocatorias
   que ya publicó (y puede responder sus postulaciones), pero no puede crear nuevas.
5. Cada paso queda en `historial_permiso` y la persona lo ve en **Perfil → Tu rol → Cambios en tu permiso**.

## Demostración: dar y quitar permisos en vivo

Requisitos: `npx supabase start`, `npx supabase db reset`, `npm run seed` y `npm run dev`.

| Cuenta | Rol inicial |
|---|---|
| `prueba1@javeriana.edu.co`, `prueba2@…`, `prueba4@…` | Estudiante |
| `prueba3@javeriana.edu.co` | Con permiso (Semillero de robótica móvil) |
| `prueba5@javeriana.edu.co` | Administración general |

1. **Ventana normal:** entra con `prueba5` (código en el buzón http://127.0.0.1:54324). Llegas al **Resumen**.
2. **Ventana de incógnito:** entra con `prueba1`. Ves **Proponer** y «Mis postulaciones»: no puedes publicar.
3. `prueba1` → **Proponer → Quiero publicar**, escribe por qué.
4. `prueba5` → **Permisos**: aparece la solicitud. Elige los tipos y pulsa **Aprobar y dar permiso**.
5. `prueba1` (sin recargar, en menos de 30 s o al cambiar de página): ahora ve **Crear**, «Mis publicaciones» y, en su perfil, quién le dio el permiso.
6. `prueba5` → **Quitar permiso** a `prueba1`. `prueba1` vuelve a ver **Proponer**, también sin recargar.

### Ver y cambiar la base de datos en vivo

Supabase Studio (http://127.0.0.1:54323) → **Table Editor** muestra todas las tablas. Los cambios que hagas
ahí se ven en la página al recargar, por ejemplo:

- Agregar una fila en `publicador` (perfil, tipos, organización) le da permiso a esa persona.
  Borrarla se lo quita. Las dos cosas quedan registradas en `historial_permiso`.
- Agregar una fila en `administrador` convierte a alguien en administración general. **Es la única forma de
  nombrar administradores**, a propósito: no se hace desde la aplicación.
- Las tablas `historial_solicitud` y `historial_permiso` muestran cada cambio con su autor. Lo que cambies desde Studio aparece
  como hecho por «el sistema», porque no lo hizo ninguna persona de la plataforma.

> Studio entra con la llave de servicio y se salta las reglas RLS: es una herramienta de desarrollo,
> no una forma de usar la plataforma.

## Respuestas a los comentarios del profesor

| Comentario | Qué hicimos o decidimos |
|---|---|
| Métodos de autenticación y autorización (C0, C7) | **Autenticación:** solo correos @javeriana.edu.co (hook y trigger en Supabase Auth), enlace o código de un solo uso que vence a los 15 min, un envío por minuto y máximo 5 intentos por correo y 20 por IP cada 15 min. **Autorización:** los tres roles de este documento, comprobados en la base de datos con RLS en todas las tablas. **Inyección SQL:** la aplicación nunca arma SQL con texto del usuario; todas las consultas van por el cliente de Supabase (PostgREST), que las parametriza, y la base además valida formatos con restricciones `check`. **Pendiente antes de producción:** captcha en `/entrar`, SMTP propio y revisar límites; la autenticación institucional de la universidad (SSO) se evaluará con TI. |
| ¿Cómo se identifica la afinidad? ¿Dónde se ven los pesos? (C1, C2, C5) | En el detalle de cada convocatoria, «¿Cómo se calcula?» muestra los cuatro componentes con su peso y cuánto aporta cada uno: intereses (40 %, índice de Jaccard), habilidades pedidas (30 %), horario compatible (20 %) y programa y semestre (10 %). El código está en `src/lib/match.ts` con pruebas en `match.test.ts`. |
| ¿La hoja de vida se analiza? (C3) | No. El perfil (intereses, habilidades, horario) lo llena el estudiante y es lo que usa el algoritmo. La hoja de vida solo la lee quien publicó la convocatoria. Analizarla automáticamente implicaría tratar más datos personales de los necesarios, lo que habría que consultar con Jurídica. |
| La propuesta o actividad necesita su propio perfil (C4) | Pendiente para la siguiente etapa: darle etiquetas (temas y habilidades) a la propuesta para relacionarla con estudiantes con el mismo algoritmo. |
| Usar tecnologías de la universidad (C6) | Es una pregunta para la Facultad y TI: hosting, base de datos y autenticación institucional. Los datos están en PostgreSQL estándar, así que se pueden migrar. |
