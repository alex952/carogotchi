---
title: "Amistad entre Carogotchis – Diseño técnico"
template: arch-epic
label: "Epic Technical Design"
version: 1.0.0
category: delivery
status: final
created: "2026-12-27"
updated: "2026-12-31"
sources:
  - ../epic-amistad-entre-carogotchis.md
  - ../tickets/story-dos-carogotchis-tienen-una-cita-y-su-amistad-sube.md
  - ../tickets/story-la-amistad-entre-familias-distintas-concede-huevos-de-amistad.md
  - ../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md
  - ../../../prd-caromagotchi/prd-caromagotchi.md
  - ../../../ux-system-caromagotchi/EXPERIENCE.md
companions:
  - contract.yaml
---

# Amistad entre Carogotchis – Diseño técnico

## Table of Contents

- [Context and inherited spine](#context-and-inherited-spine) – qué se hereda y qué decide este documento
- [Codebase grounding](#codebase-grounding) – costuras construidas o diseñadas que se amplían
- [Story seam contracts](#story-seam-contracts) – rutas, reglas, permisos, reparto por historia y pruebas
- [Data schema and migrations](#data-schema-and-migrations) – la tabla `friendships` y las filas que se reutilizan
- [Reglas de la Cita y la Amistad](#reglas-de-la-cita-y-la-amistad) – contenido, funciones puras y ejemplos
- [Component and state flows](#component-and-state-flows) – estados, orden de una petición, lotes, carreras y pantallas
- [Invariants and decisions](#invariants-and-decisions) – AD-100 a AD-106
- [Security and privacy](#security-and-privacy) – amenazas, registros y datos de menores
- [Test strategy](#test-strategy) – qué prueba cada capa
- [Portability](#portability) – reserva de AWS
- [Spine impact and deferred](#spine-impact-and-deferred) – enmiendas a la columna y lo aplazado
- [Open questions](#open-questions) – decisiones pendientes de revisión
- [Assumptions](#assumptions) – lo que nadie había fijado

## Context and inherited spine

Este documento fija lo que comparten las historias 7.1 y 7.2 de [E07](../epic-amistad-entre-carogotchis.md). Construye sobre [el diseño de E02](../../epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md) (vista, `advance`, hechos, recibos, `daily_usage`, `usageBelow` y visibilidad), [el de E05](../../epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md) (varios Carogotchis, descanso, concesiones `pending`, `egg.claim`, `pick` y Carodex) y [el de E06](../../epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md) (Visita, `daily_usage` de las Interacciones, `interactions` y módulo `social`). Las tres están construidas. La forma de la ruta nueva y de las dos ampliaciones está en [contract.yaml](./contract.yaml).

| Historia | Qué entrega | Tras |
|---|---|---|
| 7.1 – Dos Carogotchis tienen una Cita y su Amistad sube | Contenido, reglas, migración, `carogotchi.date`, Límite, Visita ampliada, hoja de elección, escena y `okr3` | 6.3 y 5.1 |
| 7.2 – La Amistad entre Familias distintas concede huevos de amistad | Hitos, dos concesiones `pending`, sorteo de Especie, pantalla del Huevo, contramétrica y carrera del hito | 7.1 y 5.3 |

- **Capacidad:** interacción social y amistad (CAP-5) y huevos de amistad (CAP-4). **OKR:** interacciones entre familias (OKR-3) y huevos de amistad (OKR-4).
- **Invariantes:** acceso solo del clan (INV-1), huevos solo por jugar (INV-3), sin texto libre (INV-4), cada uno cuida lo suyo (INV-7: la Cita es, junto a las Interacciones de E06, la única vía de tocar un Carogotchi ajeno), Interacciones con límite (INV-8) y estado compartido único (INV-10).
- **Cierra:** OQ-9 (umbral y repetición) y la decisión aplazada de la columna «Umbral, hitos y repetición de la Amistad». Aplica A-11 del PRD: cada dueño recibe un Huevo.
- **Fuera:** la Cita en directo es de E10; «Mientras no estabas», donde el dueño ausente ve la Cita, es de E08. Quien se construya segundo conecta la escena de Cita (E07-REQ-57).

| Decisión heredada de la [columna](../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md), E02, E05 o E06 | Qué obliga aquí |
|---|---|
| Reglas puras (AD-2) | Puntos, nivel, hitos y efecto de la Cita son funciones de `packages/rules` |
| Un solo camino (AD-4) | La web envía qué Carogotchi va y, para comprobarlo, qué perfil enseña (D-E06-12); nunca puntos, Especie ni resultado |
| Lote con guardas (AD-5) | La Cita guarda las versiones de los dos Carogotchis en el mismo lote |
| Recibos y Límites (AD-6, AD-41, AD-94) | `commandId` y Límite `date` sobre `daily_usage`; el tope de 400 comandos no cuenta las Citas |
| Concesiones y Amistad con clave única (AD-7) | Una fila por pareja ordenada y `friendship:{friendshipId}:{milestone}:{memberId}` |
| Actividad que solo crece (AD-8) | `interaction.date`, `friendship.level_up` y `egg.granted`, solo con ids |
| Lo que hace un familiar nunca llena un medidor (D-E06-93) | La Alegría de los dos sube como mucho hasta 5760 (D-E07-11 y D-E07-12) |
| Visibilidad en un sitio (AD-46) | Quien descansa o es de un retirado es `not_found` y no participa |
| Huevos pendientes (AD-73) | El Huevo de amistad usa el mismo camino que los de E05 |
| Migraciones que solo añaden (AD-19) | Una tabla nueva, sin datos |
| Retirada reversible (AD-20) | La Amistad se conserva oculta y no avanza |
| Portabilidad (AD-22) | SQL portable y guardas con nombre |

## Codebase grounding

Leído en este worktree el 2026-12-30, con E01 a E06 construidas y antes del paso 0 de la 7.1. Los nombres son los del código. Lo que fija el paso 0, regla a regla, está en `apps/api/test/CONTRACTS-7.1.md` (R133 a R202) y, para la 7.2, en `apps/api/test/CONTRACTS-7.2.md` (R203 a R259).

| Costura | Qué hay hoy | Qué amplía esta épica |
|---|---|---|
| `apps/api/src/store/store.ts` | `VersionedTable = 'families' \| 'members' \| 'carogotchis' \| 'streaks'`; `SocialUse = 'help' \| 'gift' \| 'emote' \| 'visit'`; `Batch { guards, statements, facts }` | `VersionedTable` admite `friendships` y `SocialUse`, `date`. Ninguna guarda nueva |
| `apps/api/src/platform/cloudflare/d1-store.ts` | `versionIs` busca por `id` (en `streaks`, por `member_id`); un `CHECK` de guarda o `UNIQUE constraint failed` son `RetryableStoreError` | Nada: la tabla nueva tiene `id` y `version` |
| `apps/api/src/http/policy.ts` | Reglas `ofAnother` (Interacciones) y `ownerOnly` (cuidado) | `carogotchi.date: ofAnother` y `carogotchi.joinDate: ownerOnly`, sin reglas nuevas |
| `apps/api/src/http/social-routes.ts` y `route-parts.ts` | Rutas de E06 con `loadClanCarogotchi`, `peopleOf`, `memberOf` y `judged`; el `Call` de la tubería lleva `seed` | La ruta `idempotent` de la Cita. Ningún módulo de `features` importa `http`: `carogotchi.joinDate` se juzga en la ruta |
| `apps/api/src/features/activity/facts.ts` | `newFact` pone siempre `otherCarogotchiId: null` y no lo admite como entrada | `FactInput` gana `otherCarogotchiId`, opcional |
| `apps/api/src/features/care/` | `advanceJudged`, `readJudged`, `requireProfile`, `save` y `factsOf` en `command-parts.ts`; `planRelativeCare` y `lookAtRelative` en `relative.ts`; `listCarogotchisOf` en `queries.ts` | Un archivo nuevo, `date.ts`, con `planDateCare` |
| `apps/api/src/features/usage/daily-usage.ts` | `dailyUsage` (con la lista de tipos en su SQL) y `consumeDaily` | El tipo `date` en los dos |
| `apps/api/src/features/social/` | `interactions.ts` (`interactionsOf`, `nextUse`, `saveInteraction`), `page.ts` (`readPage`) | `interactions.date` y, en la Visita, `friendships` y `crossFamily` |
| `apps/api/src/features/grants/grants.ts` | `EggWinReason = Exclude<EggGrantReason, 'adoption'>`, `eggGrantKey` (con un `switch` exhaustivo), `grantEgg` y `listPendingEggs` | 7.2: `friendshipEggKey` y `grantEgg` con `reason` `friendship`. `eggGrantKey` y `dueEggGrant` siguen siendo solo de lo que gana uno mismo (`OwnEggReason`) |
| `apps/api/src/features/collection/eggs.ts` | `dueEggGrant`, solo para el dueño que actúa y con `origin` `normal` fijo | 7.2: `speciesHeld`. `dueEggGrant` no sirve para la Cita |
| `apps/api/src/features/metrics/queries.ts` | `ACTIVE_TYPES` ya cuenta `interaction.date`; `CROSS_FAMILY_TYPES` no | 7.1: `CROSS_FAMILY_TYPES`. 7.2: la contramétrica |
| `packages/rules/src/` | `care.ts` (el tope de un familiar, `relativeCap` y `raisedByRelative`, y `settled` no se exportan) y `pick.ts` (`pick` y `nextSeed`) | `friendship.ts`; `care.ts` exporta lo que `applyDate` necesita, sin copiar el tope |
| `packages/content/src/` | `limits.json` `{ help, gift, emote, visit }`; Trenzo y Farolete con `origin` `friendship` | `date` y `friendship.json` |
| `packages/contracts/src/` | `interactions.ts`, `clan-view.ts` (`carogotchiPageSchema`), `activity.ts` (un `payload` estricto por tipo), `collection.ts` (`eggGrantReasonSchema`, cerrado: `adoption`, `streak` y `evolve`), `carogotchi.ts` (`stateChangedDetailsSchema`) y `metrics.ts` | Ver [Rutas](#rutas) |
| `apps/api/migrations/` | `0001` a `0012` | `0013_friendships` (así se construyó) |
| `apps/api/test/` | `entry/all-routes.test.ts`, `social/inv7.test.ts` (lista cerrada), `support/examples.ts`, `support/pending.ts` (rutas sin lógica todavía) y `support/database.ts` (`TABLES`) | Una entrada de la Cita en cada uno y `friendships` en `TABLES`. Carpeta `friendship` en `vitest.config.ts` |
| `apps/web/src/features/visit/` | `visit-screen.tsx`, `send-buttons.tsx` (`SendKind`), `limit-row.tsx`, hojas de Regalo y Emote | Tarjeta «Amistad», botón «Cita», hoja, diálogo y escena |
| `apps/web/src/features/home/prize-screen.tsx` y `features/entry/entry.tsx` | `PrizeScreen` con el título fijo «¡Huevo nuevo!» y paso `prize`; `becauseOf` no dice nada de un motivo que no conoce | 7.2: el título según el motivo y el paso desde la Visita |
| `apps/web/src/scene/` y `apps/web/art/` | `PetScene` pinta un solo Carogotchi; las capas de `layers.png` se repiten sin fin | Escena de dos y capa `date-hearts`, que se ve una sola vez y se queda en el último fotograma |

## Story seam contracts

### Rutas

| Ruta | Acción | Quién | `commandId` | Historia |
|---|---|---|---|---|
| `POST /api/carogotchis/{id}/date` | `carogotchi.date` | Sesión, no dueño del visitado | Sí | 7.1 |
| `GET /api/carogotchis/{id}` (ampliada) | `carogotchi.read` | Sesión | – | 7.1 |

Se amplía además `GET /api/admin/metrics` (`metrics.read`): `okr3` en 7.1 y `counters.okr4TopFamilyPair` en 7.2.

Petición: `{ "commandId", "memberId", "withCarogotchiId" }`, estricta. `{id}` es el visitado, `withCarogotchiId`, el propio y `memberId`, el perfil que enseña la pantalla, que se comprueba y nunca es quien actúa (D-E06-12). El Huevo de `granted` se trae después con `POST /api/eggs/{id}/claim` (`egg.claim` de E05), donde `id` es su `grantId`. Respuesta 200:

```ts
{ serverNow, carogotchi /* visitado, sin actions */, own /* propio, con actions */,
  friendship: { level, points, crossFamily, nextEggAt: number | null, leveledUp },
  granted: { kind: 'egg', grantId, speciesId, reason: 'friendship' }[] /* solo el del actor, 0 o 1 */,
  interactions /* las de E06 más date: { used, max } */ }
```

`GET /api/carogotchis/{id}` gana `interactions.date`, `friendships: { myCarogotchiId, level, points, nextEggAt }[]` y `crossFamily`.

Esquemas:

- `interactions.ts`: petición y respuesta de la Cita, vista de Amistad e `interactions.date`. `max` es un entero de 1 o más, no una constante (D-E06-15). `date` se envía siempre, pero su esquema admite que falte: un recibo de una Ayuda, un Regalo o un Emote guardado antes de E07 no lo lleva (como `granted` en E04 y `resting` en E05), y entonces la web conserva el que tenía.
- `clan-view.ts`: `friendships` y `crossFamily` en `carogotchiPageSchema`. La lista no lleva máximo: hoy son 3 por `homeMax`, que es contenido.
- `activity.ts`: `payload` de `interaction.date` y `friendship.level_up` (7.1) y la variante de amistad de `egg.granted` (7.2), como unión de dos formas estrictas: con `reason` `friendship` son obligatorios los ids de la Amistad y con otro motivo no se admiten.
- `carogotchi.ts`: motivo `own_unavailable`.
- `collection.ts` (7.2): `friendship` en `eggGrantReasonSchema`, que es una lista cerrada porque un hecho no se corrige (D-E05-17). El `reason` de una respuesta ya es una cadena abierta y la web ignora un motivo que no conoce.
- `metrics.ts` (7.2): `counters.okr4TopFamilyPair`.

### Reglas que el esquema no expresa

- **Quién puede ir a la Cita (propio):** es del actor, está en casa (no descansa), no es Huevo, está despierto y no está enfermo, todo tras `advance` hasta `now`. Si no, `state_changed` `own_unavailable`. Triste sí puede ir.
- **A quién se visita:** visible, de otro Miembro (de mi Familia o de otra), no Huevo (`egg`) y despierto (`asleep`). Enfermo y triste sí.
- **Orden completo de las respuestas** (tras sesión, PIN, `not_found` del visitado, `forbidden` si es propio y el recibo; un cuerpo mal formado se rechaza antes de todo): (0) `memberId` que no es el de la sesión, `forbidden`; (1) `withCarogotchiId` mal formado, inexistente u oculto, `validation_failed`, y visible pero de otro Miembro, `forbidden`; (2) motivo de juego, `own_unavailable`, `egg` o `asleep`, por ese orden; (3) `daily_limit_reached`. Es el orden de E02, E04 y E06.
- **Motivos:** se suman a los de E06 (que incluyen `no_item`) solo `own_unavailable`. Todos se comprueban sobre los dos estados ya avanzados: quien se despierta solo al llegar la Energía a 7200 ya puede participar.
- **`withCarogotchiId`:** si está mal formado, no existe, es de una Especie que el contenido no conoce o es un Carogotchi ajeno que quien pide no puede ver (de un retirado o que descansa), `validation_failed` con `details.fields: ["withCarogotchiId"]`; las dos respuestas son iguales para no revelar que existe. Si es de otro Miembro y visible, `forbidden`. El propio que descansa es `own_unavailable`.
- **Límite:** 1 Cita por Miembro y Día del Clan, gane quien gane puntos y vaya el Carogotchi que vaya. Es la última comprobación, después del motivo de juego, la hace `nextUse` de `social` como en los demás Límites (D-E06-92) y se repite con `usageBelow` dentro del lote. El tope de 400 comandos de E02 no aplica.
- **Puntos:** dependen solo del bienestar del **visitado** tras `advance` y **antes** de sumar la Alegría de la Cita: 2 si `well`, 1 si `sad` o `sick`. Nunca 0.
- **Efecto:** cada uno gana hasta 1440 de Alegría, sin gasto de Energía y con tope 5760, el propio y el visitado (D-E07-12). Quien ya está en 5760 o por encima no gana ni pierde nada y la Cita se acepta igual, con los mismos puntos. `not_needed` no es un motivo de la Cita. No cuenta como Ayuda (no mueve `sick_help_count`), ni como cuidado (no hay `care.performed`, racha ni Objeto) ni saca de `sick`.
- **Un rechazo no escribe nada:** ni estado, ni uso, ni recibo (D-E06-08).
- **`friendship.level`** es `levelOf(points)` calculado al responder; `leveledUp` compara con el nivel de los puntos anteriores.
- **`nextEggAt`:** `null` si la pareja es de la misma Familia; si no, `nextEggAt(points)`.
- **Especie desconocida entre los propios:** uno propio de una Especie que el contenido no conoce no sale en `friendships` y la Visita se lee igual (como D-E06-46).
- **`friendships`:** una entrada por cada Carogotchi propio en casa que no sea Huevo (si no hay ninguno, `[]` sin consultar `friendships`), en el orden de `listCarogotchisOf` de `care/queries.ts` (`created_at`, `id`), dormidos y enfermos incluidos. Sin fila, `level` 0 y `points` 0 (`nextEggAt` 20 o `null`). Sobre un Carogotchi propio (`interactions: null`), `friendships` es `[]` y `crossFamily`, `false`. `crossFamily` es la comparación de la Familia del actor con la del dueño; no depende de que haya fila.
- **`GET` no escribe:** `advance` en memoria (AD-45).
- **Sin pareja del mismo dueño:** visitar el propio es `forbidden` por política, con cualquier rol.

### Matriz de permisos

Todo lo que no aparece se deniega. Ningún rol de administración añade permisos.

| Acción | Sin sesión | PIN temporal | Visitado propio | Visitado ajeno en casa (mi Familia u otra) | Visitado inexistente, de un retirado o que descansa |
|---|---|---|---|---|---|
| `carogotchi.date` | `unauthenticated` | `forbidden` | `forbidden` | Sí | `not_found` |
| `carogotchi.read` | `unauthenticated` | `forbidden` | Sí, sin Interacciones | Sí | `not_found` |

`metrics.read` no cambia: solo el Administrador del Clan; los demás, `forbidden`.

| `withCarogotchiId` | Respuesta |
|---|---|
| Propio en casa, apto | Se resuelve |
| Propio que descansa, Huevo, dormido o enfermo | `state_changed` `own_unavailable` |
| Ajeno visible (incluido el propio visitado) | `forbidden` |
| Ajeno oculto, inexistente o de una Especie sin contenido, también si es propio | `validation_failed` |
| Mal formado | `validation_failed`, con el cuerpo, antes que la sesión |

Orden de las negativas: cuerpo mal formado (también `withCarogotchiId`), sesión, visibilidad del visitado (`not_found`), dueño del visitado (`forbidden`) y, ya en la ruta, `memberId`, el propio, el motivo de juego y el Límite. La comprobación del propio también vive en `policy.ts`: la ruta lee `withCarogotchiId` con `loadClanCarogotchi` y pregunta por `carogotchi.joinDate`, que es la regla `ownerOnly` sin ruta propia (A-E07-2). De esa regla, `not_found` se responde como `validation_failed` y `forbidden`, como `forbidden`. El propio que descansa pasa la regla y lo rechaza `applyDate`.

### Reparto por historia

El «paso 0» se confirma antes de abrir las pistas de pruebas y de implementación. La ruta de paso 0 queda registrada con su `action` y responde `internal`.

| Historia | Migración | Esquemas y contenido | Paso 0 |
|---|---|---|---|
| 7.1 | `0013_friendships` | `packages/content`: `friendship.json`, `friendship-schema.ts`, `date: 1` en `limits.json` y `limits-schema.ts`; `interactions.ts` (petición, respuesta y vista), `clan-view.ts`, `activity.ts` (`payload` de `interaction.date` y `friendship.level_up`) y `carogotchi.ts` (`own_unavailable`) | Migración; esquemas y contenido; ruta y 2 acciones, con su fila en `CALLS` (`all-routes.test.ts`), en `support/examples.ts`, en `PENDING` (`support/pending.ts`) y en `test/social/inv7.test.ts`, donde la Cita entra en la lista cerrada con las columnas `happiness` y `version`; firmas de todo `rules/src/friendship.ts`; módulo `friendship`; `friendships` en `VersionedTable` y `date` en `SocialUse`; `otherCarogotchiId` en `newFact`; `friendships` en `TABLES` de `apps/api/test/support/database.ts` y en el borrado por Miembro de `e2e/support/database.ts` (antes que `carogotchis`; `emptyDatabase` ya vacía cualquier tabla); carpeta `friendship` en `apps/api/vitest.config.ts`; `data.unit.test.ts` de `content`, que hoy exige que `date` se rechace; etiquetas en `e2e/support/labels.ts` |
| 7.2 | Ninguna | `metrics.ts` (`okr4TopFamilyPair`); `friendship` en `eggGrantReasonSchema`; variante de amistad de `egg.granted` | Firmas de `speciesHeld(store, memberId)` en `collection/eggs.ts`, de `friendshipEggKey` y `grantEgg` en `grants`, de `milestoneEggs(store, milestone)` en `friendship/eggs.ts` y de `okr4FamilyPairs(store, lastDay)` en `metrics`; `date` recibe la semilla de la petición; `collection.unit.test.ts` de `contracts`, que exigía que `friendship` se rechazara; `seedFriendship` y `giveFriendship`, que dejan ya concedidos los hitos de sus puntos. La Cita sigue respondiendo `granted: []` y la contramétrica, ceros. La carpeta `friendship` ya existe |

- Los números de migración son orientativos: la prueba existente exige numeración sin huecos, así que cada migración toma el siguiente número libre en el momento de fusionarse y quien fusiona segundo renumera (AD-19).
- 7.1 implementa todas las funciones de `rules`, `nextEggAt` incluida, porque la vista la devuelve. La respuesta de 7.1 lleva `granted: []`. Una pareja que ya pase de 20 puntos cuando llegue 7.2 recibe su Huevo en su siguiente Cita (AD-103).
- **Orden:** 7.1 → 7.2. E07 va tras E05 y E06, ya construidas, y puede ir a la vez que E08. Chocan `features/social` y `features/visit`, `contracts/src/interactions.ts`, `features/metrics`, `content/src/limits.json`, `policy.ts`, la tabla de rutas y `store`.

### Costuras de prueba

| Necesidad | Cómo |
|---|---|
| Controlar el tiempo y el Día del Clan | `createApp({ …, clock })` y `TestClock` |
| Controlar la Especie sorteada | Puerto de semilla de E02: la prueba fija la semilla (tabla del sorteo) |
| Intercalar la Cita del otro dueño | `Store` de prueba de E01 que ejecuta una función antes del primer `commitBatch` |
| Probar el atraso de hitos | `vi.mock` de `content/data` antes de cargar la aplicación, con `firstEggAt` y `eggEvery` en 10, como en `test/collection/retired-species.test.ts` |
| Sembrar Amistad, uso, descanso y Huevos | SQL directo sobre `friendships`, `daily_usage`, `carogotchis` y `grants`, respetando los `CHECK` (`a < b` y `level`) |
| Navegador | Sin control de reloj ni de semilla: se siembra D1 (Amistad a 19 puntos; en el Huevo ya traído, `warmth = 4` y `last_warmed_at` antiguo) |

## Data schema and migrations

```mermaid
erDiagram
    CAROGOTCHIS ||--o{ FRIENDSHIPS : "es A"
    CAROGOTCHIS ||--o{ FRIENDSHIPS : "es B"
    MEMBERS ||--o{ DAILY_USAGE : consume
    MEMBERS ||--o{ GRANTS : recibe
    CAROGOTCHIS |o--o{ ACTIVITY : "other_carogotchi_id"
```

**`0013_friendships.sql`** (construida con ese número, tras `0012_social`), historia 7.1. Una prueba existente exige numeración sin huecos; cada migración toma el siguiente número libre al fusionarse (AD-19).

```sql
CREATE TABLE friendships (
  id TEXT NOT NULL PRIMARY KEY,
  carogotchi_a_id TEXT NOT NULL REFERENCES carogotchis (id),
  carogotchi_b_id TEXT NOT NULL REFERENCES carogotchis (id),
  cross_family INTEGER NOT NULL CHECK (cross_family IN (0, 1)),
  points INTEGER NOT NULL CHECK (points >= 0),
  level INTEGER NOT NULL CHECK (level BETWEEN 0 AND 5),
  milestones_granted INTEGER NOT NULL DEFAULT 0 CHECK (milestones_granted >= 0),
  created_at INTEGER NOT NULL,
  last_date_at INTEGER NOT NULL,
  version INTEGER NOT NULL,
  CHECK (carogotchi_a_id < carogotchi_b_id),
  UNIQUE (carogotchi_a_id, carogotchi_b_id)
) STRICT;
CREATE INDEX friendships_b ON friendships (carogotchi_b_id);
```

### Notas por columna

| Columna | Regla |
|---|---|
| `id` | UUID v4 del servidor, nuevo en cada intento de creación. Forma parte de `grant_key` |
| `carogotchi_a_id`, `carogotchi_b_id` | La pareja ordenada: `a` es el menor de los dos ids comparados como cadenas (`<` de JavaScript, igual que la comparación binaria de SQL en UUID en minúsculas). Se ordenan los `id` leídos de `carogotchis` |
| `cross_family` | 1 si las Familias de los dos dueños son distintas. Se fija al crear la fila: un Miembro no cambia de Familia |
| `points` | Solo crece (D-E07-08). Sin tope |
| `level` | `levelOf(points)` guardado al escribir; las respuestas lo recalculan |
| `milestones_granted` | Hitos cuyos Huevos ya se concedieron. Siempre 0 si `cross_family = 0` |
| `created_at`, `last_date_at` | Instante de la primera y de la última Cita (`now`). Ninguna retirada los mueve |
| `version` | Empieza en 1; todo `UPDATE` suma 1 |

Ejemplo de orden: con `7b1d4f0a-…` y `3f9e1c22-…`, `a` es `3f9e1c22-…` la visite quien la visite.

### Filas que se reutilizan

| Tabla | Qué escribe E07 |
|---|---|
| `daily_usage` (E02) | `usage_type = 'date'`, `clan_day = clanDay(now)`, `count` 1 |
| `grants` (E02 y E05) | Dos filas por hito: `kind = 'egg'`, `content_id` = Especie, `reason = 'friendship'`, `status = 'pending'`, `grant_key = friendship:{friendshipId}:{milestone}:{memberId}`, `member_id` = el dueño que lo recibe, `carogotchi_id` y `delivered_at` vacíos, `clan_day = clanDay(now)`, `created_at = now`, `version = 1` |
| `activity` (E02) | `other_carogotchi_id` se rellena por primera vez |

### Índices

| Índice | Para qué |
|---|---|
| Clave única `(carogotchi_a_id, carogotchi_b_id)` | Una fila por pareja, lectura de la pareja y lado `a` de la Visita |
| `friendships_b` | Lado `b` de la Visita y de E08 |
| Clave primaria `id` | `versionIs` |

No hay limpieza: las filas no caducan.

## Reglas de la Cita y la Amistad

### Contenido

`packages/content/src/friendship.json`:

```json
{ "pointsWell": 2, "pointsUnwell": 1, "pointsPerLevel": 4, "maxLevel": 5,
  "firstEggAt": 20, "eggEvery": 30, "dateHappiness": 1440 }
```

`limits.json` queda `{ "help": 3, "gift": 1, "emote": 5, "visit": 20, "date": 1 }` (`visit` es el tope de visitas de E06, D-E06-24). El tope 5760 de los dos no está en ningún JSON: se deduce de la regla del medidor lleno (D-E06-93). El esquema exige enteros positivos, `eggEvery` y `firstEggAt` mayores o iguales que `pointsWell` y que `pointsUnwell` (así, con un contenido estable, una Cita nunca cruza dos hitos), `pointsPerLevel >= pointsWell` y `maxLevel <= 5` (el `CHECK` de `level`: subirlo exige migración).

**Qué se protege si cambia el contenido:** los puntos y los Huevos concedidos. Los corazones se calculan al leer (`levelOf`), así que subir `pointsPerLevel` con el juego abierto quitaría corazones a la vista: no se sube.

Las Especies de amistad son las de E05 con `origin = 'friendship'` y `retired = false`, en el orden del catálogo: `trenzo` y `farolete`, sin `rarity` ni `drawWeight`, con 240 minutos entre toques de «Calor»: un Huevo de amistad recién traído no puede eclosionar antes de 4 × 240 = 960 minutos (16 h).

### Funciones de `rules`

`packages/rules/src/friendship.ts`, sin E/S, reloj ni azar propio:

```ts
datePoints(partnerWellbeing: Wellbeing, rules: FriendshipRules): number
levelOf(points: number, rules): number            // min(maxLevel, floor(points / pointsPerLevel))
milestonesReached(points: number, rules): number  // 0 si points < firstEggAt; si no, 1 + floor((points − firstEggAt) / eggEvery)
nextEggAt(points: number, rules): number          // firstEggAt si points < firstEggAt; si no, firstEggAt + eggEvery × milestonesReached(points)
applyDate(own: CareState, partner: CareState, care: CareRules, rules: FriendshipRules): // los dos ya avanzados
  | { ok: true; own: CareState; partner: CareState; points: number }
  | { ok: false; reason: 'own_unavailable' | 'egg' | 'asleep' }
```

`applyDate` recibe los dos estados ya avanzados hasta `now`, como `applyCare`: `care` los avanza con `advanceJudged` y guarda las transiciones pendientes. Comprueba `own_unavailable` (propio con `restedAt`, Huevo, dormido o `sick`), `egg` y `asleep` (visitado), calcula `points` con el bienestar del visitado y suma la Alegría:

- **Los dos:** `max(v, min(v + dateHappiness, 5760))`, con la misma función que la Ayuda y la comida regalada (`raisedByRelative` de `care.ts`, exportada): 5760 se deduce de la regla del medidor lleno y no se copia (D-E06-93 y D-E07-12).

Después recalcula el bienestar como cualquier cuidado (`settled`): un `sick` sigue `sick` y conserva `sickHelpCount`; si no, `sad` cuando alguna estadística está baja (conserva `sad_since`) o `well` cuando ninguna. Puede sacar de `sad` y nunca de `sick`. La suma nunca crea una transición.

El sorteo usa `pick` y `nextSeed(seed) = (seed × 1664525 + 1013904223) mod 2^32`, los dos ya construidos en `packages/rules/src/pick.ts` (E05).

### Sorteo de la Especie de amistad

Para cada dueño: la lista son las Especies de amistad que **ese** dueño no tiene en ninguna forma, ni un Carogotchi nacido, ni un Huevo sin nacer, ni una concesión `egg` `pending`; si las tiene todas, la lista son todas. `pick(lista.map((value) => ({ value, weight: 1 })), seed)`.

`collection` expone `speciesHeld(store, memberId)`, que lee las dos fuentes en una sola consulta para que un `egg.claim` simultáneo no esconda una Especie entre dos lecturas:

```sql
SELECT species_id FROM carogotchis WHERE member_id = ?
UNION
SELECT content_id FROM grants WHERE member_id = ? AND kind = 'egg' AND status = 'pending';
```

Cada sorteo consume la semilla vigente y la avanza. En una petición el orden es Objeto de `careDay`, Objeto de `playDay`, Objeto de hito y Huevo. Una Cita no sortea Objetos, así que el Huevo del actor usa la semilla de la petición y el del otro dueño, `nextSeed(seed)`. La semilla es la misma en los tres intentos.

| Semilla | `nextSeed(seed)` | Actor sin tener ninguna | Otro dueño sin tener ninguna |
|---|---|---|---|
| 0 | 1013904223 | `trenzo` (r = 0) | `farolete` (r = 1) |
| 1 | 1015568748 | `farolete` | `trenzo` |
| 2 | 1017233273 | `trenzo` | `farolete` |
| 7 | 1025555898 | `farolete` | `trenzo` |
| 4294967295 | 1012239698 | `farolete` | `trenzo` |

Con dos candidatas cada uno (ninguno tiene ninguna, o los dos tienen las dos), los dos dueños reciben **siempre Especies distintas**: `nextSeed` cambia la paridad de la semilla. Se acepta: cada dueño, por separado, sigue al 50 %.

| Caso | Lista del dueño | Resultado |
|---|---|---|
| No tiene ninguna | `[trenzo, farolete]` | Según la paridad |
| Ya nació un Trenzo suyo | `[farolete]` | `farolete` con cualquier semilla |
| Tiene un Huevo de Trenzo sin nacer | `[farolete]` | `farolete` |
| Tiene una concesión `pending` de Farolete | `[trenzo]` | `trenzo` |
| Tiene las dos, en cualquier forma | `[trenzo, farolete]` | Según la paridad |

### Niveles, hitos y siguiente Huevo

| `points` | `levelOf` | `milestonesReached` | `nextEggAt` |
|---|---|---|---|
| 0 | 0 | 0 | 20 |
| 3 | 0 (floor 0,75) | 0 | 20 |
| 4 | 1 | 0 | 20 |
| 7 / 8 | 1 / 2 | 0 | 20 |
| 11 / 12 | 2 / 3 | 0 | 20 |
| 15 / 16 | 3 / 4 | 0 | 20 |
| 19 | 4 | 0 | 20 |
| 20 | 5 | 1 (1 + floor(0/30)) | 50 |
| 21 | 5 | 1 | 50 |
| 23 | 5 (min(5, 5)) | 1 | 50 |
| 48 / 49 | 5 | 1 (1 + floor(29/30)) | 50 |
| 50 / 51 | 5 | 2 (1 + floor(30/30)) | 80 |
| 57 | 5 (min(5, 14)) | 2 | 80 |
| 79 | 5 | 2 | 80 |
| 80 / 81 | 5 | 3 | 110 |
| 109 / 110 | 5 | 3 / 4 | 110 / 140 |

**Con el contenido actual, una Cita nunca cruza dos hitos ni dos corazones:** suma como mucho 2, los hitos distan 30 y los corazones 4. Comprobado el 2026-12-27 para todo `points` de 0 a 99 999 con +1 y +2.

`datePoints`: `well` → 2; `sad` → 1; `sick` → 1.

### Ejemplo completo

Pareja de Familias distintas, `milestones_granted = 0`.

| Paso | Entrada | Cálculo | Esperado |
|---|---|---|---|
| 1 | 18 puntos, visitado `sad` | 18 + 1 = 19 | `level` 4, sin Huevo, `nextEggAt` 20, `leveledUp` falso |
| 2 | Al día siguiente, visitado `well` | 19 + 2 = 21 | `level` 5, `leveledUp` cierto; `milestonesReached` 1 > 0: hito 1, dos concesiones `friendship:{id}:1:{memberId}`; `nextEggAt` 50 |
| 3 | 48 puntos, `milestones_granted = 1`, visitado `well` | 48 + 2 = 50 | `milestonesReached` 2 > 1: hito 2, dos concesiones; `nextEggAt` 80; `leveledUp` falso |
| Variante | Misma Familia, 19 puntos, visitado `well` | 19 + 2 = 21 | `level` 5, sin Huevo, `milestones_granted` 0, `nextEggAt` `null` |

### Atraso de hitos

La Cita concede el hito `milestones_granted + 1` cuando `milestonesReached(puntos nuevos) > milestones_granted`, así que un atraso se recupera de uno en uno. Con `firstEggAt` y `eggEvery` bajados a 10, pareja con 48 puntos y el hito 1 concedido (`milestonesReached(48)` = 4), visitado `well`:

| Cita | Puntos | `milestonesReached` | Hito concedido | `milestones_granted` |
|---|---|---|---|---|
| 1 | 50 | 5 | 2 | 2 |
| 2 | 52 | 5 | 3 | 3 |
| 3 | 54 | 5 | 4 | 4 |
| 4 | 56 | 5 | 5 | 5 |
| 5 | 58 | 5 | ninguno | 5 |
| 6 | 60 | 6 | 6 | 6 |

En seis Citas se conceden los hitos 2 a 6, como mucho uno por Cita.

### Ejemplos de `applyDate`

Cría de Musguín despierta (3/2/3/2), orden `food`/`hygiene`/`happiness`/`energy`. «Antes» es el visitado tras `advance`.

| N.º | Antes | Cálculo | Visitado después | Puntos |
|---|---|---|---|---|
| 1 | 6000/6000/6000/6000, `well` | 6000 ya pasa de 5760: ni sube ni baja | 6000/6000/6000/6000, `well` | 2 |
| 2 | 5000/5000/1000/5000, `sad` | 1000 + 1440 = 2440 > 1440 | 5000/5000/2440/5000, `well`, `sad_since = null` | 1 (estaba triste) |
| 3 | 5000/5000/0/5000, `sad` | 0 + 1440 = 1440, sigue baja (`<= 1440`) | 5000/5000/1440/5000, `sad` | 1 |
| 4 | 0/0/0/0, `sick` | 0 + 1440 | 0/0/1440/0, `sick` | 1 |
| 5 | 5000/5000/5000/5000, `well` | min(5000 + 1440, 5760) | 5000/5000/5760/5000, `well` | 2 |
| 6 | 5000/5000/5760/5000, `well` | 5760 es el tope | 5000/5000/5760/5000, `well`; la Cita se acepta | 2 |

El propio, con la misma suma y el mismo tope: 1000 queda en 2440, 5000 en 5760, 5760 en 5760 y 6500 en 6500 (D-E07-12).

Con `advance`, desde 7200 en las cuatro en `L`:

| `now` | Tras `advance` | Tras la Cita | Puntos |
|---|---|---|---|
| `L + 1919 min` | 1443/3362/1443/3362, `well` | 1443/3362/2883/3362, `well` | 2 |
| `L + 1920 min` | 1440/3360/1440/3360, `sad`, `became_sad` | 1440/3360/2880/3360, sigue `sad` por la Comida; se guarda `became_sad` | 1 |
| `L + 3360 min` | 0/480/0/480, `sick` | 0/480/1440/480, `sick`; se guardan las dos transiciones | 1 |

El segmento ganado es exacto salvo por el tope: `ceil((v + 1440) / 1440) = ceil(v / 1440) + 1` mientras `v <= 4320`, en los dos. Entre 4320 y 5760 se gana menos de un segmento y desde 5760, nada.

### Ritmo esperado

Con una Cita diaria de cada dueño y los dos Carogotchis `well` (4 puntos al día): hito 1 el día 5 (20 puntos, con la segunda Cita), hito 2 el día 13 (50, con la primera), hito 3 el día 20 (80) e hito 4 el día 28 (110). Si solo juega un dueño (2 al día): hito 1 el día 10 e hito 2 el día 25. Son la apuesta de R-E07-01.

## Component and state flows

### La Amistad de una pareja

```mermaid
stateDiagram-v2
    [*] --> SinFila : sin Citas, nivel 0
    SinFila --> Creciendo : primera Cita
    Creciendo --> Creciendo : Cita, +1 o +2
    Creciendo --> Completa : 20 puntos, nivel 5
    Completa --> Completa : Huevo cada 30 puntos más, solo entre Familias distintas
    state "Oculta" as O
    Creciendo --> O : uno descansa o su dueño es retirado
    O --> Creciendo : vuelve a casa o se reactiva
    Completa --> O : uno descansa o su dueño es retirado
    O --> Completa : vuelve a casa o se reactiva
```

«Oculta» no es una columna: se deduce de la visibilidad de los dos Carogotchis. La fila se conserva, no avanza y nada se borra ni baja.

| Situación | Visita | Cita | Fila |
|---|---|---|---|
| El visitado descansa o su dueño está retirado | `not_found` | `not_found` | Intacta |
| Mi Carogotchi de la pareja descansa | No aparece en `friendships` | `own_unavailable` | Intacta |
| Mi Miembro está retirado | Sin sesión | `unauthenticated` | Intacta; el otro dueño deja de verla |
| Vuelve o se reactiva | Aparece con los mismos puntos | Permitida | Intacta |

E07 no añade nada a los lotes de retirada ni de reactivación: no hay plazos que desplazar (D-E07-08).

### Orden de una petición

El de E01 y E02 sin pasos nuevos. `carogotchi.date`:

1. Validar el cuerpo, leer el reloj una vez y generar la semilla.
2. Por intento: actor, `loadClanCarogotchi(id)` (visitado, sin las Especies que el contenido no conoce, D-E06-54) y `authorise` (`forbidden` si `resource.memberId === actor.memberId`); renovar sesión; leer el recibo.
3. En la ruta: `requireProfile(actor, memberId)`; después, `loadClanCarogotchi(withCarogotchiId)` y `carogotchi.joinDate`. Oculto o inexistente, `validation_failed`; de otro, `forbidden`. Lo leído da también la `version` con la que se juzga el propio.
4. Leer y avanzar los dos con `advanceJudged` y aplicar `applyDate` (motivo de juego). Si la `version` leída de cualquiera de los dos difiere de la juzgada, `RetryableStoreError` (regla de E02 y D-E06-17).
5. `nextUse(…, 'date')`: con el uso del día en el Límite, `daily_limit_reached`.
6. Leer la fila de la pareja; calcular puntos, nivel e hito. Solo si hay hito: leer `speciesHeld` de los dos dueños y sortear.
7. Confirmar un lote con guardas, sentencias, hechos y recibo.

```mermaid
sequenceDiagram
    participant W as Web
    participant F as friendship
    participant C as care
    participant D as D1
    W->>F: POST date {commandId, memberId, withCarogotchiId}
    F->>D: recibo
    F->>C: planDateCare(services, own, visitado, people)
    C-->>F: estados nuevos, guardas y sentencias
    F->>D: uso del día y fila de la pareja
    F->>D: commitBatch: guardas, dos estados, Amistad, uso, concesiones, hechos y recibo
    alt version cambiada o pareja ya creada
        D-->>F: nada se guarda
        F->>D: releer y recalcular, 3 intentos como máximo
    end
    F-->>W: carogotchi, own, friendship, granted, interactions
```

### Interfaces entre módulos

`friendship` (`apps/api/src/features/friendship/`) es dueño de `friendships` y del comando de la Cita. No escribe tablas ajenas:

| Pide a | Función pública | Para |
|---|---|---|
| `care` | `planDateCare(services, own, visited, people)` en `care/date.ts`, con los dos `JudgedCarogotchi` | Estados avanzados, `applyDate`, guardas `versionIs`, sentencias, transiciones pendientes, vistas y `helps` del visitado |
| `social` | `nextUse`, `interactionsOf` y `saveInteraction` de `social/interactions.ts` | Límite, guarda `usageBelow`, `memberActive` de los dos, recibo y la parte `interactions` de la respuesta. `dailyUsage` y `consumeDaily` son de `usage` |
| `collection` | `speciesHeld(store, memberId)`, una llamada por dueño | Sorteo (7.2) |
| `grants` | `grantEgg` con `reason` `friendship` y `friendshipEggKey`, una por dueño, desde `friendship/eggs.ts`. Solo `features/grants` escribe `grants` | Huevos (7.2) |
| `activity` | `newFact` | Hechos |

`social` compone `GET /api/carogotchis/{id}` y pide a `friendship` `readFriendships(store, visitedId, myIds, crossFamily)`, que devuelve una entrada por id, en su orden; `crossFamily` decide `nextEggAt` también cuando no hay fila. El archivo de esa lectura (`friendship/queries.ts`) solo importa `store`, contenido y `rules`: nada de `social`, `care` ni `collection`. El comando (`friendship/date.ts`) importa `social/interactions.ts`, que no importa `friendship`. Así no hay ciclo entre archivos. `care` y `collection` no importan `friendship`, y `collection` sigue importando de `care` solo `queries.ts`.

La consulta de la Visita es una sola, con como mucho `homeMax` ids propios (hoy 3) y tantos `?` como ids. Si el Miembro no tiene ninguno que pueda quedar, no se ejecuta: un `IN ()` vacío no es portable. Con 3:

```sql
SELECT carogotchi_a_id, carogotchi_b_id, points FROM friendships
WHERE (carogotchi_a_id = ? AND carogotchi_b_id IN (?, ?, ?))
   OR (carogotchi_b_id = ? AND carogotchi_a_id IN (?, ?, ?));
```

### Lotes de cada comando

El adaptador ejecuta guardas, sentencias en su orden, hechos y vacía `batch_guard`. Guardas de `carogotchi.date`: `memberActive` del actor, `memberActive` del dueño del visitado, `versionIs` del propio, `versionIs` del visitado, `versionIs` de `friendships` si la fila existe y, al final, porque la pone `save`, `usageBelow { actor, 'date', clanDay(now), 1 }`.

| Caso | Sentencias, en orden | Hechos |
|---|---|---|
| Primera Cita de la pareja | Propio (`version + 1`); visitado (`version + 1`, también si su Alegría no cambia); `INSERT` de la Amistad (sin `ON CONFLICT`); uso del día; recibo | Transiciones pendientes de ambos, `interaction.date` |
| Cita siguiente | Propio; visitado; `UPDATE friendships SET points = ?, level = ?, milestones_granted = ?, last_date_at = ?, version = friendships.version + 1 WHERE id = ?`; uso; recibo | Los anteriores y, si sube de corazón, `friendship.level_up` |
| Cita que cruza un hito entre Familias distintas | Las anteriores y, antes del uso del día, dos `INSERT` en `grants` (`save` pone siempre al final el uso y el recibo) | Los anteriores y dos `egg.granted` |

- La primera Cita escribe también `milestones_granted`: 0 con el contenido actual, y 1 si `firstEggAt` no pasa de lo que da una Cita. El `id` de la pareja se genera antes del lote, porque está en la clave de los Huevos.
- Los dos `INSERT` en `grants` y los dos `egg.granted` van en el mismo orden: el del actor y el del otro dueño.
- El `INSERT` de la Amistad es simple a propósito: el choque con la clave única de la pareja debe repetir el comando desde la lectura, no sumar puntos a ciegas.
- El único *upsert* es el del uso: `INSERT INTO daily_usage (member_id, usage_type, clan_day, count) VALUES (?, ?, ?, 1) ON CONFLICT (member_id, usage_type, clan_day) DO UPDATE SET count = daily_usage.count + 1`. La columna va calificada: en PostgreSQL, `count = count + 1` es ambiguo. Todo incremento de `friendships` califica la columna (`SET points = friendships.points + ?`).
- Nunca se comprueba el tope de casa ni se toca `members`: los Huevos quedan `pending` (AD-7) y cada dueño los trae con `egg.claim`.
- El uso y el `clan_day` de las concesiones salen de `now`. Los hechos de la Cita llevan `occurred_at = max(now, last_updated_at del propio, last_updated_at del visitado)` y las transiciones, su minuto exacto.

**Columnas que rellena cada hecho**

| Tipo | Autor (y su Familia) | Dueño (y su Familia) | `carogotchi_id` | `other_carogotchi_id` | `origin` | `payload` |
|---|---|---|---|---|---|---|
| `interaction.date` | Quien queda | El del visitado | Visitado | Propio | – | `{ "points", "level" }`: total y corazones **después** de la Cita |
| `friendship.level_up` | Quien queda | El del visitado | Visitado | Propio | – | `{ "level" }` |
| `egg.granted` (uno por dueño) | El **otro** dueño | Quien lo recibe | Vacío | Vacío | `friendship` | `{ "speciesId", "reason": "friendship", "friendshipId", "milestone", "ownCarogotchiId", "otherCarogotchiId" }` |

Así, en el Huevo del propio actor, el «autor» es el dueño del visitado. La pareja de Familias de un Huevo se lee de la propia fila. `ownCarogotchiId` es el Carogotchi de quien recibe el Huevo y `otherCarogotchiId` el de su amigo, para que el Muro y «Mientras no estabas» de E08 digan «{mío} y {otro} son amigos».

**Columnas que lee y escribe cada guarda** (aislamiento por instantánea):

| Guarda o lectura | Fila que lee | ¿La escribe el lote? | ¿Detecta el conflicto? |
|---|---|---|---|
| `versionIs` del propio | `carogotchis` | Sí | Sí |
| `versionIs` del visitado | `carogotchis` | Sí | Sí |
| `versionIs` de la Amistad | `friendships` | Sí | Sí |
| Ausencia de Amistad | Ninguna | La inserta | Sí, por la clave única de la pareja |
| `usageBelow` | `daily_usage` del actor | Sí | Sí |
| `memberActive` (actor y dueño) | `members` | No | Sí en la práctica: la retirada escribe los Carogotchis de casa de ese Miembro, que este lote también escribe; además, `SELECT … FOR UPDATE` en la reserva |
| `grant_key` | – | Inserta | Sí, por clave única |
| Especies que tiene cada dueño | `carogotchis` y `grants` de los dos dueños | No (inserta concesiones nuevas) | No entre dos parejas del mismo dueño: puede repetir Especie (carrera 13), que se admite |
| Familia de cada dueño | `members` | No | No cambia nunca |

Toda fila que decide puntos, Límite o hito (los dos Carogotchis, la Amistad y el uso) se escribe en el lote.

### Carreras

| N.º | Carrera | Qué la resuelve | Qué recibe quien pierde |
|---|---|---|---|
| 1 | Los dos dueños quedan a la vez y la pareja cruza el hito | `versionIs` de la Amistad y de los dos Carogotchis; la clave única de `grants` es la última defensa | Se repite, ve `milestones_granted` ya subido, suma sus puntos y responde 200 con `granted: []`. Su Huevo está en «Huevos esperando» |
| 2 | Primera Cita de la pareja desde los dos lados a la vez | Clave única de la pareja (y `versionIs` de los Carogotchis) | Se repite y actualiza la fila: 4 puntos, `level` 1, `leveledUp` cierto |
| 3 | Dos Miembros quedan con el mismo visitado | `versionIs` del visitado | Se repite y se aplica sobre su pareja |
| 4 | Cita a la vez que una Ayuda, un Regalo o un cuidado de cualquiera de los dos | `versionIs` | Se repite; éxito o `state_changed` |
| 5 | Cita mientras retiran al dueño del visitado | `memberActive` | `not_found` |
| 6 | Cita mientras retiran al actor | `memberActive` | `unauthenticated` |
| 7 | El propio se duerme, enferma o se va a descansar (solo un adulto) a la vez | `versionIs` | Al repetir, `own_unavailable` |
| 8 | El visitado se duerme o se va a descansar a la vez | `versionIs` | Al repetir, `asleep` o `not_found` |
| 9 | El mismo `commandId` dos veces | Clave primaria del recibo | La respuesta guardada; un solo uso |
| 10 | Varias Citas simultáneas del mismo Miembro (Límite 1) | `usageBelow`; con la fila de uso sin crear, el `ON CONFLICT` en D1 y la clave primaria en la reserva | Una aceptada; las demás, `daily_limit_reached` o `conflict` tras 3 intentos |
| 11 | Los dos dueños traen a casa sus Huevos a la vez | Son concesiones distintas | Nada |
| 12 | Cambio de Día del Clan entre lectura y lote | El día sale del `now` de la petición | La Cita cuenta para el día en que llegó |
| 13 | Un dueño con dos parejas a una Cita del hito y las dos visitas a la vez | Nada: los dos lotes no comparten fila y una guarda no compensa su coste | Los dos se confirman y los dos sorteos ven «no tiene ninguna»: el dueño puede recibir dos Huevos de la misma Especie. Se acepta |
| 14 | Respuesta perdida y, antes del reintento, el visitado se va a descansar | La visibilidad se comprueba antes que el recibo | `not_found`; la Cita ya está guardada y no se duplica |
| 15 | Lectura de la Visita durante una Cita | La lectura no escribe | El estado anterior o el nuevo |

La carrera 1 con 18 puntos y el visitado de cada uno `sad` muestra que el hito puede caer en la segunda petición: la primera deja 19 sin Huevo y la repetida deja 20 y concede.

### Pantallas

Textos y aspecto son de `EXPERIENCE.md` y `DESIGN.md`; aquí, lo que condiciona el código. La web no decide resultados. Lo decidido sobre ellas está en [Open questions](#open-questions).

- **Visita** (`features/visit/`): debajo de la fila de «Regalo», «Cita» y «Emote» (D-E07-13), tarjeta «Amistad» con 5 corazones `blush` (llenos con relleno, vacíos solo contorno) de la **mejor** Amistad entre el visitado y mis Carogotchis (más puntos; a igualdad, el primero de la lista). Entre Familias distintas termina en el icono de Huevo y bajo ella «Faltan N citas para el huevo» o «Falta 1 cita para el huevo», que la web calcula con los puntos y `nextEggAt` de esa pareja y lo que da una Cita entre dos que están bien, de `@caromagotchi/content/friendship` (D-E07-27 y D-E07-29); misma Familia, sin Huevo y «Los huevos de amistad nacen entre familias distintas». Solo la tarjeta los lleva (D-E07-23). Sobre un Huevo no se muestran la tarjeta ni el botón. Con una cabecera alta, el cielo cede lo que pasa de 80 px: la web la mide y la deja en `--visit-header` (D-E07-31).
- **Botón «Cita»** con su cuadrito de Límite; agotado, luna y «Mañana»; al tocarlo «Vuelve mañana». Entra en «una Interacción cada vez», con un solo «Reintentar» para los seis botones que repite el `commandId` (D-E07-15).
- **Hoja** «¿Quién va a la cita?»: mis Carogotchis de casa (de `GET /api/carogotchis`), con los corazones de cada uno con el visitado (de `friendships`). Los no disponibles, desactivados con motivo: «Es un huevo», «Está dormido», «Está malito». El servidor vuelve a comprobarlo todo. Al elegir, diálogo «¿{mío} queda con {visitado}?» con «¡A la cita!» y «No».
- **Escena** a pantalla completa tras la respuesta: los dos en `happy`, corazones subiendo uno a uno (con movimiento reducido, imagen fija y el número de corazones), título «¡Cita!», texto «{mío} y {visitado} son más amigos» y «¡Vale!». Si `leveledUp`, «¡Ya tienen {n} corazones!». No dice nada de la Alegría (D-E07-16) y «¡Vale!» no admite toques ni teclas durante los primeros 400 ms (D-E07-14).
- **Huevo:** si `granted` trae un `egg`, pantalla «¡Huevo de amistad!»; es la pantalla de premio de E05 con ese título: «Ver huevo» (hace `egg.claim` y lo muestra en Casa) y «Luego»; con la casa llena, «Mis Carogotchis» en lugar de «Ver huevo» y «No caben más en casa. Manda uno a descansar.» solo si un descanso es posible o, si no, «No caben más en casa. Espera a que crezcan.». Un `home_full` al traerlo muestra el mismo texto. Se abre al cerrar la escena, de cualquiera de las tres maneras, también si el visitado ya no está (D-E07-22), y sus botones no admiten toques ni teclas durante el primer segundo (D-E07-30); «Luego» vuelve a la Visita. En «Huevos esperando» su fila dice «Por una amistad» (D-E07-21). El Huevo de quien hace la Cita puede volver a salirle en «Mientras no estabas» de E08 mientras siga `pending`: se acepta.
- **Otro perfil:** `forbidden` por `memberId` se trata como en E06: la web empieza de nuevo con quien ha entrado (D-E06-12).
- **Rechazos:** `asleep` «Está dormido», `egg` «Es un huevo», `daily_limit_reached` «Vuelve mañana», `own_unavailable` «Elige otro» o, sin ningún otro propio que pueda ir, solo el motivo (D-E07-32). Tras un `state_changed` se relee; ante `not_found`, se vuelve a Clan. Si el visitado se va antes de la respuesta, a Clan sin escena ni premio (D-E07-24); al recargar con el premio abierto, la app empieza sin él (D-E07-25). El huevo espera en los dos casos.
- **Lector de pantalla:** «Amistad, 2 de 5»; «Cita, queda 1 hoy».
- **Iconos 16×16:** `heart-full`, `heart-empty`, `friendship-egg` y `date`.
- **Carodex** (E05): al eclosionar un Huevo de amistad su ficha pasa de «Nace de una amistad» a descubierta. No necesita cambios.
- **«Mientras no estabas» y Muro** (E08): si la 8.2 ya está construida, su imagen fija de reserva de cada Cita recibida se sustituye por la escena de Cita y las entradas del Muro usan el icono `date` (`apps/web/src/features/wall/` y la pantalla de resumen de E08).
- Las respuestas con dos Carogotchis siguen la regla de versiones de AD-45 para cada uno.

## Invariants and decisions

Rango de esta épica: AD-100 a AD-109. Usados: AD-100 a AD-106.

### AD-100 – La Amistad es una fila por pareja ordenada

- **Binds:** 7.1, 7.2, E08, E10
- **Prevents:** dos filas para la misma pareja según quién visite, o una Amistad que se borre al ocultar un Carogotchi.
- **Rule:** El módulo `friendship` es dueño de `friendships`, con `CHECK (carogotchi_a_id < carogotchi_b_id)` y clave única sobre la pareja. Se crea en la primera Cita, `cross_family` se fija entonces y los puntos nunca bajan ni caducan. 5 corazones de 4 puntos (D-E07-04), calculados al leer (no se sube `pointsPerLevel` con el juego abierto). Si un Carogotchi descansa o su dueño está retirado, la fila se conserva oculta y no avanza.
- **Why:** AD-7 y AD-20. `level` se guarda para consultar y los umbrales viven en contenido, así que cambiarlos no necesita migración mientras sean 5 corazones.

### AD-101 – Solo las Citas suman

- **Binds:** 7.1, E06, E08
- **Prevents:** que las Ayudas, Regalos o Emotes, que son de un Miembro hacia un Carogotchi, inventen una pareja.
- **Rule:** Solo `carogotchi.date` escribe `friendships` (D-E07-01). El Miembro elige un Carogotchi propio en casa, despierto, no Huevo y no enfermo; el visitado es ajeno, visible, no Huevo y despierto. Se resuelve al momento contra el estado actual: 2 puntos si el visitado está bien y 1 si está triste o enfermo, según su bienestar tras `advance` y antes de la Alegría de la Cita (D-E07-02). No cuenta para el tope de 400 comandos ni anota `visit.made`. Los dos ganan 1 segmento de Alegría como mucho hasta 5760, sin que la Cita se rechace por estar ahí (D-E07-12). Límite 1 por Miembro y Día del Clan en `limits.json` (D-E07-03, INV-8).
- **Why:** regla única y explicable a un niño: si quedan, se hacen amigos. El mockup de Visita sugería que ayudar subía la Amistad; manda esta decisión.

### AD-102 – El lote de la Cita guarda los dos Carogotchis y la Amistad

- **Binds:** 7.1, 7.2, E10
- **Prevents:** una Cita a medias, puntos sumados dos veces o un efecto perdido ante un cuidado simultáneo.
- **Rule:** Un solo lote con `memberActive` de los dos dueños, `versionIs` de los dos Carogotchis y de la Amistad si existe, `usageBelow`, los dos estados, la Amistad, el uso, las concesiones, los hechos y el recibo. La pareja nueva se decide por su clave única. `versionIs` admite `friendships`; no hay guardas nuevas.
- **Why:** AD-5, AD-6 y AD-22: todo lo leído para decidir se escribe en el lote.

### AD-103 – Hitos y concesiones `pending` para los dos dueños

- **Binds:** 7.2, E08
- **Prevents:** Huevos dobles, perdidos o rechazados por el tope de casa.
- **Rule:** Hito 1 a los 20 puntos y después cada 30 (D-E07-04 y D-E07-05). Si `cross_family = 1` y `milestonesReached(puntos nuevos) > milestones_granted`, la Cita concede **un** hito, el `milestones_granted + 1`; suma 1 a la columna, así que los hitos atrasados se recuperan de uno en uno (D-E07-10). Inserta dos filas en `grants` `pending` con `grant_key` `friendship:{friendshipId}:{milestone}:{memberId}` y dos `egg.granted`. No se comprueba el tope de casa, no caducan y cada dueño lo trae con `egg.claim` (D-E07-09). En la misma Familia no hay Huevo (D-E07-07).
- **Why:** AD-7 y A-11. Con el contenido actual, el hito `milestones_granted + 1` es el hito alcanzado y, si algún día se bajan los umbrales, nadie pierde un hito (R-E07-02): lo recibe en sus siguientes Citas.

### AD-104 – Sorteo de la Especie de amistad

- **Binds:** 7.2
- **Prevents:** una segunda función de sorteo, un Huevo que no aporte nada nuevo o que la web elija la Especie.
- **Rule:** Cada dueño tiene su propio sorteo con `pick`, pesos iguales, entre las Especies `origin = 'friendship'` no retiradas que ese dueño no tiene en ninguna forma (`speciesHeld`: Carogotchi nacido, Huevo sin nacer o concesión `pending`); si las tiene todas, entre todas (D-E07-06). El actor usa la semilla y el otro dueño, `nextSeed`. La Especie queda fijada en la concesión.
- **Why:** AD-2 y AD-10. La comprobación del PRD es conseguir una Especie que no se obtiene de otra forma.

### AD-105 – Qué se registra

- **Binds:** 7.1, 7.2, E08
- **Prevents:** nombres en Actividad o registros y dos formas de contar la misma Cita.
- **Rule:** `activity` guarda `interaction.date`, `friendship.level_up` y `egg.granted` con las columnas de [Lotes](#lotes-de-cada-comando), solo ids y números. Una Cita es una sola Interacción, del actor. El registro de peticiones es el de E01: nunca cuerpos, nombres, semillas, `commandId` ni respuestas. No hay suceso de seguridad nuevo. `metrics`: `okr3CrossFamily` suma `interaction.date` con `actor_family_id <> owner_family_id`, y con ella la contramétrica `okr3TopMember`. `counters.okr4TopFamilyPair { topCount, total, alarm }` cuenta los `egg.granted` con `origin = 'friendship'` por el par **no ordenado** (`actor_family_id`, `owner_family_id`), con el `clan_day` hasta el menor entre el último día de la semana pedida y el de la semana 8, agrupado en código; `alarm` si `total >= 6` y `topCount × 2 > total` (cada hito da dos Huevos a la misma pareja de Familias, así que con menos saltaría siempre). Sin Huevos, los tres son 0 y `false`.
- **Why:** AD-8 y AD-16. Ejemplos: parejas con 4 y 2 Huevos, `{ 4, 6, true }`; con 2, 2 y 2, `{ 2, 6, false }`; con 2 y 2, `{ 2, 4, false }`; con un solo hito, `{ 2, 2, false }`; con los seis de una pareja, `{ 6, 6, true }`.

### AD-106 – Presupuesto de CPU y de filas

- **Binds:** 7.1, 7.2
- **Prevents:** una ruta que no quepa en el plan gratuito.
- **Rule:** El número de consultas de una Cita no depende del tiempo ni del número de Carogotchis o Amistades. Avanza dos estados por tramos. El percentil 95 de CPU no pasa de 5 ms, con el límite duro de 10 ms. La Visita añade una consulta de Amistad y la de mis Carogotchis de casa.
- **Why:** AD-1. Cifras estimadas sin medir, con las cuentas de AD-49 (D1 cuenta filas de tabla y de índice).

| Comando | Filas escritas estimadas |
|---|---|
| Primera Cita de la pareja | Guardas 10, Carogotchis 2, Amistad 4 (fila y tres índices), uso 2, `interaction.date` 7, recibo 3 y sesión 2 = 30 |
| Cita siguiente sin subir de corazón | Guardas 12, Carogotchis 2, Amistad 1, uso 2, `interaction.date` 7, recibo 3 y sesión 2 = 29 |
| Con `friendship.level_up` | 29 + 7 = 36 |
| Con el hito 1 (coincide con el quinto corazón) | 36 + concesiones 8 + dos `egg.granted` 14 = 58 |
| Con un hito posterior | 29 + 8 + 14 = 51 |
| Cada transición pendiente | 7 más |
| Lectura | 0 con `X-Refresh: auto` |

Con 40 Miembros y 1 Cita al día cada uno: unas 1 200 filas normales y menos de 2 400 en el peor día, por debajo del 3 % de las 100 000 gratuitas. El Límite de 1 acota por sí solo el abuso.

## Security and privacy

### Amenazas

| Amenaza | Defensa | Lo que queda |
|---|---|---|
| Tocar un Carogotchi ajeno fuera de las reglas (INV-7) | La Cita solo suma hasta 1440 de Alegría y nunca llena el medidor de ninguno de los dos (D-E07-12), así que no quita al dueño un cuidado ni la racha; el cliente no envía valores | El dueño no elige: la Cita no le pide permiso (PRD) |
| Gastar la Cita de otro perfil en un dispositivo compartido | `memberId` distinto del de la sesión, `forbidden` (D-E06-12) | – |
| Ir a la Cita con el Carogotchi de otro | `carogotchi.joinDate`: `forbidden` | – |
| Averiguar si existe un Carogotchi oculto | `not_found` en el visitado y `validation_failed` igual para oculto e inexistente en el propio | – |
| Superar el Límite con peticiones a la vez | `usageBelow` y recibo | – |
| Huevos dobles | `versionIs`, `milestones_granted` y `grant_key` única | – |
| Elegir la Especie | Semilla del servidor; la web solo envía ids | Repetir la petición tras un rechazo cambia de semilla, pero un rechazo no sortea y el Límite deja una Cita al día |
| Fabricar puntos con un segundo perfil propio en otra Familia | Límite de 1 por Miembro y día; hace falta el Código de otra Familia (AD-12) | Quien lo consiga gana Huevos consigo mismo: la contramétrica de parejas lo hace visible |
| Acaparamiento por una pareja | Hito repetido cada 30 puntos y `okr4TopFamilyPair` | Sin tope de Huevos por pareja |
| Comprar ventajas | No existe ninguna vía de pago ni de concesión manual (INV-3) | – |

### Datos de menores

E07 no recoge ningún dato nuevo de la persona ni añade texto entre Miembros (INV-4). `friendships` son ids, números e instantes. Las pantallas muestran nombres ya visibles en el Clan. `activity` dice quién quedó con quién y cuándo (con ids) y no se puede borrar (R-E02-02). **R-E07-01:** los números (puntos, 4 por corazón, 20, 30 y Límite 1) son la apuesta menos segura del producto; viven en `packages/content` y se revisan con datos reales: puntos por pareja en la semana 2 tras abrir y Huevos en la semana 4 (la simulación está en la épica). **R-E07-02:** un Huevo concedido no se retira; si se suben los umbrales de los Huevos, las parejas conservan sus puntos. No hay decisiones de dinero.

## Test strategy

| Capa | Dónde | Qué demuestra |
|---|---|---|
| Reglas | `packages/rules` | Toda la tabla de `levelOf`, `milestonesReached` y `nextEggAt`; `datePoints`; el ejemplo completo; con el contenido actual una Cita nunca cruza dos hitos; los ejemplos de `applyDate`, los tres motivos y su orden; una Cita nunca deja lleno el medidor de Alegría de ninguno de los dos si no lo estaba y nunca lo baja (D-E07-12); la tabla del sorteo |
| Contenido | `packages/content` | `friendship.json` cumple el esquema; `date` 1; hay dos Especies de amistad no retiradas |
| API | `apps/api/test/friendship/` | Ver la lista siguiente |
| Migraciones | `apps/api/test/node/` (existente) | Numeración, solo añadir, `STRICT` |
| Navegador | `e2e/specs/friendship.spec.ts` | Tarjeta, hoja, diálogo, escena, pantalla del Huevo, misma Familia |

**Pruebas de API** (`friendship/`):

- Política: sin sesión, PIN temporal, visitado propio, de un retirado y que descansa; `withCarogotchiId` ajeno visible, ajeno oculto, inexistente y propio que descansa.
- Límite exacto: una segunda Cita con `commandId` nuevo y 10 simultáneas (una aceptada); doble entrega del mismo `commandId`; no cuenta para el tope de 400 y sí se acepta con ese tope agotado.
- Carrera 1, el «hito de Amistad cruzado a la vez» que pide la columna, con el `Store` que intercala: a 19 puntos, dos concesiones y no cuatro. Carrera 2, primera Cita simultánea: una fila y 4 puntos. Carreras 4, 5, 6 y 7.
- Pareja: el mismo par desde los dos lados da la misma fila con `a < b`.
- `memberId` de otro perfil: `forbidden`, también con un `withCarogotchiId` que no existe, sin gastar nada.
- Tope de los dos (D-E07-12): con Alegría 5000 queda en 5760; con 5760 y con 7000 no cambia, la Cita se acepta, suma 2 puntos y gasta el Límite; después, `play` de su dueño se acepta si quedó en 5760. De la misma Familia, igual.
- Un recibo de una Ayuda guardado sin `interactions.date` se sigue leyendo.
- Orden de las negativas: con el Límite gastado, un propio enfermo responde `own_unavailable` y un visitado dormido, `asleep`.
- La ruta entra en la prueba que recorre todas las rutas y en la lista blanca de INV-7 de E06.
- Atraso: `firstEggAt` y `eggEvery` en 10, 48 puntos e hito 1 concedido: seis Citas conceden los hitos 2 a 6, como mucho uno por Cita.
- Misma Familia sin Huevo a 20 y a 50 puntos.
- Recorrido de INV-7 de E06 ampliado: con `:id` ajeno, la Cita solo cambia Alegría, bienestar, estado avanzado y `version` del visitado y, si alcanza un hito, añade a su dueño una concesión `pending`.
- Sorteo de los dos dueños con semilla fija teniendo cero, una (nacida, sin nacer o `pending`) o las dos Especies.
- `payload` de `egg.granted` con `ownCarogotchiId` y `otherCarogotchiId` cruzados entre los dos dueños.
- Huevos `pending` con las dos casas llenas y entrega posterior con `egg.claim`.
- Retirar y reactivar, y descansar y volver: puntos e hitos intactos.
- Columnas de los tres hechos; `okr3` cuenta la Cita entre Familias y no la de la misma; `okr4TopFamilyPair` con los ejemplos.

### Pruebas de navegador con `@ci`

| Prueba | Criterio del README |
|---|---|
| Dos Miembros de Familias distintas llegan al hito y cada uno recibe y hace nacer un Huevo de amistad que aparece en su Carodex | Camino feliz de un recorrido (UJ-3) y comprobación del PRD. Amistad sembrada a 19 puntos; un solo dueño hace la Cita |
| La segunda Cita del día responde `daily_limit_reached` | Regresión de un comando rechazado (INV-8) |
| Una Cita con el Carogotchi de otro como propio se rechaza | Regresión de acceso (INV-7) |

Sin etiqueta: misma Familia, textos, 320 px, movimiento reducido y foco. El texto al 200 % no se exige (D-E05-47).

### Lo que no se puede comprobar en local

| Qué | Quién y dónde |
|---|---|
| Una Cita entre dos móviles de Familias distintas | Persona en `preview` (7.1) |
| Si el ritmo de la Amistad es el adecuado | Responsable de producto con datos reales (7.2, R-E07-01) |
| Lotes simultáneos en un D1 desplegado | D1 local es un solo proceso |
| CPU y filas escritas reales (AD-106) | Panel de Cloudflare en `production` |
| Las 16 horas de incubación reales | Persona en `preview` |

## Portability

| Costura nueva | En D1 | En AWS (AD-22) |
|---|---|---|
| `versionIs` de `friendships` | Inserción en `batch_guard` | `SELECT … FOR UPDATE` |
| Clave única de la pareja | `UNIQUE constraint failed` es reintentable | La violación de unicidad entra en los mismos 3 intentos |
| `CHECK (a < b)` | Comparación binaria | La traducción declara las dos columnas con intercalación `C` (o tipo `uuid`), para que el orden sea el del código |
| `memberActive` del dueño | Inserción en `batch_guard` | Lectura con bloqueo, como en E01 |
| *Upsert* del uso | `ON CONFLICT` con la columna calificada | Igual |
| `friendships_b` | Índice | `CREATE INDEX ASYNC` |
| Consulta de `okr4TopFamilyPair` | Selección y agrupado en código | Igual |
| Sorteo | `rules` | Sin cambios |

El SQL evita `rowid`, fechas, JSON y `AUTOINCREMENT`.

## Spine impact and deferred

**Enmiendas que necesitaba la columna** (aplicadas en `main` el 2026-12-31, commit `da3a938`, columna 1.5.13; la tabla queda como registro):

| Dónde | Qué |
|---|---|
| AD-2 | `rules` gana `datePoints`, `levelOf`, `milestonesReached`, `nextEggAt` y `applyDate`. «Lo que hace un familiar nunca llena un medidor» vale también para lo que una Cita da a los dos, también al propio (D-E07-12) |
| AD-5 | `versionIs` admite `friendships` |
| AD-6 | `usage_type` `date`, Límite 1 |
| AD-7 | El hito se concede de uno en uno (`milestones_granted + 1`); cada dueño tiene su sorteo. `friendship/eggs.ts` compone las dos concesiones con `grantEgg` de `grants` |
| AD-8 | `interaction.date` rellena `other_carogotchi_id`; `egg.granted` admite `reason` `friendship` con `friendshipId`, `milestone`, `ownCarogotchiId` y `otherCarogotchiId`, sin `carogotchi_id` y con el otro dueño como autor; contramétrica `okr4TopFamilyPair` |
| AD-18 | Una respuesta puede llevar dos Carogotchis, cada uno con su `version` |
| Consistency conventions, Errores | `reason` `own_unavailable` |
| AD-90 a AD-94 (E06) | `inv7.test.ts` admite la Cita; `usage` admite el tipo `date`; `interactions` gana `date`; `social/interactions.ts` sirve también a `friendship` |
| Tabla de propietarios y AD-90 | `friendship` es dueño de la Amistad y del comando `carogotchi.date` (AD-90 de E06 ya lo dice) |
| Contract index | Fila «Cita y Amistad» con este `contract.yaml`; progresión en `packages/rules/src/friendship.ts` |
| Explicitly deferred decisions y PRD OQ-9 | Cerrar umbral, hitos y repetición (AD-100 y AD-103) |

**Escalado al sistema UX** (aplicado en `EXPERIENCE.md` y `DESIGN.md` en `main` el 2026-12-31, commit `da3a938`; la tabla queda como registro de lo que decían antes. Sigue sin recogerse D-E07-18, sin conexión con la hoja o la pregunta abiertas, de lo que `EXPERIENCE.md` no dice nada):

| Dónde | Qué decía | Qué debía decir |
|---|---|---|
| `EXPERIENCE.md`, Information Architecture, «Visita» | «la tarjeta «Amistad» entre la carcasa y «Ayudar»» | Debajo de la fila de «Regalo», «Cita» y «Emote» (D-E07-13) |
| `DESIGN.md`, Components, «Visita (E06)» | «la `card` «Amistad» va sobre `paper` entre la carcasa y «Ayudar»» | Lo mismo (D-E07-13). En la fila de `pet-screen`, el sitio que cede el cielo es para los tres botones, también con una cabecera más alta (D-E07-31) |
| `EXPERIENCE.md`, Component Patterns, «Escena de Cita (E07)» | «¡Vale!» se puede tocar desde el principio | No admite toques ni teclas durante los primeros 400 ms; Esc y «Atrás», sí (D-E07-14) |
| `EXPERIENCE.md`, Component Patterns, «Quién ve la Cita (E07)», y A-UX-22 | El dueño ausente «ve su Carogotchi más alegre» y se entera por su Alegría | Solo si su Alegría estaba por debajo del tope; los corazones y el huevo no dependen de ella (D-E07-12) |
| `EXPERIENCE.md`, Component Patterns, «Interacciones (Visita)» y State Patterns, «Cita en curso…» | «Cita» no figura entre los botones de «una Interacción cada vez» | Son seis botones con un solo «Reintentar» (D-E07-15) |
| `EXPERIENCE.md`, Component Patterns, «Escena de Cita (E07)» | No dice nada de un visitado que no gana Alegría | La escena no habla de la Alegría (D-E07-16) |
| `EXPERIENCE.md`, Component Patterns, «Medidor de Amistad (E07)» | Icono de huevo y línea bajo los corazones, sin separar historias | Los dos llegan con la 7.2 (E07-REQ-48 y 49); la 7.1 enseña solo los corazones. No se aplicó y ya no hace falta: las dos historias están construidas |
| `DESIGN.md`, «Escena de Cita», capa `date-hearts` | El corazón de la izquierda, en las columnas 3 a 9 y las filas 5 a 10, tapa la parte baja del sol de `sky-day`; el del centro, en las columnas 12 a 18, y el de la derecha, en las 22 a 28 | En triángulo, sin tapar el sol ni la luna: centro en las columnas 14 a 20 (filas 3 a 8, 1 a 6, 1 a 6 y 0 a 5 en cada fotograma), izquierda en las columnas 10 a 16 y derecha en las 18 a 24, las dos en las filas 6 a 11, con al menos un píxel de cielo hasta el sol y la luna. El dibujo de cada corazón no cambia (D-E07-17) |
| `DESIGN.md`, «Amistad y Cita (E07)», icono `date` | Dos caras redondas, verde y azul, con un corazón encima; «no son dos corazones, para no confundirlo con `friendship-hearts`» | Dos corazones solapados, azul y rosa, con el dibujo de R202 de `apps/api/test/CONTRACTS-7.1.md`. Hay que quitar también esa frase y comprobar que no se confunde con `friendship-hearts` (D-E07-20) |
| `EXPERIENCE.md`, Component Patterns, «Sheet "Todos"», y UXQ-83 | Los motivos de «Huevos esperando» son «Por tu racha» y «Por crecer» | También «Por una amistad», texto nuevo (D-E07-21) |
| `EXPERIENCE.md`, Component Patterns, «Escena de Cita (E07)» y «¡Huevo de amistad!» | No dicen qué pasa si el visitado se va con la escena o el premio abiertos | El premio sale igual; «Luego» y «Atrás» llevan entonces a Clan con «Ya no está» (D-E07-19 y D-E07-22) |
| `EXPERIENCE.md`, State Patterns, «Amistad en la misma Familia (E07)» | «Visita y escena de Cita», con el icono y la línea en la misma fila | El icono y las dos líneas, solo en la tarjeta de la Visita (D-E07-23) |
| `EXPERIENCE.md`, Component Patterns, «Medidor de Amistad (E07)», State Patterns, «Amistad completa (E07)», y UXQ-109 | «Faltan citas para el huevo», sin cifras ni cuenta atrás | «Faltan N citas para el huevo» o «Falta 1 cita para el huevo», con las Citas que faltan si los dos Carogotchis están bien. La línea con número la decidió el responsable de producto el 2026-12-31 (D-E07-27); su cálculo, el orquestador (D-E07-29) |
| `EXPERIENCE.md`, Component Patterns, «¡Huevo de amistad! (E07)» | No dice qué pasa al recargar, ni si el visitado se va mientras la Cita espera su respuesta, ni a 320×480 | Al recargar, la app empieza sin el premio; si el visitado se va antes de la respuesta, a Clan sin escena ni premio; en los dos casos el huevo espera. A 320×480 el premio se puede desplazar (D-E07-24 a D-E07-26) |
| `EXPERIENCE.md`, Component Patterns, «¡Huevo de amistad! (E07)» | «Luego» y «Atrás» vuelven a la Visita | Además, la barra y los seis botones no admiten toques durante 400 ms, como al cerrar la escena (D-E07-14). Al abrirse, los botones del premio no admiten toques ni teclas durante el primer segundo (D-E07-30) |
| `EXPERIENCE.md`, State Patterns, «Cita rechazada (E07)» | `own_unavailable` y `validation_failed`, siempre «Elige otro» | Solo si otro de los míos puede ir. Si no, el motivo: «Está dormido», «Está malito», «Está descansando» o «Ha cambiado. Mira otra vez» (D-E07-32) |
| `EXPERIENCE.md`, Accessibility Floor, «E07 – 320 px y texto al 200 %» | Con el texto al 200 %, los corazones pasan de línea y la escena no provoca scroll horizontal | El texto al 200 % no se exige (D-E05-47), como ya dicen las líneas de E05 y E06. Con el zoom al 200 %, los corazones de la tarjeta y de la escena se salen de su caja (QA 9) |

**Escalado al PRD** (aplicado en `main` el 2026-12-31, commit `da3a938`, PRD 1.7.10; la tabla queda como registro):

| Dónde | Qué decía | Qué debía decir |
|---|---|---|
| PRD, «Shared nouns and seams», «Amistad» | «crece con sus Interacciones» | Crece solo con Citas (D-E07-01); las Ayudas, los Regalos y los Emotes no la suben |

**Aplazado**

| Qué | Épica |
|---|---|
| «Mientras no estabas» con la Cita (imagen fija de reserva hasta conectar la escena, E07-REQ-57) y el Huevo del dueño ausente; entradas del Muro | E08 |
| Cita en directo y presencia | E10 |
| Arte definitivo de Trenzo y Farolete | E03 |

## Open questions

> **Aprobadas por el responsable de producto el 2026-12-31.** Todas las decisiones D-E07-n marcadas en este documento como pendientes de revisión del responsable de producto quedaron aprobadas ese día, tal como está construido. Las marcas de cada línea se conservan como registro de quién tomó cada decisión.

No queda ninguna que impida construir; lo que dejaron la revisión y el QA está en «Puntos para el responsable de producto». Decididas al preparar la construcción, el 2026-12-30 y, desde D-E07-20, el 2026-12-31:

- **D-E07-11 – Una Cita nunca llena la Alegría del visitado:** lo que una Cita da al Carogotchi de otro dueño, de otra Familia o de la misma, sube su Alegría como mucho hasta el último valor en el que el cuidado de su dueño aún se acepta (5760, 4 segmentos), el mismo tope de D-E06-93. Si ya está ahí o por encima, no sube ni baja. La Cita no se rechaza por eso: da los mismos puntos, gasta el Límite y concede el Huevo si toca. El Carogotchi de quien hace la Cita sigue ganando 1 segmento con tope 7200. El tope se deduce de la regla del medidor lleno y no es una cifra nueva. Revisa D-E07-02, que daba 1 segmento a los dos. Alternativas: rechazar la Cita con `not_needed`, o dejarla sin tope. Motivo: sin tope, un familiar podría dejar al dueño sin un cuidado que se acepte y hacerle perder la racha del día; rechazarla impediría quedar justo con los que mejor se cuidan y la Amistad es lo que se busca. Decidido por el orquestador; pendiente de revisión del responsable de producto. **Revisada el mismo día por D-E07-12:** el propio tiene el mismo tope que el visitado.
- **D-E07-12 – La Alegría de los dos para en el tope de un familiar:** en una Cita los dos Carogotchis, el propio y el visitado, ganan 1 segmento de Alegría como mucho hasta el último valor en el que el cuidado de su dueño aún se acepta (5760, 4 segmentos), nunca hasta 7200. El tope se deduce de la regla del medidor lleno, como en D-E06-93, y no es una cifra nueva. Una Cita no se rechaza porque un medidor esté en el tope o por encima: da menos Alegría o ninguna y nada baja; los puntos, el uso del día, los hechos y los huevos no cambian. Revisa D-E07-02 y D-E07-11, que daban al propio un tope de 7200. Alternativas: dejar que la Cita llene la Alegría del propio. Motivo: una Cita no cuenta como cuidado, así que un medidor lleno por ella quitaría a su dueño un cuidado que se acepte y podría costarle la racha; y una sola regla para los dos se explica mejor. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-13 – La tarjeta «Amistad», debajo de los botones de enviar:** en la Visita, la tarjeta va debajo de la fila de «Regalo», «Cita» y «Emote», no entre la carcasa y «Ayudar». Así los botones de enviar siguen enteros al abrir la Visita a 360×740 (D-E06-94). Alternativas: ponerla encima de «Ayudar» y encoger más la escena. Motivo: a esa altura al cielo solo le quedan 44 px que ceder; la tarjeta se mira y los botones se tocan. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-14 – Doble toque en «¡Vale!» de la escena:** «¡Vale!» no admite toques ni teclas durante los primeros 400 ms, sin cambiar de aspecto, como los botones del premio (D-E05-31, `useSettled` con `settling`). Esc y «Atrás» funcionan desde el principio y, al cerrarse la escena, la barra y los botones de la Visita no admiten toques durante otros 400 ms. Alternativas: admitirlo desde el principio, como decía `EXPERIENCE.md`. Motivo: sale donde un niño ya estaba tocando y el segundo toque cerraría la escena sin verla. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-15 – «Cita» entra en «una Interacción cada vez»:** mientras una Ayuda, un Regalo, una Cita o un Emote espera su respuesta, ninguno de los seis botones envía, abre una hoja ni dice nada. Hay un solo «Reintentar» para los seis, que repite el mismo `commandId`. Amplía D-E06-72. Alternativas: un «Reintentar» propio para la Cita. Motivo: dos «Reintentar» a la vez no se distinguen, y repetir el `commandId` nunca gasta dos Citas. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-16 – La escena no habla de la Alegría:** la escena «¡Cita!» no dice nada de la Alegría, tampoco cuando el visitado no gana ninguna. Se ve y se lee igual. Alternativas: decir que ya estaba contento. Motivo: lo que se celebra es la Amistad, y avisar de que no ha ganado nada parecería un fallo. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-17 – Los corazones de la escena, en triángulo y sin tapar el sol:** los tres corazones de `date-hearts` van encima de los dos Carogotchis y entre ellos: uno arriba y dos debajo. En ningún fotograma tapan el sol ni la luna. Siguen saliendo de uno en uno y el último fotograma se queda. Alternativas: quitar el sol de la escena, o dejar los corazones donde los dibuja `DESIGN.md`. Motivo: el de la izquierda tapaba la parte baja del sol; en fila no caben los tres centrados a la derecha del sol. Posición decidida por el orquestador el 2026-12-30 y aprobada por el responsable de producto el 2026-12-31 (D-E07-28).
- **D-E07-18 – Sin conexión con la pregunta abierta:** si se va la conexión con «¿Quién va a la cita?» o con la pregunta abiertas, no se cierra nada ni se envía nada; «No» y «Cerrar» siguen funcionando. Alternativas: cerrar las dos al perder la conexión. Motivo: es lo que ya hacen el Regalo y las demás hojas, y nadie se queda encerrado. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-19 – El visitado se va con la escena abierta:** si el visitado deja de estar en casa, o su dueño se retira, mientras se ve «¡Cita!», la escena sigue igual y al cerrarla se va a Clan con «Ya no está». Alternativas: cortar la escena. Motivo: la Cita ya ha ocurrido y es lo que se celebra. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-20 – Icono de «Cita»: dos corazones solapados, aprobado por el responsable de producto:** el icono `date` de 16×16 son dos corazones, uno azul y otro rosa delante, en lugar de las dos caras con un corazón encima de `DESIGN.md`. Alternativas: las dos caras de `DESIGN.md`, que el responsable de producto rechazó, y otras cinco propuestas. Decidido por el responsable de producto el 2026-12-31.
- **D-E07-21 – «Por una amistad» en «Huevos esperando»:** en «Huevos esperando», la fila de un huevo de amistad dice «Por una amistad», donde las demás dicen «Por tu racha» o «Por crecer». La pantalla «¡Huevo de amistad!» sigue sin línea de motivo. Alternativas: no decir ningún motivo. Motivo: cada fila dice por qué se ganó su huevo y la línea solo falta si la web no conoce el motivo, que ahora sí conoce; además, sin E08 es lo único que explica su huevo al dueño que no estaba. El texto es nuevo. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-22 – El huevo se enseña aunque el visitado se haya ido:** si el visitado deja de estar en casa, o su dueño se retira, con la escena «¡Cita!» o el premio abiertos, al cerrar la escena sale igual «¡Huevo de amistad!»; después, «Luego» y «Atrás» llevan a Clan con «Ya no está», y «Ver huevo» y «Mis Carogotchis», a Casa. Completa D-E07-19. Alternativas: ir a Clan al cerrar la escena y dejar el huevo esperando sin enseñarlo. Motivo: el huevo ya es de quien hizo la Cita y no depende de que el otro siga en casa. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-23 – El icono de huevo y su línea, solo en la tarjeta:** el icono `friendship-egg`, «Faltan citas para el huevo» y «Los huevos de amistad nacen entre familias distintas» están solo en la tarjeta «Amistad» de la Visita. Ni la escena «¡Cita!» ni la hoja «¿Quién va a la cita?» los llevan, y la escena no avisa de que viene un huevo. Alternativas: terminar también en huevo los corazones de la escena. Motivo: es lo que piden E07-REQ-48 y E07-REQ-49; la escena celebra la Cita y el huevo tiene su propia pantalla justo después. Decidido por el orquestador; pendiente de revisión del responsable de producto. **Revisada el mismo día por D-E07-27 y D-E07-29:** la línea entre Familias distintas dice cuántas Citas faltan.
- **D-E07-24 – El visitado se va mientras la Cita espera su respuesta:** si el visitado deja de estar en casa, o su dueño se retira, antes de que llegue la respuesta de la Cita, se va directamente a Clan con «Ya no está», como en la 7.1, sin escena ni premio, aunque la respuesta traiga un huevo. El huevo espera en «Huevos esperando». Alternativas: enseñar la escena y el premio al llegar la respuesta. Motivo: todavía no se ha enseñado nada de la Cita, y el huevo no se pierde. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-25 – Recargar con el premio abierto:** al recargar la página con «¡Huevo de amistad!» abierto, la app empieza como siempre, sin el premio, y el huevo espera en «Huevos esperando». Alternativas: volver a abrir el premio. Motivo: es lo que hace el premio de la 5.2, y «Todos» ya avisa del huevo. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-26 – El premio en pantallas muy bajas:** a 320×480, «¡Huevo de amistad!» se puede desplazar, como el premio de la 5.2. Se abre por arriba, con su título a la vista, y se llega a los dos botones. Alternativas: encoger el dibujo hasta que quepa todo. Motivo: es el mismo premio con un título más largo, y en los móviles de hoy cabe entero. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-27 – La línea de la tarjeta dice cuántas Citas faltan:** entre Familias distintas, la tarjeta «Amistad» dice «Faltan N citas para el huevo» y, con una, «Falta 1 cita para el huevo», también para un lector de pantalla. N son las Citas que hacen falta en el peor de los casos: los puntos que faltan hasta `nextEggAt` divididos entre los menos que puede dar una Cita según `friendship.json`, redondeado hacia arriba. Así, hasta el huevo, N nunca sube y baja al menos 1 con cada Cita de esa pareja. Es la pareja cuyos corazones se ven; sin ninguna, la de una pareja sin puntos. Al llegar al huevo empieza la cuenta del siguiente. Sustituye a la línea sin cifra de E07-REQ-48 y de D-E07-23; la de la misma Familia no cambia. Alternativas: la línea sin cifra. Decidido por el responsable de producto el 2026-12-31. **Revisada el mismo día por D-E07-29:** N se calcula con dos Carogotchis que están bien, no en el peor de los casos.
- **D-E07-28 – Arte de la E07, aprobado:** el responsable de producto aprobó el 2026-12-31 los iconos de corazón lleno y vacío, el icono «Cita» de dos corazones (D-E07-20), la posición de los corazones de `date-hearts` (D-E07-17) y el icono `friendship-egg`. Decidido por el responsable de producto el 2026-12-31.
- **D-E07-29 – El número de la tarjeta, con dos Carogotchis bien:** N son las Citas que faltan si cada una da los puntos de dos Carogotchis que están bien: los puntos que faltan hasta `nextEggAt` divididos entre los más que puede dar una Cita según `friendship.json`, redondeado hacia arriba. Es exacto si los dos se cuidan y, si no, un mínimo: tras una Cita con uno triste o enfermo puede quedarse igual, pero hasta el huevo nunca sube para la misma pareja. Una pareja nueva lee 10 y no 20, y con 20 puntos lee 15 y no 30. Los textos, el singular y lo que oye un lector de pantalla no cambian. Revisa el primer cálculo de D-E07-27: el número lo pidió el responsable de producto y sigue, pero se calculaba en el peor de los casos. Alternativas: dejar el peor de los casos, o enseñar los dos números. Motivo: con Carogotchis bien cuidados decía el doble de lo que hacía falta y bajaba de dos en dos, y un niño lee el número como exacto (QA 2 de la E07). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-30 – Un segundo de espera en el premio que sale de la escena:** cuando «¡Huevo de amistad!» se abre al cerrar «¡Cita!», sus botones no admiten toques ni teclas durante el primer segundo (1000 ms, `AFTER_SCENE_MS`), sin cambiar de aspecto y con `aria-disabled`; tampoco si en ese segundo la lista dice que la casa está llena. Esc y «Atrás» funcionan desde el principio y, tras «Luego», la barra y los seis botones siguen esperando 400 ms. Los premios que se abren desde otro sitio (E05) esperan 400 ms, como hasta ahora. Alternativas: dejar los 400 ms, o poner «Ver huevo» donde estaba «¡Vale!». Motivo: «Luego» sale justo donde estaba «¡Vale!» y, con un toque cada medio segundo, un niño cerraba el premio sin verlo y acababa en Clan (QA 1 de la E07). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-31 – Los botones de enviar, enteros también con una cabecera alta:** a 360×740, al abrir la Visita, «Regalo», «Cita» y «Emote» se ven enteros sobre la barra aunque el nombre del Carogotchi y la línea de su dueño y su Familia ocupen dos líneas cada uno. El cielo de la mascota cede lo que la cabecera pasa de 80 px (un nombre de una línea y un dueño de dos), sin bajar de los 200 px de la escena: con dos y dos líneas mide 212 px y no 244. Con una línea, o con dos en total del dueño, nada cambia. La web mide la cabecera, porque el CSS no sabe cuántas líneas ocupa. Con una cabecera de más de 124 px el cielo ya no cede más y se llega a los botones desplazando. Completa D-E06-94. Alternativas: cortar los nombres, o encoger el cielo de todas las Visitas. Motivo: con nombres largos la barra tapaba el final de los tres botones y sus usos (QA 3 de la E07). Decidido por el orquestador; pendiente de revisión del responsable de producto. **Revisada el 2026-12-31 por D-E08-15:** el cielo reserva siempre la fila de Ayudas gastadas (92 px, con «Mañana»), así que mide 232 px y no 244 con una cabecera de hasta 80 px, 208 y no 220 con tres líneas de dueño y 200 y no 212 con dos y dos; deja de ceder a partir de 112 px de cabecera y no de 124.
- **D-E07-32 – «Elige otro», solo si hay otro que pueda ir:** si la Cita se rechaza porque el Carogotchi propio ya no puede ir (`own_unavailable`, o `validation_failed`) y ningún otro de los míos puede, no se dice «Elige otro», sino solo el motivo: «Está dormido», «Está malito», «Está descansando» o, si ya no existe o no se sabe, «Ha cambiado. Mira otra vez». Son textos que ya existían. Si otro puede ir, sigue «Elige otro». Se decide con la lista recién leída y, si no se puede leer, con lo que se sabía, así que el mensaje sale después de esa lectura. Vale igual en la hoja y, desde «Reintentar», en la página. Alternativas: un texto nuevo para los dos casos, o quitar el mensaje. Motivo: «Elige otro» contradecía a «Ahora no puede ir ninguno» y a «Aún sin Carogotchi» (QA 5 de la E07). Decidido por el orquestador; pendiente de revisión del responsable de producto.

Decisiones tomadas por el orquestador y pendientes de revisión del responsable de producto, con sus alternativas en la [épica](../epic-amistad-entre-carogotchis.md): D-E07-01 (solo las Citas suman), D-E07-02 (la Cita y sus puntos), D-E07-03 (una al día), D-E07-04 (niveles y Huevo, OQ-9), D-E07-05 (repetición, OQ-9), D-E07-06 (Especie), D-E07-07 (misma Familia), D-E07-08 (no baja), D-E07-09 (Huevo que espera), D-E07-10 (un hito por Cita), D-E07-11 y D-E07-12 (tope de la Alegría), D-E07-13 a D-E07-16, D-E07-18, D-E07-19, D-E07-21 a D-E07-26 y D-E07-29 a D-E07-32 (pantallas) y las de riesgo R-E07-01 (ritmo) y R-E07-02 (irreversible).

### Puntos para el responsable de producto

De la revisión independiente y del QA en navegador del 2026-12-31. No se ha cambiado nada por ellos; las recomendaciones son del orquestador.

- **Rotar parejas da algún huevo más (revisión, L1):** aceptado, con las cifras en D-E07-05: 7, 8 o 10 huevos en 56 días con una, tres o nueve parejas, frente a los 8 de la racha de E05. Conviene mirarlo en las revisiones de R-E07-01.
- **Alarma `okr4TopFamilyPair` con dos Familias (revisión, I1):** con solo dos Familias hay una sola pareja posible, así que la alarma salta siempre desde 6 huevos. Solo importa si el Clan real tiene dos.
- **Tres corazones en la escena y cinco vacíos debajo (QA 4):** en la primera Cita, los tres corazones de la escena son un adorno y el medidor dice «0 de 5». Se queda así.
- **La tarjeta «Amistad» no se ve al abrir (QA 6):** queda bajo la parte visible, como fija D-E07-13; a 320×480 hay que desplazar bastante.
- **La tarjeta no dice de quién son los corazones (QA 7):** enseña la mejor pareja, así que tras una Cita con otro Carogotchi puede no coincidir con la escena. Recomendación: decidir una etiqueta con el nombre del Carogotchi propio de esa pareja.
- **El premio sin dibujo del huevo (QA 8):** si la conexión se pierde o va lenta con la escena abierta, «¡Huevo de amistad!» sale con el cielo vacío hasta que vuelve.
- **Zoom al 200 % (QA 9):** los corazones de la tarjeta y de la escena se salen de su caja y la página se desplaza de lado. Ningún control queda tapado.
- **Móvil en horizontal (QA 10):** «¡Vale!» empieza bajo la parte visible y se llega desplazando.
- **Mensajes al rechazarse la Cita (D-E07-32):** «Está dormido», «Está malito», «Está descansando» y «Ha cambiado. Mira otra vez», ya existentes, en lugar de «Elige otro» si no hay otro que pueda ir. Con el único Carogotchi descansando, la hoja sigue diciendo encima «Aún sin Carogotchi».

## Assumptions

- **A-E07-1 – `withCarogotchiId` oculto o inexistente:** `validation_failed`, igual que el mal formado.
- **A-E07-2 – Política del propio:** regla `carogotchi.joinDate` en `policy.ts`, sin ruta, que el manejador invoca.
- **A-E07-3 – Orden de las negativas:** contenido, permiso, motivo de juego y Límite, como en E02, E04 y E06.
- **A-E07-4 – Momento de los puntos:** el bienestar del visitado tras `advance` y antes de la Alegría de la Cita.
- **A-E07-5 – `payload` de `interaction.date`:** `points` y `level` son el total y los corazones después de la Cita, no lo ganado.
- **A-E07-6 – Especie repetida:** dos Citas de hito simultáneas de un mismo dueño con dos parejas pueden darle la misma Especie (carrera 13).
- **A-E07-7 – `nextEggAt` y cambios de contenido:** `nextEggAt` sale de los puntos, no de `milestones_granted`; con atraso o umbrales subidos puede señalar un hito distinto del que concederá la siguiente Cita.
- **A-E07-8 – Vista sobre el propio y sobre un Huevo:** propio, `friendships: []` y `crossFamily: false`; Huevo ajeno, entradas normales que la web no pinta.
- **A-E07-9 – Ventana de `okr4TopFamilyPair`:** la de `okr4` de E05, acumulada hasta la semana 8; cuenta concesiones, no eclosiones.
- **A-E07-10 – Casa del comando:** `friendship` orquesta la Cita y compone con `social` las `interactions`.
- **A-E07-11 – Cita y visita:** la Cita no anota `visit.made`; la anota abrir la Visita (E06).
- **A-E07-12 – `reason` abierto en las respuestas:** E05 deja el `reason` de una respuesta como cadena abierta y su web ignora un motivo que no conoce, así que `friendship` no rompe una pestaña con la web anterior. El de `grants` y `egg.granted` es una lista cerrada y sí cambia.
- **A-E07-13 – Coste:** filas, comandos y CPU son estimaciones sin medir.
- **A-E07-14 – Especie desconocida:** un `withCarogotchiId` de una Especie que el contenido no conoce, propio o ajeno, es `validation_failed`, igual que el inexistente; el visitado es `not_found` (D-E06-54).
