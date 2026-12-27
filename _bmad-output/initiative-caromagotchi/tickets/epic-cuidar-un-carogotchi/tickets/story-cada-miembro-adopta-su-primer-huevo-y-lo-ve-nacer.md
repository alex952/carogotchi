---
id: 2
type: story
title: "Cada Miembro adopta su primer Huevo y lo ve nacer"
parent: epic-cuidar-un-carogotchi
covers: ["E02-REQ-28", "E02-REQ-29", "E02-REQ-30", "E02-REQ-31", "E02-REQ-32", "E02-REQ-33", "E02-REQ-34", "E02-REQ-35", "E02-REQ-36", "E02-REQ-37", "E02-REQ-38", "E02-REQ-39", "E02-REQ-40", "E02-REQ-41", "E02-REQ-42", "E02-REQ-43", "E02-REQ-44", "E02-REQ-45", "E02-REQ-46", "E02-REQ-47", "E02-REQ-48", "E02-REQ-49", "E02-REQ-50", "E02-REQ-51", "E02-REQ-52", "E02-REQ-53", "E02-REQ-54", "E02-REQ-55", "E02-REQ-56", "E02-REQ-57", "E02-REQ-58", "E02-REQ-59", "E02-REQ-60", "E02-REQ-136", "E02-REQ-137"]
okrs: [OKR-1, OKR-2]
invariants: [INV-1, INV-4, INV-6, INV-7, INV-9, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/contract.yaml"]
after: [1, "1.3"]
refined: true
hitl: true
risk: high
---

# Cada Miembro adopta su primer Huevo y lo ve nacer

## Description

Cada Miembro adopta su primer Huevo desde Casa, le da calor y lo ve nacer con el nombre que elige, con los hechos de Actividad y los recibos en su sitio. Completa UJ-1. Una persona lo comprueba en un móvil sobre `preview`.

**Riesgo alto:** añade migraciones que solo crecen, idempotencia y estado compartido sobre datos escritos por menores; `activity` no se puede corregir después.

## Requirements

- **E02-REQ-28 – Tablas de cuidado:** La integración continua deberá crear con las migraciones `0005_carogotchis.sql` y `0006_activity_grants_receipts.sql` las tablas `STRICT` `carogotchis`, `activity`, `grants`, `command_receipts` y `daily_usage` con SQL portable.
- **E02-REQ-29 – Actividad solo crece:** IF una sentencia intenta `UPDATE` o `DELETE` sobre `activity`, THEN el Sistema deberá rechazarla con los disparadores del archivo aparte `0007_activity_append_only_sqlite.sql`, marcado en su primera línea como específico de SQLite.
- **E02-REQ-30 – Hechos por el almacén:** WHEN un módulo confirma un lote con `facts` construidos con `newFact`, que valida el `payload` de cada tipo, `commitBatch` deberá insertarlos en el mismo lote y devolver cada hecho con el `seq` creciente que solo asigna el adaptador.
- **E02-REQ-31 – Columnas de un hecho:** El Sistema deberá guardar de cada hecho tipo, autor y su Familia, Carogotchis, dueño y su Familia, `origin`, `clan_day` de `occurred_at`, `occurred_at` (`max(now, last_updated_at)` en los hechos de un comando y el minuto exacto en las transiciones por falta de cuidados), `recorded_at` y `payload`, con ids y nunca nombres.
- **E02-REQ-32 – Recibo en el lote:** WHEN un comando con `commandId` confirma, el Sistema deberá guardar en el mismo lote un recibo `(memberId, commandId)` con el hash SHA-256 de la petición, el estado y el cuerpo, sin guardar recibo de los rechazos.
- **E02-REQ-33 – Respuesta guardada:** WHEN llega un `commandId` ya recibido con el mismo hash, el Sistema deberá devolver el estado y el cuerpo guardados, con el `serverNow` original, sin ejecutar nada.
- **E02-REQ-34 – Mismo id con otro cuerpo:** IF un `commandId` ya usado llega con otro hash, THEN el Sistema deberá responder `validation_failed` con `details.fields: ["commandId"]`.
- **E02-REQ-35 – Limpieza de recibos:** El Sistema deberá declarar la sentencia que borra los recibos de más de 7 días en el archivo SQL de limpieza semanal o, si la historia 1.6 de E01 aún no lo ha creado, en el arch-epic de E02.
- **E02-REQ-36 – Listar mis Carogotchis:** WHEN un Miembro llama a `GET /api/carogotchis`, el Sistema deberá responder 200 `{ serverNow, canAdopt, carogotchis }`, con la `version` de cada Carogotchi y `advance` aplicado solo en memoria.
- **E02-REQ-37 – Adoptar:** WHEN un Miembro sin concesión `adoption:{memberId}` llama a `POST /api/carogotchis/adopt`, el Sistema deberá responder 201 tras confirmar en un solo lote la concesión entregada, el Huevo (`warmth = 0`, sin nombre), la subida de `members.version` y los hechos `egg.granted` y `carogotchi.adopted`.
- **E02-REQ-38 – Ya adoptó:** IF el Miembro ya tiene la concesión de adopción, también si la adopción llega a la vez desde otro dispositivo, THEN el Sistema deberá responder 409 `state_changed` con `details.reason` `already_adopted`.
- **E02-REQ-39 – Especie de adopción:** WHEN el Sistema crea el Huevo de adopción, el Sistema deberá elegir su Especie entre `adoptionSpeciesIds` de `clan.json` (hoy solo `musguin`) con la semilla de la petición.
- **E02-REQ-40 – Calor:** WHEN el dueño envía `warm` a su Huevo con `warmth` menor que `warmthToHatch` (5 en Musguín, sin espera), el Sistema deberá sumar 1 a `warmth` y guardar `last_warmed_at`.
- **E02-REQ-41 – Calor lleno:** IF el dueño envía `warm` a un Huevo con `warmth` igual a `warmthToHatch`, THEN el Sistema deberá responder `state_changed` con `reason` `not_needed`, manteniendo `hatchReady`.
- **E02-REQ-42 – Eclosión:** WHEN el dueño llama a `POST /api/carogotchis/{id}/hatch` con un `name` válido y `hatchReady`, el Sistema deberá pasarlo a `baby` despierto y `well` con 4320, 5760, 5760 y 7200, `growth_minutes = 0`, `hatched_at` y el hecho `carogotchi.hatched` con `origin` `normal` y `payload.speciesId`.
- **E02-REQ-43 – Nombre no válido al nacer:** IF el `name` de la eclosión no tiene de 1 a 12 caracteres según `displayNameSchema`, THEN el Sistema deberá responder `validation_failed` sin cambiar nada.
- **E02-REQ-44 – Eclosión sin estar listo:** IF llega `hatch` sobre un Huevo sin `hatchReady` o sobre algo que no es un Huevo, THEN el Sistema deberá responder `state_changed` con `reason` `not_ready` o `not_egg` según el caso.
- **E02-REQ-45 (OKR-1) (OKR-2) – Calor cuenta como cuidado:** WHEN se acepta un `warm` del dueño, el Sistema deberá registrar en el mismo lote `care.performed` con `payload` `{ "action": "warm" }`.
- **E02-REQ-46 – Solo el dueño:** IF un Miembro envía `care` o `hatch` sobre un Carogotchi ajeno, THEN el Sistema deberá responder `forbidden` sin cambiar datos (INV-7).
- **E02-REQ-47 – Sesión y PIN temporal:** IF una ruta de Carogotchis llega sin sesión o con PIN temporal, THEN el Sistema deberá responder `unauthenticated` o `forbidden` respectivamente (INV-1).
- **E02-REQ-48 – Carogotchi no encontrado:** IF el id de un Carogotchi no existe o está mal formado, THEN el Sistema deberá responder `not_found`.
- **E02-REQ-49 – Respuestas tolerantes:** El paquete `contracts` deberá declarar las respuestas nuevas desde E02 con objetos que ignoran claves desconocidas, sin añadir campos a `Me`.
- **E02-REQ-50 – Registros sin nombres:** El Sistema deberá registrar de cada petición de Carogotchi solo id de petición, ruta sin parámetros, estado, duración y código, sin nombres, cuerpos ni `commandId`.
- **E02-REQ-51 – Prueba de todas las rutas:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán recorrer cada ruta nueva sin sesión, con otro Miembro, con otra Familia y con PIN temporal.
- **E02-REQ-52 – Pruebas de repetición:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán cubrir el reintento y la doble entrega del mismo `commandId` y la adopción desde dos dispositivos con un solo Huevo como resultado.
- **E02-REQ-53 – Casa sin Carogotchi:** WHILE `canAdopt` es verdadero, la web deberá mostrar en Casa el nido con el botón «Adoptar mi huevo».
- **E02-REQ-54 – Casa con Huevo:** WHILE el Carogotchi es un Huevo sin `hatchReady`, la web deberá mostrar el medidor «Calor» de 5 segmentos y una sola tecla «Calor».
- **E02-REQ-55 – Nacimiento:** WHEN el medidor de calor está lleno, la web deberá mostrar «¡Va a nacer!» como botón principal que abre a pantalla completa «Ponle nombre» con el campo «Nombre» y «Listo».
- **E02-REQ-56 – Acción en curso y fallo:** IF un comando de adopción, calor o eclosión falla o no responde, THEN la web deberá mostrar «No ha podido ser» con «Reintentar» usando el mismo `commandId`, sin mostrar éxito antes de la respuesta.
- **E02-REQ-57 – Huevo accesible:** La web deberá dar al Huevo un texto alternativo y anunciar al lector de pantalla cada cambio del medidor de calor.
- **E02-REQ-58 – Eclosión sin movimiento:** WHILE está activo «Menos movimiento» o `prefers-reduced-motion`, la web deberá mostrar la eclosión sin transiciones ni bucles.
- **E02-REQ-59 – Armazón y colores:** La web deberá pintar Casa dentro de `shell.tsx`, sin barra de pestañas mientras haya una sola registrada, con las 16 variables de color en `styles.css`.
- **E02-REQ-60 – Recorrido de humo:** La integración continua deberá ejecutar en `adoption.spec.ts`, etiquetado `@ci`, el recorrido de humo en tamaño móvil de adoptar, dar calor y nacer con nombre, que completa UJ-1.
- **E02-REQ-136 – Uso del día en el lote:** WHEN se confirma un comando de juego aceptado (`adopt`, `care`, `hatch`, `evolve` o `rename` que guarde algo), el Sistema deberá sumar 1 en el mismo lote al uso `command` de `daily_usage` del Miembro que actúa en su Día del Clan, bajo la guarda `usageBelow`.
- **E02-REQ-137 – Tope del día:** IF llega `adopt`, `warm` o `hatch` de un Miembro que ya suma en el Día del Clan `dailyCommandMax` (400 en `care.json`) comandos aceptados, THEN el Sistema deberá responder 409 `daily_limit_reached` sin guardar nada, sin contar los rechazos ni las repeticiones idempotentes.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-4` (Sin texto libre entre Miembros), `INV-6` (Datos personales mínimos), `INV-7` (Cada uno cuida lo suyo), `INV-9` (Decaimiento determinista), `INV-10` (Estado compartido único)
- Must not change: El acceso por código y PIN, las sesiones y `Me` de E01.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-28, 29, 31 | Aplicar 0005 a 0007; intentar `UPDATE` y `DELETE` en `activity`; un comando con `now` anterior a `last_updated_at` | Cinco tablas `STRICT`; ambos rechazados; cada hecho con sus columnas, solo ids y `occurred_at` no anterior a `last_updated_at` | Prueba de API contra D1 local |
| E02-REQ-30, 32, 33, 34, 35 | Confirmar, repetir el mismo `commandId`, cambiar su cuerpo y provocar un rechazo | `seq` creciente; respuesta guardada con su `serverNow`; `validation_failed` en `commandId`; el rechazo no guarda recibo; sentencia de borrado a los 7 días | Pruebas de API y revisión del SQL |
| E02-REQ-36, 37, 38, 39 | Listar, adoptar, adoptar otra vez y a la vez desde dos dispositivos | 200 con `canAdopt` verdadero y sin escrituras; 201 con un Huevo de `musguin`; 409 `already_adopted` y un solo Huevo | Pruebas de API |
| E02-REQ-40, 41, 45 | Cinco `warm` y un sexto | `warmth` 5 y `hatchReady`; el sexto responde `not_needed`; cinco `care.performed` con `action` `warm` | Pruebas de API y consulta a D1 |
| E02-REQ-42, 43, 44 | Nacer con «Brote», con 13 caracteres, antes de tiempo y dos veces | Cría con 4320/5760/5760/7200; `validation_failed`; `not_ready` o `not_egg` | Pruebas de API |
| E02-REQ-46, 47, 48, 49, 50, 51 | Otro Miembro, otra Familia, sin sesión, PIN temporal, id mal formado y revisar registros | `forbidden`, `unauthenticated`, `not_found`, respuestas que ignoran claves nuevas, `Me` sin cambios y registros sin nombres ni `commandId` | Recorrido de rutas y revisión |
| E02-REQ-52 | Reintentar, entregar dos veces el mismo `commandId` y adoptar desde dos dispositivos | Un solo efecto y un solo Huevo | Pruebas de API con el `Store` que intercala |
| E02-REQ-53, 54, 55, 56, 57, 58 | Casa sin Huevo, con Huevo, con el medidor lleno, con un fallo de red y con movimiento reducido | «Adoptar mi huevo», medidor «Calor», «¡Va a nacer!», «Ponle nombre», «No ha podido ser» con «Reintentar», lector de pantalla y sin transiciones | Playwright y revisión en móvil |
| E02-REQ-59, 60 | Abrir Casa y ejecutar el recorrido de humo | Sin barra de pestañas, 16 variables de color y `adoption.spec.ts` `@ci` en verde | Playwright y CI |
| E02-REQ-136, 137 | `adopt`, `warm` y `hatch` con 399 y con 400 comandos en `daily_usage`, un rechazo y una repetición del mismo `commandId` | Con 399 se acepta y queda en 400; con 400, 409 `daily_limit_reached` sin guardar nada; el rechazo y la repetición no suman | Pruebas de API con el uso sembrado |

Verify: En `preview`, en un móvil, un Miembro toca «Adoptar mi huevo», da «Calor» 5 veces, pone nombre y ve a su cría; repetir la petición con el mismo `commandId` no crea otro Huevo.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/epic-cuidar-un-carogotchi.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (secciones «AD-4 – Un solo camino para cambiar el estado», «AD-5 – Lote atómico con guardas de versión», «AD-6 – Comandos idempotentes y límites dentro del lote», «AD-7 – Concesiones y Amistad con clave única», «AD-8 – Actividad como registro que solo crece»; AD-11, AD-16, AD-18, AD-19, AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md (AD-40 a AD-46)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/contract.yaml

## Notes

- Orden de construcción: segunda historia; necesita la 2.1 y los Miembros, la sesión, la política y `commitBatch` de E01.
- Puede ir en paralelo con las historias 1.6 de E01 siempre que no toquen a la vez la tabla de rutas ni `policy.ts`.
- Espera a la historia 1.3 de E01: trae `0004_member_retirements.sql` y una prueba (`apps/api/test/node/sql-and-migrations.test.ts`) exige números de migración sin huecos.
- Implementa el camino genérico de `care` para las siete acciones a través de `rules`; las pruebas de aceptación de las acciones sin Huevo, la unión de pendientes en la lectura y su web son de la 2.3. Por eso `activity.ts` incluye ya los tres tipos de transición.
- El paso 0 añade la carpeta `adoption` a `apps/api/vitest.config.ts`.
- Choca en número de migración (0005 a 0007 detrás de `0004_member_retirements` de la 1.3; si otra fusiona antes, la segunda renumera), `policy.ts`, la tabla de rutas, `shell.tsx`, `styles.css` y `e2e/support/labels.ts`.
- Pasos de persona: comprobar en un móvil sobre `preview` la adopción y el nacimiento.
- Comprobación adicional (riesgo alto): revisión de seguridad del diff de la tubería de recibos y de los disparadores antes de fusionar.
- Assumption: la prueba existente `apps/api/test/node/sql-and-migrations.test.ts` parte mal un disparador precedido de un salto de línea o un comentario (corta en su `;` interior); el paso 0 de esta historia ajusta ese separador en la pista de tests antes de añadir `0007_activity_append_only_sqlite.sql` (detalle en «Data schema and migrations» del arch-epic).
