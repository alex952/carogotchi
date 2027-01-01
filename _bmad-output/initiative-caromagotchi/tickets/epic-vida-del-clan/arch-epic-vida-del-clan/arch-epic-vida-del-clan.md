---
title: "Vida del clan – Diseño técnico"
template: arch-epic
label: "Epic Technical Design"
version: 1.2.5
category: delivery
status: final
created: "2026-12-27"
updated: "2027-01-01"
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
- [Invariants and decisions](#invariants-and-decisions) – AD-110 a AD-117
- [Security and privacy](#security-and-privacy) – amenazas, registros y datos de menores
- [Test strategy](#test-strategy) – qué prueba cada capa y qué no se puede probar en local
- [Portability](#portability) – qué cambia en la reserva de AWS
- [Spine impact and deferred](#spine-impact-and-deferred) – enmiendas a la columna y dependencias
- [Antes de construir](#antes-de-construir) – inventario de hechos, desajustes corregidos, dependencias, privacidad, coste, arte, paso 0 de cada historia y un defecto conocido
- [Open questions](#open-questions) – lote de preguntas y decisiones pendientes de revisión
- [Decisiones al empezar a construir](#decisiones-al-empezar-a-construir) – D-E08-15 en adelante
- [Assumptions](#assumptions) – lo que nadie había fijado

## Context and inherited spine

Este documento fija lo que comparten las historias 8.1 a 8.3 de [E08](../epic-vida-del-clan.md). La forma exacta de cada petición y respuesta está en [contract.yaml](./contract.yaml); aquí van las reglas que un esquema no expresa.

| Historia | Qué entrega | Tras |
|---|---|---|
| 8.1 – El Muro cuenta lo que pasa en la Familia y en el Clan | Ruta del Muro, cursor, transiciones pendientes, índices y pestaña Muro con «Familia» y «Clan» | 6.3 |
| 8.2 – Quien vuelve ve lo que pasó mientras no estaba | Marca de visto, dos rutas, paso antes de Casa y «Responder» | 8.1 |
| 8.3 – El ranking amistoso anima a todas las Familias | Ruta del ranking, fórmula, índice y segmento «Ranking» | 8.1 |

- **Capacidad:** vida del clan (CAP-6).
- **OKR:** OKR-1 (el ranking cuenta días jugados con los mismos hechos) y OKR-3 (el Muro y «Responder» llevan a la Visita y a las Interacciones).
- **Invariantes:** INV-1, INV-4, INV-6 (el Muro guarda ids y resuelve nombres al leer, sin datos nuevos) e INV-10.
- **Se construye sobre:** [E02](../../epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md) (`activity`, `advance`, Día del Clan, visibilidad y `metrics`) y [E06](../../epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md) (Interacciones, Visita, Emote, `Mini` y la lectura del Clan). Muestra los hechos de [E05](../../epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md) y [E07](../../epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis.md). Todas están construidas.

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

Leído de nuevo el 2026-12-31, con E01 a E07 construidas: lo que se cita existe con ese nombre salvo donde dice «nuevo».

| Costura | Qué hace hoy | Qué amplía esta épica |
|---|---|---|
| `apps/api/src/store/store.ts` | `query`, `commitBatch({ guards, statements })`, guarda `memberActive` | Nada: ni guardas ni hechos nuevos |
| `apps/api/src/platform/cloudflare/d1-store.ts` | Traduce guardas a `batch_guard`; `memberActive` exige `status = 'active'` | Nada |
| `apps/api/src/http/pipeline.ts` | Valida el cuerpo antes del reloj; los `GET` no reintentan y renuevan la sesión salvo con `X-Refresh: auto` | Usa la validación de la consulta de un `GET` que añade la historia 2.6 |
| `apps/api/src/http/policy.ts` | Objeto `rules`; `withSession` niega sin sesión y con PIN temporal | Cuatro acciones con `withSession`; ninguna fábrica nueva |
| `packages/contracts/src/auth.ts` | `meSchema` lleva `clanName` | El Muro del Clan se titula con él; `Me` no cambia |
| `packages/contracts/src/errors.ts` | Todos los códigos | Sin códigos nuevos |
| `apps/api/test/node/sql-and-migrations.test.ts` | Numeración sin huecos; cada archivo solo estructura o solo datos; `STRICT`; prohíbe funciones de fecha y JSON | Las tres migraciones y las consultas la cumplen |
| `apps/api/vitest.config.ts` | Enumera las carpetas de pruebas una a una | Carpeta `wall` |
| `apps/web/src/features/entry/entry.tsx` | Máquina de pasos; llega a `home` tras el PIN o con sesión abierta | «Mientras no estabas» antes de Casa |
| `apps/web/src/app/api-client.ts`, `use-return.ts` | `apiGet`, `apiRefresh`, `apiPost`; aviso al volver a la página | Se reutilizan |
| `apps/api/src/features/care/queries.ts` | `listClanCarogotchis(store, now)` devuelve `{ ownerId, mini, pendingTransitions }` de los visibles, sin las Especies desconocidas (D-E06-46) | Nuevo `readWallCarogotchis` (8.1); lo demás se reutiliza |
| `apps/api/src/features/clan/roster.ts` | `listRoster` da las Familias, con `nameKey`, y sus Miembros activos | Nuevo `describeMembers`, con retirados (8.1); 8.3 reutiliza `listRoster` |
| `apps/api/src/features/activity/{facts,clan-day}.ts` | `newFact`, `clanDay` y `startOfClanDay`; ningún módulo lee aún `activity` salvo `metrics` | Nuevos `wall-facts.ts` (8.1) y `seen.ts` (8.2), solo SQL |
| `apps/api/src/features/grants/grants.ts` | `friendshipEggKey` y `listPendingEggs`, que no devuelve `grant_key` | Nueva lectura de los huevos de amistad `pending` con su clave (8.2) |
| `apps/api/src/features/usage/daily-usage.ts` | `dailyUsage(store, memberId, clanDay)`; los máximos, en `limits.json` | Se reutiliza (8.2) |
| `apps/api/src/features/metrics/{queries,weeks}.ts` | `ACTIVE_TYPES`, sin exportar; `weekOf(number)`, que cuenta desde la semana de apertura | Nuevos `weekShown(today)`, `finishedDaysOf`, `possibleDays` y `listMemberDays`; `scoreOf`, `rankFamilies` y `readRanking` van en el nuevo `metrics/ranking.ts` (8.3) |
| `apps/api/src/features/social/clan.ts` | `needHelp`, exportada «para el Muro de E08» | E08 no la usa (D-E08-09): sobra fuera de sus pruebas |
| `apps/web/src/features/visit` | `EmoteSheet`, `DateScreen`, `HeartMeter`, `LimitCounter` y `Tomorrow` | `DateScreen` admite otro botón final y «Saltar» (8.2); la Visita vuelve a la pestaña que la abrió (8.1) |
| `apps/web/src/app` | `tab-wall` ya dibujado en `tab-icon-maps.ts`; `useRefresh`, `useReturn`, `useOwnRead` y `useSettled` | Cinco iconos `wall-*` (8.1) |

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

- **Tipos:** solo `visit.made`, `interaction.help`, `interaction.gift`, `interaction.date`, `interaction.emote`, `carogotchi.hatched`, `carogotchi.evolved`, `egg.granted` y `carogotchi.became_sick`. Los ocho primeros van en la consulta paginada, así que un tipo desconocido o nuevo se ignora. «Ha enfermado» va aparte y sale solo de los que siguen enfermos (D-E08-16).
- **Ámbito:** `family` es el de los hechos cuyo `actor_family_id` u `owner_family_id` es la Familia de la sesión. Un `egg.granted` cuenta solo por su dueño (D-E08-13): la mitad del autor lo excluye. No se acepta un id de Familia. `clan` son todos.
- **Página:** 20 entradas, `occurred_at` descendente y, a igualdad, `id` descendente, de los últimos 30 Días del Clan (D-E08-17). `nextCursor` es `null` cuando no queda ninguna.
- **Respuesta:** `{ serverNow, memberId, today, entries, nextCursor }`. `today` es `clanDay(serverNow)` y cada entrada lleva su `clanDay`, sin `occurredAt`: ninguna hora sale del servidor y la web no calcula zonas horarias (R-E08-01). Queda el instante en milisegundos dentro del id determinista de «ha enfermado»: no se muestra ni se convierte en hora, pero se puede leer en la respuesta y se acepta.
- **Nombres:** `displayName`, `avatarId`, `name`, `speciesId` y `stage` son los de ahora, no los del día del hecho. Un Huevo sin nombre lleva `name: null` y la web escribe «un huevo».
- **`visitable`:** cierto solo si `carogotchi` existe, no es del actor y `care` lo da como visible (dueño activo y no descansa). Las entradas sobre quien no es visitable siguen con su nombre y dibujo.
- **Consulta:** `scope` es obligatorio. Un `scope` distinto, un `cursor` no válido o una clave de más responden `validation_failed` con `details.fields` (`["scope"]`, `["cursor"]` o la clave).
- **Cursor:** es el `id` de la última entrada servida y una firma del servidor, `{id}.{firma}`: los primeros 128 bits de un HMAC de `cursor:v1:{id}` con `AUTH_PEPPER`, en base64url (96 caracteres como mucho). Primero se comprueba la firma, en tiempo constante; sin ella, `validation_failed` con `["cursor"]`, sea lo que sea (D-E08-48). Después, el de «ha enfermado» lleva su instante en el `id` y cualquier otro se busca por la clave primaria de `activity`, lo que añade una consulta en las páginas siguientes. El esquema solo acota el texto a 100 caracteres.
- **Carga útil ilegible:** si el `payload` de un hecho no cumple el esquema tolerante de su tipo, la entrada va con `detail: {}`; nunca `internal`.

Qué lleva cada entrada:

| `type` | `actor` | `carogotchi` | `other` | `owner` | `detail` |
|---|---|---|---|---|---|
| `visit.made` | Quien visita | El visitado | `null` | Dueño | `{}` |
| `interaction.help` | Quien ayuda | El ayudado | `null` | Dueño | `{ kind }` |
| `interaction.gift` | Quien regala | El regalado | `null` | Dueño | `{}` (D-E08-26) |
| `interaction.emote` | Quien saluda | El saludado | `null` | Dueño | `{ emoteId }` |
| `interaction.date` | Quien propone | El visitado | El de quien propone | Dueño del visitado | `{ level }` |
| `carogotchi.hatched` | El dueño | El nacido | `null` | Dueño | `{ origin }` |
| `carogotchi.evolved` | El dueño | El crecido | `null` | Dueño | `{}` |
| `egg.granted` | El dueño; `null` en uno de amistad (D-E08-13) | El Huevo en una adopción; `null` en los demás, también cuando ya está en casa | `null` | Quien lo recibe | `{ origin, speciesId }` |
| `carogotchi.became_sick` | `null` | El enfermo | `null` | Dueño | `{}` |

En `egg.granted` de amistad, `carogotchi` y `other` van a `null` aunque el `payload` lleve ids. `detail.speciesId` sale del `payload` y sirve para dibujar el huevo de una concesión que aún no es un Carogotchi.

**Mientras no estabas**

- **Hechos:** `seq` mayor que la marca, `owner_member_id` igual al actor, `actor_member_id` distinto y tipo `visit.made`, `interaction.*` o `egg.granted` con `origin = 'friendship'` cuya Cita es de esa otra persona y también va tras la marca (D-E08-47). Como mucho 200, en orden de `seq` ascendente: si hay más, los siguientes salen la próxima vez y ninguno se pierde.
- **`upToSeq`:** el `seq` más alto de los leídos o, sin ninguno, la marca actual.
- **`today` y `nextDayAt`:** `today` es `clanDay(serverNow)` y `nextDayAt`, `startOfClanDay` del día siguiente, para que la web sepa sin zonas horarias que el Día del Clan ha cambiado.
- **`people`:** un elemento por autor de `visit.made` e `interaction.*` (los huevos no crean fila), con `counts` de `visit`, `help`, `gift`, `date` y `emote` y el `clanDay` de su hecho más reciente. Orden por el `seq` más alto de cada autor, descendente. Se corta en 5 y `more` es cierto si había más.
- **`replyTo`:** el `other_carogotchi_id` de la Cita más reciente de esa persona, si sigue visible; si no, su primer Carogotchi visible en casa (`created_at`, `id`); si no tiene, `null`. Un autor retirado no tiene ninguno visible.
- **`dates`:** las 5 `interaction.date` leídas de mayor `seq`, en orden de `seq`: `own` es `carogotchi_id`, `other` es `other_carogotchi_id`, `level` sale del `payload` y `clanDay` del hecho. Si alguno de los dos no está visible, se omite antes de cortar en 5.
- **`eggs`:** las concesiones `pending` de tipo `egg` del actor se leen de una vez por `member_id` (índice `grants_member`) y se cruzan en código con las claves `friendship:{friendshipId}:{milestone}:{memberId}` de los `egg.granted` leídos: `{ grantId, speciesId, own, other }`. `own` y `other` son `Mini` o `null`. Un huevo sale solo si entre los hechos leídos está la `interaction.date` de ese instante y de esa misma pareja, sobre un Carogotchi del actor: quien propuso la Cita ya lo vio (D-E08-21).
- **`carogotchis`:** mis Carogotchis de casa como están ahora (`advance`), cada uno un `Mini` (con `version`) más `gifted`, cierto si entre los hechos leídos hay un `interaction.gift` sobre él.
- **`emotes`:** `{ used, max }`: el uso `emote` del actor hoy (`dailyUsage`) y `limits.emote` del contenido (D-E08-12).
- **Vacío:** `people` y `eggs` vacíos: la web no muestra la pantalla ni marca.
- **Marcar:** `{ memberId, upToSeq }`, 200 `{}`. Con un `memberId` que no es el de la sesión, `forbidden` (`requireProfile`, D-E08-11). Si `upToSeq` pasa de la marca y del último hecho que se le puede contar, `validation_failed` con `["upToSeq"]` (D-E08-49). Sin recibo y sin contar para el tope diario: repetir no cambia nada.

**Ranking**

- **Semana:** de martes a domingo, la que contiene `clanDay(serverNow)`, de lunes a domingo, con `kind` `current`; solo cuentan sus días terminados, nunca hoy, y `finishedDays` va de 1 a 6 (D-E08-62). El lunes, la anterior entera, con `kind` `previous` y `finishedDays` 7 (D-E08-69). Si ningún Miembro activo del Clan tiene un día posible en ella, `families` sale vacío (D-E08-70).
- **Días jugados:** pares distintos (Miembro activo, `clan_day` terminado) con al menos un `care.performed`, `interaction.help`, `interaction.gift`, `interaction.emote` o `interaction.date` de ese autor: los `ACTIVE_TYPES` de `metrics/queries.ts`, con los que se calcula OKR-1. Ni visitas ni «Arriba» (no registra hecho). De cada Miembro cuentan como mucho tantos como sus días posibles.
- **Días posibles:** por cada Miembro activo, los días terminados desde el Día del Clan de su `created_at`, incluido; quien llega hoy no suma nada hasta mañana (D-E08-63 y D-E08-67).
- **Puntuación:** 0 sin días jugados y, si los hay, `score = max(5, 5 × floor((40 × memberDays + possibleDays) / (2 × possibleDays)))`: el porcentaje `100 × memberDays / possibleDays` redondeado al múltiplo de 5 más cercano, con las mitades hacia arriba, en aritmética entera y con 5 como mínimo (D-E08-64 y D-E08-66). Solo sale la cifra redondeada.
- **Familias:** las que tienen algún Miembro activo, por `score` (redondeado) descendente y, a igualdad, por `name_key` e `id` (`listRoster` ya las devuelve en ese orden). Los empates comparten posición y la siguiente no se salta.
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
| 8.1 | `0014_activity_wall_indexes.sql` (solo los dos índices) | `wall.ts`: `wallQuerySchema`, `wallPayloadSchemas`, `wallEntrySchema`, `wallResponseSchema` y `dayLabel` | Migración, esquemas, ruta y acción `wall.read`, firmas de `readWall`, `readWallCarogotchis` y `describeMembers`, carpeta `wall` en `apps/api/vitest.config.ts` y etiquetas en `e2e/support/labels.ts` |
| 8.2 | `0015_activity_seen.sql` (la tabla) | `wall.ts`: `whileAwayResponseSchema`, `markSeenRequestSchema` | Migración, esquemas, 2 rutas y 2 acciones, firmas de `summariseWhileAway`, `markSeen` y la lectura de concesiones `pending` por `member_id`, cuerpo del `POST` en `test/support/examples.ts`, `activity_seen` en los dos soportes de vaciado (antes de `members`) |
| 8.3 | `0016_activity_actor_day.sql` (solo el índice) | `wall.ts`: `rankingResponseSchema` | Migración, ruta y acción `ranking.read`, firmas de `weekShown`, `rankFamilies` y `readRanking` en `metrics` |

La carpeta `wall` la añade 8.1 y la reutilizan 8.2 y 8.3. Los números de migración son orientativos: una prueba exige numeración sin huecos y cada archivo toma el siguiente libre al fusionarse (AD-19). Son tres archivos porque cada historia trae el suyo y una migración aplicada no se edita.

### Costuras de prueba

| Necesidad | Cómo |
|---|---|
| Controlar el tiempo | `TestClock` de E01 |
| Sembrar hechos, incluidos los de E05 y E07 | SQL directo sobre `activity` con `seq` propio y creciente; también en D1 para el navegador |
| Guardar una transición pendiente entre dos páginas | Leer la página 1, enviar un cuidado del dueño y leer la página 2 |
| Intercalar entre las dos lecturas de una petición | El `Store` de prueba de E01 con una función antes de la consulta de `activity` |
| Probar las funciones puras | Llamadas directas, sin plataforma |

## Data schema and migrations

Comprobado de nuevo con SQLite el 2026-12-31 sobre las migraciones reales `0001` a `0013`: el SQL se aplica y cada consulta usa su índice (el ranking recorre `members` y busca en `activity_actor_day`).

```mermaid
erDiagram
    MEMBERS ||--o| ACTIVITY_SEEN : marca
    MEMBERS |o--o{ ACTIVITY : genera
    FAMILIES |o--o{ ACTIVITY : agrupa
    CAROGOTCHIS |o--o{ ACTIVITY : protagoniza
    ACTIVITY_SEEN {
        text member_id PK
        integer last_seen_seq
    }
```

**Índices del Muro** (historia 8.1):

```sql
CREATE INDEX activity_owner_family ON activity (owner_family_id, occurred_at, id);
CREATE INDEX activity_actor_family ON activity (actor_family_id, occurred_at, id);
```

**`0015_activity_seen.sql`** (historia 8.2, estructura):

```sql
CREATE TABLE activity_seen (
  member_id TEXT NOT NULL PRIMARY KEY REFERENCES members (id),
  last_seen_seq INTEGER NOT NULL CHECK (last_seen_seq >= 0)
) STRICT;
```

Sin migración de datos (D-E08-23): quien no tiene fila tiene la marca en 0.

**`0016_activity_actor_day.sql`** (historia 8.3):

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

**Cursor** (con la firma ya comprobada y solo si no es de «ha enfermado»):

```sql
SELECT occurred_at FROM activity WHERE id = ?;
```

**Muro del Clan.** `:cursor` es la condición de abajo y falta en la primera página. La cota `occurred_at <= ?` es redundante: deja que SQLite entre por el índice. `occurred_at >= ?` es `startOfClanDay` del primero de los 30 Días del Clan.

```sql
SELECT a.id, a.type, a.actor_member_id, a.carogotchi_id, a.other_carogotchi_id,
       a.owner_member_id, a.origin, a.clan_day, a.occurred_at, a.payload
FROM activity a
WHERE a.type IN ('visit.made', 'interaction.help', 'interaction.gift', 'interaction.date',
                 'interaction.emote', 'carogotchi.hatched', 'carogotchi.evolved',
                 'egg.granted')
  AND a.occurred_at >= ?
  AND a.occurred_at <= ?                                              -- :cursor
  AND (a.occurred_at < ? OR (a.occurred_at = ? AND a.id < ?))         -- :cursor
ORDER BY a.occurred_at DESC, a.id DESC
LIMIT 21;
```

**Muro de la Familia.** Dos veces la misma consulta, una con `a.owner_family_id = ?` delante y otra con `a.actor_family_id = ? AND a.type <> 'egg.granted'` (D-E08-13); el código las une y elimina duplicados por `id`. Un `OR` entre las dos columnas obligaría a leer toda la historia de la Familia y ordenarla.

**Enfermos de ahora.** De los visibles que `advance` da `sick`, su `became_sick` pendiente o, si ya está guardada, la última de esta consulta, que se cruza en código por `carogotchi_id`. Entra por `activity_day_type`, con un parámetro por día, y no por los ids, que con 120 Carogotchis pasarían de los 100 parámetros de D1:

```sql
SELECT a.id, a.carogotchi_id, a.owner_member_id, a.clan_day, a.occurred_at
FROM activity a
WHERE a.type = 'carogotchi.became_sick' AND a.clan_day IN (?, …);   -- 30 días
```

**Mientras no estabas:**

```sql
SELECT a.seq, a.type, a.actor_member_id, a.carogotchi_id, a.other_carogotchi_id,
       a.clan_day, a.occurred_at, a.payload
FROM activity a
WHERE a.owner_member_id = ? AND a.seq > ? AND a.actor_member_id <> ?
  AND (a.type IN ('visit.made', 'interaction.help', 'interaction.gift',
                  'interaction.date', 'interaction.emote')
       OR (a.type = 'egg.granted' AND a.origin = 'friendship' AND EXISTS (
         SELECT 1 FROM activity d                                       -- su Cita
         WHERE d.occurred_at = a.occurred_at AND d.type = 'interaction.date'
           AND d.actor_member_id = a.actor_member_id AND d.seq > ? AND d.seq < a.seq)))
ORDER BY a.seq
LIMIT 200;
```

**Marcar** (un lote con `memberActive` del actor):

```sql
INSERT INTO activity_seen (member_id, last_seen_seq) VALUES (?, 0)
  ON CONFLICT (member_id) DO NOTHING;
UPDATE activity_seen SET last_seen_seq = ?
  WHERE activity_seen.member_id = ? AND activity_seen.last_seen_seq < ?;
```

Antes se lee la marca y, si `upToSeq` la pasa, si hay algún hecho que contar con ese `seq` o uno mayor: la consulta de «Mientras no estabas» desde `upToSeq - 1`, con las Citas desde 0 y `LIMIT 1` (D-E08-49). La condición `last_seen_seq < ?` sustituye al `MAX` de dos valores, que no es portable.

**Concesiones pendientes** del actor (se cruzan en código):

```sql
SELECT g.id, g.grant_key, g.content_id FROM grants g
WHERE g.member_id = ? AND g.status = 'pending' AND g.kind = 'egg';
```

**Ranking** (un parámetro por día terminado, 7 como mucho; los días van como `VALUES`, porque D1 rechaza una cadena de siete `UNION ALL`):

```sql
WITH days (clan_day) AS (VALUES (?), (?), (?))
SELECT m.id AS member_id, m.created_at,
       SUM(CASE WHEN EXISTS (SELECT 1 FROM activity AS a
                             WHERE a.actor_member_id = m.id AND a.clan_day = d.clan_day
                               AND a.type IN ('care.performed', 'interaction.help', 'interaction.gift',
                                              'interaction.emote', 'interaction.date'))
                THEN 1 ELSE 0 END) AS played_days
FROM members AS m CROSS JOIN days AS d
WHERE m.status = 'active'
GROUP BY m.id, m.created_at;
```

Da una fila por Miembro, también la de quien no ha jugado, porque su `created_at` decide sus días posibles. Lee de 520 a 880 filas con 40 Miembros y 6 o 7 días y no crece con la historia. La consulta por `(clan_day, type)` leía de 2 000 a 14 000 con 31 000 hechos.

**Nombres.** Por ids, en una consulta por tabla y en el módulo dueño: `describeMembers(ids)` en `clan` (`id, display_name, avatar_id`, retirados incluidos) y `readWallCarogotchis(store, ids)` en `care` (solo `id, name, species_id, stage`, sin filtro de visibilidad y de uso exclusivo del Muro). Una página tiene como mucho 40 ids de cada, bajo el límite de 100 parámetros de D1.

## Reglas del Muro, del regreso y del ranking

No son reglas de juego: viven en la API (`features/activity`, `features/wall` y `features/metrics`) salvo `dayLabel`, que está en `packages/contracts/src/wall.ts` porque la usa la web y ahí hay pruebas de unidad. Ninguna usa reloj, E/S ni azar. No hay contenido JSON nuevo.

```ts
type Cursor = { occurredAt: number; id: string };

parseSickCursor(id: string): Cursor | null
  // carogotchi.became_sick:{uuid}:{ms} con ms entero seguro; null en cualquier otro caso
isAfterCursor(row: Cursor, cursor: Cursor): boolean
  // row.occurredAt < cursor.occurredAt || (igual && row.id < cursor.id)
mergePage<Row extends Cursor>(stored: Row[][], sick: Row[], cursor: Cursor | null):
  { rows: Row[]; nextCursor: Cursor | null }
  // filtra los enfermos con isAfterCursor, une, elimina por id,
  // ordena por (occurredAt, id) descendente, corta en 20; nextCursor = la fila 20 si había 21 (sale su id)
mergeFirstPage(shown, fresh): { entries: Entry[]; nextCursor: string | null }   // en la web
summariseWhileAway(facts, visible, memberId, mark): WhileAwaySummary   // features/wall/while-away.ts
  // { upToSeq, people, more, dates, eggs, gifted }: people por id, sin nombre; eggs con su clave
scoreOf(memberDays: number, possibleDays: number): number
weekShown(today: string): { kind: 'current' | 'previous'; firstDay: string; lastDay: string; finishedDays: number }
possibleDays(week, joinedOn: string): number
rankFamilies(roster, memberDays, week, ownFamilyId): RankingFamily[]
dayLabel(clanDay: string, today: string): string
```

Los ids se comparan por unidades de código (`<`), igual que la ordenación binaria de SQLite; nunca con `localeCompare`.

«Mientras no estabas» toma sus `Mini` (mis Carogotchis, los de las Citas y el primero de cada persona) de `listClanCarogotchis(store, now)` de E06, una sola consulta ordenada por Miembro, `created_at` e `id`.

El Muro usa la misma lectura (D-E08-09): de cada visible que está `sick` ahora toma la `carogotchi.became_sick` de sus `pendingTransitions`, con id `transitionId(carogotchiId, transición)` y `clanDay(occurredAt)` o, si no la hay, la última guardada (D-E08-16). Con `scope=family` se queda con las de los dueños que `listRoster` pone en la Familia de la sesión. Los ids visibles sirven para `visitable`.

`weekShown` parte del Día del Clan de hoy y no de `openingDay`: antes de la apertura, `latestClosedWeek` devuelve 0 y la semana 1 aún no ha empezado.

### Ejemplos del cursor y de la unión

`T = 1799064000000`. `S = carogotchi.became_sick:7b1d4f0a-9c2e-4a51-8f3b-2d6e0c9a4b17:1799064000000` es una transición pendiente. Guardadas: 18 entradas posteriores a `T`; en `T`, `H = f3000000-0000-4000-8000-000000000001` y `L = 0a000000-0000-4000-8000-000000000002`; y tres anteriores, `B1`, `B2` y `B3` (1, 2 y 3 minutos antes).

| Caso | Entrada | Esperado |
|---|---|---|
| Mismo instante | `H`, `S` y `L` en `T` | Orden `H`, `S`, `L` (`f` > `c` > `0`) |
| Página 1 | Sin cursor | 20 entradas: las 18, `H` y `S`. `nextCursor` es el id `S` con su firma (96 caracteres) |
| Página 2 | Cursor de `S`, sin consulta: `(T, S)` | `L`, `B1`, `B2`, `B3`; `nextCursor` `null` |
| `S` se guarda entre las dos páginas | Se inserta `S` con `occurred_at = T` y se repite la página 2 | La misma respuesta: ni repetida ni perdida |
| Guardada y pendiente a la vez | La petición lee el Carogotchi antes de guardarse y `activity` después | Una sola `S` |
| Curado entre las dos páginas | `S` era el cursor y ya no está enfermo | La página 2 no cambia y `S` no sale en ninguna lectura posterior |
| Hecho tardío anterior al cursor | Se inserta un hecho en `T - 90 s` tras la página 1 | Sale en la página 2, entre `B1` y `B2` |
| Hecho tardío posterior al cursor | Se inserta en `T + 30 s` tras la página 1 | No sale en la página 2; sale en el siguiente refresco de la primera |
| Cursor de un hecho guardado | Cursor de `H` | Se busca por clave primaria, `(T, H)`; la página empieza en `S` |
| Cursor no válido | `abc`, `S` o `H` sin firma, o la firma de `S` con otro `ms` | `validation_failed`, `["cursor"]` |

### Ejemplos de la transición pendiente

Con las cifras de E02 (ejemplo B): cría de Musguín en 7200/7200/7200/7200, `well`, `last_updated_at = L`.

| `now` | Pendiente en el Muro |
|---|---|
| `L + 1441 min` | Ninguna: `advance` la da triste desde `L + 1920 min`, aún no alcanzado |
| `L + 3360 min` | `became_sick` en `L + 3360 min` |
| `L + 4320 min` | La misma, con el mismo instante e id |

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
| Marca que no retrocede | Marca 40; llega 57 y después 52 | 57 |
| Sin novedades | Solo hechos propios tras la marca | `upToSeq` = marca, `people` y `eggs` vacíos |
| Más de 5 personas | 6 autores | 5 filas, `more` cierto |
| Más de 5 Citas | 7 `interaction.date` | `dates` lleva las 5 de mayor `seq` |
| Emotes gastados | 3 usados hoy | `emotes` `{ used: 3, max: 5 }` |
| Más de 200 hechos | 230 pendientes | `upToSeq` es el del 200.º; los 30 restantes, la próxima vez |
| `replyTo` con Cita | Sara propuso una Cita con «Nube» y tiene además «Bruma», más antigua | `replyTo` = Nube |
| `replyTo` sin Cita | Sara solo ayudó | Bruma |
| Autor retirado | Sara retirada | Fila con su nombre y `replyTo: null` |

### Ejemplos del ranking

| Caso | `memberDays` / `possibleDays` | Porcentaje | `score` |
|---|---|---|---|
| Familia de 2, jueves: los dos lunes y martes y uno el miércoles | 5 / 6 | 83,3 | 85, también si hoy juegan los dos |
| Familia de 10, jueves, 20 días jugados | 20 / 30 | 66,7 | 65 |
| Familia de 1, jueves, que jugó los 3 días | 3 / 3 | 100 | 100 |
| Martes, 1 de 2 jugó el lunes | 1 / 2 | 50 | 50 |
| Domingo, Familia de 2 con 11 días | 11 / 12 | 91,7 | 90 |
| Mitad exacta: viernes, Familia de 2 con 1 día | 1 / 8 | 12,5 | 15 |
| Jueves, 2 jugaron a diario y otro llega hoy | 6 / 6 | 100 | 100 |
| Lo mismo, pero llegó el miércoles | 7 / 7 si jugó ese día, 6 / 7 si no | 100 u 85,7 | 100 u 85 |
| Todos han llegado hoy | 0 / 0 | – | 0 |
| Domingo, Familia de 10 con 1 día | 1 / 60 | 1,7 | 5, el mínimo |
| Jueves, de 2, se retira quien no jugaba | 3 / 3, antes 3 / 6 | 100, antes 50 | 100, antes 50 |
| Lunes, Familia de 2: uno jugó los 7 días y otro todos menos el domingo | 13 / 14 | 92,9 | 95 |
| Lunes, Familia de 1 que solo jugó el domingo; ese domingo, 0 / 6 | 1 / 7 | 14,3 | 15, antes 0 |
| Lunes, de 2, uno jugó a diario y otro llega hoy | 7 / 7 | 100 | 100 |
| Lunes, Familia creada hoy, con otras en el Clan | 0 / 0 | – | 0, con la barra vacía |
| Reactivación en la misma semana | Vuelven Miembro y sus días | – | Como si no se hubiera ido |

Posiciones: puntuaciones 100 («Olivo Dos»), 100 («Olivo Uno»), 85, 65 y 0 dan posiciones 1, 1, 2, 3 y 4, en ese orden. Los tres primeros ejemplos, como tres Familias, dan 100, 85 y 65 en las posiciones 1, 2 y 3. Si nadie ha jugado, todas tienen 0 y la posición 1, que la web no enseña (D-E08-76).

| Instante UTC | `clanDay` | `kind` | `firstDay` | `lastDay` | `finishedDays` |
|---|---|---|---|---|
| `2027-01-04T12:00:00Z` | `2027-01-04` | `previous` | `2026-12-28` | `2027-01-03` | 7 |
| `2027-01-07T12:00:00Z` | `2027-01-07` | `current` | `2027-01-04` | `2027-01-10` | 3 |
| `2027-01-10T22:59:59Z` | `2027-01-10` | `current` | `2027-01-04` | `2027-01-10` | 6 |
| `2027-01-10T23:00:00Z` | `2027-01-11` | `previous` | `2027-01-04` | `2027-01-10` | 7 |
| `2027-01-11T23:00:00Z` | `2027-01-12` | `current` | `2027-01-11` | `2027-01-17` | 1 |
| `2027-01-01T12:00:00Z` | `2027-01-01` | `current` | `2026-12-28` | `2027-01-03` | 4 |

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

El de E01 y E02. En las tres lecturas: validar la consulta, leer el reloj, resolver el actor, `authorise`, renovar la sesión salvo con `X-Refresh: auto` y el manejador, sin lote ni reintentos; el manejador del Muro resuelve además el cursor. En el `POST`: además `Origin` y esquema del cuerpo antes del reloj y, en el manejador, comprobar que `upToSeq` se puede marcar y confirmar el lote (3 intentos).

```mermaid
sequenceDiagram
    participant W as Web
    participant A as Worker
    participant C as care
    participant D as D1
    W->>A: GET /api/wall?scope=clan
    A->>C: listClanCarogotchis(now)
    C->>D: Carogotchis visibles (1 consulta)
    C-->>A: visibles con sus transiciones pendientes
    A->>D: activity (1 o 2 consultas, LIMIT 21, y los enfermos)
    A->>A: mergePage
    A->>D: nombres de Miembros y de Carogotchis (readWallCarogotchis)
    A-->>W: serverNow, today, entries, nextCursor
```

El orden importa: **primero los Carogotchis y después `activity`**. Si un comando guarda la transición en medio, aparece en las dos lecturas y `mergePage` la deja una vez. Al revés, no estaría en ninguna.

Consultas por petición, además de las del acceso: Muro del Clan 5 como mucho (una más en las páginas con cursor de un hecho guardado), Muro de la Familia 7 y la misma de más (una es `listRoster`), «Mientras no estabas» 6 (marca, hechos, Carogotchis, uso de Emotes, concesiones y Miembros; los nombres de los Carogotchis vienen en los suyos), ranking 2 (`listRoster` y días jugados). Ninguna crece con los Miembros ni con el tiempo.

### Pantallas

Textos y aspecto son de `EXPERIENCE.md` y `DESIGN.md`; aquí, lo que condiciona el código.

**Muro** (`apps/web/src/features/wall/`, 4.ª pestaña de `shell.tsx`): segmentos «Familia», «Clan» y, desde 8.3, «Ranking», con patrón de pestañas y flechas. El título del Muro del Clan es `me.clanName`. Cada entrada es un elemento de lista con avatar (`actor`; sin autor, `owner`), icono, sprite ×2, frase y día. El sprite es el huevo en `egg.granted` (el de `detail.speciesId` si no hay `carogotchi`), la cría en `carogotchi.hatched`, el adulto en `carogotchi.evolved` y la etapa actual en los demás.

| Hecho | Frase | Icono |
|---|---|---|
| `visit.made` | «{autor} visitó a {nombre}» | `wall-visit` |
| Ayuda `feed`, `clean`, `cheer` | «{autor} dio de comer a {nombre}», «{autor} limpió a {nombre}», «{autor} animó a {nombre}» | Los de E06 |
| Regalo | «{autor} hizo un regalo a {nombre}» | `GIFT_ICON` |
| Cita | «{propio} y {nombre} tuvieron una cita» (`other` y `carogotchi`) | `DATE_ICON` |
| Emote | «{autor} saludó a {nombre}» | El del Emote |
| Eclosión, evolución | «Ha nacido {nombre}», «{nombre} ya es adulto» | `wall-hatch`, `wall-evolve` |
| Huevo | «{dueño} tiene un huevo nuevo»; con `origin` `friendship`, «{dueño} tiene un huevo de amistad» | `wall-egg` |
| Enfermo | «{nombre} ha enfermado», con «Visitar» si es visitable | `wall-sick` |

- Tocar una entrada visitable abre la Visita de E06; las demás no responden al toque.
- «Ver más» pide con `nextCursor` y añade; sin él no se muestra. Vacío: «Aún no ha pasado nada» y «Visitar», que lleva a Clan.
- **Refresco:** al recuperar el foco y cada 60 s con la pestaña visible, solo la primera página, con `X-Refresh: auto`. Lista nueva: toda la primera página recién leída, seguida de las entradas antiguas que van después del `id` compartido más profundo y que no están ya en ella; se conserva el `nextCursor` antiguo. Sin ningún `id` en común, la lista y su cursor se sustituyen por la página nueva, y también si la primera página llega sin `nextCursor` o baja más que la única página cargada (R326). Con la página arriba del todo, lo nuevo empuja la lista; en otro punto nada se mueve (D-E08-28). Las entradas de más abajo guardan su `visitable` hasta que el segmento se vuelve a cargar (D-E08-30). La web no necesita instantes para ordenar. `today` es siempre el de la última respuesta. Ejemplo: se muestran `[a, b, c, d]` y llega `[x, a, c]`: queda `[x, a, c, d]` (`b` ya no estaba).
- Un `type` desconocido se ignora; un `kind`, `emoteId` o `speciesId` desconocidos usan «{autor} ayudó a {nombre}», el icono `emote` y el dibujo de huevo.
- Sin contadores de no leídos ni punto de novedad.

**Mientras no estabas** (dentro de `features/wall/`, abierta por `features/entry`): paso nuevo `{ name: 'while-away', me, summary }` de la máquina de entrada. Tras el PIN o en un arranque con sesión, el resumen se pide bajo la pantalla de carga existente, antes de pintar Casa; con novedades se deja Casa debajo y el paso encima, así «Atrás» lleva a Casa sin marcar. Una vez por entrada o arranque. Toda entrada lo pide (D-E08-40), salvo dos: no se pide si la entrada restaura pasos anteriores (vuelta a otra pestaña, a una Visita, a «Yo» o a la administración tras una sesión caducada) ni tras «Aquí no se puede pasar». Si la lectura falla o viene vacía, Casa sin marcar.

**Al volver** (`useReturn`): estando en Casa y sin nada en curso, si `serverNow` más el tiempo transcurrido desde la última respuesta ha llegado a `nextDayAt`, o si no tiene ninguna respuesta de ese Miembro (D-E08-34), la web pide el resumen otra vez y muestra el paso si hay novedades; una respuesta sin ellas cuenta como leída (D-E08-45). Así una aplicación instalada que pasa días abierta no se lo salta.

```mermaid
flowchart LR
  E[Entrada] --> G{people o eggs}
  G -- no --> H[Casa]
  G -- sí --> EG[Huevos de amistad, uno a uno]
  EG --> CI[Citas: escena de E07]
  CI --> R[Filas por persona y «Así están ahora»]
  R -- «¡Vale!» --> P[POST seen]
  P -- 200 --> H
  P -- fallo --> R
```

- Huevo: «¡Huevo de amistad!», «{mío} y {otro} son amigos» (sin `own` u `other`, solo el título) y «Ver huevo», que pasa al paso siguiente; el Huevo queda entre los pendientes de Casa.
- Cita: `DateScreen` de E07 con `own`, `other` y `level`, «Seguir» en lugar de «¡Vale!» y «Saltar», sin `leveledUp` (D-E08-14, E07-REQ-57). Con movimiento reducido, su imagen fija. Sus botones esperan 1000 ms (D-E08-50); los del huevo, 400 ms (D-E08-38), y el resumen no toma un toque durante 400 ms, o 1000 ms si sigue a otro paso (D-E08-55). Cada paso lleva «Atrás» (D-E08-32).
- Fila: avatar, nombre, iconos con cantidad («2 ayudas», «1 regalo», corazón) y «Responder» si hay `replyTo`: abre la hoja de Emotes de E06 sobre ese Carogotchi, con los usos de `emotes` y, sin usos, la luna con «Mañana»; `daily_limit_reached` dice «Vuelve mañana» y `not_found`, `validation_failed` o `state_changed`, «Ha cambiado. Mira otra vez».
- «Ver todo en el Muro» (si `more`) abre el Muro de la Familia sin marcar: la pantalla volverá a salir en la siguiente entrada.
- Si `seen` falla, «No ha podido ser» (con `rate_limited`, «Vas muy deprisa. Espera un minuto.», D-E08-46) y se sigue en la pantalla. «¡Vale!» envía el `upToSeq` de la primera respuesta (D-E08-33). Tras marcar, Casa pinta durante esa sesión (estado en memoria) la capa de regalo en los `gifted`.

**Ranking:** «Esta semana» o, con `kind` `previous`, «La semana pasada» (D-E08-69); debajo, «Lo de hoy se cuenta mañana» (D-E08-72 y D-E08-77); lista ordenada con una tarjeta por Familia: posición en Atkinson Hyperlegible negrita, nombre y barra `forest` sobre `cream` de ancho `score` %; la propia con fondo `sun` y «tu familia»; pie «Da igual ser muchos o pocos: cuenta jugar cada día». Mientras todas las puntuaciones son 0 no se ve ni se oye ninguna posición (D-E08-76). Con `families` vacío, «Esta semana» y «Aún no hay días que contar. Mañana verás el ranking.» en lugar de esa línea, de la lista y del pie (D-E08-70). Sin cifras de puntuación, rojo ni último puesto señalado. Se lee al abrir el segmento y al recuperar el foco (con `X-Refresh: auto`), no cada 60 s, y cada respuesta sustituye entera a la anterior.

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
| 12 | Cambia la semana mientras se mira el ranking | Cada respuesta lleva su semana | La web sustituye, con su título; nunca mezcla. Hasta que vuelve a leer, queda la anterior (D-E08-58) |
| 13 | Cambia el día entre la lectura y el pintado | La etiqueta usa el `today` de la respuesta | Coherente hasta el siguiente refresco |
| 14 | Un refresco de la primera página con «Ver más» ya cargado y más de 20 hechos nuevos | Sin `id` en común se sustituyen lista y cursor | Vuelve a la primera página |
| 15 | Cualquier lectura durante una escritura | Ningún `GET` escribe (AD-3) | El estado anterior o el nuevo de cada consulta |

## Invariants and decisions

Rango de esta épica: AD-110 a AD-119; se usan AD-110 a AD-117.

### AD-110 – El Muro lee `activity` y resuelve nombres al leer

- **Binds:** 8.1, 8.2, E07, E10
- **Prevents:** un segundo registro para el Muro, nombres copiados que envejecen o que E08 escriba su filtro de visibilidad.
- **Rule:** El Muro es una vista de `activity` con una lista cerrada de nueve tipos (visita, Ayuda, Regalo, Cita, Emote, eclosión, evolución, huevo nuevo y «ha enfermado»); no salen cuidados propios, Objetos ni el paso a triste. «Ha enfermado» sale solo mientras el Carogotchi sigue enfermo (D-E08-16) y nada tiene más de 30 Días del Clan (D-E08-17). Dos ámbitos, Familia (autor o dueño) y Clan, sin filtros ni búsqueda. Las filas dan ids; nombres, avatares, Especie y etapa se leen al responder, también de retirados (`describeMembers` y `readWallCarogotchis`). La visibilidad la decide `care`. Un tipo que no está en la lista se ignora. Ninguna entrada lleva `occurredAt`.
- **Why:** D-E08-01, D-E08-02, AD-8, AD-20 e INV-6.

### AD-111 – Cursor y orden

- **Binds:** 8.1
- **Prevents:** entradas repetidas o saltadas entre páginas y comparaciones de tuplas no portables.
- **Rule:** Orden `occurred_at` descendente, `id` descendente. El cursor es el `id` de la última entrada, firmado por el servidor (D-E08-48): sin su firma, `validation_failed`; el de «ha enfermado» dice su instante y cualquier otro se busca por clave primaria. Condición `occurred_at < ? OR (occurred_at = ? AND id < ?)`, `LIMIT 21` y páginas de 20. Los ids se comparan en orden binario en SQL y en código.
- **Why:** AD-8 y la convención de paginación de la columna.

### AD-112 – Transiciones pendientes en el Muro

- **Binds:** 8.1, E10
- **Prevents:** que un enfermo no salga hasta que alguien actúe o que salga dos veces.
- **Rule:** Antes de paginar, el servidor toma los Carogotchis visibles de casa del ámbito que `advance` da enfermos ahora y une a los hechos, por `occurred_at` e `id`, una entrada de cada uno: su `carogotchi.became_sick` pendiente o, si no la hay, la última guardada. De quien ya no está enfermo no sale ninguna. Usa `listClanCarogotchis` y lee los Carogotchis antes que `activity`. No guarda nada.
- **Why:** AD-3, UJ-3 y D-E08-09. Sara ve «Musgo ha enfermado» aunque nadie haya actuado.

### AD-113 – «Mientras no estabas» avanza por `seq` y la marca no retrocede

- **Binds:** 8.2
- **Prevents:** perder un hecho registrado con fecha pasada, ver lo mismo en cada dispositivo o que un envío antiguo reabra lo visto.
- **Rule:** La marca es por Miembro, en `activity_seen`; sin fila vale 0, sin migración de datos (D-E08-23). Se leen como mucho 200 hechos con `seq` mayor, ascendentes, de otros sobre lo mío más mis huevos de amistad. `seen` solo sube la marca (`last_seen_seq < ?`), sin `MAX` escalar, sin `commandId`. La pantalla es un paso de la entrada y sale además al volver a la aplicación si cambió el Día del Clan, con 5 personas y 5 Citas como mucho; el estado de mis Carogotchis sale de `advance`. «Responder» es un Emote de E06, que cuenta para su Límite, al Carogotchi de la Cita más reciente o al primero visible.
- **Why:** D-E08-04, D-E08-05, A-UX-8 y AD-8.

### AD-114 – Fórmula del ranking

- **Binds:** 8.3
- **Prevents:** que ganen siempre las Familias grandes, que se cuente otra cosa que en OKR-1 o que se señale a una casa.
- **Rule:** `score` es `100 × memberDays / possibleDays` sobre los días terminados de la semana en curso, de lunes a domingo y sin contar hoy, y el lunes sobre la anterior entera, redondeado al múltiplo de 5 con las mitades hacia arriba y con 5 como mínimo si hay algún día jugado. Cada Miembro activo en el momento de la petición pone los días terminados desde el Día del Clan en que se creó y sus hechos de OKR-1, buscados con `EXISTS` sobre `activity_actor_day` por Miembro y día. Sin nadie en el Clan con un día posible, `families` va vacío. Empates con la misma posición y por nombre, sin Familias vacías, otro histórico ni premios; la web no muestra cifras y lee al abrir y al recuperar el foco. Vive en `metrics`.
- **Why:** D-E08-06, D-E08-07 y D-E08-62 a D-E08-71; cierra OQ-10.

### AD-115 – Qué se registra

- **Binds:** 8.1 a 8.3
- **Prevents:** un historial de lecturas de cada niño o filas borradas antes de tiempo.
- **Rule:** E08 no añade tipos de Actividad, sucesos de seguridad ni columnas al Miembro. Lo único nuevo que guarda es `activity_seen` (un número por Miembro, sin cuándo), sin historial. El registro de peticiones es el de E01: ruta sin consulta, estado, duración y código; nunca el cursor, nombres ni cuerpos. El Muro enseña solo el día y ninguna respuesta lleva `occurredAt`. No se construye archivo de Actividad: nadie borra filas antes del cierre de la semana 8 y, con D1 en 300 MB, quien mantenga el juego exporta y archiva las de más de un año, lo que exige cambiar la regla de «solo crece» en dos despliegues. Es trabajo futuro con ese disparador, sin historia.
- **Why:** D-E08-03, D-E08-08, AD-16 y R-E08-01.

### AD-116 – Presupuesto de CPU y de filas

- **Binds:** 8.1 a 8.3
- **Prevents:** que abrir el Muro no quepa en el plan gratuito.
- **Rule:** El número de consultas no depende de los Miembros ni del tiempo y el ranking no recorre la historia: lee unas 970 filas en el peor caso, medidas en local, y no se refresca cada 60 s (la columna presupuesta 300 por petición de media). La primera página del Muro del Clan debe caber en 10 ms de CPU, con el objetivo de 5 ms en el percentil 95 (AD-49), con hasta 120 Carogotchis. `GET /api/clan` ya hace la misma lectura de Carogotchis cada 60 s: si el Muro no cabe, tampoco cabe Clan, y se miden juntos en `preview`.
- **Why:** AD-1. Las cifras son estimaciones sin medir.

### AD-117 – Quién compone y de quién es cada respuesta

- **Binds:** 8.1 a 8.3, E10
- **Prevents:** un círculo entre `activity` y los módulos que la importan y que un perfil marque como visto lo de otro en un dispositivo compartido.
- **Rule:** `features/wall` compone el Muro y el regreso e importa `activity`, `care`, `clan`, `grants` y `usage`; ningún módulo lo importa. `activity` guarda el SQL sobre `activity` y es la única que escribe `activity_seen`; no importa ningún módulo. El ranking es de `metrics`, que importa además `clan`. Toda lectura lleva `memberId` y `seen` comprueba el del cuerpo con `requireProfile`. Los máximos de uso viajan en la respuesta.
- **Why:** D-E08-10 a D-E08-12, AD-46 y D-E06-12.

`advance` va por tramos (unos 12 como mucho por Carogotchi, AD-95): 120 Carogotchis son menos de 1 500 pasos de aritmética entera. Lo que más pesa previsiblemente es leer 120 filas y validar la respuesta.

| Operación | Filas escritas estimadas | Filas leídas estimadas |
|---|---|---|
| Muro del Clan, una página | 0 con `X-Refresh: auto`; 2 si renueva la sesión | 240 de Carogotchis y dueños, unas 100 a 300 de `activity` y menos de 100 de nombres |
| Muro de la Familia | Igual | Parecido, con dos recorridos de `activity` |
| «Mientras no estabas» | 0 o 2 | 240 más los hechos propios posteriores a la marca |
| `seen` | 7 la primera vez (guarda 2, fila e índice 2, subida 1, sesión 2); 5 después; 4 si no sube | Menos de 10 |
| Ranking | 0 o 2 | 91 de Familias y de 520 a 880 de Miembros × días terminados |

- **Coste de los índices:** cada hecho pasa de 8 filas escritas (la fila, sus dos claves únicas y cinco índices, contando `0008`) a 10 con la 8.1 y a 11 con la 8.3, también con la columna vacía. Un cuidado sube de unas 20 a 23; con 1 000 comandos al día son unas 3 000 filas más y un Miembro en el tope escribe unas 9 200, así que 11 en el tope el mismo día agotan las 100 000.
- **Riesgo de lectura:** las consultas filtran por tipo mientras recorren el índice y `care.performed` es lo más frecuente. Una Familia con menos de 21 entradas en 30 días hace recorrer todos sus hechos de esos días (unos 2 200 con 3 Miembros) en cada refresco. Lo mismo, sin la cota, la lectura del regreso de quien nunca recibe nada, porque su marca no avanza. Se vigila el panel de D1; la salida es un índice que incluya el tipo.

## Security and privacy

### Amenazas

| Amenaza | Defensa | Lo que queda |
|---|---|---|
| Leer el Muro o el ranking sin ser del Clan | `withSession` en las cuatro rutas (INV-1) | – |
| Pedir la Familia de otros | No se acepta ningún id de Familia | `scope=clan` ya muestra todo lo del Clan, a propósito |
| Adelantar la marca de otro | La marca es la del actor de la sesión | – |
| Adelantar la marca propia más allá de lo que se le puede contar, o deducir con ella que otros hacen algo | `validation_failed`, sin mirar los hechos de los demás (D-E08-49) | Puede marcar lo que no ha visto; solo se perjudica a sí mismo |
| Cursor manipulado, para preguntar por un instante o por un hecho que el Muro no enseña | Firma del servidor, comprobada antes de leer nada, y texto acotado (D-E08-48) | Uno que el servidor dio vuelve a leer la misma página |
| Deducir horarios de otros niños | Ninguna respuesta lleva horas: solo `clanDay` y `today` | El id de «ha enfermado» lleva su instante y refrescar a menudo dice aproximadamente cuándo ocurrió algo; se acepta |
| Refrescar sin parar para agotar las lecturas | Sin escritura con `X-Refresh: auto`; consultas acotadas | Un cliente hostil con sesión puede gastar las filas leídas del día |
| Petición desde otro sitio | `SameSite=Strict` y `Origin` exacto en el `POST` | – |
| Texto ofensivo en el Muro | Solo frases fijas, Emotes fijos y nombres (INV-4) | Un nombre ofensivo se ve hasta que se cambie |

### Datos de menores

- **R-E08-01 – Menores:** el Muro del Clan enseña a cualquier Miembro, de cualquier Familia, lo que hace cada niño: su nombre visible y avatar, el nombre y la Especie de sus Carogotchis, a quién visita, ayuda, regala, saluda o con quién tiene Cita y qué días; y de cada Carogotchi, cuándo nace, crece, recibe un Huevo o enferma (lo que dice que llevaba más de dos días sin cuidados). No enseña horas en pantalla ni en las respuestas, texto escrito, contadores por persona, «última conexión», cuidados propios ni nada fuera del Clan. Aun así: (a) cualquiera puede listar los días en que cada niño visitó o interactuó y (c) quien refresca a menudo puede saber aproximadamente cuándo ocurrió algo. Se aceptan. Es lo conservador que permite el rescate de UJ-3.
- **R-E08-02 – Comparación entre Familias:** el ranking expone la actividad agregada de cada casa. (b) Con la puntuación y la lista de Miembros se pueden deducir los días jugados de una Familia pequeña; `score` se redondea a múltiplos de 5 para reducirlo, pero en una Familia de un solo Miembro la barra sigue equivaliendo a sus días. La web no pinta la cifra, aunque la respuesta la lleva. Se acepta. La historia 8.3 va la última y puede quedar fuera del primer lanzamiento sin replanificar. Desde D-E08-62 la respuesta no lleva nada de hoy: nadie puede saber a qué hora juega otro, aunque sí qué días jugó. Hasta 20 días posibles el redondeo no esconde nada, así que lo que se puede deducir es más que lo de las Familias de un Miembro: lo dice entero D-E08-75, con la que el responsable de producto lo aceptó el 2027-01-01.
- «Mientras no estabas» solo cuenta lo que otros hicieron sobre lo propio.
- **Registros:** nunca cursor, nombres ni cuerpos (AD-115). `activity_seen` no dice cuándo se conectó nadie (D-E08-22).
- Un retirado conserva nombre y avatar en sus entradas pasadas (AD-16, AD-20).
- Las pruebas usan solo nombres inventados.

## Test strategy

| Capa | Dónde | Qué demuestra |
|---|---|---|
| Funciones puras | `src/features/activity/*.unit.test.ts`, `metrics/*.unit.test.ts`, `packages/contracts/src/wall.unit.test.ts` y la web | `parseSickCursor`, `mergePage`, `mergeFirstPage`, resumen del regreso, semanas, `scoreOf`, posiciones y `dayLabel`, con las tablas de arriba |
| Contenido | – | No hay contenido nuevo |
| API 8.1 | `apps/api/test/wall/` | Política de la ruta (sin sesión y PIN temporal); tabla del cursor con `seq` sembrados; Muro de Familia como autor y como dueño; enfermo sin transición guardada, después de guardarla y curado; 30 Días del Clan; carrera 5; retirado y en descanso; nombres tras renombrar; tipo desconocido ignorado; ninguna respuesta con `occurredAt`; índices y ninguna escritura en el `GET` |
| API 8.2 | La misma | Política de las dos rutas; tabla del regreso; huevo de quien hizo la Cita; marca que no retrocede y dos dispositivos; `upToSeq` imposible; 200, 5 personas y 5 Citas; huevo `pending` frente a entregado; `emotes`; `memberId` de otro perfil; ningún `GET` escribe |
| API 8.3 | La misma | Los tres ejemplos un jueves (85, 65, 100), redondeo, empates, posiciones, retirados, Familia vacía, domingo a lunes; plan de la consulta con `activity_actor_day`; ningún `GET` escribe |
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
| `WITH … VALUES` del ranking | SQLite | Igual en PostgreSQL; el tipo de `?` en `VALUES` puede necesitar conversión |
| `UPDATE … last_seen_seq < ?` | Lotes de uno en uno | Los dos escriben la fila: conflicto `40001` y reintento |
| `ON CONFLICT DO NOTHING` | Igual | Igual |
| `seq` para el regreso | `MAX(seq) + 1` del adaptador | Fila contador: conserva el orden de confirmación, imprescindible aquí |
| `today` y semana | `Intl` en el Worker y aritmética de fechas | Igual |
| Disparadores | Sin cambios | Sin cambios |

No hay comparación de tuplas, `MAX` de dos valores, funciones de fecha o JSON ni `rowid`. `packages/*`, `http` y `features` no tocan APIs de plataforma.

## Spine impact and deferred

**Cambios que necesita la columna.** Este documento no la edita. Aplicados el 2027-01-01 a la columna (1.5.14), a `EXPERIENCE.md` y a `DESIGN.md`; el PRD no cambia.

| Dónde | Qué |
|---|---|
| Tabla «Dueño de cada entidad» | Fila `wall`: ninguna entidad; compone el Muro y el regreso (AD-117) |
| AD-46 | `care` exporta además `readWallCarogotchis` (sin filtro, solo para nombrar entradas pasadas, excepción declarada como la de `metrics`) |
| AD-8 | El Muro es una lista cerrada de tipos; `egg.granted` de amistad lleva `ownCarogotchiId` y `otherCarogotchiId` en el `payload` |
| AD-8 y AD-16 | El Muro no guarda ni enseña historial de enfermedades y llega a 30 Días del Clan (D-E08-16 y D-E08-17); la marca de visto no lleva instante (D-E08-22) |
| AD-22 | Los ids que ordenan usan intercalación `C` |
| Contract index | «Muro y «Mientras no estabas»»: `packages/contracts/src/wall.ts`, con el ranking y `dayLabel` dentro; además, este `contract.yaml` |
| Explicitly deferred decisions | OQ-10 cerrada (AD-114); el archivo de Actividad queda con disparador 300 MB (AD-115) |
| Coste y capacidad | 11 filas por hecho desde los índices de E08 (8 hoy); el ranking lee de 611 a 971 filas con 40 Miembros en 6 Familias, medidas en local (611 un domingo sin que nadie haya jugado y 971 un lunes en que todos jugaron cada día), sobre el presupuesto medio de 300 por petición (AD-116) |
| `EXPERIENCE.md`, «Mientras no estabas» y UXQ-123; `DESIGN.md`, paso «Cita» | Con E07 construida ya no hay imagen fija salvo con movimiento reducido: el botón es «Seguir», hay «Saltar» y no sale «¡Ya tienen {n} corazones!» (D-E08-14) |
| `EXPERIENCE.md`, «Entrada del Muro» | En un huevo de amistad, el avatar es el del dueño (D-E08-13). «Ha enfermado» sale solo mientras sigue enfermo (D-E08-16) y un huevo nunca nombra su Especie (D-E08-18) |
| `EXPERIENCE.md`, «Ver más» | Llega a 30 Días del Clan; al llegar al final desaparece sin decir nada (D-E08-17) |
| `EXPERIENCE.md`, «Mientras no estabas» | El huevo de quien hizo la Cita no vuelve a salirle (D-E08-21); hoy dice que puede |
| `EXPERIENCE.md`, «Mientras no estabas», paso 2 | «Con solo un huevo de amistad y nadie más» ya no puede pasar: desde D-E08-21 un huevo sale solo con su Cita, y quien la hizo tiene fila |
| `EXPERIENCE.md`, «E08 – nombres y semántica» | Un huevo de «Así están ahora» se llama «Huevo», sin su calor (D-E08-36) |
| `DESIGN.md`, `pet-screen`, y D-E06-94 en la épica de E06 | El cielo de la Visita a 360×740 mide 232 px (244 hoy en el texto) y, con dos y dos líneas, 200 (212); deja de ceder desde 112 px de cabecera (124) (D-E08-15) |
| `DESIGN.md`, botones de Ayuda y «Ayudas de hoy» | Los botones miden siempre 92 px, también con usos, y la fila, 40 (D-E08-15 y D-E08-25) |
| PRD, «E08» | Sin cambios: su lista corta (visitas, eclosiones y evoluciones) la amplía D-E08-01 |

**Dependencias de otras épicas.** Todas están construidas; lo que E08 toma de cada una está en [Codebase grounding](#codebase-grounding) y la forma de los hechos, en el [inventario](#inventario-de-hechos).

**Aplazado**

| Qué | Cuándo |
|---|---|
| Archivo de Actividad | D1 en 300 MB |
| Índice por tipo, si las filas leídas lo piden | Panel de D1 |
| Avisos en directo del Muro y del regreso | E10, desde `commitBatch` |
| Notificaciones push, filtros, búsqueda, histórico y premios | Fuera del MVP |

## Antes de construir

Fases 1 y 2 del loop, 2026-12-31, contra el código con E01 a E07.

### Inventario de hechos

Lo que se escribe hoy (`packages/contracts/src/activity.ts` y quien llama a `newFact`). Ningún `payload` lleva nombres. «Propio» significa que autor y dueño son la misma persona. `carogotchi_id` es el del dueño.

| Tipo | Quién lo escribe | Autor y dueño | `payload` | Muro | Regreso del dueño |
|---|---|---|---|---|---|
| `visit.made` | `social/visit.ts` | Visitante; dueño | `{}` | Sí | Sí |
| `interaction.help` | `social/help.ts` | Quien ayuda; dueño | `{ kind }` | Sí | Sí |
| `interaction.gift` | `social/gift.ts` | Quien regala; dueño | `{ itemId, applied }` | Sí, sin decir el Objeto | Sí |
| `interaction.emote` | `social/emote.ts` | Quien saluda; dueño | `{ emoteId }` | Sí (D-E08-19) | Sí |
| `interaction.date` | `friendship/date.ts` | Quien propone; dueño del visitado. `other_carogotchi_id`, el de quien propone | `{ points, level }`, los de la pareja con esta Cita contada | Sí, sin puntos | Sí |
| `friendship.level_up` | `friendship/date.ts` | Como la Cita | `{ level }` | No | No |
| `egg.granted`, adopción | `care/commands.ts` | Propio, con `carogotchi_id` | `{ speciesId, reason }` | Sí | No |
| `egg.granted`, `streak` o `evolve` | `collection/eggs.ts` | Propio, sin Carogotchi | `{ speciesId, reason }` | Sí (D-E08-18) | No |
| `egg.granted`, `friendship` | `friendship/eggs.ts`, uno por dueño | **Autor, el amigo**; dueño, quien lo recibe. Sin Carogotchi | `{ speciesId, reason, friendshipId, milestone, ownCarogotchiId, otherCarogotchiId }` | Sí (D-E08-13) | Sí |
| `carogotchi.adopted` | `care/commands.ts` y `care/home.ts` | Propio | `{}` | No | No |
| `carogotchi.hatched` | `care/commands.ts` | Propio; `origin` | `{ speciesId }` | Sí | No |
| `carogotchi.evolved` | `care/commands.ts` | Propio | `{}` | Sí | No |
| `carogotchi.became_sick` | `care/transition-facts.ts`, al guardar; antes, pendiente | Sin autor; dueño | `{}` | Solo mientras sigue enfermo (D-E08-16) | No: «Así están ahora» |
| `carogotchi.became_sad` | `care/transition-facts.ts` | Sin autor; dueño | `{ stats }` | No | No |
| `carogotchi.recovered` | `care/transition-facts.ts` | Quien cura; dueño | `{ by }` | No: lo dice la Ayuda o el Regalo | No |
| `care.performed` | `care/commands.ts` | Propio | `{ action, itemId? }` | No; cuenta en el ranking | No |
| `item.granted`, `item.used` | `items/items.ts`, `care/commands.ts` | Propio | `{ itemId, reason }`, `{ itemId, action }` | No | No |

- Los ids son UUID al azar, salvo los de las transiciones, que son `{type}:{carogotchiId}:{ms}`. Los hechos de un comando comparten instante, así que el Muro los ordena por id y solo `seq` conserva el orden en que se escribieron.
- Una transición se guarda con su instante pasado y un `seq` nuevo: por eso el Muro ordena por instante y el regreso avanza por `seq`.
- Nadie valida hoy un `payload` al leer: el Muro es el primer lector y trae sus esquemas tolerantes.

### Desajustes corregidos

| Qué decía el diseño | Qué hay | Cómo queda |
|---|---|---|
| Migraciones `0015` a `0018` | La última es `0013_friendships.sql` | `0014` a `0016` (D-E08-23) |
| E02 a E07 por construir | Construidas | Nombres reales; la Cita usa su escena y su icono |
| `listPendingSick` y `mayFallSick` en `care` | `listClanCarogotchis` ya da las transiciones pendientes | D-E08-09 |
| Todo en `features/activity` | `care`, `clan` (por `care`) y `grants` importan `activity` | D-E08-10 |
| Respuestas sin `memberId` | Clan, Visita, Carodex y Mochila lo llevan y `useNewest` y `useOwnRead` lo exigen | D-E08-11 |
| `emotesLeft`, 5 como máximo | Los máximos vienen del contenido | D-E08-12 |
| Autor de un huevo de amistad, el otro dueño | Así se guarda, pero la frase es del dueño | D-E08-13 |
| `okr1ActiveFamilies` | No existe: es `listDeeds` con `ACTIVE_TYPES` | Citado así |
| `weekOf(today)` | Ya hay un `weekOf(number)` que cuenta desde la apertura | `weekShown(today)` |
| 7 filas escritas por hecho, 10 con E08 | 8 desde `0008_activity_carogotchi_type.sql` | 8, 10 y 11 |

Coinciden sin cambios: columnas y restricciones de `activity`, `activity_occurred`, `activity_owner_seq`, `grants_member`, `transitionId`, `friendshipEggKey`, los códigos de error, la validación de la consulta de un `GET`, `X-Refresh: auto` y las cuatro acciones nuevas con `withSession`.

### Análisis de dependencias

| Capa | 8.1 Muro | 8.2 Regreso | 8.3 Ranking |
|---|---|---|---|
| Migración | `0014`, dos índices | `0015`, la tabla | `0016`, un índice |
| `rules`, contenido JSON y `store` | Nada | Nada: `memberActive` ya existe | Nada |
| Contratos | `wall.ts` | `wall.ts`; exportar `usesSchema` de `interactions.ts` | `wall.ts` |
| API | `wall.read`; `features/wall`, `activity/wall-facts.ts`, `readWallCarogotchis`, `describeMembers` | `whileAway.read` y `whileAway.markSeen`; `activity/seen.ts` y huevos de amistad `pending` en `grants` | `ranking.read`; `metrics`, que pasa a importar `clan/roster.ts` |
| Web | `features/wall`; pasos `wall` y `visit` con su origen en `entry.tsx`; quinta pestaña | Paso `while-away`, `DateScreen` ampliada, capa `gift` en Casa | Tercer segmento |
| Arte | Cinco iconos `wall-*` | Ninguno | Ninguno |
| Necesita de las otras | – | De 8.1: `features/wall`, `describeMembers`, el icono `wall-visit` y la pestaña de «Ver todo en el Muro» | De 8.1: los segmentos |
| Pruebas existentes que cambian | `expectBar` y las de cuatro pestañas (`backpack.spec.ts`, `clan.spec.ts`, `adoption.spec.ts`); filas de `policy.unit.test.ts` | `friendship.spec.ts`, `gifts-emotes.spec.ts` y `visit.spec.ts` donde un dueño entra tras una Interacción; `TABLES` y `forgetGame`; `examples.ts`; `policy.unit.test.ts` | `policy.unit.test.ts` |

- **En paralelo:** la 8.2 y la 8.3, tras la 8.1, en worktrees distintos. Comparten `policy.ts`, la tabla de rutas, `wall.ts` y `labels.ts`; quien fusiona segundo renumera su migración. Dentro de la 8.1, API y web van a la vez desde el paso 0.
- **Riesgos de círculo:** `activity` no importa a nadie y así sigue. `wall` importa y nadie lo importa. `metrics` → `clan` → `care` → `activity` no cierra nada. Solo `collection` tiene limitado lo que importa de `care`, y E08 no la toca.
- **Riesgo mayor de la web:** la Visita supone que debajo está Clan (`leavingVisit`, `clanSpot`, `onGone` y la pestaña activa). Abrirla desde el Muro obliga a que el paso `visit` lleve su origen.
- **Pull requests:** la 8.1 puede publicarse sola; las otras dos, solas tras ella. Recomendación: 8.1 y 8.2 juntas, porque la prueba con dos móviles necesita las dos y cada pull request vacía `preview`; la 8.3, aparte (D-E08-24).

### Privacidad y exposición

Todos los hechos del Muro los ve cualquier Miembro con sesión, de cualquier Familia y sin distinción de rol. El segmento «Familia» acota lo que se lee, no lo que se puede saber.

| Qué revela | A quién | Valoración |
|---|---|---|
| Nombre y avatar de quien actuó y del dueño, nombre y Especie del Carogotchi | Todo el Clan | Ya se ven en Clan (R-E06-01). El nombre es el de ahora |
| Días en que un niño visitó o interactuó | Todo el Clan | Nuevo. Aceptado en R-E08-01 y limitado a 30 días (D-E08-17) |
| Que un Carogotchi enfermó, es decir, más de dos días sin cuidados | Todo el Clan | El estado actual ya se ve en Clan y no hay historial (D-E08-16) |
| Huevos esperando y su Especie | Todo el Clan | Nuevo: `egg.claim` responde `not_found` a los demás. Aceptado en D-E08-18 |
| Especies que quien mira no ha descubierto | Todo el Clan | Ya se ven dibujadas en Clan y en la Visita; el Muro no las nombra |
| Qué Emote envió cada uno | Todo el Clan | Nuevo. Aceptado en D-E08-19 |
| Que un Carogotchi descansa: `visitable` falso con su dueño activo | Quien lo deduzca | Se acepta: también se nota porque falta en Clan. La respuesta no dice el motivo |
| Hora de un hecho | Quien inspeccione el id de «ha enfermado» o refresque a menudo | Aceptado en D-E08-03. Ninguna respuesta lleva `occurredAt` ni `seq` de un hecho, salvo `upToSeq` del regreso, que es propio |
| Cuidados propios, Objetos, tristeza, rachas y puntos | Nadie | No salen |

- **Retirado:** sus entradas siguen, con nombre y avatar, sin Visita ni «Responder» (AD-20). No sale en el ranking.
- **Cómo se sabe qué se vio:** con el `seq` del último hecho leído, un número de orden que no dice cuándo. No se usa `sessions.last_used_at` ni se guarda cuándo (D-E08-22).
- **Registros:** la ruta sin su consulta: ni `scope`, ni cursor, ni `upToSeq` (AD-16).

### Coste

Planes comprobados con SQLite sobre las migraciones reales: cada consulta entra por el índice que dice el diseño y ninguna ordena aparte. Las filas son estimaciones sin medir en D1.

- **Muro del Clan:** recorre `activity_occurred` y descarta los cuidados: con 10 hechos por entrada, unas 210 entradas de índice y otras tantas filas por página.
- **Muro de la Familia:** igual en cada mitad. Una Familia con menos de 21 entradas recorre como mucho sus 30 días en cada refresco de 60 s (D-E08-17).
- **«Mientras no estabas»:** lee los hechos del dueño posteriores a su marca, también sus cuidados. Quien nunca recibe nada no avanza la marca: con 40 hechos al día son unos 2 200 a las 8 semanas y 14 600 al año, por entrada. Cabe en el MVP y se vigila; la salida es un índice con el tipo.
- **Ranking:** unas 970 filas como mucho, el lunes, sin crecer con la historia.

### Arte

Cinco iconos de 16×16, a ×2 en la entrada del Muro, ya dibujados en `DESIGN.md` («Iconos del Muro»): `wall-visit` (también en las cantidades del regreso), `wall-hatch`, `wall-evolve`, `wall-egg` y `wall-sick`. `tab-wall`, `date`, `gift`, los de Ayuda y los de Emote ya están construidos. No hay hojas de sprites nuevas. El responsable de producto los aprobó el 2026-12-31 (D-E08-27).

### Paso 0 de la 8.1

Un commit, con las puertas de contratos del loop (`lint`, `typecheck`, `test`, `art:check` y `e2e:ci`), con D-E08-16 a D-E08-20 ya tomadas. Lo que fija está en `apps/api/test/CONTRACTS-8.1.md` (R260 a R319; R320 a R326, en la convergencia):

1. `0014_activity_wall_indexes.sql`.
2. `packages/contracts/src/wall.ts` completo para la 8.1: `wallQuerySchema`, `wallEntrySchema`, `wallResponseSchema`, los esquemas tolerantes de `detail` y `dayLabel`, con sus pruebas de unidad.
3. Acción `wall.read`, sus filas en `policy.unit.test.ts` y `http/wall-routes.ts`, que responde `internal`.
4. Firmas sin lógica: `readWall` (`features/wall/wall.ts`), `listWallFacts`, `listSickFacts` y `findWallInstant` (`activity/wall-facts.ts`), `readWallCarogotchis` y `describeMembers`.
5. Carpeta `wall` en `apps/api/vitest.config.ts`, siembra de hechos en `test/support/wall.ts`, etiquetas en `e2e/support/labels.ts` y `apps/api/test/CONTRACTS-8.1.md` con el reparto de archivos.

La quinta pestaña no entra en el paso 0: la añade la pista web, y la de pruebas cambia `expectBar`. Las pistas son API, web y pruebas; ningún archivo está en dos.

### Paso 0 de la 8.2

Un commit, con las puertas de contratos del loop. Lo que fija está en `apps/api/test/CONTRACTS-8.2.md` (R327 a R367), comprobado contra una implementación entera de la API que después se tiró:

1. `0015_activity_seen.sql`.
2. En `packages/contracts/src/wall.ts`, `whileAwayResponseSchema`, `markSeenRequestSchema`, `markSeenResponseSchema`, `whileAwayPayloadSchemas`, `WHILE_AWAY_COUNTS`, `WHILE_AWAY_FACTS` y `WHILE_AWAY_ROWS`, con sus pruebas de unidad. `interactions.ts` exporta `usesSchema` y `levelSchema`.
3. Acciones `whileAway.read` y `whileAway.markSeen`, sus filas en `policy.unit.test.ts` y las dos rutas en `http/wall-routes.ts`, que responden `internal`.
4. Firmas sin lógica: `readMark`, `listReceivedFacts`, `lastSeq` y `advanceMark` (`activity/seen.ts`), `listPendingEggKeys` (`grants/grants.ts`), `summariseWhileAway`, `readWhileAway` y `markSeen` (`wall/while-away.ts`) y, en la web, las funciones puras de `apps/web/src/features/wall/while-away.ts`.
5. Siembras en `test/support/wall.ts` y `e2e/support/database.ts`, etiquetas en `e2e/support/labels.ts`, `activity_seen` en los dos soportes de vaciado y las filas de los recorridos de rutas.

### Paso 0 de la 8.3

Un commit y dos que lo corrigen, con las decisiones del responsable de producto (D-E08-62 a D-E08-64) y con D-E08-69 a D-E08-72, antes de que empiece ninguna pista, con las puertas de contratos del loop. Lo que fija está en `apps/api/test/CONTRACTS-8.3.md` (R387 a R424), comprobado las tres veces contra una implementación entera de la API que después se tiró:

1. `0016_activity_actor_day.sql`.
2. En `packages/contracts/src/wall.ts`, `rankingResponseSchema` y `RANKING_STEP`, con sus pruebas de unidad.
3. Acción `ranking.read`, sus filas en `policy.unit.test.ts` y en el recorrido de rutas, y la ruta en `http/wall-routes.ts`, que responde `internal`.
4. Firmas sin lógica: `weekShown` y `possibleDays` (`metrics/weeks.ts`), `listMemberDays` (`metrics/queries.ts`), `scoreOf`, `rankFamilies` y `readRanking` (`metrics/ranking.ts`) y, en la web, las funciones puras de `apps/web/src/features/wall/ranking.ts`.
5. Siembras en `test/support/wall.ts` y `e2e/support/database.ts` y etiquetas en `e2e/support/labels.ts`.

Filas leídas, medidas en el D1 local un domingo con 40 Miembros en 6 Familias: 611 si nadie ha jugado y 851 si todos han jugado a diario, y el lunes, con un día más, 691 y 971; las mismas antes y después de 10 000 hechos de semanas anteriores. La migración `0016` no cambia con D-E08-62 a D-E08-64 ni con D-E08-69.

### Defecto conocido

Arreglado al empezar la rama, antes del paso 0 de la 8.1 (D-E08-15). A 360×740, con las 3 Ayudas gastadas y una cabecera de 80 px o más (dueño en dos líneas), la barra cortaba «Regalo», «Cita» y «Emote» al abrir la Visita: 8 px del botón y 12 con su sombra, y 12 del botón si también estaban gastados. Lo mismo pasaba a 1280×800. Incumplía D-E06-94, R173 y R257.

- **Causa:** el `max-height` del cielo en `apps/web/src/app/styles.css` reservaba 72 px para la fila de Ayudas, que con «Mañana» mide 92, y solo sobraban 8.
- **Prueba:** `e2e/specs/friendship.spec.ts`, «E07-REQ-26 (R173, R257)», recorre las cuatro cabeceras con todos los usos, con las 3 Ayudas gastadas y con los envíos gastados también, y comprueba que gastar la tercera Ayuda no mueve nada.

## Open questions

Lote del 2026-12-31, resuelto por el orquestador antes del commit de contratos de la 8.1. Cada respuesta es una decisión de [Decisiones al empezar a construir](#decisiones-al-empezar-a-construir). Aprobado por el responsable de producto el 2026-12-31.

| ID | Pregunta | Respuesta del orquestador | Decisión |
|---|---|---|---|
| Q-E08-1 | ¿«Ha enfermado» se queda en el Muro para siempre o solo mientras sigue enfermo? | Solo mientras sigue enfermo | D-E08-16 |
| Q-E08-2 | ¿Hasta cuándo se puede bajar con «Ver más»? | 30 Días del Clan | D-E08-17 |
| Q-E08-3 | ¿Ve todo el Clan que alguien tiene un huevo esperando, con el dibujo de su Especie? | Sí, sin nombrar la Especie | D-E08-18 |
| Q-E08-4 | ¿Ve todo el Clan qué Emote envió cada uno? | Sí | D-E08-19 |
| Q-E08-5 | Una Cita con hito deja tres entradas en un orden que decide el id. ¿Vale? | Sí, con un orden estable | D-E08-20 |
| Q-E08-6 | ¿Vuelve a salirle su huevo de amistad en «Mientras no estabas» a quien hizo la Cita? | No | D-E08-21 |
| Q-E08-7 | ¿Guarda `activity_seen` el instante en que se tocó «¡Vale!»? | No | D-E08-22 |
| Q-E08-8 | ¿Hace falta la migración de datos de la marca inicial? | No | D-E08-23 |
| Q-E08-9 | ¿Sale el ranking en el primer lanzamiento (OQ-1, R-E08-02)? | Se construye en su propia pull request y se decide antes de la 1.6 | D-E08-24 |

Además, el responsable de producto aprobó los cinco iconos `wall-*` el 2026-12-31 (UXQ-131, D-E08-27).

Para el siguiente lote: un Carogotchi enfermo desde hace más de 30 Días del Clan sale malito en Clan y no tiene entrada en el Muro (D-E08-31); y las lecturas crecen con los hechos que se leen y se descartan, sin límite de peticiones, hasta que las cifras de D1 pidan el índice con `type` (AD-116).

Decisiones tomadas por el orquestador y pendientes de revisión del responsable de producto, descritas con sus alternativas en la [épica](../epic-vida-del-clan.md): D-E08-01 (qué sale en el Muro), D-E08-02 (ámbitos), D-E08-03 (solo el día), D-E08-04 («Mientras no estabas»), D-E08-05 («Responder»), D-E08-06 (fórmula del ranking, OQ-10), D-E08-07 (ranking amistoso), D-E08-08 (archivo de Actividad) y las decisiones de riesgo R-E08-01 (menores) y R-E08-02 (comparación entre Familias). Aprobado por el responsable de producto el 2026-12-31: D-E08-09 (lectura del Clan), D-E08-10 (módulo `wall`), D-E08-11 (`memberId`), D-E08-12 (usos de Emote), D-E08-13 (huevo de amistad), D-E08-14 (escena de Cita) y las de la sección siguiente, salvo D-E08-25, D-E08-26 y D-E08-28 a D-E08-61 D-E08-65 a D-E08-74, D-E08-76 y D-E08-77. D-E08-62 a D-E08-64 y D-E08-75 las decidió el responsable de producto el 2027-01-01.

## Decisiones al empezar a construir

Tomadas el 2026-12-31, al empezar la rama, y D-E08-56 a D-E08-72 el 2027-01-01, al fijar los contratos de la 8.3; D-E08-73 y D-E08-74, ese mismo día, en su convergencia; y D-E08-75 a D-E08-77, también ese día, en su ronda de arreglos. Cada una dice si el responsable de producto la ha aprobado.

- **D-E08-15 – La Visita reserva siempre la fila de Ayudas gastadas:** los botones de Ayuda miden siempre 92 px, lo que ocupan con «Mañana», la fila «Ayudas de hoy», que no se toca, 40 px y no 48, y el cielo de la mascota deja siempre ese sitio (`27.5rem` en lugar de `26.75rem`). Así «Regalo», «Cita» y «Emote» se ven enteros al abrir la Visita con cabeceras de una, dos y tres líneas de dueño, con Ayudas o sin ellas y con los envíos gastados, y nada se mueve al gastar la tercera. A 360×740 el cielo mide 232 px y no 244 con una cabecera de hasta 80 px, 208 y no 220 con tres líneas de dueño y 200 y no 212 con dos líneas de nombre y dos de dueño. Los botones de enviar quedan donde estaban con Ayudas sin gastar. La fila «Ayudas de hoy» es D-E08-25. Revisa D-E07-31 (R257) y las cifras de D-E06-94. Alternativas: encoger el cielo solo cuando se gastan, que mueve los botones bajo el dedo, o quitar «Mañana» de los botones de Ayuda. Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-16 – «Ha enfermado», solo mientras sigue enfermo (Q-E08-1):** el Muro enseña una entrada por cada Carogotchi que está enfermo ahora y que el Clan ve, con el instante en que enfermó, guardado o no; al curarse, desaparece. No hay historial. Alternativas: dejarla para siempre. Motivo: Clan ya enseña quién está malito ahora, un historial diría a todo el clan cuántas veces un niño ha dejado de cuidar al suyo y UJ-3 solo necesita el caso actual. Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-17 – Treinta Días del Clan (Q-E08-2):** «Ver más» llega como mucho al Día del Clan de hoy y los 29 anteriores, también para «ha enfermado». Alternativas: toda la historia. Motivo: nadie necesita la lista completa de los días en que jugó cada niño, y la cota limita las filas que lee una Familia tranquila. Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-18 – Los huevos que esperan se ven, sin nombrar su Especie (Q-E08-3):** todo el Clan ve que alguien tiene un huevo nuevo o de amistad, dibujado como el huevo de su Especie; ningún texto, visible o para el lector, la nombra. La Especie viaja en la respuesta para dibujarlo. Alternativas: enseñarlo solo a su Familia o con un huevo genérico. Motivo: el Huevo ya se ve en Clan en cuanto se trae a casa, con el mismo dibujo, y la sorpresa es al nacer (D-E05-37). Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-19 – Se ve qué Emote se envió (Q-E08-4):** la entrada lleva el icono del Emote y su nombre para el lector de pantalla, para todo el Clan. Alternativas: el icono `emote` para quien no es ni autor ni dueño. Motivo: son seis, cerrados y amables. Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-20 – Una Cita con huevos deja tres entradas (Q-E08-5):** la Cita y un huevo por dueño, con el mismo instante y en el orden que deciden sus ids, que es el mismo en todas las lecturas y entre páginas. Alternativas: juntarlas en una. Motivo: pasa como mucho una vez cada 20 o 30 puntos de una pareja. Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-21 – Quien hizo la Cita no vuelve a ver su huevo (Q-E08-6, historia 8.2):** un huevo de amistad sale en «Mientras no estabas» solo si entre los hechos leídos está la `interaction.date` de ese mismo instante sobre un Carogotchi de quien pregunta, que solo tiene quien la recibió. Alternativas: que vuelva a salir mientras espere. Motivo: ya vio «¡Huevo de amistad!», y si no el resumen se abriría sin que nadie más hubiera hecho nada. Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-22 – La marca no guarda cuándo (Q-E08-7, historia 8.2):** `activity_seen` tiene `member_id` y `last_seen_seq`, sin `updated_at`. Alternativas: guardar el instante de «¡Vale!». Motivo: sería una «última conexión» que nadie lee (AD-16). Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-23 – Sin migración de la marca inicial (Q-E08-8, historia 8.2):** no hay migración de datos: sin fila, la marca vale 0. E08 llega antes de que exista `production` y `preview` se vacía con cada pull request, así que no habría a quién aplicársela. Las migraciones de E08 son `0014` (8.1), `0015` (8.2, la tabla) y `0016` (8.3). Alternativas: `0016_activity_seen_start.sql`. Si la historia 1.6 se adelantara a la 8.2, esta decisión se revisa. Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-24 – El ranking, en su propia pull request (Q-E08-9, historia 8.3):** se construye aparte y, antes de la historia 1.6, se decide con UXQ-132 si sale en el primer lanzamiento (OQ-1). Alternativas: publicarlo con la 8.1 y la 8.2. Motivo: así se puede dejar fuera sin deshacer nada. Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-25 – «Ayudas de hoy», 40 px de alto:** en la Visita, esa fila mide 40 px y no 48. No se toca, así que no necesita el alto de un botón. Los 8 px hacen falta con dos líneas de nombre y dos de dueño, donde el cielo ya no puede ceder más; en los demás casos se los queda el cielo, que a 360×740 mide 232 px y no 224. Completa D-E08-15. Alternativas: dejar la fila en 48 px, con el cielo a 224 y sin que quepa todo con dos y dos líneas. Decidido durante la construcción; pendiente de revisión del responsable de producto.
- **D-E08-26 – La entrada de un regalo no lleva el Objeto (historia 8.1):** el `detail` de `interaction.gift` es `{}`. Lo garantiza la API, y sus pruebas miran el JSON tal como sale; el esquema con el que lee la web deja fuera una clave que no conoce y no la rechaza (AD-44). El hecho lo sigue guardando en su `payload`. Alternativas: mandarlo aunque la frase no lo diga. Motivo: la frase es «{autor} hizo un regalo a {nombre}» y ninguna pantalla lo usa, así que mandarlo solo enseñaría a todo el Clan algo que el Muro no cuenta. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-27 – Arte de la 8.1, aprobado:** el responsable de producto aprobó el 2026-12-31 los cinco iconos del Muro, `wall-visit`, `wall-hatch`, `wall-evolve`, `wall-egg` y `wall-sick`, tal como están dibujados en el commit `84c7c9b` (UXQ-131). Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-28 – Lo nuevo empuja la lista solo arriba del todo (historia 8.1):** si quien lee está en lo más alto de la página, un refresco enseña las entradas nuevas bajo los segmentos y la lista baja; en cualquier otro punto, nada se mueve. Alternativas: no mover nunca nada, y que lo nuevo quede escondido encima, o un aviso de que hay novedades. Motivo: arriba del todo se está mirando lo último, y el Muro no lleva avisos ni contadores (E08-REQ-26). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-29 – La espera de 400 ms al volver al Muro cubre también «Yo» y los segmentos (historia 8.1):** igual que en Clan (D-E06-95), al volver de una Visita no toman un toque ni las entradas, ni la barra, ni «Yo», ni los segmentos. Lo mismo vale durante los 400 ms que siguen a la página que trae «Ver más» (R306). El teclado nunca espera. Alternativas: solo las entradas y la barra. Motivo: el segundo toque de uno doble sobre «Atrás» cae donde está «Yo», y tras «Ver más» es la misma espera. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-30 – Las entradas de más abajo guardan su «visitable» (historia 8.1):** el refresco lee solo la primera página, así que las que trajo «Ver más» siguen como estaban, también si ya no se pueden visitar, hasta que su segmento se vuelve a cargar. Tocar una de ellas lleva a «Ya no está», como en cualquier Visita. Alternativas: volver a leer todas las páginas en cada refresco. Motivo: cuesta una lectura por página cada 60 s y el caso es raro. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-31 – Enfermo desde hace más de 30 días, sin entrada (historia 8.1):** el tope de D-E08-17 vale también para «ha enfermado», así que ese Carogotchi sale malito en Clan y no en el Muro. Alternativas: enseñar siempre a los que siguen enfermos, con su día. Motivo: el Muro cuenta lo reciente y Clan enseña quién necesita ayuda ahora. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-32 – «Atrás», Esc y el botón atrás del navegador, a Casa desde cualquier paso (historia 8.2):** el huevo, cada Cita y el resumen llevan «Atrás», y las tres maneras van a Casa sin marcar. Los pasos no son niveles del historial: no se vuelve al anterior, y adelante no reabre nada. Alternativas: que Esc en una Cita siga, como cierra la escena de E07, o que «Atrás» vuelva al paso anterior. Motivo: «Mientras no estabas» es un solo paso de la entrada (E08-REQ-69) y salir no pierde nada, porque vuelve a salir. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-33 – «¡Vale!» marca hasta lo que enseñaron los pasos (historia 8.2):** si tras un `not_found` el resumen se vuelve a leer, las filas, los usos y «Así están ahora» son los nuevos, no se repiten ni se añaden huevos ni Citas, y «¡Vale!» sigue enviando el `upToSeq` de la primera respuesta. Alternativas: enviar el último, que daría por vistos una Cita o un huevo que nadie ha enseñado, o empezar otra vez desde el huevo. Motivo: es mejor ver dos veces una visita que perder una Cita. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-34 – Cuándo toca pedirlo al volver (historia 8.2):** en Casa, sin hoja ni pregunta abierta y sin nada en curso, si ha llegado `nextDayAt` o si la web no tiene ninguna respuesta de ese Miembro, porque falló, tardó más de 10 s o no se pidió al restaurar pasos. El tiempo transcurrido se mide con la hora del dispositivo entre las dos veces y no con un contador que se para con el móvil dormido. Alternativas: no volver a pedirlo ese día tras un fallo. Motivo: quien entra sin cobertura lo ve al recuperarla, y no sale dos veces en un día porque una respuesta leída ya cuenta. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-35 – Una Cita y su huevo separados por el tope de 200 (historia 8.2):** si el hecho 200 es la Cita y el huevo queda para la lectura siguiente, el huevo no sale en el resumen. Alternativas: leer hasta completar el instante. Motivo: hacen falta 200 hechos sin ver, y el huevo espera igualmente en «Huevos esperando». Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-36 – En «Así están ahora», un huevo se llama «Huevo» (historia 8.2):** también para el lector, sin su calor. `EXPERIENCE.md` pide el texto alternativo de la mascota, que en un huevo dice «calor 3 de 5», pero la respuesta lleva `Mini`, que no tiene el calor (AD-46). Sin ningún Carogotchi en casa que se pueda enseñar, la sección no sale. Alternativas: añadir el calor al resumen. Motivo: el calor se ve en Casa, un toque después. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-37 – Una sola cosa a la vez en el resumen (historia 8.2):** mientras un Emote espera respuesta no actúan otro «Responder», «Ver todo en el Muro» ni «¡Vale!», y «Atrás» sí. Mientras espera «¡Vale!» no actúa nada, tampoco «Atrás», 10 s como mucho. Alternativas: dejar enviar varios a la vez. Motivo: es la regla de la Visita (D-E07-15) y la del premio, y evita que Casa se abra con la marca a medias. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-38 – Cada paso espera 400 ms (historia 8.2):** al abrirse, los botones del huevo y de la Cita no toman ni toque ni tecla, y los del resumen no toman un toque (cada Cita, y el resumen que sigue a otro paso, esperan 1000 ms: D-E08-50 y D-E08-55). Tras cualquiera de las salidas, Casa y el Muro tampoco lo toman durante 400 ms. Alternativas: sin espera. Motivo: «Seguir» sale donde estaba «Seguir» y un toque doble se saltaría una Cita (D-E07-14). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-39 – La capa de regalo, solo tras «¡Vale!» (historia 8.2):** la llevan en Casa los `gifted` de lo que se marcó, encima de su estado y quieta. Cede su sitio a la capa de una acción y vuelve al acabar. Se guarda en memoria por Miembro hasta recargar o hasta que termina la sesión. «Atrás» y «Ver todo en el Muro» no la ponen. Alternativas: ponerla en cuanto se lee el resumen. Motivo: E08-REQ-49 la ata a cerrar la pantalla y así el regalo se ve después de saber de quién es. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-40 – Toda entrada pide el resumen (historia 8.2):** también tras elegir un PIN nuevo, tras crear un perfil y cuando la web empieza otra vez con otro perfil, aunque a un Miembro nuevo le llegue vacío. Solo se salta en los dos casos de E08-REQ-69. Alternativas: no pedirlo al crear un perfil. Motivo: una regla sin excepciones cuesta una lectura una vez por persona. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-41 – Una Cita que no se puede leer se cuenta y no se enseña (historia 8.2):** si el `payload` de la Cita está dañado, no hay escena, sigue en «{n} citas» y el huevo que dio se cuenta igual. Alternativas: dejar fuera también el huevo. Motivo: el huevo existe y espera, y su propio hecho se lee bien. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-42 – El foco cuando «Responder» desaparece (historia 8.2):** si la fila sigue ahí, el foco se queda en ella, en lo que se dice del Emote; solo si la fila ya no está va al título. Alternativas: ir siempre al título. Motivo: quien usa teclado o lector sigue donde estaba y oye qué ha pasado. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-43 – El foco en Casa, igual salga como salga (historia 8.2):** tras Esc o el botón atrás del navegador va a la mascota, como tras «Atrás». Alternativas: dejarlo en la pantalla. Motivo: son tres maneras de hacer lo mismo (D-E08-32). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-44 – Más Emotes usados que el tope (historia 8.2):** si el tope del contenido baja y ya se habían enviado más, «Responder» dice «Vuelve mañana», como sin usos. Alternativas: ninguna razonable. Motivo: es lo que contestaría el servidor. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-45 – Al volver, una respuesta sin novedades cuenta como leída (historia 8.2):** también si mientras tanto se ha abierto una hoja: ese día no se vuelve a pedir. Solo se descarta, y se pide otra vez, una que traía novedades. Alternativas: descartarla siempre. Motivo: no había nada que enseñar, así que nada se pierde. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-46 – Un límite de peticiones en el resumen dice «Vas muy deprisa. Espera un minuto.» (historia 8.2, revisada en la ronda de arreglos):** en «Responder» y en «¡Vale!», como en el resto del juego; cualquier otro fallo sigue diciendo «No ha podido ser». Alternativas: «No ha podido ser» también aquí, que es lo que se decidió primero. Motivo: el mismo caso dice lo mismo en todas partes y explica qué hacer. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-47 – Los huevos de las Citas propias no se leen (historia 8.2, revisada en la ronda de arreglos):** la consulta solo toma un huevo si su Cita es de otra persona y va tras la marca, así que los propios no ocupan sitio en los 200. Todo lo que se lee tiene a alguien en `people`: sin novedades no se ha leído nada y no hay nada que marcar (E08-REQ-42). Alternativas: dejarlo como límite conocido, que es lo que se decidió primero, o que la web marque en silencio, que sería una escritura en cada entrada. Motivo: con 200 huevos propios seguidos, lo posterior no se contaba nunca. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-48 – El cursor del Muro va firmado (historia 8.1):** `nextCursor` es el `id` de la última entrada y una firma con el secreto que ya existe (`AUTH_PEPPER`, por `AppConfig`). Alternativas: buscar en los datos guardados el instante de una enfermedad; falla con una que nadie ha guardado si a su dueño lo retiran entre dos páginas, y no puede seguir valiendo tras la cura sin confirmar a la vez que esa enfermedad existió (D-E08-16). Motivo: con un instante a elección, cualquier Miembro averiguaba en 26 peticiones la hora exacta de lo que hace un niño, contra D-E08-03. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-49 – «¡Vale!» no pasa de lo que se le puede contar (historia 8.2):** `upToSeq` vale hasta la marca o hasta el último hecho de otros sobre lo propio; por encima, `validation_failed`. Alternativas: compararlo con el último `seq` de todo el Clan, que dice en directo que alguien ha hecho algo; con el del último hecho propio, que deja contar cuántos hay entre dos cuidados; o recortarlo y responder 200, contra E08-REQ-40. Motivo: así no dice nada que la lectura no diga ya. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-50 – Cada Cita del resumen espera 1000 ms (historia 8.2):** sus botones no toman ni toque ni tecla durante ese tiempo, como el premio que sigue a una Cita (D-E07-30); el huevo sigue en 400 ms (D-E08-38), y el resumen también si es la primera pantalla (D-E08-55). Alternativas: 400 ms. Motivo: a 360×740 «Saltar» sale donde estaba «Ver huevo», y un segundo toque a los 450 ms se saltaba todas las Citas. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-51 – «Salir» olvida el Muro (historia 8.1):** al salir o al entrar otro perfil se borra de la memoria de la página lo que se guardaba del Muro y de «Mientras no estabas» de los demás Miembros. Una sesión que caduca no lo borra si vuelve la misma persona. Alternativas: conservarlo hasta recargar. Motivo: el dispositivo puede ser de varios. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-52 – La banda «No hay conexión» se ve entera sobre los segmentos (historias 5.3 y 8.1):** los segmentos fijos bajan lo que mide la banda, en el Muro y en el Carodex. Alternativas: que la banda los tape. Motivo: sin conexión hacen falta las dos cosas. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-53 – Un toque que no cuenta no mueve el foco (historia 8.2 y todas las esperas anteriores):** el foco sigue donde lo puso la pantalla. Alternativas: devolverlo al acabar la espera. Motivo: con teclado o pulsador, el siguiente Intro saltaba las Citas o las daba por vistas. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-54 – El anillo de foco de la mascota rodea todo el cielo (historia 8.2, en Casa y en la Visita):** en `ink` y por fuera del borde; de noche, en `sun` como hasta ahora y justo por dentro, porque sobre el marco no se distingue; con colores forzados, el de fuera lleva el color del texto. Alternativas: dejarlo en el botón, más estrecho que el cielo. Motivo: parecía un marco suelto dentro de la escena. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-55 – El resumen espera 1000 ms tras un huevo o una Cita (historia 8.2):** no toma un toque durante ese tiempo si viene de otro paso, como cada Cita (D-E08-50); si es la primera pantalla, siguen siendo 400 ms. El teclado no espera. Precisa D-E08-38 y D-E08-50. Alternativas: 400 ms siempre. Motivo: «¡Vale!» sale donde estaba «Saltar», y un segundo toque a los 450 ms lo marcaba todo como visto. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-56 – La pantalla sigue llamándose «Muro» en «Ranking» (historia 8.3):** el título de la pantalla es «Muro», como en «Familia», y «Esta semana» es el título del segmento, debajo. Alternativas: que «Esta semana» sea el título de la pantalla. Motivo: E08-REQ-61 le da ese título al segmento, `DESIGN.md` lo dibuja en `title` y no en `display`, y quien usa lector sigue sabiendo dónde está. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-57 – El nombre se ve como en Clan y se oye con «Familia» (historia 8.3):** se ve «Olivo Uno» y el lector dice «1. Familia Olivo Uno»; si el nombre guardado ya empieza por «Familia», no se repite. Alternativas: escribir también «Familia» en la tarjeta. Motivo: Clan enseña el nombre solo, así caben mejor los de 24 letras, y al oído hace falta la palabra (UXQ-122). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-58 – La última respuesta se queda hasta que llega otra (historia 8.3):** también si ha cambiado el día o la semana y no hay conexión o la lectura falla: «Esta semana» puede enseñar la anterior hasta que se lea. Alternativas: que la respuesta diga cuándo acaba la semana y la web la retire. Motivo: es lo que hacen los otros segmentos sin red, dura hasta que vuelve la conexión y nadie pierde nada. Decidido por el orquestador; pendiente de revisión del responsable de producto. Con D-E08-62 a D-E08-69 sigue igual: a medianoche falta el día que acaba de terminar hasta que se vuelve a leer. El lunes, la semana pasada entera quita la del domingo, y el martes, la nueva quita la pasada.
- **D-E08-59 – Un nombre largo ocupa las líneas que necesite (historia 8.3):** también más de dos. `DESIGN.md` dice «hasta dos líneas» y `EXPERIENCE.md`, que los nombres parten y no se recortan. Alternativas: cortar en la segunda con puntos suspensivos. Motivo: con un nombre normal son dos o menos, y uno cortado podría confundir dos Familias. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-60 – El ranking deja saber cuándo juega quien está solo en su Familia (historia 8.3, completa R-E08-02):** hoy cuenta desde su primer minuto, así que quien lo mire a menudo ve moverse la barra de una Familia de un solo Miembro cuando juega por primera vez en el día, también con un cuidado propio, que el Muro nunca cuenta. Se acepta. Alternativas: contar solo los días terminados, que lo evita y además no baja a nadie a medianoche, pero deja el lunes sin ranking y cambia E08-REQ-56. Motivo: es la semana en curso que ya se decidió (D-E08-06) y lo mismo que se aceptó para el Muro en R-E08-01. Decidido por el orquestador; pendiente de revisión del responsable de producto. **Sustituida por D-E08-62.**
- **D-E08-61 – La fórmula, sin excepciones (historia 8.3):** quien llega a mitad de semana cuenta desde el lunes, así que la barra de su Familia puede bajar; y con el redondeo, 1 día jugado de 70 deja la barra vacía y 69 de 70, llena. Alternativas: contar a cada uno desde el día en que llegó, o que quien ha jugado tenga siempre algo de barra. Motivo: es la fórmula de D-E08-06, con sus ejemplos, y dura como mucho una semana; las dos alternativas cambian E08-REQ-58. Decidido por el orquestador; pendiente de revisión del responsable de producto. **Sustituida por D-E08-63 y D-E08-64.** Sigue siendo cierto que, con el redondeo, a una barra llena le puede faltar un día (59 de 60).
- **D-E08-62 – Solo cuentan los días terminados (historia 8.3):** el ranking se hace con los Días del Clan de la semana en curso que ya han acabado; hoy no cuenta nunca. Sustituye a D-E08-60 y cambia D-E08-06 y E08-REQ-54, 56, 57 y 73. Alternativas: contar hoy desde su primer minuto, como antes. Motivo: nadie baja a medianoche por no haber jugado todavía y nadie puede saber a qué hora juega otro. Consecuencias: el lunes no hay ranking (D-E08-65) y lo que se juega en domingo no llega a contar en ninguno, porque al terminar ese día empieza otra semana. Decidido por el responsable de producto el 2027-01-01. **D-E08-69 resuelve las dos consecuencias.**
- **D-E08-63 – Quien llega cuenta desde el día en que llega (historia 8.3):** los días posibles de un Miembro empiezan en el Día del Clan en que se creó, no el lunes. Sustituye a D-E08-61 en esto y cambia E08-REQ-58 y 59. Alternativas: contar a todos desde el lunes, como antes. Motivo: recibir a alguien no le baja la barra a su Familia. La regla de los retirados no cambia: no cuentan y, si vuelven en la misma semana, es como si no se hubieran ido. Decidido por el responsable de producto el 2027-01-01.
- **D-E08-64 – Una Familia que ha jugado tiene siempre algo de barra (historia 8.3):** con un solo día jugado ya terminado se ve una barra mínima; sin ninguno, la barra está vacía y nada lo señala. Sustituye a D-E08-61 en esto y cambia E08-REQ-58 y 62. Alternativas: dejar que el redondeo la vacíe, como antes. Motivo: quien ha jugado lo ve. Decidido por el responsable de producto el 2027-01-01.
- **D-E08-65 – El lunes sale una frase y ninguna Familia (historia 8.3, completa D-E08-62):** la respuesta lleva `finishedDays` 0 y `families` vacío, y el segmento, «Esta semana» y «La semana acaba de empezar. Mañana verás el ranking.», sin tarjetas ni pie. Alternativas: enseñar la semana anterior, que además daría valor al domingo; o todas las Familias empatadas con la barra vacía. Motivo: el PRD y la experiencia piden la semana en curso, sin histórico (D-E08-07), y una lista de barras vacías parecería un reproche. Decidido por el orquestador; pendiente de revisión del responsable de producto. **Cambiada por D-E08-69 y D-E08-70:** el lunes sale la semana pasada, y la frase queda solo para cuando nadie pudo jugar.
- **D-E08-66 – El mínimo de la barra es un `score` de 5 (historia 8.3, completa D-E08-64):** lo pone la API, un escalón de los que ya usa, y la barra se llena un 5 %; la web no añade ningún ancho mínimo. Alternativas: que la API dé la proporción y la web ponga un ancho mínimo. Motivo: la API redondea antes de responder, así que con 1 día de 60 la web recibiría 0 y no sabría que alguien ha jugado; para saberlo haría falta otro campo. El orden sigue siendo cierto: el mínimo puede crear un empate y nunca adelanta a nadie. Solo se nota con más de 40 días posibles. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-67 – El día de llegada cuenta entero (historia 8.3, completa D-E08-63):** cuenta cuando termina, a cualquier hora que se creara el Miembro y aunque aún no haya elegido su PIN, porque ya podía jugar. Quien llega hoy no suma nada hasta mañana, y una Familia en la que todos han llegado hoy sale con la barra vacía. Alternativas: contar desde el día siguiente a la llegada, o no enseñar todavía esa Familia. Motivo: es lo más simple de explicar, lo que juega ese día le cuenta y nadie deja de ver a su Familia. Decidido por el orquestador; pendiente de revisión del responsable de producto. El lunes vale lo mismo (D-E08-71).
- **D-E08-68 – El pie dice qué cuenta (historia 8.3):** «Da igual ser muchos o pocos: cuenta jugar cada día» en lugar de «Gana la familia donde más gente juega cada día». Cambia E08-REQ-63. Alternativas: dejar el anterior. Motivo: la puntuación es una proporción, así que una Familia de 2 que juega entera va por delante de una de 10 en la que juegan 6, y el pie anterior decía lo contrario. Que lo de hoy aún no cuenta lo dice la línea de D-E08-72. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-69 – El lunes sale entera la semana que acaba de terminar (historia 8.3, cambia D-E08-65):** con sus siete días, domingo incluido, y el título «La semana pasada». De martes a domingo, los días terminados de la semana en curso, con «Esta semana». La respuesta dice cuál es con `week.kind`, `current` o `previous`, y la web no lo calcula con ningún reloj. Cambia E08-REQ-54, 56, 57, 58, 61, 66 y 67 y precisa D-E08-07: no hay más histórico que esa semana, ese día, y no se puede pedir otra. Alternativas: dejar el lunes sin ranking, con lo que el domingo no contaba en ninguno; o que la semana del ranking fuera de domingo a sábado, distinta de la de OKR-1. Motivo: cada día jugado sale en el ranking de su semana al menos un día, y el lunes se ve cómo acabó. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-70 – La frase, solo si nadie pudo jugar (historia 8.3, cambia D-E08-65):** «Aún no hay días que contar. Mañana verás el ranking.» sale, bajo «Esta semana» y sin tarjetas ni pie, cuando ningún Miembro activo del Clan tiene un día posible en la semana que se enseña, es decir, cuando todos han llegado hoy. Alternativas: una lista con todas las barras vacías. Motivo: es el primer día del Clan y no hay nada que comparar; al día siguiente siempre hay ranking. La frase no nombra el comienzo de la semana, porque ese primer día puede no ser lunes. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-71 – El lunes, las mismas reglas para quien llega y quien se retira (historia 8.3, completa D-E08-63 y D-E08-67):** quien llega el lunes no cuenta en la semana pasada; quien llegó durante ella, desde su día; y quien se retira el lunes deja de contar. Una Familia creada hoy sale con la barra vacía, también el lunes. Alternativas: no enseñar esa Familia hasta el martes. Motivo: quien acaba de llegar encuentra a su Familia en la lista en lugar de echarla de menos, se ve igual que cualquiera que no haya jugado y la regla es la misma todos los días. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-72 – «Lo de hoy se cuenta mañana» (historia 8.3, completa D-E08-62 y D-E08-68):** una línea fija bajo el pie, igual para todos y siempre que haya tarjetas, también el lunes. Cambia E08-REQ-63. Alternativas: no decirlo, o avisar solo a quien ya ha jugado. Motivo: un niño que juega y ve la barra quieta sabe por qué, y es cierta todos los días: lo del domingo sale el lunes. Decidido por el orquestador; pendiente de revisión del responsable de producto. **Cambiada de sitio por D-E08-77:** va bajo el título de la semana.
- **D-E08-73 – Con colores forzados, la barra se lee por su fondo (historia 8.3):** la parte llena lleva como fondo otro color del sistema que la vacía (`CanvasText` sobre `Canvas`). Alternativas: un borde o una trama en la parte llena. Motivo: es lo que ya hacen los segmentos de los medidores y los cuadros de los usos, y el largo se ve igual con un tema claro que con uno oscuro. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-74 – A quien se retira mientras lee el ranking le llega esa última respuesta (historia 8.3):** es un 200, sin su Familia si estaba solo en ella, y la petición siguiente ya pide entrar. Alternativas: volver a mirar la sesión al final de la lectura. Motivo: costaría una consulta más en cada lectura y no enseña nada que no pudiera haber leído un momento antes. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-75 – Se acepta lo que el ranking deja deducir, y se dice entero (historia 8.3, completa R-E08-02):** quien cruza el ranking con la lista de Miembros de Clan puede saber (a) cuántos días han jugado en total los Miembros de una Familia pequeña, con una sola lectura: siempre si son 1 o 2, hasta el domingo si son 3, hasta el sábado si son 4, hasta el viernes si son 5 y hasta el jueves si son 6; (b) leyendo cada día, cuántos jugaron ayer, y por tanto quiénes si jugaron todos o ninguno; de quien está solo en su Familia, qué días exactos; y más a menudo aún con lo que cuenta el Muro o con lo que uno sabe de sí mismo; (c) a veces, el día en que llegó quien está solo en su Familia, si fue esa semana; y (d) los días que jugó alguien a quien retiran, comparando antes y después. De cada día solo se sabe si alguien jugó o no: ni a qué hora, ni qué hizo, ni a quién, ni cuántas veces, ni nada de hoy. No cambia ningún comportamiento: corrige lo que decían los contratos (R401 y R402) y UXQ-132. Alternativas: enseñar solo la semana terminada, que quita la diferencia de un día a otro y no el total, o redondear más, que no evita lo de todos o ninguno. Motivo: el Clan es una sola familia extensa. Decidido por el responsable de producto el 2027-01-01.
- **D-E08-76 – Sin posiciones mientras nadie ha jugado (historia 8.3, precisa D-E08-07):** si todas las Familias tienen `score` 0, la web no enseña ni lee ninguna posición: ni «1» en cada tarjeta ni «Puesto 1, compartido». Quedan los nombres, «tu familia», las barras vacías, la línea de hoy y el pie. La respuesta no cambia. Con una sola Familia por encima de 0 vuelven todas. Cambia E08-REQ-62 y 64. Alternativas: dejar a todas en la posición 1. Motivo: «todos somos los primeros y nadie tiene nada» no se entiende. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-77 – «Lo de hoy se cuenta mañana», bajo el título de la semana (historia 8.3, cambia D-E08-72):** la línea pasa de debajo del pie a justo debajo de «Esta semana» o «La semana pasada», en las mismas condiciones. «Da igual ser muchos o pocos: cuenta jugar cada día» sigue al pie. Cambia E08-REQ-63. Alternativas: dejarla al final. Motivo: al final quedaba fuera de la vista en un móvil, y un niño que acaba de jugar veía la barra quieta sin saber por qué. Decidido por el orquestador; pendiente de revisión del responsable de producto.

## Assumptions

- **A-E08-1 – `today` y `nextDayAt`:** la web etiqueta y detecta el cambio de día sin zona horaria.
- **A-E08-2 – Tres migraciones:** índices en 8.1, tabla en 8.2 e índice del ranking en 8.3 (D-E08-23).
- **A-E08-3 – Lectura ascendente:** los 200 hechos son los más antiguos sin ver.
- **A-E08-4 – Orden de personas:** por el `seq` más alto de cada una.
- **A-E08-5 – Nombres de la Cita y del Huevo:** se omite una Cita con un Carogotchi no visible; `eggs` lleva `own` y `other`, que pueden ser `null`.
- **A-E08-6 – Huevos entregados:** solo salen las concesiones `pending`, así quien ya lo trajo a casa no lo vuelve a ver.
- **A-E08-7 – Capa de regalo:** `carogotchis` gana `gifted`; «recibir algo» es un Regalo, juguetes incluidos.
- **A-E08-8 – Quien descansa en el Muro:** sus entradas pasadas conservan nombre, Especie y etapa, sin Visita. No está en `carogotchis` del regreso ni es `replyTo`.
- **A-E08-9 – Primera vez:** todos empiezan con marca 0, sin fila (D-E08-23).
- **A-E08-10 – «Ver todo en el Muro»:** no marca como visto.
- **A-E08-11 – Fallos:** si la lectura del regreso falla, Casa; si falla `seen`, se sigue en la pantalla.
- **A-E08-12 – `clanDay` del resumen:** cada persona y cada Cita llevan el día de su hecho, aunque hoy la pantalla no lo pinta.
- **A-E08-13 – Ayuda desconocida:** «{autor} ayudó a {nombre}».
- **A-E08-14 – Empate por nombre:** `name_key` e `id`, como las Familias en E06.
- **A-E08-16 – Coste:** filas y CPU son estimaciones sin medir.
