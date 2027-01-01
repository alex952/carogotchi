---
title: "Cuidar un Carogotchi – Diseño técnico"
template: arch-epic
label: "Epic Technical Design"
version: 1.1.0
category: delivery
status: final
created: "2026-12-27"
updated: "2026-12-28"
sources:
  - ../epic-cuidar-un-carogotchi.md
  - ../tickets/story-las-reglas-del-cuidado-dan-siempre-el-mismo-resultado.md
  - ../tickets/story-cada-miembro-adopta-su-primer-huevo-y-lo-ve-nacer.md
  - ../tickets/story-el-carogotchi-se-cuida-enferma-y-se-recupera.md
  - ../tickets/story-el-carogotchi-crece-y-lleva-su-nombre.md
  - ../tickets/story-retirar-y-reactivar-congela-y-restaura-a-los-carogotchis.md
  - ../tickets/story-el-administrador-del-clan-lee-como-va-el-clan.md
  - ../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md
  - ../../../prd-caromagotchi/prd-caromagotchi.md
  - ../../../ux-system-caromagotchi/EXPERIENCE.md
companions:
  - contract.yaml
---

# Cuidar un Carogotchi – Diseño técnico

## Table of Contents

- [Context and inherited spine](#context-and-inherited-spine) – qué se hereda y qué decide este documento
- [Codebase grounding](#codebase-grounding) – las costuras de E01 y lo que se amplía
- [Story seam contracts](#story-seam-contracts) – rutas, reglas, permisos, reparto por historia y pruebas
- [Data schema and migrations](#data-schema-and-migrations) – tablas, índices, migraciones y limpieza
- [Reglas de tiempo y decaimiento](#reglas-de-tiempo-y-decaimiento) – la regla de un minuto, el contenido, los cuidados y los ejemplos
- [Component and state flows](#component-and-state-flows) – estados, orden de una petición, lotes y carreras
- [Invariants and decisions](#invariants-and-decisions) – AD-40 a AD-49
- [Security and privacy](#security-and-privacy) – amenazas, registros y datos de menores
- [Test strategy](#test-strategy) – qué prueba cada capa y qué no se puede probar en local
- [Portability](#portability) – qué cambia en la reserva de AWS
- [Spine impact and deferred](#spine-impact-and-deferred) – enmiendas a la columna y lo aplazado
- [Open questions](#open-questions) – decisiones pendientes de revisión
- [Assumptions](#assumptions) – lo que nadie había fijado

## Context and inherited spine

Este documento fija lo que comparten las historias 2.1 a 2.6 de [E02](../epic-cuidar-un-carogotchi.md): reglas de tiempo, tablas, rutas, permisos, costuras del almacén y lotes. La forma exacta de cada petición y respuesta está en [contract.yaml](./contract.yaml); aquí van las reglas que un esquema no expresa.

| Historia | Qué entrega | Tras |
|---|---|---|
| 2.1 – Las reglas del cuidado dan siempre el mismo resultado | `packages/rules`, `packages/content`, Día del Clan y puertas de CI. Sin rutas ni pantallas | – |
| 2.2 – Cada Miembro adopta su primer Huevo y lo ve nacer | Migraciones, hechos y recibos, adopción, «Calor», eclosión y Casa | 2.1 y la historia 1.3 de E01 |
| 2.3 – El Carogotchi se cuida, enferma y se recupera | Las seis acciones restantes, medidores, bienestar y refresco | 2.2 |
| 2.4 – El Carogotchi crece y lleva su nombre | Evolución, renombrar y lista de los Carogotchis de un Miembro | 2.3 y la historia 1.3 de E01 |
| 2.5 – Retirar y reactivar congela y restaura a los Carogotchis | Ampliación de los dos lotes de `clan` | 2.3, 2.4 y la historia 1.3 de E01 |
| 2.6 – El Administrador del Clan lee cómo va el clan | Módulo `metrics` y su pantalla | 2.3 y la historia 1.3 de E01 |

- **Capacidad:** cuidado de Carogotchis (CAP-2).
- **OKR:** familias activas (OKR-1) y constancia de cuidado (OKR-2). Las dos salen de los hechos `care.performed`.
- **Invariantes:** acceso solo del clan (INV-1), sin texto libre (INV-4), sin muerte permanente (INV-5), datos mínimos (INV-6), cada uno cuida lo suyo (INV-7), decaimiento determinista (INV-9) y estado compartido único (INV-10).

| Decisión heredada de la [columna](../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md) | Qué obliga aquí |
|---|---|
| Reglas puras y deterministas (AD-2) | Todo el juego vive en `packages/rules`, con enteros, minutos completos y sin reloj propio |
| Decaimiento perezoso (AD-3) | Las lecturas no escriben; cada transición tiene instante exacto e id determinista |
| Un solo camino (AD-4) | Todo cambio es un `POST` que valida, autoriza, lee, avanza, aplica la regla y confirma un lote |
| Lote con guardas (AD-5) | `versionIs` del Carogotchi, filas ancla y 3 intentos |
| Comandos idempotentes (AD-6) | Recibo por `(member_id, command_id)` en el mismo lote |
| Concesiones con clave única (AD-7) | El primer Huevo es la concesión `adoption:{memberId}` |
| Actividad que solo crece (AD-8) | Tabla `activity` con disparadores, ids y nunca nombres |
| Un solo Día del Clan (AD-9) | `clanDay` con `Europe/Madrid`; ningún SQL calcula fechas |
| Contenido como datos (AD-10) | Especie y cuidados en JSON; el código no compara ids de Especie |
| Autorización única (AD-11) | Ocho acciones nuevas en `policy.ts`, denegadas por defecto |
| Datos mínimos (AD-16) | El nombre de un Carogotchi no sale en registros ni en Actividad |
| Costuras para instalar y directo (AD-18) | `commitBatch` devuelve los hechos con `seq`; toda respuesta lleva `version` y `serverNow` |
| Migraciones que solo añaden (AD-19) | Cuatro migraciones nuevas, sin datos |
| Retirada reversible (AD-20) | E02 amplía los lotes de retirar y reactivar |
| Portabilidad (AD-22) | SQL portable, disparadores aparte y solo API web estándar |

## Codebase grounding

Leído en este worktree el 2026-12-27. La historia 1.3 de E01 se construye en paralelo: sus nombres pueden cambiar; la forma, no.

| Costura construida | Qué hace hoy | Qué amplía esta épica |
|---|---|---|
| `apps/api/src/store/store.ts` | `query`, `commitBatch({ guards, statements })` que devuelve `void`, `ping`; `versionIs` solo admite `families` y `members` | `facts` en el lote, `commitBatch` devuelve `{ facts }` (AD-40), `versionIs` admite `carogotchis` y guarda nueva `usageBelow` (AD-42) |
| `apps/api/src/store/commit-batch.ts` | `runWithRetry`: repite ante `RetryableStoreError`, 3 intentos y `conflict` | Nada |
| `apps/api/src/platform/cloudflare/d1-store.ts` | Traduce las guardas a inserciones en `batch_guard`; reintenta ante `CHECK` de guarda o clave única | Inserta los hechos y asigna `seq`. Una clave externa rota no es reintentable: el orden de las sentencias importa |
| `apps/api/src/http/pipeline.ts` | `runRoute` valida el cuerpo antes de leer el reloj; en `GET` no hay entrada ni acceso a la consulta de la URL | Paso de recibo (AD-41) y, en la 2.6, validación de la consulta de un `GET` (`metrics`), que es trabajo nuevo |
| `apps/api/src/http/routes.ts` | No arranca con una ruta sin `action` | Ocho rutas |
| `apps/api/src/http/policy.ts` | Objeto `rules` (acción → regla), `withSession`, `administration(roles, ...checks)`; `Resource { familyId?, memberId?, role?, version? }` | Ocho acciones y una fábrica «solo el dueño» |
| `packages/contracts/src/errors.ts` | Todos los códigos, `state_changed` incluido | Sin códigos nuevos; `details.reason` (AD-43) |
| `packages/contracts/src/clan.ts` | `displayNameSchema` (1–12), ya pensado para Carogotchis | Se reutiliza tal cual (AD-28) |
| `apps/api/migrations/` | `0001` a `0003`; la historia 1.3 añade `0004_member_retirements` | `0005` a `0007` |
| `apps/api/test/support/database.ts` y `e2e/support/database.ts` | Vacían y siembran tablas con `DELETE` | Las tablas nuevas entran en la lista; `activity` rechaza `DELETE` (ver [Test strategy](#test-strategy)) |
| `packages/` | Solo `contracts` | `rules` y `content` |
| `apps/web/src/features/entry/home-screen.tsx` | Casa provisional | La sustituye `features/home/` dentro de `app/shell.tsx` |
| `apps/web/src/app/` | Cliente de API con `apiGet`, `apiRefresh` (`X-Refresh: auto`) y `apiPost`; botones, diálogo, avisos; no hay `sheet` | `shell.tsx` y el componente `sheet` |
| `apps/web/src/app/styles.css` | Solo 7 de los 16 colores como variables CSS | Las 16 |

## Story seam contracts

### Rutas

`x-action` es el nombre en `policy.ts`, `x-codes` los códigos posibles y `example` una petición válida para el recorrido de todas las rutas que ya existe desde E01.

| Ruta | Acción | Quién | `commandId` | Historia |
|---|---|---|---|---|
| `GET /api/carogotchis` | `carogotchis.listMine` | Sesión | – | 2.2 |
| `POST /api/carogotchis/adopt` | `carogotchi.adopt` | Sesión | Sí | 2.2 |
| `POST /api/carogotchis/{id}/care` | `carogotchi.care` | Dueño | Sí | 2.2 (camino genérico; acepta `warm`), 2.3 (pruebas y web del resto) |
| `POST /api/carogotchis/{id}/hatch` | `carogotchi.hatch` | Dueño | Sí | 2.2 |
| `POST /api/carogotchis/{id}/evolve` | `carogotchi.evolve` | Dueño | Sí | 2.4 |
| `POST /api/carogotchis/{id}/rename` | `carogotchi.rename` | Dueño o administrador | No | 2.4 |
| `GET /api/members/{id}/carogotchis` | `memberCarogotchis.list` | Sesión | – | 2.4 |
| `GET /api/admin/metrics?week=n` | `metrics.read` | Administrador del Clan | – | 2.6 |

Los esquemas van en `packages/contracts/src/carogotchi.ts` (vista, peticiones, respuestas, `careActionSchema`, `stateChangedDetailsSchema`), `activity.ts` (tipos de Actividad de E02 y su `payload`) y `metrics.ts`.

### Reglas que el esquema no expresa

- **Vista y lectura:** toda respuesta con Carogotchis lleva `serverNow` y cada Carogotchi su `version` (AD-45). La vista se calcula con `advance` hasta `serverNow`. `actions` solo va en las respuestas al dueño (`listMine` y sus comandos); `memberCarogotchis.list` y el renombrado de un Carogotchi ajeno la omiten.
- **Huevo:** guarda las estadísticas `hatch` de su Especie desde la adopción. La vista las devuelve, pero la web no las pinta. `egg` solo tiene valor en la etapa `egg`; `name` es `null` solo en ella.
- **Listas:** orden estable `created_at`, `id`. `listMine` y `memberCarogotchis.list` llevan `LIMIT 50`, sin cursor.
- **`canAdopt`:** cierto si no existe la concesión `adoption:{memberId}`.
- **Adopción:** la Especie se elige con la semilla de la petición entre `adoptionSpeciesIds`. Responde 201.
- **Cuidado:** `transitions` lista, por orden de `occurredAt`, las transiciones que ese comando ha guardado: las pendientes de `advance` y las de la propia acción (`carogotchi.recovered` incluida). `care.performed` no es una transición.
- **Camino genérico:** 2.2 implementa el comando para las siete acciones a través de `rules`, sin respuestas `internal` para las distintas de `warm`; 2.3 pone las pruebas de aceptación de las acciones sin Huevo, la unión de pendientes en la lectura y la web.
- **Tope del día:** `adopt`, `care`, `hatch`, `evolve` y `rename` responden `daily_limit_reached` (409) cuando quien actúa ya suma `dailyCommandMax` comandos aceptados en el Día del Clan (también un administrador al renombrar uno ajeno). Es la última comprobación, después de que la regla acepte. Ni los rechazos ni las repeticiones idempotentes cuentan.
- **Perfil de la pantalla:** `GET /api/carogotchis` dice de quién es la lista en `memberId`. `adopt` y `rename` envían en `memberId` el perfil que muestra la pantalla (quien actúa, no el dueño): si la sesión es ya de otro, `forbidden` sin guardar nada, ni el suceso. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **Eclosión:** `name` se normaliza y valida con `displayNameSchema`. `hatch` y `evolve` sin estar listo: `state_changed` `not_ready`; `hatch` sobre un no huevo: `not_egg`; `evolve` sobre un no cría: `not_baby`.
- **Renombrar:** no ejecuta `advance` para guardar ni toca estadísticas; cambia `name` y suma 1 a `version`. La vista de la respuesta sí se calcula con `advance` en memoria, como una lectura. Con el nombre que ya tiene, responde 200 sin escribir nada, así que repetir no cambia la `version` ni anota otro suceso.
- **Un Huevo no se renombra:** `state_changed` `egg`.
- **`{id}` mal formado:** `not_found`, como uno inexistente.
- **Métricas sin `week`:** `week` es opcional; sin ella se devuelve la semana cerrada más reciente. La respuesta lleva siempre `latestClosedWeek` (entero o `null`). Sin ninguna semana cerrada, 200 `{ "week": null, "latestClosedWeek": null }` sin ningún otro campo y la web muestra «Aún no hay semanas cerradas». Una `week` pedida que no está cerrada, es menor que 1 o está mal formada: `validation_failed` con `details.fields: ["week"]`.
- **Validación de la consulta:** la tubería gana en 2.6 la validación de la consulta de un `GET`; `week` se valida donde se validaría un cuerpo, antes de `authorise`. Que la semana esté cerrada lo comprueba el manejador.
- **Códigos:** comunes `unauthenticated`, `forbidden`, `not_found`, `validation_failed`, `state_changed`, `conflict` e `internal`; `daily_limit_reached` en los cinco comandos; `pin_required` solo al renombrar un Carogotchi ajeno.

### Matriz de permisos

Todo lo que no aparece se deniega. Una sesión con PIN temporal recibe `forbidden` en todas, por la regla por defecto de AD-29.

| Acción | Sin sesión | Miembro | Administrador de Familia | Administrador del Clan | PIN reciente |
|---|---|---|---|---|---|
| `carogotchis.listMine`, `carogotchi.adopt` | `unauthenticated` | Sí, sobre sí mismo | Igual | Igual | No |
| `memberCarogotchis.list` | `unauthenticated` | Cualquier Miembro activo; retirado o inexistente, `not_found` | Igual | Igual | No |
| `carogotchi.care`, `carogotchi.hatch`, `carogotchi.evolve` | `unauthenticated` | Solo los propios; ajeno, `forbidden` (INV-7) | Igual | Igual | No |
| `carogotchi.rename` | `unauthenticated` | Solo los propios; ajeno, `forbidden` | Propios y de Miembros de su Familia; de otra Familia, `forbidden` | Cualquiera | Solo si es ajeno |
| `metrics.read` | `unauthenticated` | `forbidden` | `forbidden` | Sí | No |

El orden de las negativas es: sesión, existencia y visibilidad (`not_found`), dueño o alcance (`forbidden`) y PIN reciente (`pin_required`). El esquema ya se ha validado antes. El recurso `{id}` de las rutas de Carogotchi lo resuelve `loadVisibleCarogotchi` (AD-46); el de `/api/members/{id}/carogotchis`, una función pública de `clan` que no devuelve Miembros retirados.

`carogotchi.rename` tiene su propia regla en `policy.ts`: el dueño pasa sin PIN; si no lo es, un `family_admin` cuya Familia es la del dueño, o el `clan_admin`, pasan con PIN reciente (`pin_required` si no lo es); cualquier otro caso, `forbidden`. Un Administrador de Familia renombra los Carogotchis de cualquier Miembro de su Familia, administradores incluidos (AD-11, INV-11).

### Reparto por historia

El paso 0 se confirma antes de abrir las pistas de pruebas y de implementación. Las rutas de paso 0 quedan registradas con su `action` y responden `internal` hasta tener lógica.

| Historia | Migración | Esquemas | Paso 0 |
|---|---|---|---|
| 2.1 | Ninguna | `packages/content`: `species-schema.ts`, `care-schema.ts`, `clan-schema.ts` | Paquetes `rules` y `content` en el espacio de trabajo, tipos `CareState`, `SpeciesRules`, `CareRules`, `Transition` y `CareRefusal`, firmas vacías, los tres JSON, `clanDay`, `startOfClanDay`, las dos puertas de CI dentro de `pnpm test` y la carpeta `clan-day` en `apps/api/vitest.config.ts` |
| 2.2 | `0005_carogotchis`, `0006_activity_grants_receipts`, `0007_activity_append_only_sqlite` | `carogotchi.ts`, `activity.ts` (con los tres tipos de transición) | Migraciones, esquemas, 4 rutas (`listMine`, `adopt`, `care`, `hatch`), `facts`, `idempotent` y `receiptStatement`, `versionIs` de `carogotchis`, `usageBelow`, módulos `activity`, `grants`, `usage` y `care`, siembra de Carogotchis para las pruebas y la carpeta `adoption` en `apps/api/vitest.config.ts` |
| 2.3 | Ninguna | Sin cambios | Ninguna ruta nueva; botones y etiquetas de `e2e/support/labels.ts` y la carpeta `care` en `apps/api/vitest.config.ts` |
| 2.4 | Ninguna | `carogotchi.ts`: evolucionar, renombrar y lista | 3 rutas, sentencia del suceso `carogotchi_renamed` en `clan` y la carpeta `growth-names` en `apps/api/vitest.config.ts` |
| 2.5 | Ninguna | Sin cambios | Firmas de `retirementStatements` y `reactivationStatements` y la carpeta `care-retirement` en `apps/api/vitest.config.ts` |
| 2.6 | `0008_activity_carogotchi_type` | `metrics.ts` | 1 ruta, validación de la consulta de `GET` en la tubería (trabajo nuevo), firma de las consultas (con `listCarogotchisForMetrics`) y la carpeta `metrics` en `apps/api/vitest.config.ts` |

- **Funciones de etapa:** `packages/rules` añade a las cinco funciones de cuidado `hatch(state, now, species, care)` (2.2) y `evolve(state, now, species, care)` (2.4), porque el cambio de etapa es una regla de juego y `features` no puede contenerlas. `hatched_at` y `evolved_at` no forman parte de `CareState`: los escribe el módulo `care`.
- **`openingDay`:** nace en 2.1 con un valor provisional; una persona lo fija como paso humano de 2.6.
- **Paralelismo:** 2.1 no depende de 1.3 ni de 1.6 y puede empezar ya; 2.2 espera a 1.3, que trae `0004_member_retirements.sql`. Dentro de la épica el orden es 2.1 → 2.2 → 2.3 → 2.4 → 2.5, y 2.6 puede ir en paralelo con 2.4 o 2.5. Chocan el número de migración, `policy.ts`, la tabla de rutas, `carogotchi.ts`, `shell.tsx`, `styles.css` y `e2e/support/labels.ts`.

### Costuras de prueba

| Necesidad | Cómo |
|---|---|
| Controlar el tiempo | `createApp({ ..., clock })` y `TestClock`: la prueba avanza con `clock.advance(ms)` |
| Controlar el azar | La semilla de la petición es un puerto inyectado junto al reloj; con una sola Especie no cambia el resultado |
| Probar las reglas sin plataforma | Llamadas directas a `packages/rules` con un estado literal |
| Intercalar otro comando entre la lectura y el lote | El `Store` de prueba de E01 que ejecuta una función antes del primer `commitBatch` |
| Comprobar las transiciones pendientes | Ninguna ruta de E02 las devuelve: la prueba de aceptación llama a `listCarogotchisOf` y `readCarogotchi` por `apps/api/test/support/seams.ts` |
| Sembrar estados | SQL directo sobre `carogotchis`, `grants`, `activity` y `daily_usage`, respetando sus `CHECK` |
| Recorrido en navegador | Sin control de reloj. Ninguna cabecera ni variable del Worker cambia la hora: los estados se siembran en D1 |

## Data schema and migrations

Comprobado con SQLite el 2026-12-27: el SQL siguiente se aplica, los disparadores rechazan `UPDATE` y `DELETE`, la inserción con `seq` devuelve la fila y la limpieza de recibos funciona.

```mermaid
erDiagram
    MEMBERS ||--o{ CAROGOTCHIS : posee
    MEMBERS ||--o{ GRANTS : recibe
    CAROGOTCHIS |o--o| GRANTS : nace_de
    MEMBERS ||--o{ COMMAND_RECEIPTS : repite
    MEMBERS ||--o{ DAILY_USAGE : consume
    MEMBERS |o--o{ ACTIVITY : genera
    FAMILIES |o--o{ ACTIVITY : agrupa
    CAROGOTCHIS |o--o{ ACTIVITY : protagoniza
```

E02 usa cuatro migraciones. Las tres primeras son de la historia 2.2 y van en este orden, porque `activity` y `grants` referencian a `carogotchis`; la cuarta, `0008`, la añadió la historia 2.6 al unir sus dos pistas. El número es el previsto: si otra épica fusiona antes, la segunda renumera (AD-19). Una prueba existente (`apps/api/test/node/sql-and-migrations.test.ts`) exige números sin huecos y el patrón `^\d{4}_[a-z0-9_-]+\.sql$`; por eso 2.2 espera a la 1.3, que añade `0004_member_retirements.sql`. Esa misma prueba separa las sentencias de cada migración con una expresión que solo reconoce un disparador completo si la coincidencia empieza justo en `CREATE TRIGGER`: con un salto de línea o un comentario delante, corta el cuerpo del disparador en su `;` interior y deja un `END` suelto, así que fallaría con `0007`. El paso 0 de la historia 2.2 ajusta ese separador en la pista de tests (saltar espacios y comentarios antes de cada sentencia) antes de añadir el archivo de disparadores.

**`0005_carogotchis.sql`**

```sql
CREATE TABLE carogotchis (
  id TEXT NOT NULL PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members (id),
  species_id TEXT NOT NULL,
  name TEXT,
  stage TEXT NOT NULL CHECK (stage IN ('egg', 'baby', 'adult')),
  warmth INTEGER NOT NULL DEFAULT 0 CHECK (warmth >= 0),
  last_warmed_at INTEGER,
  food INTEGER NOT NULL CHECK (food BETWEEN 0 AND 7200),
  hygiene INTEGER NOT NULL CHECK (hygiene BETWEEN 0 AND 7200),
  happiness INTEGER NOT NULL CHECK (happiness BETWEEN 0 AND 7200),
  energy INTEGER NOT NULL CHECK (energy BETWEEN 0 AND 7200),
  asleep INTEGER NOT NULL CHECK (asleep IN (0, 1)),
  wellbeing TEXT NOT NULL CHECK (wellbeing IN ('well', 'sad', 'sick')),
  sad_since INTEGER,
  growth_minutes INTEGER NOT NULL DEFAULT 0 CHECK (growth_minutes >= 0),
  last_updated_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  hatched_at INTEGER,
  evolved_at INTEGER,
  version INTEGER NOT NULL,
  CHECK ((stage = 'egg') = (name IS NULL)),
  CHECK ((wellbeing = 'sad') = (sad_since IS NOT NULL))
) STRICT;
CREATE INDEX carogotchis_member ON carogotchis (member_id, created_at, id);
```

**`0006_activity_grants_receipts.sql`**

```sql
CREATE TABLE activity (
  seq INTEGER NOT NULL UNIQUE,
  id TEXT NOT NULL PRIMARY KEY,
  type TEXT NOT NULL,
  actor_member_id TEXT REFERENCES members (id),
  actor_family_id TEXT REFERENCES families (id),
  carogotchi_id TEXT REFERENCES carogotchis (id),
  other_carogotchi_id TEXT REFERENCES carogotchis (id),
  owner_member_id TEXT REFERENCES members (id),
  owner_family_id TEXT REFERENCES families (id),
  origin TEXT CHECK (origin IN ('normal', 'friendship')),
  clan_day TEXT NOT NULL,
  occurred_at INTEGER NOT NULL,
  recorded_at INTEGER NOT NULL,
  payload TEXT NOT NULL
) STRICT;
CREATE INDEX activity_day_type ON activity (clan_day, type);
CREATE INDEX activity_occurred ON activity (occurred_at, id);
CREATE INDEX activity_owner_seq ON activity (owner_member_id, seq);
CREATE INDEX activity_carogotchi ON activity (carogotchi_id, occurred_at);

CREATE TABLE grants (
  id TEXT NOT NULL PRIMARY KEY,
  grant_key TEXT NOT NULL UNIQUE,
  member_id TEXT NOT NULL REFERENCES members (id),
  kind TEXT NOT NULL CHECK (kind IN ('egg', 'item')),
  content_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'delivered')),
  carogotchi_id TEXT REFERENCES carogotchis (id),
  clan_day TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  delivered_at INTEGER,
  version INTEGER NOT NULL,
  CHECK ((status = 'delivered') = (delivered_at IS NOT NULL))
) STRICT;
CREATE INDEX grants_member ON grants (member_id, status, created_at);

CREATE TABLE command_receipts (
  member_id TEXT NOT NULL REFERENCES members (id),
  command_id TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  status INTEGER NOT NULL,
  response TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (member_id, command_id)
) STRICT;
CREATE INDEX command_receipts_created ON command_receipts (created_at);

CREATE TABLE daily_usage (
  member_id TEXT NOT NULL REFERENCES members (id),
  usage_type TEXT NOT NULL,
  clan_day TEXT NOT NULL,
  count INTEGER NOT NULL CHECK (count >= 0),
  PRIMARY KEY (member_id, usage_type, clan_day)
) STRICT;
```

**`0007_activity_append_only_sqlite.sql`** – específico de SQLite (AD-22), como dice el comentario de su primera línea; solo los dos disparadores.

```sql
-- SQLite only (AD-22): rewrite these triggers for any other engine.
CREATE TRIGGER activity_no_update BEFORE UPDATE ON activity
BEGIN
  SELECT RAISE(ABORT, 'activity is append only');
END;

CREATE TRIGGER activity_no_delete BEFORE DELETE ON activity
BEGIN
  SELECT RAISE(ABORT, 'activity is append only');
END;
```

**`0008_activity_carogotchi_type.sql`** – de la historia 2.6 (Decidido por el orquestador; pendiente de revisión del responsable de producto).

```sql
CREATE INDEX IF NOT EXISTS activity_carogotchi_type ON activity (carogotchi_id, type, occurred_at);
```

### Notas por columna

| Columna | Regla |
|---|---|
| `carogotchis.species_id` | Id estable de `packages/content` (AD-10); D1 no copia datos de la Especie ni su origen |
| `carogotchis.name` | Normalizado, de 1 a 12; `NULL` solo en un Huevo. No es único |
| `warmth`, `last_warmed_at` | Solo cambian en un Huevo; se conservan tras nacer |
| `food` a `energy` | Enteros de 0 a 7200, válidos a `last_updated_at` |
| `asleep` | 0 o 1. Un Huevo está despierto |
| `sad_since` | Con valor exactamente cuando `wellbeing = 'sad'` |
| `growth_minutes` | Minutos acumulados en `well` como cría. No baja nunca |
| `last_updated_at` | Último minuto completo aplicado. Nunca retrocede |
| `created_at`, `hatched_at`, `evolved_at` | Instantes históricos. `rebase` no los mueve |
| `version` | Empieza en 1; todo `UPDATE` suma 1 |
| `activity.seq` | Creciente; solo lo asigna el adaptador |
| `activity.id` | UUID v4, salvo en las transiciones: `{type}:{carogotchiId}:{occurredAt}` |
| `actor_*` | Quién actuó; vacíos en las transiciones por falta de cuidados |
| `owner_*` | Dueño y su Familia, copiados en la fila: no cambian si el Miembro cambia |
| `other_carogotchi_id` | Vacío hasta las Citas de E07 |
| `origin` | Columna propia porque OKR-4 filtra por ella (sin funciones JSON en SQL) |
| `clan_day` | `clanDay(occurred_at)` |
| `occurred_at`, `recorded_at` | Instante del hecho e instante de la petición que lo guarda |
| `grants.grant_key` | `adoption:{memberId}`. En E02, `kind = egg`, `reason = adoption` y `status = delivered` en el mismo lote. `pending` y la entrega posterior son de E05 |
| `command_receipts.response` | El cuerpo devuelto, como texto JSON |
| `daily_usage` | `usage_type = 'command'` en E02; `clan_day` es `clanDay(now)` y `count`, los comandos aceptados. La posee el módulo `usage` (`apps/api/src/features/usage/`); E06 la reutiliza para el Límite diario de cada tipo de Interacción (AD-6) |

### Índices

| Índice | Para qué |
|---|---|
| `carogotchis_member` | `listMine`, lista de un Miembro y retirada, ya en su orden estable |
| `activity.seq` (único) | `MAX(seq)` sin recorrer la tabla y el avance de «Mientras no estabas» (E08) |
| `activity_day_type` | Las dos medidas de OKR |
| `activity_carogotchi` | Nada en E02 desde `0008`; se conserva (AD-19) |
| `activity_carogotchi_type` | Los tramos de enfermedad de la contramétrica. Sin él, la consulta recorría toda la historia de cada Carogotchi. Decidido por el orquestador; pendiente de revisión del responsable de producto |
| `activity_occurred` | Orden del Muro (E08) |
| `activity_owner_seq` | Hechos sobre lo propio (E08) |
| `grants.grant_key` (único) | Una sola adopción y `canAdopt` |
| `grants_member` | Huevos pendientes (E05) |
| Clave primaria de `command_receipts` | Una sola ejecución por intención |
| `command_receipts_created` | La limpieza |
| Clave primaria de `daily_usage` | Leer el uso del día, la guarda `usageBelow` y el `ON CONFLICT` |

`activity_occurred`, `activity_owner_seq` y `grants_member` no los lee nada en E02; se crean con la tabla porque su forma la fija la columna.

### Limpieza

Los recibos de más de 7 días los borra el flujo semanal de la historia 1.6. E02 añade esta sentencia a su archivo SQL de limpieza si ya existe; si no, 1.6 debe incluirla. `:now` es el instante en milisegundos. El juego es correcto sin limpieza.

```sql
DELETE FROM command_receipts WHERE created_at <= :now - 604800000;
```

`activity`, `grants`, `carogotchis` y `daily_usage` (una fila por Miembro y día de juego) no se limpian. Como referencian a `members` y `families`, ninguna de esas filas se puede borrar después de tener hechos.

## Reglas de tiempo y decaimiento

Todo es entero y determinista. Las cuatro estadísticas (`food` Comida, `hygiene` Limpieza, `happiness` Alegría, `energy` Energía) van de 0 a `STAT_MAX = 7200`; más es mejor.

- **Medidor:** `meter = ceil(valor / 1440)`, de 0 a 5 segmentos. 0 → 0; 1 a 1440 → 1; 5761 a 7200 → 5.
- **Baja:** `valor <= LOW = 1440`. El medidor se ve `brick` con «!».
- **Minutos completos:** `m = floor((now - last_updated_at) / 60000)`, contados desde `last_updated_at` y no desde una rejilla. Tras aplicar, `last_updated_at += m * 60000`; los segundos sobrantes cuentan para la siguiente vez. Si `now < last_updated_at`, `m = 0` y nada cambia.

### La regla de un minuto

`advance` calcula por tramos entre umbrales, pero el resultado debe ser idéntico a aplicar este paso `m` veces. Para una etapa `baby` o `adult`, en el minuto `k` (`t_k = last_updated_at + k * 60000`):

1. **Tasas** de la Especie y la etapa. Despierto: restar `awake.food`, `awake.hygiene`, `awake.happiness` y `awake.energy`. Dormido: restar `asleep.food`, `asleep.hygiene` y `asleep.happiness` y **sumar** `asleep.energyGain`. Recortar cada valor a [0, 7200].
2. **Despertar:** si está dormido y `energy == 7200`, `asleep = false`; el minuto siguiente usa tasas de despierto.
3. **Bienestar:**
   - Si está `sick`, sigue `sick`: solo «Curar» lo saca.
   - Si no y alguna estadística está baja: de `well` pasa a `sad` con `sad_since = t_k` y transición `carogotchi.became_sad` en `t_k`; si ya estaba `sad` y `t_k - sad_since >= 1440 minutos`, pasa a `sick` con `sad_since = null` y transición `carogotchi.became_sick` en `t_k`.
   - Si no hay ninguna baja: `well` y `sad_since = null`. Volver de `sad` a `well` no genera hecho.
4. **Crecimiento:** si la etapa es `baby` y el bienestar tras el paso 3 es `well`, `growth_minutes += 1`.

- Un Huevo no tiene nada que decaiga: `advance` solo mueve `last_updated_at`. Siempre está `well`.
- `advance` nunca cambia la etapa. Informa `hatchReady` (huevo con `warmth >= warmthToHatch`) y `evolveReady` (cría con `growth_minutes >= minutesWellToEvolve`).
- `payload` de `became_sad`: `{ "stats": [...] }`, las bajas en ese minuto en orden `food`, `hygiene`, `happiness`, `energy`.
- **Coste:** como mucho unos 12 tramos (dos umbrales por estadística, un despertar, y un paso a enfermo), sin depender de los días transcurridos.

### Contenido

Datos de `packages/content`, validados con Zod en CI.

`src/care.json`:

```json
{ "statMax": 7200, "segment": 1440, "low": 1440, "sickAfterSadMinutes": 1440, "dailyCommandMax": 400,
  "actions": {
    "feed":  { "food": 2880 },
    "clean": { "hygiene": 4320 },
    "play":  { "happiness": 2880, "energyCost": 720 },
    "heal":  { "floor": 2880 }
  } }
```

`src/species/musguin.json`, la primera y única Especie de E02 (E05 añade el catálogo y `rarity`):

```json
{ "id": "musguin", "name": "Musguín", "origin": "normal", "retired": false,
  "egg": { "warmthToHatch": 5, "warmIntervalMinutes": 0 },
  "hatch": { "food": 4320, "hygiene": 5760, "happiness": 5760, "energy": 7200 },
  "stages": {
    "baby":  { "awake": { "food": 3, "hygiene": 2, "happiness": 3, "energy": 2 },
               "asleep": { "food": 1, "hygiene": 1, "happiness": 0, "energyGain": 10 },
               "minutesWellToEvolve": 4320 },
    "adult": { "awake": { "food": 2, "hygiene": 2, "happiness": 2, "energy": 2 },
               "asleep": { "food": 1, "hygiene": 1, "happiness": 0, "energyGain": 10 } } } }
```

`src/clan.json`: `{ "timeZone": "Europe/Madrid", "openingDay": "2027-01-04", "adoptionSpeciesIds": ["musguin"] }`. `openingDay` es un lunes provisional que una persona fija con un commit antes de abrir.

Los esquemas están junto a los JSON (`care-schema.ts`, `clan-schema.ts` y `species-schema.ts`) y son estrictos; `src/data.ts` los aplica al importarse.

Los ids son estables y se retiran con `retired: true`. El código nunca compara con un id de Especie. Un cambio de tasas se aplica al tiempo aún no guardado.

### Cuidados

`applyCare` se llama siempre tras `advance` hasta `now`.

| `action` | Tecla | Efecto | Disponible si | Si no, `details.reason` |
|---|---|---|---|---|
| `warm` | Calor | `warmth += 1`, `last_warmed_at = now` | Etapa `egg`, `warmth < warmthToHatch` y pasados `warmIntervalMinutes` desde `last_warmed_at` | `not_egg`; `not_needed`; `cooling` |
| `feed` | Comer | `food += 2880`, tope 7200 | No huevo, despierto y medidor de Comida < 5 (valor <= 5760) | `egg`, `asleep`, `not_needed` |
| `clean` | Baño | `hygiene += 4320`, tope 7200 | No huevo, despierto y medidor de Limpieza < 5 | `egg`, `asleep`, `not_needed` |
| `play` | Jugar | `happiness += 2880`, tope 7200; `energy -= 720` | No huevo, despierto, no `sick`, medidor de Alegría < 5 y `energy - 720 > 1440` (`energy >= 2161`) | `egg`, `asleep`, `sick`, `not_needed`, `too_tired` |
| `sleep` | Dormir | `asleep = true` | No huevo, despierto y medidor de Energía < 5 | `egg`, `asleep`, `not_needed` |
| `wake` | Arriba | `asleep = false` | No huevo y dormido | `egg`, `awake` |
| `heal` | Curar | Sale de `sick`; cada estadística por debajo de 2880 sube a 2880, con tope 7200 | No huevo y `sick`, dormido o despierto; no lo despierta | `egg`, `not_sick` |

- **Orden de los motivos:** `egg` / `not_egg`, `asleep` / `awake`, `sick` / `not_sick`, `not_needed`, `too_tired`, `cooling`.
- **Bienestar tras la acción:** si no está `sick`, `sad` cuando alguna estadística está baja (conserva `sad_since` si ya lo estaba; si no, `sad_since = last_updated_at` y hecho `became_sad`) o `well` cuando ninguna. Con estas cifras, una acción nunca provoca `sad`.
- **Curar** deja siempre `well` y registra `carogotchi.recovered` con `{ "by": "owner" }` y `occurred_at = max(now, last_updated_at)`.
- Cuidar es siempre gratis y sin Objetos (A-12); el único límite es el tope diario de comandos. Toda acción aceptada registra `care.performed` con `{ "action": … }`, `warm` incluida, **salvo `wake`** («Arriba»), que no registra ningún hecho de Actividad propio.

**Firmas de `packages/rules/src/care.ts`**, sin E/S, reloj, azar ni `Intl`:

```ts
type Transition =
  | { type: 'carogotchi.became_sad'; occurredAt: number; stats: StatName[] }
  | { type: 'carogotchi.became_sick'; occurredAt: number }
  | { type: 'carogotchi.recovered'; occurredAt: number; by: 'owner' };
type StageResult =
  | { ok: true; state: CareState }
  | { ok: false; reason: 'not_egg' | 'not_baby' | 'not_ready' };

advance(state: CareState, now: number, species: SpeciesRules, care: CareRules):
  { state: CareState; transitions: Transition[]; hatchReady: boolean; evolveReady: boolean }
applyCare(state: CareState, action: CareAction, ctx: { by: 'owner'; now: number }, species: SpeciesRules, care: CareRules):
  { ok: true; state: CareState; transitions: Transition[] } | { ok: false; reason: CareRefusal }
availableActions(state: CareState, now: number, species: SpeciesRules, care: CareRules): Record<CareAction, 'ok' | CareRefusal>
hatch(state: CareState, now: number, species: SpeciesRules, care: CareRules): StageResult
evolve(state: CareState, now: number, species: SpeciesRules, care: CareRules): StageResult
rebase(state: CareState, deltaMs: number): CareState
metersOf(state: CareState, care: CareRules): { food: number; hygiene: number; happiness: number; energy: number }
transitionId(carogotchiId: string, transition: Transition): string // {type}:{carogotchiId}:{occurredAt}
```

`CareState` es `{ stage, warmth, lastWarmedAt, food, hygiene, happiness, energy, asleep, wellbeing, sadSince, growthMinutes, lastUpdatedAt }`. `now` llega en `ctx` y en `availableActions` porque `warm` lo necesita y `rules` no tiene reloj. Con `warmIntervalMinutes = 0` o `lastWarmedAt = null` nunca hay `cooling`. `rebase` suma `deltaMs` a `lastUpdatedAt`, `sadSince` y `lastWarmedAt` cuando tienen valor. `hatched_at` y `evolved_at` no forman parte de `CareState`: los escribe el módulo `care`, como el nombre.

`clanDay(now: number): string` vive en `apps/api/src/features/activity/clan-day.ts` (usa `Intl.DateTimeFormat` con la zona de `clan.json`; `rules` no puede). Junto a él, `startOfClanDay(day): number`, el instante UTC en que empieza ese día local, que solo usa `metrics`.

### Etapas

| Paso | Comando | Exige | Resultado |
|---|---|---|---|
| Adopción | `adopt` | No existe `adoption:{memberId}` | Huevo sin nombre con `warmth = 0`; hechos `egg.granted` (`{ speciesId, reason: "adoption" }`, `origin` de la Especie) y `carogotchi.adopted` |
| Incubación | `care` `warm` | Ver la tabla de cuidados | 5 veces sin espera en Musguín; con el medidor lleno, `hatchReady` |
| Eclosión | `hatch` | `hatchReady` | `baby` con las estadísticas `hatch`, despierto, `well`, `growth_minutes = 0`, `hatched_at = now`, `name`; hecho `carogotchi.hatched` (`{ speciesId }`, `origin`). `last_updated_at` no cambia |
| Evolución | `evolve` | `baby` y `evolveReady` | `adult`, `evolved_at = now`; estadísticas y sueño no cambian; hecho `carogotchi.evolved` |

La cría necesita 4320 minutos acumulados en `well`. Los minutos en `sad` o `sick` no cuentan y lo acumulado no se pierde.

### Ejemplos numéricos

Son pruebas de `rules`. Cada cifra se ha comprobado el 2026-12-27 simulando la regla minuto a minuto. `L` es el `last_updated_at` inicial. Salvo que se diga otra cosa: cría de Musguín (despierta 3/2/3/2, dormida 1/1/0/+10), despierta, `well`, `sad_since = null`, `growth_minutes = 0`. Las estadísticas se escriben en orden `food`/`hygiene`/`happiness`/`energy`.

**A – Un día sin visitas**

| | |
|---|---|
| Entrada | 7200/7200/7200/7200; `now = L + 1440 min` |
| Cálculo | `food` 7200 − 3×1440 = 2880; `hygiene` 7200 − 2×1440 = 4320; `happiness` 2880; `energy` 4320 |
| Esperado | 2880/4320/2880/4320, medidores 2/3/2/3, `well`, sin transiciones, `growth_minutes` 1440 |
| Variante | `now = L + 1440 min + 59 s`: lo mismo y `last_updated_at = L + 1440 min` |

**B – Abandono**

Entrada: 7200/7200/7200/7200.

| `now` | Cálculo | Esperado |
|---|---|---|
| `L + 1919 min` | `food` = `happiness` = 7200 − 3×1919 = 1443; `hygiene` = `energy` = 3362 | `well`, sin transiciones, `growth_minutes` 1919 |
| `L + 1920 min` (32 h) | 7200 − 3×1920 = 1440 | `sad`, `sad_since = L + 1920 min`, `became_sad` con `stats: ["food", "happiness"]`; 1440/3360/1440/3360; `growth_minutes` 1919 |
| `L + 2400 min` | `food` 7200 − 3×2400 = 0; `hygiene` 2400 | 0/2400/0/2400, `sad` |
| `L + 2880 min` | `hygiene` 7200 − 2×2880 = 1440 | 0/1440/0/1440, `sad`, sin transición nueva |
| `L + 3359 min` | 1439 minutos triste | 0/482/0/482, `sad` |
| `L + 3360 min` (56 h) | 3360 − 1920 = 1440 | 0/480/0/480, `sick`, `sad_since = null`, `became_sick` en `L + 3360 min` |
| `L + 4320 min` (72 h) | Todo recortado a 0 | 0/0/0/0, `sick`, dos transiciones en total, `growth_minutes` 1919 |

**C – Dormir**

Entrada: 5000/5000/5000/1000, dormida, `sad` (Energía baja) con `sad_since = L`.

| `now` | Cálculo | Esperado |
|---|---|---|
| `L + 44 min` | `energy` 1000 + 10×44 = 1440 | 4956/4956/5000/1440, sigue `sad` |
| `L + 45 min` | `energy` 1450 > 1440, ninguna baja | 4955/4955/5000/1450, `well`, `sad_since = null`, sin hecho |
| `L + 620 min` | (7200 − 1000) / 10 = 620; `food` 5000 − 620 = 4380 | 4380/4380/5000/7200, despierta, `growth_minutes` 576 (minutos 45 a 620) |
| `L + 720 min` | 100 minutos despierta: 4380 − 300, 4380 − 200, 5000 − 300, 7200 − 200 | 4080/4180/4700/7000, `well`, `growth_minutes` 676 |

Avanzar de `L` a `L + 620 min` y de ahí a `L + 720 min` da exactamente el mismo estado que avanzar de una vez.

**D – Recién nacido**

Entrada: la de una eclosión, 4320/5760/5760/7200 (medidores 3/4/4/5).

| `now` | Cálculo | Esperado |
|---|---|---|
| `L + 959 min` | `food` 4320 − 3×959 = 1443 | 1443/3842/2883/5282, `well` |
| `L + 960 min` (16 h) | 4320 − 3×960 = 1440 | 1440/3840/2880/5280, medidores 1/3/2/4, `became_sad` con `stats: ["food"]`, `growth_minutes` 959 |
| `L + 2400 min` | 960 + 1440 | 0/960/0/2400, `sick`, `became_sick` en `L + 2400 min` |

**E – Curar**

| Paso | Entrada | Esperado |
|---|---|---|
| 1. `heal` | 0/0/0/0, `sick` | 2880/2880/2880/2880, `well`, `sad_since = null`, transición `recovered` |
| 2. `feed` | 2880 ≤ 5760 | `food` 2880 + 2880 = 5760 |
| 3. `feed` | 5760 ≤ 5760 (medidor 4) | `food` min(8640, 7200) = 7200 |
| 4. `feed` | 7200, medidor 5 | `ok: false`, `reason: "not_needed"` |

**F – Retirar y reactivar (AD-20)**

Entrada: 7200/7200/7200/7200.

| Paso | Cálculo | Esperado |
|---|---|---|
| Retirar en `retired_at = L + 90 s` | 1 minuto aplicado, sobran 30 s | 7197/7198/7197/7198, `last_updated_at = L + 60 s`, `growth_minutes` 1 |
| Reactivar 10 días después | `Δ = 864 000 000 ms` | `last_updated_at = L + 60 s + Δ` |
| Leer en `reactivated_at + 30 s` = `L + 120 s + Δ` | (`L + 120 s + Δ`) − (`L + 60 s + Δ`) = 60 s: 1 minuto | 7194/7196/7194/7196, `growth_minutes` 2 |

El resultado es idéntico al de avanzar 120 s sin retirada y sumar `Δ` a los instantes.

Variante con instantes de estado: entrada 1000/7200/7200/7200, `sad`, `sad_since = L − 600 min`. Retirar en `L + 90 s` deja 997/7198/7197/7198. Tras el `rebase`, `sad_since = L − 600 min + Δ`, la lectura da 994/7196/7194/7196 y `became_sick` llega en `L + 840 min + Δ`, no antes.

**G – Día del Clan (`Europe/Madrid`)**

| Instante UTC | `clanDay` |
|---|---|
| `2027-03-27T22:59:59Z` | `2027-03-27` |
| `2027-03-27T23:00:00Z` | `2027-03-28` |
| `2027-03-28T21:59:59Z` | `2027-03-28` |
| `2027-03-28T22:00:00Z` | `2027-03-29` |
| `2027-10-30T21:59:59Z` | `2027-10-30` |
| `2027-10-30T22:00:00Z` | `2027-10-31` |
| `2027-10-31T22:59:59Z` | `2027-10-31` |
| `2027-10-31T23:00:00Z` | `2027-11-01` |

El horario de verano empieza el 28 de marzo de 2027 (ese día dura 23 horas) y acaba el 31 de octubre (25 horas). `startOfClanDay("2027-03-29")` es `2027-03-28T22:00:00Z`. El decaimiento no depende del Día del Clan ni de la hora local.

## Component and state flows

### Etapa y bienestar

```mermaid
stateDiagram-v2
    state "Etapa" as E {
        [*] --> egg : adopt
        egg --> baby : hatch, con hatchReady
        baby --> adult : evolve, con evolveReady
    }
    state "Bienestar (baby y adult)" as B {
        [*] --> well : nace
        well --> sad : alguna estadística baja
        sad --> well : ninguna baja
        sad --> sick : 1440 minutos seguidos triste
        sick --> well : heal
    }
    state "Sueño" as S {
        [*] --> awake
        awake --> asleep : sleep, con medidor de Energía menor que 5
        asleep --> awake : wake o energy llega a 7200
    }
```

Los tres ejes son independientes. Un Carogotchi puede dormir estando `sad` o `sick`. «Curar» no lo despierta.

### Orden de una petición

El de E01, con dos pasos nuevos en negrita.

1. Ruta de operador: comprobar el secreto.
2. `POST` sin `Origin` igual a `PUBLIC_ORIGIN`: `forbidden`.
3. Limitador por IP, solo en las rutas de acceso.
4. Validar el esquema del cuerpo o de la consulta: `validation_failed`.
5. Leer el reloj una vez y generar la semilla.
6. Por intento: resolver el actor, `loadResource` (con `loadVisibleCarogotchi` en las rutas de Carogotchi) y `authorise`.
7. Renovar sesión y pase, salvo con `X-Refresh: auto`.
8. **Si la ruta es `idempotent`, leer el recibo `(memberId, commandId)`.** Mismo hash: devolver la respuesta guardada. Otro hash: `validation_failed`.
9. Manejador: leer, **ejecutar `advance` hasta `now`**, aplicar la regla, comprobar el tope del día y confirmar un lote con guardas, sentencias, hechos y recibo. En una lectura, `advance` en memoria y sin lote.

El recibo se lee después de autorizar: quien ya no puede actuar no recupera respuestas guardadas. Un `RetryableStoreError` repite desde el paso 6.

### Lotes de cada comando

`actor` es `memberActive` del Miembro que actúa. El adaptador ejecuta guardas, sentencias en su orden, hechos y, al final, vacía `batch_guard`. Reglas de todo comando:

- **Versión guardada:** el manejador lee la fila una vez por intento y guarda con `versionIs` exactamente la versión que ha juzgado. Si la fila que leyó `loadResource` y la del manejador difieren en `version`, el manejador lanza `RetryableStoreError`.
- **Fecha de los hechos:** todo hecho que escribe un comando lleva `occurred_at = max(now, last_updated_at)`, así una recuperación nunca queda fechada antes que su enfermedad cuando dos peticiones se cruzan. Las transiciones por falta de cuidados llevan su minuto exacto.
- **Tope del día:** `usage` es la guarda `usageBelow { memberId, usageType: 'command', clanDay, max: dailyCommandMax }` del Miembro que actúa (cierta si la fila no existe o `count < max`) y la sentencia `INSERT INTO daily_usage (member_id, usage_type, clan_day, count) VALUES (?, ?, ?, 1) ON CONFLICT (member_id, usage_type, clan_day) DO UPDATE SET count = daily_usage.count + 1`.

| Comando | Guardas | Sentencias, en orden | Hechos |
|---|---|---|---|
| `carogotchi.adopt` | `actor`, `usageBelow` | Insertar Carogotchi; insertar `grants` (`adoption:{memberId}`); `members.version + 1`; uso del día; recibo | `egg.granted`, `carogotchi.adopted` |
| `carogotchi.care` | `actor`, `versionIs` del Carogotchi, `usageBelow` | Guardar estado avanzado y resultado (`version + 1`); uso del día; recibo | Transiciones pendientes, `care.performed` (no con `wake`) y `carogotchi.recovered` si cura |
| `carogotchi.hatch` | `actor`, `versionIs`, `usageBelow` | Guardar etapa, nombre y estado; uso del día; recibo | Transiciones pendientes y `carogotchi.hatched` |
| `carogotchi.evolve` | `actor`, `versionIs`, `usageBelow` | Guardar etapa y estado; uso del día; recibo | Transiciones pendientes y `carogotchi.evolved` |
| `carogotchi.rename` | `actor` (con rol si administra), `memberActive` del dueño si es ajeno, `versionIs`, `usageBelow` | `name`, `version + 1`; uso del día; si es ajeno, suceso `carogotchi_renamed` | Ninguno |
| `member.retire` (ampliado) | Las de E01 y `versionIs` de cada Carogotchi | Las de E01 y el estado avanzado hasta `retired_at` de cada uno. En el tercer intento, o si un Carogotchi no se puede leer o avanzar, solo las de E01 (D-E02-27) | Sus transiciones |
| `member.reactivate` (ampliado) | Las de E01 y `versionIs` de cada Carogotchi | Las de E01 y, de cada uno, `rebase(advance(estado, retired_at), Δ)` (D-E02-28) | Los cambios de bienestar que la retirada no guardó, en su minuto exacto y nunca después de `retired_at`; `recorded_at` es la petición. Ninguno si la retirada los guardó |

El Carogotchi se inserta **antes** que la concesión porque `grants.carogotchi_id` lo referencia: al revés, la clave externa falla y el error no es reintentable. La sentencia de `members.version` y la del suceso de seguridad las construye `clan`; la de `grants`, el módulo `grants`; las de `daily_usage`, el módulo `usage`; las de `activity`, solo el adaptador a partir de los hechos. Renombrar con el mismo nombre no escribe y no cuenta.

**Columnas que rellena cada hecho**

| Tipo | Autor | Dueño | `carogotchi_id` | `origin` | `payload` | `occurred_at` |
|---|---|---|---|---|---|---|
| `egg.granted` | Sí | Sí | El Huevo nuevo | De la Especie | `{ speciesId, reason }` | `max(now, last_updated_at)` |
| `carogotchi.adopted` | Sí | Sí | Sí | – | `{}` | `max(now, last_updated_at)` |
| `care.performed` | Sí | Sí | Sí | – | `{ action }` | `max(now, last_updated_at)` |
| `carogotchi.hatched` | Sí | Sí | Sí | De la Especie | `{ speciesId }` | `max(now, last_updated_at)` |
| `carogotchi.evolved` | Sí | Sí | Sí | – | `{}` | `max(now, last_updated_at)` |
| `carogotchi.recovered` | Sí | Sí | Sí | – | `{ by: "owner" }` | `max(now, last_updated_at)` |
| `carogotchi.became_sad` | No | Sí | Sí | – | `{ stats }` | El minuto exacto |
| `carogotchi.became_sick` | No | Sí | Sí | – | `{}` | El minuto exacto |

«Autor» son `actor_member_id` y `actor_family_id`; «Dueño», `owner_member_id` y `owner_family_id`. Todos llevan `clan_day` y `recorded_at = now`.

### Carreras

| N.º | Carrera | Qué la resuelve | Qué recibe quien pierde |
|---|---|---|---|
| 1 | Dos cuidados a la vez sobre el mismo Carogotchi | `versionIs`; el segundo se repite con el estado nuevo | Éxito o `state_changed` con su motivo |
| 2 | El mismo `commandId` entregado dos veces a la vez | Clave primaria del recibo; al releer lo encuentra | La respuesta guardada |
| 3 | El mismo `commandId` con otro cuerpo | El hash del recibo | `validation_failed` |
| 4 | Adopción desde dos dispositivos con `commandId` distintos | Clave única de `grants` | `state_changed` `already_adopted`; la web lee el Huevo |
| 5 | Cuidar a la vez que retiran al dueño | Si gana el cuidado, la retirada falla `versionIs` y se repite con el estado nuevo; el tercer intento retira sin tocar los Carogotchis (D-E02-27). Si gana la retirada, el cuidado falla `memberActive` | El cuidado, `unauthenticated`: su sesión ya no existe |
| 6 | Dos eclosiones o dos evoluciones | `versionIs` | `state_changed` `not_egg` o `not_baby` |
| 7 | Renombrado por un administrador a la vez que un cuidado | `versionIs`; el que pierde se repite | Nada: se aplican los dos |
| 8 | Renombrar a la vez que quitan el cargo al administrador | `memberActive` con rol; al repetir se resuelve otra vez el actor | `unauthenticated`, porque `member.setRole` borra sus sesiones |
| 9 | Reloj de la petición anterior a `last_updated_at` | `advance` no cambia nada y la acción se aplica sobre lo guardado | Nada; `last_updated_at` no retrocede |
| 10 | Lectura durante una escritura | La lectura no escribe | El estado anterior o el nuevo, nunca uno parcial |
| 11 | Reactivar a la vez que la lectura de otro Miembro | El lote de reactivación es atómico | Hasta confirmar, `not_found`; después, el estado con `rebase` |
| 12 | Una transición ya guardada por otro comando | `versionIs` falla normalmente primero; la clave única de `activity` con el id determinista es la última defensa | Se repite desde la lectura. Una prueba que siembra la fila que colisiona recibe `conflict` tras 3 intentos |
| 13 | Recibo guardado y respuesta perdida por mala cobertura | El reintento con el mismo `commandId` | La respuesta guardada; no hay doble efecto |
| 14 | `hatch` o `evolve` a la vez que un `care` | `versionIs`; el que pierde se repite con el estado nuevo | Éxito o `state_changed` con su motivo |
| 15 | Renombrar a la vez que retiran al dueño | `memberActive` del dueño | Quien renombraba lo suyo, `unauthenticated` (su sesión ya no existe); un administrador, `not_found`, sin suceso. Decidido por el orquestador; pendiente de revisión del responsable de producto |
| 16 | Adopción a la vez que un comando de administrador sobre el mismo Miembro | La adopción suma 1 a `members.version` | El comando del administrador se repite y se aplica |

Una adopción que compite con una retirada no la hace fallar: desde la historia 1.3 la retirada no guarda con `versionIs` del Miembro, así que las dos se aplican aunque la retirada no haya leído el Huevo nuevo. Ese Huevo queda congelado igual, porque nada depende de la lista que leyó la retirada: todo comando de juego exige `memberActive` del dueño (`versionIs` solo no basta tras una retirada en el tercer intento), ninguna ruta resuelve los Carogotchis de un retirado y la reactivación ajusta todos hasta `retired_at` antes de desplazarlos (D-E02-27 y D-E02-28, `apps/api/test/CONTRACTS-2.5.md`). Decidido por el orquestador; pendiente de revisión del responsable de producto.

### Refresco en la web

La web no predice: muestra lo que devuelve el servidor. Refresca al recuperar el foco y cada 60 s con la pestaña visible, con `X-Refresh: auto`, que no renueva la sesión. Descarta una respuesta cuya `version` sea menor que la mostrada o, a igual `version`, cuyo `serverNow` sea menor.

### Pantallas

El detalle de textos y aspecto es de `EXPERIENCE.md` y `DESIGN.md`. Aquí, lo que condiciona el código:

- `apps/web/src/app/shell.tsx` registra pestañas y solo pinta la barra con 2 o más; en E02 solo existe Casa.
- `features/home/` tiene los estados sin Carogotchi, Huevo, eclosión, cría o adulto y evolución lista.
- Una tecla no disponible lleva `aria-disabled`, se puede tocar y explica `actions[acción]` en un aviso. El texto se elige por `reason`.
- `ProvisionalPet` pinta tres SVG de 32×32 (huevo, cría y adulto) hasta que E03 traiga `Sprite`. E03 ya lo ha sustituido por `PetScene` y `Sprite`.

## Invariants and decisions

La numeración es la de esta épica: AD-40 a AD-49. E01 usa AD-23 a AD-31 y tiene reservadas AD-32 a AD-39.

### AD-40 – Los hechos pasan por el almacén

- **Binds:** 2.2 a 2.5, E04 a E08, E10
- **Prevents:** un `seq` asignado en dos sitios, hechos con `payload` sin validar o SQL sobre `activity` repartido por `features`.
- **Rule:** `Batch` gana `facts?: readonly NewFact[]` y `commitBatch` devuelve `{ facts: ConfirmedFact[] }`, cada hecho con su `seq`. Solo el adaptador asigna `seq`: en D1, `INSERT … SELECT COALESCE(MAX(seq), 0) + 1 … RETURNING seq`; en DSQL, con una fila contador. `features` construye los hechos con `newFact(...)`, la función pública del módulo `activity`, que valida el `payload` con el esquema de su tipo. Un id repetido hace fallar el lote como clave única y se reintenta desde la lectura; es la última defensa, porque `versionIs` falla normalmente antes.
- **Why:** AD-18 pide que `commitBatch` devuelva los hechos confirmados y AD-22, que `seq` sea del adaptador. La fórmula sirve en D1 porque ejecuta los lotes de uno en uno.

### AD-41 – Los recibos viven en la tubería

- **Binds:** 2.2 a 2.4, E04 a E07
- **Prevents:** que cada comando resuelva los reintentos a su manera o que una repetición duplique un efecto.
- **Rule:** Una ruta declara `idempotent: true` y su esquema exige `commandId` (UUID). En cada intento, tras autorizar, se lee el recibo `(memberId, commandId)`. Con el mismo `request_hash` se devuelven el estado y el cuerpo guardados sin ejecutar nada; con otro, `validation_failed` con `details.fields: ["commandId"]`. Si no existe, el manejador añade a su lote `receiptStatement(call, status, body)` de `apps/api/src/store/receipts.ts`. `request_hash` es el SHA-256 en hexadecimal de `action + "\n" + id de ruta o cadena vacía + "\n" + JSON canónico del cuerpo validado, con las claves ordenadas`. Solo se guarda lo que confirma un lote: un rechazo no deja recibo y repetirlo se evalúa de nuevo. La respuesta repetida lleva el `serverNow` original.
- **Why:** AD-6. Un solo punto hace que E04 a E07 hereden la idempotencia con una línea.

### AD-42 – Guardas: `versionIs` de `carogotchis` y `usageBelow`

- **Binds:** 2.2 a 2.5, E06
- **Prevents:** guardas por cada regla, adopciones dobles por una comprobación previa al lote y un Miembro que agote las escrituras del día.
- **Rule:** E02 extiende `versionIs` a la tabla `carogotchis` y añade la guarda con nombre `usageBelow { memberId, usageType, clanDay, max }`, cierta si la fila de `daily_usage` no existe o `count < max`. El mismo lote escribe esa fila con `ON CONFLICT … DO UPDATE SET count = daily_usage.count + 1`: como la sentencia escribe lo que la guarda lee, un almacén con aislamiento por instantánea también detecta el conflicto. La ausencia de adopción la decide la clave única `grants.grant_key` y el lote de adopción suma 1 a la `version` del Miembro como fila ancla. Todo comando de juego lleva `memberActive` del actor; el renombrado por un administrador, además, el del dueño. Cada comando guarda la versión que ha juzgado (ver [Lotes de cada comando](#lotes-de-cada-comando)).
- **Why:** AD-5, AD-6 y AD-22: el límite se comprueba al leer y la guarda lo vuelve a comprobar dentro del lote.

### AD-43 – Motivo en `state_changed`

- **Binds:** 2.2 a 2.4, E04 a E07
- **Prevents:** un código de error por cada regla de juego o textos decididos en el servidor.
- **Rule:** E02 no añade códigos. `state_changed` lleva `details` `{ "reason": … }` con la lista cerrada `egg`, `not_egg`, `not_baby`, `asleep`, `awake`, `sick`, `not_sick`, `not_needed`, `too_tired`, `cooling`, `not_ready` y `already_adopted`. La web decide el texto por `reason` y refresca.
- **Why:** el código ya significa «lo que veías ha cambiado o no vale»; el motivo es lo único que la web necesita además.

### AD-44 – Respuestas tolerantes

- **Binds:** toda épica desde E02
- **Prevents:** que añadir un campo rompa las pestañas abiertas con la web anterior.
- **Rule:** Los esquemas de respuesta nuevos de `packages/contracts` son objetos que ignoran claves desconocidas (`z.object`, no `z.strictObject`). Las peticiones siguen siendo estrictas. `Me` no cambia.
- **Why:** AD-19 aplicado a contratos. Responde hacia delante la pregunta abierta de E01 sobre `meSchema`, sin tocar `Me`.
- **Aclaración (2027-01-01, historia 9.2):** quien lee una respuesta es siempre tolerante. `Me` y las demás de E01 conservan su esquema estricto, al que las pruebas sujetan a la API, y la web las lee con `tolerant` (`packages/contracts/src/tolerant.ts`), que deja fuera las claves que no conoce.

### AD-45 – Vista pública y lectura sin escritura

- **Binds:** 2.2 a 2.5, E03, E06, E07, E08, E10
- **Prevents:** consultas que escriben, pantallas que retroceden o una web que calcula por su cuenta.
- **Rule:** Toda respuesta con Carogotchis lleva `serverNow` y cada uno su `version`. La lectura aplica `advance` en memoria y no escribe. La web descarta lo más antiguo, no predice y refresca al recuperar el foco y cada 60 s sin renovar la sesión.
- **Why:** AD-3 y AD-18, con INV-9 e INV-10.

### AD-46 – Visibilidad en un solo sitio

- **Binds:** 2.2 a 2.6, E03 a E08, E10
- **Prevents:** que una épica enseñe o deje tocar el Carogotchi de un Miembro retirado.
- **Rule:** `loadVisibleCarogotchi(store, id)` del módulo `care` resuelve el recurso `{ memberId: dueño, familyId: su Familia, version }` solo si el dueño está activo. Si el Carogotchi no existe, el id está mal formado o el dueño está retirado, `not_found` para todos. Las consultas públicas `listCarogotchisOf(memberId, now)` y `readCarogotchi(id, now)` aplican el mismo filtro y devuelven, respectivamente, una lista de `{ carogotchi: CarogotchiView; pendingTransitions: Transition[] }` y un solo objeto de esa forma (`null` si no es visible), para que quien muestre hechos (E06, E08) una las pendientes con las guardadas por `transitionId`. Ninguna épica escribe su propio filtro. **Única excepción:** `care` exporta `listCarogotchisForMetrics(store, memberIds, until)`, de solo lectura, sin filtro y sin nombres, que avanza en memoria hasta `until` (el final de la semana), solo para `metrics`: un Miembro activo al final de una semana cerrada y retirado después sigue contando en esa semana (AD-8).
- **Why:** AD-20.

### AD-47 – Retirada y reactivación

- **Binds:** 2.5, E05
- **Prevents:** que `clan` conozca las tablas de `care` o que las transiciones cambien de fecha al reactivar.
- **Rule:** `care` expone `retirementStatements(store, { memberId, familyId }, retiredAt)` y `reactivationStatements(store, { memberId, familyId }, { retiredAt, now })`, que leen todos los Carogotchis del Miembro, sin límite, y devuelven guardas, sentencias y hechos; `clan` los añade a los lotes de `member.retire` y `member.reactivate`, leídos de nuevo en cada intento. Retirar: por cada Carogotchi, `advance` hasta `retired_at`, guardar estado, `version + 1` y transiciones, con `versionIs`. Reactivar: `advance` hasta `retired_at` (no cambia nada si la retirada ya lo guardó) y después `rebase` con `Δ = max(0, now - retired_at)`, `version + 1` y `versionIs`; guarda como hechos los cambios pendientes que encuentre. Mientras está retirado no lo lee ninguna ruta ni se guarda avanzado (solo `metrics` lo avanza en memoria).
- **Nada evita la retirada** (D-E02-27): el tercer intento envía solo el lote de la historia 1.3, y también cuando un Carogotchi no se puede leer o avanzar (el registro de esa petición lleva `code` `internal` junto a su 200). Lo que quede sin guardar se ajusta al reactivar; si entonces tampoco se puede, la respuesta es `internal` y el Miembro sigue retirado.
- **Tamaño del lote:** como mucho 7 + 4N sentencias al retirar y 9 + 4N al reactivar, con N Carogotchis. En E02, N es 1.
- **Decisiones:** Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **Why:** AD-20 y la propiedad de tablas por módulo.

### AD-48 – Qué se registra

- **Binds:** 2.2 a 2.6 y toda ruta de juego
- **Prevents:** nombres de Carogotchi o cuerpos en los registros.
- **Rule:** El registro de peticiones es el de E01: id de petición, ruta sin parámetros, estado, duración y código. Nunca nombres, cuerpos, respuestas guardadas ni `commandId`. `activity` guarda ids, tipo, día e instantes. El suceso `carogotchi_renamed` guarda, con `recordSecurityEvent`, el tipo, el instante, el id del dueño (`member_id`), el de su Familia y el del pase de la petición (AD-31), sin nombres ni id de Carogotchi.
- **Why:** INV-6 y AD-16.

### AD-49 – Presupuesto de CPU y de filas

- **Binds:** 2.2 a 2.6
- **Prevents:** rutas que no caben en el plan gratuito.
- **Rule:** Una petición de juego hace un número de consultas que no depende del tiempo transcurrido. Las consultas de `metrics` llevan un `LIMIT` de 20 000 filas y, si una lo alcanza, la respuesta es `internal` y no una cifra equivocada. `advance` va por tramos. El percentil 95 de CPU no pasa de 5 ms en las rutas de cuidado, con el límite duro de 10 ms. `metrics` lee una semana por petición, con consultas `DISTINCT`, índices y `LIMIT`; si no cabe en 10 ms, la contramétrica de enfermedad pasa a otra ruta.
- **Why:** AD-1. Las cifras siguientes son estimaciones sin medir: D1 cuenta como fila escrita cada fila de tabla y cada entrada de índice.

| Comando | Filas escritas estimadas |
|---|---|
| Cuidado sin transiciones | Guardas 6, Carogotchi 1, `care.performed` 8, uso del día 1, recibo 3 y sesión 2 = 21 |
| «Arriba» (sin `care.performed`) | 13 |
| Cada transición o `recovered` de más | 8 |
| Adopción | Guardas 4, Carogotchi 3, concesión 4, Miembro 1, dos hechos 16, uso del día 2, recibo 3 y sesión 2 = 35 |
| Eclosión o evolución | 21 |
| Renombrar propio | 10 |
| Renombrar ajeno | Guardas 8, Carogotchi 1, uso del día 1, suceso 3 y sesión 2 = 15 |
| Retirada, por Carogotchi | Guarda 2, estado 1 y 8 por transición pendiente |
| Lectura | 0 con `X-Refresh: auto`; 2 de renovar sesión y pase si no |

El tope añade a cada comando la fila de su guarda (se inserta y se borra, 2) y la fila de uso (1, o 2 la primera del día, con su índice).

| Uso diario con 40 Miembros y un Carogotchi cada uno | Estimación | Límite de la columna |
|---|---|---|
| 25 comandos por Miembro | 1 000 comandos | 100 000 peticiones |
| Filas escritas (unas 21 por comando) | Unas 21 000 | 100 000 (21 %) |
| Hechos nuevos | Unos 1 200 | Dentro de los 500 MB durante más de un año |
| Filas leídas por una semana de métricas, con un año de historia de 40 Miembros | Unas 6 000 al principio y 10 000 en la semana 52 (sin `activity_carogotchi_type`, unas 297 000) | 5 millones |

La columna estimó 12 filas por acción; con recibo, tope y los cinco índices de `activity` salen unas 21, todavía con margen. Cada hecho son 8 filas (la tabla, sus dos claves únicas y cinco índices): es una cuenta derivada del esquema, no una medida. Decidido por el orquestador; pendiente de revisión del responsable de producto.

**Peor caso:** un Miembro al tope escribe unas 400 × 21 = 8 400 filas al día. **Riesgo que queda:** unos 12 Miembros al tope el mismo día agotan las 100 000 filas; el plan gratuito para entonces el juego hasta las 00:00 UTC, sin ninguna factura. El tope no cuenta los rechazos, que siguen renovando la sesión (unas 2 filas cada uno).

### Métricas

El módulo `metrics` solo lee.

- **Semana `n`:** los 7 Días del Clan desde el lunes de la semana que contiene `openingDay` más `7 × (n − 1)` días. Cerrada si `clanDay(now) > lastDay`.
- **Miembro activo en la semana:** `clanDay(created_at) <= lastDay` y ningún periodo de `member_retirements` con `clanDay(retired_at) <= lastDay` y `reactivated_at` vacío o `clanDay(reactivated_at) > lastDay`. Se calcula en código sobre todos los Miembros, sin funciones de fecha en SQL.
- **Hechos de la semana:** una sola consulta `SELECT DISTINCT actor_member_id, actor_family_id, type, clan_day` con `clan_day IN (7 valores)` y `type IN ('care.performed', 'interaction.help', 'interaction.gift', 'interaction.emote', 'interaction.date')`, sobre `activity_day_type`.
- **`okr1ActiveFamilies`:** Familias con al menos un hecho de esos de un Miembro suyo (por `actor_family_id`), entre las Familias con algún Miembro activo. Respuesta `okr1 { activeFamilies, families }`.
- **`okr2CareConstancy`:** Miembros activos con `care.performed` en 3 o más `clan_day` distintos. Respuesta `okr2 { constantMembers, members }`.
- **Contramétrica de OKR-1:** Familias activas que lo son por un único Miembro; `alarm` si son más de la mitad de las activas (`count × 2 > activeFamilies`).
- **Contramétrica de OKR-2:** Carogotchis no huevo de Miembros activos en la semana, también de los retirados después (se leen con `listCarogotchisForMetrics`), que acumulan más de 4320 minutos seguidos `sick` con parte del tramo dentro de la semana; `alarm` si superan el 20 % (`count × 5 > carogotchis`). Un tramo va de `became_sick` a `recovered` o al final de la semana. Se calcula con los hechos guardados (`activity_carogotchi_type`, en grupos de 90 ids como máximo, por el límite de parámetros de D1) y las transiciones pendientes de `advance` hasta el final de la semana, descontando el tiempo de retirada. Cuenta como no huevo quien había nacido antes de acabar la semana.
- E05, E06 y E07 añaden `okr3CrossFamily`, `okr4FriendshipEggs` y sus contramétricas como campos nuevos (AD-44). Todo va en enteros, sin porcentajes.

## Security and privacy

### Amenazas

| Amenaza | Defensa | Lo que queda |
|---|---|---|
| Modificar un Carogotchi ajeno | INV-7: `forbidden` en la política; el actor sale de la sesión | El renombrado por administradores, previsto (A-7) |
| Enviar estadísticas o resultados inventados | El cliente solo envía la intención (AD-4) y el esquema rechaza claves de más | – |
| Repetir peticiones para ganar ventaja | Recibos; con el medidor lleno, `not_needed` | Con `commandId` nuevos se puede cuidar mientras el medidor no esté lleno, que es jugar |
| Agotar las escrituras de D1 tocando sin parar | Tope de 400 comandos aceptados por Miembro y Día del Clan (D-E02-15), que cubre alternar Dormir y Arriba o renombrar sin fin; además, Comer, Baño y Jugar solo se aceptan con el medidor por debajo de 5 | Unos 12 Miembros al tope el mismo día agotan las 100 000 filas y el juego se para hasta las 00:00 UTC, sin factura; las peticiones rechazadas no cuentan para el tope (AD-49) |
| Adivinar ids | UUID v4 y `not_found` uniforme | – |
| Ver Carogotchis de retirados | `not_found` (AD-46) | La Actividad conserva sus ids |
| Manipular el reloj | Solo cuenta el del servidor, leído una vez por petición | – |
| Nombres ofensivos | Regla de caracteres (AD-28) y renombrado por administradores | Un nombre ofensivo se ve hasta que alguien lo cambia |
| Petición desde otro sitio | `SameSite=Strict` y `Origin` exacto en todo `POST` | – |
| Leer respuestas guardadas de otro | El recibo se busca por `(memberId, commandId)` de la sesión y tras autorizar | – |

### Datos de menores

- El nombre de un Carogotchi puede escribirlo un niño y lo ve todo el Clan. Es una etiqueta, no un mensaje (INV-4): mismos caracteres y normalización que los nombres visibles, de 1 a 12, pintado siempre como texto. Ver R-E02-01 en la épica.
- No sale en registros, en `activity` ni en el suceso de seguridad.
- `command_receipts.response` contiene una vista con el nombre; se borra a los 7 días y nunca se registra. La exportación semanal cifrada sí lo incluye.
- `activity` no se puede borrar ni corregir (R-E02-02): dice qué hizo cada Miembro y cuándo, con ids. Es el precio de AD-8; nadie borra filas antes del cierre de la semana 8.
- E02 no añade datos personales al Miembro. Las pruebas usan solo nombres inventados.

## Test strategy

| Capa | Dónde | Qué demuestra |
|---|---|---|
| Reglas | `packages/rules`, `*.unit.test.ts` junto al código y aceptación en `packages/rules/test/` | Ejemplos A a F; componibilidad con cortes generados por una semilla fija; mismo resultado para el mismo instante; recuperación desde cualquier estado (INV-5: desde `sick`, «Curar» deja `well` al momento; desde `sad`, la prueba avanza el tiempo y aplica cuidados); `now` anterior; `rebase`; el resultado por tramos igual al de la regla minuto a minuto. `apps/api/test/node/care-rules-boundaries.test.ts` busca ids de Especie en el código e impurezas en `rules` |
| Contenido | `packages/content/src/data.unit.test.ts` y `packages/rules/test/content.test.ts` | Los JSON cumplen sus esquemas y los ids son estables |
| API | `apps/api/test/clan-day/`, `adoption/`, `care/`, `growth-names/`, `care-retirement/`, `metrics/` | Política de las ocho rutas (sin sesión, otro Miembro, otra Familia y PIN temporal), tope del día en los cinco comandos, carreras 1 a 8, 12 y 14 a 16 con el `Store` que intercala, doble entrega del mismo `commandId`, adopción desde dos dispositivos, ejemplo A con `TestClock`, ejemplo G, columnas de los hechos y disparadores de `activity` |
| Navegador | `e2e/specs/adoption.spec.ts`, `care.spec.ts`, `growth-names.spec.ts`, `care-retirement.spec.ts`, `metrics.spec.ts` | Adoptar, dar calor y nacer con nombre (completa el recorrido de humo, UJ-1); cada tecla y sus motivos; dormir y despertar; curar con estado sembrado. Sin control de reloj: los estados se siembran en D1 |
| CI | `pnpm test` | Puertas nuevas «pruebas de `rules`» y «validación de `content`», creadas por 2.1 |

**Limpieza entre pruebas.** `activity` rechaza `DELETE` y sus claves externas impiden borrar Miembros y Familias con hechos. El soporte de pruebas, y solo él, elimina los dos disparadores, borra en orden de claves externas y los vuelve a crear. Ninguna prueba de navegador que borre una Familia la deja con hechos sin pasar por ese soporte. La suite de los disparadores comprueba que siguen activos tras las migraciones.

### Pruebas de navegador con `@ci`

| Prueba | Criterio del README |
|---|---|
| Adoptar, dar calor y nacer | Camino feliz de un recorrido (UJ-1) |
| Un cuidado que sube un medidor | Camino feliz de cuidar |
| Cuidar por la API el Carogotchi de otro devuelve `forbidden` | Regresión de acceso |
| Un Administrador de Familia no renombra un Carogotchi de otra Familia | Regresión de acceso |
| Las métricas se rechazan a un Miembro | Regresión de acceso |
| Retirar y reactivar por las pantallas deja el Carogotchi como estaba | Camino feliz |
| Evolución | Camino feliz |
| Métricas del Administrador del Clan | Camino feliz |

Sin etiqueta: textos de motivos, 320 px, texto al 200 %, movimiento reducido, dos pestañas y sin conexión.

### Lo que no se puede comprobar en local

| Qué | Quién y dónde |
|---|---|
| Adoptar y ver nacer en un móvil real, Safari incluido | Persona en `preview` (2.2) |
| Un día real de decaimiento | Persona en `preview` (2.3): deja pasar 24 h y compara las diferencias con el ejemplo A (−4320, −2880, −4320 y −2880). Un recién nacido no llega a 7200 en las cuatro, así que no se comparan los valores absolutos |
| CPU por petición y filas escritas reales (AD-49) | Panel de Cloudflare en `production` |
| Lotes simultáneos en un D1 desplegado | D1 local es un solo proceso |
| Los disparadores aplicados por `wrangler d1 migrations apply` remoto | Primer despliegue de `preview` |
| La limpieza semanal de recibos | Flujo de la historia 1.6 |
| La fecha de `openingDay` | Persona, antes de abrir (2.6) |

## Portability

Qué cambia en la reserva de AWS (AD-21 y AD-22). `packages/*`, `http` y los contratos no cambian.

| Costura nueva | En D1 | En AWS |
|---|---|---|
| `facts` y `seq` | `MAX(seq) + 1` en el lote | Fila contador en la misma transacción |
| `versionIs` de `carogotchis` | Inserción en `batch_guard` | `SELECT ... FOR UPDATE` |
| `usageBelow` y `daily_usage` | Inserción en `batch_guard` y `ON CONFLICT` | La escritura de la fila de uso detecta el conflicto |
| Fila ancla de la adopción | Redundante | Imprescindible; la clave única de `grants` sigue siendo la garantía |
| Recibos | Tabla y clave primaria | Igual; el hash usa Web Crypto |
| Disparadores de `activity` | `0007_…_sqlite.sql` | Se reescriben en PL/pgSQL |
| `clanDay` | `Intl` en el Worker | `Intl` de Node 24, sin API de plataforma |
| Consultas de `metrics` | `DISTINCT` e `IN` en grupos de 90 | Iguales |
| Limpieza de recibos | Flujo semanal | El mismo SQL con otro ejecutor |

El SQL nuevo evita `rowid`, `AUTOINCREMENT`, fechas y JSON en SQL. `features` usa solo `query`, `commitBatch`, guardas con nombre y `facts`.

**Riesgo conocido de la reserva:** en DSQL el contador de `activity.seq` es una sola fila caliente, así que todo comando con hechos choca con todos los demás y solo hay 3 intentos. Hay que medirlo en el ensayo de la reserva (AD-21 y AD-22).

## Spine impact and deferred

**Cambios que necesita la columna.** Este documento no la edita.

| Dónde | Qué |
|---|---|
| Consistency conventions | Añadir AD-44: desde E02, las respuestas ignoran claves desconocidas y las peticiones son estrictas |
| Consistency conventions, Errores | `details.reason` de `state_changed` (AD-43) |
| Contract index | Fila nueva «Rutas de cuidado y métricas» con `_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/contract.yaml`; recibos en `apps/api/src/store/receipts.ts`; esquemas de métricas en `packages/contracts/src/metrics.ts` |
| AD-2 | Las firmas reciben además `CareRules` y `now`, `advance` devuelve `hatchReady` y `evolveReady` y se añaden `hatch`, `evolve`, `availableActions`, `metersOf` y `transitionId` |
| Tabla de propietarios (`social`, «uso diario») | La columna asigna el uso diario a `social`. E02 crea `daily_usage` antes, en el módulo `usage`; `social` de E06 será dueño de los Límites de Interacción sobre ella (AD-6) |
| AD-5 y AD-22 | Anotar que `commitBatch` devuelve los hechos confirmados (AD-18 ya lo pide) |
| AD-6 | `carogotchi.rename` no usa recibo: es idempotente por sí mismo |
| Invariants and decisions | Rangos reservados: AD-23 a AD-39 para E01 y AD-40 a AD-49 para E02 |

**Aplazado**

| Qué | Épica |
|---|---|
| `Sprite`, hojas de sprites y arte definitivo (sustituyen a `ProvisionalPet`) | E03 |
| Objetos y el `itemId` opcional de `care` | E04 |
| Catálogo de Especies, rareza, esperas de incubación, concesiones pendientes, tope de Carogotchis y racha en la reactivación | E05 |
| Ayuda (contexto «familiar» de `applyCare`), `interaction.*` y Límites de Interacción sobre `daily_usage` | E06 |
| Amistad, Citas, `other_carogotchi_id` y huevos de amistad | E07 |
| Muro, «Mientras no estabas» y archivo de Actividad | E08 |

E03, E04 y E05 pueden empezar cuando 2.3 esté construida. E05 necesita además 2.5.

## Open questions

Ninguna abierta en el diseño. Las de la historia 2.1 están en la épica, «Puntos abiertos de la historia 2.1».

Decisiones tomadas por el orquestador y pendientes de revisión del responsable de producto, descritas con sus alternativas en la [épica](../epic-cuidar-un-carogotchi.md): D-E02-01 (ritmo de decaimiento, OQ-5), D-E02-02 (enfermar), D-E02-03 (Curar), D-E02-04 (medidor lleno), D-E02-05 (dormir), D-E02-06 (Jugar, UXQ-8), D-E02-07 (cinco toques de Calor, UXQ-2), D-E02-08 (primera Especie), D-E02-09 (crecer), D-E02-10 (nombre), D-E02-11 («Cómo va el clan»), D-E02-12 (sin barra de pestañas), D-E02-13 (de triste a bien no se anota), D-E02-14 (un Huevo no enferma), D-E02-15 (tope diario de comandos), D-E02-16 (banda objetivo) y las decisiones de riesgo R-E02-01 (datos de menores) y R-E02-02 (Actividad irreversible). La historia 2.1 añadió D-E02-17 a D-E02-26 y dejó puntos abiertos, descritos también en la épica. Las historias 2.5 y 2.6 añadieron D-E02-27 a D-E02-33.

## Assumptions

- **A-E02-1 – Instante del calor:** `now` llega a `rules` como dato en `ctx` y en `availableActions`.
- **A-E02-2 – Funciones de etapa:** `hatch` y `evolve` son funciones puras de `rules`.
- **A-E02-3 – Semana por omisión:** `GET /api/admin/metrics` sin `week` da la última semana cerrada, o `week` y `latestClosedWeek` nulos si no hay ninguna.
- **A-E02-4 – Renombrar con el mismo nombre:** no escribe nada.
- **A-E02-5 – Hash del recibo:** se calcula sobre el cuerpo ya validado y normalizado, así que dos escrituras equivalentes de un nombre son la misma petición.
- **A-E02-6 – Instantes de los hechos de comando:** `occurred_at = max(now, last_updated_at)`; las transiciones de bienestar llevan su minuto exacto.
- **A-E02-7 – Eclosión:** no mueve `last_updated_at`, así que el primer minuto de decaimiento puede llegar antes de 60 s.
- **A-E02-8 – Listas sin cursor:** `LIMIT 50` basta con un Carogotchi por Miembro y el tope que fije E05.
- **A-E02-9 – D1:** `RETURNING` dentro de un lote, disparadores en migraciones remotas y 100 parámetros por consulta se comportan como en la documentación y en local. No se ha probado en un D1 desplegado.
- **A-E02-10 – Coste:** las filas escritas, los comandos por día y la CPU son estimaciones sin medir.
