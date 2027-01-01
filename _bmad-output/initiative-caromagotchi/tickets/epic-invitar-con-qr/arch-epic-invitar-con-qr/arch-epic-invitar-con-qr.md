---
title: "Invitar con un código QR – Diseño técnico"
template: arch-epic
label: "Epic Technical Design"
version: 1.0.0
category: delivery
status: final
created: "2027-01-01"
updated: "2027-01-01"
sources:
  - ../epic-invitar-con-qr.md
  - ../tickets/story-quien-abre-un-enlace-de-invitacion-entra-en-su-familia.md
  - ../tickets/story-el-administrador-ensena-un-codigo-qr-para-entrar-en-su-familia.md
  - ../tickets/story-una-invitacion-crea-una-familia-nueva-con-su-administrador.md
  - ../ux-epic-invitar-con-qr/ux-epic-invitar-con-qr.md
  - ../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md
  - ../../epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md
  - ../../epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md
companions:
  - contract.yaml
---

# Invitar con un código QR – Diseño técnico

## Table of Contents

- [Context and inherited spine](#context-and-inherited-spine) – qué se hereda y qué decide este documento
- [Codebase grounding](#codebase-grounding) – lo leído y lo medido
- [Story seam contracts](#story-seam-contracts) – rutas, permisos, negativas y reparto por historia
- [Data schema and migrations](#data-schema-and-migrations) – la tabla `invitations`, su vida y su limpieza
- [Component and state flows](#component-and-state-flows) – lotes, carreras, enlace, llegada y código QR
- [Invariants and decisions](#invariants-and-decisions) – AD-130 a AD-139
- [Security and privacy](#security-and-privacy) – amenazas, controles y riesgos aceptados
- [Test strategy](#test-strategy) – dónde se prueba cada cosa y qué va en la CI
- [Dependency analysis](#dependency-analysis) – orden, contratos, pistas y la única pull request
- [Portability](#portability) – reserva de AWS, despliegue y vuelta atrás
- [Spine impact and deferred](#spine-impact-and-deferred) – cambios en otros documentos
- [Decisiones al refinar](#decisiones-al-refinar) – D-E12-23 a D-E12-39
- [Desajustes encontrados](#desajustes-encontrados) – entre documentos y con el código
- [Open questions](#open-questions) – lo que decide el responsable de producto
- [Assumptions](#assumptions) – lo que nadie había fijado

## Context and inherited spine

Este documento fija lo que comparten las historias 12.1, 12.2 y 12.3 de [E12](../epic-invitar-con-qr.md): la tabla, las rutas, los permisos, los lotes, la forma del enlace, cómo lo lee la web y el generador de códigos QR. La forma exacta de cada petición y respuesta está en [contract.yaml](./contract.yaml); los textos y los estados de cada pantalla, en el [diseño de pantallas](../ux-epic-invitar-con-qr/ux-epic-invitar-con-qr.md).

- **Capacidad:** acceso y roles (CAP-1). **OKR:** familias activas (OKR-1).
- **Invariantes:** acceso solo del clan (INV-1), sin registro público (INV-2), datos mínimos (INV-6), estado único (INV-10) y administración acotada (INV-11). En INV-1 e INV-2, «Código de Familia válido» se lee «código o invitación válidos»; el texto lo cambia el responsable de producto en el PRD.
- **Tamaño:** el Clan real tendrá probablemente 4 Familias y unas 20 personas. Los límites se quedan en los de hoy: 12 Miembros por Familia y, desde E12, 20 Familias.

| Decisión heredada de la [columna](../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md) | Qué obliga aquí |
|---|---|
| Lote atómico con guardas (AD-5) | El uso se comprueba y se suma en el lote que da el acceso; cada recuento lleva su fila ancla |
| Sin recibos en acceso y administración (AD-6) | La respuesta lleva un secreto o una sesión: ninguna ruta de E12 usa `command_receipts` |
| Autorización única (AD-11) | Ocho acciones nuevas en `policy.ts` |
| Código y pase (AD-12), sesión (AD-14) | La invitación cuelga del código vigente y da un pase igual que el suyo |
| PIN (AD-13) | El límite por IP es el mismo contador; PIN reciente para crear y anular |
| Datos mínimos (AD-16) | Ids e instantes; nunca el secreto, el enlace ni un nombre en un registro |
| Migraciones que solo añaden (AD-19), portabilidad (AD-22) | Una tabla nueva, SQL portable y guardas con nombre |
| Respuestas tolerantes (AD-44 y 9.2) | La web lee con `tolerant`; `AdminFamily` gana un campo |
| Service worker (AD-82) | Navegaciones a la red y, si falla, el armazón; nada de `/api` |

## Codebase grounding

Leído el 2027-01-01 en `ac330b9` y en la rama de la historia 9.2, sobre la que se construye E12.

| Costura construida | Qué hace hoy | Qué cambia E12 |
|---|---|---|
| `apps/api/src/features/clan/entry.ts`, `redeemFamilyCode` | Busca el HMAC del código, crea el pase, hereda el historial, libera el pase anterior y cierra la sesión de la cookie | Busca también una invitación; el resto del lote es el mismo |
| `features/clan/administration.ts` | `administerBatch` exige el rol leído y anota el suceso. `createFamily` no tiene tope ni fila ancla | Crear y anular invitaciones pasan por ahí. `createFamily` gana el tope de 20 |
| `setMemberRole`, `retireMember`, `resetMemberPin` y `resetClanAdmin` | Cierran sesiones | Anulan además las invitaciones vivas de esa persona |
| `administration.ts`, `annulFamilyCode` | Exige `versionIs` de la Familia, que cambia con cada alta | Exige solo que el código leído siga vigente (D-E12-38) |
| `features/clan/crypto.ts` | `newFamilyCode()` y `hashFamilyCode` | Códigos de longitud dada y dos prefijos nuevos |
| `features/clan/security-log.ts` | Lista cerrada de sucesos | Cuatro tipos más, sin columnas nuevas |
| `http/policy.ts` | `administration(roles, ...checks)` | `Resource` gana `invitationId` y una comprobación, `invitationExists` |
| `packages/contracts/src/auth.ts`, `redeemRequestSchema` | `code`, de 1 a 64 caracteres | Nada |
| `apps/web/src/features/entry/code-screen.tsx` | `maxLength={64}`: un enlace pegado se cortaría | Admite 256 y extrae el código del enlace |
| `app/use-steps.ts` | Cada paso es una entrada `{ depth }`; una entrada sin estado cuenta como profundidad 0 | Un enlace que llega con la página abierta es una entrada sin estado: la trata antes ([Llegada](#llegada-lectura-memoria-e-historial)) |
| `app/reload-gate.ts` y `reload-rules.ts` (9.2) | Recargan solas en Casa o en la carga fallida | Una condición más: ninguna invitación en memoria |
| `app/seen-once-screen.tsx` y `code-panel.tsx` | «Solo se ve ahora» y «Copiar» | La pantalla del código QR reutiliza la primera |
| `features/admin-family/use-administration.tsx` | `state_changed` se lee como «Hecho» | Los motivos nuevos se tratan en la propia orden, antes de llegar ahí |
| `apps/web/public/_headers` | CSP `default-src 'self'` y `Referrer-Policy: same-origin` | Nada |

**Medido en una prueba desechable**, con los dos navegadores que tiene Playwright en esta máquina (Chromium y WebKit):

| Hecho | Consecuencia |
|---|---|
| Tocar un enlace que solo cambia el fragmento, con la página abierta, lanza `popstate` y después `hashchange`, en una entrada nueva con `history.state` a `null` | Sin tratarlo, `useSteps` lo leería como «volver al primer paso» |
| `event.request.url` de una navegación llega al service worker **con** el fragmento; al servidor nunca | El worker de la 9.2 no lo usa (solo `pathname`), pero ningún cambio puede usar esa dirección como clave ni anotarla |
| Si la dirección cambia de fragmento con un `location.reload()` ya en marcha, la página nueva llega **sin** él; si al llegar el fragmento se vuelve a llamar a `reload()`, llega con él | La llegada repite la recarga cuando la página está congelada |
| Un generador de modo de bytes, corrección M y versiones 1 a 10, de unas 60 líneas densas, dio 338 enlaces de 27 a 211 bytes que `jsqr` 1.4.0 y `zxing-wasm` 3.1.9 leyeron sin un fallo, con `ink` sobre `cream` | El plan A de D-E12-18 es viable. Tarda 1,2 ms por código en Node |
| Capacidad en bytes con corrección M, de la versión 1 a la 10: 14, 26, 42, 62, 84, 106, 122, 152, 180 y 213 | Un enlace admitido mide 213 bytes como mucho |
| La migración de abajo se aplica tras las 16 que hay, sus `CHECK` rechazan los casos prohibidos y las cuatro lecturas usan índice (SQLite) | Sin sorpresas de esquema |

## Story seam contracts

### Rutas

Ocho rutas nuevas y dos ampliadas. Todo `POST` exige `Origin` propio.

| Ruta | Acción | Quién | Historia |
|---|---|---|---|
| `POST /api/device-pass/redeem` (ampliada) | `devicePass.redeem` | Cualquiera | 12.1 |
| `GET /api/admin/families` (ampliada: `invitation`) | `families.listForAdmin` | Administrador del Clan | 12.1 |
| `GET /api/families/{id}/invitation` | `familyInvitation.read` | Administradores | 12.1 |
| `POST /api/families/{id}/invitation` | `familyInvitation.create` | Administradores | 12.1 |
| `POST /api/invitations/{id}/annul` | `invitation.annul` | Administradores | 12.1 |
| `GET /api/invitations/new-family` | `newFamilyInvitations.list` | Administrador del Clan | 12.3 |
| `POST /api/invitations/new-family` | `newFamilyInvitation.create` | Administrador del Clan | 12.3 |
| `POST /api/invitations/check` | `invitation.check` | Cualquiera | 12.3 |
| `POST /api/invitations/found-family` | `family.found` | Cualquiera | 12.3 |
| `POST /api/families/{id}/rename` | `family.rename` | Administrador del Clan | 12.3 |

`POST /api/families` no cambia de forma; gana la respuesta `state_changed` con `clan_full` (12.3).

### Matriz de permisos

Una celda con código es la respuesta exacta. El orden de las negativas es el de E01: sesión, rol, `not_found`, alcance y PIN reciente.

| Acción | Sin sesión | Miembro | Administrador de Familia | Administrador del Clan | PIN reciente |
|---|---|---|---|---|---|
| `familyInvitation.read` | `unauthenticated` | `forbidden` | Propia; otra, `forbidden` | Todas | No |
| `familyInvitation.create` | `unauthenticated` | `forbidden` | Propia; otra, `forbidden` | Todas | Sí |
| `invitation.annul` | `unauthenticated` | `forbidden` | Las de unirse a la propia; otra o una de crear Familia, `forbidden` | Todas | Sí |
| `newFamilyInvitations.list` | `unauthenticated` | `forbidden` | `forbidden` | Sí | No |
| `newFamilyInvitation.create`, `family.rename` | `unauthenticated` | `forbidden` | `forbidden` | Sí | Sí |
| `invitation.check`, `family.found`, `devicePass.redeem` | Sí | Sí | Sí | Sí | No |

```ts
'familyInvitation.read': administration(ADMINS, familyExists, withinReach),
'familyInvitation.create': administration(ADMINS, familyExists, withinReach, recentPin),
'invitation.annul': administration(ADMINS, invitationExists, withinReach, recentPin),
'newFamilyInvitations.list': administration(CLAN_ADMIN),
'newFamilyInvitation.create': administration(CLAN_ADMIN, recentPin),
'invitation.check': anyone,
'family.found': anyone,
'family.rename': administration(CLAN_ADMIN, familyExists, recentPin),
```

`loadInvitation` da `invitationId`, `version` y `familyId`; una de crear Familia no tiene `familyId`, así que `withinReach` la niega sola a un Administrador de Familia. Las tres acciones abiertas no miran al actor: lo que las autoriza es el secreto. Con un PIN temporal sin cambiar, las de administración responden `forbidden`, como todas.

### La negativa única

Un secreto mal formado, inexistente, caducado, anulado, gastado, sustituido, de un código que ya no está vigente o de quien ya no puede invitar responde siempre `family_code_invalid` 401, sin `details`, en `redeem`, `check` y `found-family`. Es el mismo código que ya recibe un Código de Familia erróneo.

- `redeem` calcula siempre los dos HMAC y hace siempre las dos búsquedas, código e invitación, a la vez. Así el tiempo no dice cuál de los dos existía.
- Un secreto de un tipo no vale en la ruta del otro: lo garantizan la forma y el prefijo del HMAC.
- En `found-family`, la invitación se comprueba antes que el PIN débil, el tope y el nombre: quien no tiene una válida no aprende nada de ellos. El esquema va antes, como en toda ruta, y solo habla de la petición.

### Motivos de `state_changed`

Lista cerrada `invitationRefusalSchema` en `packages/contracts/src/invitation.ts`. No hay códigos de error nuevos (D-E12-24).

| `reason` | Dónde | Significa |
|---|---|---|
| `no_family_code` | `familyInvitation.create` | La Familia no tiene código vigente |
| `other_invitation` | `familyInvitation.create` | Hay una viva y no es la que la pantalla enseñaba (`replaces`) |
| `too_many_live` | `newFamilyInvitation.create` | Ya hay 5 sin usar |
| `clan_full` | `newFamilyInvitation.create`, `family.found`, `families.create` | El Clan tiene 20 Familias |
| `used` | `invitation.annul` | Ya se había gastado |
| `ended` | `invitation.annul` | Ya estaba caducada, anulada o caída |

La creación número 21 de un administrador en 24 horas responde `daily_limit_reached`, que ya existe.

**Orden de las negativas.** Crear para unirse: `no_family_code`, `other_invitation`, `daily_limit_reached`. Crear para una Familia: `clan_full`, `too_many_live`, `daily_limit_reached`. Fundar: `validation_failed`, `family_code_invalid`, `pin_too_weak`, `clan_full`, `name_taken`.

### Qué pasa al repetir

| Ruta | Al repetir |
|---|---|
| `redeem` con invitación | Otro pase y otro uso, salvo que el navegador ya presente el pase nuevo |
| `familyInvitation.create` | `other_invitation`: la primera quedó creada y su secreto se perdió con la respuesta; la web vuelve a leer y ofrece «Hacer otra» |
| `newFamilyInvitation.create` | Otra invitación, hasta 5 vivas; la que nadie vio se anula desde la lista |
| `invitation.annul` | `state_changed` con `ended` |
| `check` | Nada: no escribe |
| `found-family` | `family_code_invalid`: la primera gastó la invitación. La web lo explica (E12-REQ-46) |
| `family.rename` | El mismo nombre otra vez: 200 |

## Data schema and migrations

**Migración `0017_invitations.sql` – historia 12.1.** El número es el previsto: vale el siguiente libre al fusionar. Contiene ya lo que usa la 12.3, para que la épica lleve una sola migración.

```sql
CREATE TABLE invitations (
  id TEXT NOT NULL PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('join', 'new_family')),
  secret_hmac TEXT NOT NULL UNIQUE,
  family_id TEXT REFERENCES families (id),
  family_code_id TEXT REFERENCES family_codes (id),
  created_by TEXT NOT NULL REFERENCES members (id),
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  max_uses INTEGER NOT NULL CHECK (max_uses >= 1),
  uses INTEGER NOT NULL DEFAULT 0 CHECK (uses >= 0),
  status TEXT NOT NULL CHECK (status IN ('active', 'used', 'annulled')),
  ended_at INTEGER,
  created_family_id TEXT REFERENCES families (id),
  version INTEGER NOT NULL,
  CHECK (uses <= max_uses),
  CHECK (expires_at > created_at),
  CHECK ((status = 'active') = (ended_at IS NULL)),
  CHECK ((kind = 'join') = (family_id IS NOT NULL)),
  CHECK ((kind = 'join') = (family_code_id IS NOT NULL)),
  CHECK (created_family_id IS NULL OR (kind = 'new_family' AND status = 'used'))
) STRICT;
CREATE INDEX invitations_family ON invitations (family_id, status);
CREATE INDEX invitations_creator ON invitations (created_by, created_at);
CREATE INDEX invitations_kind ON invitations (kind, created_at);
```

| Columna o índice | Regla |
|---|---|
| `kind` | `join`, unirse a una Familia; `new_family`, crear una |
| `secret_hmac` | HMAC del secreto con `AUTH_PEPPER` ([AD-131](#ad-131--el-secreto-y-el-enlace)). El secreto no se guarda en ningún sitio |
| `family_id`, `family_code_id` | En `join`, la Familia y **el código concreto** que estaba vigente al crearla. Vacíos en `new_family` |
| `created_by` | Quien la creó. Sirve para el límite diario y para que la invitación caiga con su cargo |
| `expires_at` | `created_at` más 7 días (`join`) o 3 días (`new_family`). Desde ese instante exacto ya no vale |
| `max_uses`, `uses` | 20 o 1. Se copian en la fila para que un cambio futuro del límite no toque las ya creadas |
| `created_family_id` | La Familia que nació de ella. Nunca quién la usó para unirse |
| `version` | Sube con cada cambio, también con un canje que no gasta uso |

Los cuatro límites (7 días y 20 usos, 3 días y 1 uso, 5 vivas, 20 al día) y el tope de 20 Familias son constantes de `apps/api/src/features/clan/`, junto a `MAX_ACTIVE_MEMBERS`: no son cifras de juego y no van en `packages/content`.

### Vida de una invitación

```mermaid
stateDiagram-v2
    [*] --> active : crear
    active --> active : canje que da un pase más
    active --> used : último uso
    active --> annulled : anular, hacer otra o perder el cargo
    used --> [*]
    annulled --> [*]
```

*Caducar y perder el código de la Familia no escriben nada: se comprueban al leer y dentro del lote.*

Una invitación **vale** si se cumple todo, y esa es la única definición, para aceptarla y para enseñarla como viva:

1. `status = 'active'`, `uses < max_uses` y `now < expires_at`.
2. En `join`, su `family_code_id` sigue `active`.
3. Quien la creó está `active` y conserva un cargo que le permita crearla: Administrador del Clan o, en `join`, Administrador de esa misma Familia.

Perder el cargo, retirarse o que le restablezcan el PIN, además, **escribe** `annulled` en las `active` de esa persona, en el lote de `member.setRole`, `member.retire`, `member.resetPin` y `operator.resetClanAdmin`. Así, recuperar el cargo no resucita un enlace antiguo (D-E12-26) y echar a quien usó la sesión de un administrador corta también lo que invitó (D-E12-39). Un código sustituido o anulado nunca vuelve a estar vigente y no necesita esa escritura.

**Limpieza.** La historia 1.6 añade al flujo semanal:

```sql
DELETE FROM invitations
WHERE expires_at <= :now - 2592000000
   OR (ended_at IS NOT NULL AND ended_at <= :now - 2592000000);
```

Ninguna tabla apunta a `invitations`, así que el orden no importa. El juego es correcto aunque la limpieza no se ejecute.

## Component and state flows

### Lotes de cada comando

`actor` es `memberActive` con el rol leído al autorizar. Todos anotan su suceso en el mismo lote.

| Comando | Guardas | Sentencias |
|---|---|---|
| `familyInvitation.create` | `actor`, `versionIs` de la Familia, `statusIs` del código, `invitationsCreatedBelow` | Anular la `join` `active` de la Familia, si la hay; insertar; sumar 1 a la Familia y al Miembro que actúa; `invitation_created` |
| `newFamilyInvitation.create` | `actor`, `liveInvitationsBelow`, `invitationsCreatedBelow`, `familiesBelow` | Insertar; sumar 1 al Clan y al Miembro que actúa; `invitation_created` |
| `invitation.annul` | `actor`, `statusIs` de la invitación `active`. Una que ya no vale, aunque su fila siga `active`, responde `used` o `ended` al leerla y no escribe | `annulled`; `invitation_annulled` |
| `devicePass.redeem` con invitación | `invitationUsable`, `statusIs` del código, `memberActive` de quien la creó con el rol leído y, en un cambio de pase, `statusIs` del pase anterior | Las de hoy, con el `family_code_id` de la invitación; en un cambio de pase, borrar además **todas** las sesiones del pase anterior; sumar el uso; `invitation_used` |
| `family.found` | `invitationUsable`, `memberActive` de quien la creó con rol `clan_admin`, `familiesBelow` | Ver [Fundar una Familia](#fundar-una-familia) |
| `families.create` | `actor`, `familiesBelow` | Las de hoy más sumar 1 al Clan |
| `family.rename` | `actor`; el nombre repetido lo decide `families_name` | Cambiar `name` y `name_key`, sumar 1; `family_renamed` |
| `familyCode.annul` | `actor`, `statusIs` del código `active` que leyó, en lugar de `versionIs` de la Familia (12.1) | Las de hoy |
| `member.setRole` al quitar el cargo, `member.retire`, `member.resetPin` y `operator.resetClanAdmin` | Las de hoy | Las de hoy más anular las `active` de `created_by` |

«Sumar 1 al Miembro» es `bumpMember`, la fila ancla de AD-75: la D1 local ejecuta los lotes de uno en uno, así que ninguna prueba de carrera demuestra que falta y se comprueba que `members.version`, `families.version` o `clans.version` sube.

### Guardas nuevas

| Guarda | Datos | Se cumple si | Fila ancla |
|---|---|---|---|
| `invitationUsable` | `invitationId`, `now` | Está `active`, `uses < max_uses` y `expires_at > now` | La propia invitación |
| `familiesBelow` | `clanId`, `max` | El Clan tiene menos de `max` Familias | `clans` |
| `liveInvitationsBelow` | `kind`, `now`, `max` | Hay menos de `max` que cumplan `invitationUsable` | `clans` |
| `invitationsCreatedBelow` | `memberId`, `since`, `max` | Ese Miembro tiene menos de `max` con `created_at > since`, que es `now` menos 24 horas: una de hace 24 horas justas ya no cuenta | `members` |

`statusIs` admite además `invitations`: anular no mira la versión, para que nadie lo frene canjeando sin parar. Cada guarda nueva se escribe solo en el adaptador (AD-22).

### Qué cuenta como dispositivo

**Un dispositivo es un navegador que recibe un pase que no tenía.** No se guarda nada nuevo: ni huella, ni `User-Agent`, ni lista de quién entró.

- Cada canje aceptado crea un pase y suma 1 a `uses`.
- **Cambio de pase:** si la cookie `__Host-device` presenta un pase `active` y no caducado **de esa misma Familia**, el canje no suma. El lote libera ese pase y crea otro: la Familia tiene los mismos pases que antes. Borra también las sesiones que colgaban de él, porque una sesión no mira su pase: sin eso, una cookie copiada de dispositivo en dispositivo dejaría varias sesiones con un solo uso. La guarda `statusIs` del pase anterior impide usar dos veces la misma cookie para sacar dos pases gratis.
- Con un pase liberado, anulado o de otra Familia sí suma.

Consecuencias que se ven: el navegador, el navegador de dentro de un chat y la aplicación instalada de un iPhone guardan cookies aparte y cuentan como tres; borrar los datos del navegador y volver a entrar cuenta otra vez. Con una Familia de 12 como máximo, 20 deja margen. Lo que el responsable de producto aprobó, «20 dispositivos», se cumple como techo de accesos: de una invitación nunca nacen más de 20 pases de más ni, por cambios de pase, más sesiones que pases.

### Canjear una invitación para unirse

```mermaid
sequenceDiagram
    participant W as Web
    participant A as Worker
    participant D as D1
    W->>A: POST redeem con el código
    A->>A: límite por cliente y dos HMAC
    A->>D: buscar código e invitación, a la vez
    alt ninguno vale
        A-->>W: family_code_invalid
    else invitación
        A->>D: commitBatch: guardas, pase, historial, sesión fuera, uso
        A-->>W: 200 y cookie del pase
    end
```

*Un Código de Familia sigue exactamente el camino de hoy.*

Si falla una guarda, el comando se repite desde la búsqueda: quien llegó tarde a la última entrada recibe la negativa única. El uso se escribe así, con `:n` a 1 o, en un cambio de pase, a 0:

```sql
UPDATE invitations
SET uses = uses + :n,
    status = CASE WHEN uses + :n >= max_uses THEN 'used' ELSE status END,
    ended_at = CASE WHEN uses + :n >= max_uses THEN :now ELSE ended_at END,
    version = version + 1
WHERE id = :id
```

Lo que sigue es lo de siempre: `GET /api/profiles`, «Soy nuevo» y `POST /api/profiles`, que crea un `member`. Con la Familia llena se puede entrar con un perfil que ya existe; el alta responde `family_full`.

### Fundar una Familia

`POST /api/invitations/found-family` recibe `secret`, `familyName`, `displayName`, `avatarId` y `pin`. Un solo lote, en este orden por las claves externas:

1. Insertar la Familia; sumar 1 al Clan.
2. Insertar su código, que nadie ve. Hace falta: los pases y las invitaciones cuelgan de él. El Administrador del Clan puede sustituirlo.
3. Insertar el pase; heredar el historial del de la cookie y liberarlo.
4. Insertar el Miembro, `family_admin`, con su PIN y `pin_temporary = 0`.
5. Borrar la sesión de la cookie; insertar la nueva y su entrada en `device_pass_members`.
6. Invitación a `used`, con `uses = 1`, `ended_at` y `created_family_id`.
7. `invitation_used`, `family_created` y `member_joined`, los tres con el pase nuevo en `device_pass_id`.

Responde 201 con `Me` y las dos cookies. Ningún hecho va a `activity` (E12-REQ-53). Es la única ruta que crea a alguien con cargo sin que lo nombre el Administrador del Clan: por eso solo él emite estas invitaciones y su rol se vuelve a exigir dentro del lote.

**Respuesta perdida.** Un `201` cuya respuesta no llega entera puede haber dejado ya la cookie. «Ver si ya está» pregunta sin escribir nada: primero `GET /api/me` y, si no basta, `check` con el secreto, que sigue en memoria.

| `GET /api/me` | `check` | Qué hace la web |
|---|---|---|
| Un Miembro distinto del que había al llegar, o alguno si no había nadie | No se pide | Casa |
| Nadie, o el mismo que había | Vale | No se creó nada: vuelve al formulario con «No se ha creado. Prueba otra vez.» |
| Nadie, o el mismo que había | `family_code_invalid` | Sigue en «Puede que ya esté creada» |

Mirar solo si hay sesión daría por buena la de quien ya jugaba en ese dispositivo. La web nunca reenvía la petición por su cuenta. El navegador sí puede hacerlo (riesgo ya descrito en E01): la segunda recibe `family_code_invalid`, y por eso la web, **después de haber enviado**, lee esa respuesta como «puede que ya esté creada» y no como un enlace malo.

### Carreras

| Carrera | Qué la resuelve | Qué recibe quien pierde |
|---|---|---|
| Dos dispositivos por la última entrada | `invitationUsable` y el uso en el mismo lote | `family_code_invalid` |
| Dos personas fundan con la misma invitación | Igual | `family_code_invalid`; ni Familia ni Miembro |
| La misma cookie en dos canjes a la vez, para no gastar | `statusIs` del pase anterior; al repetir, ya no es un cambio | El segundo suma un uso |
| Canjear mientras se anula | La fila de la invitación | Si anular llega antes, `family_code_invalid`. Si llega después, el pase vale (D-E12-16) |
| Canjear mientras se sustituye o anula el código | `statusIs` del código | Igual; anular el código anula además el pase recién creado |
| Canjear mientras quien invitó pierde el cargo o se retira | `memberActive` con su rol | `family_code_invalid` |
| Dos administradores crean a la vez para la misma Familia | `versionIs` de la Familia; al repetir, `replaces` ya no coincide | `state_changed`, `other_invitation` |
| Crear mientras se anula el código | `versionIs` de la Familia | `no_family_code` |
| La creación número 20 y la 21 a la vez | `invitationsCreatedBelow` y el Miembro como ancla | `daily_limit_reached` |
| La sexta viva a la vez que la quinta | `liveInvitationsBelow` y el Clan como ancla | `too_many_live` |
| La última de las 20 Familias, por invitación o a mano | `familiesBelow` y el Clan como ancla | `clan_full`; la invitación queda sin gastar |
| Dos Familias con el mismo nombre | `families_name` | `name_taken`; la invitación queda sin gastar |
| Anular una que se está gastando | `statusIs` de la invitación | Si el canje gastó el último uso, anular recibe `used`; si no, se anula igual |
| Renombrar a la vez que emitir un código | Nada: renombrar no mira la versión | Nada: se guardan los dos |
| Anular el código mientras alguien de esa Familia añade, retira o invita sin parar | `statusIs` del código: nada de eso lo cambia | Nada: se anula a la primera |

### El enlace

```text
https://<subdomain>.example/#j1.7K3MQ9XW2T
https://<subdomain>.example/#f1.4T9ZC0M7QK2XW8HB5RJ3VNE6YD
```

| Parte | Regla |
|---|---|
| Origen | `location.origin` de la web que lo crea: solo el propio `PUBLIC_ORIGIN` puede haber creado la invitación, por la comprobación de `Origin` |
| Ruta | `/`, sin parámetros |
| `j` o `f` | Unirse (`join`) o fundar (`found`). Decide la pantalla antes de preguntar nada |
| `1` | Versión de la forma. Otra cifra es un enlace que esta web no entiende: la misma negativa |
| `.` | Separador. Nunca va al final, donde un chat podría cortarlo |
| Secreto | 10 o 26 caracteres del alfabeto Base32 de Crockford, en mayúsculas y sin guion |

- **Sin suma de comprobación:** un enlace cortado se nota por su longitud, y uno alterado recibe la negativa de siempre (D-E12-28).
- **Dos funciones puras** en `packages/contracts/src/invitation-link.ts`, sin imports: `invitationLink(origin, kind, secret)` y `readInvitation(text)`, que admite un fragmento o un enlace entero y devuelve `{ kind, secret }`, `'malformed'` si empieza como uno nuestro pero no lo es, o `undefined`. La usan la web y las pruebas.
- **Código que se escribe:** es el mismo secreto de `j1`, en dos grupos de 5 (`7K3MQ-9XW2T`), como el Código de Familia y en su mismo campo. Se normaliza igual: sin espacios ni guion, en mayúsculas, `O` como `0` e `I` y `L` como `1`. El de `f1` no se enseña para escribir.
- **Campo del código:** si lo escrito contiene un enlace `j1`, la web extrae el código y lo canjea; si es `f1`, abre la llegada de crear Familia. Al servidor nunca va el enlace.

### Llegada: lectura, memoria e historial

`apps/web/src/app/invitation-arrival.ts` se importa el **primero** de `main.tsx`. Al cargarse, antes de pintar y de cualquier petición de la web:

1. Lee `location.hash` con `readInvitation`. Si no es nuestro, no toca nada.
2. Llama a `history.replaceState` con el estado que hubiera y la dirección sin fragmento.
3. Guarda la invitación en una variable del módulo. Nunca en `localStorage`, `sessionStorage`, `history.state`, una caché, la consola ni otra pestaña.

La conserva hasta que se canjea, se descarta o recibe la negativa. Recargar o cerrar la pestaña la pierde: hay que volver a abrir el enlace.

**Con la página ya abierta.** El módulo escucha `popstate` y `hashchange` antes que `useSteps`, porque se registra al importarse. Si la entrada nueva trae una invitación, detiene ese suceso, limpia la entrada y abre la llegada **encima** de la pantalla que hubiera.

`cover` no sirve tal cual: solo pone entrada propia en el primer paso, y aquí la entrada ya la ha puesto el navegador, con profundidad 0. `useSteps` gana una operación, **adoptar** la entrada actual:

- Escribe en ella `{ depth }` con la profundidad del paso más las entradas que ya lo tapaban más 1, y la cuenta como una más de lo que tapa, sea cual sea el paso.
- Apila la forma de cerrar la llegada sobre la que hubiera (una pregunta, un PIN), que vuelve a mandar al cerrarse.
- «Atrás» cierra la llegada y nada más. Después, «Adelante» no la reabre.

Sin esto, «Atrás» no la cerraría fuera de Casa y los movimientos siguientes del historial podrían quedarse esperando.

Con una acción en camino (`isHeld`), limpia la dirección en el acto y espera a la respuesta para enseñarse. Otra invitación que llegue sustituye a la anterior.

**Con la recarga sola (9.2).**

- `ReloadSignals` gana `invited`: con una invitación en memoria, `mayReload` es falso. Cubre también la pantalla de carga fallida, que puede recargarse.
- Si la página ya está congelada (`freeze()`), la llegada no toca la dirección y llama otra vez a `location.reload()`: la página nueva leerá el fragmento. Sin la segunda llamada se perdería (medido). Si la recarga no llega y la página se descongela, lo lee entonces.

**Sesión abierta.** La llegada pregunta con `checkSession` (`GET /api/me` con `X-Refresh: auto`), que no renueva la sesión. Hasta saberlo enseña «Un momento…». Nada se cierra hasta que el canje o la fundación responden bien.

**Sin conexión.** El service worker sirve el armazón y el fragmento sigue en la dirección del documento, así que la llegada se abre. «Entrar» queda desactivado con la banda «No hay conexión» y se activa al volver la red, tras comprobar la sesión. Es así también con el juego instalado. Sin haber abierto nunca el juego en ese dispositivo, lo que se ve es la página del navegador: no hay armazón que servir.

| Dónde se abre | Qué pasa |
|---|---|
| Navegador de siempre | La llegada |
| Android con el juego instalado | Puede abrirse la aplicación, en una página nueva o en la que ya había: los dos caminos de arriba. Lo comprueba una persona |
| iPhone con el juego instalado | La cámara abre Safari. En la aplicación se escribe el código o se pega el enlace |
| Navegador de dentro de un chat | La llegada, con cookies propias de ese navegador (R-E12-03) |
| Un armazón antiguo sin conexión | Ignora el fragmento y abre como siempre; con conexión llega la web nueva |

### Código QR

`apps/web/src/app/qr.ts` exporta `qrModules(text: string): readonly (readonly boolean[])[]`, pura y sin imports. `qr-code.tsx` la pinta.

| Regla | Valor |
|---|---|
| Modo y corrección | Bytes, nivel M (recupera en torno al 15 %) |
| Versión | La menor de 1 a 10 en la que quepa. Más de 213 bytes lanza un error: no puede ocurrir con un origen de 182 caracteres o menos |
| Máscara | La de menor penalización de las ocho |
| Margen | 4 módulos `cream` por cada lado, dentro del propio SVG |
| Pintura | Un `<svg>` con un `<rect>` `#FFF4E0` y un único `<path>` `#2B2233`, `shape-rendering="crispEdges"`. Sin `style` en línea, `data:`, `<canvas>` ni `<img>` |
| Tamaño | Píxeles CSS enteros por módulo: el mayor de 3 a 8 con el que el lado, margen incluido, cabe en el ancho disponible y en el alto de la ventana menos 120 px. Se recalcula al girar |
| Colores forzados | `forced-color-adjust: none` en el SVG: sigue oscuro sobre claro |
| Papel | `print-color-adjust: exact`; sin botón de imprimir |

| Origen | Enlace para unirse | Enlace para fundar |
|---|---|---|
| 45 caracteres | 60 bytes, versión 4, 41 módulos con margen: 287 px a 7 px | 76 bytes, versión 5, 45 módulos: 270 px a 6 px |
| 60 caracteres | 75 bytes, versión 5: 270 px | 91 bytes, versión 6, 49 módulos: 245 px a 5 px |

*Lado en una ventana de 320 px con 288 px libres.* El código para escribir y «Copiar enlace» no dependen de que el código QR se pinte.

**Plan B (D-E12-18):** si el generador no converge en dos intentos, una librería pequeña compilada en el build. Hoy no parece necesario.

### Compartir y copiar

| Acción | Qué hace |
|---|---|
| «Compartir» | Solo si existe `navigator.share`. Envía `{ title, text, url }` con el enlace; el texto no nombra a la Familia, al Clan ni a nadie. Se llama dentro del toque, sin esperar nada antes. `AbortError` no dice nada; otro fallo, «No ha podido ser» |
| «Copiar enlace» | `navigator.clipboard.writeText` con el enlace, solo al tocarlo. Después, «Hecho» |
| El código | Se selecciona a mano (`user-select: all`). No hay un segundo botón de copiar |

La web no escribe nunca en el portapapeles sin ese toque y no lo lee nunca, tampoco en la llegada.

## Invariants and decisions

### AD-130 – Una tabla propia y una sola definición de «vale»

- **Binds:** 12.1, 12.3, 1.6
- **Prevents:** que la lista diga que una invitación vive y el canje la rechace, o al revés.
- **Rule:** La tabla `invitations`, del módulo `clan`, con la vida de [arriba](#vida-de-una-invitación). Una función la consulta para leer y las guardas repiten la condición al confirmar. Caducar no escribe; perder el cargo, sí.
- **Why:** un Código de Familia ni caduca ni cuenta usos, y AD-19 solo permite añadir.

### AD-131 – El secreto y el enlace

- **Binds:** 12.1, 12.2, 12.3
- **Prevents:** un secreto que llegue al servidor en una dirección o que se pueda volver a leer de D1.
- **Rule:** El secreto nace en el servidor con `getRandomValues`, 5 bits por carácter: 10 caracteres (50 bits) para unirse y 26 (130 bits) para fundar. D1 guarda su HMAC con `AUTH_PEPPER`, que llega por `AppConfig`, sin secreto nuevo. Viaja solo en el cuerpo de un `POST` y detrás de `#`.

| Dato | Texto firmado |
|---|---|
| Invitación para unirse | `"invite:join:v1:" + 10 caracteres` |
| Invitación para fundar | `"invite:family:v1:" + 26 caracteres` |

**Vectores**, con el `AUTH_PEPPER` de prueba de [AD-27](../../epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md#ad-27--construcciones-criptográficas):

| Entrada | HMAC |
|---|---|
| Unirse, `7K3MQ9XW2T` | `6e95f2f7e7d1e036888336cdde0fdcbbc306e9c28c07ad6e0a6dfad581b79378` |
| Fundar, `4T9ZC0M7QK2XW8HB5RJ3VNE6YD` | `89d9f003a7cbc2b61ce930d540f238d92c25b23f4b1d64d55c3aabf0ba2f4b9f` |

- **Why:** los prefijos separan usos: un Código de Familia, una invitación para unirse y una para fundar con los mismos caracteres dan tres huellas. Cambiar `AUTH_PEPPER` deja sin valor las invitaciones vivas, como los códigos.

### AD-132 – El uso se gasta con el pase

- **Binds:** 12.1, 12.3
- **Prevents:** más accesos que usos o usos gastados sin acceso.
- **Rule:** El lote que crea el pase suma el uso con `invitationUsable`. Un cambio de pase de la misma Familia no suma. El pase tiene el alcance, la caducidad y la herencia de los de un código.
- **Why:** AD-5; y contar pases nuevos es contar dispositivos sin identificarlos (AD-16).

### AD-133 – Quién invita

- **Binds:** 12.1, 12.3
- **Prevents:** que el permiso nuevo abra los códigos o alcance a otra Familia.
- **Rule:** Un Administrador de Familia crea, ve y anula invitaciones para unirse a la suya. Emitir, sustituir y anular **códigos** sigue siendo solo del Administrador del Clan, que además ve y anula las invitaciones de todas las Familias. Crear Familias por invitación es solo suyo.
- **Why:** PQ-E12-1. El Administrador del Clan conserva la llave: anular el código corta la invitación y todos los pases.

### AD-134 – Fundar es un solo lote y nunca da más que una Familia

- **Binds:** 12.3
- **Prevents:** Familias a medias o un cargo sobre lo que ya existía.
- **Rule:** El lote de [Fundar una Familia](#fundar-una-familia). El cargo es `family_admin` de la Familia nueva. Tope de 20 Familias, contadas todas, también al crearlas desde la administración.
- **Why:** PQ-E12-3, PQ-E12-5 y PQ-E12-6.

### AD-135 – Límites

- **Binds:** 12.1, 12.3
- **Prevents:** adivinar a ciegas y llenar el Clan de invitaciones.
- **Rule:**

| Límite | Valor | Al pasarlo |
|---|---|---|
| Por cliente, compartido con canje e inicio de sesión | 60 cada 60 s, aproximado (AD-13) | `rate_limited` |
| Por administrador | 20 creadas en 24 horas corridas, de los dos tipos | `daily_limit_reached` |
| Por Familia | 1 viva para unirse, 20 dispositivos, 7 días | La nueva anula la anterior |
| Por Clan | 5 vivas para fundar, 1 uso, 3 días; 20 Familias | `too_many_live`, `clan_full` |

- No hay contador de fallos por invitación: quien falla no ha acertado ninguna, y uno compartido dejaría que cualquiera la bloqueara.
- **Why:** con 20 Familias hay como mucho 40 secretos de 50 bits vivos. A ciegas hacen falta unos 2,7 × 10¹³ intentos de media para dar con uno; a 60 000 por minuto, mil clientes a la vez, más de 800 años.

### AD-136 – La llegada lee, limpia y espera

- **Binds:** 12.1, 12.3, E09
- **Prevents:** un secreto en la barra, en el historial de la pestaña o perdido por una recarga, y una sesión cerrada sin querer.
- **Rule:** Lo de [Llegada](#llegada-lectura-memoria-e-historial). Nadie más lee `location.hash`. El service worker no usa como clave, guarda ni anota `request.url` con fragmento.
- **Why:** D-E12-07 y D-E12-08.

### AD-137 – El código QR se genera en el dispositivo

- **Binds:** 12.2, 12.3
- **Prevents:** que un tercero vea un enlace o que haga falta abrir la CSP.
- **Rule:** El generador y la pintura de [Código QR](#código-qr). `jsqr`, dependencia solo de desarrollo, lo comprueba.
- **Why:** D-E12-18 y D-E12-19.

### AD-138 – Solo se ve una vez

- **Binds:** 12.1, 12.2, 12.3
- **Prevents:** secretos en el estado de la web después de cerrar.
- **Rule:** La respuesta de crear vive en la pantalla que la enseña y desaparece con ella. Ni la lista ni `AdminFamily` llevan el secreto. Nada se copia ni se comparte sin un toque.
- **Why:** D-E12-15.

### AD-139 – Qué se registra

- **Binds:** 12.1, 12.3
- **Prevents:** un registro que sirva para entrar o para seguir a alguien.
- **Rule:** `security_events` suma cuatro tipos, sin columnas nuevas y con el sentido de AD-31:

| Tipo | `member_id` | `family_id` | `device_pass_id` |
|---|---|---|---|
| `invitation_created` | `NULL` | La Familia; `NULL` si es para fundar | El de la sesión |
| `invitation_used` | `NULL` al unirse; el Miembro creado al fundar | La Familia | El pase nuevo |
| `invitation_annulled` | `NULL` | La Familia; `NULL` si es para fundar | El de la sesión |
| `family_renamed` | `NULL` | La Familia | El de la sesión |

  Un cambio de pase también anota `invitation_used`. Una invitación que cae con el cargo no anota otra cosa que `member_role_changed` o `member_retired`. Una negativa no anota nada, como hoy. El registro de peticiones sigue siendo ruta sin parámetros, estado, duración y código.
- **Why:** AD-16. Con una sola viva por Familia, el instante y la Familia bastan para saber qué pases salieron de qué invitación.

## Security and privacy

Un enlace de invitación es una llave al portador: vale para quien lo tenga. El diseño acota cuánto abre, a cuántos, durante cuánto tiempo y cómo se cierra. E11 lo revisará ya construido; nada de lo que sigue se apoya en esa revisión.

### El enlace y el código QR

| Amenaza | Control | Riesgo aceptado |
|---|---|---|
| Foto o reenvío del de unirse | 7 días, 20 dispositivos, una sola viva y anular; quien entra es Miembro sin cargo | Hasta entonces, quien lo tenga ve nombres y dibujos de esa Familia, puede crear un perfil y, con él, leer el Clan. Es lo mismo que da hoy un Código de Familia, que además no caduca |
| Mirar por encima del hombro | El código QR y el código están a la vista solo en una pantalla que se abre con PIN reciente | Quien mire puede copiarlo |
| Pantalla olvidada encendida | Caduca; se cierra con «Atrás»; al recargar desaparece | Mientras esté a la vista, se puede escanear. Cerrarla sola molestaría a quien reúne a la familia alrededor |
| Impreso | El papel no dice de qué Familia es; caduca a los 7 días | Vale hasta entonces |
| Barra de direcciones e historial de la pestaña | Se limpia antes de pintar | Ninguno conocido |
| Historial global del navegador, su sincronización y el historial de la cámara | Fuera del alcance de la web: el navegador puede anotar la dirección antes de que el código se ejecute. Lo acotan plazo, usos y que abrirlo no hace nada sin un toque | Quien comparta ese historial puede usarlo mientras viva |
| Vista previa de los chats | El robot pide `/` sin fragmento: recibe la página pública, con el título «Caromagotchi» y sin imagen ni nombres. No gasta usos, porque canjear es un `POST` | La aplicación de mensajes ve el enlace entero, como cualquier mensaje |
| `Referer`, intermediarios y registros del proveedor | El fragmento no viaja en ninguna petición; `Referrer-Policy: same-origin`; registros sin dirección ni cuerpo | Ninguno conocido |
| Caché del service worker | Guarda rutas del armazón, nunca `request.url` ni `/api`; prueba que ninguna clave lleva `#` | Ninguno conocido |
| Analítica y terceros | No hay: la CSP solo admite el propio origen | Ninguno |
| Redirección abierta | El enlace no lleva destino; la ruta es siempre `/` | Ninguno |
| Un código QR falso que lleva a otro sitio | El juego no escanea; la cámara enseña la dirección antes de abrirla | Alguien puede confundirse, como con cualquier código QR |
| Hacer que otro entre en una Familia ajena con un enlace propio | Hace falta una invitación válida del mismo Clan; nada ocurre sin un toque y se avisa de la sesión abierta | Molestia entre conocidos: se vuelve con el código propio |
| Portapapeles | Solo se escribe al tocar «Copiar enlace» | El sistema puede sincronizarlo o enseñarlo |
| Adivinar | 50 o 130 bits, límite por cliente, negativa única y dos búsquedas siempre | El limitador es aproximado, como hoy |

### El permiso nuevo

| Amenaza | Control | Riesgo aceptado |
|---|---|---|
| Un Administrador de Familia invita a quien quiera | Solo a la suya, 12 Miembros y sin dar cargos; el Administrador del Clan ve en cada tarjeta si hay una invitación viva y cuántos dispositivos ha dejado entrar | Se confía en quien administra, que ya podía añadir Miembros |
| Deja de administrar con una invitación viva | Cae en el mismo lote y no vuelve si recupera el cargo; el canje en curso exige su rol | Ninguno |
| Alguien usó la sesión de un administrador para invitar | Restablecer su PIN cierra sus sesiones y anula lo que invitó | Quien ya entró con ella sigue hasta que se le retire |
| El Administrador del Clan no puede cerrarla | Puede anular cualquiera; anular el código corta además todos los pases | Quien ya tiene sesión sigue hasta que se cierre, como hoy |
| Sesión de un administrador olvidada abierta | PIN escrito hace 10 minutos o menos para crear y anular | Dentro de esos 10 minutos, quien coja el dispositivo puede invitar |
| Alguien retirado vuelve con la invitación | Al retirar, la web ya pide cambiar el código, y eso corta la invitación | Si retira un Administrador de Familia y nadie cambia el código, puede volver, como hoy. Con una invitación viva, «Mi Familia» recuerda además anularla (E12-REQ-59) |

### La invitación que crea una Familia

Si se filtra, quien llega primero es Administrador de una Familia nueva dentro del Clan.

| Puede | No puede |
|---|---|
| Leer el Clan: nombres y dibujos de todas las Familias, Carogotchis, Muro de 30 días y ranking | Ver códigos, PIN, retirados, métricas o la administración de otras Familias |
| Visitar, ayudar, regalar, enviar Emotes y tener Citas, con los límites del día | Escribir un texto a nadie: solo nombres, con la regla de siempre |
| Añadir, retirar e invitar Miembros en su Familia, hasta 12 | Tocar a un Miembro de otra Familia, cambiar el nombre del Clan o nombrar administradores |
| Comprobar si un nombre de Familia ya existe | Crear otra Familia |

**Controles:** un uso, 3 días, secreto de 130 bits que no se dicta, solo lo emite el Administrador del Clan y este ve en «Invitaciones» qué Familia salió de cada una. La persona invitada de verdad recibe la negativa y avisa.

**Riesgo aceptado:** lo que ese extraño haya leído o fotografiado antes de que se le eche no se recupera, y afecta a nombres de menores. Nadie recibe un aviso cuando se crea la Familia (PQ-E12-7).

**Cómo se deshace**, desde Clan (administración) y en este orden:

1. «Anular» el código de esa Familia: corta su invitación y todos sus pases, y ya no puede crear otra (`no_family_code`).
2. «Cerrar sesiones» de esa Familia: sin pase, nadie puede volver a entrar. Desde aquí está fuera.
3. Retirar a cada uno de sus Miembros: desaparecen del Clan, del ranking y de las Visitas.
4. «Cambiar nombre» de la Familia. No se borra y sigue contando para las 20 (PQ-E12-8).

El orden importa: cerrar sesiones antes de anular dejaría volver a entrar con el pase.

### Repetición, carreras y denegación de servicio

| Amenaza | Control | Riesgo aceptado |
|---|---|---|
| Reutilizar un enlace gastado | `uses` y `status` dentro del lote | Ninguno |
| Multiplicar accesos con una cookie copiada | Cambio de pase de uno por uno, con guarda, que cierra las sesiones del pase que sustituye | Ninguno conocido |
| Un Administrador de Familia que estorba para que no le quiten el acceso | Anular, cerrar sesiones, retirar y renombrar no dependen de la versión de la Familia | Ninguno conocido |
| Reenvío de un `POST` por el navegador | Un canje repetido gasta un uso más; una fundación repetida no crea otra Familia | Un uso perdido de 20 |
| Inundar de invitaciones | 20 al día por administrador, 1 y 5 vivas | Ninguno |
| Llenar las 20 Familias | Solo con invitaciones del Administrador del Clan, de un uso | Una Familia creada por error ocupa una de las 16 plazas que sobran con el Clan previsto |
| Llenar una Familia de perfiles | 12 Miembros; anular y retirar | Hasta entonces nadie más puede darse de alta, como hoy |
| Gastar los usos de otro | Hay que tener el enlace; «Hacer otra» | Molestia |
| Agotar el límite por cliente de una casa | 60 por minuto bastan para que una familia entera entre a la vez | Aproximado |

## Test strategy

| Capa | Dónde | Qué demuestra |
|---|---|---|
| API | `apps/api/test/invitations/` | Permisos, vida, negativa única, usos, carreras, sucesos y registros |
| Node | `apps/api/test/node/invitation-link.test.ts` y `node/qr/` | Forma del enlace; vectores y lectura con `jsqr` |
| Navegador | `e2e/specs/invitation.spec.ts`, `invitation-qr.spec.ts` y `found-family.spec.ts` | Recorridos, historial, sesión abierta, sin conexión y disposición |
| Service worker | `e2e/specs/service-worker.spec.ts`, contra el build | Un enlace abre la llegada sin red; ninguna clave con `#`; sin recarga con una invitación en memoria |

**Costuras de prueba**

| Necesidad | Cómo |
|---|---|
| Plazos | El reloj inyectado, en el milisegundo anterior y en el exacto |
| Carreras | `hookedStore`, con el otro comando antes del primer lote |
| Sembrar en la API | `seedInvitation({ kind, familyId, createdBy, uses, expiresAt })` en `support/invitations.ts`, con el secreto conocido |
| Sembrar en el navegador | `giveInvitation` en `e2e/support/database.ts`. El enlace sale de `invitationLink` |
| Enlace con la página abierta | `page.evaluate(() => { location.hash = … })` |
| Leer el código QR de la pantalla | Captura del elemento, convertida en píxeles dentro de la página con `createImageBitmap`, y `jsqr` en Node |
| «Compartir» | `addInitScript` que sustituye `navigator.share`, también por `undefined` |
| Que el secreto no está | Buscarlo en la dirección, `history.state`, `localStorage`, `sessionStorage`, las claves y los cuerpos de las cachés, las direcciones pedidas, la consola y todas las tablas de D1 |
| Ruta sin lógica | `unimplemented-routes.test.ts` da una Familia a toda ruta que no conoce: `/api/invitations/{id}` necesita su caso. `examples.ts`, un cuerpo por ruta |

E01-REQ-133, que lista 100 Familias sembradas en D1, sigue valiendo: el tope está en los comandos, no en el esquema. Desde la 12.3 ninguna prueba puede crear más de 20 Familias por la API.

### Etiquetas `@ci`

Tras la 9.2 hay 71 pruebas `@ci`, más de las 40 a 60 que pide `apps/api/test/README.md`. E12 añade **tres como máximo**, una por historia:

| Prueba | Historia | Por qué |
|---|---|---|
| «un enlace de invitación deja entrar y su secreto no queda en ningún sitio» | 12.1 | Recorrido de acceso y secreto en la dirección, con la CSP y el service worker del build |
| «el código QR de la pantalla lleva el enlace de la invitación» | 12.2 | Solo el build tiene la CSP de producción |
| «quien abre una invitación crea su Familia y solo administra la suya» | 12.3 | Recorrido que da un cargo |

Las tres en archivos distintos, para que se repartan entre los tres fragmentos. Permisos, carreras y límites se prueban en la API, que ya corre en cada pull request. Si alguna prueba `@ci` de hoy queda contenida en la primera, pierde la etiqueta en el mismo commit y se anota en `CONTRACTS-12.1.md`.

## Dependency analysis

```mermaid
flowchart LR
  M["main con la 9.2"] --> S1["12.1 Enlace"] --> S2["12.2 Código QR"] --> S3["12.3 Familia nueva"] --> G["Aprobar pantallas, push, preview y fusión"]
```

*Las tres en serie sobre una rama, `epic/e12-invitar-con-qr`; la persona interviene una vez, al final.*

Van en serie porque las tres escriben `entry.tsx`, `labels.ts` y las pantallas de administración. La 12.3 necesita la tabla y la llegada de la 12.1 y la pantalla de la 12.2. Se puede adelantar una pieza: el generador de QR es puro y no depende de nada, así que su pista puede abrirse a la vez que la 12.1, en su propio worktree, y esperar.

### Qué fija cada commit de contratos

Cada uno deja su `apps/api/test/CONTRACTS-12.x.md` y pasa las puertas de la fase 3a.

| Historia | Completo en el commit | Solo la firma |
|---|---|---|
| 12.1 | Migración; `packages/contracts/src/invitation.ts` (`familyInvitationSchema`, `invitationRefusalSchema`, peticiones y respuestas de la 12.1) e `invitation-link.ts` con sus pruebas; `invitation` en `adminFamilySchema`; las tres acciones con su regla y `Resource.invitationId`; las guardas `invitationUsable` e `invitationsCreatedBelow` y `statusIs` de `invitations`; los prefijos de HMAC con sus vectores; los tipos de suceso; `invited` en `reload-rules.ts`; textos en `labels.ts`; enmiendas de `EXPERIENCE.md` | Tres rutas que responden `internal`; `invitation-arrival.ts`, que no lee nada; pantallas vacías |
| 12.2 | `jsqr` en `devDependencies` de `apps/api` y `e2e`; firma de `qrModules`; textos; el mapa `invite` en `DESIGN.md` y en `invite-icon-maps.ts` | `qrModules` y la pantalla |
| 12.3 | Esquemas de sus cinco rutas; cinco acciones; las guardas `familiesBelow` y `liveInvitationsBelow`; `family_renamed`; textos; la respuesta a PQ-E12-9 | Cinco rutas que responden `internal`; los pasos de la llegada |

Lo que el commit de la 12.1 tiene que fijar sin falta, porque las dos pistas lo leerían distinto: cuándo un canje no suma; que la negativa es `family_code_invalid` en las tres rutas; el orden de las negativas; que «viva» tiene una sola definición; qué hace «Atrás» en la llegada con la página recién abierta y con la página en uso, con la operación de adoptar en `useSteps`; que un cambio de pase cierra las sesiones del anterior; que los motivos nuevos de `state_changed` no se leen como «Hecho».

### Pistas

| Historia | Pista | Archivos | Agente |
|---|---|---|---|
| 12.1 | API | `features/clan/` (`invitations.ts` nuevo, `entry.ts`, `administration.ts`, `operator.ts`, `crypto.ts`), `http/invitation-routes.ts`, `platform/cloudflare/d1-store.ts` | Opus |
| 12.1 | Web | `app/invitation-arrival.ts`, `features/invitation/`, `entry.tsx`, `code-screen.tsx`, `main.tsx`, `reload-gate.ts`, `use-steps.ts`, `admin-clan/`, `admin-family/` | Opus en la llegada; Sonnet en el resto |
| 12.1 | Pruebas | `apps/api/test/**`, `e2e/**` | Opus en permisos y carreras; Sonnet en el resto |
| 12.2 | Generador | `app/qr.ts` y su prueba unitaria | Opus |
| 12.2 | Web y arte | `app/qr-code.tsx`, `features/invitation/invitation-panel.tsx`, `app/invite-icon-maps.ts`, hoja de contacto | Sonnet |
| 12.2 | Pruebas | `node/qr/`, `invitation-qr.spec.ts` | Sonnet |
| 12.3 | API | `features/clan/founding.ts` nuevo, `invitations.ts`, `administration.ts`, rutas | Opus |
| 12.3 | Web | `features/invitation/found-family.tsx`, `new-family-invitations.tsx`, `family-card.tsx`, `entry.tsx` | Sonnet |
| 12.3 | Pruebas | `apps/api/test/invitations/`, `found-family.spec.ts` | Opus en el lote y las carreras; Sonnet en el resto |

En cada historia, API, web y pruebas van a la vez tras su commit de contratos. Un solo agente ejecuta pruebas de navegador en cada momento.

### Ciclo de cada historia

1. Commit de contratos: `lint`, `typecheck`, `test`, `art:check` y `e2e:ci`.
2. Pistas, convergencia y `pnpm e2e` una vez. En la 12.1 y la 12.3, además, `service-worker.spec.ts` contra el build, porque cambian lo que decide la recarga.
3. Revisión de seguridad independiente (Opus, sin ver el razonamiento de quien construyó), con las tablas de [Security and privacy](#security-and-privacy) como lista. En la 12.2 basta la revisión de código.
4. QA en el navegador contra el build, arreglos, simplificación y deriva documental. Un commit por historia en la rama.

### La pull request única

Se pide una sola vez, con las tres historias hechas:

1. Aprobar las pantallas, los textos, el aspecto del código QR y el icono `invite`, con capturas en local.
2. Push, tras la doble ejecución completa contra pruebas inestables.
3. Pasos con móviles en `preview` ([pasos humanos](../../../../../docs/process/pasos-humanos.md), «Épica E12»).
4. Permiso para fusionar.

Tres historias `built` sin verificar superan el tope de dos del loop: ver [Desajustes](#desajustes-encontrados).

## Portability

| Pieza | En Cloudflare | En AWS (AD-21) |
|---|---|---|
| Tabla e índices | D1 | DSQL, sin cambios; los índices, con `CREATE INDEX ASYNC` |
| Guardas | `batch_guard` | `SELECT … FOR UPDATE` sobre la fila ancla |
| Límite por cliente | Enlace `ENTRY_LIMITER` | La regla de WAF tiene que sumar `check` y `found-family` a `redeem` y `login` |
| Fragmento y código QR | Navegador | Igual |

Con dirección nueva dejan de valer los enlaces repartidos; el código escrito sigue valiendo si se conserva `AUTH_PEPPER`.

**Coste.** Estimado, sin medir: un canje con invitación escribe unas 4 filas más que uno con código y fundar, unas 20; un HMAC más por canje y unos seis entre HMAC y SHA-256 al fundar. Sin sondeo nuevo: la lista se lee al abrir su pantalla.

**Despliegue.** La migración va antes que el Worker. Una pestaña abierta con la web de la 9.2 ignora el campo nuevo de `AdminFamily`.

**Vuelta atrás.** Publicar el Worker anterior: la tabla se queda y no molesta. Los enlaces repartidos abren la entrada de siempre, con el fragmento a la vista en la barra, y sus códigos no valen; al volver a publicar E12 valen otra vez hasta su plazo. Los pases y las Familias ya creados siguen valiendo, porque son filas normales. Para cerrar todo sin desplegar: anular los códigos de las Familias y las invitaciones para fundar.

## Spine impact and deferred

| Dónde | Qué | Estado |
|---|---|---|
| Columna, «Numeración», AD-5, AD-11, AD-12, AD-16 y mapa de capacidades | Rango AD-130 a AD-139, guardas, permisos, invitación, sucesos y fila de E12 | Aplicado en la 1.5.17 |
| Diseño de E01, AD-31 y «Lotes de cada comando» | Nota que remite aquí | Aplicado en la 1.6.2 |
| `contract.yaml` de E01 | `redeem` y `AdminFamily` ampliados; `clan_full` en `families.create` | Con el código, en la fase 6 de la 12.1 y la 12.3. Hasta entonces manda el de E12 |
| `EXPERIENCE.md` | Las filas de la tabla «Qué cambia en otros documentos» del diseño de pantallas | En el commit de contratos de cada historia, con la 9.2 ya fusionada |
| `DESIGN.md` | El código QR y el icono `invite` | Igual, en la 12.2 |
| E09, E09-REQ-34 y su diseño | La línea de ayuda del código | Igual, en la 12.1 |
| Historia 1.6 | La sentencia de limpieza y las dos rutas nuevas del límite por cliente | Anotado en la historia |
| PRD | La lista de la épica, «Notes» | Lo cambia el responsable de producto |

**Aplazado:** escanear desde el juego, borrar Familias, avisos de llegada y varias invitaciones vivas por Familia (PQ-E12-10).

## Decisiones al refinar

Del 2027-01-01. Decididas por el orquestador; pendientes de revisión del responsable de producto.

- **D-E12-23 – Qué es un dispositivo:** un navegador que recibe un pase que no tenía. Alternativas: contar cada canje, que gastaría dos usos a quien toca el enlace dos veces, o guardar una huella, que AD-16 no permite. Motivo: respeta los «20 dispositivos» aprobados sin guardar nada nuevo.
- **D-E12-24 – Sin códigos de error nuevos:** la negativa única es `family_code_invalid` y lo demás son motivos de `state_changed`. Alternativas: `invitation_invalid` y `clan_full`. Motivo: unirse usa la misma ruta que un código y no debe distinguirse, y una web antigua no conoce un código nuevo.
- **D-E12-25 – `replaces`:** crear dice qué invitación viva se está sustituyendo. Alternativas: sustituir la que haya. Motivo: dos administradores a la vez, o una respuesta perdida, no anulan en silencio un código QR que alguien está enseñando.
- **D-E12-26 – Perder el cargo anula por escrito:** concreta D-E12-11. Alternativas: solo comprobarlo al canjear. Motivo: un enlace antiguo no revive al recuperar el cargo.
- **D-E12-27 – El tope de 20 vale para los dos caminos:** también al crear desde la administración, y cuenta las Familias sin acceso. Alternativas: solo por invitación. Motivo: es un tope del Clan, no de las invitaciones.
- **D-E12-28 – `#j1.` y `#f1.`, sin suma de comprobación:** Alternativas: `#invitacion=…`. Motivo: un código QR más pequeño y una versión para poder cambiar la forma.
- **D-E12-29 – Con sesión abierta, el botón principal es seguir:** «Seguir con {nombre}» lleva el foco. Alternativas: «Entrar» como principal. Motivo: es la regla de los diálogos del juego, el botón seguro primero.
- **D-E12-30 – El PIN se escribe otra vez si el nombre de la Familia ya existe:** los nombres y el dibujo se conservan. Alternativas: guardar el PIN en memoria. Motivo: es lo que hace «Soy nuevo» y el PIN no vive más que su envío. Ajusta E12-REQ-42.
- **D-E12-31 – «Compartir» usa `install-share`:** ya aprobado en E09 para la misma idea. Alternativas: dibujar `share`. Motivo: un solo dibujo por significado y uno menos que aprobar. El único arte nuevo es `invite`.
- **D-E12-32 – `jsqr` 1.4.0 como lector de las pruebas:** licencia Apache-2.0, sin dependencias y sin red. Alternativas: `zxing-wasm` 3.1.9, MIT y con más mantenimiento, pero trae un binario que por defecto se descarga de un tercero. Motivo: los dos leyeron lo mismo en la prueba. `jsqr` no publica versiones nuevas; solo se usa en desarrollo y nunca entra en el build.
- **D-E12-33 – Una viva por Familia, sin índice único:** la garantiza `versionIs` de la Familia. Alternativas: un índice parcial. Motivo: quitar un índice pide dos despliegues y PQ-E12-10 puede cambiar la cifra.
- **D-E12-34 – Tras una respuesta perdida, comprobar es leer:** «Ver si ya está» pide `GET /api/me`. Alternativas: un «Reintentar» que reenvíe. Motivo: la cookie pudo llegar, y reenviar solo daría la negativa.
- **D-E12-35 – Las pantallas viven en un `ux-epic` hasta construirse:** Alternativas: escribirlas ya en `EXPERIENCE.md` y `DESIGN.md`. Motivo: la 9.2 tiene cambios sin fusionar en los dos.
- **D-E12-36 – El Administrador del Clan ve la invitación viva de cada Familia:** en su tarjeta, con plazo y dispositivos. Alternativas: enseñar solo las suyas. Motivo: es su control sobre el permiso nuevo.
- **D-E12-37 – «Pídelo a quien te invitó»:** sustituye en la aplicación instalada a «Pídelo a quien lleva el clan». Alternativas: «a quien lleva tu familia o el clan». Motivo: es cierto en los dos casos y cabe en una línea.

Ninguna de D-E12-06 a D-E12-22 ha resultado errónea. Se precisan tres: D-E12-11 con D-E12-26, D-E12-12 con D-E12-25 y el arte de la épica con D-E12-31.

La revisión independiente del diseño, contra el código de la 9.2, añadió dos y corrigió la llegada, la respuesta perdida y el cambio de pase:

- **D-E12-38 – Anular un código no mira la versión de la Familia:** exige que siga vigente. Alternativas: dejar `versionIs`. Motivo: con las invitaciones para fundar, quien administra puede ser quien abrió primero el enlace, y añadiendo y retirando sin parar haría fallar la anulación. Es el criterio de la 1.3 para retirar y restablecer.
- **D-E12-39 – Restablecer el PIN anula lo que esa persona invitó:** también en el rescate del operador. Alternativas: aceptarlo como riesgo. Motivo: se restablece a menudo porque otro entró; a quien solo lo olvidó le cuesta hacer otra invitación.

## Desajustes encontrados

Las líneas son las de `ac330b9`. Ninguno se ha resuelto doblando un documento en silencio.

| Dónde | Qué choca | Propuesta |
|---|---|---|
| `prd-caromagotchi.md:123`, `:124`, `:143`, `:198`, `:208`, `:277`, `:415` y `:444` | INV-1, INV-2, el nombre «Código de Familia», UJ-1, OQ-12 y A-14 no prevén las invitaciones | El responsable de producto cambia el PRD; lista en la épica, «Notes» |
| `arch-spine-caromagotchi.md:59`, `:363` y `:375` | Solo el Administrador del Clan maneja códigos | Sigue siendo cierto de los códigos. Enmiendas de E12 en AD-11 y AD-12 |
| `EXPERIENCE.md:60`, `:147`, `:153` y `:399` | «Mi Familia» sin acciones de código y ayuda que remite a quien lleva el clan | Commit de contratos de la 12.1 |
| `epic-caromagotchi-instalable.md:135` (E09-REQ-34) | Fija el texto que cambia D-E12-37 | Enmendar el requisito en la 12.1; las pruebas de la 9.2 que lo leen cambian con `labels.ts` |
| `epic-loop.md:122` contra «Una pull request por épica» | Tres historias `built` sin verificar pasan del tope de dos | Que el responsable de producto confirme que el tope se cuenta al abrir la siguiente épica |
| `code-screen.tsx:52` contra D-E12-09 | `maxLength={64}` cortaría un enlace pegado | La 12.1 lo sube a 256 |
| `use-administration.tsx:190` contra los motivos nuevos | Todo `state_changed` dice «Hecho» | La orden trata los suyos antes; no cambia la regla general |
| `administration.ts:151` contra PQ-E12-6 | `createFamily` no tiene tope ni fila ancla | La 12.3 añade `familiesBelow` y suma 1 al Clan |
| «Lotes de cada comando» de E01, `familyCode.annul` con `versionIs` de la Familia | Quien administra una Familia puede estorbar su propia expulsión | D-E12-38: la 12.1 cambia la guarda. Anotado en el diseño de E01 |
| `administration.ts:74` y E01-REQ-133 | La lista enseña hasta 100 Familias y el tope es 20 | Se queda: una base con más de 20 se sigue viendo entera |
| `apps/api/test/README.md:248` | Pide de 40 a 60 `@ci` y hay 71 | Tres más como máximo; la reducción es la tarea prevista tras E09 |
| Épica E12 al abrirse, «Ha entrado 2 veces» | El responsable de producto aprobó dispositivos | «Han entrado 2 dispositivos» |

## Open questions

Las opciones completas están en la [épica](../epic-invitar-con-qr.md#preguntas-abiertas-para-el-responsable-de-producto).

- **PQ-E12-9:** qué ve quien acaba de crear su Familia. Bloquea el commit de contratos de la 12.3.
- **PQ-E12-10:** una o varias invitaciones vivas por Familia. No bloquea: con D-E12-33 cambia una cifra y la tarjeta. Mejor antes de las pantallas de la 12.1.

## Assumptions

- **A-E12-1 – 24 horas corridas:** el límite de 20 creaciones no usa el Día del Clan.
- **A-E12-2 – Instalada en Android:** que un enlace abra la aplicación depende del navegador y del sistema; los dos caminos están cubiertos.
- **A-E12-3 – Origen corto:** la dirección del juego tiene 182 caracteres o menos.
- **A-E12-4 – Fecha del plazo:** la web la escribe con la zona del dispositivo; quien decide es el servidor.
- **A-E12-5 – Firefox:** ni la recarga con fragmento ni el orden de `popstate` y `hashchange` se han medido allí; la llegada no depende de cuál llegue primero.
