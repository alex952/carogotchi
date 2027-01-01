---
title: "El ranking amistoso anima a todas las Familias"
ticket: 3
status: built
interactive: false
review: "pending"
baseline_revision: "2bcff87"
---

# Historia 8.3 – resultado de la construcción

Commit de contratos: `a179d4a`, enmendado antes de empezar las pistas por `729b1c0`, `2622487` y `d0a2c59`. Implementación: `a17befc` (API) y `5c137e8` (web). Pruebas de aceptación: `52dd377`. Convergencia: `2abacc3`, después de las fusiones `82b1dfc` y `297f348`.

## Qué se construyó

El índice `activity_actor_day` (`0016_activity_actor_day.sql`), `GET /api/ranking` (acción `ranking.read`), el cálculo de la semana, los días posibles, la puntuación y las posiciones en `apps/api/src/features/metrics/`, y el segmento «Ranking», tercero del Muro, con «Esta semana» o «La semana pasada», «Lo de hoy se cuenta mañana», una tarjeta por Familia y el pie.

## Convergencia

No apareció ningún fallo en la API ni en la web. Se corrigió una prueba de navegador que suponía que el desplazamiento no cambia al salir la banda «No hay conexión». Mutaciones: 52 fallos inyectados en la web y en sus uniones; 47 detectados a la primera, dos más con pruebas más estrictas y tres sin efecto visible. Lo resuelto está en `apps/api/test/CONTRACTS-8.3.md`, «Rulings of the convergence» (R425 a R430).

## Después de la convergencia

- Revisión independiente y QA en el navegador: los arreglos son `ea8bbad` (F1 a F8; R431 a R435 y D-E08-75 a D-E08-77). El más grave, un Miembro con más días jugados que posibles daba una puntuación nula y rompía el ranking para todos.
- Los límites aceptados están en `CONTRACTS-8.3.md`, «Accepted, and noted».
- La simplificación es `9b9c6df`: sin cambios de comportamiento.
- Los documentos se ajustaron a lo construido en `cbb6214`.
- `origin/main` se fusionó en `f59b1d4`.

## Cifras

Sobre el código final, con `origin/main` ya fusionado: `pnpm test` 9.959 pruebas superadas (`apps/api` 8.568, `rules` 1.093, `contracts` 285, `content` 13). En el navegador, `ranking.spec.ts` es nuevo, `pnpm e2e:ci` tiene 75 pruebas superadas y `pnpm e2e`, 2.461 superadas y 1 omitida, ejecutada una vez. `lint`, `typecheck` y `art:check`, sin errores. `pnpm e2e:all` no está entre las comprobaciones hechas: solo se exige antes de publicar en producción.

## Verification & AC Proof

`wall/` es `apps/api/test/wall/`. «Unidad» son `ranking.unit.test.ts` y `weeks.unit.test.ts` de `features/metrics`. «Node» es `apps/api/test/node/ranking.test.ts`. «Navegador» es `e2e/specs/ranking.spec.ts`. El reparto de cada requisito está en `CONTRACTS-8.3.md`.

| ID | Implementación | Evidencia | Resultado |
|---|---|---|---|
| E08-REQ-54, E08-REQ-55 | `http/wall-routes.ts`, `policy.ts`, `contracts/wall.ts` | `wall/ranking-access`, `wall.unit` de los contratos | Pass |
| E08-REQ-56 | `metrics/weeks.ts` | Unidad, `wall/ranking-week`, Navegador | Pass |
| E08-REQ-57 | `metrics/queries.ts` | `wall/ranking` | Pass |
| E08-REQ-58 | `metrics/ranking.ts`, `metrics/weeks.ts` | Unidad, `wall/ranking` | Pass |
| E08-REQ-59, E08-REQ-60 | `metrics/ranking.ts`, `features/clan/roster.ts` | Unidad, `wall/ranking` | Pass |
| E08-REQ-61 | Web `features/wall`, `app/segments.tsx` | Navegador, `wall.spec.ts`, `carodex.spec.ts` (R433) | Pass |
| E08-REQ-62, E08-REQ-64 | Web `features/wall` | Node, Navegador | Pass; sin lector de pantalla real |
| E08-REQ-63 | Web `features/wall` | Navegador | Pass |
| E08-REQ-65 | Web `features/wall` | Node, Navegador | Pass |
| E08-REQ-66 | – | `wall/`, Unidad | Pass |
| E08-REQ-67 | – | Navegador (`@ci`) | Pass en local; la CI corre al abrir la pull request |
| E08-REQ-72 | `0016_activity_actor_day.sql` | `node/sql-and-migrations` | Pass en local; la migración remota está pendiente |
| E08-REQ-73 | `metrics/queries.ts` | `wall/ranking-cost` | Pass en D1 local: de 611 a 971 filas con 40 Miembros |
| OKR-1 | Los días jugados salen de los mismos hechos que OKR-1 | `wall/ranking` | No se mide hasta que el juego abra |
| INV-1 | Solo nombre, posición y barra de cada Familia | `wall/ranking-access`, Navegador | Pass; lo que se puede deducir está aceptado (D-E08-75) |
| INV-6, INV-10 | Nada nuevo se guarda, solo el índice; se calcula en el servidor en cada lectura | `wall/ranking-access`, `wall/ranking-cost`, `node/sql-and-migrations` | Pass |

## Decisiones de construcción

Del responsable de producto, el 2027-01-01: D-E08-62, D-E08-63, D-E08-64 y D-E08-75. Pendientes de su revisión: D-E08-56 a D-E08-59, D-E08-65 a D-E08-74, D-E08-76, D-E08-77, los puntos PINNED y los «Decidido por el orquestador» de `CONTRACTS-8.3.md`. D-E08-60 y D-E08-61 están sustituidas. También D-E08-06, D-E08-07 y R-E08-02, tomadas al refinar.

## Diferencias con los documentos

- Corregidas: el estado de «Ranking» en el sistema UX, el día de los ejemplos en `tickets.toml` y en el diseño, el mapa de código del diseño y R296 en `CONTRACTS-8.1.md`.
- Sin corregir, porque recogen una decisión distinta de lo construido: `DESIGN.md`, «Tarjeta del ranking», dice que el nombre ocupa «hasta dos líneas», y lo construido no lo corta nunca (D-E08-59); la espina de arquitectura dice que el filtro de retirados vive en `clan` y `care` y que ninguna épica escribe el suyo, y `listMemberDays` de `features/metrics` tiene el suyo.

## NO VERIFICADO

Solo lo puede comprobar una persona o un entorno desplegado:

- Las filas leídas y la CPU de `GET /api/ranking` en una D1 desplegada, y `0016` sobre una D1 que ya tiene hechos.
- Un lector de pantalla real, un móvil real y Safari en un iPhone, también el foco tras «Ver más» (R435).
- Si un niño entiende las barras, «Lo de hoy se cuenta mañana» y «La semana pasada», y si alguna Familia se siente señalada.
- Nada en `preview`, que se verificará después de abrir la pull request.

## Pendiente

- La pull request, su ejecución de CI, la verificación en `preview` y la aprobación del responsable de producto.
- Los pasos humanos 13 a 17 de `docs/process/pasos-humanos.md`, sección «Épica E08».
- Decidir si el ranking sale en el primer lanzamiento (D-E08-24, OQ-1).
- El paso de `built` a `done`, después de la fusión.
