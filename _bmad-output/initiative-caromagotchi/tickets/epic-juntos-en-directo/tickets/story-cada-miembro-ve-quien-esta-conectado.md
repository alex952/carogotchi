---
id: 2
type: story
title: "Cada Miembro ve quién está conectado"
parent: epic-juntos-en-directo
covers: ["E10-REQ-07", "E10-REQ-08", "E10-REQ-09", "E10-REQ-10", "E10-REQ-11", "E10-REQ-12", "E10-REQ-13", "E10-REQ-14", "E10-REQ-15", "E10-REQ-16", "E10-REQ-17", "E10-REQ-18", "E10-REQ-19", "E10-REQ-20", "E10-REQ-21", "E10-REQ-22", "E10-REQ-23", "E10-REQ-24", "E10-REQ-25", "E10-REQ-26", "E10-REQ-63", "E10-REQ-64", "E10-REQ-65", "E10-REQ-66", "E10-REQ-67", "E10-REQ-68"]
okrs: []
invariants: [INV-1, INV-4, INV-6]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/visita.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/arch-epic-juntos-en-directo.md", "_bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md"]
after: [1]
refined: false
hitl: true
risk: high
---

# Cada Miembro ve quién está conectado

## Description

Cada Miembro ve un punto en el avatar de quien tiene el juego abierto ahora. Lo enciende el Administrador de cada Familia, apagado por defecto (el Administrador del Clan puede apagarlo en cualquiera); cada persona sabe si su Familia se ve y puede ocultarse en su dispositivo. No hay «última conexión», lista de conectados ni historial.

**Riesgo alto:** la presencia dice cuándo está jugando un niño (R-E10-01), trae tiempo real y añade el Durable Object a la plataforma.

**Sin confirmar (`refined: false`):** la historia está escrita completa, pero no se construye hasta que el resultado del spike 10.1 y lo construido en E07 y E08 la confirmen.

## Requirements

