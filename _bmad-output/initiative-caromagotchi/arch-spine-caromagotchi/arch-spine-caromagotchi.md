---
title: "Caromagotchi – Columna de arquitectura"
template: arch-spine
label: "Architecture Spine"
version: 1.5.17
category: delivery
status: final
created: "2026-12-26"
updated: "2027-01-01"
sources:
  - ../initiative-caromagotchi.md
  - ../prd-caromagotchi/prd-caromagotchi.md
  - ../ux-system-caromagotchi/EXPERIENCE.md
  - ../ux-system-caromagotchi/DESIGN.md
  - "Dirección técnica del responsable, entregada en la sesión del 2026-12-26 (no existe como archivo)"
---

# Caromagotchi – Columna de arquitectura

## Table of Contents

- [Context and inherited invariants](#context-and-inherited-invariants) – qué obliga a la arquitectura y qué preguntas cierra
- [Coupling radar](#coupling-radar) – señales que cruzan varias épicas
- [Design paradigm and boundaries](#design-paradigm-and-boundaries) – módulos, dependencias y dueños
- [Invariants and decisions](#invariants-and-decisions) – AD-1 a AD-22
- [Consistency conventions](#consistency-conventions) – nombres, formatos y errores
- [Stack](#stack) – versiones y fuentes verificadas
- [Structural seed and operations](#structural-seed-and-operations) – repositorio, despliegue, coste, copias y paso a AWS
- [Contract index](#contract-index) – contratos compartidos y su dueño
- [Capability map](#capability-map) – E01 a E10
- [Explicitly deferred decisions](#explicitly-deferred-decisions) – lo que decide cada épica
- [Open questions](#open-questions) – pendientes con dueño
- [Assumptions](#assumptions) – lo que nadie había fijado

## Context and inherited invariants

Este documento fija lo que dos épicas construidas por separado podrían resolver de forma incompatible. Parte del [ticket de la iniciativa](../initiative-caromagotchi.md), del [PRD](../prd-caromagotchi/prd-caromagotchi.md) y del [sistema UX](../ux-system-caromagotchi/ux-system-caromagotchi.md). No hay código previo ni `arch-enterprise`. Los nombres son los de [Shared nouns and seams](../prd-caromagotchi/prd-caromagotchi.md#shared-nouns-and-seams).

**Aprobación del 2026-12-31.** Las decisiones D-E06 y D-E07 que este documento marca como «pendiente de revisión del responsable de producto» las aprobó el responsable de producto el 2026-12-31. Las marcas se conservan como registro de quién tomó cada decisión.

| Fuerza | Valor | Decisiones que la atienden |
|---|---|---|
| Coste de funcionamiento (OKR-5) | Passable ≤ 5 €/mes, Good ≤ 1 €, Excellent 0 € | AD-1, AD-21, AD-22 |
| Medición de uso (OKR-1 a OKR-4) | Consultas sobre Actividad en las semanas 5–8 | AD-8, AD-9 |
| Acceso y administración (INV-1, INV-2, INV-7, INV-11) | Denegar salvo permiso explícito | AD-11 a AD-15, AD-20 |
| Datos mínimos (INV-6) | Solo nombre visible y avatar | AD-16 |
| Límites y estado único (INV-8, INV-10) | Todo se resuelve en el servidor | AD-4 a AD-7 |
| Decaimiento determinista y sin muerte (INV-5, INV-9) | Mismo instante, mismo resultado | AD-2, AD-3, AD-20 |
| Escala y mantenimiento | 20–40 Miembros; una persona en ratos libres | Todas |

**Preguntas del PRD que cierra este documento**

- **OQ-11 – Alojamiento y tecnología:** un Worker de Cloudflare con D1 ([AD-1](#ad-1--un-worker-de-cloudflare-con-d1)) y AWS como reserva designada ([AD-21](#ad-21--aws-como-alojamiento-de-reserva)).
- **OQ-4 – Protección del PIN:** 4 dígitos, bloqueo progresivo y sesión de 90 días o de 30 minutos según el dispositivo ([AD-13](#ad-13--pin-de-4-dígitos-con-bloqueo-progresivo) y [AD-14](#ad-14--sesiones-opacas-y-dispositivo-compartido)).

**Decisiones del product owner que aplica este documento**

- **OQ-3 – Miembro retirado:** sus Carogotchis se ocultan a todos y se congelan. Solo el Administrador del Clan reactiva al Miembro ([AD-20](#ad-20--retirada-reversible-y-congelación)).
- **OQ-12 – Códigos de Familia:** solo el Administrador del Clan los emite, sustituye y anula ([AD-12](#ad-12--código-de-familia-y-pase-de-dispositivo)).

## Coupling radar

| Señal en las notas de las épicas | Épicas | Dónde se fija |
|---|---|---|
| «El decaimiento se calcula cuando alguien mira» | E02, E03, E05, E06, E07, E08 | AD-2, AD-3 |
| Una acción ajena usa las mismas reglas que un cuidado propio | E02, E04, E06, E07 | AD-4 |
| Rachas, hitos e Interacciones conceden Huevos y Objetos | E04, E05, E07 | AD-7 |
| Límite diario y Día del Clan | E05, E06, E07 | AD-6, AD-9 |
| Muro, «Mientras no estabas» y OKR leen los mismos hechos | E02, E04–E08 | AD-8 |
| Tres roles y «sin correo» | E01 y toda ruta posterior | AD-11 a AD-15 |
| Retirar a un Miembro congela y oculta; reactivarlo lo restaura | E01, E02, E04–E08, E10 | AD-20 |
| La Cita se resuelve al momento; después, en directo | E07, E10 | AD-4, AD-18 |
| Varias Especies, rareza y arte original | E03, E04, E05, E07 | AD-10, AD-17 |

## Design paradigm and boundaries

**Paradigma:** monolito modular con núcleo funcional puro. El Worker lee estado, llama a funciones puras y confirma el resultado en una sola transacción. Un solo despliegue sirve la web y la API desde el mismo origen.

```mermaid
flowchart TD
    WEB["apps/web<br/>Preact, escena y formularios"] -->|HTTP /api, mismo origen| API
    WEB -->|solo predicción visual| RULES
    WEB --> CONTRACTS
    WEB --> CONTENT
    subgraph WORKER["apps/api – un Worker"]
        API["http<br/>rutas, sesión y política"] --> CMD["features/*<br/>comandos y consultas"]
        CMD --> STORE["store<br/>contrato y commitBatch"]
        PLAT["platform/cloudflare<br/>arranque y adaptadores"] --> API
        PLAT --> STORE
    end
    CMD --> RULES["packages/rules<br/>funciones puras"]
    CMD --> CONTENT["packages/content<br/>Especies, Objetos y límites"]
    API --> CONTRACTS["packages/contracts<br/>esquemas Zod"]
    CONTENT --> RULES
    PLAT --> D1[("D1")]
```

*Dirección de las dependencias. Una flecha significa «importa» o «llama a»; ninguna otra dirección está permitida.*

| Módulo | Responsabilidad | Prohibido |
|---|---|---|
| `packages/rules` | Decaimiento, bienestar, etapas, cuidados, límites y Amistad | E/S, reloj, azar, `Intl`, dependencias de ejecución |
| `packages/content` | Datos versionados y su validación | Lógica de juego |
| `packages/contracts` | Esquemas de peticiones, respuestas, errores y Actividad, y la regla de PIN débil | Importar `rules` o `store` |
| `apps/api/src/http` | Sesión, política, validación y errores | SQL |
| `apps/api/src/features/<módulo>` | Comandos y consultas de una capacidad | Escribir tablas de otro módulo sin pasar por su función pública |
| `apps/api/src/store` | Contrato de almacén, `commitBatch` y guardas con nombre | Reglas de juego, tipos de una plataforma |
| `apps/api/src/platform/<proveedor>` | Arranque, adaptador de almacén, configuración y limitador por IP de un proveedor | Reglas de juego, política |
| `apps/web` | Pantallas y escena | Decidir resultados |

**Dueño de cada entidad.** Solo el módulo dueño construye sentencias de escritura sobre sus tablas. Los demás le piden sentencias y las incluyen en su propio lote.

| Módulo | Entidades | Épica |
|---|---|---|
| `clan` | Clan, Familia, Código de Familia, Miembro, periodos de retirada, sesiones, pases de dispositivo y registro de seguridad | E01 |
| `care` | Carogotchi | E02 |
| `grants` | Concesiones de Huevos y Objetos | E02 |
| `activity` | Actividad y marca de «visto» (`activity_seen`) | E02 (la marca, E08) |
| `items` | Objetos y su cantidad por Miembro | E04 |
| `collection` | Rachas y consultas del Carodex (vista derivada de `carogotchis`) | E05 |
| `usage` | Uso diario (`daily_usage`) | E02 (tope de comandos); lo usan E06 y E07, y E08 lo lee |
| `social` | Interacciones, visitas y Límites diarios sobre `daily_usage` | E06 |
| `friendship` | Amistad, sus hitos y el comando de Cita | E07 |
| `wall` | Ninguna; compone el Muro y «Mientras no estabas». `activity_seen` es de `activity` | E08 |
| `metrics` | Ninguna; solo lee | E02 y siguientes |

**Registro de seguridad.** Es una tabla de D1, propiedad de `clan`, con los sucesos de seguridad del acceso. Cada fila guarda solo el tipo de suceso, el id del Miembro, el id de la Familia, el id del pase de dispositivo y el instante; un id que no aplique queda vacío. Nunca guarda PIN, códigos, nombres ni direcciones IP (AD-16). Las filas se conservan 90 días y después las borra el flujo semanal de [copias y recuperación](#structural-seed-and-operations). Solo las lee el operador, quien mantiene el juego, directamente en D1: ninguna ruta ni pantalla las muestra.

## Invariants and decisions

Cada regla se ha contrastado con los OKR y los INV del PRD. Ninguna obliga a relajar un invariante.

**Numeración.** Esta columna usa AD-1 a AD-22. Cada diseño de épica numera sus decisiones en un rango reservado, para que dos épicas refinadas o construidas a la vez no repitan número: E01, AD-23 a AD-39; E02, AD-40 a AD-49; E03, AD-50 a AD-59; E04, AD-60 a AD-69; E05, AD-70 a AD-79; E09, AD-80 a AD-89; E06, AD-90 a AD-99; E07, AD-100 a AD-109; E08, AD-110 a AD-119; E10, AD-120 a AD-129; E12, AD-130 a AD-139.

### AD-1 – Un Worker de Cloudflare con D1

- **Binds:** all
- **Prevents:** que cada épica añada servicios, orígenes o almacenes con coste y operación propios.
- **Rule:** Un único Worker sirve los archivos estáticos y `/api/*`. D1 es el único almacén autoritativo. Ninguna épica del MVP añade KV, R2, colas, Durable Objects ni servicios de terceros. La cuenta usa el plan Workers Free. AWS es la reserva designada (AD-21) y no se construye mientras Cloudflare cumpla.
- **Why:** cumple el nivel Excellent de OKR-5 y permite Durable Objects en E10 sin cambiar de proveedor.

| Criterio | Cloudflare Workers + D1 (elegida) | Supabase + web estática (rechazada) |
|---|---|---|
| Coste | 0 €; siguiente escalón, 5 USD/mes | 0 €; siguiente escalón, 25 USD/mes, fuera de Passable |
| Inactividad | Sin pausa por inactividad documentada | Pausa el proyecto tras 7 días de poca actividad |
| Recuperación | Vuelta a cualquier minuto de los últimos 7 días | Sin copias automáticas en el plan gratuito |
| Transacciones | Peor: lotes atómicos, sin transacción interactiva | Mejor: Postgres completo |
| Tiempo real | Se añade en E10 con Durable Objects | Mejor: incluido desde el principio |
| Código y PIN | Autenticación propia | También propia: su autenticación no contempla este modelo sin correo |
| CPU | Peor: 10 ms por petición | Más holgada |

La comparación con AWS está en el [registro de decisión](./decision-record-hosting-caromagotchi.md). Supabase queda rechazada también como reserva.

Supabase gana en base de datos y en tiempo real. Pierde en lo que más pesa aquí: el siguiente escalón rompe OKR-5 y no hay copias incluidas. AD-5 cubre la carencia de transacciones interactivas.

### AD-2 – Reglas puras y deterministas

- **Binds:** E02, E03, E04, E05, E06, E07
- **Prevents:** que el servidor y la web, o dos épicas, calculen estados distintos para el mismo instante (INV-9).
- **Rule:**
  - `packages/rules` recibe estado, instante, reglas de la Especie y, si hace falta azar, una semilla. Nunca los obtiene por su cuenta.
  - El Worker genera la semilla y toma el instante una sola vez por petición.
  - Las estadísticas y las tasas son enteros. El tiempo avanza en minutos completos.
  - `last_updated_at` guarda el último minuto aplicado; los segundos sobrantes cuentan para el siguiente.
  - `advance` es componible: avanzar de t1 a t2 y de t2 a t3 da lo mismo que avanzar de t1 a t3.
  - `advance` calcula por tramos entre umbrales. Su coste no depende de los días transcurridos.
  - Si el instante recibido es anterior a `last_updated_at`, `advance` devuelve el estado sin cambios.
  - Ninguna función devuelve un estado irrecuperable (INV-5).

```ts
advance(state, now, species): { state, transitions }        // solo estadísticas y bienestar
applyCare(state, action, ctx, species): { state, outcome }  // ctx: dueño o familiar, Objeto
rebase(state, deltaMs): state                               // solo al reactivar a un Miembro (AD-20)
```

**Enmienda de E02** ([«Reglas de tiempo y decaimiento» de `arch-epic-cuidar-un-carogotchi`](../tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md#reglas-de-tiempo-y-decaimiento)): las firmas reciben además las reglas globales de cuidado y el instante; `advance` informa `hatchReady` y `evolveReady`, y `rules` exporta también `hatch`, `evolve`, `availableActions`, `metersOf` y `transitionId`. Los minutos completos se cuentan desde `last_updated_at`, no desde una rejilla absoluta. `applyCare` responde `{ ok: true, state, transitions }` o `{ ok: false, reason }`.

**Enmienda de E04** ([AD-63 de `arch-epic-objetos-y-mochila`](../tickets/epic-objetos-y-mochila/arch-epic-objetos-y-mochila/arch-epic-objetos-y-mochila.md#invariants-and-decisions)): la semilla llega por el puerto `Seed { next(): number }` (entero sin signo de 32 bits), leído una vez por petición y reutilizado en los reintentos. Todo sorteo usa la función pura `pick` de `packages/rules/src/pick.ts`; cada sorteo de una petición consume la semilla actual y la avanza con `nextSeed`, en el orden fijo Objeto del primer cuidado del día, Objeto del primer juego del día, Objeto de hito y Huevo, y un sorteo que no ocurre no la avanza. `applyCare` recibe el Objeto en su contexto.

**Enmienda de E05** ([AD-71 y AD-72 de `arch-epic-coleccion-y-carodex`](../tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md#invariants-and-decisions)): el estado de un Carogotchi gana `restedAt` y `advance` no pasa de `min(now, restedAt)`; `rebase` lo desplaza como a los demás instantes. `rules` exporta también `rest` y `comeHome`, que usa `rebase` al volver a casa, y en `packages/rules/src/streak.ts` la aritmética de días y la racha, con enteros y cadenas `YYYY-MM-DD`, sin `Date`.

**Enmienda de E06** ([AD-91 y AD-92 de `arch-epic-visitar-y-ayudar`](../tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md#invariants-and-decisions)): `applyCare` admite además `ctx.by = 'relative'` con `ctx.help` (dar comida, limpiar o animar) o `ctx.item` (comida o medicina), y el estado gana `sickHelpCount`, que a las 3 Ayudas cura y que toda cura pone a 0. `rules` exporta también `availableHelps`. Lo que hace un familiar nunca llena un medidor: una Ayuda y una comida regalada suben cada estadística como mucho hasta el último valor que no lo llena, que se deduce de la regla del medidor lleno. **Decidido por el orquestador; pendiente de revisión del responsable de producto (D-E06-03 y D-E06-93).**

**Enmienda de E07** ([AD-101, AD-103 y AD-104 de `arch-epic-amistad-entre-carogotchis`](../tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis.md#invariants-and-decisions)): `rules` exporta también, en `packages/rules/src/friendship.ts`, `datePoints`, `levelOf`, `milestonesReached`, `nextEggAt` y `applyDate`. «Lo que hace un familiar nunca llena un medidor» vale también para lo que una Cita da a los dos Carogotchis, el visitado y el propio: la Alegría de cada uno sube un segmento como mucho hasta el mismo tope, deducido de la misma regla. Una Cita no se rechaza porque un medidor esté en el tope o por encima. **Decidido por el orquestador; pendiente de revisión del responsable de producto (D-E07-02 y D-E07-12).**

### AD-3 – Decaimiento perezoso sin escrituras de lectura

- **Binds:** E02, E05, E06, E07, E08
- **Prevents:** procesos de fondo y consultas que cambian datos.
- **Rule:**
  - Una consulta aplica `advance` en memoria y no escribe. Solo un comando guarda el estado avanzado.
  - Cada transición de bienestar lleva el instante exacto calculado y un id determinista: `{type}:{carogotchiId}:{occurredAt}`.
  - El comando que guarda el estado guarda también sus transiciones en Actividad.
  - Toda consulta que muestre bienestar, incluidas «Necesitan ayuda» y el Muro, une los hechos guardados con las transiciones pendientes que devuelve `advance` y elimina duplicados por id.
  - `advance` no cambia la etapa. Indica que la etapa está lista; solo un comando del dueño confirma la eclosión o la evolución.
- **Why:** Sara debe ver que el Carogotchi de Leo ha enfermado aunque nadie haya actuado (UJ-3). El dueño debe presenciar la eclosión.

### AD-4 – Un solo camino para cambiar el estado

- **Binds:** all
- **Prevents:** que cuidar, regalar o tener una Cita sigan reglas de confirmación distintas (INV-10).
- **Rule:** Todo cambio de juego es un comando `POST` que el servidor resuelve en este orden: validar el esquema, aplicar la política (AD-11), leer, ejecutar `advance`, ejecutar la regla y confirmar un único lote con `commitBatch`. El cliente envía intención, nunca estadísticas, cantidades ni resultados. La web muestra el éxito solo tras la respuesta.

```mermaid
sequenceDiagram
    participant W as Web
    participant A as Worker
    participant R as rules
    participant D as D1
    W->>A: POST comando + commandId
    A->>D: sesión, recibo y estado con version
    A->>R: advance y regla
    R-->>A: estado nuevo y hechos
    A->>D: commitBatch: guardas, estado, Actividad y recibo
    alt version cambiada
        D-->>A: falla la guarda, nada se guarda
        A->>D: releer y recalcular, 3 intentos como máximo
    end
    A-->>W: estado nuevo y hora del servidor
```

*Un comando de principio a fin.*

**Enmienda de E01** ([«Orden de una petición» de `arch-epic-entrar-en-el-clan`](../tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md#orden-de-una-petición)): la comprobación del secreto de operador (404), la de `Origin` y el límite por IP van antes de validar el esquema.

### AD-5 – Lote atómico con guardas de versión

- **Binds:** E01, E02, E04, E05, E06, E07
- **Prevents:** que dos familiares que ayudan a la vez pierdan un cambio o gasten dos veces el mismo Objeto.
- **Rule:**
  - Cada fila mutable que un comando lee para decidir lleva `version`. Todo cambio la incrementa.
  - `commitBatch` ejecuta un `D1Database.batch()`. Las primeras sentencias son guardas: insertan 0 o 1 en `batch_guard`, cuya columna exige `CHECK (ok = 1)`. Una guarda falsa anula el lote entero. La última sentencia vacía `batch_guard`.
  - Si falla una guarda o una clave única, el servidor repite el comando desde la lectura del recibo y del estado. Las reglas, con datos frescos, deciden la respuesta. Tras 3 intentos devuelve `conflict`.
  - Una decisión basada en un recuento o en una ausencia («aún no tiene Carogotchi», «caben más Miembros») se repite como predicado SQL dentro de una guarda o se apoya en una clave única.
  - Una guarda por recuento o ausencia incrementa además la `version` de una fila ancla: la Familia para las plazas, el Miembro para sus Carogotchis. En D1 es redundante; en un almacén con aislamiento por instantánea es lo único que detecta el conflicto (AD-22).
  - `batch_guard` es un detalle del adaptador de D1. Las épicas declaran guardas con nombre, nunca escriben en esa tabla.
  - Una Cita protege las versiones de los dos Carogotchis en el mismo lote.
  - Un `UPDATE ... WHERE version = ?` sin guarda no basta: afectar a 0 filas no detiene el resto del lote.
- **Why:** D1 no ofrece transacciones interactivas. El patrón se probó en local con 10 comandos simultáneos y límite 3: 3 aceptados, 7 rechazados y ningún cambio perdido.

**Enmienda de E01** ([AD-23 de `arch-epic-entrar-en-el-clan`](../tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md#ad-23--la-reserva-de-un-intento-de-pin-es-la-única-escritura-fuera-de-commitbatch)): la reserva de un intento de PIN (AD-13) es la única escritura fuera de `commitBatch`.

**Enmienda de E02** ([AD-40 y AD-42 de `arch-epic-cuidar-un-carogotchi`](../tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md#invariants-and-decisions)): `commitBatch` recibe los hechos de Actividad aparte de las sentencias y devuelve los confirmados con su `seq` (AD-18); `versionIs` admite la tabla `carogotchis` y se añade la guarda `usageBelow`. Cada épica posterior declara en su diseño las tablas y guardas que añade.

**Enmienda de E05** ([AD-75 de `arch-epic-coleccion-y-carodex`](../tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md#invariants-and-decisions)): se añaden las guardas `carogotchisAtHomeBelow` y `nonEggAtHomeAtLeast`, siempre con la subida de `members.version` como fila ancla; `versionIs` admite `streaks`, por `member_id`, y `statusIs`, `grants`. La primera fila de `streaks` se inserta sin guarda: la clave primaria decide.

**Enmienda de E07** ([AD-102 de `arch-epic-amistad-entre-carogotchis`](../tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis.md#invariants-and-decisions)): `versionIs` admite `friendships`. El lote de una Cita guarda las versiones de los dos Carogotchis y, si la fila de la pareja existe, la suya; la primera Cita de una pareja la inserta sin guarda ni `ON CONFLICT`: decide la clave única de la pareja y el comando se repite desde la lectura.

**Enmienda de E12** ([AD-132 a AD-135 de `arch-epic-invitar-con-qr`](../tickets/epic-invitar-con-qr/arch-epic-invitar-con-qr/arch-epic-invitar-con-qr.md#guardas-nuevas)): se añaden las guardas `invitationUsable`, `familiesBelow`, `liveInvitationsBelow` e `invitationsCreatedBelow`, con la invitación, el Clan o el Miembro como fila ancla, y `statusIs` admite `invitations`. **Decidido por el orquestador; pendiente de revisión del responsable de producto (D-E12-13).**

### AD-6 – Comandos idempotentes y límites dentro del lote

- **Binds:** E02, E04, E05, E06, E07
- **Prevents:** que un reintento por mala cobertura duplique un Regalo o supere el Límite diario (INV-8).
- **Rule:**
  - El cliente genera un `commandId` (UUID) por intención y lo repite en cada reintento.
  - El lote inserta un recibo con clave `(member_id, command_id)`, el hash de la petición y la respuesta. Si el recibo ya existe, el servidor devuelve la respuesta guardada sin ejecutar nada. Un `commandId` repetido con otro hash devuelve `validation_failed`.
  - Los comandos de acceso y administración no usan recibos, porque su respuesta puede contener un código o un PIN temporal.
  - El uso diario se guarda por `(member_id, interaction_type, clan_day)`. La regla comprueba el límite de `packages/content` al leer. El lote incrementa el contador y una guarda lo vuelve a comprobar.
  - Con el límite agotado, el servidor devuelve `daily_limit_reached` y no guarda nada.

**Enmienda de E02** ([AD-41 y AD-42 de `arch-epic-cuidar-un-carogotchi`](../tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md#invariants-and-decisions)): la tubería comprueba el recibo en las rutas marcadas como idempotentes. El uso diario vive en la tabla `daily_usage`, con clave `(member_id, usage_type, clan_day)`: `usage_type` sustituye a `interaction_type`, porque la misma tabla sirve al tope diario de comandos de juego (400 por Miembro y Día del Clan; al superarlo, `daily_limit_reached`), que E02 añade para acotar las escrituras del plan gratuito. **Decidido por el orquestador; pendiente de revisión del responsable de producto (D-E02-15).** E06 guarda en ella el Límite diario de cada tipo de Interacción.

**Enmienda de E06** ([AD-94 de `arch-epic-visitar-y-ayudar`](../tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md#invariants-and-decisions)): Límites diarios por Miembro y Día del Clan: Ayuda 3 (compartidas entre dar comida, limpiar y animar), Regalo 1 y Emote 5; E07 añade Cita 1. Una Interacción rechazada no gasta el Límite ni el Objeto. El orden de las respuestas es el mismo en todos los comandos de juego: contenido no válido, sin unidades, motivo de juego y, al final, el límite. Las visitas se anotan una vez por visitante, Carogotchi y día, con un tope de 20 al día que no devuelve error. **Decidido por el orquestador; pendiente de revisión del responsable de producto (D-E06-01 a D-E06-11).**

**Enmienda de E06** ([AD-90 y AD-94 de `arch-epic-visitar-y-ayudar`](../tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md#invariants-and-decisions)): en `daily_usage`, `usage_type` admite `help`, `gift`, `emote` y `visit`, que no cuentan para el tope de 400. Lo que todo comando de juego guarda se parte en `save`, que recibe el uso del día que le den, y `commit`, que es `save` con uno de los 400. `help`, `gift` y `emote` llevan `memberId`, el perfil que la pantalla enseña, que se comprueba y nunca sustituye al actor de la sesión (D-E06-12 y D-E06-19).

**Enmienda de E07** ([AD-101 y AD-102 de `arch-epic-amistad-entre-carogotchis`](../tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis.md#invariants-and-decisions)): `usage_type` admite `date`, con Límite 1 por Miembro y Día del Clan, que tampoco cuenta para el tope de 400. Las `interactions` de una respuesta ganan `date`, y `social/interactions.ts` sirve también al comando `carogotchi.date`, que es de `friendship`. La Cita lleva `memberId` como las demás Interacciones y entra en la lista cerrada de lo que un Miembro puede cambiar de un Carogotchi ajeno (INV-7). **Decidido por el orquestador; pendiente de revisión del responsable de producto (D-E07-03).**

**Enmienda de E08** ([AD-113 de `arch-epic-vida-del-clan`](../tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#invariants-and-decisions)): `whileAway.markSeen` es un `POST` sin `commandId` ni recibo, que no cuenta para el tope de 400 ni gasta ningún Límite: solo sube la marca (`last_seen_seq < ?`) con la guarda `memberActive`, así que repetirlo no cambia nada. Lleva el `memberId` del perfil que la pantalla enseña (D-E08-11, aprobado por el responsable de producto el 2026-12-31). Su `upToSeq` llega como mucho hasta la marca o hasta el último hecho que se le puede contar a quien pregunta; por encima, `validation_failed`, sin mirar lo que hacen los demás (D-E08-49). **Decidido por el orquestador; pendiente de revisión del responsable de producto (D-E08-49).**

### AD-7 – Concesiones y Amistad con clave única

- **Binds:** E02, E04, E05, E07
- **Prevents:** huevos de amistad dobles o perdidos cuando dos Interacciones cruzan el umbral a la vez.
- **Rule:**
  - Todo Huevo u Objeto concedido inserta una fila en `grants` con una `grant_key` única y determinista, en el mismo lote que lo entrega. Ejemplos: `adoption:{memberId}` para el primer Huevo, `streak:{memberId}:{clanDay}`, `evolve-egg:{carogotchiId}` y `friendship:{friendshipId}:{milestone}:{memberId}`.
  - Un tope de Carogotchis nunca rechaza una concesión. El Huevo queda pendiente en `grants` hasta que haya sitio, para que el tope de Leo no haga fallar la Cita de Sara.
  - Una pareja de Carogotchis tiene una sola fila de Amistad, con los dos ids en orden ascendente, `CHECK (a < b)` y clave única.
  - El comando que cruza el hito concede los huevos de los dos dueños en su mismo lote (A-11 del PRD).
  - El comando comprueba que los dueños son de Familias distintas antes de conceder un huevo de amistad.

**Enmienda de E05** ([AD-70 a AD-75 de `arch-epic-coleccion-y-carodex`](../tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md#invariants-and-decisions)): un Miembro tiene como mucho 3 Carogotchis «en casa», Huevos incluidos; los demás descansan congelados. Todo Huevo posterior a la adopción se concede como fila `pending` en `grants` y su dueño lo trae a casa cuando tiene sitio. Solo descansan los adultos y siempre queda en casa al menos uno que no sea Huevo. **Decidido por el orquestador; pendiente de revisión del responsable de producto (D-E05-01, D-E05-07 y D-E05-11).**

**Enmienda de E07** ([AD-100 a AD-104 de `arch-epic-amistad-entre-carogotchis`](../tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis.md#invariants-and-decisions)): la Amistad solo crece con Citas (1 por Miembro y Día del Clan): 2 puntos si el visitado está bien y 1 si no; 4 puntos por corazón; con 20 puntos, y después cada 30 más, cada dueño de una pareja de Familias distintas recibe un huevo de amistad `pending`. Cada Cita concede como mucho un hito, el siguiente al último concedido (`milestones_granted + 1`), para que ninguno se pierda si cambian los umbrales. Las dos concesiones las compone `friendship/eggs.ts` con `grantEgg`, una por dueño y con su `grant_key`: solo `features/grants` escribe `grants`. Cada dueño tiene su propio sorteo, el del actor con la semilla de la petición y el del otro con `nextSeed`, entre las Especies de amistad que ese dueño no tiene en ninguna forma o, si las tiene todas, entre todas. Los valores viven en `packages/content`. **Decidido por el orquestador; pendiente de revisión del responsable de producto; es la apuesta menos segura del producto (D-E07-01 a D-E07-10 y R-E07-01).**

**Enmienda de E06** ([AD-93 de `arch-epic-visitar-y-ayudar`](../tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md#invariants-and-decisions)): un Regalo no concede nada, transfiere: no crea fila en `grants`. Un juguete suma a la pila del dueño y comida y medicina se aplican al momento.

### AD-8 – Actividad como registro que solo crece

- **Binds:** E02, E04, E05, E06, E07, E08, E10
- **Prevents:** que el Muro y los OKR cuenten hechos distintos o que una épica invente su propio historial.
- **Rule:**
  - Cada hecho se inserta en `activity` en el mismo lote que el cambio que describe. Disparadores de SQLite rechazan `UPDATE` y `DELETE`.
  - Cada fila guarda `seq` creciente, `id`, `type`, autor y su Familia, Carogotchis, dueño y su Familia, `clan_day`, `occurred_at`, `recorded_at` y un `payload` JSON validado por tipo. Una transición por falta de cuidados no tiene autor.
  - `care.performed` se registra solo cuando el autor es el dueño. Una Ayuda registra `interaction.help` y las transiciones que provoque, nunca `care.performed`.
  - Las Familias se copian en la fila: el dato no cambia si el Miembro cambia después.
  - Las filas guardan ids, nunca nombres. Las consultas resuelven los nombres al leer.
  - El Muro ordena por `occurred_at` e `id`. «Mientras no estabas» y E10 avanzan por `seq`, porque una transición puede registrarse con fecha pasada.
  - «Mientras no estabas» lista solo hechos de otros Miembros y Huevos concedidos. El bienestar actual sale siempre de `advance`, no de hechos antiguos.
  - Los OKR se calculan en el módulo `metrics`, con una consulta con nombre por medida. Una ruta de solo lectura los entrega al Administrador del Clan, una semana cerrada por petición y sobre un índice `(clan_day, type)`.
  - `openingDay`, en `packages/content/src/clan.json`, fija la semana 1 (Decidido por el orquestador; pendiente de revisión del responsable de producto). Un Miembro cuenta como activo en una semana si su alta es anterior al final de la semana y ningún periodo de retirada contiene ese final. Los periodos se guardan todos (AD-20), así que una reactivación posterior no cambia una semana ya cerrada.

**Enmienda de E02** ([«Data schema and migrations» de `arch-epic-cuidar-un-carogotchi`](../tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md#data-schema-and-migrations)): además de `(clan_day, type)`, las enfermedades de la contramétrica se leen con el índice `activity_carogotchi_type` sobre `(carogotchi_id, type, occurred_at)` (migración `0008`). `activity` tiene cinco índices, así que cada hecho escribe unas 8 filas (cuenta derivada del esquema, sin medir). Decidido por el orquestador; pendiente de revisión del responsable de producto.

**Enmienda de E05** ([AD-73 y AD-76 de `arch-epic-coleccion-y-carodex`](../tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md#invariants-and-decisions)): `egg.granted` lleva `reason` como lista cerrada (`adoption`, `streak` y `evolve`; E07 la amplía) y, si el Huevo queda pendiente, `carogotchi_id` vacío. Descansar, volver a casa, la racha y el Carodex no generan hechos. La contramétrica de enfermedad usa el descanso que haya al leerla, así que sus cifras de una semana ya cerrada pueden cambiar cuando un Carogotchi vuelve a casa (D-E05-25 y D-E05-63).

| Tipos de Actividad | Añade | Sirve a |
|---|---|---|
| `carogotchi.adopted`, `carogotchi.hatched` (con `origin`), `carogotchi.evolved`, `carogotchi.became_sad`, `carogotchi.became_sick`, `carogotchi.recovered`, `care.performed` | E02 | OKR-1, OKR-2, OKR-4 y contramétrica de OKR-2 |
| `item.granted`, `item.used` | E04 | OKR-2 |
| `egg.granted` (con `origin` y, si es de amistad, las dos Familias) | E02, E05, E07 | OKR-4 y su contramétrica |
| `visit.made`, `interaction.help`, `interaction.gift`, `interaction.emote` | E06 | OKR-1, OKR-3 |
| `interaction.date`, `friendship.level_up` | E07 | OKR-3 |

**Enmienda de E08** ([AD-110 a AD-116 de `arch-epic-vida-del-clan`](../tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#invariants-and-decisions)): el Muro es una vista de `activity` con una lista cerrada de tipos (`visit.made`, `interaction.help`, `interaction.gift`, `interaction.date`, `interaction.emote`, `carogotchi.hatched`, `carogotchi.evolved`, `egg.granted` y `carogotchi.became_sick`) y llega a 30 Días del Clan (D-E08-17); «ha enfermado» sale solo mientras el Carogotchi sigue enfermo, sin historial (D-E08-16); `egg.granted` de amistad lleva `ownCarogotchiId` y `otherCarogotchiId` en su `payload` y en el Muro es de su dueño, sin autor (D-E08-13). El Muro y «Mientras no estabas» envían a la web solo el Día del Clan de cada hecho, nunca su hora. El cursor del Muro es el id de la última entrada más una firma del servidor (D-E08-48). La marca de «visto» es una fila de `activity_seen` por Miembro, sin instante (D-E08-22), que nunca retrocede; solo la escribe `features/activity`, y sin fila vale 0, sin migración de datos (D-E08-23). Con los dos índices de la migración `0014`, `activity` tiene siete y cada hecho escribe unas 10 filas, 11 con el índice del ranking. El ranking semanal (historia 8.3, sin construir) es el porcentaje de días jugados por Miembro activo (D-E08-06), se lee con un índice propio por autor y día, no se sondea y su puntuación viaja redondeada a múltiplos de 5. No se construye archivo de Actividad en el MVP. **Decidido por el orquestador; pendiente de revisión del responsable de producto (D-E08-01 a D-E08-08 y D-E08-48).** Aprobado por el responsable de producto el 2026-12-31: D-E08-13, D-E08-16, D-E08-17, D-E08-22 y D-E08-23.

**Enmienda de E06** ([AD-96 de `arch-epic-visitar-y-ayudar`](../tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md#invariants-and-decisions)): `visit.made` lleva `{}`, `interaction.help` `{ kind }`, `interaction.gift` `{ itemId, applied }` e `interaction.emote` `{ emoteId }`. `carogotchi.recovered` distingue `by` `owner`, `help` y `gift`, y su autor es quien ha curado. `okr3CrossFamily` cuenta las Ayudas y los Regalos entre Familias; E07 le sumará las Citas.

**Enmienda de E07** ([AD-105 de `arch-epic-amistad-entre-carogotchis`](../tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis.md#invariants-and-decisions)): `interaction.date` lleva `{ points, level }`, el total y los corazones después de la Cita, y `friendship.level_up`, `{ level }`; los dos rellenan `other_carogotchi_id` con el Carogotchi propio. `egg.granted` admite `reason` `friendship`, con `friendshipId`, `milestone`, `ownCarogotchiId` y `otherCarogotchiId` en su `payload`, sin `carogotchi_id` y con el otro dueño como autor, de modo que la pareja de Familias se lee de la propia fila. `okr3CrossFamily` suma ya las Citas entre Familias. La contramétrica de OKR-4 es `counters.okr4TopFamilyPair` `{ topCount, total, alarm }`: cuenta los Huevos de amistad concedidos por pareja no ordenada de Familias, hasta el final de la semana pedida o de la semana 8, lo que ocurra antes, y `alarm` salta si hay 6 o más y una pareja tiene más de la mitad.

| Consulta en `metrics` | Regla de cálculo |
|---|---|
| `okr1ActiveFamilies` | Familias con `care.performed` o `interaction.*` en la semana, entre las Familias con Miembros activos |
| `okr2CareConstancy` | Miembros con `care.performed` en 3 o más `clan_day` de la semana, entre los Miembros activos |
| `okr3CrossFamily` | `interaction.help`, `interaction.gift` e `interaction.date` con Familias distintas, por Miembro activo |
| `okr4FriendshipEggs` | `carogotchi.hatched` con `origin = friendship` hasta el final de la semana pedida o de la semana 8, lo que ocurra antes; en la respuesta, `okr4.friendshipEggsHatched` (E05) |
| `counterMetrics` | Las contramétricas de OKR-1 a OKR-4; la de enfermedad aplica antes `advance` a los Carogotchis de los Miembros activos en la semana y descuenta el tiempo de retirada; no cuenta a quien descansa la semana entera y corta en el inicio del descanso el tramo de quien aún descansa (E05); la de OKR-4 es `okr4TopFamilyPair` (E07) |

### AD-9 – Un solo Día del Clan

- **Binds:** E02, E05, E06, E07, E08
- **Prevents:** rachas y límites que cambian de día a horas distintas.
- **Rule:** El servidor calcula `clan_day` (`YYYY-MM-DD`) con una única función y la constante `CLAN_TIME_ZONE = "Europe/Madrid"`. Cada fila que depende del día guarda ese valor. Ninguna consulta deriva el día con funciones de fecha de SQL. La semana de los OKR empieza el lunes.

**Enmienda de E02** ([«Reglas de tiempo y decaimiento» de `arch-epic-cuidar-un-carogotchi`](../tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md#reglas-de-tiempo-y-decaimiento)): la zona no es una constante del código, sino el campo `timeZone` de `packages/content/src/clan.json` (`Europe/Madrid`). La función es `clanDay(now)`, en `apps/api/src/features/activity/clan-day.ts`.

### AD-10 – Contenido como datos

- **Binds:** E02, E03, E04, E05, E06, E07
- **Prevents:** condiciones por Especie u Objeto repartidas por el código.
- **Rule:** Especies, rareza, origen, tasas, umbrales, Objetos, Límites diarios e hitos viven en `packages/content` como archivos JSON validados con Zod en CI. El código nunca compara con un id concreto de Especie u Objeto. Los ids son estables: se retiran con `retired: true`, nunca se borran ni reutilizan. D1 guarda ids, no copias del contenido. Un cambio de tasas se aplica al tiempo aún no guardado de cada Carogotchi.

### AD-11 – Autorización en un solo sitio y denegada por defecto

- **Binds:** all
- **Prevents:** que una ruta nueva olvide la sesión, el dueño o la Familia (INV-1, INV-7, INV-11).
- **Rule:**
  - `http/policy.ts` contiene la única función `authorise(actor, action, resource)`. Cada ruta declara su `action` al registrarse. El servidor no arranca con una ruta sin política.
  - El actor sale de la sesión. El servidor nunca acepta del cliente el Miembro, la Familia ni el rol que actúan.
  - Una prueba recorre todas las rutas registradas sin sesión, con otro Miembro y con otra Familia.

| Acción | Sin sesión | Miembro | Administrador de Familia | Administrador del Clan |
|---|---|---|---|---|
| Canjear un Código de Familia | Sí | Sí | Sí | Sí |
| Ver nombres y avatares, crear perfil o iniciar sesión en una Familia | Solo con pase de dispositivo vigente | Igual | Igual | Igual |
| Leer Clan, Familias, Muro y Carogotchis | No | Sí | Sí | Sí |
| Cambiar nombre, avatar o PIN propios | No | Sí | Sí | Sí |
| Cuidar o cambiar un Carogotchi | No | Solo los propios | Solo los propios | Solo los propios |
| Hacer una Interacción | No | Sí, sobre los ajenos | Igual | Igual |
| Dar de alta, renombrar, restablecer PIN o retirar | No | No | Miembros activos sin cargo de su Familia | Cualquier otro Miembro activo |
| Ver la lista de Miembros retirados y reactivarlos | No | No | No | Sí |
| Renombrar un Carogotchi ajeno (A-7 del PRD) | No | No | De Miembros de su Familia | Cualquiera |
| Cambiar el nombre del Clan | No | No | No | Sí |
| Crear Familias, emitir, sustituir y anular códigos, designar administradores, leer métricas | No | No | No | Sí |

Renombrar un Carogotchi es moderación de una etiqueta: no toca su estado de juego. Las acciones de administración exigen haber escrito el PIN en los últimos 10 minutos; si no, el servidor devuelve `pin_required`. Un Miembro retirado y sus Carogotchis responden `not_found` a toda acción, también para los administradores; la única excepción es la fila de la lista de retirados.

**Enmienda de E01** ([«Open questions» de `arch-epic-entrar-en-el-clan`](../tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md#open-questions), resuelta por el product owner): retirar a un Miembro ya retirado responde `state_changed` a quien puede gestionarlo y `not_found` a los demás (AD-20).

**Enmienda de E12** ([matriz de permisos de `arch-epic-invitar-con-qr`](../tickets/epic-invitar-con-qr/arch-epic-invitar-con-qr/arch-epic-invitar-con-qr.md#matriz-de-permisos)): un Administrador de Familia crea, ve y anula invitaciones para unirse a **su** Familia, y el Administrador del Clan, las de todas; solo el Administrador del Clan crea, ve y anula las que crean una Familia y cambia el nombre de una Familia. Comprobar una invitación y crear una Familia con ella están abiertas a cualquiera: las autoriza el secreto. Los **códigos** no cambian de manos. **Decidido por el responsable de producto el 2027-01-01 (PQ-E12-1, D-E12-02 y PQ-E12-5).**

### AD-12 – Código de Familia y pase de dispositivo

- **Binds:** E01, E09
- **Prevents:** que la excepción de INV-1 permita enumerar Familias o sobreviva a un código anulado.
- **Rule:**
  - El código tiene 10 caracteres aleatorios del alfabeto Base32 de Crockford (50 bits), en dos grupos de 5 separados por un guion. El servidor ignora mayúsculas, espacios y guion.
  - Cada Familia tiene como máximo un código vigente. Solo el Administrador del Clan maneja códigos, con dos operaciones. **Emitir otro** sustituye el código y conserva los pases ya concedidos. **Anular** invalida el código y todos los pases de esa Familia. Un pase anulado se marca como anulado, no se borra: no da acceso a nada, pero el dispositivo se sigue reconociendo.
  - D1 guarda solo `HMAC-SHA-256(AUTH_PEPPER, "code:v1:" + código)`. El código completo se muestra y se copia una vez, al emitirlo.
  - Canjear un código válido crea un pase de dispositivo: un token aleatorio de 256 bits en la cookie `__Host-device`. Caduca a los 180 días sin uso. El pase solo permite ver nombres y avatares de esa Familia, crear un perfil e iniciar sesión.
  - Si se canjea un código nuevo en un dispositivo que presenta la cookie de un pase anulado, el pase nuevo hereda su historial de dispositivo compartido (AD-14). Así, una tableta compartida conserva la sesión corta y no pasa a tener la larga de un dispositivo personal.
  - Anular un código no cierra las sesiones abiertas; el Administrador del Clan puede cerrarlas aparte.
  - Retirar a un Miembro no invalida el código que conoce ni el pase de su dispositivo. Con cualquiera de los dos puede crear un perfil nuevo. Emitir otro código no basta, porque conserva los pases: hay que **anular** y emitir uno nuevo.
  - La retirada no anula nada por su cuenta, porque obligaría a toda la Familia a volver a escribir un código. Si retira el Administrador del Clan, la web le ofrece a continuación «Anular» y emitir otro. Si retira un Administrador de Familia, la web le pide que avise al Administrador del Clan. La lista de retirados indica en cada fila si la Familia ha anulado su código desde esa retirada (`codeAnnulledSince`).
  - La lista previa a la sesión contiene id, nombre y avatar de los Miembros activos. No contiene rol, estado de bloqueo ni última conexión.
  - Código inexistente y código anulado devuelven el mismo error, `family_code_invalid`, sin distinción, para no confirmar que un código llegó a existir.
  - Una Familia admite 12 Miembros activos como máximo, con nombres visibles distintos. La clave única del nombre, limitada a los Miembros activos, evita perfiles dobles si se repite un alta. Con la Familia llena, el servidor devuelve `family_full`; con el nombre en uso, `name_taken`. Un nombre retirado queda libre.

**Enmienda de E12** ([AD-130 a AD-134 de `arch-epic-invitar-con-qr`](../tickets/epic-invitar-con-qr/arch-epic-invitar-con-qr/arch-epic-invitar-con-qr.md#invariants-and-decisions)): además del código, una **invitación** da un pase igual que el suyo. Lleva un secreto propio, del que D1 guarda solo el HMAC; cuelga del código vigente y cae con él y con el cargo de quien la creó; vale 7 días y 20 dispositivos, con una viva por Familia. Otra, de un uso y 3 días, crea una Familia con su código y su Administrador en un solo lote. El Clan admite 20 Familias. Toda invitación que no vale responde `family_code_invalid`. **Plazos, usos y tope decididos por el responsable de producto el 2027-01-01 (PQ-E12-2, PQ-E12-3 y PQ-E12-6); lo demás, por el orquestador, pendiente de su revisión (D-E12-06 a D-E12-17).**

### AD-13 – PIN de 4 dígitos con bloqueo progresivo

- **Binds:** E01
- **Prevents:** adivinar un PIN en línea y recuperar los PIN de una copia robada de la base de datos.
- **Rule:**
  - El PIN tiene 4 dígitos. El servidor rechaza exactamente estos PIN débiles: el mismo dígito cuatro veces; cuatro dígitos que suben o bajan de uno en uno, donde 9→0 y 0→9 también son pasos; cualquier valor de 1900 a 2099; y `1212`, `1122`, `2580`, `0852`, `1313`, `6969` y `1004`. Ningún otro lo es. Al elegir o cambiar uno responde entonces `pin_too_weak`, sin detalles. No cuenta como fallo. Un PIN temporal que emite el sistema nunca es débil. La regla es una sola función pura de `packages/contracts`, que usan la web y el servidor, sin otra copia de la lista; decide el servidor.
  - D1 guarda `HMAC-SHA-256(AUTH_PEPPER, "pin:v1:" + memberId + salt + PIN)` con un `salt` aleatorio de 128 bits por Miembro. El servidor compara en tiempo constante.
  - `AUTH_PEPPER` es un secreto aleatorio de 256 bits. Vive en los secretos del Worker y en el gestor de contraseñas de quien mantiene el juego, nunca en D1, en el repositorio ni en las copias.
  - Antes de comprobar el PIN, el servidor suma un intento con un `UPDATE ... RETURNING` atómico que solo actúa si no hay espera ni bloqueo. Sin fila devuelta, responde `pin_locked` y no suma nada ni evalúa el PIN: un PIN correcto recibe la misma respuesta que uno erróneo. Un acierto pone el contador a cero.
  - Un id de perfil inexistente, retirado o de otra Familia que la del pase devuelve el mismo `not_found`, sin sumar intentos.
  - Escribir el PIN dentro de una sesión, para administrar o cambiarlo, usa un contador propio de esa sesión. Al quinto fallo seguido, la sesión se cierra.
  - Restablecer un PIN genera uno temporal que el administrador ve una vez y comunica en persona. También cierra las sesiones del Miembro. El PIN temporal solo permite elegir uno nuevo. Un alta hecha por un administrador y una reactivación (AD-20) funcionan igual.

| Control | Umbral | Efecto |
|---|---|---|
| Por perfil | 5 fallos seguidos | Espera de 15 minutos |
| Por perfil | Fallos 6 a 9 | Espera de 60 minutos tras cada uno |
| Por perfil | 10 fallos seguidos | Bloqueado hasta que un administrador restablezca el PIN |
| Administrador del Clan | Desde 10 fallos seguidos | Espera de 24 horas tras cada uno, sin bloqueo definitivo |
| Por IP | 60 peticiones cada 60 s por cliente, con un solo contador para canje de código e inicio de sesión | `rate_limited`; contador aproximado de Cloudflare, sin guardar la IP |

El cliente del límite por IP es la dirección IPv4 completa o el prefijo /64 de una IPv6; una IPv4 escrita como IPv6 cuenta como IPv4. La dirección es la que entrega el proveedor (en Cloudflare, `CF-Connecting-IP`): nunca se usan cabeceras de reenvío. Cada entorno declara su propio limitador. Si el limitador falla, la petición responde `internal` 500 y no sigue.

En Workers Free el enlace funciona, pero cuenta de forma aproximada: medido en `preview` el 2026-12-26 desde un cliente, dejó pasar 90 peticiones seguidas y solo empezó a rechazar con ráfagas en paralelo (46 respuestas 429 de 240 con 12 a la vez y después, solo por IPv4, 78 de 120 con 8 a la vez), así que los 60 cada 60 s no son un techo exacto y quien acota la adivinación de un PIN es el bloqueo por perfil.

**Respuestas de entrada con PIN.** La web decide por `code` y `details`, nunca por el texto ni por el estado HTTP.

| Situación | `code` | `details` |
|---|---|---|
| PIN erróneo, sin espera todavía | `pin_incorrect` 401 | Ninguno, salvo `{ "attemptsLeft": 2 \| 1 }` al entrar cuando faltan 2 intentos o 1 para la espera |
| En espera, incluido el fallo que la inicia | `pin_locked` 423 | `{ "reason": "wait", "retryAfterSeconds": n }` |
| Bloqueado hasta un restablecimiento, incluido el fallo que lo causa | `pin_locked` 423 | `{ "reason": "reset", "resetBy": "family" \| "clan" }` |
| Límite por IP | `rate_limited` 429 | `{ "retryAfterSeconds": 60 }`; se comprueba antes que nada y no menciona perfil |

- `attemptsLeft` va solo en la respuesta de `session.login` a un PIN erróneo ya contado en la reserva: vale 2 tras el tercer fallo seguido y 1 tras el cuarto, calculado con el contador que devuelve la reserva. Tras los dos primeros no va. Desde el quinto, cada fallo inicia ya una espera o un bloqueo y responde `pin_locked`, así que no queda nada que avisar, tampoco al terminar una espera. No va nunca durante una espera o un bloqueo (`pin_locked`), con un perfil inexistente, retirado o de otra Familia (`not_found`), en el PIN escrito dentro de una sesión, ni en ninguna otra respuesta, incluido el `pin_incorrect` de un PIN cambiado mientras se abría la sesión. Revela a quien tenga un pase válido de la Familia y envíe un PIN erróneo si ese perfil acumula exactamente tres o cuatro fallos seguidos, sumados los de todos los dispositivos y personas, y, comparando respuestas en el tiempo, si alguien entró bien entre medias; no revela el rol, ni quién falló ni cuándo.
- `resetBy` vale `clan` si el perfil es de un administrador, para que la web indique a quién pedir ayuda. Es `family` en los demás.
- No hay consulta del estado de bloqueo. El cliente conoce la espera que queda solo por la respuesta a un intento; un intento hecho durante el bloqueo no cuenta. Al abrir la pantalla de PIN, la web muestra el teclado normal.

- **Why:** con 10 000 combinaciones, ninguna función de derivación lenta resiste a quien tenga la base de datos y el pepper, y el plan gratuito limita la CPU a 10 ms. Protegen el secreto fuera de la base de datos y el bloqueo en línea: 10 intentos sobre 10 000 dan un 0,1 % con un PIN al azar. Un PIN elegido por una persona es más fácil de acertar. El Administrador del Clan no tiene a nadie por encima, así que un bloqueo definitivo dejaría que un niño lo expulsara. No hay contador por dispositivo: canjear de nuevo el código lo pondría a cero.

**Enmienda de E01** ([AD-23 de `arch-epic-entrar-en-el-clan`](../tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md#ad-23--la-reserva-de-un-intento-de-pin-es-la-única-escritura-fuera-de-commitbatch)): el `UPDATE ... RETURNING` de la reserva no pasa por `commitBatch`; es la única excepción a AD-5.

**Enmienda de E08** ([AD-111 de `arch-epic-vida-del-clan`](../tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#invariants-and-decisions)): `AUTH_PEPPER` firma además el cursor del Muro: `nextCursor` es `{id}.{firma}`, con los primeros 128 bits de `HMAC-SHA-256(AUTH_PEPPER, "cursor:v1:" + id)` en base64url, 96 caracteres como mucho. Llega por `AppConfig`, sin secreto nuevo. El servidor comprueba la firma en tiempo constante antes de leer nada: un texto que él no ha dado es `validation_failed`, sea cual sea. El cursor no caduca, no es de ningún Miembro ni segmento y no se registra. **Decidido por el orquestador; pendiente de revisión del responsable de producto (D-E08-48).**

### AD-14 – Sesiones opacas y dispositivo compartido

- **Binds:** E01, E09, E10
- **Prevents:** que un niño siga jugando con el perfil de otro o que un rol retirado conserve acceso.
- **Rule:**
  - La sesión es un token aleatorio de 256 bits en la cookie `__Host-session` con `HttpOnly`, `Secure`, `SameSite=Strict` y `Path=/`. D1 guarda su SHA-256. La web nunca guarda tokens en `localStorage`.
  - El servidor lee de D1 el rol y el estado del Miembro en cada petición.
  - En una acción que exige sesión, `unauthenticated` lleva `details` `{reason: "expired"}` solo si la sesión presentada existe, su Miembro sigue activo y ha superado uno de sus límites de vida. En cualquier otro caso no lleva `details`: sin sesión, token desconocido, o sesión cerrada por cambio de rol, cierre de sesiones de la Familia, restablecimiento de PIN, quinto fallo dentro de la sesión, salida o una entrada posterior. No es un oráculo: solo puede recibirlo quien tiene la cookie de esa sesión, que con él sabe que la sesión sigue existiendo, que su Miembro está activo y que ha pasado algún límite y, al repetir la petición, cuándo se borra o se retira al Miembro. Una sesión caducada que la limpieza ya borró no se distingue.
  - En un dispositivo personal, la sesión caduca a los 90 días sin uso y a los 365 de crearse.
  - Un dispositivo es compartido cuando 2 o más Miembros han entrado con su pase en los últimos 30 días. En él, la sesión caduca a los 30 minutos sin uso, también la ya abierta. Un pase que sustituye en el mismo dispositivo a uno anulado o liberado hereda ese historial (AD-12).
  - Solo renuevan la sesión los comandos y la navegación del Miembro. Los refrescos automáticos llevan la cabecera `X-Refresh: auto` y no la renuevan.
  - Un navegador tiene una sola sesión. Entrar con otro perfil cierra la anterior. «Salir» borra la sesión y conserva el pase. «Otra familia» borra la sesión y marca el pase como liberado, sin borrarlo: no da acceso a nada, pero el siguiente pase canjeado en ese dispositivo hereda su historial, como con los anulados.
  - Restablecer el PIN, cambiar el rol, retirar o reactivar al Miembro borra todas sus sesiones en el mismo lote. Iniciar sesión incluye una guarda de Miembro activo, para que una entrada simultánea a la retirada no deje una sesión viva. Cambiar el PIN propio conserva solo la actual.
  - El servidor rechaza todo `POST` cuya cabecera `Origin` no sea la propia.

**Enmienda de E01** ([AD-24 de `arch-epic-entrar-en-el-clan`](../tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md#ad-24--el-dispositivo-compartido-se-mide-desde-el-último-uso-de-la-sesión)): los 30 días de un dispositivo compartido se cuentan desde el último uso de la sesión, no desde el instante actual.

**Enmienda de E01, confirmada por el product owner:** WebKit descarta las cookies `__Host-` sobre `http://localhost` sin TLS y se acepta; el desarrollo local y las pruebas automáticas en navegador usan Chromium o Firefox y Safari se comprueba en `preview`.

### AD-15 – Arranque y rescate por el operador

- **Binds:** E01
- **Prevents:** un registro abierto del primer administrador o un Clan sin nadie que pueda entrar.
- **Rule:**
  - `POST /api/operator/bootstrap` crea el Clan, la primera Familia, su código y el Administrador del Clan con PIN temporal. Solo funciona si no existe un Clan.
  - El operador da el nombre del Clan en esa llamada (`clanName`, obligatorio). El juego no lleva ningún nombre de Clan ni de Familia integrado.
  - `POST /api/operator/reset-clan-admin` restablece el PIN del Administrador del Clan.
  - Ambas rutas exigen el secreto `OPERATOR_TOKEN` (256 bits) y devuelven 404 si no está configurado. Quien mantiene el juego lo configura para la operación y lo borra al terminar.
  - El primer Administrador de cada Familia crea su perfil con el código como Miembro. Después, el Administrador del Clan lo designa (A-14 del PRD).
- **Why:** un perfil de administrador sin PIN esperando dueño podría reclamarlo cualquiera que tenga el código.

**Enmienda de E01, confirmada por el product owner** ([A-E01-12 de `arch-epic-entrar-en-el-clan`](../tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md#assumptions)): `reset-clan-admin` puede emitir además un Código de Familia (`issueFamilyCode`), como excepción de emergencia a AD-12.

### AD-16 – Datos personales mínimos también en registros

- **Binds:** all
- **Prevents:** que la IP, el nombre o el PIN lleguen a D1, a los registros o a las pruebas (INV-6).
- **Rule:**
  - D1 guarda del Miembro nombre visible, avatar predefinido, rol, estado y credenciales. No guarda edad, correo, IP ni `User-Agent`.
  - El Worker desactiva los registros automáticos de invocación y emite los suyos: id de petición, ruta sin parámetros, estado, duración y código de error. Nunca registra cuerpos, cookies, nombres, PIN ni códigos.
  - La base de datos de producción se crea con jurisdicción `eu`. Las pruebas y la previsualización usan solo datos inventados.
  - Los nombres de Miembro y de Carogotchi tienen de 1 a 12 caracteres y los de Clan y de Familia, de 1 a 24: letras, números, espacio, guion y apóstrofo. La web los pinta siempre como texto.
  - Un Miembro retirado cambia de estado y su fila permanece, con nombre y avatar, para conservar las referencias de Actividad y poder reactivarlo. Sus credenciales se borran (AD-20).

**Enmienda de E12** ([AD-131, AD-136 y AD-139 de `arch-epic-invitar-con-qr`](../tickets/epic-invitar-con-qr/arch-epic-invitar-con-qr/arch-epic-invitar-con-qr.md#invariants-and-decisions)): el secreto de una invitación viaja solo detrás de `#` y en el cuerpo de un `POST`; la web lo quita de la dirección antes de pedir nada y lo tiene solo en memoria. El registro de seguridad suma `invitation_created`, `invitation_used`, `invitation_annulled` y `family_renamed`, sin columnas nuevas. **Decidido por el orquestador; pendiente de revisión del responsable de producto (D-E12-07 y D-E12-20).**

### AD-17 – Preact y sprites con CSS, sin motor de juego

- **Binds:** E01, E02, E03, E04, E05, E06, E07, E08, E09
- **Prevents:** dos sistemas de interfaz, uno para formularios y otro para la escena.
- **Rule:** La web es una aplicación de una página con Preact y TypeScript. La escena son elementos del DOM con hojas de sprites PNG, animadas con CSS `steps()`, escala entera e `image-rendering: pixelated`. Un componente `Sprite` lee el formato fijado en [DESIGN.md](../ux-system-caromagotchi/DESIGN.md#sprites-de-carogotchi) y es el único que anima. No hay motor de juego, `<canvas>`, librería de componentes ni almacén global: cada pantalla usa el cliente de API compartido.
- **Why:** se ve una sola mascota animada, o dos en una Cita. La base compilada con Preact y `preact-iso` ocupó 7,7 kB comprimidos en la prueba. React no aporta nada que falte aquí; Svelte añade un lenguaje y un compilador propios; sin framework, los formularios de E01 y las listas de E08 cuestan más de mantener.

**Enmienda de E03** ([AD-50 a AD-56 de `arch-epic-escena-pixel-art`](../tickets/epic-escena-pixel-art/arch-epic-escena-pixel-art/arch-epic-escena-pixel-art.md#invariants-and-decisions)): las hojas PNG no se dibujan a mano. La fuente son mapas de píxeles en texto bajo `apps/web/art/`; un generador determinista (`pnpm art:build`) produce las hojas, `manifest.ts` y `sprites.css`, que se confirman en git, y `pnpm art:check` falla en CI si no coinciden con su fuente o incumplen las reglas de dibujo. Cada Especie es un cuerpo base por etapa y los fotogramas se componen con piezas compartidas. **Decidido por el orquestador; pendiente de revisión del responsable de producto (D-E03-01 y D-E03-03).**

### AD-18 – Costuras para instalar y para jugar en directo

- **Binds:** E01, E02, E07, E09, E10
- **Prevents:** que E09 o E10 obliguen a cambiar el modelo de datos.
- **Rule:**
  - D1 sigue siendo la autoridad en E10. Un Durable Object solo difunde avisos después de confirmar el lote y nunca guarda estado de juego.
  - `commitBatch` devuelve los hechos confirmados con su `seq`. E10 los publica desde ese único punto.
  - Toda respuesta con un Carogotchi incluye `version` y `serverNow`. La web descarta una versión más antigua que la mostrada.
  - La web refresca al recuperar el foco y, con la pestaña visible, cada 60 segundos como máximo. E10 sustituye ese refresco por avisos.
  - El MVP usa un solo origen, rutas estables, archivos con hash y cookies persistentes. No registra un service worker hasta E09, que podrá guardar en caché la aplicación, nunca las respuestas de `/api`.
  - **Costura solo para E09:** en iOS, la aplicación instalada guarda sus datos aparte de Safari y arranca sin sesión y sin pase de dispositivo. Su primera apertura pide Código de Familia, perfil y PIN. Quien ya no tenga el código se lo pide al Administrador del Clan, que puede emitir otro sin invalidar pases. E09 lo comprueba en un dispositivo real; ninguna épica del MVP hace nada por ello.

**Enmienda de E09** ([AD-82 a AD-85 de `arch-epic-caromagotchi-instalable`](../tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md#invariants-and-decisions)): el service worker guarda solo el armazón (la lista de precarga y los archivos con hash); nunca intercepta ni guarda `/api/*` ni una petición que no sea `GET`, y nunca repite un `POST`. La web busca una versión nueva cada vez que vuelve a ser visible y se recarga sola al volver a Casa sin nada en curso y con el servidor al alcance, porque una aplicación instalada puede pasar semanas abierta y AD-19 solo garantiza un despliegue de compatibilidad. Un despliegue con `SW_DISABLED` retira el service worker de todos los dispositivos.

**Enmienda de E10, en borrador** ([AD-120 a AD-129 de `arch-epic-juntos-en-directo`](../tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/arch-epic-juntos-en-directo.md#invariants-and-decisions)): el diseño de E10 está decidido solo a nivel de decisión y lo confirma o corrige su spike 10.1. Lo que ya fija: una sala por clan que solo difunde, conexión por una ruta con política, avisos con ids y sin nombres ni estadísticas publicados después de confirmar el lote, cierre de la conexión al revocar una sesión y renovación cada 30 minutos, y presencia que nunca se guarda ni se registra. La presencia de una Familia está apagada hasta que su Administrador la enciende, y quien no se ve como conectado no provoca avisos a los demás. **Decidido por el orquestador; pendiente de revisión del responsable de producto (D-E10-01 a D-E10-07; riesgo R-E10-01, datos de menores).**

**Enmienda de E06** ([AD-95 de `arch-epic-visitar-y-ayudar`](../tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md#invariants-and-decisions)): el resumen de un Carogotchi ajeno en las listas (`Mini`) lleva `version` y ni estadísticas, ni medidores, ni acciones.

**Enmienda de E07** ([AD-102 de `arch-epic-amistad-entre-carogotchis`](../tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis.md#invariants-and-decisions)): una respuesta puede llevar dos Carogotchis, como la de una Cita (`carogotchi`, el visitado, y `own`, el propio), cada uno con su `version`. La web aplica a cada uno por separado la regla de no enseñar una versión más antigua.

### AD-19 – Migraciones que solo añaden

- **Binds:** all
- **Prevents:** que un despliegue rompa la versión anterior o una pestaña abierta.
- **Rule:** Las migraciones son archivos SQL numerados que `wrangler d1 migrations` aplica antes de desplegar el Worker. Una migración añade tablas, columnas o índices. Eliminar o renombrar exige dos despliegues: primero el código deja de usarlo, después se elimina. Los contratos de `/api` siguen la misma regla. Dos épicas no comparten número de migración: el segundo en fusionarse renumera el suyo.

**Enmienda de E02:** una prueba del repositorio exige que las migraciones se llamen `NNNN_nombre.sql` y vayan numeradas sin huecos. Por eso una migración toma el siguiente número libre en el momento de fusionarse y los números que citan los diseños de épica son orientativos. Un archivo específico de SQLite (AD-22) lleva el sufijo `_sqlite` en el nombre y un comentario en su primera línea.

### AD-20 – Retirada reversible y congelación

- **Binds:** E01, E02, E04, E05, E06, E07, E08, E10
- **Prevents:** que cada épica congele, oculte o restaure a su manera o que un Miembro reactivado encuentre enfermo a su Carogotchi.
- **Rule – retirar** (`POST /api/members/{id}/retire`). Un solo lote:
  1. Abre un periodo en `member_retirements` con `retired_at`, el instante de la petición, y pasa el Miembro a `retired`. Una clave única impide dos periodos abiertos.
  2. Aplica `advance` hasta `retired_at` a cada Carogotchi suyo y guarda el estado y sus transiciones en Actividad.
  3. Borra sus sesiones y su PIN. Los pases de dispositivo no cambian (AD-12).
- **Rule – mientras está retirado:**
  - El instante efectivo de sus Carogotchis es `min(now, retired_at)`. Como el estado ya está avanzado hasta ahí, `advance` no cambia nada, sea cual sea el momento de la lectura.
  - El Miembro y sus Carogotchis no aparecen en perfiles, Clan, Familia, Visitas, «Necesitan ayuda», Carodex de Familia, ranking ni recuento de Miembros activos. El filtro vive en las consultas públicas de `clan` y `care`; ninguna épica escribe el suyo.
  - Todo comando de juego incluye una guarda: el Miembro que actúa y los dueños de los Carogotchis afectados siguen activos. Si falla, la relectura devuelve `unauthenticated` al retirado y `not_found` a los demás.
  - Las filas de Actividad no cambian. El Muro y los OKR las leen y resuelven su nombre y avatar. El Muro marca como no visitable la entrada de un Carogotchi oculto.
- **Rule – reactivar** (`POST /api/members/{id}/reactivate`, solo el Administrador del Clan). Un solo lote:
  1. Comprueba con guardas que el Miembro está retirado, que la Familia tiene menos de 12 activos y que el nombre está libre.
  2. Cierra el periodo con `reactivated_at` y pasa el Miembro a `active`, en la misma Familia y con el mismo rol.
  3. Calcula `Δ = reactivated_at − retired_at`, con 0 como mínimo, y aplica `rebase` a cada Carogotchi: suma `Δ` a `last_updated_at` y a cualquier otro instante de su estado. Incrementa `version`.
  4. Genera un PIN temporal, con el contador a cero, y lo devuelve una sola vez. El PIN anterior no vuelve a valer.

| Elemento congelado | Regla más simple |
|---|---|
| Estadísticas, sueño y etapa | `rebase`: conservan los minutos ya acumulados y los segundos sobrantes. No hay transiciones con fecha dentro de la retirada |
| Racha | El último día contado se desplaza los `clan_day` que hay entre la retirada y la reactivación. Ni se rompe ni crece |
| Límite diario | No se toca. El uso va por `clan_day`: el mismo día sigue gastado y otro día empieza de cero |
| Huevos pendientes en `grants` | Siguen pendientes y sin caducar. Se entregan tras la reactivación, si hay sitio |
| Eclosión o evolución lista | Sigue lista hasta que el dueño la confirme |
| Amistad | Conserva nivel e hitos; no baja con el tiempo ni avanza, porque no hay Interacciones. Queda oculta también al otro dueño. Un plazo entre hitos que defina E07 no se desplaza |
| Objetos y Carodex | Se conservan sin cambios |

| Conflicto al reactivar | Respuesta |
|---|---|
| Familia con 12 activos | `family_full`. No se guarda nada; antes hay que retirar a otro. No hay excepción al tope |
| Nombre en uso | `name_taken`. El comando admite un `displayName` opcional para reactivar con otro nombre |
| Ya activo o ya retirado | `state_changed` |

- **Why:** con `last_updated_at + Δ`, el tiempo pendiente al reactivar es el mismo que había al retirar, menos de un minuto. Así `advance` sigue siendo la única regla de tiempo y no necesita conocer las retiradas (INV-9). Guardar las transiciones al retirar evita que cambien de fecha después. Un PIN temporal cuesta lo mismo que un alta y deja sin valor un PIN que otros pudieran conocer.
- **Reparto:** E01 crea los dos comandos, los periodos y las guardas. E02 añade al lote los pasos de `care` y E05 el de la racha, con sentencias que construye cada módulo dueño.

**Enmienda de E02** ([AD-47 de `arch-epic-cuidar-un-carogotchi`](../tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md#ad-47--retirada-y-reactivación)): nada evita una retirada. El tercer intento, o un Carogotchi que no se puede leer o avanzar, retira al Miembro sin el paso 2 de «retirar». Por eso la congelación no depende de ese paso: todo comando de juego exige `memberActive` del dueño (`versionIs` del Carogotchi solo no basta), ninguna consulta pública resuelve los Carogotchis de un retirado y, al reactivar, cada uno avanza hasta `retired_at` antes del `rebase` del paso 3, guardando las transiciones que faltaran. Decidido por el orquestador; pendiente de revisión del responsable de producto (D-E02-27 y D-E02-28).

**Enmienda de E05** ([AD-70 y AD-71 de `arch-epic-coleccion-y-carodex`](../tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md#invariants-and-decisions)): el descanso de un Carogotchi reutiliza esta congelación. Mientras descansa, su instante efectivo es `rested_at`; al volver a casa se le aplica `rebase` con el tiempo descansado. La reactivación de un Miembro desplaza también `rested_at`, para que el desplazamiento total sea exactamente el tiempo congelado. La retirada no avanza ni escribe a quien descansa. Las consultas públicas de `care` excluyen a quien descansa igual que a los de un retirado: para todo Miembro que no sea su dueño, administradores incluidos, responde `not_found`; la única señal de él es que su Especie cuenta en el Carodex de Familia (D-E05-61).

**Enmienda de E01** ([«Open questions» de `arch-epic-entrar-en-el-clan`](../tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md#open-questions), resuelta por el product owner): «ya retirado» responde `state_changed` solo a quien puede gestionar al Miembro; los demás reciben `not_found`.

**Enmienda de E06** ([AD-95 y AD-98 de `arch-epic-visitar-y-ayudar`](../tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md#invariants-and-decisions)): `care` expone `listClanCarogotchis`, con los filtros de retirados y de quien descansa, y todo comando que actúa sobre el Carogotchi de otro exige en su lote `memberActive` del dueño.

**Enmienda de E08** ([AD-110 y AD-117 de `arch-epic-vida-del-clan`](../tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#invariants-and-decisions)): el Muro nombra además hechos pasados de quien ya no se ve: `clan` expone `describeMembers`, con los retirados, y `care`, `readWallCarogotchis`, sin filtro de visibilidad y de uso exclusivo del Muro, que solo da id, nombre, Especie y etapa. La visibilidad (`visitable` y «ha enfermado») sigue saliendo de `listClanCarogotchis`. `features/wall` compone e importa `activity`, `care`, `clan`, `grants` y `usage`, y ningún módulo lo importa; `activity` no importa ninguno. Aprobado por el responsable de producto el 2026-12-31 (D-E08-09 y D-E08-10).

### AD-21 – AWS como alojamiento de reserva

- **Binds:** E01, E09, E10
- **Prevents:** improvisar un proveedor cuando Cloudflare deje de servir o mantener dos despliegues a la vez.
- **Rule:**
  - La reserva es, en `eu-central-1`: CloudFront con plan Free, S3 para los archivos estáticos, una función Lambda con Hono para `/api/*`, Aurora DSQL como almacén y Parameter Store para los secretos. No se crea nada en AWS hasta que el product owner active el cambio.
  - El producto y los contratos de `/api` no cambian. Solo cambia `platform/` y la traducción de las migraciones.
  - El product owner decide el cambio. Quien mantiene el juego le presenta el motivo, el coste previsto y la pérdida de datos esperada.
  - Antes de decidirlo por un límite o por coste se compara con Workers Paid (5 USD al mes), que no exige migrar.
- **Why:** es la opción de AWS que conserva SQL y transacciones, cuesta 0 € en la estimación y no tiene servidores que mantener. Opciones, coste y fuentes, en el [registro de decisión](./decision-record-hosting-caromagotchi.md).

| Motivo para pasar a AWS | Señal concreta |
|---|---|
| Límite gratuito agotado | El juego se para por un límite 2 días o más en un mes, simplificar la ruta no lo resuelve y Workers Paid rompe OKR-5 |
| Cambio de precio o condiciones | El coste mensual previsto en Cloudflare pasa de 5 € |
| Cuenta | Suspendida o inaccesible más de 24 horas y sin fecha de solución |
| Capacidad retirada o ausente | D1, la jurisdicción `eu` o los Durable Objects que necesita E10 dejan de estar disponibles en un plan admisible |

Un corte puntual de Cloudflare no es motivo: migrar tarda más que casi cualquier corte.

**Nota de E01** ([AD-23 de `arch-epic-entrar-en-el-clan`](../tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md#ad-23--la-reserva-de-un-intento-de-pin-es-la-única-escritura-fuera-de-commitbatch)): `RETURNING` en DSQL sigue sin verificar. Si falta, la reserva del intento de PIN pasa a una transacción con `SELECT ... FOR UPDATE`.

### AD-22 – Portabilidad entre plataformas

- **Binds:** all
- **Prevents:** que pasar a la reserva obligue a tocar reglas, contratos o pantallas.
- **Rule:**
  - **Adaptadores:** solo `apps/api/src/platform/cloudflare/` importa API o tipos de Cloudflare (`D1Database`, limitador, `ExecutionContext`, `cloudflare:*`). También pueden hacerlo la configuración de compilación y las pruebas. Una regla de Biome lo comprueba en CI.
  - **Tipos:** ningún tipo de plataforma aparece en `packages/*`, `http`, `features` ni `store`. Esos módulos usan solo API web estándar, incluida Web Crypto.
  - **Almacén:** `features` solo conoce `query(sql, params)` y `commitBatch({ guards, statements })`. Las guardas tienen nombre y datos (`versionIs`, `memberActive`, `countBelow` con su fila ancla), no SQL libre. El adaptador traduce los parámetros `?` y convierte la guarda fallida, la clave única y el conflicto de serialización en un único error reintentable.
  - **Configuración:** `platform` construye una sola vez un objeto `AppConfig` validado con Zod, con los secretos y `PUBLIC_ORIGIN`. Nadie más lee `env` ni `process.env`. La comprobación de `Origin` (AD-14) usa `PUBLIC_ORIGIN`, no la cabecera `Host`.
  - **Límite por IP:** `http` llama a una interfaz `RateLimiter`. La web trata también como `rate_limited` un 403 o un 429 de `/api` sin el envoltorio de error, porque puede venir del borde.
  - **Peticiones:** todo `POST` sale del cliente de API compartido de la web, único punto donde añadir una cabecera que exija el proveedor.
  - **SQL:** se escribe en el subconjunto portable de la tabla siguiente.

| Se evita o se aísla | En su lugar |
|---|---|
| `INSERT OR IGNORE`, `INSERT OR REPLACE` | `INSERT ... ON CONFLICT` |
| `rowid`, `AUTOINCREMENT`, `last_insert_rowid()` | UUID del servidor. `activity.seq` lo asigna solo el adaptador |
| `strftime`, `datetime`, `unixepoch` | Instantes y `clan_day` calculados en el servidor (AD-9) |
| Funciones JSON en SQL | Columna propia para todo dato que se filtra o agrupa; el resto se lee en código |
| Tipado flexible | Tablas `STRICT`; los instantes usan `INTEGER` de 64 bits, que pasa a `BIGINT` |
| `COLLATE NOCASE`, `LIKE` sin distinguir mayúsculas | Columna normalizada por el servidor |
| `SET col = col + 1` dentro de `ON CONFLICT … DO UPDATE` | Columna calificada con su tabla (`SET count = daily_usage.count + 1`): sin calificar es ambigua en PostgreSQL |
| `PRAGMA`, tablas virtuales, FTS, `ATTACH`, tablas temporales | No se usan; las tablas virtuales impiden además exportar D1 |
| `GROUP BY` con columnas sin agrupar | Agregados explícitos |
| Disparadores | Solo los de `activity` (AD-8), en un archivo de migración propio marcado como específico de SQLite |
| Migraciones que mezclan estructura y datos | Un archivo para cada cosa; sentencias de estructura independientes |

- **Why:** DSQL usa aislamiento por instantánea y rechaza un conflicto solo si dos transacciones tocan la misma fila. D1 ejecuta los lotes de uno en uno y oculta ese problema. Las guardas con nombre y las filas ancla evitan descubrirlo al migrar.

**Riesgos residuales de acceso y membresía**

| Riesgo | Mitigación | Lo que queda |
|---|---|---|
| Un Miembro retirado conserva el código o un pase y crea otro perfil | La web ofrece anular al retirar; la lista de retirados muestra si está pendiente; el perfil nuevo no tiene cargo y se ve en «Mi Familia» | Sigue abierto hasta que el Administrador del Clan anule. Si retira un Administrador de Familia, depende de que avise. Alguien de la Familia puede pasarle el código nuevo |
| Quien tenga pase puede bloquear perfiles con fallos a propósito | Restablecimiento por un administrador; el Administrador del Clan solo espera | Molestia posible dentro de la Familia; se corta anulando |
| Quien tenga pase puede acertar un PIN elegido por una persona | `pin_too_weak`, 10 intentos como máximo antes del bloqueo | Un PIN de 4 dígitos observado o adivinado da acceso al perfil |
| El bloqueo revela quién administra: `resetBy` o la espera de 24 horas | Exige pase y 10 fallos seguidos | Se acepta: no abre ninguna acción |
| El administrador que ve un PIN temporal puede usarlo antes que su dueño | Se muestra una vez y se comunica en persona; el dueño nota que no le vale | Se confía en los administradores |
| Anular no cierra las sesiones abiertas | Retirar sí cierra las del retirado; las demás se cierran aparte | Un perfil creado antes de anular conserva su sesión hasta que lo retiren o se la cierren |

## Consistency conventions

| Concern | Convention |
|---|---|
| Idioma | Código, tablas, rutas y tipos en inglés; textos de interfaz en español, en `apps/web` |
| Términos | Familia `family`, Miembro `member`, Código de Familia `family_code`, Día del Clan `clan_day`, Objeto `item`, Especie `species`, Huevo `egg`, Ayuda `help`, Regalo `gift`, Cita `date`, Amistad `friendship`, Muro `wall`. `Carogotchi` y `Carodex` no se traducen |
| Valores fijos | Miembro `active`, `retired`. Etapas `egg`, `baby`, `adult`. Bienestar `well`, `sad`, `sick`. Roles `member`, `family_admin`, `clan_admin`. Origen `normal`, `friendship` |
| Nombres | Tablas y columnas `snake_case`, tablas en plural salvo `activity` y `batch_guard`; JSON y TypeScript `camelCase`; archivos `kebab-case` |
| Ids | UUID v4 en texto, generados en el servidor. Excepciones: `commandId`, transiciones deterministas (AD-3) e ids de contenido |
| Fechas | Instantes en milisegundos UTC enteros, con sufijo `_at`; días como `clan_day` |
| Rutas | `GET` para consultas, `POST` para comandos: `/api/carogotchis/{id}/care`. Ningún `GET` escribe datos de juego |
| Errores | `{ "error": { "code", "requestId", "details?" } }`. Códigos comunes: `unauthenticated` 401, `forbidden` 403, `pin_required` 403, `not_found` 404, `validation_failed` 422, `conflict` 409, `daily_limit_reached` 409, `state_changed` 409, `pin_locked` 423, `rate_limited` 429, `internal` 500. De acceso y membresía: `pin_incorrect` 401, `pin_too_weak` 422, `family_full` 409, `name_taken` 409, `family_code_invalid` 401. `details` de `pin_incorrect`, `pin_locked` y `rate_limited`, en AD-13; el de `unauthenticated`, en AD-14. Un cuerpo de más de 4 KiB responde `validation_failed`; `details.fields` nombra 10 campos como máximo. La web traduce el código a texto |
| Acceso a datos | SQL parametrizado, sin ORM. Toda consulta de lista usa índice y `LIMIT` |
| Respuestas | Los esquemas de respuesta creados desde E02 ignoran las claves que no conocen, para que añadir un campo no rompa una pestaña abierta con la web anterior (AD-19 aplicado a los contratos); las peticiones siguen siendo estrictas y `Me` no cambia. Aclaración del 2027-01-01 (historia 9.2): quien lee una respuesta es siempre tolerante. Los esquemas de E01, `Me` incluido, siguen siendo estrictos como contrato de lo que la API envía, y la web los lee con `tolerant`, que deja fuera las claves que no conoce. `state_changed` lleva `details` `{ "reason" }` con una lista cerrada que amplía cada épica; E07 añade `own_unavailable`, el Carogotchi propio que ya no puede ir a la Cita |
| Paginación | Cursor opaco, 20 elementos por página |
| Límite por IP | Clave: IPv4 completa o prefijo IPv6 /64; 60 peticiones cada 60 s; si el limitador falla, `internal` 500 (AD-13) |
| Seguridad web | CSP con `default-src 'self'`, sin scripts en línea ni terceros; fuentes autoalojadas; sin HTML inyectado |
| Configuración | Secretos solo en el Worker; constantes de juego en `packages/content`; nada configurable en D1 durante el MVP |
| Preferencias del dispositivo | «Menos movimiento» en `localStorage`; no llega al servidor. E09 añade dos claves que tampoco salen del dispositivo: `install.openDays` e `install.cardSeen` |

`state_changed` indica que otro actuó antes («¡Ya está curado!»); la web refresca. `conflict` indica que se agotaron los reintentos; la web ofrece repetir con el mismo `commandId`.

## Stack

Versiones publicadas en npm el 2026-12-26. E01 fija las exactas en el archivo de bloqueo.

| Name | Version |
|---|---|
| Node.js (desarrollo y CI) | 24 |
| pnpm (workspaces) | 12.31.0 |
| TypeScript | 7.1.2 |
| Hono | 5.0.6 |
| Zod | 4.6.7 |
| Preact | 11.3.0 |
| preact-iso (rutas) | 2.12.2, aplazado: sin instalar hasta que una pantalla necesite URL (los pasos de la entrada usan la History API) |
| Vite con `@preact/preset-vite` | 8.4.6 con 2.10.6 |
| `@cloudflare/vite-plugin` | 1.72.4 (línea 1.x) |
| Wrangler | 4.177.0 |
| Vitest con `@cloudflare/vitest-plugin` | 5.1.2 con 1.13.2 |
| Playwright | 1.66.1 |
| Biome (lint y formato) | 2.6.12 |

`@cloudflare/vite-plugin` se queda en 1.x porque Wrangler no puede desplegar la salida de la 2.x, y el despliegue depende de Wrangler.

`@cloudflare/vitest-pool-workers` está obsoleto; lo sustituye `@cloudflare/vitest-plugin`.

**Comprobado en una prueba desechable:** instalación, compilación de Preact, comprobación de tipos, una prueba de Vitest contra D1 local y el patrón de AD-5. Hono, Zod, Biome, Playwright y el plugin de Vite para Cloudflare solo se instalaron.

**Límites del plan gratuito, leídos en la documentación oficial el 2026-12-26**

| Recurso | Límite | Fuente |
|---|---|---|
| Peticiones al Worker | 100 000 al día por cuenta | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) |
| CPU por petición | 10 ms | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) |
| Archivos estáticos | Gratis y sin límite de peticiones | [Static assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) |
| D1, filas | 5 millones leídas y 100 000 escritas al día | [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) |
| D1, tamaño | 500 MB por base de datos, 5 GB por cuenta | [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) |
| D1, recuperación | Cualquier minuto de los últimos 7 días | [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) |
| D1, lotes | Una transacción; si falla una sentencia, no se guarda nada | [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch) |
| D1, jurisdicción | `eu`, solo al crear la base de datos | [Data location](https://developers.cloudflare.com/d1/configuration/data-location/) |
| Durable Objects | Disponibles con SQLite; 100 000 peticiones al día | [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) |
| Registros | 7 días como máximo; 0,5 GB al día | [Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/) |
| Limitador por IP | Aproximado y por ubicación; la página no indica el plan | [Rate Limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) |
| Alternativa Supabase | 2 proyectos, 500 MB, pausa por inactividad, Pro desde 25 USD | [Pricing](https://supabase.com/pricing), [pausa](https://supabase.com/docs/guides/platform/free-project-pausing) |

## Structural seed and operations

**Repositorio que crea E01**

```text
caromagotchi/
  apps/
    api/
      src/http/            rutas, sesión, policy.ts y errores
      src/features/        clan, care, grants, activity, items, collection, social, friendship, wall, metrics
      src/store/           contrato de almacén, commitBatch y guardas
      src/platform/cloudflare/  arranque, adaptador de D1, AppConfig y limitador
      migrations/          0001_*.sql
      wrangler.jsonc       un Worker: API y archivos de apps/web/dist
    web/
      src/app/             rutas, cliente de API y componentes comunes
      src/features/        pantallas por capacidad
      src/scene/           Sprite y escena
      src/sw/              service worker (E09)
      art/                 mapas de píxeles en texto: species/, faces, layers/ (E03); app-icon (E09)
      scripts/             build-art.ts: genera hojas, manifest.ts y sprites.css (E03) e iconos (E09); sw/: lista de precarga (E09)
      public/sprites/      {species}-{stage}.png, generadas y confirmadas
      public/icons/        iconos de la aplicación, generados y confirmados (E09)
  packages/
    rules/                 funciones puras
    content/               species/, care.json, clan.json, items.json, drops.json, limits.json
    contracts/             esquemas Zod
  e2e/                     recorrido de humo
  .github/workflows/       ci, deploy y backup
```

E01 crea solo las carpetas que usa. Cada épica añade las suyas.

**Relaciones principales**

```mermaid
erDiagram
    FAMILY ||--o{ FAMILY_CODE : emite
    FAMILY ||--o{ MEMBER : incluye
    FAMILY_CODE ||--o{ DEVICE_GRANT : autoriza
    MEMBER ||--o{ SESSION : abre
    MEMBER ||--o{ MEMBER_RETIREMENT : acumula
    MEMBER ||--o{ CAROGOTCHI : posee
    MEMBER ||--o{ ITEM_STACK : guarda
    MEMBER ||--o{ CARODEX_ENTRY : descubre
    MEMBER ||--o{ DAILY_USAGE : consume
    MEMBER ||--o{ GRANT : recibe
    CAROGOTCHI }|--o{ FRIENDSHIP : comparte
    MEMBER |o--o{ ACTIVITY : genera
    CAROGOTCHI |o--o{ ACTIVITY : protagoniza
```

*Solo nombres y relaciones. Cada épica define sus columnas. Una Interacción es una fila de Actividad, no una tabla aparte. CARODEX_ENTRY es una relación derivada, no una tabla: una Especie está descubierta por un Miembro si alguno de sus Carogotchis de esa Especie ha nacido (E05).*

**Despliegue principal en Cloudflare**

| Pieza | Qué es | Dónde |
|---|---|---|
| Aplicación | Un Worker por entorno. Sirve `apps/web/dist` como archivos estáticos y ejecuta `/api/*` | Red de Cloudflare |
| Datos | Una base D1 por entorno | Producción, con jurisdicción `eu`, que solo se fija al crearla |
| Secretos | `AUTH_PEPPER` y, solo durante una operación, `OPERATOR_TOKEN` | Secretos del Worker; copia de `AUTH_PEPPER` en el gestor de contraseñas |
| Despliegue y copias | GitHub Actions con un token de Cloudflare limitado a Workers y D1 | Secretos del repositorio |

- **Cuenta:** quien mantiene el juego crea una cuenta de Cloudflare en plan Free, con segundo factor. Crea una vez las dos bases, los secretos y el token. El product owner tiene también acceso, para que la cuenta no dependa de una persona. Ningún otro Miembro necesita cuenta.
- **Desplegar:** fusionar en `main` ejecuta las puertas, aplica `wrangler d1 migrations apply` sobre producción, publica el Worker y consulta `/api/health`. Si una migración falla, el Worker no se publica.
- **Deshacer un despliegue:** se publica de nuevo la versión anterior. Funciona porque las migraciones solo añaden (AD-19). **E09:** desde la historia 9.2 todo despliegue publica `/sw.js`. Una versión anterior a ella no retira el service worker de los dispositivos: se retira desplegando con la variable del repositorio `SW_DISABLED` a `1` (AD-83), que el flujo de cada entorno pasa a su compilación.
- **Restaurar datos:** Time Travel sobrescribe la base en su sitio y devuelve un marcador para deshacerlo. Si la cuenta no está accesible, solo queda la última exportación cifrada: hasta 7 días de pérdida.
- **Dirección:** por defecto, `*.workers.dev`. Un dominio propio exige que su zona DNS esté activa en Cloudflare.
- **Direcciones por versión:** cada entorno declara `workers_dev: true` y `preview_urls: false` en `wrangler.jsonc`. Sin lo segundo, cada versión subida sigue accesible en una URL pública propia contra la misma base de datos, con los límites que tuviera entonces. Los ids de versión aparecen en los registros de despliegue.

| Límite gratuito | Al agotarlo |
|---|---|
| 100 000 peticiones al día | Error 1027 hasta las 00:00 UTC |
| 10 ms de CPU por petición | Error 1102 en esa petición |
| D1: 5 millones de filas leídas o 100 000 escritas al día | Las consultas fallan hasta las 00:00 UTC |
| D1: 500 MB por base de datos | No admite más datos; ver «Tamaño», más abajo |

Fuentes: [límites de Workers](https://developers.cloudflare.com/workers/platform/limits/), [precio de D1](https://developers.cloudflare.com/d1/platform/pricing/), [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) y [dominios propios](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).

**Entornos**

| Entorno | Datos | Se actualiza |
|---|---|---|
| Local | D1 simulado por Wrangler, datos inventados | A mano |
| `preview` | Worker y D1 propios, datos inventados | Con cada pull request; CI vacía y recrea su D1; gana el último |
| `production` | Worker y D1 propios, jurisdicción `eu` | Al fusionar en `main` |

La dirección es `*.workers.dev`, sin coste. Un dominio propio es opcional y no cambia la arquitectura, pero sí las cookies: todos volverían a entrar.

**Puertas antes de producción.** CI ejecuta en orden: Biome, tipos, pruebas de `rules`, validación de `content`, pruebas de API contra D1 local, recorrido de humo, migraciones, despliegue y comprobación de `/api/health`.

| Prueba | Qué debe demostrar |
|---|---|
| `rules` | Componibilidad de `advance`, mismo resultado para el mismo instante, recuperación desde cualquier estado, rutas de cambio de hora y `rebase`: retirar y reactivar da el mismo estado que si el intervalo no existiera |
| API | Política de todas las rutas, dos ayudas simultáneas, límite exacto, reintento y doble entrega del mismo `commandId`, adopción desde dos dispositivos, hito de Amistad cruzado a la vez, bloqueo del PIN con intentos simultáneos, retirada a la vez que una entrada o una Ayuda y dos reactivaciones simultáneas con una sola plaza |
| Humo (Playwright, tamaño móvil) | Código, perfil, PIN, adoptar y cuidar. E01 cubre hasta el PIN; E02 lo completa |

**Coste y capacidad.** Estimación prudente con 40 Miembros, 200 peticiones y 40 acciones por Miembro y día:

| Recurso | Uso diario estimado | Límite | Uso |
|---|---|---|---|
| Peticiones | 8 000 | 100 000 | 8 % |
| Filas escritas (12 por acción) | 19 200 | 100 000 | 19 % |
| Filas leídas (300 por petición) | 2,4 millones | 5 millones | 48 % |
| Crecimiento de D1 (unos 3 000 hechos de 400 bytes con índices) | 1,2 MB | 500 MB en total | Más de un año |

- **Filas por comando:** el diseño de E02 estima unas 21 filas escritas por comando de cuidado (recibo, tope diario e índices de `activity`), no 12: con las mismas 1 600 acciones son unas 33 600 filas, un 34 % del límite. Un Miembro en el tope diario de 400 comandos escribe unas 8 400. **Enmienda de E07** ([AD-106 de `arch-epic-amistad-entre-carogotchis`](../tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis.md#ad-106--presupuesto-de-cpu-y-de-filas)): la primera Cita de una pareja escribe 33 filas y una que concede el primer hito, 64, según midió la revisión independiente de la E07; AD-106 estimaba 30 y 58. Con 40 Citas al día son unas 1 300 filas, algo más del 1 % del límite. **Enmienda de E08** ([AD-116 de `arch-epic-vida-del-clan`](../tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#ad-116--presupuesto-de-cpu-y-de-filas)): desde la migración `0014`, cada hecho escribe 2 filas más (unas 10), y 11 con el índice del ranking. Las consultas de las lecturas no crecen con los Miembros ni con el tiempo: además de las del acceso, el Muro del Clan hace 5 como mucho y el de la Familia 7, una más con el cursor de un hecho guardado, «Mientras no estabas» 6 y marcar 2 antes de su lote, 1 si la marca no sube. **Límite conocido:** las filas leídas sí crecen. El Muro filtra por tipo mientras recorre el índice, así que una Familia con menos de 21 entradas recorre sus 30 días en cada refresco de 60 s, y «Mientras no estabas» lee todos los hechos propios posteriores a la marca de quien nunca recibe nada. No hay límite de peticiones por sesión. Se vigila el panel de D1; la salida es un índice que incluya `type`.
- **Tope de gasto:** el plan gratuito rechaza el exceso y no lo factura. Un abuso puede parar el juego hasta las 00:00 UTC, no generar una factura.
- **Presupuesto de CPU:** E01 y E02 miden en producción que el percentil 95 no pase de 5 ms. Si se supera de forma sostenida, se simplifica la ruta antes de pagar.
- **Salida de pago:** Workers Paid cuesta 5 USD al mes. Con impuestos puede rozar o superar los 5 € de Passable, así que la decide el product owner.
- **Tamaño:** al llegar a 300 MB, E08 o quien mantenga el juego define un archivo de Actividad. Nadie borra filas antes del cierre de la semana 8.

**Copias y recuperación**

- Time Travel cubre los últimos 7 días, minuto a minuto.
- Un flujo semanal de GitHub Actions ejecuta `wrangler d1 export` de madrugada, porque la exportación bloquea otras consultas. Cifra el archivo con una clave pública `age` y lo conserva 90 días. La clave privada vive en el gestor de contraseñas. **Destino de la copia, por decidir antes de la historia 1.6:** el diseño la guardaba como artefacto de Actions, pero el repositorio es público ([A-ARQ-2](#assumptions)) y la copia no puede vivir en él.
- Los tokens de Cloudflare en CI se limitan a Workers y D1 de esta cuenta.
- Antes de abrir el juego, quien lo mantiene restaura una copia en su D1 local, compara el número de filas por tabla y borra los datos.
- El mismo flujo limpia recibos con más de 7 días, filas del registro de seguridad con más de 90 días y sesiones y pases caducados. La validez se comprueba siempre al usarlos: el juego es correcto aunque la limpieza no se ejecute.

**Despliegue de reserva en AWS.** Equivalencias de AD-21; no hay nada creado.

| Cloudflare | AWS en `eu-central-1` | Qué cambia |
|---|---|---|
| Archivos del Worker | S3 privado tras CloudFront | Las rutas de la web se resuelven con una CloudFront Function, no con páginas de error, que afectarían también a `/api` |
| Worker con Hono | Lambda con el adaptador de Hono y Function URL con control de acceso de origen | El cliente de API añade `x-amz-content-sha256` a cada `POST`. Concurrencia reservada baja como freno al gasto |
| D1 y `batch()` | Aurora DSQL y una transacción | Las guardas leen con `SELECT ... FOR UPDATE`. El error `40001` entra en los 3 intentos de AD-5 |
| Orden binario de los ids (cursor del Muro, E08) | Columnas `id` con intercalación `C` | Sin ella, el orden de la base de datos no coincide con el del código |
| `activity.seq` | Fila contador actualizada en la misma transacción | Una secuencia no garantiza el orden de confirmación, y «Mientras no estabas» podría saltarse hechos |
| Disparadores de SQLite | Disparadores en PL/pgSQL | Se reescriben los de `activity` |
| Migraciones | Ejecutor propio | Una sentencia de estructura por transacción; `CREATE INDEX ASYNC` |
| Secretos del Worker | Parameter Store, `SecureString` | `AppConfig` los lee al arrancar |
| Limitador por IP | Regla de AWS WAF del plan Free | Cuenta en ventanas de 5 minutos y responde sin el envoltorio de error |
| Time Travel | Recuperación a un instante de DSQL, hasta 35 días | Está desactivada por defecto y se paga aparte. Restaura en un clúster nuevo |
| Durable Objects (E10) | WebSockets de API Gateway | Los avisos salen del mismo punto, `commitBatch`. Las conexiones se guardan en una tabla |
| Tope duro del plan Free | Aviso de AWS Budgets | AWS **no** corta el gasto: avisa |

**Paso a AWS, en esquema**

1. **Preparar:** el product owner aprueba. Se confirma que la cuenta de AWS es de pago por uso, se crea el entorno y se pasan las pruebas de API contra DSQL, incluidas las simultáneas.
2. **Ensayar:** se importa una copia y se miden DPU por petición y coste.
3. **Parar:** la web muestra un aviso de mantenimiento y `/api` rechaza comandos. El decaimiento sigue contando, porque depende solo del reloj.
4. **Exportar:** `wrangler d1 export` completo. Sin acceso a la cuenta, la última copia semanal.
5. **Traducir e importar:** estructura escrita para DSQL, datos en lotes de menos de 3 000 filas y contador `seq` en su último valor. Los disparadores se crean al final.
6. **Comprobar:** filas por tabla, un Carogotchi con el mismo estado para el mismo instante en ambos lados y entrada con PIN. Requiere el mismo `AUTH_PEPPER`; sin él no vale ningún PIN ni código.
7. **Cambiar la dirección** y abrir.
8. **Volver atrás:** antes de abrir, basta con devolver la dirección a Cloudflare. Después, volver pierde lo jugado en AWS o exige migrar a la inversa. Cloudflare se conserva parado 14 días.

| Dirección | Qué nota la familia |
|---|---|
| Dominio propio, el mismo antes y después | Nada: las cookies y las filas de sesión y pase siguen valiendo |
| `workers.dev`, que no se puede llevar a AWS | Dirección nueva. Todos entran otra vez con Código de Familia, perfil y PIN. El Administrador del Clan emite códigos nuevos, porque los anteriores no se pueden volver a ver. Una aplicación instalada (E09) se instala de nuevo |

**Errores y disponibilidad.** Workers Logs recoge los errores del servidor. La web envía los suyos a `POST /api/client-errors`, solo con sesión, con código, versión y ruta y sin datos personales. Un flujo diario consulta `/api/health`, que lee D1; si falla, GitHub avisa por correo a quien mantiene el juego.

## Contract index

Los contratos son código compartido. Las rutas no existen aún: las crea la épica dueña.

| Contract | Status | Owning epic | Canonical path |
|---|---|---|---|
| Envoltorio de error, códigos y `details` | Definido aquí (Consistency conventions y AD-13) | E01 | `packages/contracts/src/errors.ts` |
| Sesión, pase, entrada, elección de PIN y respuestas de bloqueo (`auth`) | Reglas y respuestas aquí (AD-12 a AD-14); esquema en E01 | E01 | `packages/contracts/src/auth.ts` |
| Administración de Clan y Familias | Reglas aquí; esquema en E01 | E01 | `packages/contracts/src/clan.ts` |
| Rutas de acceso y administración | Definido en E01 | E01 | `_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml` |
| Rutas de cuidado, vista de Carogotchi, Actividad de E02 y métricas | Definido en E02 | E02 | `_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/contract.yaml` |
| Retirada, reactivación y lista de retirados | Reglas aquí (AD-20); esquema en E01 | E01; amplían el lote E02 y E05 | `packages/contracts/src/clan.ts` |
| Política `authorise` y tabla de acciones | Definido aquí | E01 | `apps/api/src/http/policy.ts` |
| `commitBatch`, guardas y recibos | Definido aquí | E01 (guardas), E02 (hechos y recibos) | `apps/api/src/store/commit-batch.ts` y `apps/api/src/store/receipts.ts` |
| Contrato de almacén y guardas con nombre | Reglas aquí (AD-22) | E01 | `apps/api/src/store/store.ts` |
| `AppConfig` y `RateLimiter` | Reglas aquí (AD-22); construcción en `platform/cloudflare/` | E01 | `apps/api/src/http/platform-ports.ts` |
| Día del Clan | Definido aquí | E02 | `apps/api/src/features/activity/clan-day.ts` |
| Estado de Carogotchi, `advance`, `applyCare` y `rebase` | Forma aquí; campos en E02 | E02 | `packages/rules/src/care.ts` |
| Vista pública de Carogotchi (`version`, `serverNow`) | Forma aquí; campos en E02 | E02 | `packages/contracts/src/carogotchi.ts` |
| Catálogo de Actividad | Tipos aquí; `payload` en cada épica | E02 | `packages/contracts/src/activity.ts` |
| Consultas de métricas | Nombres y cálculo aquí | E02; amplían E05, E06 y E07 | `apps/api/src/features/metrics/` |
| Esquema de Especies | Reglas aquí; amplía E05 | E02 | `packages/content/src/species-schema.ts` |
| Descanso, Huevos pendientes, rachas y Carodex | Definido en E05 | E05 | `packages/contracts/src/collection.ts` y `_bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/contract.yaml` |
| Formato de hoja de sprites y de sus fuentes en texto | Definido en [DESIGN.md](../ux-system-caromagotchi/DESIGN.md#sprites-de-carogotchi) y en el diseño de E03 | E03 | `apps/web/src/scene/sprite.tsx`, `apps/web/src/scene/manifest.ts` (generado) y `apps/web/art/` |
| Objetos, su efecto, sorteos y rutas de la Mochila | Definido en E04 | E04 | `packages/content/src/items-schema.ts`, `packages/contracts/src/items.ts` y `_bmad-output/initiative-caromagotchi/tickets/epic-objetos-y-mochila/arch-epic-objetos-y-mochila/contract.yaml` |
| Concesiones (`grant_key`) | Definido aquí | E02; usan E04, E05 y E07 | `apps/api/src/features/grants/` |
| Interacciones, Límites diarios, Clan y Visita | Reglas aquí; valores y rutas en E06 | E06 | `packages/contracts/src/interactions.ts` y `clan-view.ts`, `packages/content/src/limits.json` y `emotes.json` y `_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/contract.yaml` |
| Progresión de Amistad, Cita y huevos de amistad | Reglas aquí; valores y ruta en E07 | E07 | `packages/rules/src/friendship.ts`, `packages/content/src/friendship.json` y `_bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/contract.yaml` |
| Muro, «Mientras no estabas» y ranking | Orden y cursor aquí; esquemas, `dayLabel` y rutas en E08 | E08 | `packages/contracts/src/wall.ts` y `_bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/contract.yaml` |

## Capability map

| Épica | Capacidad | Posee | Toca | Gobiernan |
|---|---|---|---|---|
| E01 | CAP-1, CAP-8 | Repositorio, CI, entornos, `clan`, `http`, `store` y base de `web` | – | AD-1, AD-4, AD-5, AD-11 a AD-20, AD-22 |
| E02 | CAP-2 | `care`, `grants`, `activity`, `metrics`, `rules` y primera Especie en `content` | `store`, retirada en `clan` | AD-2 a AD-10, AD-20 |
| E03 | CAP-3 | `web/src/scene` y sprites | Vista de Carogotchi | AD-10, AD-17 |
| E04 | CAP-7 | `items` y Objetos en `content` | `care`, `grants`, `activity` | AD-5, AD-6, AD-7, AD-10, AD-20 |
| E05 | CAP-4 | `collection`, rareza y catálogo de Especies | `care`, `grants`, `activity`, retirada en `clan` | AD-3, AD-7, AD-9, AD-10, AD-20 |
| E06 | CAP-5 | `social`, uso diario y Límites | `care`, `items`, `activity` | AD-4 a AD-6, AD-9, AD-11, AD-20 |
| E07 | CAP-5, CAP-4 | `friendship` | `social`, `grants`, `care`, `activity` | AD-5, AD-7, AD-8, AD-18, AD-20 |
| E08 | CAP-6 | `wall`, pantallas del Muro y del regreso, ranking y marca de «visto» | `activity`, `care`, `clan`, `grants`, `usage`, `metrics` | AD-3, AD-8, AD-9, AD-20 |
| E09 | CAP-8 | Manifiesto, iconos y service worker | Base de `web`, sesión | AD-14, AD-18, AD-21 |
| E10 | CAP-9 | Durable Object de difusión y presencia | `store`, sesión, `web` | AD-14, AD-18, AD-20, AD-21 |
| E12 | CAP-1 | Invitaciones, llegada por enlace y generador de códigos QR | `clan`, `http`, entrada y administración de `web` | AD-5, AD-11 a AD-14, AD-16, AD-18, AD-19, AD-22 |

## Explicitly deferred decisions

| Decisión | Dueño | Se revisa cuando |
|---|---|---|
| Columnas, índices y esquemas de petición de cada módulo | Cada épica | Se escribe su `arch-epic` |
| Tasas, umbrales, tiempos por etapa y cuidados de un Huevo (OQ-5) | E02 | Decidido en el refinamiento de E02 (D-E02-01 a D-E02-09 de su épica). Decidido por el orquestador; pendiente de revisión del responsable de producto |
| Efecto de los Objetos y frecuencia con que se ganan | E04 | Decidido en el refinamiento de E04 (D-E04-01 a D-E04-10 de su épica). Decidido por el orquestador; pendiente de revisión del responsable de producto |
| Número máximo de Carogotchis (OQ-7), rachas y rareza | E05 | Decidido en el refinamiento de E05 (D-E05-01 a D-E05-11 de su épica). Decidido por el orquestador; pendiente de revisión del responsable de producto |
| Efecto de la Ayuda y la medicina (OQ-6) y Límites diarios (OQ-8) | E06 | Decidido en el refinamiento de E06 (D-E06-01 a D-E06-11 de su épica). Decidido por el orquestador; pendiente de revisión del responsable de producto |
| Umbral, hitos y repetición de la Amistad (OQ-9) | E07 | Decidido en el refinamiento de E07 (D-E07-01 a D-E07-10 de su épica) y cerrado en AD-100 y AD-103 de su diseño. Decidido por el orquestador; pendiente de revisión del responsable de producto |
| Fórmula del ranking (OQ-10) y archivo de Actividad | E08 | Fórmula decidida en el refinamiento de E08 (D-E08-06 y D-E08-07) y cambiada por el responsable de producto el 2027-01-01 (D-E08-62 a D-E08-64); el archivo no se construye en el MVP y se revisa cuando D1 llegue a 300 MB (D-E08-08). Lo demás, decidido por el orquestador; pendiente de revisión del responsable de producto |
| Caché de la aplicación, actualización e instalación | E09 | Decidido en el refinamiento de E09 (AD-80 a AD-87 de su diseño y D-E09-01 a D-E09-08 de su épica); se construye tras E08 y antes de la historia 1.6 (D-E09-09). Decidido por el orquestador; pendiente de revisión del responsable de producto |
| Protocolo de avisos, presencia y cierre de conexiones al revocar una sesión | E10 | Decidido a nivel de decisión en el refinamiento de E10; las medidas del plan gratuito y los valores de trabajo los fija su spike 10.1, que empieza cuando OKR-3 alcanza Good y el clan lo pide |
| Notificaciones push | Posterior a E09 | El product owner las pide |
| Construir la reserva en AWS | Product owner | Se cumple un motivo de AD-21 |

## Open questions

- **Respondidas por el product owner:** Miembro retirado (OQ-3), en [AD-20](#ad-20--retirada-reversible-y-congelación), y quién maneja los códigos (OQ-12), en [AD-12](#ad-12--código-de-familia-y-pase-de-dispositivo).
- **Dominio propio antes de abrir:** con él, un paso a AWS no obliga a nadie a entrar de nuevo; sin él, sí. Se recomienda, registrado fuera de Cloudflare para poder mover su DNS aunque la cuenta falle. Su cuota anual cuenta para OKR-5. Lo decide el product owner antes de abrir el juego.
- **Limitador por IP en el plan gratuito – respondida el 2026-12-26.** La documentación no indica el plan; el despliegue en `preview` mostró que Workers Free acepta el enlace y que limita de forma aproximada (cifras en [AD-13](#ad-13--pin-de-4-dígitos-con-bloqueo-progresivo)). El caso previsto de retirarlo por no estar disponible no se ha dado.
- **HSTS en producción – abierta (2026-12-27), para el responsable de arquitectura:** `preview` no envía la cabecera `Strict-Transport-Security` ni en la página ni en la API (medido el 2026-12-27) y esta columna no la exige. El juego solo debe usarse por https: ¿debe enviarla el Worker en `production`?

## Assumptions

- **A-ARQ-1 – Zona horaria:** `Europe/Madrid`; el PRD fija que hay una, no cuál. Afecta a AD-9.
- **A-ARQ-2 – GitHub (corregida el 2026-12-27):** el repositorio está en GitHub y es público a propósito, igual que sus registros de CI; Actions no cuesta nada. No lleva secretos, nombres reales ni direcciones reales, y las copias de datos no pueden vivir en él: los artefactos de Actions de un repositorio público los puede descargar cualquiera con cuenta. Los flujos programados (copia, limpieza y consulta de salud) se desactivan tras 60 días sin actividad. Afecta a copias y CI.
- **A-ARQ-3 – Umbrales de acceso:** 12 Miembros por Familia, intentos, esperas y duraciones son propuestas. Afecta a AD-12, AD-13 y AD-14.
- **A-ARQ-4 – Dirección:** `workers.dev` es aceptable para la familia. Cloudflare recomienda un dominio propio para producción. Afecta a AD-1.
- **A-ARQ-5 – Carga:** acciones, filas y tamaños por hecho son estimaciones sin medir. Afecta a coste y capacidad.
- **A-ARQ-6 – CPU:** ningún comando se ha medido en Cloudflare, solo en local. Afecta a AD-1 y AD-13.
- **A-ARQ-7 – Etapas con el dueño presente:** el PRD no dice quién confirma una eclosión. Afecta a AD-3 y E02.
- **A-ARQ-8 – Jurisdicción:** se supone que `eu` no tiene coste en el plan gratuito; la documentación leída no lo restringe. Afecta a AD-16.
- **A-ARQ-9 – Cuentas de AWS:** las del product owner son de pago por uso. No se ha comprobado. El plan gratuito de las cuentas nuevas se cierra a los 6 meses y no admite el plan Free de CloudFront. Afecta a AD-21.
- **A-ARQ-10 – Reserva sin probar:** coste en DPU, rendimiento y traducción de SQL a DSQL son estimaciones sobre documentación, no una prueba. Afecta a AD-21 y AD-22.
- **A-ARQ-11 – Cuenta de Cloudflare:** nadie ha confirmado quién la crea ni que haya dos personas con acceso. Afecta a AD-1.
