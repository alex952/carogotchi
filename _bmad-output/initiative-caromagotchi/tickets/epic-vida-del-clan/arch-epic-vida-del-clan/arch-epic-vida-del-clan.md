---
title: "Vida del clan – Diseño técnico"
template: arch-epic
label: "Epic Technical Design"
version: 1.0.0
category: delivery
status: final
created: "2026-12-27"
updated: "2026-12-27"
sources:
  - ../epic-vida-del-clan.md
  - ../tickets/story-el-muro-cuenta-lo-que-pasa-en-la-familia-y-en-el-clan.md
  - ../tickets/story-quien-vuelve-ve-lo-que-paso-mientras-no-estaba.md
  - ../tickets/story-el-ranking-amistoso-anima-a-todas-las-familias.md
  - ../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md
  - ../../../prd-caromagotchi/prd-caromagotchi.md
  - ../../../ux-system-caromagotchi/EXPERIENCE.md
companions:
  - contract.yaml
---

# Vida del clan – Diseño técnico

## Table of Contents

- [Context and inherited spine](#context-and-inherited-spine) – qué se hereda y qué decide este documento
- [Codebase grounding](#codebase-grounding) – las costuras de las que se parte
- [Story seam contracts](#story-seam-contracts) – rutas, reglas, permisos, reparto por historia y pruebas
- [Data schema and migrations](#data-schema-and-migrations) – la marca de visto, los índices y las consultas
- [Reglas del Muro, del regreso y del ranking](#reglas-del-muro-del-regreso-y-del-ranking) – funciones puras y ejemplos
- [Component and state flows](#component-and-state-flows) – orden de una petición, pantallas, lotes y carreras
- [Invariants and decisions](#invariants-and-decisions) – AD-110 a AD-116
- [Security and privacy](#security-and-privacy) – amenazas, registros y datos de menores
- [Test strategy](#test-strategy) – qué prueba cada capa y qué no se puede probar en local
- [Portability](#portability) – qué cambia en la reserva de AWS
- [Spine impact and deferred](#spine-impact-and-deferred) – enmiendas a la columna y dependencias
- [Open questions](#open-questions) – decisiones pendientes de revisión
- [Assumptions](#assumptions) – lo que nadie había fijado

## Context and inherited spine

Este documento fija lo que comparten las historias 8.1 a 8.3 de [E08](../epic-vida-del-clan.md). La forma exacta de cada petición y respuesta está en [contract.yaml](./contract.yaml); aquí van las reglas que un esquema no expresa.

| Historia | Qué entrega | Tras |
|---|---|---|
| 8.1 – El Muro cuenta lo que pasa en la Familia y en el Clan | Ruta del Muro, cursor, transiciones pendientes, índices y pestaña Muro con «Familia» y «Clan» | 6.3 |
| 8.2 – Quien vuelve ve lo que pasó mientras no estaba | Marca de visto y su valor inicial, dos rutas, paso antes de Casa y «Responder» | 8.1 |
| 8.3 – El ranking amistoso anima a todas las Familias | Ruta del ranking, fórmula, índice y segmento «Ranking» | 8.1 |

- **Capacidad:** vida del clan (CAP-6).
- **OKR:** OKR-1 (el ranking cuenta días jugados con los mismos hechos) y OKR-3 (el Muro y «Responder» llevan a la Visita y a las Interacciones).
- **Invariantes:** INV-1, INV-4, INV-6 (el Muro guarda ids y resuelve nombres al leer, sin datos nuevos) e INV-10.
- **Se construye sobre:** [E02](../../epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md) (`activity`, `advance`, Día del Clan, visibilidad y `metrics`) y [E06](../../epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md) (Interacciones, Visita, Emote, `Mini` y la lectura del Clan). Muestra los hechos de E05 y E07 cuando existan; no depende de ellas.

| Decisión heredada de la [columna](../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md) | Qué obliga aquí |
|---|---|
| Decaimiento perezoso (AD-3) | Ningún `GET` escribe; el Muro une las transiciones pendientes con las guardadas por id determinista |
| Actividad que solo crece (AD-8, AD-40) | E08 solo lee `activity`. El Muro ordena por `occurred_at` e `id`; «Mientras no estabas», por `seq` |
| Un solo Día del Clan (AD-9) | El servidor calcula todos los días; ningún SQL ni el navegador aplican zona horaria |
| Autorización única (AD-11) | Cuatro acciones nuevas en `policy.ts`, denegadas por defecto |
| Datos mínimos (AD-16) | Ningún dato personal nuevo; la marca de visto es un número |
| Retirada reversible (AD-20) | Las entradas de un retirado siguen; no es visitable; no puntúa |
| Portabilidad (AD-22) | Sin comparación de tuplas, funciones de fecha o JSON en SQL ni `MAX` escalar |
| Respuestas tolerantes (AD-44) y vista (AD-45, AD-46) | La web ignora claves y tipos que no conoce; la visibilidad la decide `care` |

## Codebase grounding

Leído en este worktree el 2026-12-27. E02 a E06 no están construidas: de ellas se cita su diseño.

| Costura | Qué hace hoy | Qué amplía esta épica |
|---|---|---|
| `apps/api/src/store/store.ts` | `query`, `commitBatch({ guards, statements })`, guarda `memberActive` | Nada: ni guardas ni hechos nuevos |
| `apps/api/src/platform/cloudflare/d1-store.ts` | Traduce guardas a `batch_guard`; `memberActive` exige `status = 'active'` | Nada |
| `apps/api/src/http/pipeline.ts` | Valida el cuerpo antes del reloj; los `GET` no reintentan y renuevan la sesión salvo con `X-Refresh: auto` | Usa la validación de la consulta de un `GET` que añade la historia 2.6 |
| `apps/api/src/http/policy.ts` | Objeto `rules`; `withSession` niega sin sesión y con PIN temporal | Cuatro acciones con `withSession`; ninguna fábrica nueva |
| `packages/contracts/src/auth.ts` | `meSchema` lleva `clanName` | El Muro del Clan se titula con él; `Me` no cambia |
| `packages/contracts/src/errors.ts` | Todos los códigos | Sin códigos nuevos |
| `apps/api/test/node/sql-and-migrations.test.ts` | Numeración sin huecos; cada archivo solo estructura o solo datos; `STRICT`; prohíbe funciones de fecha y JSON | Las cuatro migraciones y las consultas la cumplen |
| `apps/api/vitest.config.ts` | Enumera las carpetas de pruebas una a una | Carpeta `wall` |
| `apps/web/src/features/entry/entry.tsx` | Máquina de pasos; llega a `home` tras el PIN o con sesión abierta | «Mientras no estabas» antes de Casa |
| `apps/web/src/app/api-client.ts`, `use-return.ts` | `apiGet`, `apiRefresh`, `apiPost`; aviso al volver a la página | Se reutilizan |
| Diseño de E02: `care`, `activity` y `grants` | `advance`, `transitionId`, `clanDay`, `startOfClanDay`, índices `activity_occurred`, `activity_owner_seq` y `grants_member` | Lecturas nuevas y tres índices sobre `activity` |
| Diseño de E06: `care`, `clan`, `usage` y `social` | `listVisibleCarogotchis(store, now)` devuelve `{ ownerId, mini, pendingTransitions }`; `Mini` lleva `version`; `social` exporta `needHelp`; `listRoster` devuelve las Familias con sus Miembros activos; `dailyUsage`; ruta `emote` | `listPendingSick` (misma consulta y filtro, 8.1) y `readWallCarogotchis` (8.1); reutilización de `listVisibleCarogotchis`, `listRoster`, `dailyUsage` y la hoja de Emotes |
| Diseño de E05 | `resting` en `carogotchis`; quien descansa no se ve | Lo aplica `care`; E08 no filtra por su cuenta |

## Story seam contracts

### Rutas

| Ruta | Acción | Quién | `commandId` | Historia |
|---|---|---|---|---|
| `GET /api/wall?scope=family\|clan&cursor=…` | `wall.read` | Sesión | – | 8.1 |
| `GET /api/while-away` | `whileAway.read` | Sesión | – | 8.2 |
| `POST /api/while-away/seen` | `whileAway.markSeen` | Sesión | No | 8.2 |
| `GET /api/ranking` | `ranking.read` | Sesión | – | 8.3 |

Los esquemas van en `packages/contracts/src/wall.ts`, ruta canónica de la columna, también los del regreso y el ranking.

### Reglas que el esquema no expresa

**Muro**

- **Tipos:** solo `visit.made`, `interaction.help`, `interaction.gift`, `interaction.date`, `interaction.emote`, `carogotchi.hatched`, `carogotchi.evolved`, `egg.granted` y `carogotchi.became_sick`. La lista va en la consulta, así que un tipo desconocido o nuevo se ignora y los de una épica sin construir simplemente no existen.
- **Ámbito:** `family` es el de los hechos cuyo `actor_family_id` u `owner_family_id` es la Familia de la sesión. No se acepta un id de Familia. `clan` son todos.
- **Página:** 20 entradas, `occurred_at` descendente y, a igualdad, `id` descendente. `nextCursor` es `null` cuando no queda ninguna.
- **Respuesta:** `{ serverNow, today, entries, nextCursor }`. `today` es `clanDay(serverNow)` y cada entrada lleva su `clanDay`, sin `occurredAt`: ninguna hora sale del servidor y la web no calcula zonas horarias (R-E08-01). Queda el instante en milisegundos dentro del id determinista de «ha enfermado»: no se muestra ni se convierte en hora, pero se puede leer en la respuesta y se acepta.
- **Nombres:** `displayName`, `avatarId`, `name`, `speciesId` y `stage` son los de ahora, no los del día del hecho. Un Huevo sin nombre lleva `name: null` y la web escribe «un huevo».
- **`visitable`:** cierto solo si `carogotchi` existe, no es del actor y `care` lo da como visible (dueño activo y no descansa). Las entradas sobre quien no es visitable siguen con su nombre y dibujo.
- **Consulta:** `scope` es obligatorio. Un `scope` distinto, un `cursor` no válido o una clave de más responden `validation_failed` con `details.fields` (`["scope"]`, `["cursor"]` o la clave).
- **Cursor:** es el `id` de la última entrada servida. Uno con la forma `carogotchi.became_sick:{uuid}:{ms}` se analiza directamente y `ms` debe ser un entero seguro; cualquier otro se busca por la clave primaria de `activity` para saber su `occurred_at`; si no existe, `validation_failed` con `["cursor"]`. La comprobación está en el manejador (el esquema solo acota el texto a 100 caracteres) y añade una consulta en las páginas siguientes.
- **Carga útil ilegible:** si el `payload` de un hecho no cumple el esquema tolerante de su tipo, la entrada va con `detail: {}`; nunca `internal`.

Qué lleva cada entrada:

| `type` | `actor` | `carogotchi` | `other` | `owner` | `detail` |
|---|---|---|---|---|---|
| `visit.made` | Quien visita | El visitado | `null` | Dueño | `{}` |
| `interaction.help` | Quien ayuda | El ayudado | `null` | Dueño | `{ kind }` |
| `interaction.gift` | Quien regala | El regalado | `null` | Dueño | `{ itemId }` |
| `interaction.emote` | Quien saluda | El saludado | `null` | Dueño | `{ emoteId }` |
| `interaction.date` | Quien propone | El visitado | El de quien propone | Dueño del visitado | `{ level }` |
| `carogotchi.hatched` | El dueño | El nacido | `null` | Dueño | `{ origin }` |
| `carogotchi.evolved` | El dueño | El crecido | `null` | Dueño | `{}` |
| `egg.granted` | El dueño; en uno de amistad, el otro dueño | El Huevo en una adopción; `null` si está pendiente | `null` | Quien lo recibe | `{ origin, speciesId }` |
| `carogotchi.became_sick` | `null` | El enfermo | `null` | Dueño | `{}` |

En `egg.granted` de amistad, `carogotchi` y `other` van a `null` aunque el `payload` lleve ids. `detail.speciesId` sale del `payload` y sirve para dibujar el huevo de una concesión que aún no es un Carogotchi.

**Mientras no estabas**

- **Hechos:** `seq` mayor que la marca, `owner_member_id` igual al actor, `actor_member_id` distinto y tipo `visit.made`, `interaction.*` o `egg.granted` con `origin = 'friendship'`. Como mucho 200, en orden de `seq` ascendente: si hay más, los siguientes salen la próxima vez y ninguno se pierde.
- **`upToSeq`:** el `seq` más alto de los leídos o, sin ninguno, la marca actual.
- **`today` y `nextDayAt`:** `today` es `clanDay(serverNow)` y `nextDayAt`, `startOfClanDay` del día siguiente, para que la web sepa sin zonas horarias que el Día del Clan ha cambiado.
- **`people`:** un elemento por autor de `visit.made` e `interaction.*` (los huevos no crean fila), con `counts` de `visit`, `help`, `gift`, `date` y `emote` y el `clanDay` de su hecho más reciente. Orden por el `seq` más alto de cada autor, descendente. Se corta en 5 y `more` es cierto si había más.
- **`replyTo`:** el `other_carogotchi_id` de la Cita más reciente de esa persona, si sigue visible; si no, su primer Carogotchi visible en casa (`created_at`, `id`); si no tiene, `null`. Un autor retirado no tiene ninguno visible.
- **`dates`:** las 5 `interaction.date` leídas de mayor `seq`, en orden de `seq`: `own` es `carogotchi_id`, `other` es `other_carogotchi_id`, `level` sale del `payload` y `clanDay` del hecho. Si alguno de los dos no está visible, se omite antes de cortar en 5.
- **`eggs`:** las concesiones `pending` de tipo `egg` del actor se leen de una vez por `member_id` (índice `grants_member`) y se cruzan en código con las claves `friendship:{friendshipId}:{milestone}:{memberId}` de los `egg.granted` leídos: `{ grantId, speciesId, own, other }`. `own` y `other` son `Mini` o `null`. El Huevo de quien propuso la Cita puede volver a salir mientras siga `pending`: se acepta.
- **`carogotchis`:** mis Carogotchis de casa como están ahora (`advance`), cada uno un `Mini` (con `version`) más `gifted`, cierto si entre los hechos leídos hay un `interaction.gift` sobre él.
- **`emotesLeft`:** el máximo de Emotes (5) menos el uso `emote` del actor en `daily_usage` hoy (`dailyUsage` de E06), nunca menos de 0.
- **Vacío:** `people` y `eggs` vacíos: la web no muestra la pantalla ni marca.
- **Marcar:** `{ upToSeq }`, 200 `{}`. Si `upToSeq` es mayor que el último `seq` de `activity` (0 sin filas), `validation_failed` con `["upToSeq"]`. Sin recibo y sin contar para el tope diario: repetir no cambia nada.

**Ranking**

- **Semana:** lunes a domingo del Día del Clan que contiene `clanDay(serverNow)`; `daysElapsed` de 1 a 7 contando hoy.
- **Días jugados:** pares distintos (Miembro activo, `clan_day` transcurrido) con al menos un `care.performed`, `interaction.help`, `interaction.gift`, `interaction.emote` o `interaction.date` de ese autor: los de `okr1ActiveFamilies`. Ni visitas ni «Arriba» (no registra hecho).
- **Puntuación:** `score = 5 × floor((40 × memberDays + activos × daysElapsed) / (2 × activos × daysElapsed))`, con `activos` el número de Miembros activos: el porcentaje `100 × memberDays / (activos × daysElapsed)` redondeado al múltiplo de 5 más cercano, con las mitades hacia arriba, en aritmética entera. Solo sale la cifra redondeada.
- **Familias:** las que tienen algún Miembro activo, por `score` (redondeado) descendente y, a igualdad, por `name_key` e `id` (`listRoster` devuelve también `name_key`). Los empates comparten posición y la siguiente no se salta.
- **Cuándo se lee:** al abrir el segmento y al recuperar el foco, nunca cada 60 s. Vive en `metrics`.

### Matriz de permisos

Ningún rol añade permisos.

| Acción | Sin sesión | PIN temporal | Miembro | Administrador de Familia | Administrador del Clan |
|---|---|---|---|---|---|
| `wall.read` (`scope=family`) | `unauthenticated` | `forbidden` | Sí, la Familia de su sesión | Igual | Igual |
| `wall.read` (`scope=clan`) | `unauthenticated` | `forbidden` | Sí | Igual | Igual |
| `whileAway.read` | `unauthenticated` | `forbidden` | Sí, solo lo suyo | Igual | Igual |
| `whileAway.markSeen` | `unauthenticated` | `forbidden` | Sí, solo su marca | Igual | Igual |
| `ranking.read` | `unauthenticated` | `forbidden` | Sí | Igual | Igual |

Un Miembro retirado no tiene sesión: `unauthenticated`. Ninguna ruta tiene `{id}` ni `loadResource`. El `POST` exige además `Origin` igual a `PUBLIC_ORIGIN` (`forbidden`).

### Reparto por historia

El paso 0 se confirma antes de abrir las pistas. Las rutas de paso 0 quedan registradas con su `action` y responden `internal` hasta tener lógica.

| Historia | Migración | Esquemas | Paso 0 |
|---|---|---|---|
| 8.1 | `0015_activity_wall_indexes.sql` (solo los dos índices) | `wall.ts`: `wallQuerySchema`, `wallEntrySchema`, `wallResponseSchema` y `dayLabel` | Migración, esquemas, ruta y acción `wall.read`, firmas de `readWall`, `listPendingSick` y `readWallCarogotchis`, ejemplo en `test/support/examples.ts`, carpeta `wall` en `apps/api/vitest.config.ts` y etiquetas en `e2e/support/labels.ts` |
| 8.2 | `0016_activity_seen.sql` (estructura) y `0017_activity_seen_start.sql` (datos) | `wall.ts`: `whileAwayResponseSchema`, `markSeenRequestSchema` | Migraciones, esquemas, 2 rutas y 2 acciones, firmas de `summariseWhileAway`, `markSeen` y la lectura de concesiones `pending` por `member_id`, `activity_seen` en los dos soportes de vaciado (antes de `members`) |
| 8.3 | `0018_activity_actor_day.sql` (solo el índice) | `wall.ts`: `rankingResponseSchema` | Migración, ruta y acción `ranking.read`, firmas de `weekOf`, `rankFamilies` y `readRanking` en `metrics` |

La carpeta `wall` la añade 8.1 y la reutilizan 8.2 y 8.3. Los números de migración son orientativos: una prueba exige numeración sin huecos y cada archivo toma el siguiente libre al fusionarse (AD-19). Son cuatro archivos porque cada historia trae los suyos, una migración aplicada no se edita y la prueba exige separar estructura de datos.

### Costuras de prueba

| Necesidad | Cómo |
|---|---|
| Controlar el tiempo | `TestClock` de E01 |
| Sembrar hechos, incluidos los de E05 y E07 | SQL directo sobre `activity` con `seq` propio y creciente; también en D1 para el navegador |
| Guardar una transición pendiente entre dos páginas | Leer la página 1, enviar un cuidado del dueño y leer la página 2 |
| Intercalar entre las dos lecturas de una petición | El `Store` de prueba de E01 con una función antes de la consulta de `activity` |
| Probar las funciones puras | Llamadas directas, sin plataforma |

## Data schema and migrations

Comprobado con SQLite el 2026-12-27 sobre las migraciones `0001` a `0003`, un sustituto de `member_retirements` y las de E02: el SQL se aplica y cada consulta usa su índice (el ranking recorre `members` y busca en `activity_actor_day`).

```mermaid
erDiagram
    MEMBERS ||--o| ACTIVITY_SEEN : marca
    MEMBERS |o--o{ ACTIVITY : genera
    FAMILIES |o--o{ ACTIVITY : agrupa
    CAROGOTCHIS |o--o{ ACTIVITY : protagoniza
    ACTIVITY_SEEN {
        text member_id PK
        integer last_seen_seq
        integer updated_at
    }
```

**Índices del Muro** (historia 8.1):

```sql
CREATE INDEX activity_owner_family ON activity (owner_family_id, occurred_at, id);
CREATE INDEX activity_actor_family ON activity (actor_family_id, occurred_at, id);
```

**`0016_activity_seen.sql`** (historia 8.2, estructura):

```sql
CREATE TABLE activity_seen (
  member_id TEXT NOT NULL PRIMARY KEY REFERENCES members (id),
  last_seen_seq INTEGER NOT NULL CHECK (last_seen_seq >= 0),
  updated_at INTEGER NOT NULL
) STRICT;
```

**`0017_activity_seen_start.sql`** (historia 8.2, solo datos): quien ya jugaba empieza con la marca al día. `updated_at` 0 significa «nunca marcado por la persona». `WHERE 1 = 1` es necesario: sin un `WHERE`, SQLite no puede distinguir el `ON CONFLICT` de un `INSERT … SELECT`. Un Miembro dado de alta después no tiene fila y vale 0.

```sql
INSERT INTO activity_seen (member_id, last_seen_seq, updated_at)
SELECT id, (SELECT COALESCE(MAX(seq), 0) FROM activity), 0 FROM members WHERE 1 = 1
ON CONFLICT (member_id) DO NOTHING;
```

**`0018_activity_actor_day.sql`** (historia 8.3):

```sql
CREATE INDEX activity_actor_day ON activity (actor_member_id, clan_day, type);
```

Crear índices sobre `activity` está permitido: los disparadores solo bloquean `UPDATE` y `DELETE`. Cada migración de índices escribe una entrada por fila existente y por índice. La tabla es del módulo `activity`. Sin fila, la marca vale 0.

| Índice | Para qué |
|---|---|
| `activity_occurred` (E02) | Muro del Clan |
| `activity_owner_family`, `activity_actor_family` | Las dos mitades del Muro de la Familia |
| `activity_owner_seq` (E02) | «Mientras no estabas» |
| `activity_actor_day` (8.3) | Ranking |
| `grants_member` (E02) | Huevos `pending` del regreso |
| Clave primaria de `activity_seen` | Leer y avanzar la marca |

No se crean más índices. Nada se limpia: la marca es una fila por Miembro.

### Consultas

**Cursor** (solo si no es un id de «ha enfermado»):

```sql
SELECT occurred_at FROM activity WHERE id = ?;
```

**Muro del Clan.** `:cursor` es la condición de abajo y falta en la primera página. La cota `occurred_at <= ?` es redundante: deja que SQLite entre por el índice.

```sql
SELECT a.id, a.type, a.actor_member_id, a.carogotchi_id, a.other_carogotchi_id,
       a.owner_member_id, a.origin, a.clan_day, a.occurred_at, a.payload
FROM activity a
WHERE a.type IN ('visit.made', 'interaction.help', 'interaction.gift', 'interaction.date',
                 'interaction.emote', 'carogotchi.hatched', 'carogotchi.evolved',
                 'egg.granted', 'carogotchi.became_sick')
  AND a.occurred_at <= ?                                              -- :cursor
  AND (a.occurred_at < ? OR (a.occurred_at = ? AND a.id < ?))         -- :cursor
ORDER BY a.occurred_at DESC, a.id DESC
LIMIT 21;
```

**Muro de la Familia.** Dos veces la misma consulta, una con `a.owner_family_id = ?` delante y otra con `a.actor_family_id = ?`; el código las une y elimina duplicados por `id`. Un `OR` entre las dos columnas obligaría a leer toda la historia de la Familia y ordenarla.

**Mientras no estabas:**

```sql
SELECT a.seq, a.id, a.type, a.actor_member_id, a.carogotchi_id, a.other_carogotchi_id,
       a.origin, a.occurred_at, a.payload
FROM activity a
WHERE a.owner_member_id = ? AND a.seq > ? AND a.actor_member_id <> ?
  AND (a.type IN ('visit.made', 'interaction.help', 'interaction.gift',
                  'interaction.date', 'interaction.emote')
       OR (a.type = 'egg.granted' AND a.origin = 'friendship'))
ORDER BY a.seq
LIMIT 200;
```

**Marcar** (un lote con `memberActive` del actor):

```sql
INSERT INTO activity_seen (member_id, last_seen_seq, updated_at) VALUES (?, 0, ?)
  ON CONFLICT (member_id) DO NOTHING;
UPDATE activity_seen SET last_seen_seq = ?, updated_at = ?
  WHERE activity_seen.member_id = ? AND activity_seen.last_seen_seq < ?;
```

El último `seq` se lee con `SELECT COALESCE(MAX(seq), 0) AS last FROM activity` (el agregado es portable; lo que no lo es es el `MAX` de dos valores, que aquí sustituye la condición `last_seen_seq < ?`).

**Concesiones pendientes** del actor (se cruzan en código):

```sql
SELECT g.id, g.grant_key, g.content_id FROM grants g
WHERE g.member_id = ? AND g.status = 'pending' AND g.kind = 'egg';
```

**Ranking** (un parámetro por día transcurrido; los días van como `VALUES`, porque D1 rechaza una cadena de siete `UNION ALL`):

```sql
WITH days (clan_day) AS (VALUES (?), (?), (?))
SELECT m.id AS member_id, d.clan_day
FROM members AS m CROSS JOIN days AS d
WHERE m.status = 'active'
  AND EXISTS (SELECT 1 FROM activity AS a
              WHERE a.actor_member_id = m.id AND a.clan_day = d.clan_day
                AND a.type IN ('care.performed', 'interaction.help', 'interaction.gift',
                               'interaction.emote', 'interaction.date'));
```

Lee unas 600 filas con 40 Miembros y 7 días y no crece con la historia. La consulta por `(clan_day, type)` leía de 2 000 a 14 000 con 31 000 hechos.

**Nombres.** Por ids, en una consulta por tabla y en el módulo dueño: `describeMembers(ids)` en `clan` (`id, display_name, avatar_id`, retirados incluidos) y `readWallCarogotchis(store, ids)` en `care` (solo `id, name, species_id, stage`, sin filtro de visibilidad y de uso exclusivo del Muro). Una página tiene como mucho 40 ids de cada, bajo el límite de 100 parámetros de D1.

## Reglas del Muro, del regreso y del ranking

No son reglas de juego: viven en la API (`features/activity` y `features/metrics`) salvo `dayLabel`, que está en `packages/contracts/src/wall.ts` porque la usa la web y ahí hay pruebas de unidad. Ninguna usa reloj, E/S ni azar. No hay contenido JSON nuevo.

```ts
type Cursor = { occurredAt: number; id: string };

parseSickCursor(id: string): Cursor | null
  // carogotchi.became_sick:{uuid}:{ms} con ms entero seguro; null en cualquier otro caso
isAfterCursor(row: Cursor, cursor: Cursor): boolean
  // row.occurredAt < cursor.occurredAt || (igual && row.id < cursor.id)
mergePage<Row extends Cursor>(stored: Row[][], pending: Row[], cursor: Cursor | null):
  { rows: Row[]; nextCursor: Cursor | null }
  // filtra las pendientes con isAfterCursor, une, elimina por id (gana la guardada),
  // ordena por (occurredAt, id) descendente, corta en 20; nextCursor = la fila 20 si había 21 (sale su id)
mergeFirstPage(shown, fresh): { entries: Entry[]; nextCursor: string | null }   // en la web
mayFallSick(state: CareState, now: number): boolean
summariseWhileAway(facts, visible, actorId, mark):
  { upToSeq: number; people: PersonRow[]; more: boolean; dates: DateRow[];
    eggKeys: string[]; gifted: Set<string> }
scoreOf(memberDays: number, activeMembers: number, daysElapsed: number): number
weekOf(today: string): { firstDay: string; lastDay: string; daysElapsed: number }
rankFamilies(roster, playedDays, daysElapsed, ownFamilyId): RankingFamily[]
dayLabel(clanDay: string, today: string): string
```

Los ids se comparan por unidades de código (`<`), igual que la ordenación binaria de SQLite; nunca con `localeCompare`.

«Mientras no estabas» toma sus `Mini` (mis Carogotchis, los de las Citas y el primero de cada persona) de `listVisibleCarogotchis(store, now)` de E06, una sola consulta ordenada por Miembro, `created_at` e `id`.

Para el Muro, `care` añade `listPendingSick(store, now, familyId | null)`, que comparte la consulta y el filtro de `listVisibleCarogotchis` (`LIMIT 500`) y devuelve `{ id, ownerId, ownerFamilyId, pendingSick: number | null }`, sin construir `Mini`. `pendingSick` es el instante de la transición `became_sick` de sus `pendingTransitions`, con id `transitionId(carogotchiId, transición)` y `clanDay(occurredAt)`. Solo ejecuta `advance` sobre los del ámbito (`familyId`) para los que `mayFallSick` es cierto. Los ids visibles sirven para `visitable`.

`mayFallSick` ahorra cálculo sin cambiar el resultado: falso para un Huevo y para quien ya está `sick`; en `sad`, cierto si `now - sad_since >= 1440 min`; en `well`, si `now - last_updated_at >= 1441 min` (como pronto se entristece en el primer minuto y enferma 1440 después).

### Ejemplos del cursor y de la unión

`T = 1799064000000`. `S = carogotchi.became_sick:7b1d4f0a-9c2e-4a51-8f3b-2d6e0c9a4b17:1799064000000` es una transición pendiente. Guardadas: 18 entradas posteriores a `T`; en `T`, `H = f3000000-0000-4000-8000-000000000001` y `L = 0a000000-0000-4000-8000-000000000002`; y tres anteriores, `B1`, `B2` y `B3` (1, 2 y 3 minutos antes).

| Caso | Entrada | Esperado |
|---|---|---|
| Mismo instante | `H`, `S` y `L` en `T` | Orden `H`, `S`, `L` (`f` > `c` > `0`) |
| Página 1 | Sin cursor | 20 entradas: las 18, `H` y `S`. `nextCursor` es el id `S` (73 caracteres) |
| Página 2 | Cursor `S`, analizado sin consulta: `(T, S)` | `L`, `B1`, `B2`, `B3`; `nextCursor` `null` |
| `S` se guarda entre las dos páginas | Se inserta `S` con `occurred_at = T` y se repite la página 2 | La misma respuesta: ni repetida ni perdida |
| Guardada y pendiente a la vez | La petición lee el Carogotchi antes de guardarse y `activity` después | Una sola `S` |
| Hecho tardío anterior al cursor | Se inserta un hecho en `T - 90 s` tras la página 1 | Sale en la página 2, entre `B1` y `B2` |
| Hecho tardío posterior al cursor | Se inserta en `T + 30 s` tras la página 1 | No sale en la página 2; sale en el siguiente refresco de la primera |
| Cursor de un hecho guardado | Cursor `H` | Se busca por clave primaria, `(T, H)`; la página empieza en `S` |
| Cursor no válido | `abc`, un UUID que no existe o `S` con `ms` = `99999999999999999999` | `validation_failed`, `["cursor"]` |

### Ejemplos de la transición pendiente

Con las cifras de E02 (ejemplo B): cría de Musguín en 7200/7200/7200/7200, `well`, `last_updated_at = L`.

| `now` | `mayFallSick` | Pendiente en el Muro |
|---|---|---|
| `L + 1440 min` | Falso | Ninguna |
| `L + 1441 min` | Cierto | Ninguna: `advance` la da triste desde `L + 1920 min`, aún no alcanzado |
| `L + 3360 min` | Cierto | `became_sick` en `L + 3360 min` |
| `L + 4320 min` | Cierto | La misma, con el mismo instante e id |

### Ejemplos de «Mientras no estabas»

Marca 40, actor Marta, Carogotchi «Musgo».

| `seq` | Hecho | ¿Cuenta? |
|---|---|---|
| 41 | `care.performed` de Marta | No: propio |
| 43 | `visit.made` de Sara | Sí |
| 44 | `interaction.help` de Sara | Sí |
| 45 | `carogotchi.became_sick` de Musgo | No: sin autor |
| 47 | `interaction.gift` de Leo | Sí |
| 50 | `interaction.emote` de Sara | Sí |

Resultado: `upToSeq = 50`; `people` = Sara `{visit 1, help 1, emote 1}` y después Leo `{gift 1}`; `more` falso; Musgo con `gifted` cierto. Una Ayuda de Leo confirmada después toma `seq` 51 y sale la vez siguiente aunque su `occurred_at` fuera anterior.

| Caso | Entrada | Esperado |
|---|---|---|
| Marca que no retrocede | Marca 40; llega 57 y después 52 | 57; `updated_at` es el del primer envío |
| Sin novedades | Solo hechos propios tras la marca | `upToSeq` = marca, `people` y `eggs` vacíos |
| Más de 5 personas | 6 autores | 5 filas, `more` cierto |
| Más de 5 Citas | 7 `interaction.date` | `dates` lleva las 5 de mayor `seq` |
| Estreno | 300 hechos al aplicar `0017` | La marca vale 300: no se resume la historia anterior |
| Emotes gastados | 3 usados hoy | `emotesLeft` 2 |
| Más de 200 hechos | 230 pendientes | `upToSeq` es el del 200.º; los 30 restantes, la próxima vez |
| `replyTo` con Cita | Sara propuso una Cita con «Nube» y tiene además «Bruma», más antigua | `replyTo` = Nube |
| `replyTo` sin Cita | Sara solo ayudó | Bruma |
| Autor retirado | Sara retirada | Fila con su nombre y `replyTo: null` |

### Ejemplos del ranking

| Caso | `memberDays` / (activos × días) | Porcentaje | `score` |
|---|---|---|---|
| Familia de 2, miércoles: los dos lunes y martes y uno hoy | 5 / (2 × 3) | 83,3 | 85 |
| Familia de 10, miércoles, 20 días jugados | 20 / (10 × 3) | 66,7 | 65 |
| Familia de 1 que jugó los 3 días | 3 / (1 × 3) | 100 | 100 |
| Lunes, 1 de 2 ha jugado | 1 / (2 × 1) | 50 | 50 |
| Domingo, Familia de 2 con 13 días | 13 / (2 × 7) | 92,9 | 95 |
| Mitad exacta | 1 / (2 × 4) | 12,5 | 15 |
| Alta a mitad de semana: 2 jugaron a diario y hoy miércoles entra otro | 6 / (3 × 3), antes 6 / 6 | 66,7, antes 100 | 65, antes 100; si juega hoy, 80 |
| Retirada a mitad de semana: de 2, se retira quien no jugaba | 3 / (1 × 3), antes 3 / 6 | 100, antes 50 | 100, antes 50 |
| Reactivación en la misma semana | Vuelven Miembro y sus días | – | Como si no se hubiera ido |

Posiciones: puntuaciones 100 («Olivo Dos»), 100 («Olivo Uno»), 85, 65 y 0 dan posiciones 1, 1, 2, 3 y 4, en ese orden. Los tres primeros ejemplos, como tres Familias, dan 100, 85 y 65 en las posiciones 1, 2 y 3. El lunes antes de que nadie juegue todas tienen 0 y la posición 1.

| Instante UTC | `clanDay` | `firstDay` | `lastDay` | `daysElapsed` |
|---|---|---|---|---|
| `2027-01-04T12:00:00Z` | `2027-01-04` | `2027-01-04` | `2027-01-10` | 1 |
| `2027-01-06T12:00:00Z` | `2027-01-06` | `2027-01-04` | `2027-01-10` | 3 |
| `2027-01-10T22:59:59Z` | `2027-01-10` | `2027-01-04` | `2027-01-10` | 7 |
| `2027-01-10T23:00:00Z` | `2027-01-11` | `2027-01-11` | `2027-01-17` | 1 |
| `2027-01-01T12:00:00Z` | `2027-01-01` | `2026-12-28` | `2027-01-03` | 5 |

### Etiquetas de día

`dayLabel` convierte las dos cadenas `YYYY-MM-DD` con `Date.UTC` (nunca con la zona del dispositivo) y resta días: `<= 0` «Hoy», 1 «Ayer», 2 a 6 el día de la semana en minúscula y 7 o más `{día} {mes}` con `ene, feb, mar, abr, may, jun, jul, ago, sep, oct, nov, dic`, sin año. Los nombres salen de dos listas fijas, sin `Intl`. Con `today = 2027-01-10` (domingo):

| `clanDay` | Etiqueta |
|---|---|
| `2027-01-11`, `2027-01-10` | Hoy |
| `2027-01-09` | Ayer |
| `2027-01-08` | viernes |
| `2027-01-04` | lunes |
| `2027-01-03` | 3 ene |
| `2026-12-30` | 30 dic |

En el cambio de hora, con `today = 2027-03-29`: `2027-03-28` es «Ayer» y `2027-03-27`, «sábado».

## Component and state flows

### Orden de una petición

El de E01 y E02. En las tres lecturas: validar la consulta, leer el reloj, resolver el actor, `authorise`, renovar la sesión salvo con `X-Refresh: auto` y el manejador, sin lote ni reintentos; el manejador del Muro resuelve además el cursor. En el `POST`: además `Origin` y esquema del cuerpo antes del reloj y, en el manejador, leer el último `seq` y confirmar el lote (3 intentos).

```mermaid
sequenceDiagram
    participant W as Web
    participant A as Worker
    participant C as care
    participant D as D1
    W->>A: GET /api/wall?scope=clan
    A->>C: listPendingSick(now)
    C->>D: Carogotchis visibles (1 consulta)
    C-->>A: visibles y became_sick pendientes
    A->>D: activity (1 o 2 consultas, LIMIT 21)
    A->>A: mergePage
    A->>D: nombres de Miembros y de Carogotchis (readWallCarogotchis)
    A-->>W: serverNow, today, entries, nextCursor
```

El orden importa: **primero los Carogotchis y después `activity`**. Si un comando guarda la transición en medio, aparece en las dos lecturas y `mergePage` la deja una vez. Al revés, no estaría en ninguna.

Consultas por petición, además de las del acceso: Muro del Clan 4 (una más en las páginas con cursor de un hecho guardado), Muro de la Familia 5 o 6, «Mientras no estabas» hasta 7 (marca, hechos, Carogotchis, uso de Emotes, Miembros, concesiones y sus nombres), ranking 2 (`listRoster` y días jugados). Ninguna crece con los Miembros ni con el tiempo.

### Pantallas

Textos y aspecto son de `EXPERIENCE.md` y `DESIGN.md`; aquí, lo que condiciona el código.

**Muro** (`apps/web/src/features/wall/`, 4.ª pestaña de `shell.tsx`): segmentos «Familia», «Clan» y, desde 8.3, «Ranking», con patrón de pestañas y flechas. El título del Muro del Clan es `me.clanName`. Cada entrada es un elemento de lista con avatar (`actor`; sin autor, `owner`), icono, sprite ×2, frase y día. El sprite es el huevo en `egg.granted` (el de `detail.speciesId` si no hay `carogotchi`), la cría en `carogotchi.hatched`, el adulto en `carogotchi.evolved` y la etapa actual en los demás.

| Hecho | Frase | Icono |
|---|---|---|
| `visit.made` | «{autor} visitó a {nombre}» | `wall-visit` |
| Ayuda `feed`, `clean`, `cheer` | «{autor} dio de comer a {nombre}», «{autor} limpió a {nombre}», «{autor} animó a {nombre}» | Los de E06 |
| Regalo | «{autor} hizo un regalo a {nombre}» | El de E06 |
| Cita | «{propio} y {nombre} tuvieron una cita» (`other` y `carogotchi`) | El de E07 |
| Emote | «{autor} saludó a {nombre}» | El del Emote |
| Eclosión, evolución | «Ha nacido {nombre}», «{nombre} ya es adulto» | `wall-hatch`, `wall-evolve` |
| Huevo | «{dueño} tiene un huevo nuevo»; con `origin` `friendship`, «{dueño} tiene un huevo de amistad» | `wall-egg` |
| Enfermo | «{nombre} ha enfermado», con «Visitar» si es visitable | `wall-sick` |

- Tocar una entrada visitable abre la Visita de E06; las demás no responden al toque.
- «Ver más» pide con `nextCursor` y añade; sin él no se muestra. Vacío: «Aún no ha pasado nada» y «Visitar», que lleva a Clan.
- **Refresco:** al recuperar el foco y cada 60 s con la pestaña visible, solo la primera página, con `X-Refresh: auto`. Lista nueva: toda la primera página recién leída, seguida de las entradas antiguas que van después del `id` compartido más profundo y que no están ya en ella; se conserva el `nextCursor` antiguo. Sin ningún `id` en común, la lista y su cursor se sustituyen por la página nueva. La web no necesita instantes para ordenar. `today` es siempre el de la última respuesta. Ejemplo: se muestran `[a, b, c, d]` y llega `[x, a, c]`: queda `[x, a, c, d]` (`b` ya no estaba).
- Un `type` desconocido se ignora; un `kind`, `emoteId` o `speciesId` desconocidos usan «{autor} ayudó a {nombre}», el icono `emote` y el dibujo de huevo.
- Sin contadores de no leídos ni punto de novedad.

**Mientras no estabas** (dentro de `features/wall/`, abierta por `features/entry`): paso nuevo `{ name: 'while-away', me, summary }` de la máquina de entrada. Tras el PIN o en un arranque con sesión, el resumen se pide bajo la pantalla de carga existente, antes de pintar Casa; con novedades se deja Casa debajo y el paso encima, así «Atrás» lleva a Casa sin marcar. Una vez por entrada o arranque. No se pide si la entrada restaura pasos anteriores (vuelta a «Yo» o a la administración tras una sesión caducada) ni tras «Aquí no se puede pasar». Si la lectura falla o viene vacía, Casa sin marcar.

**Al volver** (`useReturn`): estando en Casa y sin nada en curso, si `serverNow` más el tiempo transcurrido desde la última respuesta ha llegado a `nextDayAt`, la web pide el resumen otra vez y muestra el paso si hay novedades. Así una aplicación instalada que pasa días abierta no se lo salta.

```mermaid
flowchart LR
  E[Entrada] --> G{people o eggs}
  G -- no --> H[Casa]
  G -- sí --> EG[Huevos de amistad, uno a uno]
  EG --> CI[Citas: escena o imagen fija]
  CI --> R[Filas por persona y «Así están ahora»]
  R -- «¡Vale!» --> P[POST seen]
  P -- 200 --> H
  P -- fallo --> R
```

- Huevo: «¡Huevo de amistad!», «{mío} y {otro} son amigos» (sin `own` u `other`, solo el título) y «Ver huevo», que pasa al paso siguiente; el Huevo queda entre los pendientes de Casa.
- Cita: la escena de E07 si ya está construida; si no, una imagen fija con los dos Carogotchis juntos y sus corazones, sin animación. Con «Saltar». Quien se construya segundo conecta la escena: E07 en su historia 7.1 (E07-REQ-57) o esta historia si E07 ya está.
- Fila: avatar, nombre, iconos con cantidad («2 ayudas», «1 regalo», corazón) y «Responder» si hay `replyTo`: abre la hoja de Emotes de E06 sobre ese Carogotchi, con los usos de `emotesLeft` y, sin usos, la luna con «Mañana»; `daily_limit_reached` dice «Vuelve mañana» y `not_found`, «Ha cambiado. Mira otra vez».
- «Ver todo en el Muro» (si `more`) abre el Muro de la Familia sin marcar: la pantalla volverá a salir en la siguiente entrada.
- Si `seen` falla, «No ha podido ser» y se sigue en la pantalla. Tras marcar, Casa pinta durante esa sesión (estado en memoria) la capa de regalo en los `gifted`.

**Ranking:** «Esta semana», lista ordenada con una tarjeta por Familia: posición en Atkinson Hyperlegible negrita, nombre y barra `forest` sobre `cream` de ancho `score` %; la propia con fondo `sun` y «tu familia»; pie «Gana la familia donde más gente juega cada día». Sin cifras de puntuación, rojo ni último puesto señalado. Se lee al abrir el segmento y al recuperar el foco (con `X-Refresh: auto`), no cada 60 s, y cada respuesta sustituye entera a la anterior.

### Lotes de cada comando

| Comando | Guardas | Sentencias | Hechos | Recibo |
|---|---|---|---|---|
| `whileAway.markSeen` | `memberActive` del actor (lee `members`, que el lote no escribe) | Insertar la marca si falta; subirla si es menor (lee y escribe `activity_seen`) | Ninguno | No |

### Carreras

| N.º | Carrera | Qué la resuelve | Qué recibe quien pierde |
|---|---|---|---|
| 1 | Dos dispositivos pulsan «¡Vale!» con marcas distintas | `UPDATE … last_seen_seq < ?`: queda la mayor. Los dos escriben la misma fila: con aislamiento por instantánea, uno se repite y reevalúa | 200 `{}` |
| 2 | Primera marca desde dos dispositivos a la vez | Clave primaria y `ON CONFLICT DO NOTHING` | 200 `{}` |
| 3 | Llega una Interacción entre leer y marcar | Su `seq` es mayor que `upToSeq` | Nada: sale la vez siguiente |
| 4 | Una transición pendiente se guarda entre dos páginas | Mismo id y mismo `occurred_at` | Nada: ni se repite ni se pierde |
| 5 | Se guarda entre las dos lecturas de una misma petición | Orden de lectura y eliminación por `id` | Una sola entrada |
| 6 | Retiran a un Miembro mientras otro lee | La lectura no escribe | La vista anterior; en la siguiente, `visitable` falso, sin `replyTo` y fuera del ranking |
| 7 | Retiran al actor entre leer y marcar | Su sesión ya no existe o falla `memberActive` | `unauthenticated`. Con instantáneas podría confirmarse la marca: es inofensivo |
| 8 | Renombrar un Carogotchi mientras se lee | Nombres al leer | El nombre viejo o el nuevo; la siguiente lectura, el nuevo en todas |
| 9 | El Carogotchi pasa a descansar o a ser de un retirado entre pintar la entrada y tocarla | `care` en la Visita o en el Emote | `not_found` y la web vuelve a leer |
| 10 | El Límite de Emotes se agota en otro dispositivo antes de «Responder» | `usageBelow` de E06 | `daily_limit_reached` |
| 11 | Un Huevo de amistad se trae a casa antes de ver el resumen | Solo salen concesiones `pending` | No sale |
| 12 | Cambia la semana mientras se mira el ranking | Cada respuesta lleva su semana | La web sustituye; nunca mezcla |
| 13 | Cambia el día entre la lectura y el pintado | La etiqueta usa el `today` de la respuesta | Coherente hasta el siguiente refresco |
| 14 | Un refresco de la primera página con «Ver más» ya cargado y más de 20 hechos nuevos | Sin `id` en común se sustituyen lista y cursor | Vuelve a la primera página |
| 15 | Cualquier lectura durante una escritura | Ningún `GET` escribe (AD-3) | El estado anterior o el nuevo de cada consulta |

## Invariants and decisions

Rango de esta épica: AD-110 a AD-119; se usan AD-110 a AD-116.

### AD-110 – El Muro lee `activity` y resuelve nombres al leer

- **Binds:** 8.1, 8.2, E07, E10
- **Prevents:** un segundo registro para el Muro, nombres copiados que envejecen o que E08 escriba su filtro de visibilidad.
- **Rule:** El Muro es una vista de `activity` con una lista cerrada de nueve tipos (visita, Ayuda, Regalo, Cita, Emote, eclosión, evolución, huevo nuevo y «ha enfermado»); no salen cuidados propios, Objetos ni el paso a triste. Dos ámbitos, Familia (autor o dueño) y Clan, sin filtros ni búsqueda. Las filas dan ids; nombres, avatares, Especie y etapa se leen al responder, también de retirados (`describeMembers` y `readWallCarogotchis`). La visibilidad la decide `care`. Un tipo que no está en la lista se ignora. Ninguna entrada lleva `occurredAt`.
- **Why:** D-E08-01, D-E08-02, AD-8, AD-20 e INV-6.

### AD-111 – Cursor y orden

- **Binds:** 8.1
- **Prevents:** entradas repetidas o saltadas entre páginas y comparaciones de tuplas no portables.
- **Rule:** Orden `occurred_at` descendente, `id` descendente. El cursor es el `id` de la última entrada: el de «ha enfermado» se analiza, cualquier otro se busca por clave primaria y, si no existe, `validation_failed`. Condición `occurred_at < ? OR (occurred_at = ? AND id < ?)`, `LIMIT 21` y páginas de 20. Los ids se comparan en orden binario en SQL y en código.
- **Why:** AD-8 y la convención de paginación de la columna.

### AD-112 – Transiciones pendientes en el Muro

- **Binds:** 8.1, E10
- **Prevents:** que un enfermo no salga hasta que alguien actúe o que salga dos veces.
- **Rule:** Antes de paginar, el servidor calcula con `advance` en memoria las `carogotchi.became_sick` pendientes de los Carogotchis visibles de casa del ámbito, las une a las guardadas por `occurred_at` e `id` y elimina duplicados por el id determinista. Lee los Carogotchis antes que `activity` y solo avanza a quien `mayFallSick`. No guarda nada.
- **Why:** AD-3 y UJ-3. Sara ve «Musgo ha enfermado» aunque nadie haya actuado.

### AD-113 – «Mientras no estabas» avanza por `seq` y la marca no retrocede

- **Binds:** 8.2
- **Prevents:** perder un hecho registrado con fecha pasada, ver lo mismo en cada dispositivo o que un envío antiguo reabra lo visto.
- **Rule:** La marca es por Miembro, en `activity_seen`; sin fila vale 0 y una migración de datos la pone al último `seq` a quien ya existía. Se leen como mucho 200 hechos con `seq` mayor, ascendentes, de otros sobre lo mío más mis huevos de amistad. `seen` solo sube la marca (`last_seen_seq < ?`), sin `MAX` escalar, sin `commandId`. La pantalla es un paso de la entrada y sale además al volver a la aplicación si cambió el Día del Clan, con 5 personas y 5 Citas como mucho; el estado de mis Carogotchis sale de `advance`. «Responder» es un Emote de E06, que cuenta para su Límite, al Carogotchi de la Cita más reciente o al primero visible.
- **Why:** D-E08-04, D-E08-05, A-UX-8 y AD-8.

### AD-114 – Fórmula del ranking

- **Binds:** 8.3
- **Prevents:** que ganen siempre las Familias grandes, que se cuente otra cosa que en OKR-1 o que se señale a una casa.
- **Rule:** `score` es `100 × memberDays / (miembrosActivos × daysElapsed)` sobre la semana en curso, de lunes a domingo, redondeado al múltiplo de 5 con las mitades hacia arriba. Cuentan los Miembros activos en el momento de la petición y sus hechos de `okr1ActiveFamilies`, buscados con `EXISTS` sobre `activity_actor_day` por Miembro y día. Empates con la misma posición y por nombre, sin Familias vacías, histórico ni premios; la web no muestra cifras y lee al abrir y al recuperar el foco. Vive en `metrics`.
- **Why:** D-E08-06 y D-E08-07; cierra OQ-10.

### AD-115 – Qué se registra

- **Binds:** 8.1 a 8.3
- **Prevents:** un historial de lecturas de cada niño o filas borradas antes de tiempo.
- **Rule:** E08 no añade tipos de Actividad, sucesos de seguridad ni columnas al Miembro. Lo único nuevo que guarda es `activity_seen` (un número y un instante por Miembro), sin historial. El registro de peticiones es el de E01: ruta sin consulta, estado, duración y código; nunca el cursor, nombres ni cuerpos. El Muro enseña solo el día y ninguna respuesta lleva `occurredAt`. No se construye archivo de Actividad: nadie borra filas antes del cierre de la semana 8 y, con D1 en 300 MB, quien mantenga el juego exporta y archiva las de más de un año, lo que exige cambiar la regla de «solo crece» en dos despliegues. Es trabajo futuro con ese disparador, sin historia.
- **Why:** D-E08-03, D-E08-08, AD-16 y R-E08-01.

### AD-116 – Presupuesto de CPU y de filas

- **Binds:** 8.1 a 8.3
- **Prevents:** que abrir el Muro no quepa en el plan gratuito.
- **Rule:** El número de consultas no depende de los Miembros ni del tiempo y el ranking no recorre la historia: lee unas 600 filas en el peor caso y no se refresca cada 60 s (la columna presupuesta 300 por petición de media). La primera página del Muro del Clan debe caber en 10 ms de CPU, con el objetivo de 5 ms en el percentil 95 (AD-49), con hasta 120 Carogotchis. Si no cabe, las transiciones pendientes se limitan a los que `needHelp` de E06 ya calcula (riesgo anotado; se mide en `preview`). Ese recorte pierde enfermos propios y los que pasen de 20, así que antes de aplicarlo se mide.
- **Why:** AD-1. Las cifras son estimaciones sin medir.

`advance` va por tramos (unos 12 como mucho por Carogotchi, AD-95): 120 Carogotchis son menos de 1 500 pasos de aritmética entera y `mayFallSick` salta a quien se cuidó en el último día. Lo que más pesa previsiblemente es leer 120 filas y validar la respuesta.

| Operación | Filas escritas estimadas | Filas leídas estimadas |
|---|---|---|
| Muro del Clan, una página | 0 con `X-Refresh: auto`; 2 si renueva la sesión | 240 de Carogotchis y dueños, unas 100 a 300 de `activity` y menos de 100 de nombres |
| Muro de la Familia | Igual | Parecido, con dos recorridos de `activity` |
| «Mientras no estabas» | 0 o 2 | 240 más los hechos propios posteriores a la marca |
| `seen` | 7 la primera vez (guarda 2, fila e índice 2, subida 1, sesión 2); 5 después; 4 si no sube | Menos de 10 |
| Ranking | 0 o 2 | Unos 50 de Familias y unas 600 de Miembros × días sobre `activity_actor_day` |

- **Coste de los índices:** cada hecho pasa de unas 7 filas escritas a 10 (tres entradas más, también con la columna vacía). Un cuidado sube de unas 20 a 23; con 1 000 comandos al día son unas 3 000 filas más y un Miembro en el tope escribe unas 9 200, así que 11 en el tope el mismo día agotan las 100 000.
- **Riesgo de lectura:** las consultas filtran por tipo mientras recorren el índice y `care.performed` es lo más frecuente. Una Familia con menos de 21 entradas en toda su historia hace recorrer todos sus hechos (unos 27 000 al año con 3 Miembros) en cada refresco. Lo mismo, a menor escala, la lectura del regreso de quien nunca recibe nada, porque su marca no avanza. Se vigila el panel de D1; la salida es un índice que incluya el tipo.

## Security and privacy

### Amenazas

| Amenaza | Defensa | Lo que queda |
|---|---|---|
| Leer el Muro o el ranking sin ser del Clan | `withSession` en las cuatro rutas (INV-1) | – |
| Pedir la Familia de otros | No se acepta ningún id de Familia | `scope=clan` ya muestra todo lo del Clan, a propósito |
| Adelantar la marca de otro | La marca es la del actor de la sesión | – |
| Adelantar la marca propia más allá de lo que existe | `validation_failed` | Puede marcar lo que no ha visto; solo se perjudica a sí mismo |
| Cursor manipulado | Texto acotado, entero seguro, búsqueda por clave y parámetros enlazados | Un cursor inventado solo lee otra página de lo mismo |
| Deducir horarios de otros niños | Ninguna respuesta lleva horas: solo `clanDay` y `today` | El id de «ha enfermado» lleva su instante y refrescar a menudo dice aproximadamente cuándo ocurrió algo; se acepta |
| Refrescar sin parar para agotar las lecturas | Sin escritura con `X-Refresh: auto`; consultas acotadas | Un cliente hostil con sesión puede gastar las filas leídas del día |
| Petición desde otro sitio | `SameSite=Strict` y `Origin` exacto en el `POST` | – |
| Texto ofensivo en el Muro | Solo frases fijas, Emotes fijos y nombres (INV-4) | Un nombre ofensivo se ve hasta que se cambie |

### Datos de menores

- **R-E08-01 – Menores:** el Muro del Clan enseña a cualquier Miembro, de cualquier Familia, lo que hace cada niño: su nombre visible y avatar, el nombre y la Especie de sus Carogotchis, a quién visita, ayuda, regala, saluda o con quién tiene Cita y qué días; y de cada Carogotchi, cuándo nace, crece, recibe un Huevo o enferma (lo que dice que llevaba más de dos días sin cuidados). No enseña horas en pantalla ni en las respuestas, texto escrito, contadores por persona, «última conexión», cuidados propios ni nada fuera del Clan. Aun así: (a) cualquiera puede listar los días en que cada niño visitó o interactuó y (c) quien refresca a menudo puede saber aproximadamente cuándo ocurrió algo. Se aceptan. Es lo conservador que permite el rescate de UJ-3.
- **R-E08-02 – Comparación entre Familias:** el ranking expone la actividad agregada de cada casa. (b) Con la puntuación y la lista de Miembros se pueden deducir los días jugados de una Familia pequeña; `score` se redondea a múltiplos de 5 para reducirlo, pero en una Familia de un solo Miembro la barra sigue equivaliendo a sus días. La web no pinta la cifra, aunque la respuesta la lleva. Se acepta. La historia 8.3 va la última y puede quedar fuera del primer lanzamiento sin replanificar.
- «Mientras no estabas» solo cuenta lo que otros hicieron sobre lo propio.
- **Registros:** nunca cursor, nombres ni cuerpos (AD-115). `activity_seen` no dice cuándo se conectó nadie salvo el instante de su último avance de marca, que ninguna ruta devuelve.
- Un retirado conserva nombre y avatar en sus entradas pasadas (AD-16, AD-20).
- Las pruebas usan solo nombres inventados.

## Test strategy

| Capa | Dónde | Qué demuestra |
|---|---|---|
| Funciones puras | `src/features/activity/*.unit.test.ts`, `metrics/*.unit.test.ts`, `packages/contracts/src/wall.unit.test.ts` y la web | `parseSickCursor`, `mergePage`, `mergeFirstPage`, `mayFallSick` (frente a la regla minuto a minuto), resumen del regreso, semanas, `scoreOf`, posiciones y `dayLabel`, con las tablas de arriba |
| Contenido | – | No hay contenido nuevo |
| API 8.1 | `apps/api/test/wall/` | Política de la ruta (sin sesión y PIN temporal); tabla del cursor con `seq` sembrados; Muro de Familia como autor y como dueño; enfermo sin transición guardada antes y después de guardarla; carrera 5; retirado y en descanso; nombres tras renombrar; tipo desconocido ignorado; ninguna respuesta con `occurredAt`; índices y ninguna escritura en el `GET` |
| API 8.2 | La misma | Política de las dos rutas; tabla del regreso; marca inicial de `0017`; marca que no retrocede y dos dispositivos; `upToSeq` imposible; 200, 5 personas y 5 Citas; huevo `pending` frente a entregado; `emotesLeft`; ningún `GET` escribe |
| API 8.3 | La misma | Los tres ejemplos un miércoles (85, 65, 100), redondeo, empates, posiciones, retirados, Familia vacía, domingo a lunes; plan de la consulta con `activity_actor_day`; ningún `GET` escribe |
| Navegador | `e2e/specs/wall.spec.ts`, `while-away.spec.ts`, `ranking.spec.ts` | Segmentos con flechas, frases y días (hoy, ayer, hace 4 y 10 días), «Ver más», vacío, paso antes de Casa, «Atrás», vuelta al cambiar el día (con `page.clock`), «Responder», «¡Vale!», tarjetas. Los hechos se siembran en D1; los días se calculan desde hoy |

Las comprobaciones de «ningún `GET` escribe» cuentan las filas de las tablas de juego antes y después, sin contar la renovación de sesión.

### Pruebas de navegador con `@ci`

| Prueba | Archivo | Criterio del README |
|---|---|---|
| Un Miembro que vuelve ve quién visitó y ayudó a su Carogotchi y, tras «¡Vale!», no vuelve a salir | `while-away.spec.ts` | Camino feliz de un recorrido (comprobación del PRD) |
| El Muro del Clan muestra «ha enfermado» y abre la Visita | `wall.spec.ts` | Camino feliz (UJ-3) |
| El ranking muestra todas las Familias | `ranking.spec.ts` | Camino feliz |
| El Muro sin sesión responde `unauthenticated` | `wall.spec.ts` | Regresión de acceso |

Sin etiqueta: frases, etiquetas de día, 320 px, texto al 200 %, lector de pantalla, refresco y vuelta a la aplicación.

### Lo que no se puede comprobar en local

| Qué | Quién y dónde |
|---|---|
| Uno ayuda desde su móvil y el otro lo ve al volver al día siguiente | Persona en `preview` con dos móviles (8.2) |
| CPU de la primera página con 120 Carogotchis y filas leídas reales | Panel de Cloudflare |
| Crear los índices sobre `activity` con datos en un D1 desplegado | Primer despliegue de `preview` |
| Las marcas simultáneas en un D1 desplegado | D1 local es un solo proceso |

## Portability

| Costura | En D1 | En AWS |
|---|---|---|
| Orden del cursor por `id` | Binario de SQLite | Las columnas `id` necesitan intercalación `C`, o el orden no coincidirá con el del código |
| Índices nuevos | `CREATE INDEX` | `CREATE INDEX ASYNC`, una sentencia por transacción |
| `WITH … VALUES` del ranking y `WHERE 1 = 1` de `0017` | SQLite | Iguales en PostgreSQL; el tipo de `?` en `VALUES` puede necesitar conversión |
| `UPDATE … last_seen_seq < ?` | Lotes de uno en uno | Los dos escriben la fila: conflicto `40001` y reintento |
| `ON CONFLICT DO NOTHING` | Igual | Igual |
| `seq` para el regreso | `MAX(seq) + 1` del adaptador | Fila contador: conserva el orden de confirmación, imprescindible aquí |
| `today` y semana | `Intl` en el Worker y aritmética de fechas | Igual |
| Disparadores | Sin cambios | Sin cambios |

No hay comparación de tuplas, `MAX` de dos valores, funciones de fecha o JSON ni `rowid`. `packages/*`, `http` y `features` no tocan APIs de plataforma.

## Spine impact and deferred

**Cambios que necesita la columna.** Este documento no la edita.

| Dónde | Qué |
|---|---|
| AD-46 | `care` exporta además `listPendingSick` (con el filtro) y `readWallCarogotchis` (sin filtro, solo para nombrar entradas pasadas, excepción declarada como la de `metrics`) |
| AD-8 | El Muro es una lista cerrada de tipos; `egg.granted` de amistad lleva `ownCarogotchiId` y `otherCarogotchiId` en el `payload` |
| AD-22 | Los ids que ordenan usan intercalación `C` |
| Contract index | «Muro y «Mientras no estabas»»: `packages/contracts/src/wall.ts`, con el ranking y `dayLabel` dentro; además, este `contract.yaml` |
| Explicitly deferred decisions | OQ-10 cerrada (AD-114); el archivo de Actividad queda con disparador 300 MB (AD-115) |
| Coste y capacidad | 10 filas por hecho desde los índices de E08; el ranking lee unas 600 filas, sobre el presupuesto medio de 300 por petición (AD-116) |
| `EXPERIENCE.md`, «Mientras no estabas» | Sin escena de eclosión ni insignia en mascotas visitadas: solo huevos de amistad, Citas y capa de regalo |

**Dependencias de otras épicas** (sus diseños se corrigen en paralelo)

| De | Qué necesita E08 | Si falta |
|---|---|---|
| E06 | `payload` `{ kind }`, `{ itemId, applied }`, `{ emoteId }` y `{}` en `visit.made`; columnas de autor, dueño, Familias y Carogotchi; `listVisibleCarogotchis` con `pendingTransitions`, `Mini` con `version`, `needHelp`, `listRoster` (que devuelve además `name_key`), `dailyUsage`, la ruta `emote` y la hoja «Envía un emote» como componente reutilizable | La hoja se extrae de `features/visit` en 8.2 |
| E05 | `origin` en la columna de `egg.granted`; filtro de descanso dentro de `care`; `carogotchi_id` vacío en un Huevo pendiente | Sin E05 nadie descansa |
| E07 | `interaction.date` con `carogotchi_id` del visitado, `other_carogotchi_id` del que propone y `payload.level`; `egg.granted` de amistad con `origin` `friendship` y `payload` `speciesId`, `friendshipId`, `milestone`, `ownCarogotchiId` y `otherCarogotchiId`; `friendship.level_up` (no sale en el Muro); la escena de Cita como componente reutilizable | Sin E07 no hay filas. Antes de E07 la Cita es una imagen fija; quien se construya segundo conecta la escena (E07-REQ-57) |
| E02, 2.6 | Validación de la consulta de un `GET` en la tubería | Ya precede a E06 |

**Aplazado**

| Qué | Cuándo |
|---|---|
| Archivo de Actividad | D1 en 300 MB |
| Índice por tipo, si las filas leídas lo piden | Panel de D1 |
| Avisos en directo del Muro y del regreso | E10, desde `commitBatch` |
| Notificaciones push, filtros, búsqueda, histórico y premios | Fuera del MVP |

## Open questions

Ninguna abierta.

Decisiones tomadas por el orquestador y pendientes de revisión del responsable de producto, descritas con sus alternativas en la [épica](../epic-vida-del-clan.md): D-E08-01 (qué sale en el Muro), D-E08-02 (ámbitos), D-E08-03 (solo el día), D-E08-04 («Mientras no estabas»), D-E08-05 («Responder»), D-E08-06 (fórmula del ranking, OQ-10), D-E08-07 (ranking amistoso), D-E08-08 (archivo de Actividad) y las decisiones de riesgo R-E08-01 (menores) y R-E08-02 (comparación entre Familias).

## Assumptions

- **A-E08-1 – `today` y `nextDayAt`:** la web etiqueta y detecta el cambio de día sin zona horaria.
- **A-E08-2 – Cuatro migraciones:** índices en 8.1, tabla y marca inicial en 8.2 e índice del ranking en 8.3.
- **A-E08-3 – Lectura ascendente:** los 200 hechos son los más antiguos sin ver.
- **A-E08-4 – Orden de personas:** por el `seq` más alto de cada una.
- **A-E08-5 – Nombres de la Cita y del Huevo:** se omite una Cita con un Carogotchi no visible; `eggs` lleva `own` y `other`, que pueden ser `null`.
- **A-E08-6 – Huevos entregados:** solo salen las concesiones `pending`, así quien ya lo trajo a casa no lo vuelve a ver.
- **A-E08-7 – Capa de regalo:** `carogotchis` gana `gifted`; «recibir algo» es un Regalo, juguetes incluidos.
- **A-E08-8 – Quien descansa en el Muro:** sus entradas pasadas conservan nombre, Especie y etapa, sin Visita. No está en `carogotchis` del regreso ni es `replyTo`.
- **A-E08-9 – Primera vez:** quien ya existía empieza con la marca al día; un alta posterior tiene marca 0.
- **A-E08-10 – «Ver todo en el Muro»:** no marca como visto.
- **A-E08-11 – Fallos:** si la lectura del regreso falla, Casa; si falla `seen`, se sigue en la pantalla.
- **A-E08-12 – `clanDay` del resumen:** cada persona y cada Cita llevan el día de su hecho, aunque hoy la pantalla no lo pinta.
- **A-E08-13 – Ayuda desconocida:** «{autor} ayudó a {nombre}».
- **A-E08-14 – Empate por nombre:** `name_key` e `id`, como las Familias en E06.
- **A-E08-15 – `mayFallSick`:** atajo de cálculo que no cambia el resultado.
- **A-E08-16 – Coste:** filas y CPU son estimaciones sin medir.
