# Marca MatchIng

Guía corta para que todas las pantallas se vean como una sola plataforma. Los colores viven en
`src/app/globals.css`: para ajustar un tono se cambia solo la variable.

## Idea

MatchIng conecta estudiantes de Ingeniería con semilleros, proyectos y equipos. La marca debe sentirse
**cercana y con gente detrás**, no como un tablero de datos genérico. Por eso:

- El estudiante ve tarjetas, afinidad y personas; nada de tablas en sus pantallas.
- Solo el panel de la Facultad usa cifras y barras, porque ese es su trabajo.
- Los detalles de ingeniería (cuadrícula de plano, circuitos, engranajes, nodos) son el adorno de la marca.

## Colores

| Variable | Tono | Uso |
|---|---|---|
| `--morado` | `#534ab7` | Marca y acción principal: botones, enlaces, menú activo, foco de campos. 7,1:1 sobre blanco. |
| `--morado-oscuro` | `#3c3489` | Hover de botones y texto sobre fondos lavanda. |
| `--morado-50` / `--morado-100` | `#eeedfe` / `#cecbf6` | Fondos suaves (razones del match, cuadrícula) y texto sobre fondo noche. |
| `--noche` | `#221d52` | Barra lateral y fondos oscuros. |
| `--azul` | `#185fa5` | Segundo color: información, chips de temas, tipo «Proyecto». |
| `--amarillo` | `#f5b800` | Solo acento: el «Ing» del logo, el botón destacado del menú y avisos. Nunca para texto. |
| `--tinta` / `--gris` | `#1c1a3a` / `#5d5a73` | Texto principal y secundario (grises con un toque morado). |

Regla de oro: **morado para actuar, azul para informar, amarillo para llamar la atención** (con moderación).

### Colores por tipo de convocatoria

Semillero `#534ab7` · Proyecto `#185fa5` · Equipo `#8a3ea6` · Empresa y Egresados `#0e7490` ·
Intercambio `#b45309` · Persona `#be185d`. Todos tienen contraste ≥ 5:1 con texto blanco.

## Logo

«Match» en morado (en blanco sobre fondo noche) e «Ing» en una pastilla amarilla con texto tinta.
Componente: `Logo` en `src/components/navegacion.tsx` (`sobreOscuro` para fondos oscuros).

## Navegación

- **Computador (≥ 1024 px):** barra lateral fija color noche, con la etiqueta del rol arriba.
- **Celular:** barra superior delgada con el botón de menú (tres rayitas) a la izquierda, el logo y el rol.
  El menú se abre como panel lateral; así la pantalla queda libre para las tarjetas de Descubrir,
  que se deslizan como en las apps de citas (derecha: me interesa; izquierda: ahora no; arriba: guardar).

## Tipografía

IBM Plex Sans para todo; IBM Plex Mono para cifras pequeñas como el porcentaje de afinidad.
