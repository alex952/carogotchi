---
title: "Entrar en el clan – Diseño técnico"
template: arch-epic
label: "Epic Technical Design"
version: 1.6.2
category: delivery
status: final
created: "2026-12-26"
updated: "2027-01-01"
sources:
  - ../epic-entrar-en-el-clan.md
  - ../tickets/story-la-plataforma-portable-despliega-en-preview.md
  - ../tickets/story-el-administrador-del-clan-abre-el-juego-y-entra-con-su-pin.md
  - ../tickets/story-el-pin-y-la-sesion-resisten-a-quien-no-es-su-dueno.md
  - ../tickets/story-los-avisos-de-entrada-se-entienden-a-la-primera.md
  - ../tickets/story-el-clan-tiene-el-nombre-que-le-pone-quien-lo-instala.md
  - ../tickets/story-cada-familia-entra-desde-su-movil.md
  - ../tickets/story-el-administrador-de-familia-gestiona-a-los-suyos.md
  - ../tickets/story-el-juego-abre-en-produccion-con-copias-y-vigilancia.md
  - ../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md
  - ../../../arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md
  - ../../../prd-caromagotchi/prd-caromagotchi.md
  - ../../../ux-system-caromagotchi/EXPERIENCE.md
companions:
  - contract.yaml
---

# Entrar en el clan – Diseño técnico

## Table of Contents

