---
title: "Visitar y ayudar – Diseño técnico"
template: arch-epic
label: "Epic Technical Design"
version: 1.0.0
category: delivery
status: final
created: "2026-12-27"
updated: "2026-12-30"
sources:
  - ../epic-visitar-y-ayudar.md
  - ../tickets/story-cada-miembro-ve-el-clan-y-visita-a-los-carogotchis-de-otros.md
  - ../tickets/story-un-familiar-ayuda-a-un-carogotchi-y-lo-saca-de-la-enfermedad.md
  - ../tickets/story-los-miembros-se-envian-regalos-y-emotes.md
  - ../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md
  - ../../../prd-caromagotchi/prd-caromagotchi.md
  - ../../../ux-system-caromagotchi/EXPERIENCE.md
companions:
  - contract.yaml
---

# Visitar y ayudar – Diseño técnico

## Table of Contents

- [Context and inherited spine](#context-and-inherited-spine) – qué se hereda y qué decide este documento
- [Codebase grounding](#codebase-grounding) – costuras construidas que se amplían
- [Story seam contracts](#story-seam-contracts) – rutas, reglas, permisos, reparto por historia y pruebas
- [Data schema and migrations](#data-schema-and-migrations) – la columna nueva, `visits` y el uso diario
- [Reglas de las Interacciones](#reglas-de-las-interacciones) – contenido, funciones puras y ejemplos
- [Component and state flows](#component-and-state-flows) – estados, orden de una petición, lotes, carreras y pantallas
- [Invariants and decisions](#invariants-and-decisions) – AD-90 a AD-99
- [Security and privacy](#security-and-privacy) – amenazas, registros y datos de menores
- [Test strategy](#test-strategy) – qué prueba cada capa
- [Portability](#portability) – reserva de AWS
- [Spine impact and deferred](#spine-impact-and-deferred) – enmiendas a la columna y lo aplazado
- [Open questions](#open-questions) – decisiones pendientes de revisión
- [Assumptions](#assumptions) – lo que nadie había fijado

## Context and inherited spine

Este documento fija lo que comparten las historias 6.1 a 6.3 de [E06](../epic-visitar-y-ayudar.md). Construye sobre [el diseño de E02](../../epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md) (vista, `advance`, `applyCare`, hechos, recibos, `daily_usage`, `usageBelow` y visibilidad), sobre [el de E04](../../epic-objetos-y-mochila/arch-epic-objetos-y-mochila/arch-epic-objetos-y-mochila.md) (`items.spend`, `itemQuantityAtLeast`, `item_stacks`, motivo `no_item` y barra de pestañas) y sobre [el de E05](../../epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md) (los que descansan). Las tres están construidas. La forma de cada petición y respuesta está en [contract.yaml](./contract.yaml).

| Historia | Qué entrega | Tras |
|---|---|---|
| 6.1 – Cada Miembro ve el Clan y visita a los Carogotchis de otros | Clan, «Necesitan ayuda», Visita en solo lectura, visita anotada y migración | 2.5 y 4.1 |
| 6.2 – Un familiar ayuda a un Carogotchi y lo saca de la enfermedad | Ayudas, contador de enfermo, Límite diario, OKR-3 | 6.1 y 2.6 |
| 6.3 – Los Miembros se envían Regalos y Emotes | Regalos, Emotes, hojas, confirmación e iconos | 6.2 y 4.2 |

- **Capacidad:** interacción social (CAP-5). **OKR:** interacciones entre familias (OKR-3).
- **Invariantes:** acceso solo del clan (INV-1), sin texto libre (INV-4), sin muerte permanente (INV-5), cada uno cuida lo suyo (INV-7), Interacciones con límite (INV-8) y estado compartido único (INV-10).
- **Cierra:** OQ-6 (recuperación con ayuda ajena), OQ-8 (Límites diarios), UXQ-3, UXQ-4 y la decisión aplazada de la columna sobre el efecto de la Ayuda y la medicina.

| Decisión heredada de la [columna](../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md), E02 o E04 | Qué obliga aquí |
|---|---|
| Reglas puras (AD-2) | La Ayuda y el Regalo son `applyCare` con contexto «familiar» |
| Decaimiento perezoso (AD-3) | Clan y Visita calculan con `advance` en memoria y no escriben |
| Un solo camino (AD-4) | El cliente envía `kind`, `itemId` o `emoteId`, nunca efectos ni cantidades |
| Lote con guardas (AD-5) | `versionIs` del Carogotchi, `usageBelow` e `itemQuantityAtLeast` sobre filas que el lote escribe |
| Comandos idempotentes (AD-6, AD-41) | Ayuda, Regalo y Emote llevan `commandId` y recibo. La visita, no |
| Actividad que solo crece (AD-8, AD-40) | `visit.made` e `interaction.*`, con las dos Familias copiadas. Una Ayuda nunca es `care.performed` |
| Un solo Día del Clan (AD-9) | El uso del día y la visita salen de `clanDay(now)` |
| Contenido como datos (AD-10) | Límites, efectos de la Ayuda y Emotes en JSON |
| Autorización única (AD-11) | Seis acciones nuevas en `policy.ts`, denegadas por defecto |
| Retirada reversible (AD-20, AD-46) | Un retirado y sus Carogotchis son `not_found` también para los administradores |
| Portabilidad (AD-22) | SQL portable y guardas con nombre |
| Respuestas tolerantes (AD-44) y motivos (AD-43) | Ningún motivo nuevo: `egg`, `asleep`, `not_needed`, `not_sick` y `no_item` ya existen. Los `max` no son constantes del esquema (D-E06-15) |

## Codebase grounding

Releído el 2026-12-30 sobre `e9c1988`, con E01 a E05 construidas (D-E06-20).

| Costura | Qué hay hoy | Qué amplía esta épica |
|---|---|---|
| `apps/api/src/http/pipeline.ts` | `runRoute`: esquema, un solo `now`, intentos con `loadResource` y `authorise`, recibo en las rutas `idempotent` y renovación salvo `X-Refresh: auto`; `runWithRetry` solo en `POST` | Nada. El permiso va antes que el recibo (D-E06-14) |
| `apps/api/src/http/policy.ts` | `withSession`, `ownerOnly`, `ownerOrAdministrator`, `ofAnyMember`; `isFound` esconde a quien descansa antes de mirar el rol (D-E05-20) | Seis acciones y dos reglas: leer uno que se ve y actuar sobre el de otro |
| `apps/api/src/http/` | Una tabla de rutas por tema; no arranca con una ruta sin `action` | `social-routes.ts`, con las seis rutas |
| `apps/api/src/store/store.ts` | Guardas `versionIs`, `memberActive`, `usageBelow`, `itemQuantityAtLeast` y las de casa; `UsageType` solo tiene `command` | Cuatro tipos de uso; ninguna guarda nueva |
| `apps/api/src/store/commit-batch.ts` | 3 intentos ante `RetryableStoreError` y después `conflict` | Nada (condiciona la [prueba del límite](#test-strategy)) |
| `apps/api/src/platform/cloudflare/d1-store.ts` | Guardas como inserciones en `batch_guard`; reintenta ante `CHECK` de guarda o `UNIQUE constraint failed` | Nada: la clave primaria de `visits` ya es reintentable |
| `apps/api/src/features/clan/` | `loadActiveMember` devuelve `{}` para un retirado; no hay una lista de Familias con sus Miembros para un Miembro cualquiera | `roster.ts`, con `listRoster` y `readRosterMember` (6.1) |
| `apps/api/src/features/care/carogotchis.ts` y `queries.ts` | `loadVisibleCarogotchi`, `readCarogotchi`, `listCarogotchisOf` y `listVisibleCarogotchis`, que es la de un solo Miembro | `listClanCarogotchis` (6.1, D-E06-18); `sick_help_count` en todas las sentencias (6.2) |
| `apps/api/src/features/care/command-parts.ts` y `transition-facts.ts` | `commit` gasta siempre uno de los 400 comandos; `factsOf` y `transitionFacts` dan por hecho que actúa el dueño | [Se separan](#lo-que-comparten-los-comandos) (D-E06-19); `care/relative.ts` con `planRelativeCare` (6.2) |
| `apps/api/src/features/usage/daily-usage.ts` | `useCommand`, solo para los 400 comandos | `dailyUsage` y `consumeDaily` (6.1) |
| `apps/api/src/features/{activity,metrics}` | `newFact` y las cifras de OKR-1, OKR-2 y OKR-4; las `interaction.*` ya cuentan como actividad en OKR-1 | Cuatro tipos de hecho y `okr3CrossFamily` (6.2) |
| `apps/api/src/features/items/items.ts` | `quantityOf`, `spend`, `grantStatements`, `listStacks`; único escritor de `item_stacks` (lo comprueba una prueba) | Los usa `social` sin cambios |
| `packages/rules/src/care.ts` | `applyCare` con `ctx.by` `owner`; `resting` es el primer motivo; solo `heal` saca de `sick` | `availableHelps` (6.1); el contexto «familiar» y `sickHelpCount` (6.2 y 6.3) |
| `packages/contracts/src/` | `carogotchi.ts` y `activity.ts`, con `recovered` solo `by: owner` | `interactions.ts` y `clan-view.ts` (6.1); `by` (6.2 y 6.3) |
| `packages/content/src/` | `items.ts` y `species.ts`, módulos pequeños para la web (D-E04-23) | `limits.json` (6.1), `help` en `care.json` (6.2) y `emotes.json` con `emotes.ts` (6.3) |
| `apps/api/migrations/` y `apps/api/test/node/` | `0001` a `0011`; numeración sin huecos, `STRICT`, solo estructura o solo datos, SQL portable | `0012_social.sql` la cumple |
| `apps/api/test/` | Lista cerrada de carpetas en `vitest.config.ts`; `entry/all-routes.test.ts` falla si una ruta no está en `CALLS`; `support/database.ts` y `e2e/support/database.ts` vacían las tablas | Carpeta `social`, seis filas y `visits` en los dos vaciados |
| `apps/web/src/` | Pestañas en `tabsFor` de `entry.tsx`; `Sheet`, `ConfirmDialog`, `useSettled`, `holdTabs`; cola de mensajes; `PetScene` y `PetThumb`; Casa se refresca cada 60 s con código propio | Pestaña Clan (D-E06-28), Visita, refresco compartido, dueño en `PetScene` (D-E06-30) e iconos |

## Story seam contracts

### Rutas

| Ruta | Acción | Quién | `commandId` | Historia |
|---|---|---|---|---|
| `GET /api/clan` | `clan.read` | Sesión | – | 6.1 |
| `GET /api/carogotchis/{id}` | `carogotchi.read` | Sesión | – | 6.1 |
| `POST /api/carogotchis/{id}/visit` | `carogotchi.visit` | Sesión, no dueño | No | 6.1 |
| `POST /api/carogotchis/{id}/help` | `carogotchi.help` | Sesión, no dueño | Sí | 6.2 |
| `POST /api/carogotchis/{id}/gift` | `carogotchi.gift` | Sesión, no dueño | Sí | 6.3 |
| `POST /api/carogotchis/{id}/emote` | `carogotchi.emote` | Sesión, no dueño | Sí | 6.3 |

`help`, `gift` y `emote` llevan además `memberId`, el perfil que la pantalla enseña (D-E06-12); las dos lecturas responden con `memberId`, el de la sesión (D-E06-13). Se amplía `GET /api/admin/metrics` (`metrics.read`, 6.2). Esquemas: `packages/contracts/src/clan-view.ts` (`miniSchema`, la lista del Clan y la ficha de Visita), `interactions.ts` (ruta canónica de la columna: `interactionsSchema`, peticiones, respuestas y `payload` de los hechos), `metrics.ts` ampliado y `carogotchi.ts` (`by` de `carogotchi.recovered` admite `owner`, `help` y `gift`).

### Reglas que el esquema no expresa

- **`Mini`:** solo `id`, `speciesId`, `stage`, `name` (`null` en un Huevo), `wellbeing`, `asleep` y `version`. Nunca estadísticas, medidores, `actions` ni dueño. La web descarta como en AD-45: una `version` menor que la mostrada o, a igual `version`, un `serverNow` menor.
- **Qué Carogotchis ve quien visita:** los de un Miembro activo que no descansan, Huevos incluidos: como mucho 3 por Miembro.
- **`families`:** todas las Familias del Clan, la propia primero (`own: true`) y las demás por `name_key`, `id`; dentro, sus Miembros activos por `display_name_key`, `id` (incluido quien pide) y, por Miembro, sus Carogotchis de casa por `created_at`, `id`. Una Familia sin Miembros activos va con `members: []` y la web enseña su nombre y «Aún sin Carogotchi» (D-E06-22). El total de Carogotchis se corta en 500.
- **`needHelp`:** Carogotchis visibles de **otros** Miembros (también de la propia Familia) con `wellbeing` `sick` o `sad` tras `advance` hasta `now`, incluidas transiciones pendientes. Orden: `sick` antes que `sad`, después por nombre (`localeCompare` en `es`) y por `id`; se corta en 20 **después** de ordenar. Los Huevos siempre están `well`, así que nunca salen.
- **`GET /api/carogotchis/{id}`:** `carogotchi` es la vista de E02 y E05 sin `actions`; `resting` solo puede ser cierto en uno propio. `interactions` es `null` si es propio. Sobre uno propio que descansa también responde 200.
- **`interactions`:** `used` y `max` de `help`, `gift` y `emote` de **quien pide** en `clanDay(now)`; `help.kinds` es la disponibilidad de la regla (`ok`, `egg`, `asleep` o `not_needed`, que desde D-E06-93 empieza en 5760) y no refleja el Límite: la web lo cruza con `used` y `max`. `max` sale de `limits.json` (D-E06-15). La regla puede devolver también `resting`, que ninguna ruta sirve (D-E06-16).
- **Visita:** cuerpo `{}` estricto. Responde 200 `{}` sin escribir si ya hay fila de `(visitante, Carogotchi, clanDay(now))` o si el visitante ya lleva 20 visitas anotadas ese día (`limits.visit`); no es un error y no se le dice nada. Si no, anota la fila, suma 1 al uso `visit` y registra `visit.made`. No usa recibo, no aparece en `interactions` y no cuenta para el tope de 400 comandos.
- **Respuesta de una Ayuda:** `{ serverNow, carogotchi, transitions, interactions }`, con `carogotchi` sin `actions` y `transitions` por `occurredAt` (las pendientes guardadas y `recovered` si cura). El Regalo añade `applied`. Con un juguete `applied` es `false`, `transitions` está vacía, `version` no cambia y la vista se calcula en memoria.
- **Emote:** `{ serverNow, interactions }`.
- **Contenido:** `kind` y `emoteId` son enumerados del esquema y se validan con el cuerpo, antes de la sesión, igual que cualquier clave de más. Un `itemId` desconocido o retirado y un Emote retirado (aún en el enumerado) los comprueba el manejador. Todos responden `validation_failed` con `details.fields` (`["kind"]`, `["itemId"]` o `["emoteId"]`).
- **`memberId`** (D-E06-12): `help`, `gift` y `emote` comprueban, tras autorizar y leer el recibo y antes que nada más, que es el Miembro de la sesión; si no, `forbidden`. No es el actor: el actor, la pila que se gasta y los usos salen siempre de la sesión (AD-11). La visita no lo lleva.
- **Orden de las negativas de una Interacción**, tras autorizar, leer el recibo y comprobar `memberId`, igual que en E02 y E04: (1) contenido no válido, `validation_failed` (la parte del esquema ya se ha rechazado antes); (2) Regalo sin unidades, `state_changed` `no_item`; (3) motivo de juego, `state_changed` (`egg`, `asleep`, `not_needed` o `not_sick`); (4) Límite agotado, `daily_limit_reached` sin `details`. Con el Límite agotado y un objetivo válido, la respuesta es `daily_limit_reached`.
- **Un rechazo** no gasta el Límite ni el Objeto, no guarda nada y no deja recibo.
- **Tope de 400 de E02:** las Interacciones y la visita no lo consultan ni lo incrementan. Cada una tiene su Límite.
- **Recibo:** `memberId`, `kind`, `itemId` y `emoteId` forman parte del hash. Se mira después del permiso: si entre el envío y el reintento el Carogotchi deja de verse, el reintento responde `not_found` aunque se hiciera (D-E06-14). El mismo `commandId` con otro cuerpo es `validation_failed` con `["commandId"]`. La respuesta repetida lleva el `serverNow` y el `interactions` originales.
- **`used` de la respuesta:** es el leído antes del lote más 1. Con dos Interacciones del mismo Miembro a la vez puede quedarse corto; la siguiente lectura lo corrige. La guarda es exacta.
- **`{id}` mal formado:** `not_found`.

### Matriz de permisos

Todo lo que no aparece se deniega. Ningún rol de administración añade permisos.

| Acción | Sin sesión | PIN temporal | Carogotchi propio | Ajeno visible (misma u otra Familia) | Inexistente, de retirado o ajeno que descansa |
|---|---|---|---|---|---|
| `clan.read` | `unauthenticated` | `forbidden` | – | Sí (cualquier Miembro activo) | – |
| `carogotchi.read` | `unauthenticated` | `forbidden` | Sí, `interactions: null` | Sí | `not_found` |
| `carogotchi.visit` | `unauthenticated` | `forbidden` | `forbidden` | Sí | `not_found` |
| `carogotchi.help` | `unauthenticated` | `forbidden` | `forbidden` | Sí (un Huevo: `state_changed` `egg`) | `not_found` |
| `carogotchi.gift` | `unauthenticated` | `forbidden` | `forbidden` | Sí (un Huevo: `egg`) | `not_found` |
| `carogotchi.emote` | `unauthenticated` | `forbidden` | `forbidden` | Sí, también Huevo y dormido | `not_found` |

Orden: sesión, existencia y visibilidad (`not_found`), dueño (`forbidden`). El recurso lo resuelve `loadVisibleCarogotchi`; `resting` da `not_found` a quien no es dueño, administradores incluidos, y `forbidden` es solo para el dueño sobre los suyos. La regla de las cuatro acciones de escritura es `forbidden` si `resource.memberId === actor.memberId`. Un `memberId` que no es el de la sesión da `forbidden` en el manejador de `help`, `gift` y `emote`, como en `adopt` (D-E06-12).

**Ninguna otra ruta deja cambiar un Carogotchi ajeno (INV-7).** `care`, `hatch`, `evolve`, `rest` y `come-home` son solo del dueño. La lista cerrada de vías ajenas es: `carogotchi.help`, `carogotchi.gift` (comida y medicina), `carogotchi.date` cuando E07 la añada (su módulo es `friendship`), el renombrado de administración de E02 (moderación de una etiqueta, solo `name` y `version`) y los lotes de retirada y reactivación de E01 y E02 (AD-20), que congelan y desplazan sin jugar. Lo demuestra la [prueba de recorrido](#prueba-de-recorrido-de-inv-7).

### Reparto por historia

El «paso 0» se confirma antes de abrir las pistas de pruebas y de implementación. Las rutas de paso 0 quedan registradas con su `action` y responden `internal`.

| Historia | Migración | Esquemas y contenido | Paso 0 |
|---|---|---|---|
| 6.1 | `0012_social` (`visits` y `sick_help_count`) | `clan-view.ts`; `interactions.ts` (`interactionsSchema`); `packages/content`: `limits.json` y `limits-schema.ts` | Migración; esquemas; 3 rutas y 3 acciones; módulo `social`; firmas de `listClanCarogotchis`, `needHelp`, la lista de `clan`, la lectura y el consumo de usos de `usage` y `availableHelps` en `rules`; `visits` en los dos soportes de vaciado; carpeta `social` en `apps/api/vitest.config.ts`; etiquetas en `e2e/support/labels.ts` |
| 6.2 | Ninguna | `care.json` (`help`) y `care-schema.ts`; `interactions.ts` (Ayuda y `interaction.help`); `carogotchi.ts` (`by`); `metrics.ts` (`okr3`, `okr3TopMember`) | `ctx.by` y `ctx.help`, `sickHelpCount` en `CareState`; `command-parts.ts` y `transition-facts.ts` separados; firmas de `planRelativeCare` y de `okr3CrossFamily`; ruta `help` y su acción |
| 6.3 | Ninguna | `emotes.json` y `emotes-schema.ts`; `interactions.ts` (Regalo, Emote y sus `payload`) | `ctx.item` para `relative`; 2 rutas y 2 acciones; etiquetas en `labels.ts`. La carpeta `social` ya existe |

- **Migración:** una sola, entera en 6.1 (D-E06-42); E05 llega hasta `0011`. `apps/api/test/node/sql-and-migrations.test.ts` exige numeración sin huecos: si otra épica fusiona antes una `0012`, quien fusiona segundo renumera (AD-19).
- **Orden:** 6.1 → 6.2 → 6.3; las tres en una sola pull request (D-E06-43), que se abre con E05 en `main`. Chocan `rules/src/care.ts`, `content/src/care.json`, `contracts/src/carogotchi.ts`, las sentencias de `features/care`, `features/metrics`, `policy.ts`, la tabla de rutas y `entry.tsx`.

### Costuras de prueba

| Necesidad | Cómo |
|---|---|
| Controlar el tiempo y el Día del Clan | `TestClock` |
| Probar las reglas sin plataforma | Llamadas directas a `applyCare` y `availableHelps` con un estado literal |
| Intercalar otro comando entre la lectura y el lote | `support/store-hooks.ts` de E01 |
| Sembrar enfermos, contador, pilas y usos | SQL directo sobre `carogotchis`, `item_stacks` y `daily_usage`, respetando los `CHECK` |
| Recorrer todas las rutas | `registeredRoutes` de `support/seams.ts`, como `entry/all-routes.test.ts` |
| Recorrido en navegador | Sin control de reloj: los estados se siembran en D1; dos contextos de navegador para dos Miembros |

## Data schema and migrations

Comprobado con SQLite el 2026-12-27 y otra vez el 2026-12-30 sobre las migraciones `0001` a `0011`: el SQL se aplica, el `CHECK` rechaza un contador negativo, la clave primaria rechaza una visita repetida, la limpieza borra solo las filas viejas y la consulta del Clan entra por los índices.

```mermaid
erDiagram
    MEMBERS ||--o{ VISITS : hace
    CAROGOTCHIS ||--o{ VISITS : recibe
    MEMBERS ||--o{ DAILY_USAGE : consume
    MEMBERS ||--o{ ITEM_STACKS : guarda
    MEMBERS |o--o{ ACTIVITY : genera
    CAROGOTCHIS |o--o{ ACTIVITY : protagoniza
```

**`0012_social.sql`**, historia 6.1:

```sql
ALTER TABLE carogotchis ADD COLUMN sick_help_count INTEGER NOT NULL DEFAULT 0 CHECK (sick_help_count >= 0);
CREATE TABLE visits (
  visitor_member_id TEXT NOT NULL REFERENCES members (id),
  carogotchi_id TEXT NOT NULL REFERENCES carogotchis (id),
  clan_day TEXT NOT NULL,
  visited_at INTEGER NOT NULL,
  PRIMARY KEY (visitor_member_id, carogotchi_id, clan_day)
) STRICT;
```

| Columna | Regla |
|---|---|
| `carogotchis.sick_help_count` | Ayudas aceptadas desde que está `sick`. Las filas existentes quedan a 0. Es 0 siempre que no esté `sick`: todo guardado de `care` la escribe (también el «Curar» del dueño, con o sin Objeto). `rebase`, la retirada y el descanso no la tocan (D-E06-21) |
| `visits.clan_day` | `clanDay(now)` de la petición |
| `visits.visited_at` | `now` de la petición, en milisegundos; solo lo lee la limpieza |
| `daily_usage` (E02) | `usage_type` `help`, `gift`, `emote` y `visit`, junto a `command`; `count` son las Interacciones aceptadas o las visitas anotadas del Día del Clan. La tabla la escribe `usage`; los Límites y esos cuatro tipos son de `social` |

**Índices.** La clave primaria de `visits` sirve la comprobación previa y la carrera; nadie busca visitas por Carogotchi (el Muro lee `activity`). `daily_usage` se lee por `(member_id, usage_type, clan_day)`, su clave. La columna nueva no se filtra. No hace falta ningún índice más.

**Limpieza.** El flujo semanal de la historia 1.6 borra las visitas de más de 7 días; la 6.1 añade la sentencia a su archivo SQL de limpieza o, si aún no existe, 1.6 la toma de aquí. El flujo solo sustituye `:now` (milisegundos) y el juego es correcto sin limpieza. `visits` crece como mucho 20 filas por Miembro y día. Los recibos siguen la limpieza de E02.

```sql
DELETE FROM visits WHERE visited_at <= :now - 604800000;
```

## Reglas de las Interacciones

### Contenido

`packages/content`, validado con Zod en CI:

`src/limits.json` (6.1; E07 añade `date` y conserva `visit`, D-E06-24):

```json
{ "help": 3, "gift": 1, "emote": 5, "visit": 20 }
```

`src/care.json` gana (6.2):

```json
"help": { "feed": { "food": 2880 }, "clean": { "hygiene": 4320 }, "cheer": { "happiness": 2880 }, "sickHelpsToRecover": 3 }
```

`src/emotes.json` (6.3):

```json
[ { "id": "hola", "name": "Hola", "retired": false },
  { "id": "corazon", "name": "Corazón", "retired": false },
  { "id": "animo", "name": "¡Ánimo!", "retired": false },
  { "id": "risa", "name": "Risa", "retired": false },
  { "id": "bien", "name": "¡Bien!", "retired": false },
  { "id": "te-echo-de-menos", "name": "Te echo de menos", "retired": false } ]
```

`visit` es el tope de visitas anotadas y no se expone en `interactions`. El esquema exige enteros positivos en los Límites y efectos, `sickHelpsToRecover >= 1` e ids de Emote únicos. Los ids de Emote son además un enumerado de `contracts`, y una prueba comprueba que son los mismos; la web toma los nombres de `src/emotes.ts` (D-E06-23).

### Funciones de `rules`

```ts
type HelpKind = 'feed' | 'clean' | 'cheer';
type CareCtx =
  | { by: 'owner'; now: number; item?: ItemUse }          // E02 y E04
  | { by: 'relative'; now: number; help: HelpKind }       // 6.2
  | { by: 'relative'; now: number; item: ItemUse };       // 6.3
type RelativeAction = 'feed' | 'clean' | 'cheer' | 'play' | 'heal';  // cheer solo existe con by: 'relative'

applyCare(state, action, ctx: CareCtx, species, care):
  { ok: true; state: CareState; transitions: Transition[] } | { ok: false; reason: CareRefusal | 'wrong_item' }
availableHelps(state, now, species, care): Record<HelpKind, 'ok' | 'resting' | 'egg' | 'asleep' | 'not_needed'>   // 6.1, solo lectura
```

- `action` de un familiar: `feed` con `help: 'feed'` o comida, `clean` con `help: 'clean'`, `cheer` con `help: 'cheer'` (acción propia del contexto «familiar»: suma Alegría como el juego básico, sin coste de Energía y sin exigirla) y `heal` con medicina. Un juguete no pasa por `applyCare`. No casar es un error de programación (`wrong_item` en un Objeto).
- `CareState` gana `sickHelpCount`; `restedAt` se comprueba antes que nada (D-E06-16). `Transition.by` pasa a `'owner' | 'help' | 'gift'`.
- Se llama siempre tras `advance` hasta `now`.

**Ayuda** (`help`):

1. `egg` en la etapa `egg`; `asleep` si duerme; `not_needed` si su estadística está en 5760 o más **y no está `sick`**. 5760 es el último valor que no llena el medidor, `(medidores − 1) × segmento`, y se deduce de la regla del medidor lleno: no es una cifra de `care.json` (D-E06-93).
2. Suma el efecto de `care.json`, con tope 5760, sin bajar lo que ya esté por encima (D-E06-93). No gasta Energía ni comprueba `too_tired` ni `sick` (animar a un enfermo vale).
3. Si estaba `sick`: `sickHelpCount + 1`. Al llegar a `sickHelpsToRecover`, se aplica «Curar» en el mismo resultado: cada estadística por debajo de `actions.heal.floor` (2880) sube a él, `well`, `sad_since = null`, `sickHelpCount = 0` y transición `carogotchi.recovered` `by: 'help'`.
4. Si no estaba `sick`: el bienestar se recalcula como en un cuidado de E02 (`sad` si queda alguna estadística baja, `well` si no).

**Regalo** (`item`), según `ItemUse.kind`:

| Objeto | Disponible si | Efecto | `applied` |
|---|---|---|---|
| Comida (`feed`) | No `egg`, despierto y Comida < 5760 (D-E06-93), **esté o no `sick`** (`not_needed`) | El `effect` del Objeto, tope 5760 también para su Alegría, sin bajar lo que ya esté por encima; bienestar como en la Ayuda; **no suma** al contador y no cura | `true` |
| Medicina (`heal`) | No `egg` y `sick` (si no, `not_sick`); dormido vale y no lo despierta | `healFloor` del Objeto, `well`, contador a 0, `recovered` `by: 'gift'` | `true` |
| Juguete | No `egg` (`egg`); dormido vale | No toca el Carogotchi (no pasa por `applyCare`); suma 1 a la pila del dueño | `false` |

La excepción del medidor lleno en un enfermo es solo de las Ayudas, que cuentan para curarlo: un Regalo de comida no cuenta y se perderían el Objeto y el Regalo del día (D-E06-11). Un Huevo no admite ningún Regalo, tampoco un juguete. Un familiar no puede usar `warm`, `sleep` ni `wake`, ni `heal` sin medicina.

### Ejemplos numéricos

Son pruebas de `rules`, comprobadas el 2026-12-27 con un guion que aplica la regla de un minuto. Estadísticas en orden `food`/`hygiene`/`happiness`/`energy`; cría de Musguín (despierta 3/2/3/2), medidor `ceil(valor / 1440)` y `count` = `sickHelpCount`. Salvo que se diga, sin tiempo entre pasos.

**A – Tres Ayudas curan** (`sick`, 0/0/0/0, despierta, `count` 0)

| Paso | Cálculo | Esperado |
|---|---|---|
| `help feed` | 0 + 2880 | 2880/0/0/0, `sick`, `count` 1 |
| `help clean` | 0 + 4320 | 2880/4320/0/0, `sick`, `count` 2 |
| `help cheer` | 0 + 2880 = 2880 y cura: Energía 0 → 2880 | 2880/4320/2880/2880, `well`, `count` 0, `recovered` `by: help` |

**B – Medidor lleno**

| N.º | Entrada | Paso | Cálculo | Esperado |
|---|---|---|---|---|
| 1 | `sick`, 7000/5000/5000/5000, `count` 0 | `help feed` | 7000 ya pasa de 5760: no sube ni baja (D-E06-93) | 7000/5000/5000/5000, `count` 1 |
| 2 | `sad`, 7000/1000/5000/5000 (Limpieza baja) | `help feed` | medidor `ceil(7000/1440)` = 5 | `ok: false`, `not_needed`; no gasta Límite |
| 3 | `sad`, 1000/5000/6000/5000 | `help feed` | 1000 + 2880 = 3880, ninguna baja | 3880/5000/6000/5000, `well`, `sad_since = null`, sin hecho |
| 4 | `sick`, 100/100/100/500 | `help cheer` | 100 + 2880 = 2980; Energía intacta | 100/100/2980/500, `sick`, `count` 1 |

**C – Contador en días distintos** (desde `sick`, 0/0/0/0 en `L`)

| Instante | Paso | Cálculo | Esperado |
|---|---|---|---|
| `L` | A: `help feed` | 0 + 2880 | 2880/0/0/0, `count` 1 |
| `L + 1440 min` | `advance` | 2880 − 3 × 1440 < 0, recorta | 0/0/0/0, `sick`, `count` 1 |
| `L + 1440 min` | B: `help clean` | 0 + 4320 | 0/4320/0/0, `count` 2 |
| `L + 2880 min` | `advance` | 4320 − 2 × 1440 = 1440 | 0/1440/0/0, `count` 2 |
| `L + 2880 min` | A: `help cheer` | 2880 y cura: Comida 0 → 2880, Limpieza 1440 → 2880, Energía 0 → 2880 | 2880/2880/2880/2880, `well`, `count` 0 |

**D – Salir de `sick` pone el contador a 0**

| Paso | Cálculo | Esperado |
|---|---|---|
| `sick`, 0/0/0/0, `count` 2; el dueño usa «Curar» (`L`) | suelo 2880 | 2880/2880/2880/2880, `well`, `count` 0 |
| Sin cuidados: `advance` | Comida y Alegría 2880 − 3 × 480 = 1440 | `sad` en `L + 480 min`, `sick` en `L + 1920 min`, `count` 0 |
| `help feed` | 0 + 2880 | 2880/0/0/0, `sick`, `count` 1 (empieza de 0) |

**E – Dos personas a la vez con `count` 2** (`sick`, 0/0/0/0)

| Paso | Esperado |
|---|---|
| Gana A con `help feed` | 2880/2880/2880/2880, `well`, `count` 0 |
| B se repite con el estado nuevo, `help feed` | Medidor 2: se acepta como Ayuda normal, 5760/2880/2880/2880, sin contador ni `recovered` |
| Si la Comida de B fuera 5760 o más | `not_needed` (D-E06-93); con medicina, `not_sick` |

**F – Regalos**

| N.º | Entrada | Objeto | Cálculo | Esperado |
|---|---|---|---|---|
| 1 | `sick`, 0/5000/0/0, `count` 2 | `tirita` (suelo 4320) | 0 → 4320; 5000 ya supera | 4320/5000/4320/4320, `well`, `count` 0, `recovered` `by: gift` |
| 2 | `sick`, 0/0/0/0, **dormido** | `tirita` | suelo 4320 | 4320/4320/4320/4320, `well`, sigue dormido |
| 3 | Ese mismo enfermo dormido | Ayuda o `baya` | despierto exigido | `asleep`; juguete y Emote, aceptados |
| 4 | `sick`, 0/0/0/0, `count` 1 | `baya` (`food` 4320) | 0 + 4320 | 4320/0/0/0, `sick`, `count` 1 |
| 5 | `sick`, 5759/0/6000/0, `count` 2 | `galleta` (2880 y 1440) | 5759 < 5760; Comida hasta 5760; la Alegría, ya por encima, se queda (D-E06-93) | 5760/0/6000/0, `sick`, `count` 2 |
| 6 | `sad`, 7000/1000/5000/5000 | `baya` | medidor 5 | `not_needed`; el Objeto no se gasta |
| 7 | `well` | `tirita` | – | `not_sick` |
| 8 | Huevo | cualquiera, juguete incluido | – | `egg` |
| 9 | `sick`, 7000/0/0/0 | `baya` | medidor de Comida 5 | `not_needed`; el Objeto no se gasta |

**G – Cambio de Día del Clan** (`Europe/Madrid`), con un Regalo sobre un objetivo válido

| Instante UTC | `clanDay` | Con `daily_usage` de `gift` = 1 en `2027-03-27` |
|---|---|---|
| `2027-03-27T22:59:59Z` (1806188399000) | `2027-03-27` | `daily_limit_reached` |
| `2027-03-27T23:00:00Z` (1806188400000) | `2027-03-28` | Aceptado; fila nueva del día 28 |

**H – La Ayuda que coincide con enfermar** (cría `well`, 7200 en las cuatro, sin tocar desde `L`)

| Instante | Paso | Cálculo | Esperado |
|---|---|---|---|
| `L + 1920 min` | `advance` | Comida 7200 − 3 × 1920 = 1440 | `sad` |
| `L + 3359 min` | `help clean` | Limpieza 482 + 4320 = 4802 | Se acepta: 0/4802/0/482, `sad`, `count` 0 (aún no está enfermo) |
| `L + 3360 min` | `advance` tras lo anterior | 1440 minutos triste | 0/4800/0/480, `sick`, `count` 0 |
| `L + 3360 min`, sin la fila anterior | `help feed` | El `advance` del propio comando lo declara `sick` en ese minuto (transición pendiente); 0 + 2880 | 2880/480/0/480, `sick`, `count` 1 |

## Component and state flows

### Bienestar de quien recibe Interacciones

```mermaid
stateDiagram-v2
    state "Bienestar (cría y adulto)" as B {
        [*] --> well
        well --> sad : alguna estadística baja
        sad --> sick : 1440 minutos seguidos triste
        sick --> sick : Ayuda, contador 1 o 2
        sick --> well : 3.ª Ayuda, medicina regalada o «Curar» del dueño
        sad --> well : ninguna baja
    }
```

Toda salida de `sick` deja el contador a 0. Dormir es independiente: un enfermo dormido solo admite medicina, juguete y Emote hasta que despierte (solo, al llegar la Energía a 7200).

### Orden de una petición

El de E01 y E02 sin pasos nuevos. En el paso del manejador de una Interacción:

1. Comprobar el contenido que no está en el esquema (`itemId` desconocido o retirado, Emote retirado). `kind` y `emoteId` ya se han validado con el cuerpo, antes de la sesión.
2. Regalo: leer la pila (`quantityOf`); con 0, `no_item`.
3. Leer el Carogotchi y `advance`; aplicar la regla (un juguete solo comprueba `egg`; un Emote, nada). Si la `version` leída difiere de la que juzgó `loadResource`, `RetryableStoreError` (regla de E02).
4. Leer el uso del día; si `count >= max`, `daily_limit_reached`.
5. Confirmar un lote con guardas, sentencias, hechos y recibo.

```mermaid
sequenceDiagram
    participant W as Web
    participant S as social
    participant C as care
    participant D as D1
    W->>S: POST help {commandId, kind}
    S->>D: recibo
    S->>C: planRelativeCare(juzgado, actor, kind)
    C->>D: fila del Carogotchi
    C-->>S: guarda, sentencia y transiciones, o motivo
    S->>D: uso del día
    S->>D: commitBatch: guardas, estado, uso, hechos y recibo
    S-->>W: carogotchi, transitions, interactions
```

### Interfaces entre módulos

`social` (`apps/api/src/features/social/`) posee `visits`, los Límites de Interacción y el tope de visitas y no escribe tablas ajenas:

```ts
// care (6.1 y 6.2)
listClanCarogotchis(store, now): Promise<{ ownerId: string; mini: Mini; pendingTransitions: Transition[] }[]>
planRelativeCare(services, judged: JudgedCarogotchi, { actor, owner }, use: { help } | { item }): Promise<   // item: comida o medicina
  | { ok: false; reason: CareRefusal }
  | ({ ok: true; guard: Guard; statements: Statement[]; pendingFacts: NewFact[]; ownFacts: NewFact[]; transitions: Transition[] } & RelativeLook)>   // D-E06-53
lookAtRelative(services, judged, { actor, owner }): Promise<RelativeLook>   // juguete y Emote, sin guardar nada (D-E06-70)
type RelativeLook = { fact; carogotchi: CarogotchiView; helps: Record<HelpKind, HelpState> }
// usage (6.1)
dailyUsage(store, memberId, clanDay): Promise<{ help: number; gift: number; emote: number; visit: number }>
consumeDaily(memberId, usageType, clanDay, max): { guard: Guard; statement: Statement }
// clan (6.1)
listRoster(store): Promise<RosterFamily[]>     // Familias, con su nameKey, y sus Miembros activos
readRosterMember(store, memberId): Promise<RosterMember | null>
// social (6.1), exportada para el Muro de E08
needHelp({ store, now }, reader): Promise<NeedHelp[]>
```

`planRelativeCare` recibe lo que juzgó la política, con su `version`, y avanza con `advanceJudged` (D-E06-17). `listClanCarogotchis` (D-E06-18) es **una sola consulta** (sin una por Miembro, que no cabría en el límite de consultas por invocación), con el filtro dentro de `care` (AD-46):

```sql
SELECT c.* FROM members AS m
JOIN carogotchis AS c ON c.member_id = m.id
WHERE m.status = 'active' AND c.resting = 0
ORDER BY m.id, c.created_at, c.id
LIMIT 500;
```

Parte de los Miembros activos y une sus Carogotchis de casa: usa el índice `carogotchis_member_home` y no lee los que descansan. `needHelp` usa las `pendingTransitions` de esta lectura y el Muro de E08 las reutiliza sin recalcular.

`listRoster` es otra: `families LEFT JOIN members` con `status = 'active'` y `LIMIT 500`. El `advance` de cada fila es en memoria. `consumeDaily` devuelve la guarda `usageBelow` y el `INSERT … ON CONFLICT (member_id, usage_type, clan_day) DO UPDATE SET count = daily_usage.count + 1` de E02.

`metrics` (historia 2.6 de E02, ampliado por 6.2) calcula `okr3CrossFamily` con consulta propia, porque la de E02 es `DISTINCT` y no cuenta:

```sql
SELECT actor_member_id, COUNT(*) AS interactions FROM activity
WHERE clan_day IN (?, ?, ?, ?, ?, ?, ?)
  AND type IN ('interaction.help', 'interaction.gift')   -- E07 añade interaction.date
  AND actor_family_id <> owner_family_id
GROUP BY actor_member_id;
```

Como se construyó, la consulta pasa por `readWhole`, que le añade el `LIMIT` que piden las lecturas de `activity`; la sentencia de arriba no lo escribe.

`crossFamilyInteractions` y `total` son la suma de las filas y `topCount`, la mayor. Las de un Miembro retirado a mitad de semana cuentan en las tres; `members` son los Miembros activos al final de la semana (regla de E02). `alarm` es `total >= 5 && topCount * 5 > total * 2`.

### Lo que comparten los comandos

Enmienda del 2026-12-30 (D-E06-19). Hasta E05 solo actúa el dueño, y `care/command-parts.ts` y `care/transition-facts.ts` lo dan por hecho. Se separan dos cosas, sin cambiar nada de lo que hacen los comandos del dueño:

```ts
// care/command-parts.ts
interface People { actor: Owner; owner: Owner }              // en los comandos del dueño, alone(owner): la misma persona
interface Use { guard: Guard; statement: Statement }         // una fila de daily_usage
save(services, actor, use: Use, status, body, batch)         // memberActive del actor, el uso que se le da y el recibo
commit(services, owner, status, body, batch)                 // save con el uso de los 400 (useCommand): el de hoy
factsOf(carogotchi, people, now)                             // actor y dueño, cada uno el suyo
// care/transition-facts.ts
transitionFacts(transitions, carogotchi, people, now)        // recovered lleva al actor; became_sad y became_sick, a nadie
```

- **El uso del día.** Una Interacción llama a `save` con el `consumeDaily` de su tipo: ni lee ni suma los 400 comandos (AD-94). El recibo se escribe igual (AD-6).
- **El dueño.** `save` solo pone la guarda del actor. Quien actúa sobre el Carogotchi de otro añade en su lote `memberActive` del dueño: `versionIs` no basta, porque una retirada en su tercer intento no escribe los Carogotchis (D-E02-27).
- **El autor.** `recovered` es de quien ha curado (A-E06-10). Las transiciones por falta de cuidados siguen sin autor (AD-8).
- **Cuándo.** `factsOf` se separa en el paso 0 de la 6.1, porque lo usa la visita. `save` y `transitionFacts`, en el de la 6.2. La visita no usa `save`: no lleva recibo.

Es lo que ya piden AD-6, AD-8, AD-20 y su enmienda de E02; no cambia ninguna decisión de la columna.

**Como se construyó**, además de lo anterior, queda código compartido que conviene conocer antes de escribir otro igual: `nextUse` y `saveInteraction` en `features/social/interactions.ts` (el Límite y el lote de las tres Interacciones); `http/route-parts.ts` (lo que comparten los archivos de rutas); y en la web, `app/use-alive.ts` (si la pantalla sigue a la vista cuando llega una respuesta) y `app/use-own-read.ts` (leer lo que dice de qué Miembro es).

### Lotes de cada comando

El adaptador ejecuta guardas, sentencias en su orden, hechos y vacía `batch_guard`. Todo hecho lleva `occurred_at = max(now, last_updated_at)` de la fila leída y las transiciones pendientes, su minuto exacto. «Actor» y «dueño» son `memberActive` de cada uno.

| Comando | Guardas | Sentencias, en orden | Hechos |
|---|---|---|---|
| `carogotchi.visit` | actor, dueño, `usageBelow` (`visit`, 20) | `INSERT visits`; uso + 1 | `visit.made` |
| `carogotchi.help` | actor, dueño, `versionIs` del Carogotchi, `usageBelow` (`help`, 3) | Estado y `sick_help_count` (`version + 1`); uso + 1; recibo | Transiciones pendientes, `interaction.help` y `carogotchi.recovered` si cura |
| `carogotchi.gift` (comida o medicina) | Las de `help` con `usageBelow` (`gift`, 1) e `itemQuantityAtLeast` del que regala | Gasto de la pila; estado; uso + 1; recibo | Transiciones pendientes, `interaction.gift` (`applied: true`) y `recovered` si cura |
| `carogotchi.gift` (juguete) | actor, dueño, `usageBelow`, `itemQuantityAtLeast` | Gasto; `grantStatements(dueño, itemId)`; uso + 1; recibo | `interaction.gift` (`applied: false`) |
| `carogotchi.emote` | actor, dueño, `usageBelow` (`emote`, 5) | Uso + 1; recibo | `interaction.emote` |

Un Regalo no inserta en `grants` (no concede nada: transfiere) ni registra `item.used` o `care.performed`: su hecho es `interaction.gift`. Un juguete regalado no enciende el punto de novedad de la Mochila del dueño.

Qué fila lee cada guarda y si el lote la escribe (aislamiento por instantánea):

| Guarda o garantía | Fila que lee | ¿La escribe el lote? |
|---|---|---|
| `memberActive` (actor y dueño) | `members` | No. Cubierta por E01: en la reserva, `SELECT … FOR UPDATE` |
| `versionIs` | `carogotchis` | Sí |
| `usageBelow` (también `visit`) | `daily_usage` del actor, tipo y día | Sí |
| `itemQuantityAtLeast` | `item_stacks (actor, itemId)` | Sí, el gasto |
| Visita única | Clave primaria de `visits` | El lote inserta esa clave |

**Columnas de los hechos.** Los cuatro tipos llevan autor y su Familia, dueño y su Familia copiados, `carogotchi_id`, `clan_day`, `recorded_at = now` y `occurred_at`. `recovered` de una Ayuda o un Regalo tiene como autor a quien actúa (quien da la tercera Ayuda); las transiciones por falta de cuidados siguen sin autor.

| Tipo | `payload` | Id |
|---|---|---|
| `visit.made` | `{}` | UUID v4 |
| `interaction.help` | `{ kind }` | UUID v4 |
| `interaction.gift` | `{ itemId, applied }` | UUID v4 |
| `interaction.emote` | `{ emoteId }` | UUID v4 |
| `carogotchi.recovered` | `{ by: "help" \| "gift" \| "owner" }` | Determinista (E02) |

### Carreras

| N.º | Carrera | Qué la resuelve | Qué recibe quien pierde |
|---|---|---|---|
| 1 | Dos familiares ayudan a la vez al mismo Carogotchi | `versionIs`; el segundo se repite | Éxito, o `state_changed` (`not_needed`; `not_sick` con medicina) |
| 2 | 10 Ayudas simultáneas del mismo Miembro con Límite 3 | `usageBelow` (y `versionIs` si comparten Carogotchi) | Exactamente 3 aceptadas. Sobre Carogotchis distintos, 7 `daily_limit_reached`; sobre el mismo, las demás reciben `daily_limit_reached`, `conflict` tras agotar los 3 intentos o, si se juzgan cuando ya está curado, el motivo de juego, que va antes que el Límite (D-E06-66). Un `conflict` reintentado da `daily_limit_reached` o el motivo de juego |
| 3 | El mismo `commandId` dos veces a la vez | Clave primaria del recibo | La respuesta guardada; un solo uso, gasto y efecto |
| 4 | Regalar la última unidad desde dos dispositivos | `itemQuantityAtLeast` y `usageBelow`; al repetir, la pila está en 0 y se comprueba antes que la regla y el Límite | `state_changed` `no_item`, también si la unidad la usó el dueño de la pila con su propio Carogotchi |
| 5 | Ayudar mientras el dueño cuida | `versionIs` | Se repite con el estado nuevo: éxito o motivo |
| 6 | Ayudar mientras retiran al dueño | `memberActive` del dueño. `versionIs` no basta: una retirada en su tercer intento no escribe el Carogotchi (D-E02-27) | `not_found` |
| 7 | Ayudar mientras retiran a quien ayuda | `memberActive` del actor | `unauthenticated`: su sesión ya no existe |
| 8 | Tercera Ayuda desde dos personas | `versionIs` | Una cura; la otra se aplica sobre el curado o recibe `not_needed` (ejemplo E) |
| 9 | Cambia el Día del Clan entre la lectura y el lote | El día sale del `now` de la petición | Nada |
| 10 | Dos visitas a la vez al mismo Carogotchi | Clave primaria de `visits`; al repetir, ya existe | 200 `{}`; un solo `visit.made` |
| 11 | Juguete regalado mientras el dueño gasta el suyo | Incrementos relativos sobre la pila del dueño | Nada: se aplican los dos |
| 12 | El dueño manda a descansar (E05) a la vez que una Ayuda | `versionIs`; al repetir, `loadVisibleCarogotchi` ve `resting` | `not_found` |
| 13 | Medicina regalada a la vez que la tercera Ayuda | `versionIs` | Si gana la Ayuda, `not_sick` y la medicina no se gasta; si gana la medicina, la Ayuda se trata como normal |
| 14 | Ayuda a la vez que `hatch` | `versionIs` | Éxito sobre la cría, o `egg` si la Ayuda se juzgó antes |
| 15 | Renombrado de administración a la vez que una Ayuda | `versionIs` | Nada: se aplican los dos |
| 16 | Juguete o Emote a la vez que `rest` | No hay `versionIs`: el juguete va a la Mochila y el Emote se anota | Nada; se acepta (ver «Lo que queda») |
| 17 | Visita, juguete o Emote a la vez que retiran al dueño | `memberActive` del dueño | `not_found` |
| 18 | Dos usos con la fila de `daily_usage` aún sin crear | `ON CONFLICT` en D1; en la reserva, conflicto de clave primaria | Se repite y se aplica o da `daily_limit_reached` |
| 19 | Dos visitas a Carogotchis distintos con el contador en 19 | `usageBelow` (`visit`) | La segunda se repite, lee 20 y responde 200 sin guardar |

Tras 3 intentos fallidos, `conflict`, como en E02. La web ofrece repetir con el mismo `commandId`.

### Pantallas

Textos y aspecto son de `EXPERIENCE.md` y `DESIGN.md`; aquí, lo que condiciona el código.

- **Clan** (`apps/web/src/features/clan/`): 3.ª pestaña, en `tabsFor` de `entry.tsx` (D-E06-28), en el orden Casa, Mochila, Clan y Carodex (D-E06-29). Franja «Necesitan ayuda» (miniatura ×2 con la insignia de su bienestar, aunque duerma (D-E06-31), nombre y «de {dueño}»; vacía, «¡Todos están bien!»). Familias: la propia primero y desplegada; Familia → Miembros → Carogotchis; sin mascotas, avatares y «Aún sin Carogotchi». Tocar uno ajeno abre la Visita; uno propio lleva a Casa. Un Huevo se llama «Huevo».
- **Visita** (`features/visit/`): «Atrás», avatar, nombre y «de {dueño} – {Familia}»; pantalla de la mascota; «Ayudar» con «Ayudas de hoy» y sus cuadritos (llenos = quedan) y «Dar comida», «Limpiar» y «Animar» (solo cría y adulto); «Regalo» y «Emote» con los suyos (en un Huevo solo «Emote»: ni «Ayudar» ni «Regalo»). Sin teclas de cuidado. Al abrir desde Clan envía la visita; si falla, se ignora. Ante `not_found`, vuelve a Clan y lo relee. «Atrás» devuelve la lista con lo desplegado, la posición y el foco (D-E06-27); durante la Visita «Clan» sigue activa y tocarla vuelve a la lista (D-E06-35). Un `forbidden` o una lectura de otro `memberId` empiezan de nuevo con quien ha entrado (D-E06-12). Una respuesta que llega con la Visita ya cerrada no dice nada (D-E06-39).
- **Límite agotado:** el botón sigue visible, con luna y «Mañana», nombre accesible «Ayudar: dar comida, vuelve mañana» y al tocarlo, «Vuelve mañana», no el texto del tope de los 400 (D-E06-32).
- **Resultados** (`toast` y animación solo tras la respuesta): «{nombre} ha comido», «{nombre} está más limpio», «{nombre} se anima», «¡{nombre} ya está bien!», «Regalo enviado», «Emote enviado». Rechazos: «No tiene hambre», «Ya está limpio», «Ya está contento», «Está dormido», «Es un huevo», «Está sano», «Ya no te queda». Ante `conflict`, «Reintentar» repite con el mismo `commandId`. Si la pantalla mostraba enfermo y llega un `state_changed`, relee y, si ya está sano, «¡Ya está curado!».
- **Con una hoja abierta**, los motivos y mensajes se dicen dentro de ella; el resultado de lo enviado, en la página con la hoja ya cerrada (D-E06-25).
- **Doble toque:** la hoja de Emotes no admite toques durante sus primeros 400 ms (D-E06-34). Los cinco botones y la barra esperan 400 ms después de cada respuesta, fallo o 10 s sin respuesta (D-E06-56, 61 y 80), Clan y la barra al volver de una Visita (D-E06-95) e «Ir al Clan» de la Mochila al salir (D-E06-90). Una tecla mantenida cuenta como una sola pulsación (D-E06-96). «Regalo» y «Emote» siguen enteros sobre la barra al decir lo que ha pasado (D-E06-94).
- **Regalo:** `sheet` «Elige un regalo» con la Mochila propia (`GET /api/items`). Desactivados con motivo según la vista: comida según el sueño, `meters.food` y, además, que `interactions.help.kinds.feed` no sea `not_needed`, que es como la web ve el tope de D-E06-93 («No tiene hambre», «Está dormido»), y medicina según `wellbeing` («Está sano»); en un Huevo no hay hoja. Al elegir, diálogo «¿Regalar {la baya} a {nombre}?» con «Regalar» y «No», «No» enfocado. Sin Objetos, «No tienes nada que regalar». Ante `no_item`, se vuelve a leer la Mochila.
- **Mochila** (`features/backpack/`, 6.3): la ficha de un Objeto gana «Regalar», que no regala desde ahí: muestra «Visita a alguien para regalar» y el botón «Ir al Clan».
- **Emote:** `sheet` «Envía un emote» con los 6 iconos y nombres; un toque envía.
- **Lector de pantalla:** «Ayudar: dar comida, quedan 2 hoy»; la mascota, «{nombre}, cría de {dueño}, está malito».
- **Iconos:** mapas 16×16 en `DESIGN.md` con la leyenda de E03: `help-feed`, `help-clean`, `help-cheer`, `moon`, `gift`, `emote`, `emote-hola` (mano), `emote-corazon`, `emote-animo` (brazo), `emote-risa`, `emote-bien` (estrella) y `emote-te-echo-de-menos` (carta con corazón). Originales, en `apps/web/src/app/visit-icon-maps.ts` desde la 6.1, y aprobados por una persona en la hoja de contacto antes del primer push (D-E06-44).
- **Refresco:** Clan y Visita releen al recuperar el foco y cada 60 s con la pestaña visible, con `X-Refresh: auto`.

## Invariants and decisions

Rango de esta épica: AD-90 a AD-99.

### AD-90 – El módulo `social` y sus tablas

- **Binds:** 6.1 a 6.3, E07, E08
- **Prevents:** que las Interacciones se escriban desde `care` o que `social` toque tablas ajenas.
- **Rule:** `social` es dueño de `visits` y de los tipos de uso `help`, `gift`, `emote` y `visit` sobre `daily_usage`. Pide a `care` las sentencias sobre `carogotchis`, a `items` las de pilas, a `usage` la de uso, a `clan` la lista de Miembros y a `activity` los hechos.
- **Why:** propiedad de tablas de la columna. La Cita de E07 vive en su propio módulo, `friendship`.

### AD-91 – La Ayuda es `applyCare` con contexto «familiar»

- **Binds:** 6.2, 6.3, E07
- **Prevents:** un segundo motor de efectos, que la Ayuda cuente como cuidado del dueño o que un familiar duerma o despierte.
- **Rule:** `ctx.by = 'relative'` con `ctx.help` o `ctx.item`. Mismos efectos que el cuidado básico (dar comida +2 segmentos, limpiar +3, animar +2 sin Energía). `cheer` es una acción propia del contexto «familiar», sin coste ni exigencia de Energía y válida en un enfermo. Disponible sin Huevo, despierto y con la estadística por debajo de 5760, salvo en un enfermo, al que la Ayuda se acepta también por encima. Lo que hace un familiar nunca llena un medidor: la Ayuda sube como mucho hasta 5760 (D-E06-93). Los hechos son `interaction.help`, nunca `care.performed`.
- **Why:** AD-2, AD-4 y AD-8. Las reglas son las que el dueño ya entiende.

### AD-92 – Curación con ayuda ajena y contador

- **Binds:** 6.2, 6.3, `care`
- **Prevents:** un enfermo que solo su dueño pueda curar o un contador que sobreviva a una curación y cure demasiado pronto la siguiente vez.
- **Rule:** `sick_help_count` cuenta las Ayudas aceptadas con el Carogotchi `sick`, de una o varias personas y en uno o varios días. A las 3 se aplica «Curar» en el mismo comando. Toda salida de `sick` (tercera Ayuda, medicina o «Curar» del dueño) lo pone a 0 y todo guardado de `care` lo escribe. No hay ventana ni caducidad. Un familiar no puede usar «Curar».
- **Why:** un familiar puede rescatar sin el dueño (UJ-3) y sin medicina; con 3 Ayudas al día, una persona lo logra en un día.

### AD-93 – Regalos y propiedad de las pilas

- **Binds:** 6.3, E04
- **Prevents:** gastar la última unidad dos veces, Objetos duplicados o un Regalo que se pueda devolver.
- **Rule:** El gasto usa `items.spend` con `itemQuantityAtLeast` en el mismo lote que el efecto. Comida y medicina se aplican al instante; la comida exige Comida por debajo de 5760 también en un enfermo y no sube ninguna estadística por encima de 5760 (D-E06-93). Los juguetes suman a la pila del dueño con `grantStatements`. A un Huevo no se le regala nada. La medicina solo a un enfermo. Un Regalo no escribe `grants` ni `item.used`, no se devuelve ni se negocia y la web pide confirmación. `social` no escribe `item_stacks` directamente.
- **Why:** AD-62. Quien recibe no tiene que estar conectado y el Regalo es unidireccional.

### AD-94 – Límites diarios sobre `daily_usage`

- **Binds:** 6.2, 6.3, E07
- **Prevents:** superar un Límite con peticiones simultáneas, límites en el código o un rechazo que consuma.
- **Rule:** `limits.json` fija Ayuda 3 (compartidas), Regalo 1 y Emote 5 por Miembro y Día del Clan. El límite se comprueba al leer, después del motivo de juego (como el tope de E02) y se repite con `usageBelow` dentro del lote, que incrementa esa misma fila. Con el límite agotado, `daily_limit_reached` y nada se guarda. El tope de 400 de E02 no aplica a las Interacciones. La web muestra una fila de cuadritos compartida para la Ayuda y una por cada uno de Regalo y Emote. La Cita (1) la fija E07.
- **Why:** AD-6 e INV-8, con un Límite por tipo de Interacción del PRD y sin acaparar.

### AD-95 – «Necesitan ayuda» y lecturas del Clan sin escritura

- **Binds:** 6.1, E08, E10
- **Prevents:** que la lista dependa de que alguien haya abierto la mascota, que una lectura escriba o que crezca sin fin.
- **Rule:** `GET /api/clan` calcula con `advance` en memoria el bienestar de todo Carogotchi visible, con dos consultas (lista de Familias y Carogotchis, `LIMIT 500`) y sin escribir. La de Carogotchis parte de los Miembros activos y no lee los que descansan. `needHelp` son como mucho 20 de otros Miembros, enfermos primero y por nombre. Cuenta real: 40 Miembros × 3 en casa = 120 `advance`, unos 12 tramos cada uno como mucho.
- **Why:** AD-3 y AD-45. Sara debe ver el enfermo aunque nadie haya actuado.

### AD-96 – Qué se registra

- **Binds:** 6.1 a 6.3, E07, E08
- **Prevents:** nombres o texto libre en registros o hechos que el Muro y los OKR no puedan leer.
- **Rule:** `activity` guarda `visit.made` (`{}`), `interaction.help` (`{ kind }`), `interaction.gift` (`{ itemId, applied }`) e `interaction.emote` (`{ emoteId }`), con autor, dueño, las dos Familias y el Carogotchi; solo ids. `carogotchi.recovered` distingue `by` `owner`, `help` y `gift`. El registro de peticiones es el de E01: nunca cuerpos, nombres, `commandId` ni respuestas. No hay suceso de seguridad nuevo. `okr3CrossFamily` cuenta Ayudas y Regalos con Familias distintas y no Emotes ni visitas; E07 sumará las Citas.
- **Why:** AD-8, AD-16 y OKR-3.

### AD-97 – Presupuesto de CPU y de filas

- **Binds:** 6.1 a 6.3
- **Prevents:** rutas que no caben en el plan gratuito.
- **Rule:** Ninguna petición hace un número de consultas que crezca con los Miembros o el tiempo. El percentil 95 de CPU no pasa de 5 ms en `help`, `gift` y `emote`, con el límite duro de 10 ms; `GET /api/clan` se mide con 120 Carogotchis. Cifras estimadas sin medir (D1 cuenta filas de tabla y de índice).
- **Why:** AD-1 y AD-49.

| Comando | Filas escritas estimadas |
|---|---|
| Ayuda | Guardas 8, Carogotchi 1, uso 1 (2 el primero del día), `interaction.help` 7, recibo 3 y sesión 2 = 22 |
| Ayuda que cura | 29; cada transición pendiente, 7 más |
| Regalo de comida o medicina | Guardas 10, pila 1, Carogotchi 1, uso 1, hecho 7, recibo 3 y sesión 2 = 25; la medicina que cura, 32 |
| Regalo de juguete | Guardas 8, dos pilas 2 (3 si es nueva), uso 1, hecho 7, recibo 3 y sesión 2 = 23 o 24 |
| Emote | Guardas 6, uso 1, hecho 7, recibo 3 y sesión 2 = 19 |
| Visita anotada | Guardas 6, `visits` 2, uso 1 (2 el primero del día), hecho 7 y sesión 2 = unas 18; repetida o sobre el tope, 2 |
| `GET /api/clan` y ficha | 0 con `X-Refresh: auto`; 2 si renueva |

| Uso diario con 40 Miembros | Estimación | Límite |
|---|---|---|
| 3 Ayudas, 1 Regalo, 5 Emotes y 10 visitas nuevas por Miembro | Unas 370 filas por Miembro, unas 14 600 en total | 100 000 escritas, junto a las 22 000 de E02 y E04 |
| Filas leídas por `GET /api/clan` (40 Miembros y 120 Carogotchis) | Unas 500 | 5 millones: unas 10 000 lecturas al día |
| Peor caso de visitas: todos llegan al tope | 40 × 20 × 18 = 14 400 (la limpieza borra después cada fila) | 100 000 escritas |

### AD-98 – A quién se puede interactuar

- **Binds:** 6.1 a 6.3, E07
- **Prevents:** que una épica enseñe a quien descansa o está retirado, o que alguien se ayude a sí mismo.
- **Rule:** Cualquier Carogotchi visible de otro Miembro, de mi Familia o de otra; nunca los propios. A un Huevo solo visitar y Emotes. Solo las Interacciones con otra Familia cuentan para OKR-3. La visibilidad es la de `loadVisibleCarogotchi` y `listClanCarogotchis`.
- **Why:** AD-11 y AD-20; OKR-3 mide entre casas.

### AD-99 – Visitas acotadas y Emotes cerrados

- **Binds:** 6.1, 6.3, E08
- **Prevents:** un Muro lleno de visitas repetidas, visitas que agoten las escrituras y texto entre Miembros.
- **Rule:** Una visita se anota como mucho una vez por visitante, Carogotchi y Día del Clan y como mucho 20 por Miembro y día (`usageBelow` `visit`); por encima no se guarda ni se avisa. Las filas de más de 7 días las borra la limpieza semanal. Los Emotes son los seis de `emotes.json` y no cambian nada del Carogotchi.
- **Why:** INV-4, un Muro legible y el plan gratuito.

## Security and privacy

### Amenazas

| Amenaza | Defensa | Lo que queda |
|---|---|---|
| Cambiar un Carogotchi ajeno por otra vía | INV-7: política por acción y [prueba de recorrido](#prueba-de-recorrido-de-inv-7) | El renombrado de administración (AD-11) |
| Superar un Límite con peticiones a la vez | `usageBelow` sobre la fila que el lote escribe | – |
| Enviar efectos o cantidades | Petición estricta; el efecto sale del contenido | – |
| Usar el Objeto de otro | La pila sale de la sesión. En un dispositivo compartido donde ha entrado otro perfil, `memberId` no casa y se responde `forbidden` (D-E06-12) | La visita se anotaría a nombre de quien ha entrado; no gasta nada |
| Mensajes encubiertos | Solo seis `emoteId` cerrados; ningún campo de texto (INV-4) | Los nombres de 12 caracteres, moderables (AD-28) y el orden de los Emotes |
| Molestar con Emotes | 5 al día por Miembro | Hasta 200 al día en total; no hay bloqueo entre Miembros |
| Perfil extra para pasarse Objetos o ayudarse | Tope de 12 Miembros por Familia; 1 Regalo y 3 Ayudas al día por perfil | Un adulto con dos perfiles puede traspasar un juguete al día o curar al suyo; no hay dinero (INV-3) |
| Inflar OKR-3 | Solo Familias distintas y contramétrica de acaparamiento | La contramétrica avisa, no bloquea |
| Saber si alguien existe o está retirado | `not_found` uniforme y Familias del Clan solo con sesión | – |
| Llenar la escritura visitando a todos | Una fila por Carogotchi y día y 20 anotadas por Miembro y día | Como mucho unas 14 400 filas al día; las visitas repetidas o sobre el tope solo renuevan la sesión |
| Juguete o Emote a quien acaba de descansar o ser retirado | `memberActive`; la carrera con `rest` no tiene guarda | Se acepta: no cambia el Carogotchi y la pila se conserva (AD-20) |
| Petición desde otro sitio | `SameSite=Strict` y `Origin` en todo `POST` | – |

### Datos de menores

E06 no pide datos nuevos. La única comunicación entre Familias son los seis Emotes y los nombres ya existentes (R-E06-01). `activity` dice quién visitó, ayudó o regaló a quién, solo con ids. Esas filas no se pueden borrar (R-E02-02). `GET /api/clan` muestra nombre visible, avatar y Familia de cada Miembro, que ya ve todo el Clan (AD-11). Los nombres nunca salen en registros ni en `activity`; `command_receipts.response` contiene la vista con el nombre del Carogotchi y se borra a los 7 días. Un Regalo aplicado es irreversible y por eso se confirma (R-E06-02).

## Test strategy

| Capa | Dónde | Qué demuestra |
|---|---|---|
| Reglas | `packages/rules` | Ejemplos A a F y H; contador en 1, 2 y 3; el medidor lleno solo se acepta `sick`; `cheer` no gasta Energía; salir de `sick` por las tres vías pone el contador a 0; ejemplo H; el Regalo de comida desde 5760 es `not_needed` también enfermo y nada de lo que hace un familiar llena un medidor (D-E06-93); dormido y Huevo; `availableHelps`; con los resultados de E02 y E04 intactos |
| Contenido | `packages/content` | `limits.json`, `help` de `care.json` y `emotes.json` validan; los seis ids exactos |
| API | `apps/api/test/social/` (añadida a `vitest.config.ts`) | Política de las 6 rutas (sin sesión, propio, retirado, que descansa, PIN temporal, también administradores); recorrido de INV-7; límite exacto; reintento y doble entrega; carreras 1, 4, 5, 6, 7, 8, 10, 11, 12, 13 y 18 con el `Store` que intercala; «Necesitan ayuda» con un enfermo cuya transición nadie ha guardado (`TestClock`); D1 sin cambios tras las lecturas; una visita al día; el tope de 20 y la carrera 19; la sentencia de limpieza; el motivo de juego antes que el Límite y, con un objetivo válido, `daily_limit_reached`; un rechazo no toca `daily_usage` ni la pila; columnas de los hechos; `okr3CrossFamily` cuenta solo Familias distintas, ningún Emote, las de un Miembro retirado a mitad de semana y sin alarma con `total` menor que 5 |
| Migraciones | `apps/api/test/node/` (existente) | Numeración, solo añadir y `STRICT` |
| Navegador | `e2e/specs/clan.spec.ts`, `visit.spec.ts`, `gifts-emotes.spec.ts` y `visit-defects.spec.ts` | A 360×740, 320×480 y 1280×800 y con colores forzados (D-E06-26): pestaña, franja y despliegue; Visita; Ayudas, Regalo, Emote y Límite agotado; con estados sembrados |

**Prueba del límite (10 simultáneas).** El `runWithRetry` de 3 intentos hace que, si las 10 comparten Carogotchi, cada ronda gane una sola por `versionIs` y las 7 que pierden tres veces reciban `conflict` (simulado el 2026-12-27: 3 aceptadas, 7 `conflict`). La prueba principal usa **10 Carogotchis distintos** que aceptan la Ayuda, así solo decide `usageBelow`: **exactamente 3 respuestas 200 y 7 `daily_limit_reached`**, `daily_usage.count = 3` y 3 Carogotchis cambiados. Una segunda prueba sobre el mismo Carogotchi enfermo exige exactamente 3 aceptadas y el resto `daily_limit_reached`, `conflict` o el motivo de juego (D-E06-66); repetir cada `conflict` con su `commandId` da `daily_limit_reached` o el motivo de juego (`not_needed`, porque ya está curado y su estadística está en el tope) y la prueba acepta cualquiera de los dos. La web ofrece «Reintentar» con el mismo `commandId`. Para Emotes, sin `versionIs`, 10 sobre uno solo dan exactamente 5 y 5. Estos recuentos exactos son propios de D1, que ejecuta los lotes en serie ([Portability](#portability)). El segundo Regalo del día se prueba con un Objeto con existencias sobre un objetivo válido (una `baya` con Comida por debajo de 5 segmentos).

### Prueba de recorrido de INV-7

En `apps/api/test/social/inv7.test.ts`: toma las rutas `POST` registradas (`registeredRoutes`) y una tabla con el cuerpo de ejemplo del contrato de cada una; una ruta nueva sin fila hace fallar la prueba. Siembra un Carogotchi víctima con todo «listo» (estadísticas bajas, enfermo, huevo eclosionable o cría lista, según la ruta) y llama a cada ruta con un `:id` del tipo que espera (Carogotchi, Miembro, Familia o concesión, como `POST /api/eggs/{id}/claim`) que pertenece a otro Miembro, desde cuatro actores: Miembro de otra Familia, Miembro de la misma, Administrador de Familia del dueño y Administrador del Clan. Antes y después compara `SELECT *` de la fila del Carogotchi y, para el Regalo de juguete (que no lo cambia), la pila del dueño. Lista blanca cerrada: `carogotchi.help`, `carogotchi.gift`, `carogotchi.date` (entrada futura que añade E07), `rename` de administración (solo `name` y `version`), retirada y reactivación (solo congelan o desplazan, AD-20). El resto, incluidas `visit` y `emote`, deja la fila idéntica. Como control, cada comando del dueño rechazado a otros se ejecuta después por el dueño y sí cambia la fila, para que la prueba no pase en vacío.

### Pruebas `@ci`

Las dos primeras van en el navegador con la etiqueta. Las dos últimas son respuestas de la API y se prueban en `apps/api/test/social/`, que corre igual en cada pull request (D-E06-33). El conjunto `@ci` pasa de 66 a 68 ejecuciones.

| Prueba | Dónde | Criterio del README |
|---|---|---|
| Un familiar de otra Familia ayuda tres veces a un enfermo y lo recupera sin que el dueño esté conectado | Navegador, 6.2 | Camino feliz de un recorrido (UJ-3) y comprobación del PRD |
| Regalar una medicina cura y gasta el Objeto | Navegador, 6.3 | Camino feliz de un recorrido |
| Con el Límite agotado la API responde `daily_limit_reached` y nada cambia | API, 6.2 | Regresión de INV-8 |
| Ayudar al Carogotchi propio o al de un retirado se rechaza | API, 6.2 | Regresión de acceso |

La primera siembra al enfermo en 0/0/0/0 y no abre sesión del dueño. Sin etiqueta: textos, 320 px, movimiento reducido, hojas, dos pestañas y sin conexión.

### Lo que no se puede comprobar en local

| Qué | Quién y dónde |
|---|---|
| Dos móviles de Familias distintas: uno ayuda y el dueño ve el estado nuevo | Persona en `preview` (6.2) |
| Lotes simultáneos en un D1 desplegado | D1 local es un solo proceso |
| `ALTER TABLE … ADD COLUMN … CHECK` por `wrangler d1 migrations apply` remoto | Primer despliegue en `preview` |
| CPU de `GET /api/clan` y filas reales (AD-97) | Panel de Cloudflare en `production` |
| Que 3 Ayudas, 1 Regalo y 5 Emotes resulten bien | Personas, en las primeras semanas |

## Portability

Qué cambia en la reserva de AWS (AD-21 y AD-22). `packages/*`, `http` y los contratos no cambian. E06 no añade guardas.

| Costura | En D1 | En AWS |
|---|---|---|
| `usageBelow` para `help`, `gift`, `emote` | Inserción en `batch_guard` y `ON CONFLICT` | La escritura de la fila de uso detecta el conflicto |
| `itemQuantityAtLeast` | Como E04 | Como E04 |
| `memberActive` del actor y del dueño | Inserción en `batch_guard` | `SELECT … FOR UPDATE` |
| Visita única | Clave primaria y `UNIQUE constraint failed` | Clave primaria; el error se traduce al reintentable |
| Límite con peticiones simultáneas del mismo Miembro | Lotes en serie: se aceptan exactamente los que caben | Todas chocan en la fila de uso y, con 3 intentos, pueden aceptarse menos que el Límite y el resto recibir `conflict`; el Límite nunca se supera. La prueba de recuento exacto es propia de D1 |
| `sick_help_count` | `ALTER TABLE … ADD` con `CHECK` de columna | El esquema traducido declara la columna |
| Consultas del Clan y `okr3CrossFamily` | `JOIN`, `GROUP BY` con agregados explícitos | Iguales |

El SQL evita `rowid`, fechas y JSON en SQL. `advance` del Clan usa el mismo código.

## Spine impact and deferred

**Enmiendas a la columna**, aplicadas el 2026-12-30:

| Dónde | Qué |
|---|---|
| AD-2 | `applyCare` admite `ctx.by = 'relative'` con `ctx.help` o `ctx.item`; `CareState` gana `sickHelpCount`; `cheer` es una acción del contexto «familiar»; `rules` exporta `availableHelps` |
| AD-6 | `usage_type` `help`, `gift`, `emote` y `visit`; el Límite de Interacción se comprueba después del motivo de juego, como el tope; el tope de 400 no les aplica |
| AD-7 | Un Regalo de juguete transfiere una pila y no crea fila en `grants` |
| AD-8, catálogo | `payload` de `visit.made` e `interaction.*`; `recovered` con `by` `owner`, `help` o `gift`; autor en `recovered` ajeno |
| AD-18 y AD-45 | `Mini` es un resumen con `version` |
| AD-20 y AD-46 | `care` expone `listClanCarogotchis` con los filtros de retirados y descanso |
| Diseño de E02 y E04 | Todo guardado de `care` escribe `sick_help_count` |
| Contract index | «Interacciones y Límites diarios»: `packages/contracts/src/interactions.ts`, `clan-view.ts`, `packages/content/src/limits.json` y `emotes.json` y este `contract.yaml` |
| Explicitly deferred decisions y Open questions | Cerradas OQ-6, OQ-8 y el efecto de la Ayuda y la medicina (AD-91 a AD-94) |
| EXPERIENCE | UXQ-3 y UXQ-4 cerradas; A-UX-5 y A-UX-6 confirmadas; cuadritos compartidos de Ayuda, no por botón; «Regalar» en la ficha de la Mochila lleva al Clan |

**Aplazado**

| Qué | Épica |
|---|---|
| Cita, Amistad, `limits.date`, `interaction.date` en `okr3CrossFamily` | E07 |
| Muro, «Mientras no estabas» y responder con Emote; leen `visit.made` e `interaction.*` | E08 |
| Avisar en directo al dueño de una Ayuda | E10 |
| Pintar `okr3` en «Cómo va el clan» | Ninguna prevista |

## Open questions

> **Aprobadas por el responsable de producto el 2026-12-31.** Todas las decisiones D-E06-n marcadas en este documento como pendientes de revisión del responsable de producto quedaron aprobadas ese día, tal como está construido. Las marcas de cada línea se conservan como registro de quién tomó cada decisión.

Ninguna abierta. Las decisiones D-E06-12 a D-E06-45, tomadas el 2026-12-30 antes de construir, y D-E06-46 a D-E06-96, tomadas al construir, están en la [épica](../epic-visitar-y-ayudar.md). D-E06-93 revisa D-E06-03 y D-E06-11.

Decisiones tomadas por el orquestador y pendientes de revisión del responsable de producto, con sus alternativas en la [épica](../epic-visitar-y-ayudar.md): D-E06-01 (Límites diarios), D-E06-02 (curación con ayuda ajena), D-E06-03 (efecto de la Ayuda), D-E06-04 (Regalos), D-E06-05 (Emotes), D-E06-06 (a quién), D-E06-07 (cómo se anota una visita), D-E06-08 (un rechazo no gasta), D-E06-09 (cuadritos), D-E06-10 (tope de visitas), D-E06-11 (comida regalada con sitio en el medidor) y las de riesgo R-E06-01 (menores y contacto entre casas) y R-E06-02 (Regalo irreversible).

## Assumptions

- **A-E06-1 – Orden de las negativas:** el de E02 y E04: contenido, unidades (así el segundo dispositivo que regala la última unidad recibe `no_item`), motivo de juego y Límite.
- **A-E06-2 – Juguete a un Huevo:** se rechaza con `egg`; a un Huevo solo se le visita y se le envían Emotes.
- **A-E06-3 – Regalo de comida y contador:** no suma Ayudas y no cura.
- **A-E06-4 – `action` de un familiar:** `cheer` es una acción propia; el resto usa la de E02 equivalente.
- **A-E06-5 – `availableHelps`:** la añade 6.1 en `rules` porque su ficha ya devuelve `help.kinds`.
- **A-E06-6 – Orden de `needHelp`:** «por nombre» es el del Carogotchi, con `localeCompare` en `es` y desempate por `id`.
- **A-E06-7 – Familias vacías:** `families` incluye las que no tienen Miembros activos y los Carogotchis propios aparecen en la suya.
- **A-E06-8 – `version` de `Mini`:** es la de la fila leída, sin las transiciones pendientes, como en la vista de E02.
- **A-E06-9 – Sin `item.used` ni `grants`:** un Regalo registra solo `interaction.gift` (y `recovered`).
- **A-E06-10 – Autor de `recovered` ajeno:** quien actúa.
- **A-E06-11 – `used` aproximado:** bajo concurrencia del mismo Miembro la respuesta puede quedarse corta.
- **A-E06-12 – Objetos retirados del contenido:** `validation_failed`, aunque quede pila.
- **A-E06-13 – `visited_at`:** solo sirve a la limpieza; el tope y la visita única salen de `clan_day`.
- **A-E06-14 – Coste:** filas, CPU y límite de consultas por invocación son estimaciones sin medir.
