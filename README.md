# MatchIng

Plataforma para conectar a estudiantes de Ingeniería Javeriana con compañeros, proyectos, semilleros y oportunidades.
Next.js + TypeScript + Supabase (local con Docker).

> **Solo datos falsos.** Mientras no haya concepto de la Dirección Jurídica (habeas data, Ley 1581) no se
> recolectan datos reales. Lo único publicado es un **sitio de demostración** con cuentas inventadas (ver abajo).

## Requisitos

Node.js 22 LTS, Docker Desktop (abierto) y Git.

## Arrancar

```bash
npm install
npx supabase start            # base de datos y login locales (la primera vez descarga imágenes)
npx supabase status -o env    # copia API_URL, ANON_KEY y SERVICE_ROLE_KEY a .env.local (ver .env.example)
npx supabase db reset         # aplica migraciones y supabase/seed.sql (aviso borrador + etiquetas)
npm run seed                  # 50 perfiles, 30 oportunidades, 45 solicitudes falsas y las cuentas prueba1 a prueba5
npm run dev                   # http://localhost:3000
```

### Entrar

- **Con enlace al correo (por defecto).** En `/entrar` escribe un correo `@javeriana.edu.co`. Supabase local no
  envía correos reales: llegan al buzón local **http://127.0.0.1:54324**. Abre el enlace o escribe el código de 6 dígitos.
  Cuentas listas con perfil: `prueba1@javeriana.edu.co` … `prueba5@javeriana.edu.co` (`prueba5` es administradora).
  Cualquier otro correo `@javeriana.edu.co` crea una cuenta nueva y pasa por `/registro` (perfil + consentimiento).
- **Usuario de prueba (solo demo).** Con `DEMO_MODE=true` en `.env.local` aparecen los botones **Valentina** y
  **administrador de prueba** (correos `@demo.matching.test`, clave `demo-matching-2026`). Solo funcionan contra
  Supabase local: con una URL en la nube quedan apagados aunque `DEMO_MODE=true`.

Reglas del acceso (migración `20261026010000_acceso_correo_institucional.sql`):

| Qué | Dónde |
|---|---|
| Solo `@javeriana.edu.co` (sin subdominios ni sufijos) | Hook `before_user_created` de Supabase Auth + trigger en `auth.users` (también al cambiar el correo) |
| Límite de intentos: 5 por correo y 20 por IP cada 15 min | Función `registrar_intento_acceso` (solo con la llave de servicio; guarda huellas sha256, no el correo) |
| Un enlace por correo cada 60 s, vence a los 15 min, un solo uso | `supabase/config.toml` (`[auth.email]`) |
| Eliminar mi cuenta | Función `eliminar_mi_cuenta()`: solo borra la cuenta de quien la llama |

El dominio `demo.matching.test` solo se permite porque lo agrega `supabase/seed.sql`, que no corre en producción.

### Probar con dos usuarios a la vez

1. `npx supabase start`, `npx supabase db reset`, `npm run seed` y `npm run dev`.
2. **Ventana normal** → http://localhost:3000/entrar → `prueba1@javeriana.edu.co` → **Enviarme el enlace**.
3. **Ventana de incógnito** → http://localhost:3000/entrar → `prueba2@javeriana.edu.co` → **Enviarme el enlace**.
4. Abre el buzón **http://127.0.0.1:54324** en cualquier ventana. Para cada correo, copia el **código de 6 dígitos** en la
   ventana que lo pidió (o copia el enlace y pégalo en la barra de esa misma ventana; si lo abres con clic, entra en la
   ventana donde está el buzón).
5. prueba1 → **Publicar** una oportunidad tipo Equipo.
6. prueba2 → **Explorar** → abre la oportunidad → **Solicitar conexión**. Aún no ve el correo de prueba1.
7. prueba1 → recarga la oportunidad → **Aceptar**. Ahora prueba1 ve el correo de prueba2 y, al recargar, prueba2 ve el de prueba1.
8. Con un tercer correo (por ejemplo `prueba6@javeriana.edu.co`) verás el registro con consentimiento obligatorio, y en
   **Mi perfil → Mis datos** puedes eliminar esa cuenta escribiendo ELIMINAR.

