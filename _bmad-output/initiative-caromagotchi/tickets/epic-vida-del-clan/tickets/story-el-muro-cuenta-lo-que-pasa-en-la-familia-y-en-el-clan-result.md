---
title: "El Muro cuenta lo que pasa en la Familia y en el Clan"
ticket: 1
status: built
interactive: false
review: "pending"
baseline_revision: "66f4fdd"
---

# Historia 8.1 – resultado de la construcción

Diseño puesto al día con el código de E01 a E07: `4ef2353`. Commit de contratos: `10263a5`. Implementación: `2894836` (API) y `84c7c9b` (web). Pruebas de aceptación: `53547e8`. Convergencia: `1b60e1c`, después de las fusiones `7af4772`, `056dd52` y `0812c0d`. Antes, `1c9936d` corrigió los botones de envío de la Visita con las Ayudas gastadas (D-E08-15 y D-E08-25).

## Qué se construyó

La pestaña Muro, cuarta de cinco, con los segmentos «Familia» y el del Clan, `GET /api/wall` con páginas de 20 entradas de los últimos 30 Días del Clan y cursor firmado, los nueve tipos de entrada, «ha enfermado» mientras dura, «Visitar» y la vuelta al Muro, «Ver más», el refresco, la migración `0014_activity_wall_indexes.sql` y los cinco iconos `wall-*`, aprobados por el responsable de producto el 2026-12-31 (D-E08-27).

## Convergencia

Lo que se resolvió al unir las pistas está en `apps/api/test/CONTRACTS-8.1.md`, «Rulings of the convergence» (R320 a R326). Se corrigieron dos fallos de la construcción, cada uno con una prueba que fallaba antes. Mutaciones: 63 fallos inyectados en la web y en sus uniones; las pruebas nuevas cubren los seis que escaparon.

## Cifras de la épica

En `4cdb0df`, el último commit de código y pruebas: `pnpm test` 9.589 pruebas superadas (`apps/api` 8.224, `rules` 1.093, `contracts` 259, `content` 13). En el navegador, `wall.spec.ts` y `while-away.spec.ts` son nuevos, `pnpm e2e:ci` tiene 74 pruebas superadas y `pnpm e2e`, 2.421 superadas y 1 omitida, ejecutada dos veces sobre el código final. `lint`, `typecheck` y `art:check`, sin errores. `pnpm e2e:all` no está entre las comprobaciones hechas: solo se exige antes de publicar en producción.

Después de las dos historias:

- Revisión independiente de la épica: ningún hallazgo Critical ni High, uno Medium y cuatro Low. El Medium era que el cursor del Muro dejaba a quien preguntaba elegir un instante; se corrigió firmando el cursor (D-E08-48). De los Low, tres están corregidos y el de las filas leídas se acepta según AD-116.
- QA exploratorio en el navegador: ningún Blocker ni Major, dos Minor y uno Cosmetic, todos corregidos.
- Los arreglos de la épica son `7467280` y la simplificación, `647336c`, `ec9df83`, `c751f7d`, `81a6033`, `9d0a422` y `4cdb0df` (R377 a R386 en `apps/api/test/CONTRACTS-8.1.md` y `CONTRACTS-8.2.md`).
- Los documentos se ajustaron a lo construido en `60c8362`.

## Verification & AC Proof

`wall/` es `apps/api/test/wall/`. «Navegador» es `e2e/specs/wall.spec.ts`. El reparto de cada requisito está en `CONTRACTS-8.1.md`.

| ID | Implementación | Evidencia | Resultado |
|---|---|---|---|
| E08-REQ-01, E08-REQ-02 | API `features/wall`, `policy.ts` | `wall/access`, `wall/entries`, `wall.unit` de los contratos | Pass |
| E08-REQ-03, E08-REQ-04 | `features/wall` | `wall/scopes`, Navegador | Pass |
| E08-REQ-05, E08-REQ-06 | `features/wall`, `activity/wall-facts.ts` | `wall/entries` | Pass |
| E08-REQ-07, E08-REQ-08, E08-REQ-09 | `features/wall`, cursor firmado | `wall/pages`, `wall/access`, `wall/cursor` | Pass |
| E08-REQ-10, E08-REQ-11 | `features/wall`, `activity/wall-facts.ts` | `wall/sickness`, `wall/races`, Navegador | Pass |
| E08-REQ-12, E08-REQ-13, E08-REQ-14 | `features/wall`, `care/queries.ts`, `clan/roster.ts` | `wall/names`, Navegador | Pass |
| E08-REQ-15 | `0014_activity_wall_indexes.sql` | `wall/cost`, `node/sql-and-migrations` | Pass en local; la migración remota está pendiente |
| E08-REQ-16, E08-REQ-17, E08-REQ-18, E08-REQ-19 | `apps/web/src/features/wall` | Navegador | Pass |
| E08-REQ-20 | `dayLabel` de los contratos y la web | `wall.unit` de los contratos, Navegador | Pass |
| E08-REQ-21 | Iconos `wall-*` | `node/art/wall-icons`, Navegador; arte aprobado el 2026-12-31 | Pass |
| E08-REQ-22, E08-REQ-23, E08-REQ-24, E08-REQ-25, E08-REQ-26 | `apps/web/src/features/wall` | Navegador | Pass |
| E08-REQ-27 | `apps/web/src/features/wall` | Navegador | Pass; sin lector de pantalla real |
| E08-REQ-28 | – | `wall/` | Pass |
| E08-REQ-29 | – | Navegador (`@ci`) | Pass en local |
| OKR-3 | El Muro lleva a la Visita | Navegador | No se mide hasta que el juego abra |
| INV-1, INV-4, INV-6, INV-10 | Política, esquemas cerrados, lectura sin escrituras | `wall/access`, `wall/entries`, `wall/races` | Pass |

## Decisiones de construcción

Aprobadas por el responsable de producto el 2026-12-31: D-E08-09, D-E08-10, D-E08-13, D-E08-15 a D-E08-20, D-E08-24 y D-E08-27. Pendientes de su revisión: D-E08-25, D-E08-26, D-E08-28 a D-E08-31, D-E08-48, D-E08-51 a D-E08-53, los puntos PINNED y los «Decidido por el orquestador» de `CONTRACTS-8.1.md`. También D-E08-01 a D-E08-03, tomadas al refinar.

## Diferencias con los documentos, ya corregidas

- El cursor firmado, lo que cuesta cada lectura y el límite conocido de filas leídas están en la espina de arquitectura (1.5.14); las esperas, el foco y la banda sin conexión, en el sistema UX; y los cambios del texto de aceptación, en la épica, su diseño y la historia.

## NO VERIFICADO

- Safari, un móvil real, el «atrás» del sistema desde una Visita y un lector de pantalla.
- La migración `0014` sobre una D1 que ya tiene hechos.
- La CPU y las filas leídas de AD-116 en un despliegue y nada en `preview`, que se verificará después de abrir la pull request.

## Pendiente

- La pull request, su ejecución de CI, la verificación en `preview` y la aprobación del responsable de producto.
- Los pasos humanos de `docs/process/pasos-humanos.md`, sección «Épica E08».
- El paso de `built` a `done`, después de la fusión.
