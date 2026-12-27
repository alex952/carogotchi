---
title: "Juntos en directo – Diseño técnico"
template: arch-epic
label: "Epic Technical Design"
version: 1.0.0
category: delivery
status: draft
created: "2026-12-27"
updated: "2026-12-27"
sources:
  - ../epic-juntos-en-directo.md
  - ../tickets/spike-medir-los-avisos-en-directo-en-el-plan-gratuito.md
  - ../tickets/story-cada-miembro-ve-quien-esta-conectado.md
  - ../tickets/story-lo-que-pasa-en-el-clan-se-ve-al-momento.md
  - ../tickets/story-dos-miembros-comparten-una-cita-en-directo.md
  - ../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md
  - ../../../prd-caromagotchi/prd-caromagotchi.md
  - ../../../ux-system-caromagotchi/EXPERIENCE.md
companions:
  - contract.yaml
---

# Juntos en directo – Diseño técnico

`status: draft`: el spike 10.1 puede cambiar este diseño.

## Table of Contents

- [Alcance de este diseño](#alcance-de-este-diseño) – qué está decidido y qué se aplaza
- [Context and inherited spine](#context-and-inherited-spine) – qué se hereda
- [Codebase grounding](#codebase-grounding) – costuras construidas y diseñadas que se amplían
- [Story seam contracts](#story-seam-contracts) – rutas, permisos, reparto por historia y pruebas
- [Data schema and migrations](#data-schema-and-migrations) – una columna
- [Protocolo de mensajes y reglas de presencia](#protocolo-de-mensajes-y-reglas-de-presencia) – mensajes, presencia, invitaciones y ejemplos
- [Component and state flows](#component-and-state-flows) – estados, orden de una petición, lotes y carreras
- [Invariants and decisions](#invariants-and-decisions) – AD-120 a AD-129
- [Security and privacy](#security-and-privacy) – presencia de menores y amenazas
- [Test strategy](#test-strategy) – workerd, navegador y entorno desplegado
- [Portability](#portability) – la reserva de AWS
- [Spine impact and deferred](#spine-impact-and-deferred) – enmiendas a la columna
- [Open questions](#open-questions) – decisiones pendientes de revisión
- [Assumptions](#assumptions) – huecos rellenados y hechos de plataforma por verificar

## Alcance de este diseño

El refinamiento de E10 es **a nivel de decisión**. La entrada 10.1 (el spike) es construible cuando se cumpla la condición de inicio del PRD (OKR-3 en Good y el clan lo pide) y estén construidas las historias 7.2 y 8.2; 10.2, 10.3 y 10.4 esperan a su resultado y a E07 y E08 construidas.

**Decidido:** qué se construye; las decisiones de producto y privacidad (D-E10-01 a D-E10-07 y R-E10-01 a R-E10-03 de la [épica](../epic-juntos-en-directo.md)); quién es la autoridad (D1) y qué viaja por el canal; cómo se autentica y se cierra; el modelo de mensajes; las tres rutas y su política; las carreras conocidas y el corte en historias.

| Aplazado | Por qué | Quién |
|---|---|---|
| Peticiones facturables por conexión, mensaje, aviso y alarma, duración, hibernación y memoria, CPU, latencia y coste | Solo se miden desplegando | Spike 10.1 |
| Pantallas de la Cita en directo y qué relee cada pantalla ante un aviso | La Visita, la escena de Cita y el Muro de E06 a E08 no están construidos | Refinamiento de 10.3 y 10.4 |
| Esperas de reconexión, límites de tamaño y de ritmo | Dependen de redes móviles reales y de la cuota | Spike 10.1 |
| Dónde se ejecuta la sala y si se puede fijar en la jurisdicción `eu` | La presencia es un dato de menores; AD-16 exige `eu` para D1 y para la sala no se sabe | Spike 10.1 |
| Detección de conexiones muertas (valor de trabajo: latido cada 30 s y cierre a los dos perdidos) | Depende de si el latido cabe en la cuota | Spike 10.1 |
| Tope de conexiones por Miembro (valor de trabajo: 3) y qué pasa con la siguiente | Depende del coste por conexión | Spike 10.1 y refinamiento de 10.2 |
| Cuánto tiempo se puede cancelar una invitación aceptada, cuánto espera la persona invitada (valor de trabajo: 20 s) y no repetirle la Cita en «Mientras no estabas» | Dependen de la escena de Cita de E07 y E08 | Refinamiento de 10.4 |
| Qué pasa al agotar una cuota del Durable Object (lo previsto: la web vuelve al sondeo) | No se sabe cómo falla | Spike 10.1 |
| Traducción a la reserva de AWS | AD-21: no se construye nada en AWS; aquí solo el esquema | Responsable de producto, si activa la reserva |

Si las medidas no caben en el plan gratuito, el diseño se replantea antes de construir (por ejemplo, avisos solo de presencia y Citas) o el responsable de producto decide sobre Workers Paid (5 USD al mes, R-E10-02).

## Context and inherited spine

Fija lo que comparten las entradas 10.1 a 10.4. La forma de rutas y mensajes está en [contract.yaml](./contract.yaml) (`x-status: draft`).

| Entrada | Qué entrega | Tras |
|---|---|---|
| 10.1 – Medir los avisos en directo en el plan gratuito | Prototipo desechable en un Worker aparte y decisión de seguir, ajustar o parar | Condición de inicio del PRD, 7.2 y 8.2 |
| 10.2 – Cada Miembro ve quién está conectado | Canal, presencia, interruptores y cierre al revocar | 10.1 |
| 10.3 – Lo que pasa en el clan se ve al momento | Avisos tras cada lote, relectura dirigida y refresco de reserva | 10.2 |
| 10.4 – Dos Miembros comparten una Cita en directo | Invitación, respuesta, `inviteId` y escena simultánea | 10.3 |

- **Capacidad y OKR:** CAP-9 y OKR-3. La Cita en directo es la misma `interaction.date` y cuenta en `okr3CrossFamily`.
- **Invariantes:** solo con sesión (INV-1), sin texto libre (INV-4), datos mínimos (INV-6), límite diario (INV-8) y estado compartido único (INV-10).

| Decisión heredada de la [columna](../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md) | Qué obliga aquí |
|---|---|
| AD-1 | Un Worker y D1. Durable Objects solo desde E10 |
| AD-4 y AD-6 | Todo cambio de juego sigue siendo un comando `POST` con recibo y límite dentro del lote |
| AD-8 y AD-40 | Los avisos salen de los hechos confirmados con `seq` |
| AD-14 | El canal usa la sesión de la cookie, no la renueva y se cierra al revocarla |
| AD-16 | Nada de presencia en D1 ni en registros. La jurisdicción `eu` que exige para D1 está por comprobar para la sala |
| AD-18 | El Durable Object solo difunde tras confirmar y nunca guarda estado de juego |
| AD-19 | Una migración que solo añade y contratos que solo añaden |
| AD-20 | Un Miembro retirado no aparece ni recibe nada |
| AD-21 y AD-22 | Cloudflare solo en `platform/cloudflare/`; la reserva no se construye |

## Codebase grounding

Leído en este worktree el 2026-12-27. De E02 a E08 se usa el diseño, no el código.

| Costura | Qué hace hoy o qué fija su diseño | Qué amplía E10 |
|---|---|---|
| `apps/api/wrangler.jsonc` | Entornos local y `preview`, `DB`, `ENTRY_LIMITER`, `run_worker_first: ["/api/*"]`; sin Durable Objects | Enlace `CLAN_ROOM`, migración de clase y variable `LIVE_ENABLED`, en cada entorno |
| `platform/cloudflare/index.ts` | Construye `createApp` una vez y solo le pasa la petición | Exporta la clase `ClanRoom` e inyecta `LiveGateway` y `LivePublisher` |
| `platform/cloudflare/app-config.ts` | Valida `env` con Zod | `liveEnabled` |
| `platform/cloudflare/d1-store.ts` | Traduce guardas a `batch_guard` | Nada: ignora las señales del lote |
| `http/pipeline.ts` | `Origin` solo en `POST`; renueva la sesión salvo `X-Refresh: auto`; el manejador devuelve `{ status, body, cookies }` | Ruta de subida: `Origin` en el `GET`, sin renovar y respuesta 101 |
| `http/platform-ports.ts` | `AppConfig`, `RateLimiter`, `ClientKey`, `Clock` | `LiveGateway` y `LivePublisher` |
| `http/app.ts` | El middleware `observe` añade cabeceras a toda respuesta y registra ruta, estado y duración | No tocar las cabeceras de una respuesta 101 (A-E10-20) |
| `http/policy.ts` | `withSession`, `administration(roles, ...checks)` | Acciones `live.connect`, `familyPresence.read` y `familyPresence.set` |
| `store/store.ts` y `commit-batch.ts` | `commitBatch`; E02 le añade `facts` y la devolución con `seq` | `Batch.live` (señales que se publican si confirma) |
| `features/clan/{entry,administration,own-profile,operator}.ts` | Borran sesiones en varios lotes | Cada uno declara su cierre ([tabla](#lotes-de-cada-comando)) |
| `packages/contracts/src/clan.ts` | `familyMembersResponseSchema` es `strictObject` | Nada: el interruptor tiene su propia ruta y sus esquemas viven en `live.ts` |
| `biome.json` | Prohíbe `cloudflare:*` fuera de `platform/cloudflare/` | Sin cambios |
| Diseño de E07: `carogotchi.date` y Visita ampliada | `{id}` visitado, `withCarogotchiId` propio; la Visita da `friendships` por Carogotchi propio en casa | `inviteId` en la petición |
| Diseño de E08: Muro y «Mientras no estabas» | Lista de tipos del Muro y repetición de la escena de Cita | La lista decide los destinatarios |
| `apps/api/vitest.config.ts` | Enumera las carpetas de prueba del proyecto `platform` | `live-presence`, `live-notices` y `live-date` |

## Story seam contracts

### Rutas

| Ruta | Acción | Quién | `commandId` | Historia |
|---|---|---|---|---|
| `GET /api/live` (WebSocket) | `live.connect` | Sesión | – | 10.2 |
| `GET /api/families/{id}/presence` | `familyPresence.read` | Miembro de esa Familia o Administrador del Clan, sin PIN reciente | – | 10.2 |
| `POST /api/families/{id}/presence` | `familyPresence.set` | Encender: quien administra esa Familia. Apagar: también el Administrador del Clan. PIN reciente | No | 10.2 |
| `POST /api/carogotchis/{id}/date` con `inviteId` opcional | `carogotchi.date` | Como en E07 | Sí | 10.4 |

### Reglas que el esquema no expresa

- **`GET /api/live`:** con `LIVE_ENABLED` apagado, `not_found` para todos, con o sin subida. Con `Upgrade: websocket`, `Origin` debe ser igual a `PUBLIC_ORIGIN` (`forbidden`); después, sesión y política. Nunca renueva la sesión ni el pase. Sin `Upgrade` y con todo lo demás correcto, `validation_failed`. Todo rechazo es una respuesta HTTP, sin subir a WebSocket.
- **Sonda:** el navegador no deja leer el estado de una subida fallida. Ante un fallo, la web hace un `GET` HTTP a la misma ruta sin cabecera de subida y con `apiRefresh`: `validation_failed` significa encendido y reconecta con espera; `not_found`, apagado, no vuelve a intentarlo hasta la siguiente carga; `unauthenticated`, va a la entrada (A-E10-9).
- **Apagado con conexiones abiertas:** con `LIVE_ENABLED` apagado el Worker no acepta conexiones ni publica y envía a la sala `shutdown`, una vez por instancia del Worker, en la primera petición que atiende (A-E10-30). La sala cierra todo con `bye off`; la web vuelve al refresco de 60 s y no reconecta hasta la siguiente carga. El enlace de la sala sigue declarado.
- **`GET …/presence`:** 200 `{ enabled }`, leído de `families.presence_enabled`. Funciona también con `LIVE_ENABLED` apagado. `Me` y `familyMembers.list` no cambian.
- **`POST …/presence`:** `{ enabled }` estricto; responde 200 `{ enabled }`. Con el valor que ya tenía no escribe ni anota suceso, pero vuelve a publicar la señal. Funciona también con `LIVE_ENABLED` apagado.
- **`inviteId`:** UUID opcional, sin efecto en las reglas, los puntos ni el límite. Entra en el hash del recibo como el resto del cuerpo, así que un reintento lo repite. El servidor no lo verifica contra la sala: solo lo copia al aviso.
- **Códigos:** ninguno nuevo.

### Matriz de permisos

| Acción | Sin sesión | PIN temporal | Miembro | Administrador de Familia | Administrador del Clan | PIN reciente |
|---|---|---|---|---|---|---|
| `live.connect` | `unauthenticated` | `forbidden` | Sí | Sí | Sí | No |
| `familyPresence.read` | `unauthenticated` | `forbidden` | Propia; otra, `forbidden` | Propia; otra, `forbidden` | Cualquiera | No |
| `familyPresence.set` con `enabled: true` | `unauthenticated` | `forbidden` | `forbidden` | Propia; otra, `forbidden` | Solo la que administra; otra, `forbidden` | Sí; sin él, `pin_required` |
| `familyPresence.set` con `enabled: false` | `unauthenticated` | `forbidden` | `forbidden` | Propia; otra, `forbidden` | Cualquiera | Sí; sin él, `pin_required` |
| `carogotchi.date` | Sin cambios respecto a E07 | | | | | No |

El recurso de las dos acciones de presencia es `loadFamily` de E01: `familyId` inexistente o mal formado, `not_found`. Orden: sesión, rol, existencia, alcance (que en `familyPresence.set` mira también `enabled`) y PIN reciente. El rol es único por Miembro: el Administrador del Clan administra la Familia a la que pertenece (A-E10-15).

### Reparto por historia

| Historia | Migración | Esquemas y contenido | Paso 0 |
|---|---|---|---|
| 10.1 | Ninguna en `main` | Ninguno: rama desechable desplegada como `caromagotchi-live-spike` | Guion de carga y las tablas de resultado del archivo del spike; termina confirmando o corrigiendo AD-120 a AD-129 y este documento |
| 10.2 | `0016_family_presence` | `packages/contracts/src/live.ts` (todos los mensajes y la presencia de Familia) | Migración, `LiveGateway`, `LivePublisher`, `Batch.live`, clase `ClanRoom` vacía, 3 rutas, 3 acciones, `LIVE_ENABLED` y carpeta `live-presence` |
| 10.3 | Ninguna | Sin cambios | `features/live/notices.ts` con firma, hechos recogidos en la tubería y carpeta `live-notices` |
| 10.4 | Ninguna | `inviteId` en la petición de Cita | Ampliación de `carogotchi.date`, funciones de invitación de `room.ts` y carpeta `live-date` |

Ninguna entrada de E10 va en paralelo con otra. Chocan con el resto: `wrangler.jsonc`, `platform-ports.ts`, `store`, `policy.ts`, `features/clan`, la Visita y los avatares.

**Módulos.** La lógica de la sala es portable y vive en `apps/api/src/features/live/` (`room.ts`: presencia, límites e invitaciones como funciones sobre un estado literal; `notices.ts`: de hechos a avisos). `platform/cloudflare/clan-room.ts` es solo la cáscara: sockets, adjuntos, alarma y ejecución de efectos.

```ts
// apps/api/src/http/platform-ports.ts
interface LiveTicket { memberId: string; familyId: string; sessionId: string;
  presenceEnabled: boolean; presenceVersion: number }
type LiveSignal =
  | { kind: 'notice'; seq: number; type: string; carogotchiIds: string[];
      ownerId: string; actorId: string | null; inviteId?: string;
      requesterId: string }   // quién hizo la petición; no viaja a la web
  | { kind: 'closeSessions'; sessionIds: string[] }
  | { kind: 'closeMember'; memberId: string; exceptSessionId?: string }
  | { kind: 'presenceChanged'; familyId: string; enabled: boolean; version: number }
  | { kind: 'shutdown' };
interface LiveGateway { connect(request: Request, ticket: LiveTicket): Promise<Response> }
interface LivePublisher { publish(signals: readonly LiveSignal[]): void } // usa waitUntil y no lanza

// apps/api/src/features/live/room.ts (sin E/S ni reloj: `now` llega como dato)
onConnect(room, socketId, ticket, now): Effect[]
onMessage(room, socketId, raw, now): Effect[]
onClose(room, socketId): Effect[]
onSignal(room, signal, now): Effect[]
onAlarm(room, now): Effect[]
// Effect = { send: socketId, message } | { close: socketId, code } | { alarmAt: number }
```

`Actor` no lleva hoy el id de la sesión: `resolveAccess` ya lo lee (`session.id`) y la ruta necesita que la tubería se lo entregue para construir el `LiveTicket`.

### Costuras de prueba

| Necesidad | Cómo |
|---|---|
| Controlar el tiempo en la sala | `now` es un argumento de `room.ts`: 30 minutos y 60 segundos se prueban sin esperar |
| Saber qué se publica | `createApp({ publisher })` con un `LivePublisher` que guarda las señales en una lista |
| Lote que falla | El `Store` de prueba de E01 que intercala: la lista queda vacía |
| Sala real | Pruebas en workerd contra la clase `ClanRoom` (A-E10-23) |

## Data schema and migrations

```mermaid
erDiagram
    FAMILIES {
        TEXT id PK
        INTEGER presence_enabled "0 por defecto"
        INTEGER version
    }
    FAMILIES ||--o{ MEMBERS : incluye
```

**`0016_family_presence.sql`** (historia 10.2). El número es orientativo: una prueba exige numeración sin huecos, así que toma el siguiente libre al fusionarse y quien fusiona segundo renumera (AD-19).

```sql
ALTER TABLE families ADD COLUMN presence_enabled INTEGER NOT NULL DEFAULT 0 CHECK (presence_enabled IN (0, 1));
```

Sin índice: la columna se lee siempre por clave primaria. No hay ninguna otra tabla ni columna: conexiones, visibilidad e invitaciones no se guardan en D1. La cáscara del Durable Object no escribe en su almacenamiento, salvo la alarma.

## Protocolo de mensajes y reglas de presencia

### Mensajes

JSON de texto, con `v: 1` y el discriminador `kind` (`type` queda para el tipo de hecho). Los esquemas y ejemplos están en `x-messages` del contrato. Ningún mensaje lleva nombres, estadísticas ni texto libre.

| Sentido | `kind` y campos |
|---|---|
| Servidor → web | `hello { you, online[] }`, `presence { memberId, online }`, `notice { seq, type, carogotchiIds[], ownerId, actorId, inviteId? }`, `invite { inviteId, fromMemberId, carogotchiId, withCarogotchiId, expiresAt }`, `inviteResult { inviteId, accepted }`, `bye { reason: session, refresh u off }` |
| Web → servidor | `invite { toMemberId, carogotchiId, withCarogotchiId }`, `inviteAnswer { inviteId, accepted }`, `inviteCancel { inviteId }`, `visible { visible }`, `ping {}` |
| Worker → sala (interno) | `notice`, `closeSessions`, `closeMember`, `presenceChanged` y `shutdown` |

`carogotchiId` es el visitado y `withCarogotchiId`, el propio de quien invita, como en la ruta de la Cita.

| Límite (valor de trabajo; lo confirma el spike 10.1) | Valor | Al superarlo |
|---|---|---|
| Tamaño de un mensaje de la web | 1 024 bytes | Cierre 1009 |
| Mensajes por socket | 10 en una ventana de 10 s que empieza en el primero | El 11.º cierra con 1008 |
| JSON inválido, `v` distinto de 1, `kind` desconocido, clave de más o mensaje binario | – | Cierre 1008 |
| Vida de un socket | 30 min desde `connectedAt` | `bye refresh` y cierre |
| Latido (`ping`) | Cada 30 s | A los dos perdidos, cierre |
| Cambios de `visible` enviados por la web | 1 cada 10 s | La web espera y envía el último valor |
| Conexiones por Miembro | 3 (aplazado: no se aplica hasta refinar la 10.2) | Por decidir |
| Invitación pendiente | 60 s | Resultado negativo |
| Invitaciones por Miembro | 1 pendiente y 1 por minuto | Se descarta; resultado negativo a los 60 s |
| Reconexión | 1, 2, 5, 15 y 60 s; luego cada 60 s; más un retardo aleatorio de 0 a 2 s; vuelve a 1 s tras un `hello` | – |
| Relecturas por avisos | 1 por pantalla cada 5 s, con retardo aleatorio de 0 a 2 s | Se agrupan |

### Reglas de presencia

- El adjunto de cada socket es `{ memberId, familyId, sessionId, visible, connectedAt, presenceEnabled, presenceVersion }`, y en memoria hay un contador de mensajes para el límite. Nada más. Que la memoria sobreviva lo necesario está sujeto a 10.1; si no, el contador y las invitaciones pasan al adjunto.
- **En línea** = algún socket suyo con `visible` y `presenceEnabled`. Un socket nace con `visible: false`; la web envía `visible` con el valor de su dispositivo nada más abrir, así quien se oculta no parpadea como conectado.
- `hello.online` son los Miembros en línea más uno mismo, siempre. `presence` se emite a todos los sockets solo cuando cambia el estado de un Miembro, no en cada socket.
- El interruptor «Que no se vea si estoy» se guarda por Miembro en `localStorage` (`live.hidden.{memberId}`), así dos hermanos en una tableta no se pisan. Otro dispositivo visible del mismo Miembro lo mantiene en línea.
- Con la pestaña oculta, la web envía `visible: false` y, al volver, el valor del interruptor, sin pasar de un cambio cada 10 s (valor de trabajo; lo confirma el spike 10.1).
- **Versión de la presencia:** `presenceChanged` lleva la `version` de la Familia. La sala guarda la última vista por Familia (y la deduce de los adjuntos al despertar), ignora las señales con una versión menor y actualiza los adjuntos de esa Familia.

### Avisos

`noticesFrom(facts)` genera una señal por hecho confirmado y lote; `notice.carogotchiIds` es `carogotchi_id` y, si existe, `other_carogotchi_id`.

- **Se descarta** el hecho cuyo Carogotchi está oculto (dueño retirado o que descansa): se comprueba después del lote con la consulta pública de `care` (`readCarogotchi`, AD-46). Las transiciones que guarda una retirada no se difunden.
- **Candidatos:** los tipos del Muro (`visit.made`, `interaction.help`, `interaction.gift`, `interaction.date`, `interaction.emote`, `carogotchi.hatched`, `carogotchi.evolved`, `egg.granted` y `carogotchi.became_sick`) se ofrecen a todos; el resto, solo al autor y al dueño.
- **Regla de presencia:** el autor y el dueño del Carogotchi afectado reciben siempre el aviso. Cualquier otro candidato lo recibe solo si ve como conectado a quien hizo el hecho (su Familia con la presencia activada y algún dispositivo visible). En un hecho sin autor (`carogotchi.became_sad` y `became_sick`) se aplica a quien hizo la petición que lo confirmó (`requesterId`, A-E10-5). El aviso se envía entero o no se envía: `actorId` es nulo solo si el hecho no tiene autor.
- **`inviteId`** solo acompaña a `interaction.date` y a `friendship.level_up` de la petición que lo trae, y solo lo reciben autor y dueño.
- Un aviso no da permiso: la web relee por las rutas de siempre. `seq` sirve para ignorar repetidos; no hay ruta para recuperar avisos perdidos.
- El decaimiento, el renombrado y «Arriba» no confirman hechos y **no generan aviso**. Con el canal abierto la web refresca además cada 5 minutos, al recuperar el foco y al reconectar.

### Invitaciones (memoria de la sala, sujeto a 10.1)

1. A envía `invite`. La sala responde **siempre** a A con un acuse `invite` (`fromMemberId = you`) con un `inviteId` nuevo y `expiresAt = now + 60 000`, se pueda entregar o no, para que el acuse no diga nada.
2. Se entrega a los sockets visibles de B si A y B están en línea, son distintos, ninguno de los dos tiene otra invitación pendiente y A no ha invitado en los últimos 60 s. Si no, se descarta.
3. **Rechazo uniforme:** todo resultado negativo llega a A como `inviteResult { inviteId, accepted: false }`, sin motivo, en `expiresAt`: no entregada, «Ahora no», silencio, cancelación u ocultación. Antes de eso A no distingue ningún caso. Un sí llega al momento.
4. La primera `inviteAnswer` de B gana; solo se acepta de B. Si dice que no, los demás sockets de B reciben `inviteResult` falso al momento para cerrar la banda.
5. **Cancelar:** A envía `inviteCancel { inviteId }`, que solo se acepta de A, también después de aceptada si su comando de Cita falla; B recibe `inviteResult` falso y muestra «Ahora no puede».
6. La web ignora un `inviteId` que no conoce y muestra siempre «Ahora no puede» ante un resultado negativo.
7. Si A recibe `accepted: true`, envía `POST …/date` con `inviteId` y un `commandId`. A reproduce la escena con la respuesta. B, al llegar el `notice`, lee `GET /api/carogotchis/{carogotchi de A}`, que le da la vista y en `friendships` el nivel con el suyo (E07-REQ-24). Si B aceptó y no llega aviso ni cancelación en 20 s (valor de trabajo, aplazado a 10.4), muestra «Ahora no puede».

### Ejemplos numéricos

`T` es un instante en milisegundos.

| N.º | Entrada | Cálculo | Esperado |
|---|---|---|---|
| 1 | Socket con `connectedAt = T` | `T + 1 800 000` | En `T + 1 799 999` sigue; en `T + 1 800 000`, `bye refresh` |
| 2 | 10 `ping` entre `T` y `T + 9 000`, otro en `T + 9 500` | 11 en la misma ventana | Cierre 1008 |
| 3 | Los mismos 10 y el 11.º en `T + 10 000` | Ventana nueva | Aceptado |
| 4 | Invitación en `T`, sin respuesta | `T + 60 000` | `inviteAnswer` en `T + 59 999` vale; en `T + 60 000`, `inviteResult` falso |
| 5 | A invita en `T`, B dice que no en `T + 5 000`, A repite | 60 000 desde la anterior | A no sabe nada hasta `T + 60 000`; una repetida en `T + 59 000` se descarta (resultado en `T + 119 000`); en `T + 60 000` se entrega |
| 6 | Reconexiones fallidas seguidas desde `T` | Esperas 1, 2, 5, 15, 60, 60 s, cada una con 0 a 2 s más | Intento 1 entre `T` + 1 y 3 s; el 6.º entre `T` + 143 y 155 s |
| 7 | Miembro con 2 sockets visibles; se cierra uno y luego el otro | En línea mientras quede uno | Ningún `presence` al primero; `online: false` al segundo |
| 8 | 30 sockets abiertos 24 h | 30 × 48 cortes de 30 min | 1 440 reconexiones al día: el 1,4 % de las 100 000 peticiones del Worker |
| 9 | Llega `presenceChanged` apagado con versión 8 y después encendido con versión 7 | 7 < 8 | La segunda se ignora; sigue apagado |
| 10 | Carga del spike | 30 × 2 880 latidos; 10 × 2 000 relecturas | 86 400 latidos y 20 000 lecturas, el 20 % de las peticiones del Worker |

## Component and state flows

### Canal y reconexión

```mermaid
stateDiagram-v2
    [*] --> sinCanal
    sinCanal --> abriendo : sesión y pestaña visible
    abriendo --> abierto : hello, relee la pantalla y para el refresco de 60 s
    abriendo --> sinCanal : fallo, sonda HTTP
    abierto --> sinCanal : cierre, bye session, refresh u off, vuelve el refresco de 60 s
    sinCanal --> apagado : la sonda responde not_found
    apagado --> [*]
```

Con `bye session` la web no reconecta sin pasar antes por la sonda; con `bye refresh` reconecta a 1 s más el retardo aleatorio; con `bye off` queda apagado. Con el canal abierto hay refresco cada 5 minutos y al recuperar el foco.

### Orden de una petición

`GET /api/live`:

1. `LIVE_ENABLED` apagado: enviar `shutdown` si esta instancia no lo ha hecho y responder `not_found`.
2. Si hay `Upgrade: websocket`, `Origin` exacto: `forbidden`.
3. Resolver acceso y actor, y `authorise('live.connect')`. No se renueva la sesión.
4. Sin `Upgrade`: `validation_failed`.
5. Leer `presence_enabled` y la `version` de la Familia; `LiveGateway.connect(request, ticket)`.
6. **Releer** sesión, `presence_enabled` y `version`. Si la sesión ya no existe, publicar `closeSessions`; si el interruptor cambió, `presenceChanged`. Cierra la ventana entre autorizar y aceptar el socket.
7. Devolver la respuesta 101 sin añadir cabeceras ni cookies.

Los `POST` siguen el orden de E02. La tubería envuelve el `Store` para recoger los hechos confirmados y las señales de `Batch.live`, y al terminar, **también si el manejador lanza** (quinto fallo de PIN), llama una vez a `publisher.publish`. Un intento que no confirma no deja señales, una repetición por recibo no publica y un fallo al publicar no cambia la respuesta.

### Lotes de cada comando

Tabla de revocación: contrastada con `apps/api/src/features/clan/*.ts` y con las tablas de lotes de E01 y E02. Los comandos de la historia 1.3 de E01 se toman de su diseño.

| Comando | Guardas (fila que leen; ¿la escribe el lote?) | Sentencias y hechos | Publica |
|---|---|---|---|
| `familyPresence.set` | `memberActive` con rol (Miembro actor; no) y `versionIs` (`families`; sí) | `presence_enabled`, `version + 1`; suceso `family_presence_changed` | `presenceChanged` con la versión nueva |
| Igual, sin cambio de valor | Las mismas (no escribe) | Ninguna | `presenceChanged` con la versión actual |
| `carogotchi.date` | Las de E07, sin cambios | Las de E07 | `notice` desde sus hechos |
| `session.logout` | Las de E01 | Borra la sesión de la cookie | `closeSessions` |
| `session.login` | Las de E01 | Borra la sesión anterior de ese navegador (la de la cookie y las del pase) e inserta otra | `closeSessions` |
| `profiles.create` | Las de E01 | Como `login` | `closeSessions` |
| `devicePass.redeem`, con sesión abierta | Las de E01 | Borra la sesión de la cookie | `closeSessions` |
| `devicePass.release`, con sesión abierta | Las de E01 | Borra la sesión de la cookie | `closeSessions` |
| `me.choosePin` | `credentialIs` | Borra las demás sesiones propias | `closeMember` con `exceptSessionId` la actual |
| `me.changePin` | `credentialIs` | Borra las demás sesiones propias | `closeMember` con `exceptSessionId` la actual |
| `me.verifyPin` o `me.changePin`, quinto fallo (en la reserva o en el manejador) | Ninguna | Sale: borra la sesión | `closeSessions` |
| `familySessions.close` | Las de E01 | Borra las de la Familia | `closeMember` por cada Miembro de la Familia |
| `member.setRole` | Las de E01 | Borra las del Miembro | `closeMember` |
| `member.resetPin` | Las de E01 | Borra las del Miembro | `closeMember` |
| `member.retire` | Las de E01 y E02 | Borra las del Miembro | `closeMember` |
| `member.reactivate` | Las de E01 y E02 | Borra las del Miembro | `closeMember` |
| `operator.resetClanAdmin` (rescate) | Las de E01 | Borra las del Administrador | `closeMember` |

No borran sesiones y no publican: `familyCode.issue` y `familyCode.annul` (anular no cierra sesiones), `operator.bootstrap`, `families.create`, `familyMembers.add`, `member.rename`, `me.updateProfile` y `clan.rename`.

Los ids se leen dentro del mismo comando, antes del lote (por `token_hash`, `device_pass_id` o `member_id`; una consulta más). Las guardas `memberActive` leen filas que el lote no siempre escribe: en la reserva de AWS se leen con `FOR UPDATE`. La limpieza semanal de sesiones caducadas corre fuera del Worker y no publica; la cubre la renovación a los 30 min. Toda ruta nueva que borre sesiones debe declarar su señal.

### Carreras

| N.º | Carrera | Qué la resuelve | Qué recibe quien pierde |
|---|---|---|---|
| 1 | El aviso llega antes que la respuesta del propio comando | La web descarta `version` menor que la mostrada (AD-45) | Nada |
| 2 | Aviso perdido o canal caído | Sin canal, refresco de 60 s; con canal, de 5 min; al reconectar, relectura de la pantalla | Retraso de 5 min como mucho |
| 3 | Dos pestañas del mismo Miembro | Dos sockets, una presencia | Nada |
| 4 | Sesión revocada con el socket abierto | `closeSessions` o `closeMember`; si se pierde, corte a los 30 min | `bye session` o `refresh` |
| 5 | Los dos se invitan a la vez | La sala es un solo hilo lógico: una invitación por pareja; la segunda se descarta | El segundo, su acuse y `inviteResult` falso a los 60 s |
| 6 | Acepta y la Cita se rechaza (límite, dormido) | El comando de E07 decide; A envía `inviteCancel` | A ve el motivo de E07 y B, «Ahora no puede» |
| 7 | La sala se reinicia o se despliega | Reconexión con esperas y retardo aleatorio; presencia reconstruida | Invitaciones perdidas: A muestra «Ahora no puede» al pasar 60 s de su reloj |
| 8 | Se apaga la presencia de una Familia con sockets abiertos | `presenceChanged` | `presence` de salida para los demás |
| 9 | Revocación entre `authorise` y la aceptación del socket | Relectura del paso 6 | El socket se cierra |
| 10 | Apagado del interruptor durante la conexión | Relectura del paso 6 | El socket queda apagado |
| 11 | Dos dispositivos de B responden distinto | Gana la primera respuesta | El otro recibe `inviteResult` y cierra la banda |
| 12 | A cancela a la vez que B acepta | Orden de llegada a la sala; una cancelación posterior también se reenvía a B | B ve «Ahora no puede»; A ya no envía el comando |
| 13 | A o B se oculta, se desconecta o pierde la presencia con invitación pendiente | La invitación se anula | B, al momento; A, a los 60 s |
| 14 | A pierde la red tras aceptar B, o se pierde la respuesta del comando | Reintento con el mismo `commandId`; B espera 20 s | B ve «Ahora no puede» aunque la Cita pueda haberse hecho; la verá en «Mientras no estabas» |
| 15 | Dos `familyPresence.set` a la vez | `versionIs`; el segundo se repite | Manda el último |
| 16 | Las señales de dos cambios de presencia llegan desordenadas | La sala ignora la de versión menor | Nada |
| 17 | Se apaga `LIVE_ENABLED` con conexiones abiertas | `shutdown`; si no llega, ya no se publica y el corte a los 30 min las cierra | `bye off` o `refresh`; vuelven al refresco de 60 s |
| 18 | La sala falla por una cuota agotada | La sonda y el refresco de 60 s no dependen de la sala | La web vuelve al sondeo (A-E10-29) |

## Invariants and decisions

### AD-120 – Una sala del clan en un Durable Object

- **Binds:** 10.1 a 10.4
- **Prevents:** estado de juego fuera de D1 o varias fuentes de presencia.
- **Rule:** Una instancia, con nombre fijo (`clan`), acepta todos los WebSockets, con la API de hibernación si 10.1 lo confirma. Guarda en memoria y en adjuntos solo conexiones, presencia e invitaciones. Nunca lee ni escribe D1 ni guarda estado de juego.
- **Why:** AD-1 y AD-18. Que una instancia baste para decenas de conexiones es un supuesto que mide el spike.

### AD-121 – Conectar es una ruta con política

- **Binds:** 10.2
- **Prevents:** un canal que se salte la sesión o que mantenga viva una sesión compartida.
- **Rule:** `GET /api/live` pasa por la tubería (`live.connect`), comprueba `Origin` en la subida y entrega a la sala el actor ya resuelto; la sala no lee cookies. No renueva la sesión.
- **Why:** AD-11 y AD-14. La API de WebSocket del navegador no permite cabeceras propias, así que no se puede depender de `X-Refresh`.

### AD-122 – Publicar después de confirmar

- **Binds:** 10.2 a 10.4 y toda ruta que escriba hechos o borre sesiones
- **Prevents:** avisos de cambios no guardados o publicaciones repartidas por `features`.
- **Rule:** Los hechos confirmados con `seq` y las señales de `Batch.live` se publican en un solo punto, tras el lote, por `LivePublisher` y con `waitUntil`. Publicar nunca hace fallar ni espera el comando. El puerto nace en 10.2 (cierres y presencia); 10.3 le añade los avisos.
- **Why:** AD-18. El aviso es prescindible: el refresco lo cubre.

### AD-123 – Mensajes pequeños sin contenido

- **Binds:** 10.2 a 10.4
- **Prevents:** que el canal sea una segunda API o un chat.
- **Rule:** Solo los mensajes del [protocolo](#protocolo-de-mensajes-y-reglas-de-presencia), con `v: 1`, discriminador `kind`, ids, booleanos y listas cerradas; peticiones estrictas de 1 KiB como mucho.
- **Why:** INV-4 e INV-10.

### AD-124 – Quién recibe un aviso

- **Binds:** 10.3, 10.4 y los tipos de Actividad futuros
- **Prevents:** que el directo enseñe más que el Muro o delate quién está jugando.
- **Rule:** Los hechos que mostraría el Muro del Clan se ofrecen a todos; los demás, a autor y dueño. Autor y dueño del Carogotchi afectado reciben siempre. El resto solo si ve como conectado a quien hizo el hecho; si no, no recibe nada. Nada de Carogotchis ocultos y ningún aviso recortado.
- **Why:** AD-20 y R-E10-01. Un aviso con el autor oculto seguiría diciendo que alguien juega ahora.

### AD-125 – Cierre al revocar

- **Binds:** 10.2 y toda ruta que borre sesiones
- **Prevents:** que un Miembro retirado o un dispositivo compartido sigan conectados.
- **Rule:** Todo comando de la [tabla de revocación](#lotes-de-cada-comando) publica `closeSessions` o `closeMember`, con los ids leídos dentro del mismo comando. Como red de seguridad, la sala cierra todo socket a los 30 min con `bye refresh`, sin depender de que la web envíe nada.
- **Why:** AD-14 y AD-20. La señal puede perderse; el corte, no, si 10.1 confirma que la sala puede programarlo.

### AD-126 – Presencia sin persistencia

- **Binds:** 10.2 en adelante
- **Prevents:** historial de cuándo juega un niño.
- **Rule:** En D1 solo se persiste `families.presence_enabled`. El interruptor del dispositivo no se guarda en el servidor. La presencia nunca va a D1 ni a registros. Los adjuntos de las conexiones viven lo que la conexión. Un Miembro está conectado mientras tenga una conexión visible.
- **Why:** INV-6 y AD-16.

### AD-127 – Cita en directo

- **Binds:** 10.4
- **Prevents:** una segunda regla de Cita, invitaciones guardadas o invitaciones que sirvan para averiguar quién está.
- **Rule:** Invitación y respuesta viven solo en la sala (memoria, sujeto a 10.1) y caducan a los 60 s. Todo resultado negativo es igual y llega a los 60 s. La Cita es el comando de E07 con `inviteId`, con las mismas reglas, puntos y Límite (INV-8). «A la vez» es con el retraso del aviso; no hay reloj compartido.
- **Why:** AD-4, D-E10-05 y D-E10-06.

### AD-128 – Qué se registra

- **Binds:** 10.1 a 10.4
- **Prevents:** presencia, invitaciones o identidades en registros.
- **Rule:** El Worker registra lo de E01: id de petición, ruta sin parámetros, estado, duración y código. La sala **no escribe ningún registro** por conexión, mensaje, presencia o invitación; ante un error, solo su clase, sin ids ni el mensaje recibido. El suceso `family_presence_changed` guarda tipo, instante, id de la Familia e id del pase (AD-31), sin nombres. El spike comprueba qué registra la plataforma por su cuenta.
- **Why:** AD-16.

### AD-129 – Presupuesto y cuotas

- **Binds:** 10.1 a 10.4
- **Prevents:** construir algo que no quepa en el plan gratuito.
- **Rule:** La entrada 10.2 no empieza sin las medidas de 10.1. Se sigue solo si cada recurso, sumada producción, queda en el 50 % o menos de su cuota diaria, la CPU tiene percentil 95 de 5 ms o menos sin llegar ningún máximo a 10 ms y el aviso llega con percentil 95 de 2 s o menos; son umbrales que hay que medir, no medidas. Entre el 50 % y el 100 % se ajusta el diseño; si no cabe sin pagar, decide el responsable de producto (Workers Paid, 5 USD al mes).
- **Why:** OKR-5 y AD-21.

Cuotas que cita la [columna](../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md#stack): 100 000 peticiones al Worker al día y cuenta, 10 ms de CPU por petición, D1 con 5 millones de filas leídas y 100 000 escritas al día, Durable Objects disponibles con SQLite y 100 000 peticiones al día. Las demás las lee el spike en la documentación vigente. La estimación de la columna ya sitúa las filas leídas en el 48 %, así que el margen para releer tras un aviso puede ser muy pequeño.

**Filas de D1 estimadas, sin medir** (con la cuenta de E02): `familyPresence.set` unas 10 (guardas 4, Familia 1, suceso 3 y sesión y pase 2); sin cambio, 6; `live.connect`, 0 escritas y unas pocas lecturas por clave, dos veces; `inviteId` en la Cita, 0 de más; los cierres, 0 escritas y una consulta más; cada aviso, una consulta de visibilidad por Carogotchi.

## Security and privacy

### Presencia de menores (R-E10-01)

La presencia dice que un niño está jugando ahora. Se decide lo conservador.

- **Apagada por defecto.** La enciende por Familia solo el Administrador de esa Familia, con PIN reciente. El Administrador del Clan puede apagarla en cualquiera y encenderla solo en la que administra. Decide un adulto de la casa.
- **Saberlo y ocultarse:** todo Miembro ve en «Yo» si el clan ve cuándo juega su Familia y puede activar «Que no se vea si estoy», sin pedir permiso y sin que el servidor lo guarde.
- **Nunca se guarda en D1 ni se registra:** quién está o estuvo conectado, desde cuándo, «última vez», duración, visibilidad del dispositivo, invitaciones ni respuestas. No hay ruta ni pantalla que lo consulte, ni `sessions.last_used_at` se mueve por el canal.
- **Quién ve qué:** solo Miembros con sesión y PIN propio del mismo clan; un punto junto al avatar, sin lista, hora ni historial. Con la presencia de su Familia apagada, un Miembro sigue viendo los puntos de las demás.
- **Avisos:** quien no ve conectado al autor de un hecho no recibe aviso; lo verá con el refresco de 5 minutos o al entrar.
- **Qué infiere un Miembro de otra Familia:** con punto, que esa persona tiene el juego a la vista ahora. Sin punto, no distingue entre Familia apagada, dispositivo oculto o no estar. Si otro de esa casa tiene punto, sabe que la Familia la activó.
- **Riesgo que queda:** el dueño del Carogotchi afectado recibe el aviso y sabe quién actuó y cuándo, lo mismo que le dirán el Muro y «Mientras no estabas». Quien mire mucho, o use un cliente propio, puede anotar a qué horas aparece otro. El refresco de 5 minutos deja ver en el Muro, sin hora, lo que hizo alguien oculto. Una señal de apagado perdida deja el punto hasta 30 min. Dónde se ejecuta la sala no está fijado (A-E10-27).

### Amenazas

| Amenaza | Defensa | Lo que queda |
|---|---|---|
| Abrir el canal sin sesión | Política en la subida | – |
| Que otra web abra el canal con la cookie (secuestro de WebSocket) | `Origin` exacto y `SameSite=Strict` | – |
| Saber por los avisos cuándo juega quien no se muestra | Sin aviso para quien no ve conectado al autor | El dueño sí lo sabe |
| Sesión revocada o caducada que sigue escuchando | Señales de cierre y corte a los 30 min | Menos de 30 min si la señal se pierde o la sesión caduca por inactividad |
| Inundar la sala | 10 mensajes por 10 s, 1 KiB y esquemas estrictos | Reconectar en bucle o abrir muchos sockets gasta cuota; el tope por Miembro está aplazado |
| Molestar con invitaciones | 1 pendiente, 1 por minuto y ningún texto | Una por minuto mientras ambos sean visibles; el invitado puede ocultarse |
| Sondear quién está con invitaciones | Acuse siempre, mismo resultado negativo y a los 60 s | No dice más que el punto |
| Falsificar `toMemberId`, `inviteId` o Carogotchis | La sala toma el remitente del adjunto y solo acepta la respuesta del invitado y la cancelación de quien invitó; el comando de E07 valida todo | Una banda que no lleva a ninguna Cita |
| Enviar texto | Ningún campo de texto y claves de más prohibidas | – |

## Test strategy

| Capa | Dónde | Qué demuestra |
|---|---|---|
| Sala pura | `features/live/*.unit.test.ts` | Ejemplos 1 a 5, 7 y 9, destinatarios, regla de presencia de los avisos, invitaciones y carreras 5, 11, 12, 13 y 16 |
| API (workerd) | `apps/api/test/live-presence/` | Política de las tres rutas, `Origin`, 422 sin `Upgrade`, apagado, no renovar la sesión, `familyPresence.set` y su suceso, y una señal por cada fila de la [tabla de revocación](#lotes-de-cada-comando) |
| API (workerd) | `apps/api/test/live-notices/` | Un aviso por hecho confirmado y ninguno si el lote falla o se repite por recibo; sin nombres ni estadísticas; ocultos descartados; quién no lo recibe; publicar que falla no cambia la respuesta |
| API y sala | `apps/api/test/live-date/` | `inviteId` opcional, mismo límite y puntos que E07, y su llegada al aviso |
| Durable Object (workerd, plugin de Vitest) | Las tres carpetas | Subida real, varias conexiones, adjuntos, alarma de 30 min, límites, cierre, `shutdown` e invitación |
| Navegador | `e2e/specs/live.spec.ts`, `live-notices.spec.ts`, `live-date.spec.ts` | Dos contextos ven el punto y la misma Cita; con `LIVE_ENABLED` apagado se juega con refresco |

| Prueba `@ci` | Criterio del README |
|---|---|
| «sin sesión no se abre el canal» | Regresión de acceso |
| «dos Miembros ven la misma Cita en directo» | Camino feliz del recorrido y comprobación del PRD |

Sin etiqueta: texto de resultado, movimiento reducido, teclado, dos pestañas y reconexión.

**Solo en un entorno desplegado** (spike 10.1 y personas): cuotas y coste reales, latencia, dónde corre la sala, hibernación, caídas y vuelta en redes móviles y con la pantalla apagada, `wss` bajo la CSP en Safari, qué registra la plataforma, la migración de clase en `wrangler deploy` y la Cita con dos móviles en casas distintas (10.4).

## Portability

Esquema sin probar (AD-21). `features/live`, los contratos y la web no cambian.

| Pieza | Cloudflare | Reserva en AWS |
|---|---|---|
| Conexión | La tubería autoriza y entrega a la sala | WebSockets de API Gateway; `$connect` pasa la cookie por la misma política |
| Sala | Un Durable Object | Lambda que ejecuta `room.ts` con una tabla de conexiones; las actualizaciones concurrentes necesitan escrituras condicionales |
| `LivePublisher` | Llamada al objeto con `waitUntil` | Envío por la API de gestión de conexiones, desde el mismo punto |
| Alarma de 30 min | Alarma del objeto, si 10.1 la confirma | Tarea programada |

La tabla de conexiones guardaría presencia: tendría que borrarse al desconectar, sin copias ni historial, y enmendar AD-126 antes de construirla.

## Spine impact and deferred

Este documento no edita la columna.

| Dónde | Qué |
|---|---|
| AD-18 | Los avisos se publican por `LivePublisher`; con canal, el refresco de 60 s pasa a avisos más uno de 5 minutos, porque el decaimiento no genera aviso |
| AD-14 | El canal no renueva la sesión; corte a los 30 min; toda ruta que borre sesiones declara su señal |
| AD-22 | Puertos `LiveGateway` y `LivePublisher`, `Batch.live` y la clase en `platform/cloudflare/` |
| AD-16 | Añadir que la presencia no se guarda ni se registra y decidir qué pasa si la sala no admite la jurisdicción `eu` |
| Consistency conventions | Un `GET` de subida comprueba `Origin` |
| Contract index | Fila «Canal en directo» con este `contract.yaml` y `packages/contracts/src/live.ts` |
| Structural seed | Variable `LIVE_ENABLED` y clase `ClanRoom` por entorno |

| Aplazado | Dueño |
|---|---|
| Pantallas y relecturas concretas | 10.3 y 10.4 |
| Valores de trabajo, `pong` o respuesta automática y detección de conexiones muertas (latido cada 30 s, cierre a los dos perdidos) | 10.1 |
| Dónde se ejecuta la sala y jurisdicción `eu` | 10.1 |
| Qué pasa al agotar una cuota del Durable Object (la web vuelve al sondeo) | 10.1 |
| Tope de conexiones por Miembro (valor de trabajo: 3) | 10.1 y refinamiento de 10.2 |
| Plazo para cancelar una invitación aceptada, espera del invitado (20 s) y no repetir la Cita en «Mientras no estabas» | Refinamiento de 10.4 |
| Reserva en AWS | Responsable de producto |

Apagar el directo (`LIVE_ENABLED`) cierra las conexiones y devuelve el juego al refresco de 60 s sin migrar nada (R-E10-03).

## Open questions

Ninguna abierta. Las decisiones pendientes de revisión, con sus alternativas, son D-E10-01 a D-E10-07 y R-E10-01 a R-E10-03 de la [épica](../epic-juntos-en-directo.md): Decidido por el orquestador; pendiente de revisión del responsable de producto. A-E10-5 y A-E10-18 conviene revisarlas con ellas.

## Assumptions

**Huecos rellenados**

- **A-E10-1 – Destinatario:** `invite` de la web lleva `toMemberId`, porque la sala no lee D1 y no puede saber de quién es un Carogotchi.
- **A-E10-2 – Discriminador:** `kind`, porque `type` ya es el tipo de hecho de `notice`.
- **A-E10-3 – Acuse:** la sala devuelve `invite` a quien invita, siempre, para darle el `inviteId` que necesita `inviteCancel`.
- **A-E10-4 – `inviteId` en `notice`:** campo opcional, solo para autor y dueño.
- **A-E10-5 – Hechos sin autor:** la regla de presencia se aplica a quien hizo la petición que los confirmó.
- **A-E10-6 – Adjunto:** lleva `presenceEnabled` y `presenceVersion`, porque la sala no lee D1.
- **A-E10-7 – Arranque oculto:** un socket nace con `visible: false`.
- **A-E10-8 – Pestaña oculta:** cuenta como no conectado.
- **A-E10-9 – Sonda:** la web averigua el apagado o la falta de sesión con un `GET` sin `Upgrade`; no hay campo de configuración en ninguna respuesta. `LIVE_ENABLED` está apagado si falta.
- **A-E10-10 – Relectura tras conectar:** cierra las carreras 9 y 10.
- **A-E10-11 – Mismo valor:** `presence` no escribe y vuelve a publicar.
- **A-E10-12 – Tope de conexiones:** 3 por Miembro como valor de trabajo, sin aplicar todavía.
- **A-E10-13 – Códigos de cierre:** 1008 y 1009 del estándar.
- **A-E10-14 – Espera del invitado:** 20 s tras aceptar.
- **A-E10-15 – Qué Familia administra el Administrador del Clan:** aquella a la que pertenece.
- **A-E10-16 – Cita repetida:** quien la vio en directo como invitado la volverá a ver en «Mientras no estabas» (E08), que no sabe del canal. Aplazado a 10.4.
- **A-E10-17 – `familySessions.close`:** un `closeMember` por Miembro, sin señal de Familia.
- **A-E10-18 – Cambios sin hecho:** el decaimiento se ve con el refresco de 5 minutos.
- **A-E10-30 – Cuándo sale `shutdown`:** la configuración cambia con un despliegue y el Worker no tiene un momento de arranque propio, así que lo envía en la primera petición que atiende cada instancia.

**Hechos de plataforma sin comprobar, para el spike 10.1**, que los responde con sí o no. La columna solo dice que hay Durable Objects con SQLite y 100 000 peticiones al día.

- **A-E10-19 – Hibernación:** los sockets sobreviven, los adjuntos se conservan y la memoria puede perderse, también en menos de 60 s. Si es así, la invitación pendiente y el límite por minuto pasan al adjunto.
- **A-E10-20 – Respuesta 101:** sus cabeceras no se pueden modificar y Hono la devuelve intacta.
- **A-E10-21 – `waitUntil`:** el adaptador puede usarlo sin recibir el contexto en `createApp`.
- **A-E10-22 – Alarmas:** disponibles con hibernación.
- **A-E10-23 – Pruebas:** el plugin de Vitest permite abrir sockets contra la clase y disparar su alarma.
- **A-E10-24 – Despliegue:** la clase se declara con una migración de clase SQLite y el enlace se repite en cada entorno; el servidor de desarrollo reenvía WebSockets.
- **A-E10-25 – CSP:** `default-src 'self'` permite `wss` al mismo origen en los navegadores de la familia.
- **A-E10-26 – Registros:** la plataforma no registra por su cuenta mensajes ni adjuntos de la sala.
- **A-E10-27 – Ubicación:** se puede saber dónde se ejecuta la sala y fijarla en la jurisdicción `eu`.
- **A-E10-28 – Conexiones muertas:** con latido de 30 s y cierre a los dos perdidos se detectan sin agotar la cuota.
- **A-E10-29 – Cuota agotada:** la sala falla de forma que la web puede volver al sondeo.