Si un correo dice «Ya te enviamos un enlace hace poco», espera un minuto. Con `alguien@gmail.com` verás el rechazo.

## Sitio de demostración en internet (Vercel + Supabase en la nube)

Para verlo desde cualquier computador o celular sin Docker. Solo cuentas inventadas: el ingreso con
`@javeriana.edu.co` queda apagado en la pantalla, en el servidor y en la base de datos.

1. **Supabase** (supabase.com): proyecto nuevo, región South America (São Paulo). En Authentication → Sign In /
   Providers apaga «Allow new users to sign up».
2. **Base de datos**, desde la carpeta del proyecto:
   ```bash
   npx supabase login
   npx supabase link --project-ref <id-del-proyecto>   # pide la contraseña de la base de datos
   npx supabase db push --include-seed                  # migraciones + aviso borrador y etiquetas
   cp .env.nube.example .env.nube                       # llena URL y llave secreta (service_role)
   npm run seed:nube                                    # datos inventados y cuentas de prueba con clave
   ```
   `seed:nube` crea `demo`, `admin` y `prueba1` a `prueba5` en `@demo.matching.test` (clave `demo-matching-2026`)
   y quita `javeriana.edu.co` de `dominio_permitido`, así que la base rechaza cualquier cuenta real.
3. **Vercel** (vercel.com): importa el repositorio de GitHub y agrega estas variables de entorno:

   | Variable | Valor |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto (`https://xxxx.supabase.co`) |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | llave `anon` / publishable |
   | `SUPABASE_SERVICE_ROLE_KEY` | llave `service_role` / secret |
   | `DEMO_MODE` | `true` |
   | `DEMO_EN_NUBE` | `true` |

   `vercel.json` pone el servidor en São Paulo (`gru1`), cerca de la base de datos.

Con `DEMO_MODE=true` y `DEMO_EN_NUBE=true` la pantalla `/entrar` muestra solo los botones de las cuentas de prueba
y una franja «Sitio de demostración» en todas las páginas. Para volver a dejar los datos como al principio, corre
otra vez `npm run seed:nube`. Producción con estudiantes reales será **otro** proyecto de Supabase, vacío y sin
`DEMO_*`, cuando responda Jurídica.

## Pruebas

```bash
npm test                  # unitarias: función de match y reglas de acceso (Vitest)
npx supabase test db      # reglas por fila y acceso institucional (pgTAP)
npm run test:integracion  # dos usuarios reales contra Supabase local: entran con el código del buzón,
                          # publican, solicitan, aceptan y eliminan la cuenta (requiere supabase start y .env.local)
npm run typecheck && npm run lint
```

## Roles

Tres roles con interfaces distintas: **estudiante**, **estudiante con permiso para publicar** y **administración general** (Facultad), que da y quita los permisos. Todo está en [docs/roles-y-permisos.md](docs/roles-y-permisos.md), con la demostración paso a paso.

## Estructura

| Ruta | Qué es |
|---|---|
| `supabase/migrations/` | Modelo de datos (sección 6 del documento técnico) y reglas RLS |
| `supabase/seed.sql` | Aviso de privacidad **BORRADOR** y catálogo de etiquetas |
| `supabase/tests/rls.test.sql` | Pruebas de acceso: contacto solo tras aceptación, nadie edita lo ajeno, etc. |
| `supabase/tests/publicadores.test.sql` | Publicar solo con autorización, postulaciones completas, hojas de vida y propuestas |
| `supabase/tests/acceso.test.sql` | Dominio institucional, límite de intentos y aislamiento entre usuarios al publicar, solicitar, aceptar y eliminar la cuenta |
| `supabase/tests/roles.test.sql` | Roles, historial de postulaciones y permisos, moderación y resumen de la administración |
| `supabase/tests/seguridad.test.sql` | Validación estricta del correo y bloqueo tras 5 códigos equivocados |
| `docs/roles-y-permisos.md` | **Roles, qué ve cada uno, quién cambia cada estado y demo de dar o quitar permisos** |
| `docs/marca.md` | **Colores (morado y azul), logo, navegación y cuándo usar cada color** |
| `pruebas/` | Prueba de punta a punta con dos sesiones reales |
| `supabase/templates/enlace.html` | Correo del enlace (español) |
| `scripts/seed.ts` | Datos falsos (solo corre contra Supabase local) |
| `src/lib/match.ts` | Algoritmo de sugerencias v1 (sección 7) |
| `src/app/` | Pantallas: Explorar (`/`), Detalle (`/oportunidades/[id]`), Crear (`/oportunidades/nueva`), Perfil (`/perfil`), Aviso (`/aviso`) |

