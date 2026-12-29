---
title: "Objetos y mochila – Diseño técnico"
template: arch-epic
label: "Epic Technical Design"
version: 1.0.0
category: delivery
status: final
created: "2026-12-27"
updated: "2026-12-29"
sources:
  - ../epic-objetos-y-mochila.md
  - ../tickets/story-cada-miembro-gana-objetos-al-cuidar-y-los-guarda-en-su-mochila.md
  - ../tickets/story-cada-miembro-usa-sus-objetos-con-sus-carogotchis.md
  - ../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md
  - ../../../prd-caromagotchi/prd-caromagotchi.md
  - ../../../ux-system-caromagotchi/EXPERIENCE.md
companions:
  - contract.yaml
---

# Objetos y mochila – Diseño técnico

## Table of Contents

- [Context and inherited spine](#context-and-inherited-spine) – qué se hereda y qué decide este documento
- [Codebase grounding](#codebase-grounding) – las costuras que se amplían
- [Story seam contracts](#story-seam-contracts) – rutas, reglas, permisos, reparto por historia y pruebas
- [Data schema and migrations](#data-schema-and-migrations) – pilas, concesiones y migración
- [Reglas de los Objetos](#reglas-de-los-objetos) – contenido, sorteo, efectos y ejemplos
- [Component and state flows](#component-and-state-flows) – orden de una petición, lotes, carreras y pantallas
- [Invariants and decisions](#invariants-and-decisions) – AD-60 a AD-65
- [Security and privacy](#security-and-privacy) – amenazas, registros y datos de menores
- [Test strategy](#test-strategy) – qué prueba cada capa
- [Portability](#portability) – qué cambia en la reserva de AWS
- [Spine impact and deferred](#spine-impact-and-deferred) – enmiendas a la columna y lo aplazado
- [Open questions](#open-questions) – decisiones pendientes de revisión
- [Assumptions](#assumptions) – lo que nadie había fijado

## Context and inherited spine

Este documento fija lo que comparten las historias 4.1 y 4.2 de [E04](../epic-objetos-y-mochila.md). La forma exacta de cada petición y respuesta está en [contract.yaml](./contract.yaml); aquí van las reglas que un esquema no expresa. E04 se construye sobre el [diseño de E02](../../epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md), y solo sobre él: lo que no cambia aquí vale como allí.

| Historia | Qué entrega | Tras |
|---|---|---|
| 4.1 – Cada Miembro gana Objetos al cuidar y los guarda en su Mochila | Contenido, sorteo, pilas, las cuatro concesiones, `granted`, `GET /api/items`, barra de pestañas y Mochila | 2.4 |
| 4.2 – Cada Miembro usa sus Objetos con sus Carogotchis | `itemId` en el cuidado, guarda de unidades, gasto, hojas de Casa y «Usar» desde la Mochila | 4.1 |

- **Capacidad:** Objetos y economía (CAP-7).
- **OKR:** constancia de cuidado (OKR-2), por el Objeto del primer cuidado del día, e interacciones entre familias (OKR-3), porque E06 regala lo que aquí se gana y gasta.
- **Invariantes:** acceso solo del clan (INV-1), sin dinero real (INV-3), cada uno cuida lo suyo (INV-7) y estado compartido único (INV-10).

| Decisión heredada de la [columna](../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md) o de E02 | Qué obliga aquí |
|---|---|
| Reglas puras y deterministas (AD-2) | El sorteo y el efecto de un Objeto viven en `packages/rules`; la semilla llega como dato |
| Un solo camino (AD-4) | El cliente envía `itemId`, nunca cantidades ni efectos |
| Lote con guardas (AD-5) | Guarda nueva sobre la pila que el mismo lote escribe |
| Comandos idempotentes (AD-6, AD-41) | Los de E02: la respuesta guardada incluye `granted` |
| Concesiones con clave única (AD-7) | Cuatro claves deterministas en `grants` |
| Actividad que solo crece (AD-8, AD-40) | Hechos `item.granted` e `item.used` |
| Contenido como datos (AD-10) | Objetos y sorteos en JSON; el código no compara ids de Objeto |
| Autorización única (AD-11) | Una acción nueva en `policy.ts`: `items.listMine` |
| Retirada reversible (AD-20) | Las pilas no cambian; no se amplía ningún lote de `clan` |
| Portabilidad (AD-22) | La guarda lee la fila que el lote escribe |
| Respuestas tolerantes (AD-44) | `granted` es un campo nuevo y opcional en tres respuestas de E02, que admite cualquier número de entradas y `kind` desconocidos |
| Motivo en `state_changed` (AD-43) | Motivo nuevo `no_item` |

## Codebase grounding

Comprobado contra el código el 2026-12-28, con E02 y E03 construidas.

| Costura | Qué hace o fija | Qué amplía esta épica |
|---|---|---|
| `apps/api/src/store/store.ts` | `query`, `commitBatch({ guards, statements })` y la unión `Guard` de guardas con nombre, con `facts`, `versionIs` de `carogotchis` y `usageBelow` | Guarda `itemQuantityAtLeast` (AD-61) |
| `apps/api/src/platform/cloudflare/d1-store.ts` | Traduce cada guarda con `holds(…)` a una inserción en `batch_guard`; reintenta ante `CHECK` de guarda y clave única | Un `case` nuevo en `guardStatement` |
| `apps/api/src/http/pipeline.ts` | Lee el reloj y la semilla una vez, después del cuerpo; `Call` lleva `now` y `seed` | Nada: `care`, `hatch` y `evolve` pasan a usar `Call.seed` (AD-63) |
| `apps/api/src/http/platform-ports.ts` | `Clock`, `Seed { next(): number }`, `RateLimiter`, `AppConfig` | Nada (AD-63) |
| `apps/api/src/http/app.ts` y `routes.ts` | `builtInRoutes`; no arranca con una ruta sin `action` | Una ruta: `GET /api/items` |
| `apps/api/src/http/policy.ts` | `rules` (acción → regla) con `withSession` | `'items.listMine': withSession` |
| `apps/api/src/features/{care,grants,activity}` | El manejador de cuidado, las sentencias de `grants` y `newFact(…)` | `care` llama a `items`; `grants` expone la sentencia de un Objeto y la consulta de claves |
| `packages/rules/src/care.ts` | `applyCare(state, action, ctx, species, care)` con `ctx: { by, now }` | `ctx.item` y `drops.ts` |
| `apps/api/vitest.config.ts` | Lista cerrada de carpetas en el proyecto `platform` | Carpeta `items` |
| `apps/api/test/support/database.ts` | Vacía las tablas con `DELETE`, hijas primero | `item_stacks` antes de `members` |
| `e2e/support/database.ts` | Siembra y limpia la D1 local; `forgetGame` ya borra las concesiones antes que los Miembros | `item_stacks` en `forgetGame` |
| Pruebas de navegador de E02 | `e2e/specs/adoption.spec.ts` dice que Casa no tiene barra porque no hay `tablist`; otras pulsan Jugar, Comer y Curar | La 4.1 reescribe la primera, porque la barra es un `<nav>` y pasaría sin comprobar nada; la 4.2, las segundas cuando ya hay Objetos |
| `apps/api/test/entry/all-routes.test.ts` | Falla si una ruta registrada no está en `CALLS` | Fila de `items.listMine` |
| `apps/api/test/node/sql-and-migrations.test.ts` | Numeración sin huecos, tablas `STRICT`, solo estructura o solo datos, SQL portable | La migración de E04 lo cumple |
| `apps/web/src/features/home/` y `apps/web/src/app/shell.tsx` | Casa, sus teclas y el armazón, que solo pinta la barra con dos pestañas o más | Segunda pestaña, cola de avisos y hojas de Comer, Jugar y Curar |
| `apps/web/src/features/entry/entry.tsx` | Los pasos de la web y lo que se sabe en memoria de cada Miembro | Paso «Mochila», lista de pilas y punto de regalo |
| `apps/web/src/features/home/rename-sheet.tsx` | El único `sheet` | Se saca de él un `Sheet` común en `app/` |
| `apps/web/src/app/tab-icon-maps.ts` y `apps/web/scripts/art/contact-sheet.ts` | Iconos de pestaña y hoja de contacto de E03 | `item-icon-maps.ts` y una línea más en la hoja (D-E04-19) |

## Story seam contracts

### Rutas

| Ruta | Acción | Quién | `commandId` | Historia |
|---|---|---|---|---|
| `GET /api/items` | `items.listMine` | Sesión | – | 4.1 |
| `POST /api/carogotchis/{id}/care` (ampliada) | `carogotchi.care` | Dueño | Sí | 4.1 añade `granted`; 4.2 añade `itemId` |
| `POST /api/carogotchis/{id}/hatch` (ampliada) | `carogotchi.hatch` | Dueño | Sí | 4.1 añade `granted` |
| `POST /api/carogotchis/{id}/evolve` (ampliada) | `carogotchi.evolve` | Dueño | Sí | 4.1 añade `granted` |

No existe ninguna ruta para ver la Mochila de otro ni para crear, borrar o cambiar cantidades (INV-3, R-E04-01).

Esquemas: `packages/contracts/src/items.ts` (`itemIdSchema`, `itemStackSchema`, `itemsResponseSchema`, `grantedSchema` y los `payload` de `item.granted` e `item.used`, que `activity.ts` registra en su catálogo) y `carogotchi.ts` ampliado (`itemId`, `granted` y el motivo `no_item`).

### Reglas que el esquema no expresa

- **Lista:** `{ serverNow, memberId, items: [{ itemId, quantity }] }`, con el Miembro de la sesión para que la web descarte la lista de otro perfil (D-E04-26), solo pilas con `quantity > 0` de Objetos que existen en el contenido y no están retirados, en el orden de `items.json`. La consulta lleva `LIMIT 50` y la ordena el código. No lleva `version`: la web descarta una respuesta con `serverNow` menor que la mostrada.
- **`granted`:** el servidor lo envía siempre en `care`, `hatch` y `evolve`, lista vacía si no concede nada, en el orden Objeto de `careDay`, Objeto de `playDay`, Objeto de hito (`hatch` o `evolve`) y, después, huevos (E05 y E07). Desde el primer día el esquema de la web es tolerante: `granted` es opcional (un recibo anterior a E04 no lo lleva), admite cualquier número de entradas e ignora las de un `kind` que no conoce.
- **`adopt` y `rename`** no conceden nada y sus respuestas no cambian.
- **`itemId`:** opcional; `^[a-z][a-z0-9-]{0,31}$`. Un valor `null`, un id que no existe, uno retirado, un Objeto del tipo equivocado o un `itemId` con `warm`, `clean`, `sleep` o `wake` responden `validation_failed` con `details.fields: ["itemId"]`.
- **Orden de las negativas de un cuidado con Objeto**, tras autorizar y leer el recibo: (1) Objeto no válido para la acción, `validation_failed`; (2) sin unidades, `state_changed` `no_item`; (3) motivo de juego (`egg`, `asleep`, `sick`, `not_sick`, `not_needed`, `too_tired` y `resting` cuando exista E05); (4) tope del día, `daily_limit_reached`.
- **Rechazo:** un cuidado rechazado no gasta el Objeto, no concede nada, no deja recibo y no cuenta para el tope.
- **Recibo:** `itemId` forma parte del cuerpo y del `request_hash`. El mismo `commandId` con otro `itemId` es `validation_failed` con `details.fields: ["commandId"]`.
- **Campos de más:** la petición es estricta; `quantity`, `effect` o cualquier otra clave es `validation_failed`.
- **Tope del día:** E04 no añade comandos. Usar un Objeto es un `care` y cuenta una vez en `dailyCommandMax`.

### Matriz de permisos

Todo lo que no aparece se deniega.

| Acción | Sin sesión | PIN temporal | Miembro | Administrador de Familia | Administrador del Clan | PIN reciente |
|---|---|---|---|---|---|---|
| `items.listMine` | `unauthenticated` | `forbidden` | Sí, solo la propia | Igual | Igual | No |
| `carogotchi.care` con o sin `itemId` | `unauthenticated` | `forbidden` | Solo los propios; ajeno, `forbidden` | Igual | Igual | No |
| `carogotchi.hatch`, `carogotchi.evolve` | `unauthenticated` | `forbidden` | Solo los propios; ajeno, `forbidden` | Igual | Igual | No |

El Objeto que se gasta es siempre del actor, que sale de la sesión. Pedir un Objeto que solo tiene otro Miembro es «sin unidades»: `state_changed` `no_item`. Un Carogotchi de un dueño retirado o inexistente es `not_found` (AD-46).

### Reparto por historia

El paso 0 se confirma antes de abrir las pistas de pruebas y de implementación. La migración es la `0009` (D-E04-11): una prueba del repositorio exige numeración sin huecos, así que, si otra épica fusiona antes una `0009`, quien fusiona segundo renumera (AD-19).

| Historia | Migración | Esquemas | Paso 0 |
|---|---|---|---|
| 4.1 | `0009_item_stacks` | `items.ts`; `carogotchi.ts` (`granted`); `packages/content`: `items.json`, `drops.json`, `items-schema.ts` | Migración; los dos JSON; firmas de `pick` (`packages/rules/src/pick.ts`, si E05 no la ha creado) y `nextSeed`; módulo `items` con `grantStatements`, `dueItemGrants` sin lógica; `listStacks` y la ruta `GET /api/items` completas, porque una prueba existente no admite una ruta sin lógica; `item_stacks` en `apps/api/test/support/database.ts`; `item_stacks` en `forgetGame` de `e2e/support/database.ts`; carpeta `items` en `apps/api/vitest.config.ts` |
| 4.2 | Ninguna | `carogotchi.ts` (`itemId`, `no_item`); `payload` de `item.used` y de `care.performed` | Tipo `ItemUse` en `ctx`, motivo `wrong_item` en `rules`, guarda `itemQuantityAtLeast` en `store.ts` y el adaptador, firma de `spend` y etiquetas en `e2e/support/labels.ts`. La carpeta `items` ya existe |

### Costuras de prueba

| Necesidad | Cómo |
|---|---|
| Fijar el Objeto que toca | `createApp({ …, seed })` con `TestSeed`, el doble de valor fijo de `apps/api/test/support/clock.ts` |
| Cambiar de Día del Clan | `TestClock` |
| Probar `pick` y los efectos sin plataforma | Llamadas directas a `packages/rules` |
| Intercalar otro comando entre la lectura y el lote | El `Store` de prueba de E01 (`support/store-hooks.ts`) |
| Sembrar pilas y concesiones | SQL directo sobre `item_stacks` y `grants` |
| Recorrido en navegador | Sin control de reloj ni de semilla: el recorrido se prepara para que valga cualquier sorteo y parte de un Miembro sin fila en `grants` para ese día (ver [Test strategy](#test-strategy)) |
| `granted` tolerante en la web | Playwright intercepta la respuesta de un cuidado y devuelve tres entradas, una de `kind` desconocido |

## Data schema and migrations

```mermaid
erDiagram
    MEMBERS ||--o{ ITEM_STACKS : guarda
    MEMBERS ||--o{ GRANTS : recibe
    CAROGOTCHIS |o--o{ GRANTS : provoca
    MEMBERS |o--o{ ACTIVITY : genera
```

**`0009_item_stacks.sql`** (D-E04-11)

```sql
CREATE TABLE item_stacks (
  member_id TEXT NOT NULL REFERENCES members (id),
  item_id TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity >= 0),
  version INTEGER NOT NULL,
  PRIMARY KEY (member_id, item_id)
) STRICT;
```

Sentencias del módulo `items`:

```sql
-- grantStatements(memberId, itemId)
INSERT INTO item_stacks (member_id, item_id, quantity, version) VALUES (?, ?, 1, 1)
ON CONFLICT (member_id, item_id) DO UPDATE SET quantity = item_stacks.quantity + 1, version = item_stacks.version + 1;

-- spend(memberId, itemId), bajo itemQuantityAtLeast
UPDATE item_stacks SET quantity = quantity - 1, version = version + 1
WHERE member_id = ? AND item_id = ?;

-- listStacks(memberId)
SELECT item_id, quantity FROM item_stacks WHERE member_id = ? AND quantity > 0 LIMIT 50;
```

E04 no crea tablas de concesiones: usa la de E02 con `kind = 'item'`.

| Columna | Valor en una concesión de Objeto |
|---|---|
| `item_stacks.item_id` | Id estable de `items.json` (AD-10); D1 no copia nombre ni efecto |
| `item_stacks.quantity` | Sin tope (D-E04-05). Una pila gastada se queda en 0 y no se borra |
| `item_stacks.version` | Empieza en 1; todo cambio suma 1 |
| `grants.id` | UUID v4 |
| `grants.grant_key` | `care-day:{memberId}:{clanDay}`, `play-day:{memberId}:{clanDay}`, `hatch-item:{carogotchiId}` o `evolve-item:{carogotchiId}` |
| `grants.content_id` | El `itemId` que ha salido |
| `grants.reason` | `care_day`, `play_day`, `hatch` o `evolve` |
| `grants.status`, `delivered_at` | `delivered` y `now`, en el mismo lote |
| `grants.carogotchi_id` | El Carogotchi cuidado, nacido o evolucionado |
| `grants.clan_day`, `created_at` | `clanDay(now)` y `now`; `version = 1` |

**Índices.** La clave primaria `(member_id, item_id)` sirve la lista, la lectura de una pila, la guarda y el `ON CONFLICT`; no hace falta otro. La existencia de una concesión usa la clave única `grants.grant_key`.

**Limpieza.** Ninguna: `item_stacks` tiene como mucho una fila por Miembro y Objeto, y `grants` no se borra, porque su clave es lo que impide conceder dos veces.

## Reglas de los Objetos

### Contenido

`packages/content/src/items.json`, validado con `items-schema.ts` en CI. Los ids son estables y se retiran con `retired: true`. El código nunca compara con un id de Objeto: decide por `kind` y `effect` (AD-10).

```json
[
  { "id": "baya", "name": "Baya", "nameWithArticle": "una baya", "kind": "food", "effect": { "food": 4320 }, "retired": false },
  { "id": "galleta", "name": "Galleta", "nameWithArticle": "una galleta", "kind": "food", "effect": { "food": 2880, "happiness": 1440 }, "retired": false },
  { "id": "sopa", "name": "Sopa", "nameWithArticle": "una sopa", "kind": "food", "effect": { "food": 7200 }, "retired": false },
  { "id": "pelota", "name": "Pelota", "nameWithArticle": "una pelota", "kind": "toy", "effect": { "happiness": 4320, "energyCost": 720 }, "retired": false },
  { "id": "peonza", "name": "Peonza", "nameWithArticle": "una peonza", "kind": "toy", "effect": { "happiness": 2880, "energyCost": 0 }, "retired": false },
  { "id": "cometa", "name": "Cometa", "nameWithArticle": "una cometa", "kind": "toy", "effect": { "happiness": 7200, "energyCost": 720 }, "retired": false },
  { "id": "tirita", "name": "Tirita", "nameWithArticle": "una tirita", "kind": "medicine", "effect": { "healFloor": 4320 }, "retired": false },
  { "id": "jarabe", "name": "Jarabe", "nameWithArticle": "un jarabe", "kind": "medicine", "effect": { "healFloor": 5760 }, "retired": false },
  { "id": "infusion", "name": "Infusión", "nameWithArticle": "una infusión", "kind": "medicine", "effect": { "healFloor": 7200 }, "retired": false }
]
```

El efecto básico de E02, para comparar: Comer +2880; Jugar +2880 con coste 720; Curar con suelo 2880.

`packages/content/src/drops.json`, con pesos enteros:

```json
{ "careDay": [ { "itemId": "baya", "weight": 40 }, { "itemId": "galleta", "weight": 25 }, { "itemId": "tirita", "weight": 20 }, { "itemId": "peonza", "weight": 15 } ],
  "playDay": [ { "itemId": "pelota", "weight": 50 }, { "itemId": "peonza", "weight": 30 }, { "itemId": "cometa", "weight": 20 } ],
  "hatch":   [ { "itemId": "tirita", "weight": 1 } ],
  "evolve":  [ { "itemId": "sopa", "weight": 60 }, { "itemId": "jarabe", "weight": 25 }, { "itemId": "infusion", "weight": 15 } ] }
```

La validación exige: ids únicos; `effect` estricto según `kind`; todos los valores enteros y acotados: `food` de una comida y `happiness` de un juguete de 2880 (el efecto básico) a 7200, `happiness` de una comida de 1 a 7200, `energyCost` de un juguete de 0 a 720 (el coste básico) y `healFloor` de una medicina de 2880 (el suelo básico) a 7200; toda tabla no vacía; todo `itemId` de `drops.json` existente y no retirado; pesos enteros positivos. Con un coste mayor que el básico, la Energía podría quedar negativa o baja; con un suelo menor que 1441, el curado seguiría enfermo.

### Sorteo

```ts
// packages/rules/src/pick.ts – una sola, genérica; la comparte E05 y la crea quien se construya antes
pick<T>(entries: readonly { value: T; weight: number }[], seed: number): T
nextSeed(seed: number): number                                             // entero de 32 bits sin signo

// packages/rules/src/drops.ts – sin E/S, reloj, azar ni Intl
type DropEntry = { itemId: string; weight: number };
dropEntries(table: readonly DropEntry[]): { value: string; weight: number }[]  // tabla de drops.json a entradas
```

- `pick`: `r = seed mod (suma de pesos)`; devuelve el `value` de la primera entrada cuyo peso acumulado supera `r`.
- `nextSeed`: `(seed × 1664525 + 1013904223) mod 2^32`, escrito `(Math.imul(seed, 1664525) + 1013904223) >>> 0`.
- Cada sorteo de una petición consume la semilla actual y la avanza con `nextSeed`, en este orden fijo: Objeto de `careDay`, Objeto de `playDay`, Objeto de hito (`hatch` o `evolve`) y Huevo (E05, E07). Un sorteo que no ocurre no la avanza: si el primer juego del día es la única concesión, usa `seed`. Así el Objeto y el Huevo de un mismo comando no salen del mismo número.

Intervalos de `r`:

| Tabla (suma) | Intervalos |
|---|---|
| `careDay` (100) | `baya` 0–39, `galleta` 40–64, `tirita` 65–84, `peonza` 85–99 |
| `playDay` (100) | `pelota` 0–49, `peonza` 50–79, `cometa` 80–99 |
| `hatch` (1) | `tirita` 0 |
| `evolve` (100) | `sopa` 0–59, `jarabe` 60–84, `infusion` 85–99 |

Ejemplos de `pick` con `careDay`:

| `seed` | `r` | Resultado |
|---|---|---|
| 0 | 0 | `baya` |
| 39 | 39 | `baya` |
| 40 | 40 | `galleta` |
| 64 | 64 | `galleta` |
| 65 | 65 | `tirita` |
| 84 | 84 | `tirita` |
| 85 | 85 | `peonza` |
| 199 | 199 mod 100 = 99 | `peonza` |

Ejemplos de dos concesiones en una petición (primer cuidado y primer juego del día):

| `seed` | De `careDay` | `nextSeed(seed)` | `r` | De `playDay` |
|---|---|---|---|---|
| 0 | `baya` | 1013904223 | 23 | `pelota` |
| 39 | `baya` | 1078820698 | 98 | `cometa` |
| 40 | `galleta` | 1080485223 | 23 | `pelota` |
| 65 | `tirita` | 1122098348 | 48 | `pelota` |
| 85 | `peonza` | 1155388848 | 48 | `pelota` |
| 4294967295 | `peonza` (`r` = 95) | 1012239698 | 98 | `cometa` |

### Efecto de un Objeto

`ctx` de `applyCare` gana `item`, opcional:

```ts
type ItemUse =
  | { kind: 'food'; effect: { food: number; happiness?: number } }
  | { kind: 'toy'; effect: { happiness: number; energyCost: number } }
  | { kind: 'medicine'; effect: { healFloor: number } };

applyCare(state, action, ctx: { by: 'owner'; now: number; item?: ItemUse }, species, care):
  { ok: true; state: CareState; transitions: Transition[] } | { ok: false; reason: CareRefusal | 'wrong_item' }
```

- El tipo debe casar con la acción: `food` con `feed`, `toy` con `play`, `medicine` con `heal`. Si no, `wrong_item`, antes que cualquier otro motivo. La API lo convierte en `validation_failed`; no entra en la lista de `state_changed`. `takeCare` convierte hoy todo rechazo de la regla en `state_changed` con `refused(result.reason)`, así que la 4.2 tiene que apartar `wrong_item` antes de esa línea (D-E04-30).
- La disponibilidad no depende del Objeto (D-E04-09): es exactamente la del cuidado básico de E02 (etapa, sueño, medidor no lleno, no enfermo para jugar, `energy − 720 > 1440` para jugar y enfermo para curar). El Objeto solo cambia el efecto y el coste que se descuenta. Una galleta se rige por el medidor de Comida: con Comida llena es `not_needed` aunque Alegría no lo esté.
- El efecto del Objeto **sustituye** al básico. `food` y `happiness` suman con tope 7200. `energyCost` sustituye al coste de Jugar que se descuenta, no a la condición: con `energy − 720 ≤ 1440`, ningún juguete vale, tampoco uno de coste 0. `healFloor` sustituye al suelo 2880: cada estadística por debajo sube hasta él.
- El bienestar tras la acción, las transiciones y `carogotchi.recovered` son los de E02.
- `availableActions` no cambia: describe las acciones sin Objeto.

### Ejemplos numéricos

Son pruebas de `rules`. Se aplican sobre una cría de Musguín despierta, después de `advance` hasta `now`. Las estadísticas van en orden `food`/`hygiene`/`happiness`/`energy`; `well` salvo que se diga otra cosa.

| N.º | Entrada | Acción y Objeto | Cálculo | Esperado |
|---|---|---|---|---|
| 1 | 1000/5000/6000/5000, `sad` | `feed`, `galleta` | 1000 + 2880 = 3880; min(6000 + 1440, 7200) = 7200 | 3880/5000/7200/5000, `well`, `sad_since = null` |
| 2 | 0/0/0/0, `sick` | `heal`, `jarabe` | cada 0 sube a 5760 | 5760/5760/5760/5760, `well`, transición `recovered` |
| 3 | 5000/5000/3000/1500 | `play`, `pelota` | 1500 − 720 = 780 ≤ 1440 | `ok: false`, `too_tired`; la pelota no se gasta |
| 4 | 5000/5000/3000/1500 | `play`, `peonza` | 780 ≤ 1440, aunque su coste es 0 | `ok: false`, `too_tired`; la peonza no se gasta |
| 5 | 5000/5000/3000/2161 | `play`, `peonza` | 2161 − 720 = 1441 > 1440; 3000 + 2880 = 5880; coste 0 | 5000/5000/5880/2161; se gasta |
| 6 | 5760/5000/5000/5000 | `feed`, `baya` | min(5760 + 4320, 7200) | `food` 7200 |
| 7 | 5761/5000/1000/5000, `sad` | `feed`, `galleta` | medidor de Comida = 5 | `ok: false`, `not_needed` |
| 8 | 5000/5000/100/7200, `sad` | `play`, `cometa` | min(100 + 7200, 7200); 7200 − 720 | 5000/5000/7200/6480, `well` |
| 9 | 0/5000/0/0, `sick` | `heal`, `tirita` | suelo 4320 | 4320/5000/4320/4320, `well` |
| 10 | Cualquiera | `feed`, `pelota` | tipo equivocado | `ok: false`, `wrong_item` |

### Concesiones

| Disparador, siempre un comando aceptado del dueño | `grant_key` | Tabla | `reason` |
|---|---|---|---|
| Primer cuidado del Día del Clan: `warm`, `feed`, `clean`, `play`, `sleep` o `heal`; `wake` no | `care-day:{memberId}:{clanDay}` | `careDay` | `care_day` |
| Primer `play` del Día del Clan | `play-day:{memberId}:{clanDay}` | `playDay` | `play_day` |
| Eclosión | `hatch-item:{carogotchiId}` | `hatch` | `hatch` |
| Evolución | `evolve-item:{carogotchiId}` | `evolve` | `evolve` |

Como mucho dos al día por Miembro, más los hitos (D-E04-02). `hatch` y `evolve` no cuentan como cuidado del día. Un cuidado con Objeto sí: puede gastar uno y conceder otro en el mismo lote, incluso el mismo. La unidad que se gasta tiene que existir antes del lote.

Sin retroactividad (D-E04-10): los Carogotchis nacidos o crecidos antes de E04 no reciben Objeto de hito y, el día del despliegue, el primer cuidado posterior concede aunque el Miembro ya hubiera cuidado antes ese día, porque la clave aún no existe.

`grants.clan_day` y la clave usan `clanDay(now)` de la petición, igual en los reintentos. El `clan_day` de los hechos sale de `occurred_at = max(now, last_updated_at)` y puede ser el día siguiente si dos peticiones se cruzan a medianoche: ninguna prueba exige que coincidan. Ejemplo de cambio de día con `TestClock`, sin cuidados previos:

| Instante | `clanDay` | Cuidado aceptado | `granted` |
|---|---|---|---|
| `2027-03-27T22:59:59Z` (1806188399000) | `2027-03-27` | `feed` | Uno de `careDay`, clave `care-day:{m}:2027-03-27` |
| El mismo instante | `2027-03-27` | `clean` | Vacío |
| `2027-03-27T23:00:00Z` (1806188400000) | `2027-03-28` | `clean` | Uno de `careDay`, clave `care-day:{m}:2027-03-28` |

## Component and state flows

### Vida de una unidad

```mermaid
stateDiagram-v2
    [*] --> disponible : concesión (grants + pila)
    disponible --> usado : care con itemId
    disponible --> regalado : E06
    usado --> [*]
```

No hay filas por unidad: el estado es la cantidad de la pila.

### Orden de una petición

El de E02, con estos añadidos en el manejador (paso 9):

1. En el paso 5, además del reloj, se lee la semilla (`Seed.next()`) una vez. E02 ya lo hace.
2. Cuidado con `itemId`: `advance`, resolver el Objeto en el contenido (uno que no existe o está retirado, `validation_failed`) y `applyCare` con `ctx.item`.
3. Con `wrong_item`, `validation_failed`. Si no, leer la pila, antes de decir el motivo de la regla: sin unidades, `no_item`.
4. Si la regla acepta, `dueItemGrants`: leer qué claves de las que tocan ya existen y sortear las que faltan, en el orden de [Sorteo](#sorteo), avanzando la semilla solo en cada sorteo hecho.
5. Comprobar el tope del día, que en el código es lo último antes del lote (`useCommand`, dentro de `commit`). Con el tope alcanzado no hay lote, así que tampoco concesión.
6. Confirmar un lote con las guardas, sentencias, hechos y recibo de E02 más los de los Objetos. La respuesta y el recibo llevan `granted`.

```mermaid
sequenceDiagram
    participant W as Web
    participant C as care
    participant I as items
    participant D as D1
    W->>C: POST care {commandId, action, itemId?}
    C->>D: recibo, Carogotchi y pila
    C->>I: dueItemGrants(seed, now) y spend
    I->>D: claves de grants
    C->>D: commitBatch: guardas, estado, gasto, concesiones, hechos y recibo
    C-->>W: carogotchi, transitions, granted
```

### Interfaz del módulo `items`

`apps/api/src/features/items/`, único que escribe `item_stacks` (AD-62):

```ts
grantStatements(memberId: string, itemId: string): Statement[]
spend(memberId: string, itemId: string): { guard: Guard; statement: Statement }
quantityOf(store: Store, memberId: string, itemId: string): Promise<number>
listStacks(store: Store, memberId: string): Promise<{ itemId: string; quantity: number }[]>
dueItemGrants(store: Store, input: {
  memberId: string; familyId: string; carogotchiId: string;
  reasons: ('care_day' | 'play_day' | 'hatch' | 'evolve')[];  // en este orden
  seed: number; now: number; occurredAt: number;
}): Promise<{ statements: Statement[]; facts: NewFact[]; granted: Granted[]; seed: number }>  // seed: la que queda para el Huevo
```

`dueItemGrants` pide la sentencia de `grants` al módulo `grants`, la de la pila a `grantStatements` y el hecho a `newFact`. Las dependencias van en un solo sentido: `care` → `items` → `grants` y `activity`.

### Lotes de cada comando

Las guardas, sentencias y hechos de E02 no cambian; aquí va lo que se añade, en orden. Las sentencias van detrás de la que cambia el Carogotchi y delante del uso del día y del recibo, que `commit` pone siempre al final; los hechos, detrás de todos los de E02: en un uso, transiciones pendientes, `care.performed`, transiciones de la acción, `item.used` e `item.granted` (D-E04-38). Todo comando de juego lleva la guarda `memberActive` del dueño (AD-47 de E02): en estos tres el dueño es el actor.

| Comando | Guardas | Sentencias añadidas | Hechos añadidos |
|---|---|---|---|
| `carogotchi.care` sin `itemId` | Las de E02 | Por cada concesión: `grants` y aumento de pila | `item.granted` por concesión |
| `carogotchi.care` con `itemId` | Las de E02 más `itemQuantityAtLeast { min: 1 }` | Gasto de la pila; después las concesiones | `care.performed` lleva `itemId`; detrás de los de E02, `item.used` e `item.granted` si toca |
| `carogotchi.hatch`, `carogotchi.evolve` | Las de E02 | `grants` y aumento de pila del hito, si la clave no existe | `item.granted` |
| `items.listMine` | – (no escribe) | – | – |

Qué lee cada guarda y si el lote escribe esa fila:

| Guarda o garantía | Fila que lee | ¿La escribe el lote? |
|---|---|---|
| `memberActive` (actor) | `members` del actor | No. En la reserva, `SELECT ... FOR UPDATE`; además, una retirada reescribe los Carogotchis que el comando escribe |
| `versionIs` | `carogotchis` | Sí |
| `usageBelow` | `daily_usage` del día | Sí |
| `itemQuantityAtLeast` | `item_stacks (member_id, item_id)` | Sí, la sentencia de gasto |
| Ausencia de concesión | Ninguna guarda: clave única `grants.grant_key` | El lote inserta esa clave |

Columnas de los hechos: los tres llevan autor, dueño (el mismo Miembro y su Familia), `carogotchi_id`, `clan_day`, `recorded_at = now` y `occurred_at = max(now, last_updated_at)`.

| Tipo | `payload` | Id |
|---|---|---|
| `item.granted` | `{ itemId, reason }` | UUID v4 |
| `item.used` | `{ itemId, action }`, con `action` `feed`, `play` o `heal` | UUID v4 |
| `care.performed` (ampliado) | `{ action, itemId? }` | UUID v4 |

### Carreras

| N.º | Carrera | Qué la resuelve | Qué recibe quien pierde |
|---|---|---|---|
| 1 | Gastar la última unidad desde dos dispositivos | `itemQuantityAtLeast` (y `versionIs` si es el mismo Carogotchi); al repetir, la pila está en 0 | `state_changed` `no_item`; la web vuelve a leer la Mochila |
| 2 | Dos primeros cuidados del día a la vez (dos Carogotchis o dos dispositivos) | Clave única de `grants`; el segundo se repite y ya no concede | Éxito con `granted` vacío |
| 3 | Usar un Objeto a la vez que llega una concesión del mismo | Las dos sentencias son incrementos relativos de la misma fila | Nada: se aplican las dos |
| 4 | El mismo `commandId` dos veces | Recibo de E02 | La respuesta guardada: una sola unidad gastada y una sola concesión |
| 5 | Usar un Objeto a la vez que otro cuidado llena el medidor | `versionIs` del Carogotchi; al repetir, la regla rechaza | `state_changed` `not_needed`; el Objeto no se gasta |
| 6 | Cambia el Día del Clan entre la lectura y el lote | La concesión usa `clanDay(now)` de la petición | Nada; el `clan_day` del hecho puede ser el siguiente |
| 7 | Retirar al dueño a la vez | `memberActive` | `unauthenticated`: su sesión ya no existe |
| 8 | Primer `play` concedido por otra petición mientras esta iba a conceder dos | Clave única; al repetir concede solo la que falte, con `seed` | Éxito con una concesión menos |
| 9 | Dos eclosiones o dos evoluciones | `versionIs` y, como red, la clave del hito | `state_changed` `not_egg` o `not_baby`; un solo Objeto |
| 10 | Primer Objeto de un tipo concedido por dos peticiones a la vez | `ON CONFLICT` en D1; en la reserva, el conflicto de la clave primaria se reintenta | Nada: cantidad 2 |
| 11 | Leer la Mochila durante un comando | La lectura no escribe y el lote es atómico | El estado anterior o el nuevo |
| 12 | Ver una opción en la hoja que otra pantalla acaba de gastar | El servidor decide con la pila actual | `state_changed` `no_item` |

Tras 3 intentos fallidos, `conflict`, como en E02.

### Pantallas

Textos y aspecto son de `EXPERIENCE.md` y `DESIGN.md`. Aquí, lo que condiciona el código.

- **Pestañas:** `apps/web/src/features/backpack/` se registra en `shell.tsx` como la 2.ª pestaña. Con dos pestañas se pinta la `tab-bar`, con los iconos `tab-home` y `tab-backpack` de E03 (`TabIcon`, D-E04-08 y D-E04-25). Se ve en Casa, también con un Huevo o sin Carogotchi, y en la Mochila; no en Yo, la administración, la eclosión ni el crecimiento (D-E04-16). Está fija abajo, salvo en ventanas de menos de 480 px de alto, donde se desplaza con la página (D-E04-17). «Atrás» desde la Mochila vuelve a Casa (D-E04-15).
- **Mochila:** rejilla de iconos 16×16 a ×3 con el nombre y la cantidad en Atkinson Hyperlegible negrita. Cada Objeto es un botón con nombre accesible «Baya, tienes 3». Vacía: «¡Juega y gana cosas!» y «Ir a Casa». Nombre, artículo y efecto salen de `@caromagotchi/content` (D-E04-23).
- **Ficha de un Objeto:** `sheet` con su nombre, «Cerrar», su dibujo, «Tienes 3» y para qué sirve con iconos de medidor, un segmento por cada 1440 (`ceil(valor / 1440)`): baya «Comida +3», galleta «Comida +2» y «Alegría +1», sopa «Comida +5», pelota «Alegría +3», peonza «Alegría +2», cometa «Alegría +5» y tirita, jarabe e infusión «Cura». En la 4.1 no tiene botón «Usar»; lo añade la 4.2.
- **Usar desde la Mochila (4.2):** diálogo «¿Usar la baya con {nombre}?» con «Usar» y «No», «No» enfocado. Solo en este diálogo «Usar» es el botón principal, con una propiedad de `ConfirmDialog` (D-E04-21). El artículo sale de `nameWithArticle` cambiando «una » por «la » y «un » por «el ». Se aplica al Carogotchi mostrado en Casa, que la Mochila lee también (D-E04-35). Hasta la respuesta, «Usar» queda hundido y «No» desactivado (D-E04-29). Sin Carogotchi o con Huevo: «Todavía no puede usarlo». Si la acción básica no está disponible, se dice el motivo de E02 dentro de la ficha (D-E04-36) y no se envía nada, con cualquier Objeto.
- **Casa:** si el Miembro tiene algún Objeto del tipo y la acción básica está disponible (`actions` es `ok`), Comer, Jugar y Curar abren un `sheet`: «¿Qué le das?», «¿Con qué jugáis?» o «¿Con qué lo curas?». La primera opción es siempre la gratis («Comida de casa», «Jugar sin nada», «Cuidados de casa»); debajo, cada Objeto con su cantidad. Tocar una opción actúa y cierra, sin confirmar (D-E04-06). Sin Objetos del tipo, sin disponibilidad o mientras la lista de pilas se está leyendo o ha fallado, la tecla se comporta como en E02, sin hoja.
- **Lectura de pilas:** Casa y Mochila comparten la lista en memoria. Se lee al entrar en Casa o en Mochila, al recuperar el foco (con `X-Refresh: auto`), tras un cuidado con `itemId`, haya salido bien o no, o con `granted` no vacío. La Mochila la relee además tras cualquier negativa de un uso. Casa la lee desde la 4.2 y siempre con `X-Refresh: auto`; si falla, no dice nada (D-E04-32). La respuesta de `care` no lleva la cantidad que queda (D-E04-33).
- **Peticiones que nadie espera:** un cuidado o un crecimiento no se cancela al salir de Casa. Si su respuesta trae un Objeto, una Mochila abierta se vuelve a leer y en otra pantalla se enciende el punto (D-E04-27), también en Casa cuando ya se había dado por vencida a los 10 s (D-E04-42). La de un Miembro que ya no está no cambia el punto (D-E04-43).
- **Contra los toques sin querer (4.2):** las opciones de la hoja de cuidado y el «Usar» del diálogo no admiten toques los primeros 400 ms (D-E04-34). Los motivos de «Usar» se leen dentro de la ficha (D-E04-36) y los demás mensajes esperan a que se cierre lo que esté encima. La barra de pestañas no admite toques 400 ms después de una elección en una hoja, de un diálogo cerrado o de un nombre guardado (D-E04-41).
- **A la vista y foco:** «Reintentar» queda por encima de la barra (D-E04-40). La hoja devuelve el foco a lo que la abrió, también en Safari (D-E04-44), y «Reintentar» de un cuidado lo lleva a su tecla (D-E04-45). «¿Usar …?» se desplaza hasta «No» si hace falta (D-E04-46). `Sheet` ignora el cierre tardío de una hoja que ya se ha ido (D-E04-47).
- **Ganar:** un `toast` «¡Has ganado {Objeto con artículo}!» (el `nameWithArticle`) por cada entrada de `granted` de un `kind` conocido, uno detrás de otro; las de otro `kind` se ignoran. Los mensajes de Casa forman una sola cola: el resultado de la acción y después cada aviso, 3 s cada uno (D-E04-14). La pestaña Mochila muestra un punto con forma de regalo, anunciado «Mochila, hay cosas nuevas», hasta que se abre. El punto vive en memoria (D-E04-07), es de un Miembro y se borra al cambiar de perfil (D-E04-18).
- **`no_item`:** «Ya no te queda» y la lista se vuelve a leer.
- **Iconos:** los 9 Objetos como mapas de píxeles 16×16 en `DESIGN.md`, con contorno `K` y 4 colores como máximo, más el punto de regalo. La leyenda de colores es la única que fija E03, en la que `E` es `sea` (un Objeto sin dibujo se pinta con `UNKNOWN_ITEM`, D-E04-28): `pixel-art.tsx` no conoce esa letra, así que quien pinta la traduce, como ya hace `TabIcon` con otras, y los mapas no cambian. Los dibujos son de esta épica y van a la hoja de contacto (D-E04-19).

## Invariants and decisions

La numeración es la de esta épica: AD-60 a AD-69.

### AD-60 – Los Objetos se conceden con clave única y en el lote del comando

- **Binds:** 4.1, 4.2, E06
- **Prevents:** Objetos dobles por reintentos o por dos dispositivos, o concedidos sin que el cuidado se guarde.
- **Rule:** Toda concesión inserta en `grants` (`kind = 'item'`, `status = 'delivered'`) una de las cuatro claves de [Concesiones](#concesiones), aumenta la pila y registra `item.granted`, en el mismo lote que el cambio que la provoca. El comando lee si la clave existe y solo entonces la incluye. Si la clave colisiona, el comando se repite y ya no concede. La respuesta lleva `granted` y el recibo la guarda.
- **Why:** AD-7 y AD-6. Conceder con el primer cuidado del día premia volver (OKR-2), es predecible y no se fuerza tocando sin parar.

### AD-61 – Guarda `itemQuantityAtLeast`

- **Binds:** 4.2, E06
- **Prevents:** gastar dos veces la misma unidad.
- **Rule:** `itemQuantityAtLeast { memberId, itemId, min }` se cumple si la pila existe con `quantity >= min`. Todo lote que gasta la lleva junto a la sentencia de gasto. Si falla, el comando se repite y, sin unidades, responde `state_changed` `no_item`, motivo nuevo de la lista de AD-43. El `CHECK (quantity >= 0)` es la última defensa.
- **Why:** AD-5 y AD-22: como la sentencia escribe la fila que la guarda lee, un aislamiento por instantánea también detecta el conflicto. Comprobar solo antes del lote no basta.

### AD-62 – Solo `items` escribe `item_stacks`

- **Binds:** 4.1, 4.2, E06
- **Prevents:** sumas y restas de pilas repartidas por los módulos, sin guarda.
- **Rule:** `items` expone `grantStatements(memberId, itemId)` y `spend(memberId, itemId): { guard, statement }`. `care` hoy y `social` en E06 las incluyen en su propio lote.
- **Why:** propiedad de tablas de la columna. E06 regala sin tocar la tabla (OKR-3).

### AD-63 – Sorteo determinista y semilla

- **Binds:** 4.1, E05
- **Prevents:** azar dentro de `rules`, resultados que cambian al reintentar o pruebas que no pueden fijar el Objeto.
- **Rule:** Hay una sola `pick`, genérica, en `packages/rules/src/pick.ts`, que comparte E05 y crea quien se construya antes. `nextSeed` vive junto a `pick` en `pick.ts`, y `drops.ts` guarda solo la conversión de una tabla de `drops.json` a entradas. Cada sorteo de una petición consume la semilla actual y la avanza con `nextSeed`, en el orden fijo `careDay`, `playDay`, hito y Huevo; un sorteo que no ocurre no la avanza. La semilla viene del puerto `Seed { next(): number }` (entero de 32 bits sin signo) de `http/platform-ports.ts`, que la tubería lee junto al reloj una sola vez por petición y entrega en `Call.seed`; los reintentos reutilizan el valor. Es el puerto de semilla de la adopción de E02, que ya existe. En producción usa `crypto.getRandomValues`; en pruebas, `TestSeed`, un doble de valor fijo.
- **Why:** AD-2. Hay sorpresa sin perder la reproducibilidad (D-E04-03).

### AD-64 – Qué se registra

- **Binds:** 4.1, 4.2
- **Prevents:** registros con datos de juego de un menor o hechos que el Muro y las métricas no puedan leer.
- **Rule:** El registro de peticiones es el de E01 y AD-48: ni cuerpos, ni `itemId`, ni respuestas guardadas. `activity` guarda `item.granted`, `item.used` y `care.performed` con `itemId`, siempre ids. No hay suceso de seguridad nuevo. Las medidas de E02 no cambian: un cuidado con Objeto es un `care.performed`.
- **Why:** INV-6, AD-8 y AD-16.

### AD-65 – Presupuesto de CPU y de filas

- **Binds:** 4.1, 4.2
- **Prevents:** que los Objetos saquen el cuidado del plan gratuito.
- **Rule:** Un cuidado hace como mucho dos lecturas más que en E02 (la pila y las claves de concesión); `wake` no lee claves. La lista es una sola consulta por clave primaria. El percentil 95 de CPU de las rutas de cuidado sigue en 5 ms, con el límite duro de 10 ms.
- **Why:** AD-1 y AD-49. En filas de tabla, una concesión añade 3 (concesión, pila y hecho) y un uso, 2 (pila y hecho). D1 cuenta además cada entrada de índice, así que la estimación facturada es mayor:

| Comando | Filas escritas estimadas | Desglose sobre E02 |
|---|---|---|
| Cuidado sin Objeto ni concesión | 20 | Igual que E02 |
| Cada concesión de más | 12 o 13 | `grants` 4, pila 1 (2 si es nueva), hecho 7 |
| Primer cuidado y primer juego del día a la vez | 44 a 46 | Dos concesiones |
| Cuidado con Objeto | 30 | Guarda 2, pila 1, `item.used` 7 |
| Eclosión o evolución con su Objeto | 32 o 33 | Una concesión |
| `GET /api/items` | 0 con `X-Refresh: auto`; 2 si renueva | – |

Con 40 Miembros, 25 comandos al día, dos concesiones y dos usos cada uno salen unas 550 filas por Miembro y unas 22 000 en total, frente a las 20 000 de E02 y un límite de 100 000. Son estimaciones sin medir.

## Security and privacy

### Amenazas

| Amenaza | Defensa | Lo que queda |
|---|---|---|
| Enviar cantidades o efectos inventados | Petición estricta; el efecto sale del contenido (AD-4) | – |
| Usar el Objeto o el Carogotchi de otro | Pila del actor de la sesión; INV-7 en la política | – |
| Gastar dos veces la última unidad | `itemQuantityAtLeast` (AD-61) | – |
| Repetir un uso o una concesión | Recibo y clave única de `grants` | – |
| Forzar el sorteo repitiendo hasta que salga lo deseado | Un rechazo no concede ni enseña nada; la clave queda gastada con la primera concesión; la semilla la pone el servidor | – |
| Acumular tocando sin parar | Dos concesiones diarias y los hitos; tope de comandos de E02 | – |
| Crear perfiles para acumular Objetos | Los Objetos no pasan de un Miembro a otro en E04; el tope de 12 Miembros por Familia | E06 abre los Regalos y debe valorarlo |
| Concederse Objetos como administrador u operador | No existe ruta (R-E04-01) | Quien tiene acceso directo a D1 puede escribir filas, como en cualquier dato del juego |

**Dinero (INV-3, R-E04-01).** Ninguna ruta, pantalla, ruta de operador ni dato concede Objetos por otra vía que un comando de juego y ningún Objeto tiene precio. La petición no admite cantidades. Ni el operador puede concederlos.

### Datos de menores

E04 no pide ni guarda datos personales nuevos. `activity` dice además qué Objeto ganó y usó cada Miembro (solo ids) y esas filas no se pueden borrar (R-E02-02). Los nombres de Objeto son contenido fijo, no texto libre.

## Test strategy

| Capa | Dónde | Qué demuestra |
|---|---|---|
| Reglas | `packages/rules` | `pick` con las semillas de las tablas; `nextSeed`; ejemplos 1 a 10 de efectos; Objeto del tipo equivocado; sin Objeto, los resultados de E02 no cambian |
| Contenido | `packages/content` | `items.json` y `drops.json` validan; fallan un coste o un suelo fuera de sus límites y un efecto menor que el básico; todo `itemId` de `drops.json` existe y no está retirado; pesos enteros positivos |
| API | `apps/api/test/items/` | Política de `items.listMine`; cada disparador concede una vez; el segundo cuidado del día no concede y el del día siguiente sí, con `TestClock` y el ejemplo de cambio de día; `wake` no concede; dos concesiones con la semilla 0 (`baya` y `pelota`); carreras 1, 2, 4 y 5; campo extra como `quantity`, `validation_failed`; `no_item`; recorrido de todas las rutas: ninguna crea Objetos fuera de un cuidado, una eclosión o una evolución; hechos `item.granted` e `item.used` y sus columnas; retirar y reactivar conserva las pilas |
| Navegador | `e2e/specs/backpack.spec.ts`, `use-items.spec.ts` y `use-items-defects.spec.ts` | Ganar el primer Objeto y verlo en la Mochila; su ficha; `granted` con tres entradas, una de `kind` desconocido (4.1); usarlo desde Casa y desde la Mochila; hoja con la opción gratis primero; vacío; los fallos corregidos tras la QA. La 4.1 reescribe la prueba de E02 sin barra de pestañas y la 4.2, las que pulsan Jugar, Comer o Curar |

### Pruebas de navegador con `@ci`

| Prueba | Criterio del README |
|---|---|
| «gana un Objeto, lo usa y ve su efecto» | Camino feliz de un recorrido; es la comprobación del PRD |
| «el cuidado con un Objeto de otro Miembro o sin unidades se rechaza por la API» | Regresión de acceso |

La primera no depende del sorteo: parte de un Miembro sin fila en `grants` para ese día, siembra una cría con Alegría 2000 y Energía 7200, sin pilas; el primer «Jugar» actúa directamente y concede siempre un juguete (toda entrada de `playDay` lo es); el segundo «Jugar» abre la hoja y cualquier juguete deja el medidor de Alegría en 5. La segunda pide con `itemId` sin pila propia (`state_changed` `no_item`, también cuando otro Miembro sí la tiene) y sobre el Carogotchi de otro (`forbidden`).

Sin etiqueta: textos, hoja gratis primero, vacío, punto de novedad, 320 px, texto al 200 % y movimiento reducido.

### Lo que no se puede comprobar en local

| Qué | Quién y dónde |
|---|---|
| Ganar, usar y ver el efecto en un móvil real | Persona en `preview` (4.2) |
| Que el ritmo de dos al día resulte bien | Personas, en las primeras semanas de juego |
| Filas escritas y CPU reales (AD-65) | Panel de Cloudflare en `production` |
| Lotes simultáneos en un D1 desplegado | D1 local es un solo proceso |

## Portability

Qué cambia en la reserva de AWS (AD-21 y AD-22). `packages/*`, `http` y los contratos no cambian.

| Costura nueva | En D1 | En AWS |
|---|---|---|
| `itemQuantityAtLeast` | Inserción en `batch_guard` | La escritura de la pila detecta el conflicto; o `SELECT ... FOR UPDATE` como las demás guardas |
| Aumento de pila | `ON CONFLICT … DO UPDATE` con las columnas calificadas (`item_stacks.quantity + 1`) | La misma sentencia: sin calificar, PostgreSQL la rechaza por ambigua. Dos inserciones simultáneas de la misma pila pueden chocar en DSQL y entran en los reintentos de AD-5. Sin probar en DSQL (A-ARQ-10) |
| Claves de concesión | Clave única de `grants` | Igual |
| Puerto `Seed` | `crypto.getRandomValues` | Igual: API web estándar |
| Migración | SQL portable | Se traduce como las demás (`STRICT` fuera) |

## Spine impact and deferred

**Cambios que necesita la columna.** Este documento no la edita.

| Dónde | Qué |
|---|---|
| AD-2 | `applyCare` recibe el Objeto en `ctx.item`; `rules` exporta `pick` (en `pick.ts`, compartida con E05) y `nextSeed`. La semilla llega por el puerto `Seed` de `apps/api/src/http/platform-ports.ts`, una vez por petición (AD-63) |
| AD-5 | Guarda nueva `itemQuantityAtLeast` (AD-61). Los incrementos con `ON CONFLICT` califican la columna: también el de `daily_usage` de E02 (`count = daily_usage.count + 1`) |
| Consistency conventions | Motivo `no_item` en `details.reason` de `state_changed` |
| AD-8, catálogo de Actividad | `care.performed` admite `itemId`; `item.granted` e `item.used` confirmados |
| Contract index | «Objetos y su efecto» deja de estar pendiente: `packages/content/src/items-schema.ts`, `packages/contracts/src/items.ts` y `_bmad-output/initiative-caromagotchi/tickets/epic-objetos-y-mochila/arch-epic-objetos-y-mochila/contract.yaml` |
| Explicitly deferred decisions | Cerrada «Efecto de los Objetos y frecuencia con que se ganan» (D-E04-02 a D-E04-04), que cierra también A-UX-11 |
| Structural seed | El contenido de Objetos son `items.json` y `drops.json` en `packages/content/src/`, no una carpeta `items/` |

**Aplazado**

| Qué | Épica |
|---|---|
| Regalar: `spend` del que regala y `grantStatements` o efecto en quien recibe | E06 |
| Otras clases de `granted` (huevos): la web de E04 ya ignora un `kind` que no conoce | E05 y E07 |
| Panel lateral de escritorio con la Mochila (`EXPERIENCE.md`, puntos de ruptura) | Sin épica: ningún requisito lo cubre (D-E04-20) |
| Guardar el punto de novedad en el servidor | Ninguna prevista (D-E04-07) |

E04 puede ir a la vez que E03 y E05. Chocan `packages/contracts/src/carogotchi.ts` y el manejador de `carogotchi.care` (también de E05 y E06), `packages/rules/src/care.ts`, `packages/rules/src/pick.ts`, `apps/web/src/features/home/`, `shell.tsx`, `policy.ts`, la tabla de rutas, `e2e/support/labels.ts` y el número de migración.

## Open questions

Ninguna de diseño. Las observaciones para el responsable de producto están en la [épica](../epic-objetos-y-mochila.md), «Observaciones abiertas».

Decidido por el orquestador; pendiente de revisión del responsable de producto, con sus alternativas en la [épica](../epic-objetos-y-mochila.md): D-E04-01 (catálogo), D-E04-02 (cuándo se ganan), D-E04-03 (qué Objeto toca), D-E04-04 (mejoran, no sustituyen), D-E04-05 (sin tope de cantidad), D-E04-06 (elegir en la hoja es confirmar), D-E04-07 (punto de novedad en memoria), D-E04-08 (barra de pestañas), D-E04-09 (la disponibilidad no depende del Objeto), D-E04-10 (sin retroactividad), D-E04-11 a D-E04-47 (lo decidido al construir) y la decisión de riesgo R-E04-01 (dinero).

## Assumptions

- **A-E04-1 – Puerto de semilla:** cerrada: E02 lo construyó como `Seed { next(): number }` y `Call.seed`.
- **A-E04-2 – Orden de las negativas:** la falta de unidades se comprueba antes que la regla, así quien pierde la última unidad recibe `no_item` aunque el medidor ya esté lleno.
- **A-E04-3 – `wrong_item`:** `rules` distingue el tipo equivocado con un motivo propio que no sale de la API.
- **A-E04-4 – Forma de `itemId`:** `^[a-z][a-z0-9-]{0,31}$`.
- **A-E04-5 – Objetos retirados:** su pila se conserva, pero la lista no la muestra y no se puede usar.
- **A-E04-6 – `granted` ausente:** la web lo toma como lista vacía, por los recibos anteriores a E04.
- **A-E04-7 – Sin efecto retroactivo:** es D-E04-10.
- **A-E04-8 – Artículo determinado:** se deriva de `nameWithArticle`; no hay campo nuevo.
- **A-E04-9 – `energyCost` solo se descuenta:** la condición de `too_tired` es la del juego básico con cualquier juguete (D-E04-09); dormido, ninguno vale.
- **A-E04-10 – Cuándo lee la web las pilas:** como en [Pantallas](#pantallas), sin refresco propio cada 60 s.
- **A-E04-11 – `dueItemGrants`:** función de `items` que junta concesión, pila y hecho para los tres comandos.
- **A-E04-12 – Coste:** las filas escritas y la CPU son estimaciones sin medir.
