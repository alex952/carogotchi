---
title: "Quien vuelve ve lo que pasó mientras no estaba"
ticket: 2
status: built
interactive: false
review: "pending"
baseline_revision: "66f4fdd"
---

# Historia 8.2 – resultado de la construcción

Commit de contratos: `5a3b2f9`. Implementación: `0a52cc4` (API) y `d64f49f` (web). Pruebas de aceptación: `d128437`. Convergencia: `bda5b97`, después de las fusiones `cbae708` y `810f4a6`.

## Qué se construyó

La tabla `activity_seen` (`0015_activity_seen.sql`), `GET /api/while-away`, `POST /api/while-away/seen`, el paso de la entrada antes de Casa y al volver otro Día del Clan, las pantallas del huevo de amistad, de cada Cita con la escena de E07 y del resumen con «Así están ahora», «Responder», «¡Vale!» y la capa de regalo en Casa. Conecta E07-REQ-57: la Cita se reproduce con la escena de E07 y en el Muro lleva su icono.

## Convergencia

Lo que se resolvió al unir las pistas está en `apps/api/test/CONTRACTS-8.2.md`, «Rulings of the convergence» (R368 a R377). Se corrigió un fallo de la construcción, con una prueba que fallaba antes. Mutaciones: 49 fallos inyectados en la web y en sus uniones; las pruebas nuevas y ampliadas cubren los diez que escaparon.

## Cifras de la épica

En `4cdb0df`, el último commit de código y pruebas: `pnpm test` 9.589 pruebas superadas (`apps/api` 8.224, `rules` 1.093, `contracts` 259, `content` 13). En el navegador, `wall.spec.ts` y `while-away.spec.ts` son nuevos, `pnpm e2e:ci` tiene 74 pruebas superadas y `pnpm e2e`, 2.421 superadas y 1 omitida, ejecutada dos veces sobre el código final. `lint`, `typecheck` y `art:check`, sin errores. `pnpm e2e:all` no está entre las comprobaciones hechas: solo se exige antes de publicar en producción.

Después de las dos historias:

- Revisión independiente de la épica: ningún hallazgo Critical ni High, uno Medium y cuatro Low. El Medium era que el cursor del Muro dejaba a quien preguntaba elegir un instante; se corrigió firmando el cursor (D-E08-48). De los Low, tres están corregidos y el de las filas leídas se acepta según AD-116.
- QA exploratorio en el navegador: ningún Blocker ni Major, dos Minor y uno Cosmetic, todos corregidos.
- Los arreglos de la épica son `7467280` y la simplificación, `647336c`, `ec9df83`, `c751f7d`, `81a6033`, `9d0a422` y `4cdb0df` (R377 a R386 en `apps/api/test/CONTRACTS-8.1.md` y `CONTRACTS-8.2.md`).
- Los documentos se ajustaron a lo construido en `60c8362`.

## Verification & AC Proof

`wall/` es `apps/api/test/wall/`. «Node» es `apps/api/test/node/while-away.test.ts`. «Navegador» es `e2e/specs/while-away.spec.ts`. El reparto de cada requisito está en `CONTRACTS-8.2.md`.

| ID | Implementación | Evidencia | Resultado |
|---|---|---|---|
| E08-REQ-30, E08-REQ-68 | `0015_activity_seen.sql` | `wall/seen-schema`, `wall/mark`, `node/sql-and-migrations` | Pass en local; la migración remota está pendiente |
| E08-REQ-31, E08-REQ-32 | `features/wall/while-away.ts`, `policy.ts` | `wall/while-away-access`, `wall/while-away`, `wall.unit` de los contratos | Pass |
| E08-REQ-33, E08-REQ-34, E08-REQ-35 | `features/wall/while-away.ts`, `features/activity` | `wall/while-away`, `wall/while-away-cost` | Pass |
| E08-REQ-36, E08-REQ-37, E08-REQ-38 | `features/wall/while-away.ts` | `wall/while-away-dates-eggs`, `wall/while-away` | Pass |
| E08-REQ-39, E08-REQ-40 | `features/wall`, `features/activity` | `wall/mark`, `wall/while-away-access` | Pass en D1 local |
| E08-REQ-41, E08-REQ-42, E08-REQ-69 | Web `features/wall`, paso de la entrada | Node, Navegador | Pass |
| E08-REQ-43, E08-REQ-44, E08-REQ-45, E08-REQ-46 | Web `features/wall`, `DateScreen` | Node, Navegador | Pass |
| E08-REQ-47 | Web `features/wall` | Node, Navegador | Pass |
| E08-REQ-48, E08-REQ-49 | Web `features/wall` | Navegador | Pass |
| E08-REQ-50, E08-REQ-52 | – | `wall/` | Pass en D1 local |
| E08-REQ-51 | – | Navegador (`@ci`) | Pass en local |
| E08-REQ-53 | – | Una persona en `preview`, con dos móviles | NOT VERIFIED |
| E08-REQ-70, E08-REQ-71 | Web `features/wall` | Node, Navegador con el reloj de la página adelantado | Pass; no probado con un móvil dormido durante días |
| E07-REQ-57 | `DateScreen` en «Mientras no estabas», icono de Cita en el Muro | Navegador, `while-away.spec.ts` y `wall.spec.ts` | Pass |
| OKR-3 | «Responder» envía un Emote como en una Visita | Navegador | No se mide hasta que el juego abra |
| INV-1, INV-4, INV-6, INV-10 | Política, solo Emotes, sin guardar cuándo, marca en el servidor | `wall/while-away-access`, `wall/while-away`, `wall/mark` | Pass |

## Decisiones de construcción

Aprobadas por el responsable de producto el 2026-12-31: D-E08-11, D-E08-12, D-E08-14 y D-E08-21 a D-E08-23. Pendientes de su revisión: D-E08-32 a D-E08-47, D-E08-49, D-E08-50, D-E08-53 a D-E08-55, los puntos PINNED y los «Decidido por el orquestador» de `CONTRACTS-8.2.md`. También D-E08-04 y D-E08-05, tomadas al refinar.

## Diferencias con los documentos, ya corregidas

- La tabla `activity_seen`, el límite de «¡Vale!» y lo que cuesta cada lectura están en la espina de arquitectura (1.5.14); las esperas, el foco, el anillo de la mascota y las cuatro contradicciones escaladas, en el sistema UX; y los cambios del texto de aceptación, en la épica, su diseño y la historia.

## NO VERIFICADO

- E08-REQ-53, dos móviles.
- Safari, un móvil real, un lector de pantalla y un móvil dormido durante días.
- Dos marcas en el mismo instante en una D1 desplegada y nada en `preview`, que se verificará después de abrir la pull request.

## Pendiente

- La pull request, su ejecución de CI, la verificación en `preview` y la aprobación del responsable de producto.
- Los pasos humanos de `docs/process/pasos-humanos.md`, sección «Épica E08».
- El paso de `built` a `done`, después de la fusión.