- [Context and inherited spine](#context-and-inherited-spine) – qué se hereda y qué decide este documento
- [Codebase grounding](#codebase-grounding) – las costuras de la historia 1.1 y lo que se amplía
- [Story seam contracts](#story-seam-contracts) – rutas, permisos, guardas y reparto por historia
- [Data schema and migrations](#data-schema-and-migrations) – tablas, índices, migraciones y limpieza
- [Component and state flows](#component-and-state-flows) – estados, comandos y carreras
- [Invariants and decisions](#invariants-and-decisions) – AD-23 a AD-31, secretos, tiempo y amenazas
- [Spine impact and deferred](#spine-impact-and-deferred) – contradicciones, registro y lo aplazado
- [Open questions](#open-questions) – una pregunta respondida y una abierta
- [Assumptions](#assumptions) – lo que nadie había fijado

## Context and inherited spine

Este documento fija lo que comparten las historias 1.5, 1.4, 1.7, 1.8, 1.2, 1.3 y 1.6 de [E01](../epic-entrar-en-el-clan.md): tablas, rutas, permisos, guardas y secretos. La forma exacta de cada petición y respuesta está en [contract.yaml](./contract.yaml); aquí van las reglas que un esquema no expresa.

- **Capacidades:** acceso y roles (CAP-1) y plataforma web (CAP-8).
- **OKR:** familias activas (OKR-1), con los instantes de alta y retirada; coste (OKR-5), sin servicios nuevos y con dos o tres HMAC por petición como máximo.
- **Invariantes:** acceso solo del clan (INV-1), sin registro público (INV-2), sin texto libre (INV-4), datos mínimos (INV-6), estado único (INV-10) y administración acotada (INV-11).

| Decisión heredada de la [columna](../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md) | Qué obliga aquí |
|---|---|
| Un camino para cambiar el estado (AD-4), lote con guardas (AD-5) | Todo comando lee, decide y confirma en un lote, con 3 intentos |
| Sin recibos en acceso y administración (AD-6) | La columna `x-idempotency` del contrato dice qué pasa al repetir |
| Autorización única (AD-11) | Matriz de permisos y orden de las respuestas |
| Código y pase (AD-12), PIN (AD-13), sesión (AD-14), operador (AD-15) | Esquema, construcciones criptográficas y carreras |
| Datos mínimos (AD-16) | Sin IP, `User-Agent` ni nombres en registros |
| Migraciones que solo añaden (AD-19) | Tres migraciones, sin datos |
| Retirada reversible (AD-20) | `member_retirements` y los dos lotes que E02 y E05 amplían |
| Portabilidad (AD-22) | SQL portable, guardas con nombre y solo API web estándar |

## Codebase grounding

Leído en este worktree el 2026-12-26, con la historia 1.1 aún en construcción: los nombres pueden cambiar; la forma, no.

| Costura de 1.1 | Lo que ya hace | Lo que amplía esta épica |
|---|---|---|
| `packages/contracts/src/errors.ts` | Todos los códigos y su estado HTTP, `details` opcional | Nada: E01 no añade códigos |
| `apps/api/src/http/policy.ts` | `authorise(actor, action, resource): boolean`, deniega por defecto | Las 28 acciones que faltan y el motivo de cada negativa (AD-26) |
| `apps/api/src/http/routes.ts` | Registra rutas con `action`; sin ella no arranca | Resolución del recurso `{id}` antes de decidir |
| `apps/api/src/http/app.ts` | Actor siempre anónimo, registro sin datos personales, CSP | Comprobación de `Origin`, resolución del actor, `Cache-Control: no-store` en `/api` |
| `apps/api/src/http/platform-ports.ts` | `AppConfig.publicOrigin`, `RateLimiter.limit(key)` | `authPepper`, `operatorToken` opcional, `Clock` y `clientKey(request)` |
| `apps/api/src/store/store.ts` | `query`, `commitBatch({ guards, statements })`, guarda `versionIs`, error reintentable único | Cuatro guardas (AD-25) |
| `apps/api/src/store/commit-batch.ts` | Repite el comando completo, 3 intentos y `conflict` | Nada |
| `apps/web/src/app/api-client.ts` | `apiPost`, que lee JSON de toda respuesta correcta | Lectura con `GET`; 403 o 429 sin envoltorio como `rate_limited` |
| `apps/api/migrations/0001_batch_guard.sql` | Tabla del adaptador | Migraciones 0002 a 0004 |

Consecuencia directa: **ninguna ruta responde 204**. Las que no devuelven datos responden 200 con `{}`, porque el cliente siempre lee JSON.

## Story seam contracts

### Rutas

Las 29 rutas están en [contract.yaml](./contract.yaml). `x-action` es el nombre en `policy.ts`, `x-codes` los códigos posibles y `example` una petición válida para el recorrido de todas las rutas (E01-REQ-93).

| Ruta | Acción | Quién | Historia |
|---|---|---|---|
| `GET /api/health` | `health.read` | Cualquiera | 1.1 |
| `POST /api/operator/bootstrap` | `operator.bootstrap` | Operador | 1.5 |
| `POST /api/operator/reset-clan-admin` | `operator.resetClanAdmin` | Operador | 1.5 |
| `POST /api/device-pass/redeem` | `devicePass.redeem` | Cualquiera | 1.5 |
| `GET /api/profiles` | `profiles.list` | Pase | 1.5 |
| `POST /api/session/login` | `session.login` | Pase | 1.5 |
| `POST /api/session/logout` | `session.logout` | Cualquiera | 1.5 |
| `GET /api/me` | `me.read` | Sesión | 1.5 |
| `POST /api/me/pin/choose` | `me.choosePin` | Sesión con PIN temporal | 1.5 |
| `POST /api/device-pass/release` | `devicePass.release` | Cualquiera | 1.2 |
| `POST /api/profiles` | `profiles.create` | Pase | 1.2 |
| `POST /api/me/profile` | `me.updateProfile` | Sesión | 1.2 |
| `POST /api/me/pin/verify` | `me.verifyPin` | Sesión | 1.2 |
| `POST /api/me/pin/change` | `me.changePin` | Sesión | 1.2 |
| `POST /api/clan/rename` | `clan.rename` | Administrador del Clan | 1.2 |
| `GET /api/admin/families` | `families.listForAdmin` | Administrador del Clan | 1.2 |
| `POST /api/families` | `families.create` | Administrador del Clan | 1.2 |
| `POST /api/families/{id}/code/issue` | `familyCode.issue` | Administrador del Clan | 1.2 |
| `POST /api/families/{id}/code/annul` | `familyCode.annul` | Administrador del Clan | 1.2 |
| `POST /api/families/{id}/sessions/close` | `familySessions.close` | Administrador del Clan | 1.2 |
| `GET /api/families/{id}/members` | `familyMembers.list` | Administradores | 1.2 |
| `POST /api/members/{id}/role` | `member.setRole` | Administrador del Clan | 1.2 |
| `POST /api/families/{id}/members` | `familyMembers.add` | Administradores | 1.3 |
| `POST /api/members/{id}/rename` | `member.rename` | Administradores | 1.3 |
| `POST /api/members/{id}/reset-pin` | `member.resetPin` | Administradores | 1.3 |
| `POST /api/members/{id}/retire` | `member.retire` | Administradores | 1.3 |
| `GET /api/members/retired` | `retiredMembers.list` | Administrador del Clan | 1.3 |
| `POST /api/members/{id}/reactivate` | `member.reactivate` | Administrador del Clan | 1.3 |
| `POST /api/client-errors` | `clientErrors.report` | Sesión | 1.6 |

**Reglas que el esquema no expresa**

- **Nombre del Clan (historia 1.8):** `bootstrap` exige `clanName`, con la regla de `GroupName` (AD-28), lo guarda normalizado en `clans.name` y lo devuelve. Si falta o no cumple la regla, responde `validation_failed` con `clanName` en `details.fields` y no crea nada; el esquema se comprueba antes que el comando, así que también con un Clan ya arrancado responde eso y no `state_changed`. La web lo recibe en `clanName` de `Me`; solo lo llevan las respuestas a una sesión autenticada y la del arranque al operador, y nada antes de entrar lo expone (INV-1). El código no tiene ningún nombre de Clan propio. La columna ya existe y no limita la longitud: no hay migración.
- **Cambiar el nombre del Clan (historia 1.2):** `POST /api/clan/rename`, solo del Administrador del Clan y con PIN reciente. La web vuelve a leer `Me` o usa el `clanName` de la respuesta.
- **Código mal formado:** `redeem` responde `family_code_invalid`, no `validation_failed`, si el texto normalizado no tiene 10 caracteres del alfabeto.
- **Qué falta cuando llega `unauthenticated`:** en las rutas de pase (`profiles.*` y `session.login`) falta un pase vigente y la web va a «Código de Familia». En las demás falta la sesión: la web pide `GET /api/profiles` y va al PIN del último perfil si sigue en la lista, o a «Elegir perfil» si no está (E01-REQ-36, E01-REQ-137, E01-REQ-142). La web recuerda solo el id del último perfil, en memoria: tras recargar la página, a «Elegir perfil».
- **Sesión caducada (historia 1.7):** en una ruta que exige sesión, `unauthenticated` lleva `details` `{reason: "expired"}` solo si la sesión de la cookie existe, su Miembro sigue activo y ha superado un límite de vida ([AD-14](../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-14--sesiones-opacas-y-dispositivo-compartido)). La web guarda ese motivo hasta la pantalla de PIN, aunque entre medias pida `GET /api/profiles`. Solo lo enseña si la sesión que caducó es seguro la que esa pestaña confirmó por última vez: las pestañas de un navegador se avisan en memoria (`BroadcastChannel`, sin guardar nada) al pedir algo que puede cambiar la sesión (canjear un código, «Otra familia», crear un perfil, probar o cambiar un PIN, cerrar las sesiones de una Familia o salir), y si otra lo ha hecho no hay línea hasta que esta vuelva a entrar o se recargue. Desde la historia 1.2, una ventana avisada, o que recupera el foco, comprueba además de quién es la sesión y, si es de otro perfil, pasa a mostrar ese.
- **Rol de un retirado (historia 1.3):** la lista de retirados lleva `role`, porque reactivar devuelve el mismo rol (E01-REQ-71). Si era Administrador de Familia, la confirmación lo dice. Decidido por el orquestador, pendiente de revisión del product owner.
- **«Anular y emitir otro»:** son dos llamadas. Si falla la segunda, la Familia queda sin código y la pantalla ofrece «Emitir código».
- **Cerrar sesiones de una Familia** incluye la del propio Administrador del Clan si es la suya.
- **Rescate con código:** `reset-clan-admin` admite `issueFamilyCode: true` y devuelve entonces un código nuevo de la Familia del Administrador del Clan. Sin esa opción, el rescate no sirve a quien se ha quedado también sin código y sin pase: por ejemplo, tras anular el código de su propia Familia, perder el móvil o cambiar el pepper. Sustituir el código conserva los pases ya concedidos.
- **`{id}` mal formado:** responde `not_found`, como uno inexistente.
- **PIN escrito dos veces:** lo compara la web; el servidor recibe uno.
- **Listas:** Miembros activos, 12 como máximo. Familias y retirados, `LIMIT 100` sin cursor; los retirados, primero los más recientes. La lista de perfiles se ordena por `display_name_key` y no por antigüedad, para no revelar quién es el Administrador del Clan.
- **Orden de los conflictos de alta y reactivación:** primero el estado, después `family_full` y por último `name_taken`.

### Matriz de permisos

Todo lo que no aparece se deniega. «Propia» es la Familia del actor. Una celda con código es la respuesta exacta.

| Acción | Sin sesión | Miembro | Administrador de Familia | Administrador del Clan | PIN reciente |
|---|---|---|---|---|---|
| `health.read`, `devicePass.redeem`, `devicePass.release`, `session.logout` | Sí | Sí | Sí | Sí | No |
| `profiles.list`, `profiles.create`, `session.login` | Con pase vigente | Con pase vigente | Con pase vigente | Con pase vigente | No |
| `me.read`, `me.updateProfile`, `me.verifyPin`, `me.changePin`, `clientErrors.report` | `unauthenticated` | Sí, sobre sí mismo | Igual | Igual | No |
| `me.choosePin` | `unauthenticated` | Solo con PIN temporal; si no, `state_changed` | Igual | Igual | No |
| `familyMembers.list` | `unauthenticated` | `forbidden` | Propia; otra, `forbidden` | Todas | No |
| `familyMembers.add` | `unauthenticated` | `forbidden` | Propia; otra, `forbidden` | Todas | Sí |
| `member.rename`, `member.resetPin`, `member.retire` | `unauthenticated` | `forbidden` | Rol `member` de la propia; otro caso, `forbidden` | Cualquiera menos sí mismo | Sí |
| `member.setRole` | `unauthenticated` | `forbidden` | `forbidden` | Cualquiera menos sí mismo | Sí |
| `clan.rename` | `unauthenticated` | `forbidden` | `forbidden` | Sí | Sí |
| `families.listForAdmin` | `unauthenticated` | `forbidden` | `forbidden` | Sí | No |
| `retiredMembers.list` | `unauthenticated` | `forbidden` | `forbidden` | Sí | Sí |
| `member.reactivate` | `unauthenticated` | `forbidden` | `forbidden` | Retirados; un activo, `state_changed` | Sí |
| `families.create`, `familyCode.issue`, `familyCode.annul`, `familySessions.close` | `unauthenticated` | `forbidden` | `forbidden` | Todas | Sí |
| `operator.*` | `not_found` | `not_found` | `not_found` | `not_found` | No |

- **Operador:** se identifica solo con `Authorization: Bearer <OPERATOR_TOKEN>`; una sesión no cuenta. Secreto sin configurar, ausente o erróneo dan el mismo `not_found`. El actor `operator` puede solo `operator.*`; ningún otro actor puede.
- **PIN temporal:** mientras `mustChoosePin` es cierto, la sesión solo permite `me.read` y `me.choosePin`, además de las acciones abiertas a cualquiera y las de pase. El resto responde `forbidden`.
- **`not_found` uniforme:** un id de Miembro inexistente y uno retirado dan `not_found` a quien supera la comprobación de rol. Dos excepciones: `member.reactivate`, que busca retirados, y `member.retire` sobre un Miembro ya retirado, que responde `state_changed` a quien podría gestionarlo (ver [Open questions](#open-questions)).
- **PIN reciente:** han pasado 10 minutos o menos desde `sessions.pin_verified_at`. Lo ponen al día entrar, crear perfil, elegir o cambiar PIN y `me.verifyPin`. Si no, `pin_required`, y solo cuando el resto de la política ya permite la acción. También va antes que `state_changed`.

### Reparto por historia

El paso 0 se confirma antes de abrir las pistas de pruebas y de implementación. Las rutas de paso 0 quedan registradas con su `action` y responden `internal` hasta tener lógica.

| Historia | Migración | Esquemas en `packages/contracts/src` | Paso 0 |
|---|---|---|---|
| 1.5 | `0002_clan_access` | `auth.ts`: canje, perfiles, entrada, `Me`, elegir PIN. `clan.ts`: nombre, avatar, rol y operador | Migración, esquemas, 8 rutas, `authPepper`, `operatorToken`, `Clock`, guardas `statusIs` y `credentialIs`, módulo criptográfico (AD-27) y siembra de Miembro con PIN |
| 1.4 | `0003_pin_session_security` | `auth.ts`: `details` de `pin_locked` y `rate_limited` | Migración, esquemas, `clientKey`, enlace del limitador y tipos de suceso |
| 1.7 | Ninguna | `auth.ts`: `details` de `pin_incorrect` y de `unauthenticated`. `pin.ts`: regla de PIN débil (AD-27) | Esquemas y la regla compartida; ninguna ruta nueva |
| 1.8 | Ninguna | `clan.ts`: `GroupName` y `clanName` en el arranque. `auth.ts`: `clanName` en `Me` | Esquemas; ninguna ruta nueva |
| 1.2 | Ninguna | `auth.ts`: alta, verificar y cambiar PIN. `clan.ts`: Familias, códigos, rol, lista de Miembros y nombre del Clan | Esquemas, 13 rutas, guardas `memberActive` y `activeMembersBelow` |
| 1.3 | `0004_member_retirements` | `clan.ts`: alta por administrador, renombrar, PIN temporal, retirados y reactivar | Migración, esquemas y 6 rutas |
| 1.6 | Ninguna | `client-errors.ts` | Esquema, 1 ruta y el SQL de limpieza en un archivo que ejecutan el flujo y la prueba |

- **Límite entre 1.5 y 1.4:** en 1.5 la entrada ya reserva el intento, pone el contador a cero al acertar y responde `pin_incorrect`. La escalera de esperas, `pin_locked`, `pin_too_weak`, la caducidad de la sesión y el límite por IP llegan en 1.4. La caducidad del pase a los 180 días es de 1.5 (E01-REQ-19).
- **Los lotes describen el estado final.** Cada historia añade su parte: 1.4 anota la entrada en `device_pass_members` y los sucesos de su lista; 1.2 copia el historial al canjear (E01-REQ-132) y anota los suyos. En 1.5 esas sentencias no existen, porque sus tablas llegan con la migración 0003.
- **Límite entre 1.4 y 1.2:** 1.4 crea la regla `pin_required` y la prueba con una ruta de prueba; 1.2 crea `me.verifyPin`, que la satisface.
- **Guarda de actor activo:** el plan de oleadas la sitúa en 1.3. Aquí se adelanta a 1.2, porque el cambio de rol ya compite con comandos en vuelo. 1.3 comprueba que la llevan todos.

**Costuras de prueba**

| Necesidad | Cómo |
|---|---|
| Controlar el tiempo | `createApp({ ..., clock })`. La prueba pasa un reloj que ella avanza |
| Intercalar otro comando entre la lectura y el lote | Un `Store` de prueba que envuelve al real y ejecuta una función antes del primer `commitBatch` |
| Sembrar | SQL directo sobre las tablas de este documento. Un Miembro retirado lleva `pin_hmac` y `pin_salt` a `NULL` o el `CHECK` lo rechaza |
| Limitador | Implementación falsa de `RateLimiter` |
| Recorrido en navegador | Sin control de reloj. Ninguna cabecera ni variable del Worker cambia la hora |

## Data schema and migrations

Comprobado con SQLite 3.50: las tres migraciones se aplican, las restricciones rechazan los casos prohibidos y la limpieza respeta las claves externas. D1 comprueba las claves externas [por defecto](https://developers.cloudflare.com/d1/sql-api/foreign-keys/).

```mermaid
erDiagram
    CLANS ||--|{ FAMILIES : agrupa
    FAMILIES ||--|{ FAMILY_CODES : emite
    FAMILIES ||--o{ MEMBERS : incluye
    FAMILY_CODES ||--o{ DEVICE_PASSES : autoriza
    DEVICE_PASSES ||--o{ SESSIONS : aloja
    MEMBERS ||--o{ SESSIONS : abre
    DEVICE_PASSES ||--o{ DEVICE_PASS_MEMBERS : recuerda
    MEMBERS ||--o{ DEVICE_PASS_MEMBERS : entra
    MEMBERS ||--o{ MEMBER_RETIREMENTS : acumula
```

*`security_events` queda fuera: guarda ids sin clave externa, para no atar su limpieza a la de otras tablas.*

**Migración `0002_clan_access.sql` – historia 1.5**

```sql
CREATE TABLE clans (
  id TEXT NOT NULL PRIMARY KEY,
  singleton INTEGER NOT NULL UNIQUE CHECK (singleton = 1),
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  version INTEGER NOT NULL
) STRICT;

CREATE TABLE families (
  id TEXT NOT NULL PRIMARY KEY,
  clan_id TEXT NOT NULL REFERENCES clans (id),
  name TEXT NOT NULL,
  name_key TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  version INTEGER NOT NULL
) STRICT;
CREATE UNIQUE INDEX families_name ON families (clan_id, name_key);

CREATE TABLE family_codes (
  id TEXT NOT NULL PRIMARY KEY,
  family_id TEXT NOT NULL REFERENCES families (id),
  code_hmac TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('active', 'replaced', 'annulled')),
  created_at INTEGER NOT NULL,
  ended_at INTEGER,
  version INTEGER NOT NULL,
  CHECK ((status = 'active') = (ended_at IS NULL))
) STRICT;
CREATE UNIQUE INDEX family_codes_one_active ON family_codes (family_id) WHERE status = 'active';
CREATE INDEX family_codes_family ON family_codes (family_id, ended_at);

CREATE TABLE members (
  id TEXT NOT NULL PRIMARY KEY,
  family_id TEXT NOT NULL REFERENCES families (id),
  display_name TEXT NOT NULL,
  display_name_key TEXT NOT NULL,
  avatar_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('member', 'family_admin', 'clan_admin')),
  status TEXT NOT NULL CHECK (status IN ('active', 'retired')),
  pin_salt TEXT,
  pin_hmac TEXT,
  pin_temporary INTEGER NOT NULL CHECK (pin_temporary IN (0, 1)),
  pin_failed_count INTEGER NOT NULL DEFAULT 0 CHECK (pin_failed_count >= 0),
  pin_locked_until INTEGER,
  created_at INTEGER NOT NULL,
  version INTEGER NOT NULL,
  CHECK ((status = 'active') = (pin_hmac IS NOT NULL)),
  CHECK ((pin_hmac IS NULL) = (pin_salt IS NULL))
) STRICT;
CREATE UNIQUE INDEX members_active_name ON members (family_id, display_name_key) WHERE status = 'active';
CREATE UNIQUE INDEX members_one_clan_admin ON members (role) WHERE role = 'clan_admin';
CREATE INDEX members_family ON members (family_id, status);

CREATE TABLE device_passes (
  id TEXT NOT NULL PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  family_id TEXT NOT NULL REFERENCES families (id),
  family_code_id TEXT NOT NULL REFERENCES family_codes (id),
  status TEXT NOT NULL CHECK (status IN ('active', 'annulled', 'released')),
  created_at INTEGER NOT NULL,
  last_used_at INTEGER NOT NULL,
  ended_at INTEGER,
  version INTEGER NOT NULL,
  CHECK ((status = 'active') = (ended_at IS NULL))
) STRICT;
CREATE INDEX device_passes_family ON device_passes (family_id, status);

CREATE TABLE sessions (
  id TEXT NOT NULL PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  member_id TEXT NOT NULL REFERENCES members (id),
  device_pass_id TEXT NOT NULL REFERENCES device_passes (id),
  created_at INTEGER NOT NULL,
  last_used_at INTEGER NOT NULL,
  pin_verified_at INTEGER NOT NULL,
  pin_failed_count INTEGER NOT NULL DEFAULT 0 CHECK (pin_failed_count >= 0),
  version INTEGER NOT NULL
) STRICT;
CREATE INDEX sessions_member ON sessions (member_id);
CREATE INDEX sessions_device_pass ON sessions (device_pass_id);
```

**Migración `0003_pin_session_security.sql` – historia 1.4**

```sql
CREATE TABLE device_pass_members (
  device_pass_id TEXT NOT NULL REFERENCES device_passes (id),
  member_id TEXT NOT NULL REFERENCES members (id),
  last_entered_at INTEGER NOT NULL,
  PRIMARY KEY (device_pass_id, member_id)
) STRICT;

CREATE TABLE security_events (
  id TEXT NOT NULL PRIMARY KEY,
  type TEXT NOT NULL,
  member_id TEXT,
  family_id TEXT,
  device_pass_id TEXT,
  occurred_at INTEGER NOT NULL
) STRICT;
CREATE INDEX security_events_time ON security_events (occurred_at);
```

**Migración `0004_member_retirements.sql` – historia 1.3**

```sql
CREATE TABLE member_retirements (
  id TEXT NOT NULL PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members (id),
  retired_at INTEGER NOT NULL,
  reactivated_at INTEGER,
  version INTEGER NOT NULL,
  CHECK (reactivated_at IS NULL OR reactivated_at >= retired_at)
) STRICT;
CREATE UNIQUE INDEX member_retirements_one_open ON member_retirements (member_id) WHERE reactivated_at IS NULL;
CREATE INDEX member_retirements_member ON member_retirements (member_id, retired_at);
```

El número es el previsto; vale el siguiente libre al escribirla (AD-19). Si una migración falla, el Worker no se publica. Para volver atrás se publica el Worker anterior: ninguna migración cambia lo que otra creó.

| Columna o índice | Regla |
|---|---|
| `clans.name` | El `clanName` que da el operador al arrancar, o el que pone después el Administrador del Clan, normalizado (AD-28), de 1 a 24 caracteres como `families.name`. Sin migración de datos: no existe base de producción |
| `clans.singleton` | Siempre 1. Su clave única hace imposible un segundo Clan aunque dos arranques coincidan |
| `members_active_name` | Nombres distintos entre los activos de una Familia. Un nombre retirado queda libre |
| `members_one_clan_admin` | Un solo Administrador del Clan |
| `display_name_key`, `name_key` | Nombre normalizado (AD-28) y en minúsculas con `toLowerCase()`. «Leo» y «LEO» chocan; «Jose» y «José», no |
| `CHECK` de `members` | Un activo siempre tiene PIN; un retirado, nunca (E01-REQ-105) |
| `pin_failed_count`, `pin_locked_until` | Las crea 1.5; 1.5 usa solo el contador y 1.4 añade la espera |
| `sessions.pin_failed_count` | Fallos del PIN pedido dentro de la sesión, aparte del contador del perfil |
| `device_passes.status` | `annulled` y `released` no dan acceso, pero la fila sirve para heredar el historial |
| `device_pass_members` | Historial de dispositivo compartido: última entrada de cada Miembro con cada pase |
| `family_codes.ended_at` con `annulled` | De aquí sale `codeAnnulledSince`: existe un código de la Familia anulado con `ended_at >= retired_at`, o ninguno estaba vigente al retirar (ninguno con `created_at <= retired_at` y sin `ended_at` o con `ended_at >= retired_at`). En ese segundo caso el código que conociera el Miembro ya no daba acceso y la web no pregunta «¿Cambiar también el código?» |
| `member_retirements_one_open` | Impide dos periodos abiertos (E01-REQ-107) |
| `members.created_at` y los periodos | Bastan para calcular los Miembros activos de cada semana (E01-REQ-52, E01-REQ-74) |

**`version` y filas ancla.** Todo `UPDATE` suma 1 a `version`. La fila de `families` es el ancla de las plazas y de los códigos. `device_pass_members` y `security_events` no llevan `version`: ningún comando decide con una lectura previa de ellas.

**Limpieza semanal – historia 1.6.** El flujo sustituye `:now` por el instante en milisegundos. El orden importa por las claves externas.

```sql
DELETE FROM sessions
WHERE created_at <= :now - 31536000000
   OR last_used_at <= :now - 7776000000
   OR (last_used_at <= :now - 1800000
       AND (SELECT COUNT(*) FROM device_pass_members
            WHERE device_pass_members.device_pass_id = sessions.device_pass_id
              AND device_pass_members.last_entered_at >= sessions.last_used_at - 2592000000) >= 2);
DELETE FROM device_pass_members
WHERE device_pass_id IN (
  SELECT id FROM device_passes
  WHERE last_used_at <= :now - 15552000000
    AND NOT EXISTS (SELECT 1 FROM sessions WHERE sessions.device_pass_id = device_passes.id));
DELETE FROM device_passes
WHERE last_used_at <= :now - 15552000000
  AND NOT EXISTS (SELECT 1 FROM sessions WHERE sessions.device_pass_id = device_passes.id);
DELETE FROM security_events WHERE occurred_at <= :now - 7776000000;
-- Recibos de comandos (tabla command_receipts de E02): 7 días.
DELETE FROM command_receipts WHERE created_at <= :now - 604800000;
```

La última sentencia es la del diseño de E02 ([`arch-epic-cuidar-un-carogotchi`](../../epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md), «Limpieza»): los recibos guardan los nombres que los niños dan a sus Carogotchis. Una prueba debe comprobar que el archivo de limpieza que ejecuta el flujo la contiene. Si `command_receipts` aún no existe al construir la 1.6, la añade la historia de E02 que cree la tabla.

Una copia cifrada conserva las filas borradas hasta 90 días más. La base restaurada no contiene secretos, pero sí nombres y avatares.

## Component and state flows

### Estados

```mermaid
stateDiagram-v2
    state "Miembro" as M {
        [*] --> active : alta o arranque
        active --> retired : retirar, borra PIN y sesiones
        retired --> active : reactivar, PIN temporal
    }
    state "Pase de dispositivo" as P {
        state "active" as pa
        [*] --> pa : canjear
        pa --> released : «Otra familia» o nuevo canje
        pa --> annulled : anular código
        released --> annulled : anular código
    }
    state "PIN de un perfil" as L {
        state "libre, 0 a 4 fallos" as libre
        state "espera" as espera
        state "libre tras espera" as tras
        state "bloqueado" as bloqueado
        [*] --> libre
        libre --> espera : fallo 5, 15 min
        espera --> tras : pasa el tiempo
        tras --> espera : fallos 6 a 9, 60 min
        tras --> bloqueado : fallo 10, no es Administrador del Clan
        tras --> espera : fallo 10 o más, Administrador del Clan, 24 h
        tras --> libre : acierto
        bloqueado --> libre : PIN temporal
    }
```

*Restablecer el PIN lleva también de «espera» a «libre». Un pase `active` con 180 días sin uso no vale, aunque su fila no cambie.*

### Orden de una petición

1. Ruta de operador: comprobar el secreto; si falla, `not_found`. Si acierta, el actor es `{ kind: 'operator' }`.
2. `POST` sin `Origin` igual a `PUBLIC_ORIGIN`: `forbidden`.
3. `redeem` y `login`: limitador por IP; si rechaza la petición, `rate_limited`; si el limitador falla, `internal` 500 y la petición no sigue.
4. Validar el esquema: `validation_failed`. Un cuerpo de más de 4 KiB se rechaza sin interpretarlo, con el mismo código y `details.fields` vacío; `details.fields` nombra 10 campos como máximo.
5. Salvo en las rutas de operador, resolver el actor desde las cookies; leer el recurso `{id}`.
6. `authorise`; si niega, el motivo sale en este orden: `unauthenticated`, `forbidden` por rol, `not_found`, `forbidden` por alcance, `pin_required`.
7. Renovar sesión y pase, salvo con `X-Refresh: auto`.
8. Ejecutar el comando.

**Límite por IP.** La clave es la dirección IPv4 completa o el prefijo /64 de una IPv6, tomada de `CF-Connecting-IP`; una IPv4 escrita como IPv6 cuenta como IPv4 y nunca se usan cabeceras de reenvío. Son 60 peticiones cada 60 s, con un solo contador para `redeem` y `login`, declarado en cada entorno.

**Cada intento repite los pasos 5 y 6.** Si falla una guarda, el servidor vuelve a resolver el actor, a leer el recurso y a llamar a `authorise`. `versionIs` lleva la versión de la misma lectura que juzgó `authorise`; el comando no relee la fila después. La renovación del paso 7 ocurre una sola vez.

**Resolver el actor.** Una consulta lee la sesión por el SHA-256 de su token junto con el rol, el estado, la Familia y `pin_temporary` del Miembro y el recuento de dispositivo compartido (AD-24). Otra lee el pase. La sesión vale si se cumple todo:

- el Miembro está `active`;
- `now - created_at` es menor que 365 días;
- `now - last_used_at` es menor que 30 minutos en un dispositivo compartido o que 90 días en uno personal.

El pase vale si está `active` y `now - last_used_at` es menor que 180 días. Una sesión sigue valiendo aunque su pase esté anulado (AD-12).

Si la fila existe y el Miembro está `active` pero falla uno de los dos límites de tiempo, el actor es anónimo y lleva la marca de sesión caducada, que `policy.ts` no necesita para decidir: solo añade `details` al `unauthenticated` (historia 1.7). Sin fila, porque se cerró o la limpieza la borró, no hay marca. El navegador descarta la cookie a los 365 días de recibirla, así que ese límite casi nunca llega a explicarse.

**Renovar.** Un lote sin guardas pone `last_used_at = now` en la sesión y en el pase si sigue `active`. Así, quien juega a diario no pierde el pase por no volver a la lista de perfiles.

### Entrada con PIN

```mermaid
sequenceDiagram
    participant W as Web
    participant A as Worker
    participant D as D1
    W->>A: POST /api/session/login
    A->>D: reservar intento, UPDATE ... RETURNING
    alt sin fila
        A->>D: leer el perfil dentro de la Familia del pase
        A-->>W: not_found, o pin_locked sin evaluar el PIN
    else fila devuelta
        A->>A: subtle.verify con sal y HMAC devueltos
        alt PIN erróneo
            A->>D: anotar el suceso si empieza espera o bloqueo
            A-->>W: pin_incorrect o pin_locked
        else PIN correcto
            A->>D: commitBatch: guardas, desbloquear, sesión e historial
            A-->>W: Me y cookies
        end
    end
```

*La reserva cuenta el fallo antes de comprobar el PIN; el acierto la deshace.*

**Reserva del intento.** `:now` es el instante de la petición. La espera se fija ya en la reserva: dos intentos simultáneos no pueden pasar los dos el umbral.

```sql
UPDATE members
SET pin_failed_count = pin_failed_count + 1,
    pin_locked_until = CASE
      WHEN pin_failed_count + 1 < 5 THEN NULL
      WHEN pin_failed_count + 1 = 5 THEN :now + 900000
      WHEN pin_failed_count + 1 < 10 THEN :now + 3600000
      WHEN role = 'clan_admin' THEN :now + 86400000
      ELSE NULL END,
    version = version + 1
WHERE id = :memberId AND family_id = :passFamilyId AND status = 'active'
  AND (pin_locked_until IS NULL OR pin_locked_until <= :now)
  AND (pin_failed_count < 10 OR role = 'clan_admin')
RETURNING role, pin_salt, pin_hmac, pin_temporary, pin_failed_count, pin_locked_until
```

- **`details`:** con espera, `reason: "wait"` y `retryAfterSeconds` igual a los segundos que faltan, redondeados hacia arriba. Con 10 fallos y sin espera, `reason: "reset"`; `resetBy` es `clan` si el rol es `family_admin` y `family` si es `member`.
- **Sin fila y sin espera ni bloqueo al releer:** otro intento acertó entre medias. El comando repite la reserva, dentro de los 3 intentos.
- **Reintento del lote:** no reserva otro intento. Vuelve a leer el perfil y a comprobar el PIN: si el PIN cambió, `pin_incorrect` sin `details`; si el Miembro ya no está activo, `not_found`; si el pase ya no vale, `unauthenticated`.
- **Aviso antes de la espera (historia 1.7):** si la reserva devuelve fila con `pin_failed_count` 3 o 4 y el PIN es erróneo, `pin_incorrect` lleva `details` `{ "attemptsLeft": 5 - pin_failed_count }`, es decir 2 o 1. El número sale de la misma sentencia atómica que contó el intento. En cualquier otro caso no hay `details`, según la regla de [AD-13](../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-13--pin-de-4-dígitos-con-bloqueo-progresivo).
- **Corte a mitad:** el intento queda contado. Falla del lado seguro.

**PIN dentro de la sesión** (`me.verifyPin`, `me.changePin`). La reserva es `UPDATE sessions SET pin_failed_count = pin_failed_count + 1, version = version + 1 WHERE id = ? AND pin_failed_count < 5 RETURNING pin_failed_count`. Al quinto fallo, o sin fila devuelta, el servidor borra la sesión y responde `unauthenticated`. Los fallos 1 a 4 responden `pin_incorrect` sin `details`. No toca el contador ni la espera del perfil: un perfil bloqueado solo lo levanta un administrador (E01-REQ-29). `me.changePin` comprueba antes si el PIN nuevo es débil, así que `pin_too_weak` no cuenta como fallo.

### Lotes de cada comando

`actor` es `memberActive` con el rol leído al autorizar. **Desbloquear** es `pin_failed_count = 0` y `pin_locked_until = NULL` en `members`, siempre las dos. Todos los de administración anotan un suceso de seguridad en el mismo lote.

| Comando | Guardas | Sentencias |
|---|---|---|
| `operator.bootstrap` | Ninguna; decide `clans.singleton` | Insertar Clan con el `clanName` del operador, Familia, código y Miembro `clan_admin` con PIN temporal |
| `operator.resetClanAdmin` | `versionIs` del Miembro; con `issueFamilyCode`, también de su Familia | PIN temporal, desbloquear, borrar sus sesiones; con `issueFamilyCode`, lo mismo que `familyCode.issue` en su Familia |
| `devicePass.redeem` | `statusIs` código `active` | Insertar pase; copiar el historial del pase anterior de la cookie, sea cual sea su estado; pasarlo a `released` si estaba `active`; borrar la sesión de la cookie |
| `devicePass.release` | Ninguna | Borrar la sesión de la cookie; pasar el pase a `released` si estaba `active` |
| `session.login` | `statusIs` pase `active`, `credentialIs` | Desbloquear; borrar la sesión de la cookie y las demás del mismo pase, para que un navegador tenga una sola (AD-14); insertar sesión; anotar la entrada en `device_pass_members` |
| `profiles.create` | `statusIs` pase `active`, `activeMembersBelow` | Insertar Miembro; sumar 1 a la `version` de la Familia; lo mismo que `login` con la sesión y el historial |
| `me.choosePin`, `me.changePin` | `credentialIs` | PIN nuevo con sal nueva y `pin_temporary = 0`, sin desbloquear el perfil; borrar las demás sesiones; en la actual, `pin_failed_count = 0` y `pin_verified_at = now` |
| `me.verifyPin` | `credentialIs` | En la sesión actual, `pin_failed_count = 0` y `pin_verified_at = now` |
| `session.logout` | Ninguna | Borrar la sesión de la cookie |
| `me.updateProfile` | `memberActive`, `versionIs` del Miembro | Cambiar nombre o avatar |
| `clan.rename` | `actor` | Cambiar `clans.name` y sumar 1 a su `version`; anotar `clan_renamed` |
| `families.create` | `actor` | Insertar Familia y código |
| `familyCode.issue` | `actor`, `versionIs` de la Familia | Código vigente a `replaced`; insertar otro; sumar 1 a la Familia |
| `familyCode.annul` | `actor`, `versionIs` de la Familia | Código a `annulled`; todos los pases de la Familia a `annulled`, conservando `ended_at` si lo tenían; sumar 1 a la Familia |
| `familySessions.close` | `actor` | Borrar las sesiones de los Miembros de la Familia |
| `member.setRole` | `actor`; al nombrar, `versionIs` del Miembro; al quitar el cargo, `memberActive` del afectado con el rol juzgado | Cambiar rol; borrar sus sesiones. A un Miembro con PIN temporal no se le nombra Administrador de Familia |
| `familyMembers.add` | `actor`, `activeMembersBelow` | Insertar Miembro con PIN temporal; sumar 1 a la Familia |
| `member.rename` | `actor`, `versionIs` del Miembro | Cambiar nombre |
| `member.resetPin` | `actor`, `memberActive` del afectado con el rol juzgado | PIN temporal, desbloquear; borrar sus sesiones |
| `member.retire` | `actor`, `memberActive` del afectado con el rol juzgado | Insertar periodo; estado `retired`, `pin_salt` y `pin_hmac` a `NULL`, `pin_temporary = 0`, desbloquear; borrar sus sesiones |
| `member.reactivate` | `actor`, `versionIs` del Miembro, `activeMembersBelow` | Cerrar el periodo con el mayor de `now` y `retired_at`; estado `active`, mismo rol, nombre opcional, PIN temporal, desbloquear; borrar sus sesiones; sumar 1 a la Familia |

`member.retire` y `member.reactivate` exponen una lista de sentencias a la que E02 y E05 añaden las suyas (AD-20).

### Carreras

| Carrera | Qué la resuelve | Qué recibe quien pierde |
|---|---|---|
| Intentos de PIN simultáneos | Reserva atómica con la espera dentro | `pin_locked`, sin evaluar |
| Acierto a la vez que un fallo ajeno | El acierto pone el contador a 0 | Nada; el fallo ajeno se olvida |
| Dos altas por la última plaza | `activeMembersBelow` y ancla de la Familia | `family_full` |
| Dos altas o renombrados con el mismo nombre | `members_active_name` | `name_taken` |
| Retirar a la vez que entrar | Si gana la entrada, la retirada borra la sesión. Si gana la retirada, falla `credentialIs` | `not_found`, sin sesión |
| Restablecer PIN a la vez que entrar con el anterior | `credentialIs`: el HMAC cambió | `pin_incorrect` |
| Dos reactivaciones con una plaza | `activeMembersBelow` y ancla | `family_full` |
| Dos reactivaciones del mismo Miembro | `versionIs` | `state_changed` |
| Dos retiradas del mismo Miembro | `memberActive` del afectado | `state_changed` |
| Retirar o restablecer mientras el Miembro guarda su perfil | Nada: la guarda no mira su `version` | Nada: la retirada o el restablecimiento se confirman |
| Sustituir o anular a la vez que canjear | `statusIs` del código | `family_code_invalid` si el canje llega después. Si llega antes, sustituir conserva el pase y anular lo anula |
| Anular a la vez que entrar o crear perfil | `statusIs` del pase | `unauthenticated` si la entrada llega después. Si llega antes, la sesión sigue: anular no cierra sesiones |
| Dos «Emitir otro» a la vez | `versionIs` de la Familia; el segundo sustituye al primero | Nada: los dos ven un código y vale el último |
| Quitar el cargo o retirar a quien tiene un comando en vuelo | `memberActive` con rol; al repetir se resuelve otra vez el actor | `unauthenticated`: su sesión ya no existe |
| Designar administrador a quien otro está gestionando | `versionIs` al renombrar y `memberActive` con el rol al restablecer o retirar; al repetir, `authorise` juzga el rol nuevo | `forbidden` si actuaba un Administrador de Familia |
| Dos arranques | `clans.singleton` | `state_changed` |

## Invariants and decisions

La numeración sigue a la última de la columna (AD-22).

### AD-23 – La reserva de un intento de PIN es la única escritura fuera de `commitBatch`

- **Binds:** 1.5, 1.4, 1.2
- **Prevents:** que dos intentos simultáneos lean el mismo contador o que otra función escriba con `query`.
- **Rule:** `features/clan` reserva el intento con un solo `UPDATE ... RETURNING` a través de `query`, sobre `members` o `sessions`. Ninguna otra función usa `query` para escribir.
- **Why:** AD-13 lo exige, y una sola sentencia ya es atómica. Un lote no devuelve filas en el contrato de almacén.

### AD-24 – El dispositivo compartido se mide desde el último uso de la sesión

- **Binds:** 1.4, 1.2, 1.6, E09, E10
- **Prevents:** que una sesión caducada a los 30 minutos reviva a los 30 días, cuando las entradas antiguas salen de la ventana.
- **Rule:** El servidor trata un dispositivo como compartido si su pase tiene 2 filas o más en `device_pass_members` con `last_entered_at >= sessions.last_used_at - 30 días`. La limpieza usa la misma condición.
- **Why:** contando desde `now`, un dispositivo olvidado 31 días pasaría a personal y daría 90 días a una sesión ya caducada. Contando desde el último uso, el recuento de una sesión parada nunca baja. Todo dispositivo compartido según AD-14 lo es también con esta regla.

### AD-25 – Guardas con nombre de la épica

- **Binds:** 1.5, 1.2, 1.3 y toda épica con comandos
- **Prevents:** guardas distintas para la misma condición y SQL libre en `features`.
- **Rule:** El contrato de almacén añade estas cuatro guardas a `versionIs`. `sessions` y `device_passes` no usan `versionIs`, porque cada petición cambia su `version`.

| Guarda | Datos | Se cumple si |
|---|---|---|
| `statusIs` | `table`, `id`, `status` | La fila existe con ese estado |
| `credentialIs` | `memberId`, `pinHmac` | El Miembro está `active` y su `pin_hmac` es ese |
| `memberActive` | `memberId`, `role` opcional | El Miembro está `active` y, si se indica, conserva ese rol |
| `activeMembersBelow` | `familyId`, `max` | La Familia tiene menos de `max` Miembros activos |

Todo lote con `activeMembersBelow` incrementa la `version` de esa Familia. Todo comando con sesión que cambia el estado lleva `memberActive` o `credentialIs`, que ya exige un Miembro activo. Se exceptúan salir, «Otra familia» y el cierre de la sesión al quinto PIN erróneo dentro de ella, que solo cierran acceso.

### AD-26 – `authorise` decide y la misma tabla explica la negativa

- **Binds:** 1.5, 1.4, 1.2, 1.3, 1.6 y toda ruta posterior
- **Prevents:** permisos repartidos por las rutas y respuestas que revelen Miembros retirados.
- **Rule:** `authorise` conserva su firma y devuelve un booleano. Cada regla de `policy.ts` produce el motivo de la negativa, o ninguno; `authorise` es cierto cuando no hay motivo. Las rutas no comparan roles. El actor suma la variante `{ kind: 'operator' }` y añade a las demás el pase vigente, `mustChoosePin` y `pinFresh`, ya calculados: la política no lee el reloj ni D1.

### AD-27 – Construcciones criptográficas

- **Binds:** 1.5, 1.4, 1.7, 1.2, 1.3
- **Prevents:** dos formas de calcular el mismo HMAC o una comparación que no sea constante.
- **Rule:** `features/clan` tiene un solo módulo criptográfico con estas construcciones. Todo texto va en UTF-8. La clave HMAC son los 32 bytes que resultan de decodificar los 64 caracteres hexadecimales de `AUTH_PEPPER`, no su texto. Todo hash se guarda en hexadecimal en minúsculas.

| Dato | Construcción | En D1 |
|---|---|---|
| Código de Familia | 10 caracteres, cada uno de 5 bits de `getRandomValues` sobre `0123456789ABCDEFGHJKMNPQRSTVWXYZ` | `HMAC-SHA-256(pepper, "code:v1:" + código sin guion)` |
| PIN | 4 dígitos | `HMAC-SHA-256(pepper, "pin:v1:" + memberId + salt + PIN)`, con `salt` de 16 bytes en 32 caracteres hexadecimales |
| PIN temporal | Valor uniforme de 0000 a 9999 por rechazo; desde 1.4 se repite el sorteo si sale débil | Igual que un PIN, con `pin_temporary = 1` |
| Token de sesión y de pase | 32 bytes de `getRandomValues` en base64url sin relleno | SHA-256 del texto del token |
| `OPERATOR_TOKEN` | Texto de 64 caracteres hexadecimales | No se guarda |

**Vectores de prueba**, con `AUTH_PEPPER` = `000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f`:

| Entrada | HMAC |
|---|---|
| Código `7K3MQ-9XW2T` | `d20edd225dc3f98b9cb7583c2f36a997378be25d0c8d1dc8d4c15819b8df0bd1` |
| PIN `4071`, `memberId` `3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11`, `salt` `00112233445566778899aabbccddeeff` | `4e880131386752216b671247d08078897c7530156c250510792ff1841a88358d` |

- **PIN débil:** son débiles exactamente el mismo dígito cuatro veces; cuatro dígitos que suben o bajan de uno en uno, donde 9→0 y 0→9 también son pasos; cualquier valor de 1900 a 2099; y `1212`, `1122`, `2580`, `0852`, `1313`, `6969` y `1004`. Un PIN temporal nunca lo es.
- **Una sola regla (historia 1.7):** la regla anterior sale del módulo criptográfico de `features/clan` y pasa a ser una función pura en `packages/contracts/src/pin.ts`, sin copia de la lista en otro sitio. La usan la web, para rechazar al escribir el PIN la primera vez, y el servidor, que sigue siendo quien decide y responde `pin_too_weak`; el sorteo del PIN temporal usa la misma. Va en `packages/contracts` y no en `packages/rules`, que la columna reserva para las reglas de juego y E01 no crea. El comando de siembra ejecuta el módulo criptográfico en Node sin compilar, así que la importación nueva tiene que resolverse también allí.
- **Comparación:** el PIN se comprueba con `crypto.subtle.verify("HMAC", ...)` sobre el HMAC guardado, nunca comparando textos. El secreto de operador usa la misma función: el servidor firma el valor esperado con el pepper y verifica el recibido. Códigos y tokens se buscan por su hash en un índice único.
- **Prohibido:** `crypto.subtle.timingSafeEqual`, porque es una extensión de Workers que Web Crypto en Node no tiene.
- **Verificado el 2026-12-26:** HMAC y SHA-256 en `subtle`, `getRandomValues` y `randomUUID` figuran en [Workers](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/) y en [Node 24](https://nodejs.org/docs/latest-v24.x/api/webcrypto.html). Cloudflare recomienda `verify` [contra ataques de tiempo](https://developers.cloudflare.com/workers/examples/signing-requests/). La documentación leída de Node no afirma que `verify` sea constante.

### AD-28 – Normalización de nombres y códigos

- **Binds:** 1.5, 1.8, 1.2, 1.3, E02
- **Prevents:** dos perfiles que se leen igual o un código correcto rechazado por cómo se escribe.
- **Rule:** Una sola regla de `packages/contracts/src/clan.ts` produce la de nombres de Miembro y de Carogotchi (`displayNameSchema`, de 1 a 12) y la de nombres de Clan y de Familia (`groupNameSchema`, de 1 a 24, E01-REQ-166). Primero normaliza: NFC; quita de los extremos todo el espacio en blanco que quita `String.prototype.trim` (como tabuladores, saltos de línea, espacios de no separación y U+FEFF); deja en uno los espacios U+0020 seguidos; y convierte `’` en `'`. Después acepta solo puntos de código de `\p{L}`, `\p{N}`, el espacio U+0020, el guion `-` y el apóstrofo `'`, y cuenta la longitud en puntos de código, ya normalizado. Se rechazan por tanto los demás espacios en blanco dentro del nombre, los emojis, los puntos de código invisibles o ignorables por defecto, los controles de dirección y los caracteres de marcado. El servidor guarda el nombre normalizado y no lo escribe en ningún registro (AD-16). Para el código, el servidor quita espacios y guiones, pasa a mayúsculas y lee `O` como `0` e `I` y `L` como `1`, como define Base32 de Crockford.
- **Enmienda del 2026-12-26 (revisión de seguridad de 1.5):** el esquema rechaza todo nombre con un punto de código que Unicode marca como ignorable por defecto (`Default_Ignorable_Code_Point`, como U+3164, U+115F o U+1160), y con ello el que quedaría vacío sin ellos: cuentan como letras, pero no se ven.

### AD-29 – La sesión con PIN temporal se limita por el estado del Miembro

- **Binds:** 1.5, 1.3
- **Prevents:** saltarse la elección de PIN con otra ruta.
- **Rule:** `members.pin_temporary = 1` limita toda sesión del Miembro, leída en cada petición. No existe un tipo de sesión aparte. `me.choosePin` borra las demás sesiones: si un administrador entró antes con el PIN temporal, pierde el acceso. En `policy.ts`, la regla por defecto de una acción con sesión responde `forbidden` mientras el PIN es temporal; las excepciones son explícitas: `me.read` y `me.choosePin`, además de las acciones abiertas a cualquiera y las que solo piden pase.

### AD-30 – Reloj inyectado

- **Binds:** 1.5, 1.4, 1.2, 1.3, 1.6
- **Prevents:** instantes distintos dentro de una petición y pruebas que esperan de verdad.
- **Rule:** `Clock` es `{ now(): number }`, en milisegundos UTC. `platform` entrega `Date.now`. El servidor lo lee una vez por petición, después de haber leído el cuerpo, para que un cuerpo que tarda en llegar no atrase la hora de una espera, una sesión o un PIN reciente; usa ese valor también en los reintentos. Ningún SQL calcula la hora. E01 guarda instantes y no calcula el Día del Clan: lo crea E02 (AD-9).

### AD-31 – Qué significa cada id del registro de seguridad

- **Binds:** 1.4, 1.2, 1.3
- **Prevents:** filas que unos leen como «quién lo hizo» y otros como «a quién».
- **Rule:** `member_id` es el Miembro **afectado** y `family_id`, su Familia o la Familia gestionada. `device_pass_id` es el pase desde el que llegó la petición. Un dato que no aplica queda en `NULL`; en `clan_renamed`, `member_id` y `family_id`. Los tipos forman una lista cerrada en `features/clan`.

| Historia | Tipos |
|---|---|
| 1.4 | `pin_wait_started`, `pin_blocked`, `clan_bootstrapped`, `clan_admin_pin_reset` |
| 1.2 | `family_created`, `family_code_issued`, `family_code_annulled`, `family_sessions_closed`, `member_role_changed`, `member_joined`, `clan_renamed` |
| 1.3 | `member_added`, `member_renamed`, `member_pin_reset`, `member_retired`, `member_reactivated` |

### Secretos y cookies

| Secreto | Local y pruebas | `preview` | `production` | Copia |
|---|---|---|---|---|
| `AUTH_PEPPER`, 64 caracteres hexadecimales | Valor inventado en `.dev.vars`, fuera de git, y en la configuración de Vitest | Secreto del Worker | Secreto del Worker, distinto del de `preview` | Gestor de contraseñas |
| `OPERATOR_TOKEN`, 64 caracteres hexadecimales | Igual | Secreto del Worker, solo durante una operación | Igual | No se guarda: se genera otro |

- El Worker no arranca sin `AUTH_PEPPER` válido desde 1.5. `OPERATOR_TOKEN` es opcional.
- **Cambiar `AUTH_PEPPER`** deja sin valor todos los PIN y códigos. Las sesiones y los pases siguen, porque su hash no usa el pepper. Recuperación: rescate del Administrador del Clan, código nuevo por Familia y restablecer el PIN de cada Miembro.
- **Cambiar `OPERATOR_TOKEN`** no afecta a nadie más.

| Cookie | Atributos |
|---|---|
| `__Host-session` | `Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=31536000` |
| `__Host-device` | `Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=34560000`; se vuelve a enviar en cada entrada |

La caducidad real la decide el servidor. 400 días es el [máximo que admite Chrome](https://developer.chrome.com/blog/cookie-max-age-expires). La cookie de un pase anulado o liberado no se borra: hace falta para heredar el historial. En local, `Secure` [admite `http://localhost`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie); con el prefijo `__Host-` vale en Chromium y Firefox, pero WebKit descarta esas cookies sobre `http://localhost`. Se acepta: el desarrollo local y las pruebas automáticas en navegador usan Chromium o Firefox y Safari se comprueba en `preview`.

### Amenazas

| Amenaza | Defensa | Lo que queda |
|---|---|---|
| Enumerar códigos | 50 bits, límite por IP, mismo error para inexistente, sustituido, anulado y mal formado | El limitador es aproximado y [cuenta por ubicación](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) |
| Enumerar perfiles | Pase obligatorio; la lista no lleva rol ni bloqueo y va ordenada por nombre; `not_found` uniforme | Quien tiene pase ve los nombres de esa Familia: es la excepción de INV-1 |
| Descubrir administradores | El rol no sale antes de la sesión | Tras 10 fallos, `resetBy` o la espera de 24 horas lo revelan |
| Bloquear a otro a propósito | Restablecer PIN; el Administrador del Clan solo espera | Posible para quien tenga pase; se corta anulando. Las sesiones abiertas siguen y el PIN dentro de la sesión no se ve afectado |
| Fijar una sesión | El token nace en el servidor al entrar; nunca se acepta uno del cliente; entrar borra el anterior | – |
| Robar una sesión en un dispositivo compartido | 30 minutos sin uso, una sesión por navegador, PIN reciente para administrar, `HttpOnly` | Durante esos 30 minutos, quien coja la tableta juega con el perfil abierto |
| Petición desde otro sitio | `SameSite=Strict`, `Origin` exacto en todo `POST`, ningún `GET` cambia datos de juego | – |
| Reutilizar un PIN temporal | Deja de valer al elegir otro; elegir borra las demás sesiones | No caduca por tiempo; quien lo vio puede usarlo antes que su dueño, y el dueño puede elegir el mismo número |
| Adivinar el PIN desde una sesión robada | 5 fallos cierran la sesión | – |
| Volver con un perfil nuevo tras ser retirado | Anular el código de la Familia, que anula también los pases (AD-12); la web lo propone al retirar y la lista de retirados avisa con «Código sin cambiar» | Mientras no se anule, quien conserve el pase o el código puede crear perfiles nuevos, también hasta llenar la Familia (`family_full`), lo que impide altas y reactivaciones. Se acepta sin regla nueva: decidido por el orquestador, pendiente de revisión del product owner |
| El navegador reenvía un `POST` por su cuenta cuando el servidor corta una conexión reutilizada (reproducido con Chromium) | Ninguna todavía; la [historia 1.9](../tickets/story-las-peticiones-repetidas-no-cuentan-dos-veces.md) la añade para el PIN y «Soy nuevo» | Severidad baja, sin intentos de adivinar de más: un PIN erróneo puede contar dos veces; un «Cambiar PIN» correcto reenviado informa de PIN erróneo; un «Soy nuevo» reenviado puede acabar en un perfil duplicado; un alta, una reactivación o un «Crear familia» reenviados pierden su PIN o su código una vez y se recuperan restableciendo el PIN o emitiendo otro código |
| Copia robada de D1 | Tokens y códigos como hash; PIN con pepper fuera de D1 | Nombres y avatares se leen |
| Abusar del rescate | 256 bits, 404 sin configurar o erróneo, suceso anotado | El código y el PIN temporal quedan en la terminal del operador |

El registro no dice **qué** administrador actuó, solo sobre quién y desde qué pase: la columna no permite otro id.

**Riesgos residuales de la historia 1.4** ([resultado](../tickets/story-el-pin-y-la-sesion-resisten-a-quien-no-es-su-dueno-result.md)):

- **El limitador por IP no es un techo exacto.** En Workers Free el enlace funciona (pregunta respondida el 2026-12-26), pero medido en `preview` desde un cliente dejó pasar 90 peticiones seguidas y solo rechazó con ráfagas en paralelo (46 respuestas 429 de 240 con 12 a la vez y 78 de 120 por IPv4 con 8 a la vez), con 60 cada 60 s configuradas. E01-REQ-33 se cumple en su clase, no como cifra exacta; la adivinación de un PIN la acota el bloqueo por perfil.
- **Espera o bloqueo sin suceso.** Un PIN correcto en el intento de un umbral se cuenta antes (AD-23). Si después falla el lote, la espera o el bloqueo quedan y `security_events` no dice nada.
- **Cada lectura autorizada escribe.** Renovar sesión y pase escribe una o dos filas por petición. La [historia 1.9](../tickets/story-las-peticiones-repetidas-no-cuentan-dos-veces.md) lo acota: la renovación escribe como mucho una vez por minuto y sesión (E01-REQ-176).
- **Dejar fuera a una Familia.** Quien tenga un pase puede bloquear los perfiles ordinarios de una Familia en 4 h 15 min y mantener fuera al Administrador del Clan con un fallo al día. Desde la historia 1.2 se corta anulando el código, que anula todos los pases, si el Administrador del Clan tiene una sesión abierta; si no, necesita el rescate del operador.
- **Miembro bloqueado.** Lo restablece un administrador con `member.resetPin`; al Administrador del Clan, el rescate del operador.
- **PIN elegido sin respuesta.** Si se guardó y la respuesta se perdió, queda ese PIN aunque la persona escriba después otro distinto.
- **PIN con forma de cumpleaños.** 344 de los 9 763 valores aceptados se leen como una fecha de día y mes; un PIN así no dura en un dispositivo compartido y muy usado.

**Riesgos residuales de la historia 1.7** ([resultado](../tickets/story-los-avisos-de-entrada-se-entienden-a-la-primera-result.md)):

- **Lo que dice `attemptsLeft`.** Quien tenga un pase válido de la Familia y envíe un PIN erróneo para un perfil activo sabe si ese perfil acumula exactamente tres o cuatro fallos seguidos, sumados los de todos los dispositivos y personas (sin `details` son uno o dos, o el PIN cambió durante el intento), y, comparando respuestas en el tiempo, si alguien entró bien entre medias. No revela el rol, ni quién falló ni cuándo. Antes ya se podían hacer cuatro intentos en silencio por cada entrada del dueño. El reconocimiento del product owner está pendiente ([Notes de la épica](../epic-entrar-en-el-clan.md#notes)).
- **Lo que dice `reason: "expired"`.** Solo quien tiene la cookie de esa sesión sabe que la sesión sigue existiendo, que su Miembro está activo y que ha pasado algún límite y, al repetir la petición, cuándo se borra o se retira al Miembro. Dura hasta que se borra la fila; la limpieza semanal llega con la historia 1.6.
- **Otra pestaña.** Tras un canje, un intento de PIN o una salida en otra pestaña no se ve la línea, aunque la sesión caducada fuera la propia: sin certeza, no hay línea.

### Enmiendas de la historia 1.3

Decididas por el orquestador el 2026-12-27; pendientes de revisión del responsable de producto. Las tablas anteriores ya las recogen.

- **Guardas de restablecer y retirar.** `member.resetPin` y `member.retire` ya no usan `versionIs` del Miembro, sino `memberActive` del afectado con el rol que juzgó `authorise`. Así, un Miembro que guarda su perfil en bucle no puede impedir que lo retiren o le restablezcan el PIN. `member.setRole` hace lo mismo al quitar el cargo; al nombrar Administrador de Familia conserva `versionIs`, porque depende también de `pin_temporary`.
- **PIN temporal y cargo.** A un Miembro cuyo PIN sigue siendo temporal no se le puede nombrar Administrador de Familia: quien vio el PIN entraría con el cargo. `member.setRole` responde entonces `state_changed` con `details` `{reason: "pin_temporary"}`; quitar el cargo no mira el PIN.
- **Orden y SQL.** `pin_required` va antes que `state_changed`. La lista de retirados va de la retirada más reciente a la más antigua, 100 como máximo. El mayor de `now` y `retired_at` se escribe con `CASE`, por el SQL portable ([AD-22](../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-22--portabilidad-entre-plataformas)).
- **Código y retirada (D2).** `codeAnnulledSince` es cierto también si la Familia no tenía código vigente al retirar, porque anular ya había anulado sus pases ([AD-12](../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-12--código-de-familia-y-pase-de-dispositivo)). En ese caso la web no hace la pregunta de E01-REQ-70 y la lista no muestra «Código sin cambiar».
- **Riesgos aceptados.** Un retirado que conserve el pase puede crear un perfil nuevo (D3) y el navegador puede reenviar un `POST` ([Amenazas](#amenazas)).

### Enmiendas de E12

E12 se apoya en este diseño y lo amplía al construirse; hasta entonces lo de arriba describe el código. El detalle está en [`arch-epic-invitar-con-qr`](../../epic-invitar-con-qr/arch-epic-invitar-con-qr/arch-epic-invitar-con-qr.md).

- **Canje:** `devicePass.redeem` acepta también el código de una invitación, con la misma forma y la misma negativa.
- **Lotes:** quitar el cargo, retirar, restablecer el PIN y el rescate del operador anulan además las invitaciones vivas de esa persona. `familyCode.annul` deja de exigir `versionIs` de la Familia y exige que el código siga vigente, para que nadie de la Familia pueda estorbar la anulación (D-E12-38). `families.create` gana el tope de 20 Familias y suma 1 a la `version` del Clan.
- **Registro (AD-31):** la lista cerrada suma `invitation_created`, `invitation_used`, `invitation_annulled` y `family_renamed`.
- **Límite por cliente:** comprobar una invitación y crear una Familia con ella cuentan en el mismo contador que `redeem` y `login`.
- **Limpieza (1.6):** borra también las invitaciones terminadas hace más de 30 días.

## Spine impact and deferred

**Cambios que necesita la columna.** Este documento no la edita.

| Dónde | Qué |
|---|---|
| AD-13 | Ya recogido en la columna: `attemptsLeft` en `pin_incorrect` y una sola función de PIN débil |
| AD-15 | Anotar que `reset-clan-admin` puede emitir además un código (A-E01-12). Sin ello, el Clan puede quedarse sin nadie que pueda entrar, que es lo que AD-15 evita |
| Contract index | Añadir la fila «Rutas de acceso y administración», definida en E01, con ruta `tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml` |
| AD-4 | El orden empieza por validar el esquema. AD-13 comprueba el límite por IP «antes que nada» y AD-15 exige 404 sin secreto en toda ruta de operador. Aquí esas dos comprobaciones y la de `Origin` van antes del esquema |
| AD-5 y E01-REQ-17 | Piden un lote para cada cambio; AD-13 pide un `UPDATE ... RETURNING` suelto. AD-23 lo declara como única excepción |
| AD-14 | Precisar que la ventana de 30 días se cuenta desde el último uso (AD-24) |
| AD-20 y AD-11 | Retirar a un ya retirado: `state_changed` o `not_found` (ver [Open questions](#open-questions)) |
| AD-21 | `RETURNING` en DSQL sigue sin verificar. Si falta, la reserva pasa a una transacción con `SELECT ... FOR UPDATE` |

La contradicción de A-UX-7 de `EXPERIENCE.md` («Otra familia» borraba el pase) ya está corregida: dice lo que AD-14.

**Aplazado a cada historia:** nombres de archivos y funciones, aspecto de los 8 avatares (`avatar-1` a `avatar-8`), lista exacta de PIN comunes y textos de las pantallas. La lista exacta de PIN débiles la fijó después el product owner para 1.4 y está en [AD-27](#ad-27--construcciones-criptográficas).

**Fuera de este diseño:** el percentil 95 de CPU (E01-REQ-81), el correo de aviso, la copia cifrada y la factura solo se comprueban en `production`.

## Open questions

- **Retirar a un Miembro ya retirado – respondida el 2026-12-26 por el product owner.** `member.retire` responde `state_changed` a quien podría gestionar a ese Miembro y `not_found` a los demás (ajusta E01-REQ-109 y E01-REQ-110).
- **Un campo nuevo en `Me` con pestañas abiertas – abierta (2026-12-27), para el responsable de arquitectura.** `meSchema` es estricto: cuando exista `production`, añadir un campo a `Me` rompería las pestañas que siguen abiertas con la web anterior. La historia 1.8 añadió `clanName` antes de que exista. ¿Cómo se añaden campos a partir de entonces?

## Assumptions

- **A-E01-1 – Secreto de operador erróneo:** responde `not_found`, igual que sin configurar.
- **A-E01-2 – Arranque repetido y rescate sin Clan:** responden `state_changed`.
- **A-E01-3 – Origen ajeno:** responde `forbidden`.
- **A-E01-4 – Canjear con un pase vigente:** libera el pase anterior, hereda su historial y cierra la sesión de ese navegador.
- **A-E01-5 – Pases ya liberados al anular:** pasan también a `annulled`, porque E01-REQ-44 dice «todos».
- **A-E01-6 – PIN reciente en lecturas:** lo pide la lista de retirados, que AD-11 lista como acción de administración, pero no las listas de Familias ni de Miembros activos.
- **A-E01-7 – Nombres de Familia:** distintos dentro del Clan; repetido, `name_taken`.
- **A-E01-8 – Renombrarse a uno mismo:** no se anota en el registro de seguridad; crear perfil con «Soy nuevo», sí.
- **A-E01-9 – Cambio al mismo rol:** responde `state_changed` y no cierra sesiones.
- **A-E01-10 – Uso del pase:** toda petición que renueva la sesión renueva también el pase vigente.
- **A-E01-11 – Listas sin cursor:** con 20 a 40 Miembros, `LIMIT 100` basta y se aparta de la convención de 20 por página.
- **A-E01-12 – Rescate con código:** el operador puede pedir también un código nuevo. AD-12 reserva los códigos al Administrador del Clan, pero el operador ya emite el primero en el arranque. Confirmado por el product owner el 2026-12-26.
- **A-E01-13 – Dónde se ve el nombre del Clan:** lo nombran los títulos de las pantallas con sesión; «Clan» como etiqueta de pestaña y «quien lleva el clan» son palabras comunes y no cambian.
