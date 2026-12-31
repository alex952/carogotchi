---
title: "Colección y Carodex – Diseño técnico"
template: arch-epic
label: "Epic Technical Design"
version: 1.0.0
category: delivery
status: final
created: "2026-12-27"
updated: "2026-12-30"
sources:
  - ../epic-coleccion-y-carodex.md
  - ../tickets/story-cada-miembro-reune-varios-carogotchis-y-elige-cuales-estan-en-casa.md
  - ../tickets/story-las-rachas-y-los-hitos-conceden-huevos-nuevos.md
  - ../tickets/story-el-carodex-ensena-lo-descubierto-por-mi-y-por-mi-familia.md
  - ../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md
  - ../../../prd-caromagotchi/prd-caromagotchi.md
  - ../../../ux-system-caromagotchi/EXPERIENCE.md
companions:
  - contract.yaml
---

# Colección y Carodex – Diseño técnico

## Table of Contents

- [Context and inherited spine](#context-and-inherited-spine) – qué se hereda y qué decide este documento
- [Codebase grounding](#codebase-grounding) – costuras construidas o diseñadas que se amplían
- [Story seam contracts](#story-seam-contracts) – rutas, reglas, permisos, reparto por historia y pruebas
- [Data schema and migrations](#data-schema-and-migrations) – columnas, tablas, índices y datos
- [Reglas de colección, descanso y rachas](#reglas-de-colección-descanso-y-rachas) – funciones puras, contenido y ejemplos
- [Component and state flows](#component-and-state-flows) – estados, orden de una petición, lotes y carreras
- [Invariants and decisions](#invariants-and-decisions) – AD-70 a AD-78
- [Security and privacy](#security-and-privacy) – amenazas, registros y datos de menores
- [Test strategy](#test-strategy) – qué prueba cada capa
- [Portability](#portability) – reserva de AWS
- [Spine impact and deferred](#spine-impact-and-deferred) – enmiendas a la columna y lo aplazado
- [Open questions](#open-questions) – decisiones pendientes de revisión
- [Assumptions](#assumptions) – lo que nadie había fijado

## Context and inherited spine

Este documento fija lo que comparten las historias 5.1 a 5.3 de [E05](../epic-coleccion-y-carodex.md). Construye sobre [el diseño de E02](../../epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md): Carogotchi, `advance`, `rebase`, `grants`, `activity`, recibos, tope diario y lotes de retirada. E03 y E04 ya están construidas y comparte con ellas el arte, el sorteo, `granted` y los lotes. La forma de cada petición y respuesta está en [contract.yaml](./contract.yaml).

| Historia | Qué entrega | Tras |
|---|---|---|
| 5.1 – Cada Miembro reúne varios Carogotchis y elige cuáles están en casa | Descanso y vuelta a casa, tope de 3, «Mis Carogotchis» | 2.4 y 2.5 |
| 5.2 – Las rachas y los hitos conceden Huevos nuevos | 8 Especies, `pick`, racha, Huevos pendientes y entrega | 5.1 |
| 5.3 – El Carodex enseña lo descubierto por mí y por mi Familia | Carodex propio y de Familia, `okr4` | 5.2 y 2.6 |

- **Capacidad:** colección y huevos (CAP-4). **OKR:** constancia de cuidado (OKR-2) y huevos de amistad (OKR-4).
- **Invariantes:** sin dinero real (INV-3), acceso solo del clan (INV-1), sin muerte permanente (INV-5), cada uno cuida lo suyo (INV-7), decaimiento determinista (INV-9) y estado compartido único (INV-10).
- **Cierra:** OQ-7 (tres en casa y el resto congelado), UXQ-7 y la decisión aplazada de la columna sobre máximo de Carogotchis, rachas y rareza.

| Decisión heredada de la [columna](../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md) | Qué obliga aquí |
|---|---|
| Reglas puras (AD-2) | Descanso, sorteo y racha son funciones de `packages/rules`, con enteros y cadenas de día |
| Decaimiento perezoso (AD-3) | Congelar es poner un límite a `advance`; las lecturas no escriben |
| Lote con guardas (AD-5) | Tope de Carogotchis en casa con guarda y fila ancla en `members` |
| Recibos (AD-6, AD-41) | Tres comandos nuevos idempotentes, que cuentan para el tope diario |
| Concesiones con clave única (AD-7) | `streak:{memberId}:{clanDay}` y `evolve-egg:{carogotchiId}`; el tope nunca rechaza una concesión |
| Un solo Día del Clan (AD-9) | La racha cuenta días `clanDay(now)`; ningún SQL calcula fechas |
| Contenido como datos (AD-10) | 8 Especies en JSON; el código no compara ids de Especie |
| Migraciones que solo añaden (AD-19) | Dos de estructura, `0010` y `0011`, y ninguna de datos |
| Retirada reversible (AD-20) | `restedAt` se desplaza con `rebase` y `last_day` con los días retirados |
| Portabilidad (AD-22) | SQL portable y guardas con nombre |

## Codebase grounding

Releído el 2026-12-29 sobre `b9e3118`, con E01 a E04 construidas.

| Costura | Qué hay hoy | Qué amplía esta épica |
|---|---|---|
| `apps/api/src/store/store.ts` | `VersionedTable = 'families' \| 'members' \| 'carogotchis'`, `StatusTable = 'device_passes' \| 'family_codes'`, hechos aparte y las guardas `usageBelow` e `itemQuantityAtLeast` | `versionIs` de `streaks`, `statusIs` de `grants` y guardas `carogotchisAtHomeBelow` y `nonEggAtHomeAtLeast` |
| `apps/api/src/platform/cloudflare/d1-store.ts` | Guardas como inserciones en `batch_guard`; `versionIs` busca siempre por la columna `id`; reintenta ante el `CHECK` de guarda o `UNIQUE constraint failed`, claves primarias incluidas | Cada tabla con su columna de clave (`streaks`, `member_id`); ramas de las dos guardas nuevas |
| `apps/api/src/http/pipeline.ts` | `runRoute`: un solo `now` y una sola semilla por petición, recibo en las rutas `idempotent` | Sin cambios |
| `apps/api/src/http/policy.ts` | `ownerOnly`, `ownerOrAdministrator`, `ofAnyMember` y `withSession`; `Resource` con `carogotchiId` | Cinco acciones, `Resource.resting` y `Resource.grantId` |
| `apps/api/src/http/carogotchi-routes.ts` | Las rutas de Carogotchi; la de «Sus Carogotchis» no pasa quién pregunta | Dos rutas en 5.1; esa lista recibe al actor |
| `apps/api/src/features/care/` | `commands.ts` con `adopt`, `takeCare`, `hatch`, `evolve` y `rename`; `queries.ts`, `retirement.ts` y `transition-facts.ts` | `command-parts.ts` con lo común de los comandos y `home.ts` con `rest`, `comeHome` y `claim` (D-E05-16) |
| `apps/api/src/features/grants/grants.ts` | Único módulo que escribe `grants`: adopción y Objetos, con `grantedKeys` | Huevos pendientes, entrega y `loadEggGrant` |
| `apps/api/src/features/items/items.ts` | `dueItemGrants` devuelve la semilla que queda para el sorteo siguiente | El sorteo del Huevo la recibe |
| `apps/api/src/features/activity/facts.ts` | `newFact` exige `carogotchiId` | Admite `null`, siempre dicho de forma explícita |
| `apps/api/migrations/` | `0001` a `0009` (`0009_item_stacks.sql` es de E04) | `0010` y `0011` |
| `apps/api/test/node/` | Numeración sin huecos, solo añadir, estructura o datos; ninguna Especie en código, salvo los imports de `data.ts`; solo `features/grants` escribe `grants` | Las dos migraciones lo cumplen; los imports de Especies pasan a `species.ts` |
| `apps/api/vitest.config.ts` | El proyecto `platform` enumera carpetas de `test/` | Carpeta `collection` |
| `packages/contracts/src/` | `carogotchi.ts`, `items.ts` (`grantedSchema`, que hoy solo deja pasar `item`) y `activity.ts` (`reason` de `egg.granted`, solo `adoption`) | `collection.ts`, que importa solo `clan.ts` y guarda `speciesIdSchema`; así `items.ts` y `carogotchi.ts` no se importan en círculo |
| `packages/rules/src/` | `care.ts` y `pick.ts`, con `pick` y `nextSeed`. Sin `Date`: lo prohíben Biome y una prueba | `restedAt`, `rest`, `comeHome`, el motivo `resting` y `streak.ts` |
| `packages/content/src/` | Una Especie, `musguin`; `adoptionSpeciesIds` con ella sola; `items.ts` para la web | 8 Especies, `species.ts` para la web, `homeMax` y `streakEggDays` |
| Lote `member.reactivate` (`features/clan/administration.ts`) | Suma las sentencias de `reactivationStatements` | Desplazamiento de la racha |
| `apps/web/src/` | `Shell` con Casa y Mochila, `Sheet`, `ConfirmDialog`, `useCover`, `holdTabs`, la cola de mensajes y la escena de E03 con las 8 Especies y sus siluetas; Casa y la Mochila usan el primer Carogotchi de la lista | Tira y `sheet` de «Mis Carogotchis», el elegido en `entry.tsx`, premio y pestaña Carodex |

## Story seam contracts

### Rutas

| Ruta | Acción | Quién | `commandId` | Historia |
|---|---|---|---|---|
| `POST /api/carogotchis/{id}/rest` | `carogotchi.rest` | Dueño | Sí | 5.1 |
| `POST /api/carogotchis/{id}/come-home` | `carogotchi.comeHome` | Dueño | Sí | 5.1 |
| `POST /api/eggs/{id}/claim` | `egg.claim` | Dueño de la concesión | Sí | 5.2 |
| `GET /api/carodex` | `carodex.readMine` | Sesión | – | 5.3 |
| `GET /api/carodex/family` | `carodex.readFamily` | Sesión (su Familia) | – | 5.3 |

Se amplían: `carogotchis.listMine` (`resting`, `pendingEggs`, `homeMax`, orden), `carogotchi.care` (`granted`, motivo `resting`), `carogotchi.hatch` (`newSpecies`, motivo `resting`), `carogotchi.evolve` (`granted`, motivo `resting`), la vista de Carogotchi y `metrics.read` (`okr4`).

Esquemas: `packages/contracts/src/collection.ts` (nuevo: Carodex, Huevo pendiente) y `carogotchi.ts` (ampliado: `resting`, `pendingEggs`, `homeMax`, `granted`, `newSpecies` y motivos `resting`, `not_resting`, `home_full`, `already_claimed`, `not_adult` y `last_at_home`). `resting` vale falso si falta y `newSpecies` es opcional, porque los recibos guardados antes no los llevan.

**`granted`, compartido con E04.** Es una sola lista, sin tope de longitud, de entradas con `kind`. `grantedSchema` vive en `packages/contracts/src/items.ts`, donde lo creó E04 con `{ "kind": "item", "itemId" }`; E05 añade `{ "kind": "egg", "grantId", "speciesId", "reason" }` (D-E05-40). La web ignora un `kind` que no conoce y trata un `granted` ausente como vacío: es opcional en las respuestas, porque los recibos guardados antes no lo llevan. Orden: Objetos (`careDay`, `playDay`, hito) y después Huevos.

### Reglas que el esquema no expresa

- **Orden de `listMine`:** `ORDER BY resting, created_at, id`: primero los de casa. `LIMIT 200`: con más, se cortan los más nuevos que descansan (A-E05-1).
- **`pendingEggs`:** concesiones propias `kind = 'egg'` y `status = 'pending'`, por `created_at, id`, `LIMIT 50`. `reason` es un texto abierto en la respuesta y una lista cerrada en el `payload` de `egg.granted` (D-E05-17): hoy `streak` o `evolve` y E07 añade `friendship`.
- **`homeMax`:** viene de `clan.json` (3).
- **Vista de un Carogotchi que descansa:** `resting: true`, estado calculado en `rested_at`, las siete `actions` valen `resting`, `serverNow` es el real.
- **Visibilidad:** quien descansa es `not_found` para todo Miembro que no sea su dueño, administradores incluidos. `memberCarogotchis.list` devuelve hasta 200: a otros, solo los de casa; sobre uno mismo, todos.
- **Renombrar:** el dueño puede renombrar uno que descansa; no ejecuta `advance` para guardar.
- **Motivos de `state_changed`:** `rest`: `not_adult`, `resting`, `last_at_home`, en ese orden. `come-home`: `not_resting`, `home_full`. `claim`: `already_claimed`, `home_full`. `care`, `hatch` y `evolve`: `resting` se comprueba antes que cualquier otro motivo de la regla. Un cuidado con Objeto de E04 rechaza en este orden: Objeto no válido (`validation_failed`), `no_item`, motivo de juego (`resting` incluido) y tope diario.
- **Tope del día:** `rest`, `come-home` y `claim` cuentan en `daily_usage` como los de E02. Es la última comprobación; ni rechazos ni repeticiones cuentan.
- **Respuestas:** `rest` y `come-home`, 200 `{ serverNow, carogotchi }`; `claim`, 201 con la misma forma.
- **`GET /api/carodex`:** `serverNow`, `memberId` de la sesión (D-E05-22) y `total`, el número de Especies no retiradas (8); `discovered` no lleva las retiradas y va en el orden del contenido; `owned` cuenta los Carogotchis ya nacidos de esa Especie, en casa o descansando (un Huevo sin nacer no cuenta). `streak.current` es la racha **vigente** (ver [Racha](#racha)) y `nextEggAt` el siguiente número que concede Huevo.
- **`GET /api/carodex/family`:** `serverNow`, `memberId` de la sesión y `total`; solo Miembros activos de la Familia del actor, actor incluido, ordenados por nombre (`display_name_key`, `id`). Una Especie sin nadie no aparece. Las Especies van en el orden del contenido (lo ordena el código, no la consulta).
- **`newSpecies`:** cierto si al leer, antes del lote, no hay otro Carogotchi ya nacido de esa Especie del mismo Miembro; dos eclosiones simultáneas pueden responder `true` las dos.
- **Ids mal formados:** `not_found`.
- **Sin hechos de Actividad** al descansar ni al volver.

### Matriz de permisos

Todo lo que no aparece se deniega. Ningún rol de administración añade permisos.

| Acción | Sin sesión | PIN temporal | Sobre lo propio | Carogotchi ajeno en casa | Carogotchi ajeno que descansa, o de retirado | Concesión ajena o inexistente |
|---|---|---|---|---|---|---|
| `carogotchi.rest`, `carogotchi.comeHome` | `unauthenticated` | `forbidden` | Sí | `forbidden` | `not_found` | – |
| `carogotchi.care`, `carogotchi.hatch`, `carogotchi.evolve` | `unauthenticated` | `forbidden` | Sí (si descansa, `state_changed` `resting`) | `forbidden` | `not_found` | – |
| `carogotchi.rename` (E02) | `unauthenticated` | `forbidden` | Sí, también si descansa | Reglas de E02 | `not_found` | – |
| `egg.claim` | `unauthenticated` | `forbidden` | Sí | – | – | `not_found` |
| `carodex.readMine` | `unauthenticated` | `forbidden` | Sí | – | – | – |
| `carodex.readFamily` | `unauthenticated` | `forbidden` | Sí, solo su Familia | – | – | – |

Orden de las negativas: sesión, existencia y visibilidad (`not_found`), dueño (`forbidden`). `Resource` gana `resting?: boolean`, que rellena `loadVisibleCarogotchi`; la política responde `not_found` si `resting` y el actor no es el dueño, antes de mirar el rol. `Resource` gana también `grantId?`. La tubería solo entrega `:id` al cargador, por eso la ruta es `/api/eggs/{id}/claim`: `loadEggGrant(store, id)` devuelve `{ memberId, grantId, version }` solo si la concesión existe, es `kind = 'egg'` y su dueño está activo; si no, `not_found`. La regla de `egg.claim` responde `not_found` si falta o es de otro.

### Reparto por historia

El «paso 0» se confirma antes de abrir las pistas de pruebas y de implementación. Las rutas de paso 0 quedan registradas con su `action`, responden `internal` y se añaden a la lista `CALLS` de `apps/api/test/entry/all-routes.test.ts`, que recorre todas las rutas.

| Historia | Migración | Esquemas y contenido | Paso 0 |
|---|---|---|---|
| 5.1 | `0010_carogotchi_rest` | `carogotchi.ts`: `resting`, `homeMax`, motivos `resting`, `not_resting`, `home_full`, `not_adult` y `last_at_home`; `clan-schema.ts` y `clan.json`: `homeMax` | `care/command-parts.ts`, migración, esquemas, 2 rutas en `CALLS`, `restedAt` en `CareState`, firmas `rest` y `comeHome`, guardas `carogotchisAtHomeBelow` y `nonEggAtHomeAtLeast`, `Resource.resting`, carpeta `collection` en `apps/api/vitest.config.ts`, siembra de varios Carogotchis en `test/support/carogotchis.ts` y `e2e/support/database.ts` |
| 5.2 | `0011_streaks` | `species-schema.ts`, `species.ts`, 7 JSON de Especie nuevos, `clan.json` (`adoptionSpeciesIds`, `streakEggDays`), `collection.ts`, `pendingEggs`, `granted`, motivo `already_claimed`, `streak` y `evolve` en el `reason` de `egg.granted` | Migración, esquemas, ruta `claim` en `CALLS`, `Resource.grantId`, firmas de `streak.ts`, `versionIs` de `streaks`, `statusIs` de `grants`, módulo `collection`, vaciado de `streaks` en `test/support/database.ts` y `e2e/support/database.ts` |
| 5.3 (tras 5.2 y 2.6) | Ninguna | `collection.ts`: Carodex y Familia; `newSpecies`; `metrics.ts`: `okr4` | Esquemas, 2 rutas en `CALLS`, firmas de las consultas de `collection` |

- Las migraciones son `0010` y `0011` (D-E05-12): E04 llega hasta `0009`. Si otra épica fusiona antes una `0010`, quien fusiona segundo renumera (AD-19).
- **Orden:** 5.1 → 5.2 → 5.3, en una sola pull request (D-E05-39). Chocan entre sí en los manejadores de `care`, `hatch` y `evolve`, `contracts/src/carogotchi.ts`, `rules/src/care.ts`, el lote de reactivación en `features/clan`, `store`, `entry.tsx`, `features/home`, `clan.json` y `species/`.
- **Arte:** las 8 Especies tienen sus hojas desde E03; `unknown` queda para una que no cargue.

### Costuras de prueba

| Necesidad | Cómo |
|---|---|
| Controlar el tiempo y la racha | `TestClock`; `clock.advance` de días enteros. Los Carogotchis sembrados llegan con el Huevo de crecer ya concedido y el cuidado de ese día ya contado (D-E05-41, D-E05-55); `forgetEvolveEgg`, `forgetStreak` y `seedStreak` lo cambian |
| Controlar la Especie sorteada | Puerto de semilla de E02: la prueba fija la semilla (tabla de `pick`) |
| Intercalar otro comando | `Store` de prueba de E01 que ejecuta una función antes del primer `commitBatch` |
| Sembrar racha, concesiones y descanso | SQL directo sobre `streaks`, `grants` y `carogotchis`, respetando los `CHECK` |
| Probar el Carodex derivado | Sembrar `carogotchis` nacidos y sin nacer, de casa y descansando |
| Navegador | Sin control de reloj ni de semilla: se siembra D1 con `giveStreak`, `giveEggs` y `givesEgg` de `e2e/support/database.ts` (`streaks` con `current = 2` y `last_day` de ayer; `grants.content_id` antes de traer; `warmth` del Huevo) |

## Data schema and migrations

Comprobado con SQLite 3.50.4 el 2026-12-27 y, el SQL del descanso, otra vez el 2026-12-29 con SQLite 3.54.0 sobre las migraciones `0001` a `0009`: el SQL se aplica, los `CHECK` rechazan pares incoherentes y las consultas del Carodex devuelven lo esperado. `CARODEX_ENTRY` es una relación derivada de `carogotchis`, no una tabla.

```mermaid
erDiagram
    MEMBERS ||--o{ CAROGOTCHIS : posee
    MEMBERS ||--o| STREAKS : acumula
    MEMBERS ||--o{ CARODEX_ENTRY : "descubre (derivada)"
    MEMBERS ||--o{ GRANTS : recibe
    CAROGOTCHIS |o--o| GRANTS : nace_de
```

**`0010_carogotchi_rest.sql`**

```sql
ALTER TABLE carogotchis ADD COLUMN resting INTEGER NOT NULL DEFAULT 0 CHECK (resting IN (0, 1));
ALTER TABLE carogotchis ADD COLUMN rested_at INTEGER CHECK ((resting = 1) = (rested_at IS NOT NULL));
CREATE INDEX carogotchis_member_home ON carogotchis (member_id, resting, created_at, id);
```

SQLite no añade una restricción de **tabla** con `ALTER TABLE`, pero una restricción de **columna** puede referirse a otra columna ya existente. Por eso la coherencia va en la columna `rested_at`, que se añade después de `resting`, sin reconstruir la tabla. El orden de las dos sentencias importa. Las filas existentes quedan con `resting = 0` y `rested_at = NULL` y la cumplen.

**`0011_streaks.sql`**

```sql
CREATE TABLE streaks (
  member_id TEXT NOT NULL PRIMARY KEY REFERENCES members (id),
  current INTEGER NOT NULL CHECK (current >= 0),
  best INTEGER NOT NULL CHECK (best >= 0),
  last_day TEXT,
  version INTEGER NOT NULL
) STRICT;
```

**Guardar la racha.** La primera vez es un `INSERT` sin `ON CONFLICT`: si dos cuidados crean la fila a la vez, el choque de clave primaria es un error reintentable y, al repetir, la fila existe y el día cuenta una sola vez. Después es un `UPDATE` por `member_id` con `version = version + 1`. Si algún día se escribe como upsert, los incrementos se califican (`version = streaks.version + 1`), porque sin calificar son ambiguos en PostgreSQL.

### Carodex derivado

No hay tabla ni migración de datos: una Especie está descubierta por un Miembro si tiene (o tuvo, porque los Carogotchis nunca se borran) un Carogotchi suyo con `hatched_at`. Las consultas son de solo lectura y viven en las consultas públicas de `care`, que ya excluyen a los retirados (AD-20); `collection` compone con ellas las dos respuestas.

**El mío:** `discoveredAt` es el menor `hatched_at` y `owned` cuántos han nacido.

```sql
SELECT species_id, MIN(hatched_at) AS discovered_at, COUNT(*) AS owned
FROM carogotchis
WHERE member_id = ? AND hatched_at IS NOT NULL
GROUP BY species_id;
```

**El de mi Familia:** el parámetro es la Familia del actor.

```sql
SELECT DISTINCT c.species_id, m.display_name_key, m.id, m.display_name, m.avatar_id
FROM members AS m
JOIN carogotchis AS c ON c.member_id = m.id
WHERE m.family_id = ? AND m.status = 'active' AND c.hatched_at IS NOT NULL
ORDER BY c.species_id, m.display_name_key, m.id;
```

`newSpecies` es falso si `SELECT COUNT(*) FROM carogotchis WHERE member_id = ? AND species_id = ? AND hatched_at IS NOT NULL AND id <> ?` da más de 0.

### Notas por columna

| Columna | Regla |
|---|---|
| `carogotchis.resting`, `rested_at` | Solo las cambian `rest`, `come-home` y la reactivación (`rested_at`). Solo un adulto descansa (lo garantiza `rules`) |
| `streaks.current` | Racha contada hasta `last_day`; puede estar caducada: la lectura calcula la vigente |
| `streaks.best` | Máximo histórico. Decide si llegar al primer número da Huevo y el `nextEggAt` del Carodex |
| `streaks.last_day` | Día del Clan `YYYY-MM-DD`. Nunca retrocede |
| `carogotchis.hatched_at` (E02) | De él se deriva el Carodex; `rebase` no lo mueve |
| `grants` (E02) | Huevo pendiente: `kind = 'egg'`, `content_id` = Especie, `reason` = `streak` o `evolve`, `status = 'pending'`, `carogotchi_id` y `delivered_at` vacíos, `clan_day = clanDay(now)`, `version = 1`. Al traerlo: `delivered`, `carogotchi_id`, `delivered_at = now`, `version + 1` |

### Índices

| Índice | Para qué |
|---|---|
| `carogotchis_member_home` | `listMine` en su orden y las guardas de casa sin recorrer los que descansan |
| Clave primaria de `streaks` | Leer y guardar la racha |
| `carogotchis_member` (E02) o `carogotchis_member_home` | Las consultas del Carodex y `newSpecies`: cualquiera de los dos empieza por `member_id` (SQLite elige hoy el segundo) |
| `grants_member` (E02) | `pendingEggs` |

No hay limpieza nueva: `streaks` tiene una fila por Miembro.

## Reglas de colección, descanso y rachas

### Contenido

`species-schema.ts` gana `rarity: 'common' | 'rare' | 'very_rare'` (obligatorio si `origin = 'normal'`, ausente si es `friendship`) y `drawWeight` (entero positivo, solo origen normal). Las ocho Especies usan las mismas `hatch` y `stages` que Musguín en E02 y `warmthToHatch: 5`: la rareza no cambia el decaimiento. El orden de la tabla es el orden del catálogo.

| id | `name` | `origin` | `rarity` | `drawWeight` | `egg.warmIntervalMinutes` |
|---|---|---|---|---|---|
| `musguin` | Musguín | normal | common | 24 | 0 |
| `nubelo` | Nubelo | normal | common | 24 | 0 |
| `rocalin` | Rocalín | normal | common | 24 | 0 |
| `chispin` | Chispín | normal | rare | 11 | 240 |
| `caracola` | Caracola | normal | rare | 11 | 240 |
| `lunilla` | Lunilla | normal | very_rare | 6 | 480 |
| `trenzo` | Trenzo | friendship | – | – | 240 |
| `farolete` | Farolete | friendship | – | – | 240 |

`clan.json` gana `"adoptionSpeciesIds": ["musguin", "nubelo", "rocalin"]` (sustituye a la lista de E02), `"homeMax": 3` y `"streakEggDays": { "first": 3, "every": 7 }`.

Con 5 toques, el tiempo mínimo hasta poder eclosionar es: común, inmediato; rara y de amistad, 4 esperas × 240 = 960 min (16 h); muy rara, 4 × 480 = 1920 min (32 h). Entre toques insiste el motivo `cooling` de E02.

### Sorteo (`packages/rules/src/pick.ts`)

```ts
pick<T>(entries: readonly { value: T; weight: number }[], seed: number): T
// r = seed mod (suma de pesos); primera entrada cuyo peso acumulado supera r, en el orden dado
nextSeed(seed: number): number
// (seed × 1664525 + 1013904223) mod 2^32
```

`seed` es un entero sin signo de 32 bits, uno por petición. Hay una sola `pick`, que creó E04 en `pick.ts` junto a `nextSeed`. La lista del sorteo de Huevos son las Especies `origin = 'normal'` y `retired = false`. Se admiten repetidos.

**Orden de los sorteos de una petición:** Objeto de `careDay`, Objeto de `playDay`, Objeto de hito (`hatch` o `evolve`) y Huevo. Cada sorteo que ocurre usa la semilla actual y la avanza con `nextSeed`; uno que no ocurre no la avanza. Así el Objeto y el Huevo de un mismo comando no usan el mismo número. Las pruebas de API calculan la Especie esperada con `pick` y `nextSeed`, no con valores fijos, porque los sorteos de Objetos de la petición van antes.

| Semilla de la petición | Sorteos anteriores | Semilla del Huevo | Especie |
|---|---|---|---|
| 0 | Ninguno | 0 | `musguin` |
| 0 | Uno (`careDay`) | 1 013 904 223 (`r` = 23) | `musguin` |
| 23 | Uno | 1 052 188 298 (`r` = 98) | `lunilla` |

Suma: 3 × 24 + 2 × 11 + 6 = 100 (72 % común, 22 % rara, 6 % muy rara). Acumulados 24, 48, 72, 83, 94 y 100.

| Semilla | `r` | Especie |
|---|---|---|
| 0 / 23 | 0 / 23 | `musguin` |
| 24 / 47 | 24 / 47 | `nubelo` |
| 48 / 71 | 48 / 71 | `rocalin` |
| 72 / 82 | 72 / 82 | `chispin` |
| 83 / 93 | 83 / 93 | `caracola` |
| 94 / 99 | 94 / 99 | `lunilla` |
| 100 | 0 | `musguin` |
| 4 294 967 295 | 95 | `lunilla` |

**Primer Huevo:** `adoptionSpeciesIds[seed mod 3]`: semillas 0, 1, 2 y 5 dan `musguin`, `nubelo`, `rocalin` y `rocalin`.

### Descanso (`packages/rules/src/care.ts`)

`CareState` gana `restedAt: number | null`. `CareRefusal` y el resultado de etapa ganan `resting`. Solo descansan los adultos.

```ts
rest(state, now, species, care):
  { ok: true; state: CareState; transitions: Transition[] } | { ok: false; reason: 'not_adult' | 'resting' }
comeHome(state, now): { ok: true; state: CareState } | { ok: false; reason: 'not_resting' }
rebase(state, deltaMs): CareState
```

- **Límite único:** `advance` avanza hasta `min(now, restedAt)` cuando `restedAt` tiene valor. Ningún llamante (lectura, métricas, retirada, E06) puede envejecer a quien descansa.
- `rest`: responde `not_adult` si la etapa no es `adult` y `resting` si ya descansa; si no, `advance` hasta `now` y `restedAt = now`. No toca estadísticas, sueño ni bienestar. Como una cría no descansa, el crecimiento nunca queda congelado por un descanso.
- `comeHome`: `Δ = max(0, now − restedAt)`; `rebase(state, Δ)` y `restedAt = null`.
- `rebase` suma `Δ` a `lastUpdatedAt`, `sadSince`, `lastWarmedAt` y `restedAt` cuando tienen valor. `hatched_at`, `evolved_at` y `created_at` no se mueven.
- `applyCare`, `availableActions`, `hatch` y `evolve` responden `resting` si `restedAt` tiene valor. Con ello un Objeto de E04 tampoco se gasta.
- Ni el tope ni «uno en casa» son reglas de `rules`: los comprueban el módulo `care` y las guardas.

**Por qué el desplazamiento total es exacto.** Sea `R` el instante de descansar, `C` el de volver y `Δr₁ … Δrₙ` las retiradas entre medias. Cada reactivación mueve `lastUpdatedAt` y `restedAt` en `Δrᵢ`. Al volver, `Δ = C − (R + ΣΔr)`, y el desplazamiento total es `ΣΔr + Δ = C − R`: el tiempo congelado, ni más ni menos. Las retiradas caen siempre dentro del descanso o antes de él: un retirado no puede descansar a nadie porque no tiene sesión y la guarda `memberActive` falla.

#### Ejemplos de descanso

Adulto de Musguín despierto, `well`, 5000 en las cuatro estadísticas en `L`. Orden `food`/`hygiene`/`happiness`/`energy`. Tasas de adulto despierto 2/2/2/2; no hay crecimiento.

| N.º | Paso | Cálculo | Esperado |
|---|---|---|---|
| A1 | Descansa en `L + 600 min` | 5000 − 2×600 = 3800 | 3800/3800/3800/3800, `lastUpdatedAt = L + 600 min`, `restedAt = L + 600 min` |
| A2 | Vuelve 10 días después, `C = L + 15 000 min` | `Δ` = 14 400 min = 864 000 000 ms | Mismas estadísticas, `lastUpdatedAt = L + 15 000 min`, `restedAt = null` |
| A3 | Lectura en `C + 60 min` | 3800 − 2×60 = 3680 | 3680/3680/3680/3680 |
| B1 | Como A1 pero descansa en `R = L + 600 min + 30 s` | 600 minutos aplicados, sobran 30 s | `lastUpdatedAt = L + 600 min`, `restedAt = R` |
| B2 | Retirado en `R + 2 días`, reactivado 3 días después | `Δr` = 4320 min | `lastUpdatedAt = L + 4920 min`, `restedAt = R + 4320 min`; estadísticas iguales |
| B3 | Vuelve en `C = R + 10 días` | `Δ = C − (R + 4320 min)` = 10 080 min; total 4320 + 10 080 = 14 400 min | `lastUpdatedAt = L + 15 000 min`; quedan los 30 s pendientes |
| B4 | Lectura en `C + 60 min` | Han pasado 60 min y 30 s desde `lastUpdatedAt`: 60 minutos completos | 3680 en las cuatro, igual que A3 |
| C | Dos retiradas de 3 y 5 días; vuelve en `R + 20 días` | `Δ` = 20 − 8 = 12 días; total 20 días | Mismo estado que sin retiradas |

**D – Triste.** Entrada 1000/7200/7200/7200, `sad`, `sadSince = L − 600 min`. Descansa en `L + 90 s`: 998/7198/7198/7198, `lastUpdatedAt = L + 1 min`. Vuelve 10 días después (`Δ` = 864 000 000 ms): `lastUpdatedAt = L + 1 min + Δ`, `sadSince = L − 600 min + Δ`. Leer en `C + 30 s` da 996/7196/7196/7196 y `became_sick` llega en `L + 840 min + Δ`, no antes.

### Casa: tope y «uno en casa»

Son dos cuentas distintas sobre los Carogotchis del Miembro con `resting = 0`:

- **Tope:** cuenta todos, Huevos incluidos. Se admite otro (`come-home` o `claim`) solo si la cuenta es menor que `homeMax`.
- **Uno en casa:** cuenta los que no son Huevo (`stage <> 'egg'`), porque un Huevo no decae y no vale como el que se queda. Se admite `rest` solo si la cuenta es al menos 2.

| En casa (tope) | `come-home` o `claim` |
|---|---|
| 1 o 2 | Aceptado |
| 3 | `state_changed` `home_full` |

| En casa | `rest` de un adulto |
|---|---|
| Un adulto y dos Huevos | `state_changed` `last_at_home` |
| Un adulto y una cría | Aceptado |
| Solo ese adulto | `state_changed` `last_at_home` |

Con 2 en casa y 10 peticiones simultáneas para la última plaza: 1 aceptada y 9 `home_full`.

### Racha

`packages/rules/src/streak.ts`, puro, con días como cadenas y sin zona horaria:

```ts
previousDay(day: string): string                       // día natural anterior de 'YYYY-MM-DD'
daysBetween(from: string, to: string): number          // días naturales
shiftDay(day: string, days: number): string
type StreakState = { current: number; best: number; lastDay: string | null }
type StreakEggDays = { first: number; every: number }  // streakEggDays de clan.json
recordCareDay(state: StreakState, today: string): { state: StreakState; changed: boolean }
isStreakEggDay(current: number, bestBefore: number, days: StreakEggDays): boolean
effectiveStreak(state: StreakState, today: string): number
nextEggAt(current: number, best: number, days: StreakEggDays): number
```

La aritmética es de enteros (número de día del calendario gregoriano), sin `Date`: Biome y `care-rules-boundaries.test.ts` lo prohíben en `rules` (D-E05-23). Las pruebas la comparan con `Date.UTC`.

- `recordCareDay`: si `lastDay` no es nulo y `today <= lastDay`, no cambia nada: la racha solo cambia con un Día del Clan **posterior** a `lastDay`. Si `lastDay = previousDay(today)`, `current + 1`; si no, `current = 1`. Después `lastDay = today` y `best = max(best, current)`. Si dos peticiones de días distintos se confirman en orden inverso, la racha puede quedar en 1 en lugar de sumar: se acepta.
- `isStreakEggDay`: `current = 3` con `bestBefore < 3` (una sola vez por Miembro, con el `best` anterior a ese cuidado), o `current` múltiplo de 7: 7, 14, 21, 28…
- `effectiveStreak`: `current` si `lastDay >= previousDay(today)`; si no, 0. La racha rota se guarda hasta el siguiente cuidado.
- `nextEggAt`: 3 si `best < 3`; si no, el siguiente múltiplo de 7 mayor que la racha vigente. Con `best` 2: 3; con `best ≥ 3` y vigente 0, 3 o 6: 7; vigente 7 o 13: 14; vigente 14: 21.

Cuenta todo comando que registra `care.performed` (`warm` incluida; `wake` no).

#### Ejemplos de racha

| Entrada | Cálculo | Esperado |
|---|---|---|
| Cuida `2027-04-01`, `04-02`, `04-03` | 1, 2, 3; `best` anterior 2 | Huevo el día 3 |
| Falta `04-04`, cuida `04-05` | `previousDay` = `04-04` ≠ `04-03` | `current = 1`, `best = 3`, sin Huevo |
| Sigue `04-06` y `04-07` | 2, 3; `best` anterior ya 3 | Sin Huevo |
| Segundo cuidado el mismo día | `today <= lastDay` | Sin cambios |
| Petición de `2027-04-01` que confirma después de otra del `04-02` | `today < lastDay` | Sin cambios; si el `04-01` no estaba contado, la racha se queda en 1 en lugar de 2 (aceptado) |
| Siete días seguidos; catorce | `current` 7 y 14 | Huevos en 3 y 7; y en 14 |
| 56 días seguidos | 3, 7, 14, 21, 28, 35, 42, 49 y 56 | 9 Huevos |
| 56 días cortando antes del día 7 (por ejemplo, 3 sí y 1 no) | Solo el primer 3 | 1 Huevo |
| `previousDay("2027-02-01")`, `("2027-03-01")`, `("2028-03-01")`, `("2028-01-01")` | Calendario | `2027-01-31`, `2027-02-28`, `2028-02-29`, `2027-12-31` |
| `previousDay("2027-03-29")`, `("2027-03-28")`, `("2027-11-01")`, `("2027-10-31")` | Cambios de hora | `2027-03-28`, `2027-03-27`, `2027-10-31`, `2027-10-30` |

| Instante UTC del cuidado | `clanDay` | Racha |
|---|---|---|
| `2027-03-27T22:30:00Z` | `2027-03-27` | 1 |
| `2027-03-27T23:30:00Z` | `2027-03-28` | 2 |
| `2027-03-28T22:30:00Z` | `2027-03-29` | 3 (el día 28 dura 23 h) |
| `2027-10-30T22:30:00Z` | `2027-10-31` | `previousDay` = `10-30` |
| `2027-10-31T22:30:00Z` | `2027-10-31` | Mismo día (dura 25 h): sin cambios |
| `2027-10-31T23:30:00Z` | `2027-11-01` | +1 |
| `2027-12-31T23:30:00Z` | `2028-01-01` | +1 si el anterior fue `2027-12-31` |

#### Racha al reactivar

`n = daysBetween(clanDay(retired_at), clanDay(reactivated_at))` y `lastDay = shiftDay(lastDay, n)`. No cambia `current` ni `best`.

| Caso (retirado `2027-03-27`, reactivado `2027-04-01`, `n = 5`) | `lastDay` | Cuida el día | Esperado |
|---|---|---|---|
| Había cuidado el día de la retirada | `04-01` | `04-01` | Sin cambios (ese día ya cuenta) |
| Igual | `04-01` | `04-02` | +1 |
| Había cuidado el `03-26` | `03-31` | `04-01` | +1: ni rota ni crecida |
| La racha ya estaba caducada (`03-20`) | `03-25` | `04-01` | `current = 1`: no resucita |

## Component and state flows

### Casa y descanso

```mermaid
stateDiagram-v2
    state "Carogotchi" as C {
        [*] --> EnCasa : adopt o claim
        EnCasa --> Descansando : rest, adulto y queda otro no Huevo
        Descansando --> EnCasa : come-home, con menos de 3 en casa
    }
    state "Concesión de Huevo" as G {
        [*] --> pending : racha o evolución
        pending --> delivered : claim, con menos de 3 en casa
    }
```

### Orden de una petición

El de E02 sin pasos nuevos: validar, leer el reloj una vez y generar la semilla, y por intento actor, `loadResource` (`loadVisibleCarogotchi` o `loadEggGrant`), `authorise`, renovar sesión, recibo y manejador. El manejador lee, aplica `advance`, que no pasa de `restedAt`, y la regla, cuyo primer motivo es `resting`, comprueba tope de casa o «uno en casa», después el del día y confirma un lote. La semilla es la misma en los tres intentos.

### Lotes de cada comando

Como en E02: cada guarda usa la versión que el manejador juzgó; los hechos llevan `occurred_at = max(now, last_updated_at)`; `usage` es la guarda `usageBelow` y su sentencia en `daily_usage`. El adaptador ejecuta guardas, sentencias en su orden, hechos y vacía `batch_guard`.

| Comando | Guardas | Sentencias, en orden | Hechos |
|---|---|---|---|
| `carogotchi.rest` | `memberActive`, `versionIs` del Carogotchi, `nonEggAtHomeAtLeast`, `usageBelow` | Estado avanzado, `resting = 1`, `rested_at`, `version + 1`; `members.version + 1`; uso; recibo | Transiciones pendientes |
| `carogotchi.comeHome` | `memberActive`, `versionIs`, `carogotchisAtHomeBelow`, `usageBelow` | `rebase`, `resting = 0`, `rested_at = NULL`, `version + 1`; `members.version + 1`; uso; recibo | Ninguno |
| `egg.claim` | `memberActive`, `statusIs` de `grants` `pending`, `carogotchisAtHomeBelow`, `usageBelow` | Insertar Carogotchi huevo (estadísticas `hatch`, `version` 1); concesión `delivered`; `members.version + 1`; uso; recibo | `carogotchi.adopted` |
| `carogotchi.care` con día nuevo de racha | Las de E02 y `versionIs` de `streaks` (sin fila, ninguna: decide la clave primaria, con error reintentable) | Carogotchi; unidad gastada; por cada Objeto ganado, su concesión y su pila; insertar o actualizar `streaks`; si toca, concesión `pending` del Huevo; uso; recibo | Los de E02 y E04 y, el último, `egg.granted` si toca |
| `carogotchi.care` el mismo día | Las de E02 | Las de E02 | Los de E02 |
| `carogotchi.evolve` | Las de E02 | Carogotchi; concesión y pila del Objeto; concesión `evolve-egg`; uso; recibo | Los de E02 y E04 y `egg.granted` |
| `carogotchi.hatch` | Las de E02 | Las de E02 (el Carodex no escribe nada) | Los de E02 |
| `member.retire` (ampliado) | Las de E02, solo con los Carogotchis en casa | Las de E02; quien descansa no se toca | Transiciones de los de casa |
| `member.reactivate` (ampliado) | Las de E02 y `versionIs` de `streaks` si hay fila | `rebase` de todos, también `rested_at`; después, `last_day` desplazado. Sin fila, sin `last_day` o sin cambio de Día del Clan, nada de la racha | Ninguno |

El Carogotchi se inserta **antes** de actualizar la concesión, porque `grants.carogotchi_id` lo referencia. Retirada y reactivación leen los Carogotchis del Miembro sin `LIMIT`: la retirada, los de casa; la reactivación, todos. La clave de cada Huevo se lee antes con `grantedKeys` (D-E05-19).

**Hechos.** `egg.granted` de racha o evolución: autor y dueño el Miembro, `carogotchi_id` vacío (el Huevo aún no existe), `origin` `normal`, `payload` `{ "speciesId", "reason": "streak" | "evolve" }`. `carogotchi.adopted` al traerlo: como en E02.

**Columnas que lee y escribe cada guarda** (aislamiento por instantánea):

| Guarda | Fila que lee | Fila que escribe el lote | ¿Detecta el conflicto? |
|---|---|---|---|
| `versionIs` Carogotchi | `carogotchis` | La misma | Sí |
| `carogotchisAtHomeBelow` | Carogotchis en casa del Miembro (recuento) | `members` (ancla) y el Carogotchi | Sí, por `members.version` |
| `nonEggAtHomeAtLeast` | Carogotchis no Huevo en casa del Miembro (recuento) | `members` (ancla) y el Carogotchi | Sí, por `members.version` |
| `statusIs` concesión | `grants` | La misma | Sí |
| `versionIs` racha | `streaks` | La misma (o inserción con clave primaria) | Sí |
| `memberActive` | `members` | No la escriben `rest` ni `care` | La retirada escribe `members` y el Carogotchi que avanza. Ver carreras 5 y 10 |
| `usageBelow` | `daily_usage` | La misma | Sí |

### Carreras

| N.º | Carrera | Qué la resuelve | Qué recibe quien pierde |
|---|---|---|---|
| 1 | Dos `come-home` o `claim` por la última plaza | `carogotchisAtHomeBelow` y ancla en `members` | `home_full` |
| 2 | El mismo Huevo desde dos dispositivos | `statusIs` `pending` | `already_claimed`; con el mismo `commandId`, la respuesta guardada |
| 3 | Dos cuidados el mismo día en dos Carogotchis | `versionIs` de `streaks` o, en la primera fila, su clave primaria (error reintentable) | Se repite, ve `lastDay = hoy` y el día cuenta una sola vez; además `grant_key` es única |
| 4 | Descansar a la vez que un cuidado | `versionIs` del Carogotchi | Si gana el descanso, el cuidado recibe `resting`; si gana el cuidado, el descanso se repite y se aplica |
| 5 | Descansar o volver a la vez que retiran al dueño | `memberActive`; la retirada, `versionIs`. `come-home` además cambia `members.version` | El comando del retirado, `unauthenticated`; la retirada que pierde se repite |
| 6 | Dos eclosiones de la misma Especie | Nada: el Carodex no escribe | Las dos pueden decir `newSpecies: true` |
| 7 | Cuidados de días distintos confirmados en orden inverso | El día sale del `now` de la petición; `today <= lastDay` no cambia nada | El cuidado se aplica sin contar racha, que puede quedar en 1 |
| 8 | Evolucionar desde dos dispositivos | `versionIs` y clave única `evolve-egg` | `state_changed` `not_baby` |
| 9 | Reactivar a la vez que nada más | El retirado no tiene sesión | – |
| 10 | `claim` a la vez que la retirada | `memberActive` en el `claim` | Si gana la retirada, el `claim` recibe `unauthenticated` y el Huevo queda pendiente. Si gana el `claim`, la retirada no se repite, porque no mira `members.version` (D-E02-27): un Huevo no decae y la reactivación lo pone al día |
| 11 | `come-home` del mismo Carogotchi dos veces | `versionIs` | `not_resting` |
| 12 | `rest` de uno mientras vuelve o se trae otro | Las dos escriben `members.version` | Nadie si cabe todo: la guarda de cada una se comprueba dentro de su lote. La que ya no cumple la suya se repite y responde su motivo |
| 13 | Adopción a la vez que `claim` | No puede ocurrir: sin adopción no hay racha ni evolución que conceda | – |
| 14 | Lectura de otro Miembro durante `rest` | La lectura no escribe | La vista anterior o `not_found` |
| 15 | Dos descansos a la vez, con dos no Huevos en casa | `nonEggAtHomeAtLeast` y ancla en `members` | `last_at_home` |

En la carrera 5 con un `rest` en un almacén con instantáneas, el `UPDATE` de la retirada y el del `rest` tocan la misma fila del Carogotchi, que estaba en casa: uno de los dos aborta.

### Web

- **Casa:** con dos o más Carogotchis, o un Huevo esperando (D-E05-27), tira «Mis Carogotchis» con los de casa (miniatura ×2, insignia, la elegida con borde doble, orden estable) y «Todos», que abre un `sheet` con «En casa (2 de 3)» (con el número de los de casa), «Descansando» (insignia de descanso, D-E05-48) y «Huevos esperando». La elegida es estado en memoria de `entry.tsx` (por defecto la primera), sobrevive al cambio de pestaña y vale también en la Mochila (D-E05-46). Traer a uno a casa no cambia el que se muestra; mandar a descansar al que se muestra desde este dispositivo deja en su lugar al primero de casa. Tras cada `rest`, `come-home` y `claim` la web vuelve a leer la lista, que es quien da el orden. Siempre queda alguien en casa.
- **Acciones:** lo que se dice con «Todos» abierto se lee dentro de él (D-E05-45). «A descansar» pregunta «¿{nombre} se va a descansar? No habrá que cuidarlo. Nadie podrá visitarlo.» («A descansar» y «No», que no admiten toques durante los primeros 400 ms, D-E05-69); en Huevos y crías se ve desactivado y al tocarlo explica «Solo descansan los adultos». «A casa»; «Traer a casa». Casa llena al volver: «No caben más en casa». Textos: «Está descansando» (teclas desactivadas que lo explican), «Solo descansan los adultos» (`not_adult`), «Tiene que quedar uno en casa» (`last_at_home`), «Ya está en casa» (`not_resting`), «Ya lo has traído» (`already_claimed`).
- **Premio:** si `granted` trae un `egg`, en Casa o en la Mochila (D-E05-28), pantalla «¡Huevo nuevo!» con «Ver huevo» (hace `claim` y lo muestra en Casa) y «Luego». Debajo del huevo, «Por tu racha» (`streak`) o «Por crecer» (`evolve`), que la web toma del `reason` de la entrada (D-E05-40); con un `reason` que no conoce queda el texto genérico, sin esa línea (también en las filas de «Huevos esperando»). Con la casa llena, en la pantalla y al recibir `home_full` de `claim`: «No caben más en casa. Manda uno a descansar.» solo si se puede mandar a alguno a descansar (un adulto en casa y al menos dos en casa que no son Huevo) o, si no, «No caben más en casa. Espera a que crezcan.», con «Mis Carogotchis» en la pantalla. La web decide «llena» con `listMine` y el servidor responde `home_full` si cambió. Entre la respuesta del cuidado y el premio, Casa no admite toques ni enseña nada del Huevo ganado (D-E05-50 y D-E05-56), y lo demás que había que decir se dice al cerrarlo (D-E05-49).
- **Carodex** (tras Casa y Mochila en la barra que ya existe): segmentos «Mío» y «Familia». «Mío»: «{n} de 8», «Días seguidos: {n}» y «Huevo nuevo a los {n}», nunca en rojo ni con cuenta atrás; rejilla de 8 en orden de contenido: descubierta, sprite ×3, nombre y rareza («Común», «Rara», «Muy rara», «De amistad» con estrellas o corazones); por descubrir, silueta `ink`, «?» y rareza; las de amistad, «Nace de una amistad». «Familia»: lo mismo con el contador de la Familia y, en cada ficha, 4 avatares como mucho y «+N» (D-E05-64). Los segmentos se quedan a la vista desde 560 px de alto (D-E05-65). Ficha: huevo, cría y adulto, nombre, rareza, «Tienes {n}» (en «Familia», «Aún no la has descubierto» si yo no la tengo) y, en «Familia», quién. Tocar una por descubrir: «Aún no la has descubierto»; en «Familia», «Aún no la tiene nadie».
- **Especie nueva:** tras poner el nombre, «¡Nueva especie!» con «Ver en el Carodex» y «¡Vale!», salvo con una Especie retirada (D-E05-62). El Carodex se abre siempre en «Mío» y «Atrás» va a Casa (D-E05-59).
- **Accesibilidad:** cada ficha es un botón («Musguín, común, descubierta», «Por descubrir, rara»); los segmentos son pestañas con flechas; contadores en Atkinson Hyperlegible negrita.

## Invariants and decisions

Rango de esta épica: AD-70 a AD-79. Usados: AD-70 a AD-78.

### AD-70 – Tres en casa, sin tope total

- **Binds:** 5.1, 5.2, E06, E07, E08
- **Prevents:** que cuidar varios se vuelva una obligación o que un tope rechace un premio.
- **Rule:** Un Miembro puede tener cualquier número de Carogotchis, pero como mucho `homeMax` (3) con `resting = 0`, Huevos incluidos. Solo los de casa decaen, crecen, se cuidan y se visitan. El dueño decide quién descansa, con dos límites: solo descansan los adultos y siempre queda en casa al menos un Carogotchi que no sea Huevo. La vista lleva `resting` y las consultas públicas para otros excluyen a quien descansa.
- **Why:** OQ-7. La visita diaria queda en pocos toques, completar 8 Especies sigue siendo posible y no se puede congelar todo al salir del juego (OKR-2, UJ-3).

### AD-71 – Descansar es congelar con un límite de `advance`

- **Binds:** 5.1, E06, E07, E10, `metrics`
- **Prevents:** que cada lector recuerde no avanzar a quien descansa o que el tiempo congelado se cuente dos veces tras una retirada.
- **Rule:** `restedAt` forma parte de `CareState`; `advance` no pasa de él; `comeHome` aplica `rebase` con `now − restedAt`; `rebase` desplaza también `restedAt`. La retirada no escribe a quien descansa; la reactivación sí lo desplaza.
- **Why:** reutiliza la congelación de AD-20 y mantiene `advance` como única regla de tiempo (INV-9).

### AD-72 – Racha por días de calendario, sin castigo

- **Binds:** 5.2, 5.3
- **Prevents:** que la racha dependa de horas o zonas, que dos cuidados cuenten dos días o que una racha rota se muestre como pérdida.
- **Rule:** Una fila `streaks` por Miembro. Cuenta todo comando con `care.performed`, con el Día del Clan de `now`, y solo si es posterior a `last_day`; la aritmética es de cadenas en `rules`. Huevo a los 3 días una sola vez (con `best < 3`) y en cada múltiplo de 7. Un día sin cuidados deja la vigente en 0 en silencio. La guarda es `versionIs` de `streaks` por `member_id`, o la clave primaria al insertar. La reactivación desplaza `last_day` los días retirados.
- **Why:** la regla más simple compatible con INV-5 y OKR-2; repetir el Huevo de 3 días premiaba cortar la racha.

### AD-73 – Los Huevos nuevos se conceden pendientes y se traen a casa

- **Binds:** 5.2, E07
- **Prevents:** Huevos dobles, perdidos o rechazados por el tope.
- **Rule:** Racha (`streak:{memberId}:{clanDay}`) y evolución (`evolve-egg:{carogotchiId}`) insertan en `grants` una concesión `egg` `pending`, con la Especie ya sorteada, en el lote que la causa, y el hecho `egg.granted`. No caduca. `egg.claim` la convierte en Carogotchi con `statusIs` `pending`. E07 usa el mismo camino.
- **Why:** AD-7. Sortear al conceder hace que repetir o esperar no cambie el resultado.

### AD-74 – El Carodex es una vista derivada

- **Binds:** 5.3, E08
- **Prevents:** una segunda copia de lo descubierto que haya que rellenar, sincronizar o que se desvíe.
- **Rule:** No hay tabla: una Especie está descubierta si el Miembro tiene un Carogotchi de ella con `hatched_at`. `care` es dueño de las consultas, de solo lectura y con agregados explícitos, y `collection` de las respuestas; de `care`, `collection` solo importa `care/queries.ts`, que no importa nada de `collection`, y así no hay círculo; la de Familia se une a los Miembros activos de la Familia del actor y no existe vista de otra Familia.
- **Why:** los Carogotchis nunca se borran, así que `carogotchis` ya lo sabe todo (AD-20, AD-22).

### AD-75 – Guardas de casa y fila ancla

- **Binds:** 5.1, 5.2, E07
- **Prevents:** superar el tope o dejar la casa vacía con peticiones simultáneas.
- **Rule:** Dos guardas con nombre sobre los Carogotchis del Miembro con `resting = 0`: `carogotchisAtHomeBelow { memberId, max }`, cierta si hay menos de `max`, para `come-home` y `claim`; y `nonEggAtHomeAtLeast { memberId, min }`, cierta si hay al menos `min` con `stage <> 'egg'`, para `rest` (`min: 2`). Todo lote que usa una suma 1 a `members.version`: sin una fila escrita en común, dos descansos simultáneos dejarían la casa vacía con aislamiento por instantánea. La adopción no las usa, porque es siempre el primer Carogotchi y ya suma a `members.version`.
- **Why:** AD-5 y AD-22.

### AD-76 – Qué se registra

- **Binds:** 5.1 a 5.3
- **Prevents:** ruido en Actividad o nombres en los registros.
- **Rule:** El registro de peticiones es el de E01. Se guardan `egg.granted` (con dos `reason` nuevos, en una lista cerrada) y `carogotchi.adopted`; descansar, volver, la racha y el Carodex no generan hechos. Ningún registro lleva nombres, cuerpos, semillas ni `commandId`. No hay sucesos de seguridad nuevos.
- **Why:** AD-8 y AD-16.

### AD-77 – Presupuesto de CPU y de filas

- **Binds:** 5.1 a 5.3
- **Prevents:** rutas que no caben en el plan gratuito.
- **Rule:** El número de consultas de una petición no depende del tiempo ni del número de Carogotchis, salvo retirada y reactivación, que escriben una sentencia por Carogotchi afectado dentro de un solo lote. `advance` de quien descansa no hace trabajo. El percentil 95 de CPU de `care` no pasa de 5 ms (AD-49). `listMine` corta en 200.
- **Why:** AD-1. Cifras estimadas sin medir (D1 cuenta filas de tabla y de índice).

**Notas de E02 al construirse (2026-12-28).** Decidido por el orquestador; pendiente de revisión del responsable de producto.

- Todo comando de juego nuevo (`rest`, `come-home`, `claim` y los demás) debe exigir `memberActive` del dueño: `versionIs` del Carogotchi solo no basta, porque una retirada en el tercer intento no escribe los Carogotchis (D-E02-27). Esto corrige la idea de que la retirada siempre escribe el Carogotchi que avanza.
- El lote de retirada y reactivación crece con N Carogotchis: como mucho 7 + 4N y 9 + 4N sentencias. Se estima un límite seguro de 200 Carogotchis por Miembro, sin medir en un D1 desplegado. Un lote demasiado grande haría imposible retirar a un Miembro.
- Una Especie que el contenido no conozca hace que Casa, «Sus Carogotchis» y las métricas respondan `internal`.
- AD-49 estima ahora unas 21 filas por cuidado y no 20 (cinco índices en `activity`): las cifras de esta tabla suben en la misma fila.

| Comando | Filas escritas estimadas |
|---|---|
| Cuidado sin día nuevo | 20 (AD-49) |
| Primer cuidado del día | 20 + guarda 2 + racha 1 (2 la primera vez) = 23 o 24 |
| Cuidado que concede Huevo | 23 + concesión 4 + `egg.granted` 7 = 34 |
| `rest` | Guardas 8, Carogotchi 2 (fila e índice), Miembro 1, uso 1, recibo 3 y sesión 2 = 17; más 7 por transición |
| `come-home` | Guardas 8, Carogotchi 2, Miembro 1, uso 1, recibo 3 y sesión 2 = 17 |
| `claim` | Guardas 8, Carogotchi 4, concesión 2, Miembro 1, hecho 7, uso 1, recibo 3 y sesión 2 = 28 |
| `evolve` | 20 (E02) + 11 = 31 |
| `hatch` | 20 (el Carodex no escribe) |
| Retirada | Como E02, solo por los de casa (3 como mucho) |
| Reactivación | 3 por Carogotchi (guarda 2 y fila 1) y 3 de racha; con 60 Carogotchis, unas 183 |
| Lectura | 0 con `X-Refresh: auto` |

Uso diario con 40 Miembros, 3 en casa y 50 comandos cada uno: 2 000 comandos × unas 20 = 40 000 filas (40 % de las 100 000 gratuitas). El peor caso sigue siendo el de AD-49: el tope de 400 comandos por Miembro no cambia. Los lotes cuentan como una consulta en D1.

### AD-78 – Catálogo, rareza y un solo sorteo

- **Binds:** 5.2, E04, E07
- **Prevents:** dos funciones de sorteo, pesos en el código o una rareza que perjudique.
- **Rule:** Rareza y peso son datos de la Especie; la rareza solo cambia probabilidad, aspecto y espera del Huevo. Se usa la única `pick` genérica y `nextSeed` en `packages/rules/src/pick.ts`, con el orden de sorteos fijado arriba. El primer Huevo se sortea entre las tres comunes; los demás entre las normales no retiradas con pesos.
- **Why:** AD-10 y AD-2.

## Security and privacy

### Amenazas

| Amenaza | Defensa | Lo que queda |
|---|---|---|
| Superar el tope o vaciar la casa con peticiones a la vez | Guardas y fila ancla (AD-75) | – |
| Traer o ver el Huevo de otro | `not_found` uniforme; el actor sale de la sesión | – |
| Elegir la Especie de un Huevo | Sorteo con semilla del servidor al conceder; el cliente solo envía `commandId` | – |
| Inflar la racha | Un día cuenta una vez; la fecha es la del servidor; «Arriba» no cuenta | Un solo toque diario basta, que es la regla |
| Mandar a descansar cada noche para que no decaiga | Solo descansan los adultos y siempre queda un no Huevo en casa; crías y rescates siguen existiendo | Un adulto que no sea el último puede saltarse el decaimiento a voluntad, con dos toques y el tope diario |
| Esconder un enfermo descansándolo | Solo un adulto y nunca el último; vuelve enfermo | La contramétrica de OKR-2 corta su tramo en `rested_at` y excluye a quien descansa la semana entera (A-E05-13) |
| Acumular Huevos sin fin (cada adulto da otro) | No cuesta dinero; la vista corta en 50 pendientes y 200 Carogotchis | Las filas crecen despacio: como mucho un Huevo por cada 7 días de racha y uno por adulto |
| Ver el Carodex de otra Familia | No hay ruta; la Familia sale de la sesión | – |
| Ver a un retirado | La consulta pública de `clan` lo excluye | Sus filas se conservan |
| Comprar ventajas | No existe ninguna vía de pago ni de concesión manual (INV-3) | – |

### Datos de menores

E05 no recoge ningún dato nuevo de la persona. `streaks` son ids, números y fechas y el Carodex no guarda nada nuevo. La vista de Familia muestra nombre visible y avatar, ya conocidos en la Familia. Registros: los de E01. **R-E05-01:** el tope de 3 en casa es la opción conservadora para que la colección no se vuelva carga; si se sube, hay que revisar el ritmo de E02.

## Test strategy

| Capa | Dónde | Qué demuestra |
|---|---|---|
| Reglas | `packages/rules` | Ejemplos A a D con y sin retiradas; `rest` con `not_adult` y `resting`; `rebase` con `restedAt`; `advance` no pasa de `restedAt`; componibilidad; todas las filas de `pick` y `nextSeed`; todas las de racha, hitos, cambios de mes, año y hora (2027-03-28 y 2027-10-31) y de reactivación |
| Contenido | `packages/content` | 8 Especies válidas; pesos suman 100; `rarity` y `drawWeight` según `origin`; `adoptionSpeciesIds` son comunes existentes |
| API | `apps/api/test/collection/` (añadida a `vitest.config.ts`) | Política de las 5 rutas (sin sesión, otro Miembro, otra Familia, PIN temporal) y su entrada en `all-routes.test.ts`; tope exacto con 10 a la vez y una plaza (1 aceptada); dos `rest` a la vez (1 `last_at_home`); carreras 1 a 4, 8, 10, 11 y 15; tope del día en `rest`, `come-home` y `claim`; doble entrega de `commandId`; racha y sus Huevos con `TestClock`, con la Especie calculada con `pick` y `nextSeed`; retirada y reactivación con uno descansando y con racha; quien descansa es `not_found` para otros, también administradores; Carodex propio (`owned` sin Huevos) y de Familia sin retirados; contramétrica con un descanso de semana entera y con una retirada en medio; `okr4` con eclosiones de amistad sembradas dentro y fuera de la semana 8 |
| Migraciones | `apps/api/test/node/` (existente) | Numeración, solo añadir y estructura o datos |
| Navegador | `e2e/specs/collection.spec.ts`, `eggs.spec.ts`, `carodex.spec.ts` | Tira y `sheet`, descanso, premio, casa llena, Carodex propio y de Familia, ficha |

### Pruebas de navegador con `@ci`

| Prueba | Criterio del README |
|---|---|
| Una racha concede un Huevo, eclosiona y su Especie aparece en el Carodex y en la vista de Familia | Camino feliz de un recorrido (UJ-2) y comprobación del PRD |
| Mandar a descansar y traer a casa | Camino feliz de un recorrido |
| Traer a casa el Huevo de otro Miembro por la API responde `not_found` | Regresión de acceso |

La primera siembra `streaks` y el `warmth` del Huevo y fija `grants.content_id` a una Especie que el Miembro no tenga, porque el navegador no controla reloj ni semilla. Sin etiqueta: textos, 320 px, movimiento reducido y segmentos con teclado.

### Lo que no se puede comprobar en local

| Qué | Quién y dónde |
|---|---|
| Tres días seguidos reales y la llegada del Huevo | Persona en `preview` (5.2) |
| `ALTER TABLE … ADD COLUMN … CHECK` entre columnas en un D1 desplegado | Primer despliegue en `preview` |
| Lotes simultáneos en D1 desplegado, CPU y filas reales | Panel de Cloudflare |

## Portability

| Costura nueva | En D1 | En AWS (AD-22) |
|---|---|---|
| `carogotchisAtHomeBelow`, `nonEggAtHomeAtLeast` | Inserción en `batch_guard` | Recuento en la transacción; la escritura de `members` detecta el conflicto |
| `versionIs` de `streaks` | Columna `member_id` | `SELECT … FOR UPDATE` |
| `statusIs` de `grants` | Inserción en `batch_guard` | Igual que las demás guardas |
| Columnas de descanso | `ALTER TABLE` con `CHECK` de columna | El esquema traducido declara las columnas y el `CHECK` como restricción de tabla |
| Consultas del Carodex | `GROUP BY` y `DISTINCT` | Iguales |
| `pick`, `nextSeed` y racha | `rules` | Sin cambios |

El SQL evita `rowid`, fechas y JSON.

## Spine impact and deferred

**Enmiendas a la columna**, aplicadas el 2026-12-30:

| Dónde | Qué |
|---|---|
| AD-2 | `CareState` gana `restedAt`; `advance` se detiene en él; nuevas funciones `rest`, `comeHome`, `pick`, `nextSeed` y las de racha |
| AD-5 | Guardas `carogotchisAtHomeBelow` y `nonEggAtHomeAtLeast`; `versionIs` admite `streaks` y `statusIs` admite `grants` |
| AD-7 | Ejemplo de clave `evolve-egg:{carogotchiId}` |
| AD-20 | Quien descansa no se avanza al retirar y su `rested_at` se desplaza al reactivar; filtro de descanso en las consultas públicas de `care` |
| AD-8 | `egg.granted` lleva `reason` como lista cerrada (gana `streak` y `evolve`) y admite `carogotchi_id` vacío |
| Contract index | Fila «Colección y Carodex» con este `contract.yaml` y `packages/contracts/src/collection.ts`; `granted` compartido con E04 |
| Modelo de datos | `CARODEX_ENTRY` es una relación derivada de `CAROGOTCHIS`, no una tabla |
| Explicitly deferred decisions y Open questions | Cerrar máximo, rachas y rareza (AD-70, AD-72, AD-78); OQ-7 |
| EXPERIENCE (UXQ-7) | La tira admite 3; el resto está en «Todos» |
| D-E02-08 | El primer Huevo se sortea entre las tres comunes (D-E05-08) |

**Aplazado**

| Qué | Épica |
|---|---|
| Huevos de amistad (`friendship:…`, Trenzo y Farolete, `reason` nuevo en `pendingEggs` y `egg.granted`) | E07 |
| Ayudas y visitas respetan `readCarogotchi` (nulo si descansa) | E06 |
| Entradas del Muro de Huevos y Especies | E08 |
| Arte de las 8 Especies | Hecho en E03; los signos de rareza, en 5.3 (D-E05-42) |

## Open questions

Ninguna abierta. Las decisiones D-E05-12 a D-E05-72, tomadas el 2026-12-29 y el 2026-12-30, están en la [épica](../epic-coleccion-y-carodex.md); D-E05-47, D-E05-48 y D-E05-64 son del responsable de producto.

Decisiones tomadas por el orquestador y pendientes de revisión del responsable de producto, con sus alternativas en la [épica](../epic-coleccion-y-carodex.md): D-E05-01 (tres en casa), D-E05-02 (origen de los Huevos), D-E05-03 (racha sin castigo), D-E05-04 (sorteo), D-E05-05 (rareza), D-E05-06 (espera), D-E05-07 (Huevos que esperan), D-E05-08 (primer Huevo), D-E05-09 (Carodex), D-E05-10 (racha visible), D-E05-11 (quién puede descansar) y la de riesgo R-E05-01 (carga para niños).

## Assumptions

- **A-E05-0 – Creación del Huevo:** la historia 2.2 de E02 añade a `packages/rules` la regla pura `newEgg(now, species)`, que construye el estado inicial de un Huevo. La adopción entre las comunes y `egg.claim` crean el Huevo con esa regla (con la Especie sorteada por `pick`), no montando el estado en la API.
- **A-E05-1 – Listas:** sin tope total, `listMine` y `memberCarogotchis.list` suben a `LIMIT 200` (E02 fijó 50) y `pendingEggs` a 50. Más de 200 Carogotchis propios es un límite conocido, lejos del ritmo previsto: se cortan los más nuevos que descansan y no hay cursor por ahora.
- **A-E05-2 – Racha vigente:** la lectura da 0 si `last_day` es anterior a ayer.
- **A-E05-3 – Relojes cruzados:** `today <= last_day` no cambia la racha; en orden inverso puede quedar en 1.
- **A-E05-4 – `Δ` al volver:** `max(0, now − rested_at)`.
- **A-E05-5 – Teclas de quien descansa:** `actions` vale `resting` en las siete.
- **A-E05-6 – Respuestas:** `rest` y `come-home` 200 y `claim` 201, con `CarogotchiResponse`.
- **A-E05-7 – `versionIs` de `streaks`:** se identifica por `member_id`.
- **A-E05-8 – `egg.granted` pendiente:** sin `carogotchi_id`.
- **A-E05-9 – Sin efecto retroactivo:** los adultos y los días de cuidado anteriores a 5.2 no conceden Huevos ni racha.
- **A-E05-10 – Carodex:** `owned` cuenta solo los nacidos; `total` cuenta las Especies no retiradas; una concesión de una Especie retirada después se puede traer.
- **A-E05-11 – Numeración:** cerrada con D-E05-12: `0010_carogotchi_rest.sql` y `0011_streaks.sql`.
- **A-E05-12 – Visibilidad:** la ruta deja al dueño renombrar a quien descansa, pero ninguna pantalla de E05 lo ofrece; el dueño ve todos en su propia ficha.
- **A-E05-13 – Métricas:** un tramo enfermo abierto de quien descansa acaba en `rested_at`; los descansos ya terminados no se descuentan, porque no se guarda historial (imprecisión aceptada). Quien descansa la semana entera (sigue descansando con `rested_at` no posterior al inicio de la semana) sale del denominador de la contramétrica de enfermedad. Por eso las cifras de una semana cerrada pueden cambiar cuando uno vuelve a casa (D-E05-63). Retirar y reactivar a su dueño no las cambia: la reactivación mueve el `rested_at` guardado y no los hechos, así que `restedSince` (`features/metrics/figures.ts`) deshace antes ese desplazamiento con todas las retiradas del Miembro.
- **A-E05-14 – `okr4`:** cuenta toda eclosión de amistad hasta el menor entre el último día de la semana pedida y el de la semana 8, sin límite inferior.
- **A-E05-15 – Semilla:** entero sin signo de 32 bits, uno por petición, por el puerto `Seed` de `apps/api/src/http/platform-ports.ts`.
- **A-E05-16 – Coste:** filas, comandos y CPU son estimaciones sin medir.