- **E10-REQ-07 – Conectar es una ruta con política:** WHEN un Miembro activo con sesión y sin PIN temporal llama a `GET /api/live` con `Upgrade: websocket` desde `PUBLIC_ORIGIN`, el Sistema deberá autorizar la acción `live.connect` en la tubería normal, sin renovar la sesión, y entregar la conexión al Durable Object con el actor ya resuelto.
- **E10-REQ-08 – Sin permiso no hay canal:** IF `GET /api/live` llega sin sesión, con PIN temporal o con un `Origin` distinto de `PUBLIC_ORIGIN`, THEN el Sistema deberá responder `unauthenticated`, `forbidden` o `forbidden` respectivamente por HTTP sin abrir el WebSocket.
- **E10-REQ-09 – Directo apagado:** WHILE `LIVE_ENABLED` está apagado en `AppConfig`, el Sistema deberá responder `not_found` a `GET /api/live`, con o sin cabecera de subida.
- **E10-REQ-10 – Sala del clan:** El Sistema deberá aceptar los WebSockets de todos los Miembros en una sola instancia de Durable Object (con la API de hibernación si 10.1 lo confirma), sin estado de juego ni acceso a D1, que guarda en el adjunto de cada conexión solo `{ memberId, familyId, sessionId, visible, connectedAt, presenceEnabled, presenceVersion }` y en memoria un contador de mensajes para el límite, que pasa al adjunto si 10.1 no confirma que la memoria sobrevive lo necesario.
- **E10-REQ-11 – Quién aparece conectado:** WHEN un socket se abre, el Sistema deberá enviarle `hello { v: 1, kind, you, online }` con `online` limitado a los Miembros visibles de Familias con la presencia activada más él mismo, y enviar `presence { memberId, online }` en cada cambio de esa lista.
- **E10-REQ-12 – Una presencia por Miembro:** WHEN un Miembro envía `visible { visible }` o cierra una de sus conexiones, el Sistema deberá tenerlo por conectado mientras le quede al menos una conexión visible.
- **E10-REQ-13 – Mensajes acotados:** IF un socket envía un mensaje de más de 1 KiB, un mensaje que no es de los tipos del contrato o más de 10 mensajes en 10 s, THEN el Sistema deberá cerrar esa conexión.
- **E10-REQ-14 – Cierre al revocar:** WHEN se confirma un lote que borra sesiones (salir, entrar, crear un perfil, canjear un código o liberar el pase con sesión abierta, elegir o cambiar el PIN, restablecer el PIN, cambiar el rol, retirar, reactivar, cerrar las sesiones de una Familia, el rescate del operador o el quinto fallo de PIN dentro de la sesión), el Sistema deberá publicar `closeSessions { sessionIds }` o `closeMember { memberId, exceptSessionId }`, con los ids leídos dentro del mismo comando, para que la sala cierre esas conexiones con `bye { reason: 'session' }`.
- **E10-REQ-15 – Cierre a los 30 minutos:** WHEN un socket lleva más de 30 minutos abierto, el Sistema deberá cerrarlo con `bye { reason: 'refresh' }` para que el cliente vuelva a pasar por la tubería.
- **E10-REQ-16 – Presencia de la Familia en los datos:** El Sistema deberá añadir, con una migración que solo añade, la columna `families.presence_enabled` con valor 0 por defecto.
- **E10-REQ-17 – Cambiar la presencia:** WHEN un Administrador con permiso para ese valor y con PIN reciente llama a `POST /api/families/{id}/presence` con `{ enabled }` (encender, solo quien administra esa Familia; apagar, también el Administrador del Clan en cualquiera), el Sistema deberá guardar el valor, anotar el suceso de seguridad `family_presence_changed` con ids y sin nombres y responder 200 `{ enabled }`.
- **E10-REQ-18 – Quién no puede cambiarla:** IF `POST /api/families/{id}/presence` llega de un Miembro, de un Administrador de Familia de otra Familia, del Administrador del Clan con `enabled` verdadero sobre una Familia que no administra o sin PIN reciente, THEN el Sistema deberá responder `forbidden`, `forbidden`, `forbidden` o `pin_required` respectivamente sin cambiar nada.
- **E10-REQ-19 – Cambiar la presencia con sockets abiertos:** WHEN se confirma `familyPresence.set`, el Sistema deberá publicar `presenceChanged { familyId, enabled, version }` con la `version` de la Familia, para que la sala ignore las señales con una versión menor que la última vista y envíe el cambio de `presence` de sus Miembros conectados.
- **E10-REQ-20 – Presencia sin persistencia:** El Sistema deberá mantener la presencia y el interruptor de cada dispositivo fuera de D1 y de los registros, sin «última conexión» ni historial.
- **E10-REQ-21 – Punto de presencia:** WHILE un Miembro figura como conectado, la web deberá mostrar en la esquina inferior derecha de su avatar un cuadrado `leaf` con borde `ink` y el texto para lector de pantalla «conectado».
- **E10-REQ-22 – Interruptores:** La web deberá ofrecer en «Mi Familia» el interruptor «Que el clan vea cuándo jugamos», apagado por defecto y con la explicación «Los demás verán un punto cuando alguien de casa esté jugando», y en «Yo» el interruptor «Que no se vea si estoy», guardado por Miembro en `localStorage` (`live.hidden.{memberId}`) y enviado en el mensaje `visible`.
- **E10-REQ-23 – Reconexión silenciosa:** IF el canal se cierra sin `bye { reason: 'off' }` o no llega a abrirse, THEN la web deberá reintentar tras 1 s, 2 s, 5 s, 15 s y después cada 60 s, con un retardo aleatorio añadido a cada espera, sin mostrar ningún aviso y sin impedir el juego.
- **E10-REQ-24 – Pruebas de API de la presencia:** Las pruebas de API deberán cubrir la política de `live.connect`, `familyPresence.read` y `familyPresence.set`, el suceso `family_presence_changed` y la publicación del cierre en cada comando de la tabla de revocación del arch-epic.
- **E10-REQ-25 – Pruebas del Durable Object:** Las pruebas de API deberán ejecutar en workerd, con el plugin de Vitest, la presencia con varias conexiones, la visibilidad por Familia, una señal de presencia con versión atrasada, el cierre a los 30 minutos, los límites de mensajes y la señal `shutdown`.
- **E10-REQ-26 – Prueba `@ci` de acceso:** La integración continua deberá ejecutar en `e2e/specs/live.spec.ts`, con la etiqueta `@ci`, «sin sesión no se abre el canal».
- **E10-REQ-63 – Saber si el directo está encendido:** IF `GET /api/live` llega con una sesión válida, sin cabecera de subida y con `LIVE_ENABLED` encendido, THEN el Sistema deberá responder `validation_failed`, de modo que la web distinga el directo encendido del apagado (`not_found`).
- **E10-REQ-64 – Apagar con conexiones abiertas:** IF `LIVE_ENABLED` se apaga con conexiones abiertas, THEN el Sistema deberá dejar de aceptar conexiones y de publicar y enviar a la sala la señal `shutdown`, con la que cierra todas con `bye { reason: 'off' }` y las webs vuelven al refresco de 60 s.
- **E10-REQ-65 – Cambios de visibilidad espaciados:** La web deberá enviar un cambio de `visible` como mucho una vez cada 10 s.
- **E10-REQ-66 – Leer la presencia de la Familia:** WHEN un Miembro de esa Familia o el Administrador del Clan llama a `GET /api/families/{id}/presence` (acción `familyPresence.read`, sin PIN reciente), el Sistema deberá responder 200 `{ enabled }`, y `forbidden` a quien no sea ninguno de los dos.
- **E10-REQ-67 – Saber si mi Familia se ve:** WHILE el directo está encendido, la web deberá mostrar en «Yo», junto a «Que no se vea si estoy», «El clan ve cuándo juega tu familia» o «El clan no ve cuándo juega tu familia» según el valor leído.
- **E10-REQ-68 – Puerto de publicación:** WHEN se confirma un lote con señales de cierre o de presencia, el Sistema deberá publicarlas por el puerto `LivePublisher` de `http/platform-ports.ts` con `waitUntil`, sin que un fallo al publicar cambie la respuesta del comando.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-4` (Sin texto libre entre Miembros), `INV-6` (Datos personales mínimos)
- Must not change: `Me`, `familyMembers.list` y su esquema estricto, el refresco de E02 y los lotes de E01 salvo publicar el cierre de sockets.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E10-REQ-07, 08, 09, 63 | Conectar con sesión; sin sesión, con PIN temporal y con otro `Origin`; sin subida con el directo encendido; con `LIVE_ENABLED` apagado | Canal abierto sin renovar la sesión; `unauthenticated`, `forbidden`, `forbidden`, `validation_failed` y `not_found` | Pruebas de API |
| E10-REQ-10, 11, 12 | Un Miembro con dos pestañas, otro oculto y una Familia sin presencia | `hello` y `presence` solo con visibles de Familias activadas y uno mismo; sigue conectado mientras quede una conexión visible; adjunto sin más campos | Pruebas en workerd |
| E10-REQ-13 | Un mensaje de 1025 bytes, un tipo desconocido y 11 mensajes en 10 s | La conexión se cierra en los tres casos | Pruebas en workerd |
| E10-REQ-14, 15, 68 | Cada comando de la tabla de revocación, un publicador que lanza y un socket de más de 30 minutos | `bye session` en las conexiones afectadas (al cambiar el PIN, la actual sigue); la misma respuesta del comando; `bye refresh` a los 30 minutos | Pruebas de API y en workerd |
| E10-REQ-16, 17, 18 | Aplicar la migración; encender como Administrador de la Familia; apagar y encender en otra como Administrador del Clan; probar como Miembro, como Administrador de otra y sin PIN reciente | 0 por defecto; 200 `{ enabled }` con `family_presence_changed`; apaga pero no enciende en la ajena; `forbidden`, `forbidden` y `pin_required` | Pruebas de API |
| E10-REQ-19, 20 | Apagar la presencia con sockets abiertos, enviar después una señal con versión menor y revisar D1 y registros | Salida de sus Miembros; la señal atrasada no la deshace; ni presencia ni interruptor de dispositivo guardados | Pruebas en workerd y revisión |
| E10-REQ-21, 22, 65 | Punto, interruptores, dos Miembros en la misma tableta y varios cambios de visibilidad en 10 s | Cuadrado `leaf` con borde `ink` y «conectado»; textos exactos; el de Familia apagado; cada Miembro conserva el suyo; como mucho un `visible` cada 10 s | Playwright y revisión en móvil |
| E10-REQ-66, 67 | Leer como Miembro de la Familia, como Administrador del Clan y como Miembro de otra | 200 `{ enabled }`, 200 y `forbidden`; «El clan ve cuándo juega tu familia» o «El clan no ve cuándo juega tu familia» | Pruebas de API y Playwright |
| E10-REQ-23 | Cortar el canal en una red móvil | Reintentos a 1, 2, 5, 15 y 60 s, con retardo aleatorio, sin aviso y el juego sigue | Playwright y revisión en móvil |
| E10-REQ-64 | Apagar `LIVE_ENABLED` con conexiones abiertas | `bye off`, sin reconexión, refresco de 60 s y nada publicado después | Pruebas en workerd |
| E10-REQ-24, 25, 26 | Ejecutar la suite y el recorrido `@ci` | Pruebas en verde y «sin sesión no se abre el canal» | CI |

**Verify:** En `preview`, con la presencia activada en las dos Familias, un Miembro de «Olivo Uno» ve el punto de otro de «Olivo Dos» y deja de verlo al apagar «Que el clan vea cuándo jugamos».

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/epic-juntos-en-directo.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/visita.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-1, AD-14, AD-16, AD-18, AD-20 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/arch-epic-juntos-en-directo.md (AD-120, AD-121, AD-122, AD-123, AD-125 y AD-126)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/contract.yaml

## Notes

- Orden de construcción: segunda entrada, tras el spike 10.1. No va en paralelo con ninguna otra entrada de E10.
- Choca en `apps/api/wrangler.jsonc` (enlace del Durable Object y migración de clase), `http/platform-ports.ts`, `policy.ts`, la tabla de rutas, los lotes de `features/clan` que borran sesiones, los avatares, el número de migración (orientativo: `0016_family_presence.sql`, sin huecos) y `e2e/support/labels.ts`.
- Pasos de persona: comprobar en `preview`, con móviles, el punto, la hibernación y el comportamiento en red móvil.
- Los valores de reconexión, tamaño, mensajes, 30 minutos y latido son de trabajo hasta que el spike 10.1 los confirme. La API de hibernación y que la memoria de la sala sobreviva también.
- El puerto `LivePublisher` nace en esta historia; la 10.3 le añade los avisos de hechos.
- Aplazado al spike 10.1 y al nuevo refinamiento: el tope de conexiones por Miembro (valor de trabajo: 3), la detección de conexiones muertas (latido cada 30 s y cierre a los dos perdidos), dónde se ejecuta la sala y la jurisdicción `eu` y el comportamiento al agotar una cuota.
- Al volver a refinar: qué enseña «Mi Familia» al Administrador del Clan en una Familia ajena, donde solo puede apagar.