## Decisiones respecto al documento técnico v0.1

- **Consentimiento en su propia tabla** (`consentimiento`), sin llave foránea al perfil: si se elimina la cuenta,
  la prueba de autorización puede conservarse. Cuánto tiempo, lo decide Jurídica.
- **Aviso versionado** (`aviso_privacidad`) con estado `borrador` y responsable «pendiente (ruta A o B)».
- **Correo en tabla aparte** (`contacto`), legible solo con una solicitud aceptada (RF-10).
- La oportunidad guarda **franjas requeridas, programa objetivo y rango de semestres**, que el algoritmo necesita.
- **Publicar requiere autorización.** Solo publican los administradores (equipo y Facultad, tabla `administrador`)
  y las personas de la tabla `publicador`, cada una con los tipos que puede publicar y la organización que
  representa. Se autoriza desde `/admin` (o con `select autorizar_publicador('correo', '{semillero}', 'Semillero X')`).
  Quien no está autorizado ve «Proponer» en lugar de «Crear» y puede pedir acceso.
- **Oportunidad completa:** requisitos en lista, temas, habilidades, horario por bloques (`oportunidad_horario`,
  día y horas; de ahí se derivan las franjas del match), cupos, modalidad y lugar, inicio y cierre de la
  convocatoria, a quién va dirigida y si pide hoja de vida.
- **Postulación:** la `solicitud` exige nombre completo, correo y teléfono de contacto, semestre y motivo, y la
  hoja de vida en PDF (bucket privado `hojas-de-vida`, 5 MB) cuando la oportunidad la pide. Quien publica ve esos
  datos desde que llega la postulación; por eso el aviso subió a la versión **0.2-borrador**.
- **Propuestas a la Facultad** (`propuesta`): temas sin semillero, ideas de proyecto o pedidos de autorización,
  desde el aviso de Explorar. Solo las leen los administradores.
- El match se calcula en TypeScript (`src/lib/match.ts`), no en una función SQL, para poder probarlo fácilmente.
  Si la carga lo exige se puede precalcular en la tabla `sugerencia`.

### Supuestos del algoritmo (validar con el aval)

- Si la oportunidad no pide habilidades u horarios, ese componente vale 1 (no hay barrera).
- Contexto = 50 % programa (o abierta a todos) + 50 % semestre dentro del rango.
- Dos listas de intereses vacías dan 0.

## Qué falta (y qué espera a Jurídica)

- Sprint 1: exportar mis datos (RF-14) y reportes. Ya está el panel admin (`/admin`) para publicadores y propuestas. Ya están: enlace al correo @javeriana.edu.co (RF-01), registro con consentimiento y eliminar cuenta.
- Antes de la nube: SMTP propio (el de Supabase no sirve para producción), captcha en `/entrar` y revisar los límites de `[auth.rate_limit]`.
- Espera a Jurídica: texto final del aviso y responsable, proyecto de producción en la nube (región), correos reales, regla de retención al eliminar.

## Interfaz (rama feature/rediseno-ui)

- Colores en variables al inicio de `src/app/globals.css` (`--azul`, `--amarillo`, `--tinta`, un color por tipo). Cambiar un tono es editar una línea.
- Fuente IBM Plex Sans y Mono, instaladas con npm (`@fontsource`), sin Google Fonts.
- Iconos propios en `src/components/iconos.tsx`.
- Textos de datos personales en `src/contenido/avisos.ts` (versión `0.1-borrador`, marcados BORRADOR).
- Descubrir (`/`): pila de tarjetas con gestos (`motion`), botones y teclado (← → ↑ Enter Z). «Me interesa» y «Ahora no» se guardan 5 s después para poder deshacer.
- Guardadas, candidatos y personas descartadas viven solo en el navegador (no hay tablas todavía).
