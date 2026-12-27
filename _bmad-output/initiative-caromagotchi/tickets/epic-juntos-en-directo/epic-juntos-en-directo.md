---
type: epic
title: "Juntos en directo"
parent: initiative-caromagotchi
covers: ["CAP-9"]
okrs: [OKR-3]
invariants: [INV-1, INV-4, INV-6, INV-8, INV-10]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md"]
companions: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/arch-epic-juntos-en-directo.md", "_bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/contract.yaml"]
after: []
refined: true
risk: high
---

# Juntos en directo

## Decisiones del orquestador pendientes de revisión

Estas decisiones fijan el alcance de la presencia, los avisos y la Cita en directo; el responsable de producto puede cambiarlas.

- **D-E10-01:** El directo no cambia las reglas: todo cambio de juego sigue siendo un comando que el servidor resuelve contra D1 (INV-10, AD-4) y el canal solo avisa de que algo cambió y dice quién está conectado, sin estadísticas, resultados ni nombres. Alternativas: que el canal lleve el estado o resuelva acciones. Motivo: mantiene un solo camino para cambiar el estado. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E10-02:** Presencia: un punto en la esquina del avatar de quien tiene el juego abierto ahora, sin «última conexión», lista de conectados ni historial. Alternativas: una lista «En línea». Motivo: basta para saber si se puede quedar y no expone hábitos. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E10-03:** La presencia de una Familia solo se ve si la enciende el Administrador de esa Familia con «Que el clan vea cuándo jugamos», apagado por defecto; el Administrador del Clan puede apagarla en cualquier Familia y encenderla solo en la que administra. Todo Miembro puede saber si su Familia se ve y ocultarse en su dispositivo con «Que no se vea si estoy». Alternativas: visible por defecto, decidida por cada Miembro o encendida también por el Administrador del Clan en cualquier Familia. Motivo: son datos de menores y decide un adulto de su casa. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E10-04:** Avisos en lugar de sondeo: con el canal abierto la web sustituye el refresco de 60 s por los avisos, que releen por HTTP solo lo que indican (como mucho una vez por pantalla cada 5 s), más un refresco cada 5 minutos y al recuperar el foco, porque el decaimiento no genera avisos; sin canal sigue el refresco de E02. Alternativas: mantener solo el sondeo, exigir el canal o quitar todo refresco con el canal abierto. Motivo: el juego funciona igual sin directo y los medidores no se quedan atrás. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E10-05:** Cita en directo: con los dos dueños conectados y visibles, quien visita puede invitar, la otra persona acepta o no en 60 s y, si acepta, la Cita se resuelve con el comando, las reglas y el Límite de E07 y los dos ven la misma escena; si no, no pasa nada y la Cita normal sigue disponible. La Cita en directo no da más puntos de Amistad. Alternativas: que dé un punto extra. Motivo: no castigar a quien no puede coincidir (familiares lejos, horarios). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E10-06:** Invitaciones acotadas: una pendiente por persona y como mucho una por minuto, sin guardarlas ni sacarlas en el Muro; todo resultado negativo llega a los 60 s, sin motivo, y se lee «Ahora no puede», tanto si la otra persona dice que no como si no está conectada, está oculta, su Familia no se ve, ya tiene una invitación, se supera el límite, no contesta o quien invita cancela. Alternativas: invitaciones sin tope, guardadas o con el motivo del rechazo. Motivo: evita la insistencia, no deja rastro de un «no» y no sirve para averiguar quién está. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E10-07:** Sin texto ni voz: el directo no añade chat, reacciones nuevas ni indicador de «escribiendo»; los Emotes siguen siendo los de E06. Alternativas: un chat o reacciones en directo. Motivo: INV-4. Decidido por el orquestador; pendiente de revisión del responsable de producto.

### Decisiones de riesgo

- **RIESGO – R-E10-01 Datos de menores:** la presencia y los avisos dicen en qué momento está jugando un niño. Se decide lo conservador: presencia apagada por defecto y encendida por el adulto que administra la Familia, nunca guardada en D1 ni en registros, sin «última vez», visible solo para Miembros con sesión del mismo clan y ocultable en cada dispositivo; además, quien no ve conectado al autor de un hecho no recibe aviso de él. Riesgo que queda: el dueño del Carogotchi afectado recibe el aviso y sabe quién actuó y cuándo, lo mismo que le dirán el Muro y «Mientras no estabas». Alternativas: presencia visible por defecto o avisar a todos ocultando solo el autor. Motivo: un aviso sin autor seguiría delatando que alguien juega. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **RIESGO – R-E10-02 Coste (OKR-5):** los Durable Objects tienen cuota gratuita diaria; si las medidas del spike indican que el directo obliga a pagar, la decisión de seguir es del responsable de producto. Workers Paid cuesta 5 USD al mes (AD-21 exige compararlo). Alternativas: aceptar el pago de antemano o descartar el directo sin medir. Motivo: el coste no se conoce sin medir. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **RIESGO – R-E10-03 Irreversible:** ninguna decisión lo es: apagar el directo con la variable de configuración cierra las conexiones abiertas y devuelve el juego al refresco de 60 s sin migrar nada. Alternativas: no tener interruptor. Motivo: permite retirar el directo sin perder datos. Decidido por el orquestador; pendiente de revisión del responsable de producto.

## Alcance de este refinamiento

La épica llega refinada a nivel de decisión, solo hasta donde hoy se puede decidir con honestidad.

**Decidido:** qué se construye (requisitos), las decisiones de producto y de privacidad, la arquitectura a nivel de decisión (quién es la autoridad, qué viaja por el canal y cómo se autentica y se cierra), el modelo de mensajes, las rutas y su política, las carreras conocidas, el corte en historias y cómo se ejecuta el spike.

**Aplazado, con su motivo:**

1. **Medidas del plan gratuito y supuestos de plataforma** (peticiones por conexión y mensaje, hibernación y memoria, CPU, latencia): hasta el spike 10.1, porque no se pueden conocer sin desplegar.
2. **Detalle de las pantallas de la Cita en directo:** hasta que E07 y E08 estén construidas, porque depende de la escena de Cita y de la Visita tal como queden. Se concreta al volver a refinar la 10.4.
3. **Ajuste de reconexión, límites de tamaño y de mensajes:** hasta el spike 10.1; los valores de aquí son de trabajo.
4. **Traducción a la reserva de AWS:** solo el esquema, porque AD-21 no permite construirla sin un motivo.
5. **Dónde se ejecuta la sala y si se puede fijar en la jurisdicción `eu`:** hasta el spike 10.1. La presencia es un dato de menores y AD-16 exige `eu` para D1.
6. **Detección de conexiones muertas** (valor de trabajo: latido cada 30 s y cierre a los dos perdidos): hasta el spike 10.1, que mide si el latido cabe.
7. **Tope de conexiones por Miembro** (valor de trabajo: 3): hasta el spike 10.1 y el nuevo refinamiento de la 10.2, que fijan qué pasa con la cuarta.
8. **Cuánto tiempo se puede cancelar una invitación aceptada:** al volver a refinar la 10.4, con la escena de Cita construida.
9. **Qué pasa al agotar una cuota del Durable Object** (lo previsto es que la web vuelva al sondeo): hasta que el spike 10.1 compruebe cómo falla.
10. **Que quien vio la Cita en directo no la vuelva a ver en «Mientras no estabas»:** al volver a refinar la 10.4, porque depende de E08 construida.
11. **Cuánto espera la persona invitada tras aceptar** (valor de trabajo: 20 s): al volver a refinar la 10.4.

**Cuándo es construible la 10.1:** cuando se cumpla la condición de inicio del PRD (OKR-3 en Good y el clan lo pide) y estén construidas las historias 7.2 y 8.2. La primera parte la comprueba una persona. Las historias 10.2, 10.3 y 10.4 están escritas con sus requisitos y llevan `refined: false` en su archivo hasta que el resultado del spike y lo construido en E07 y E08 las confirmen.

## Description

Épica E10 del PRD, fase posterior al MVP. Los Miembros ven quién está conectado y comparten Citas en directo. El servidor sigue siendo la única autoridad: un canal en directo, sobre un solo Durable Object (que una sola instancia baste es un supuesto que mide el spike), avisa de que algo cambió y dice quién está conectado. Solo se empieza con OKR-3 en Good y el clan pidiendo coincidir en línea. Las decisiones de diseño están en el arch-epic (AD-120 a AD-129) y en DESIGN.md y EXPERIENCE.md.

## Outcome

Los Miembros ven quién está conectado y comparten Citas en directo.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-3 | **Interacciones entre familias:** Ayudas, Regalos y Citas entre Familias distintas, por Miembro y semana | 0 | 0,5 (15 en total con 30 Miembros) | 1 (30) | 2 (60) | Consulta semanal de Interacciones cuyo autor y dueño son de Familias distintas. Los Emotes no cuentan | S4 |

Banda objetivo: Good; mínimo aceptable: Passable, leída en las semanas 5 a 8 tras la apertura. Alcanzar Good es además la condición para empezar la épica.

## Invariants

- **INV-1 – Acceso solo del clan:** SI una petición no pertenece a la sesión de un Miembro, ENTONCES el Sistema deberá denegar el acceso a los datos del Clan. Única excepción: tras presentar un Código de Familia válido, se ven los nombres y avatares de esa Familia para elegir perfil (A-6).
- **INV-4 – Sin texto libre entre Miembros:** El Sistema deberá limitar la comunicación entre Miembros a Emotes predefinidos. Los nombres de Miembro y de Carogotchi son etiquetas, no mensajes (A-7).
- **INV-6 – Datos personales mínimos:** El Sistema deberá guardar como únicos datos personales de un Miembro su nombre visible y su avatar. El PIN es una credencial y nunca se muestra.
- **INV-8 – Interacciones con límite:** SI un Miembro supera el Límite diario de un tipo de Interacción, ENTONCES el Sistema deberá rechazar esa Interacción.
- **INV-10 – Estado compartido único:** El Sistema deberá resolver toda acción contra el estado compartido del Clan, nunca contra una copia guardada en un dispositivo. Esta regla deja abierto el camino al tiempo real (A-8).

## Requirements

**Historia 10.1 – Medir los avisos en directo en el plan gratuito**

- **E10-REQ-01 – Prototipo aparte:** WHEN empieza la medición, el spike deberá desplegar una rama desechable del Worker del producto como un Worker aparte con nombre `caromagotchi-live-spike`, con su propia D1 de datos inventados y un secreto de acceso.
- **E10-REQ-02 – Qué se mide:** WHILE la carga está en marcha, el spike deberá medir, filtrando por ese Worker, las peticiones al Worker, las peticiones y la duración del Durable Object, las filas leídas y escritas de D1, la CPU por petición (percentil 95 y máximo), la latencia del aviso (percentil 50 y 95) y las reconexiones fallidas.
- **E10-REQ-03 – Seguir:** WHEN tiene las medidas, el spike deberá dictaminar «seguir» solo si cada recurso, sumado el uso estimado de producción, queda en el 50 % o menos de su cuota gratuita diaria (entre ellas 100 000 peticiones al Worker por cuenta, 100 000 al Durable Object y 5 millones de filas leídas), la CPU tiene un percentil 95 de 5 ms o menos sin ningún máximo que llegue a 10 ms y la latencia del aviso tiene un percentil 95 de 2 s o menos.
- **E10-REQ-04 – Resultado escrito:** WHEN termina la medición, el spike deberá rellenar las tablas de «Resultado» de su archivo con las medidas, el dictamen y la confirmación o corrección de AD-120 a AD-129 y de los valores de trabajo, trasladando cada corrección al arch-epic de E10.
- **E10-REQ-05 – Ajustar:** IF algo queda entre el 50 % y el 100 % de su límite o la latencia supera su umbral, THEN el spike deberá dictaminar «ajustar» y escribir, antes de que se construya la historia 10.2, el cambio de diseño que lo devuelve a los umbrales (por ejemplo, avisos solo de presencia y de Citas).
- **E10-REQ-06 – Parar y decidir:** IF algo no cabe sin pagar ni con un recorte del diseño, THEN el spike deberá dictaminar «parar» y llevar la decisión al responsable de producto, que la escribe comparando con Workers Paid (5 USD al mes, AD-21) y con OKR-5 (R-E10-02).

**Historia 10.2 – Cada Miembro ve quién está conectado**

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

**Historia 10.3 – Lo que pasa en el clan se ve al momento**

- **E10-REQ-27 – Publicar los hechos confirmados:** WHEN `commitBatch` confirma un lote con hechos, el Sistema deberá entregar al puerto `LivePublisher.publish` un aviso por cada hecho confirmado, y ninguno si el lote falla.
- **E10-REQ-28 – Un fallo al publicar no rompe el comando:** IF publicar un aviso falla, THEN el Sistema deberá responder al comando ya confirmado igual que si no hubiera fallado, publicando con `waitUntil` del adaptador.
- **E10-REQ-29 – Qué viaja en un aviso:** El Sistema deberá enviar cada aviso entero, como `notice { v: 1, kind, seq, type, carogotchiIds, ownerId, actorId }`, solo con ids, sin nombres, estadísticas ni resultados, con `actorId` nulo únicamente en un hecho sin autor.
- **E10-REQ-30 – Quién puede recibir un aviso:** WHEN se publica un aviso, el Sistema deberá ofrecer a todos los conectados los de hechos que el Muro del Clan mostraría y los demás solo al autor y al dueño del Carogotchi afectado, que reciben siempre los suyos.
- **E10-REQ-31 – Carogotchis ocultos:** IF un hecho es sobre un Carogotchi oculto (su dueño está retirado o el Carogotchi descansa), THEN el Sistema deberá omitir su difusión.
- **E10-REQ-32 – Un aviso no da permiso:** WHEN la web lee datos tras un aviso, el Sistema deberá aplicar a esa lectura la política de siempre.
- **E10-REQ-33 – Avisos y refresco lento:** WHILE el canal está abierto, la web deberá sustituir el refresco de cada 60 s por la relectura de lo que cada aviso indica más un refresco cada 5 minutos y al recuperar el foco.
- **E10-REQ-34 – Refresco de reserva:** WHILE el canal está caído o el navegador no lo admite, la web deberá refrescar como en E02, al recuperar el foco y cada 60 s con la pestaña visible.
- **E10-REQ-35 – Ponerse al día:** WHEN el canal vuelve a conectar, la web deberá volver a leer la pantalla actual.
- **E10-REQ-36 – Versión más antigua:** IF una lectura provocada por un aviso trae una `version` menor que la mostrada, THEN la web deberá descartarla.
- **E10-REQ-37 – Pruebas de API de los avisos:** Las pruebas de API deberán comprobar, con una implementación de `LivePublisher` que guarda en una lista y con la sala en workerd, un aviso por hecho confirmado, ninguno si el lote falla, el fallo al publicar, que ningún aviso lleva nombres ni estadísticas y que quien no ve conectado al autor no lo recibe.
- **E10-REQ-38 – El juego sin directo:** La integración continua deberá ejecutar en `e2e/specs/live-notices.spec.ts` que, con `LIVE_ENABLED` apagado, el juego muestra con el refresco los cambios hechos desde otro dispositivo.

**Historia 10.4 – Dos Miembros comparten una Cita en directo**

- **E10-REQ-39 – Botón «Cita en directo»:** WHILE los dos dueños figuran como conectados, la web deberá mostrar en la Visita el botón «Cita en directo» junto a «Cita».
- **E10-REQ-40 – Enviar la invitación:** WHEN quien visita envía `invite { toMemberId, carogotchiId, withCarogotchiId }`, el Sistema deberá devolverle siempre un acuse `invite` con un `inviteId` y entregar a la persona invitada, solo si puede recibirla, `invite { inviteId, fromMemberId, carogotchiId, withCarogotchiId, expiresAt }` con una caducidad de 60 s, guardada solo en la memoria de la sala (en el adjunto de la conexión si 10.1 no confirma que la memoria sobrevive).
- **E10-REQ-41 – Esperar respuesta:** WHEN quien invita ha enviado la invitación, la web deberá mostrar «Esperando a {nombre}…» con «Cancelar», que envía `inviteCancel { inviteId }` y vuelve a la Visita sin enviar el comando de Cita.
- **E10-REQ-42 – Banda de invitación:** WHEN llega una invitación, la web deberá mostrar la banda «{nombre} te invita a una cita» con «¡Vamos!» y «Ahora no», como región viva y utilizable con teclado.
- **E10-REQ-43 – Rechazo uniforme:** IF la invitación no puede entregarse (la otra persona no está conectada, está oculta, su Familia no muestra la presencia, hay una pendiente o se supera el límite), se rechaza, caduca o se cancela, THEN el Sistema deberá enviar a quien invitó solo `inviteResult { inviteId, accepted: false }`, sin motivo y al cumplirse los 60 s.
- **E10-REQ-44 – Un solo texto de rechazo:** IF quien invitó recibe `inviteResult { accepted: false }`, THEN la web deberá mostrar «Ahora no puede» y dejar disponible la Cita normal.
- **E10-REQ-45 – Invitaciones acotadas:** IF una persona con una invitación pendiente, una pareja con una pendiente o quien ya ha invitado en el último minuto envía otra, THEN el Sistema deberá descartarla sin entregarla, guardarla ni mostrarla en el Muro.
- **E10-REQ-46 – Aceptar resuelve la Cita normal:** WHEN quien invitó recibe `inviteResult { accepted: true }`, la web deberá enviar `POST /api/carogotchis/{id}/date` de E07 con el campo opcional `inviteId`, con las mismas reglas, el mismo Límite diario de quien invita y sin puntos de Amistad de más.
- **E10-REQ-47 (OKR-3) – La Cita en directo cuenta como Cita:** WHEN se acepta el comando de Cita con `inviteId`, el Sistema deberá registrar `interaction.date` igual que en la Cita asíncrona, de modo que sume en `okr3CrossFamily`.
- **E10-REQ-48 – La misma escena:** WHEN se publica el `notice` de esa Cita con su `inviteId`, la web deberá reproducir en los dos móviles la escena de Cita de E07 con los datos leídos por HTTP, con el retraso del aviso (objetivo que mide el spike: percentil 95 de 2 s) y respetando «Menos movimiento».
- **E10-REQ-49 – Cita en directo rechazada:** IF la Cita aceptada se rechaza (Límite agotado o Carogotchi dormido, entre otros motivos de E07), THEN la web de quien invitó deberá mostrar el motivo de E07 y enviar `inviteCancel { inviteId }`.
- **E10-REQ-50 – Pruebas de la invitación:** Las pruebas de API deberán cubrir en workerd la entrega de la invitación, la aceptación, el mismo resultado negativo a los 60 s en cada caso de rechazo, la segunda invitación de la pareja, la de antes de un minuto y una respuesta o cancelación de quien no corresponde.
- **E10-REQ-51 – Prueba `@ci` de la Cita en directo:** La integración continua deberá ejecutar en `e2e/specs/live-date.spec.ts`, con la etiqueta `@ci`, «dos Miembros ven la misma Cita en directo» con dos contextos de navegador.
- **E10-REQ-52 – Dos casas, dos móviles:** Una persona deberá comprobar en `preview`, con dos móviles en casas distintas, que los dos Miembros ven la misma Cita con el retraso del aviso.

**Añadidos tras la revisión – Historia 10.1 – Medir los avisos en directo en el plan gratuito**

- **E10-REQ-53 – Cuándo se puede medir:** IF no se cumple la condición de inicio del PRD o no están construidas las historias 7.2 y 8.2, THEN una persona, quien mantiene el juego, deberá dejar el spike sin empezar.
- **E10-REQ-54 – Ni `preview` ni `production`:** El spike deberá dejar `preview` y `production` sin ningún despliegue, dato ni migración de clase suyos.
- **E10-REQ-55 – Conexiones de la carga:** WHEN se lanza la carga desde la máquina de quien ejecuta el spike, el spike deberá mantener 30 conexiones durante 24 horas, cada una renovada cada 30 minutos (1 440 reconexiones al día en total) y con un cambio de `visible` por hora.
- **E10-REQ-56 – Avisos de la carga:** WHILE las 30 conexiones están abiertas, el spike deberá publicar 2 000 avisos en las 24 horas, la mitad de ellos en un tramo de 3 horas.
- **E10-REQ-57 – Relecturas de la carga:** WHEN llega un aviso, el spike deberá hacer que 10 de las 30 conexiones vuelvan a leer el Muro por HTTP.
- **E10-REQ-58 – Con y sin latido:** El spike deberá ejecutar la carga en dos pasadas, la primera con un latido cada 30 s y la segunda sin latido.
- **E10-REQ-59 – Techo de aborto:** IF cualquier cuota de la cuenta pasa del 50 % durante la carga, THEN el spike deberá cortar la prueba.
- **E10-REQ-60 – Supuestos de plataforma:** El spike deberá responder sí o no, con su prueba, a cada supuesto de plataforma A-E10-19 a A-E10-29 del arch-epic.
- **E10-REQ-61 – Una hora con dos móviles:** Una persona deberá usar el prototipo durante una hora con dos móviles reales en red móvil y anotar caídas, reconexiones y lo que pasa con la pantalla apagada.
- **E10-REQ-62 – Limpieza:** WHEN el resultado está escrito, el spike deberá borrar el Worker `caromagotchi-live-spike`, su D1, sus secretos y su migración de clase.

**Añadidos tras la revisión – Historia 10.2 – Cada Miembro ve quién está conectado**

- **E10-REQ-63 – Saber si el directo está encendido:** IF `GET /api/live` llega con una sesión válida, sin cabecera de subida y con `LIVE_ENABLED` encendido, THEN el Sistema deberá responder `validation_failed`, de modo que la web distinga el directo encendido del apagado (`not_found`).
- **E10-REQ-64 – Apagar con conexiones abiertas:** IF `LIVE_ENABLED` se apaga con conexiones abiertas, THEN el Sistema deberá dejar de aceptar conexiones y de publicar y enviar a la sala la señal `shutdown`, con la que cierra todas con `bye { reason: 'off' }` y las webs vuelven al refresco de 60 s.
- **E10-REQ-65 – Cambios de visibilidad espaciados:** La web deberá enviar un cambio de `visible` como mucho una vez cada 10 s.
- **E10-REQ-66 – Leer la presencia de la Familia:** WHEN un Miembro de esa Familia o el Administrador del Clan llama a `GET /api/families/{id}/presence` (acción `familyPresence.read`, sin PIN reciente), el Sistema deberá responder 200 `{ enabled }`, y `forbidden` a quien no sea ninguno de los dos.
- **E10-REQ-67 – Saber si mi Familia se ve:** WHILE el directo está encendido, la web deberá mostrar en «Yo», junto a «Que no se vea si estoy», «El clan ve cuándo juega tu familia» o «El clan no ve cuándo juega tu familia» según el valor leído.
- **E10-REQ-68 – Puerto de publicación:** WHEN se confirma un lote con señales de cierre o de presencia, el Sistema deberá publicarlas por el puerto `LivePublisher` de `http/platform-ports.ts` con `waitUntil`, sin que un fallo al publicar cambie la respuesta del comando.

**Añadidos tras la revisión – Historia 10.3 – Lo que pasa en el clan se ve al momento**

- **E10-REQ-69 – Un aviso no delata a nadie:** IF quien hizo el hecho no se ve como conectado para un receptor (su Familia tiene la presencia apagada o no tiene ninguna conexión visible), THEN el Sistema deberá no enviarle ningún aviso de ese hecho, salvo que sea el propio autor o el dueño del Carogotchi afectado.
- **E10-REQ-70 – Relecturas agrupadas:** WHEN los avisos piden releer, la web deberá agrupar las lecturas en una por pantalla cada 5 s como mucho, con un retardo aleatorio de 0 a 2 s.

**Añadidos tras la revisión – Historia 10.4 – Dos Miembros comparten una Cita en directo**

- **E10-REQ-71 – Cada respuesta, de quien corresponde:** IF llega un `inviteAnswer` de alguien que no es la persona invitada o un `inviteCancel` de alguien que no invitó, THEN el Sistema deberá ignorarlo.
- **E10-REQ-72 – Invitación desconocida:** IF llega un mensaje con un `inviteId` que la web no conoce, THEN la web deberá ignorarlo.
- **E10-REQ-73 – Cancelar o retirar la invitación:** WHEN quien invitó envía `inviteCancel` de una invitación entregada, el Sistema deberá enviar a la persona invitada `inviteResult { inviteId, accepted: false }`, que su web muestra como «Ahora no puede».

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Medir los avisos en directo en el plan gratuito | E10-REQ-01, E10-REQ-02, E10-REQ-03, E10-REQ-04, E10-REQ-05, E10-REQ-06, E10-REQ-53, E10-REQ-54, E10-REQ-55, E10-REQ-56, E10-REQ-57, E10-REQ-58, E10-REQ-59, E10-REQ-60, E10-REQ-61, E10-REQ-62 | INV-6, INV-10 |  |
| **S2** | Cada Miembro ve quién está conectado | E10-REQ-07, E10-REQ-08, E10-REQ-09, E10-REQ-10, E10-REQ-11, E10-REQ-12, E10-REQ-13, E10-REQ-14, E10-REQ-15, E10-REQ-16, E10-REQ-17, E10-REQ-18, E10-REQ-19, E10-REQ-20, E10-REQ-21, E10-REQ-22, E10-REQ-23, E10-REQ-24, E10-REQ-25, E10-REQ-26, E10-REQ-63, E10-REQ-64, E10-REQ-65, E10-REQ-66, E10-REQ-67, E10-REQ-68 | INV-1, INV-4, INV-6 |  |
| **S3** | Lo que pasa en el clan se ve al momento | E10-REQ-27, E10-REQ-28, E10-REQ-29, E10-REQ-30, E10-REQ-31, E10-REQ-32, E10-REQ-33, E10-REQ-34, E10-REQ-35, E10-REQ-36, E10-REQ-37, E10-REQ-38, E10-REQ-69, E10-REQ-70 | INV-1, INV-4, INV-6, INV-10 |  |
| **S4** | Dos Miembros comparten una Cita en directo | E10-REQ-39, E10-REQ-40, E10-REQ-41, E10-REQ-42, E10-REQ-43, E10-REQ-44, E10-REQ-45, E10-REQ-46, E10-REQ-47, E10-REQ-48, E10-REQ-49, E10-REQ-50, E10-REQ-51, E10-REQ-52, E10-REQ-71, E10-REQ-72, E10-REQ-73 | INV-1, INV-4, INV-8, INV-10 | OKR-3 |

## Done when

- Dos Miembros en casas distintas ven la misma Cita a la vez (comprobación del PRD, entendida con el retraso del aviso que mide el spike), verificado por una persona en `preview` con dos móviles.
- La condición de inicio del PRD quedó comprobada antes de construir: OKR-3 en Good y el clan pidiendo coincidir en línea.
- El spike 10.1 dejó escritas las medidas y el dictamen en su archivo, con el arch-epic corregido, antes de construir la 10.2.
- Ni D1 ni los registros contienen presencia: solo existe el valor `presence_enabled` de cada Familia.
- Con `LIVE_ENABLED` apagado el juego funciona sin cambios, con el refresco de cada 60 s y sin migrar nada, también si había conexiones abiertas.

## Plan de oleadas

Análisis de la fase 2 de `docs/process/epic-loop.md`, 2026-12-27. El orden y las dependencias mandan en `tickets/tickets.toml`; esta sección añade propiedad de archivos, pistas y pasos de persona. Es provisional desde la 10.2 hasta que el spike la confirme.

### Grafo y orden

```mermaid
flowchart LR
  PRD["Persona: OKR-3 en Good y el clan lo pide"] --> S1
  E72["7.2 Huevos de amistad (E07)"] --> S1["10.1 Spike"]
  E82["8.2 Mientras no estabas (E08)"] --> S1
  S1 --> S2["10.2 Presencia"] --> S3["10.3 Avisos"] --> S4["10.4 Cita en directo"]
```

Sin ciclos y sin paralelismo dentro de la épica: `10.1 → 10.2 → 10.3 → 10.4`.

### Historias de contrato

- **10.1** confirma o corrige AD-120 a AD-129 y los valores de trabajo.
- **10.2** fija los mensajes del canal, `GET /api/live`, `familyPresence.read`, `familyPresence.set`, la columna `presence_enabled` y el puerto `LivePublisher`.
- **10.3** añade a `LivePublisher` los avisos de hechos (`notice`).

### Cómo trabajan las dos pistas

Valen las reglas de «Cómo trabajan las dos pistas» de `epic-entrar-en-el-clan` y lo que añade `epic-cuidar-un-carogotchi`. Además:

- La entrada 10.1 es un spike: no tiene pistas ni fusiona código de producto.
- Las pruebas del Durable Object se ejecutan en workerd con el plugin de Vitest.
- El paso 0 de cada historia con pruebas de API añade su carpeta a `apps/api/vitest.config.ts`.

### Oleadas

| Oleada | Entrada | Tras | Riesgo |
| --- | --- | --- | --- |
| 1 | 10.1 Medir los avisos en directo en el plan gratuito | 7.2, 8.2 | Alto: plataforma nueva y coste |
| 2 | 10.2 Cada Miembro ve quién está conectado | 10.1 | Alto: presencia de menores |
| 3 | 10.3 Lo que pasa en el clan se ve al momento | 10.2 | Alto: punto de confirmación de todos los comandos |
| 4 | 10.4 Dos Miembros comparten una Cita en directo | 10.3 | Alto: tiempo real sobre un comando con Límite |

### Archivos y contratos por historia

| Entrada | Carpetas y archivos que crea (C) o amplía (A) | Contratos que crea | Contratos que consume |
| --- | --- | --- | --- |
| 10.1 | C: rama desechable desplegada como `caromagotchi-live-spike`, que no se fusiona. A: el archivo del spike y el arch-epic de E10 | Ninguno | Ninguno |
| 10.2 | C: Durable Object en `platform/cloudflare/`, migración `0016_family_presence.sql`. A: `apps/api/wrangler.jsonc`, `http/platform-ports.ts`, `policy.ts`, tabla de rutas, `features/clan`, web de «Mi Familia», «Yo» y avatares | Mensajes del canal, rutas `live.connect`, `familyPresence.read` y `familyPresence.set`, `LivePublisher` | Sesión, política y lotes de E01 |
| 10.3 | A: `http/platform-ports.ts`, `store/commit-batch.ts`, `platform/cloudflare/`, web de las pantallas que se refrescan | `notice` | `LivePublisher` de 10.2, hechos con `seq` de `commitBatch`, `version` de E02 |
| 10.4 | A: Durable Object, `features/friendship`, `contracts/src/interactions.ts`, web de la Visita | `invite`, `inviteAnswer`, `inviteCancel`, `inviteResult` e `inviteId` | Ruta `carogotchi.date` y escena de Cita de E07 y E08 |

Los números de migración son orientativos porque una prueba exige que no haya huecos: se toma el siguiente libre al fusionar.

### Dónde viven los tests de aceptación

| Historia | Vitest (pista de tests) | Playwright (pista de tests) | Pista de implementación |
| --- | --- | --- | --- |
| 10.2 | `apps/api/test/live-presence/**` | `e2e/specs/live.spec.ts` | Archivos de la fila 10.2 |
| 10.3 | `apps/api/test/live-notices/**` | `e2e/specs/live-notices.spec.ts` | Archivos de la fila 10.3 |
| 10.4 | `apps/api/test/live-date/**` | `e2e/specs/live-date.spec.ts` | Archivos de la fila 10.4 |

`@ci` marca solo «sin sesión no se abre el canal» y «dos Miembros ven la misma Cita en directo». Las cuotas reales, la hibernación y las redes móviles no se verifican en local.

### Pasos de persona y verificación local

| Entrada | Solo una persona | Un agente construye y verifica en local |
| --- | --- | --- |
| 10.1 | Comprobar la condición de inicio, desplegar `caromagotchi-live-spike`, lanzar la carga, leer el panel de uso, la hora con dos móviles y firmar el dictamen | El prototipo y el guion de carga |
| 10.2 | Comprobar en móviles la red móvil y la hibernación en `preview` | Todo lo demás, con pruebas en workerd |
| 10.3 | Ninguno | Todo |
| 10.4 | Dos móviles en casas distintas | Todo lo demás, con dos contextos de navegador |

### Qué puede ir en paralelo y dónde choca

- **Dentro de la épica:** ninguna entrada va en paralelo con otra.
- **Con el resto:** choca en `apps/api/wrangler.jsonc` (enlace del Durable Object y migración de clase), `apps/api/src/http/platform-ports.ts`, `apps/api/src/store/commit-batch.ts` (punto de publicación), `apps/api/src/http/policy.ts`, `features/clan` (lotes que borran sesiones), la Visita y los avatares.
- **Migraciones:** `0016_family_presence.sql` es un número orientativo; una prueba exige numeración sin huecos.

## Boundaries

- Non-goal: chat, voz, reacciones nuevas o indicador de «escribiendo»; no tiene épica (INV-4). Los Emotes son de epic-visitar-y-ayudar.
- Non-goal: notificaciones push; no tiene épica en este alcance.
- Non-goal: «última conexión», lista de conectados o historial de presencia.
- Non-goal: construir o probar la reserva de AWS (AD-21).
- Non-goal: cambiar las reglas, los puntos o el Límite de la Cita; owner: epic-amistad-entre-carogotchis.
- Touch point: comando y escena de Cita; owner: epic-amistad-entre-carogotchis.
- Touch point: Muro y «Mientras no estabas»; owner: epic-vida-del-clan.
- Touch point: sesiones, política y lotes que borran sesiones; owner: epic-entrar-en-el-clan.
- Touch point: `commitBatch`, hechos y `version`; owner: epic-cuidar-un-carogotchi.
- Touch point: Visita; owner: epic-visitar-y-ayudar.

## References

- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Epic map, E10
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/visita.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-1, AD-8, AD-14, AD-18, AD-20, AD-21 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/arch-epic-juntos-en-directo.md (AD-120 a AD-129)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/contract.yaml

## Notes

- Decision: 2026-12-26 – guardado del PRD para esta épica: Presencia y Citas en directo.
- Parked: se empieza solo con OKR-3 en Good y el clan pidiendo coincidir en línea.
- Decision: 2026-12-26 – AD-20: un Miembro retirado no aparece en presencia ni en Citas en directo.
- Waits on epic-amistad-entre-carogotchis because: Citas de E07 y estado compartido (INV-10).
- Waits on epic-vida-del-clan because: la escena de Cita reproducida y el Muro del Clan de E08.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E10-01, el directo no cambia las reglas: todo cambio de juego sigue siendo un comando que el servidor resuelve contra D1 (INV-10, AD-4) y el canal solo avisa de que algo cambió y dice quién está conectado, sin estadísticas, resultados ni nombres.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E10-02, presencia: un punto en la esquina del avatar de quien tiene el juego abierto ahora, sin «última conexión», lista de conectados ni historial.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E10-03, la presencia de una Familia solo se ve si la enciende el Administrador de esa Familia con «Que el clan vea cuándo jugamos», apagado por defecto; el Administrador del Clan puede apagarla en cualquier Familia y encenderla solo en la que administra. Todo Miembro puede saber si su Familia se ve y ocultarse en su dispositivo con «Que no se vea si estoy».
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E10-04, avisos en lugar de sondeo: con el canal abierto la web sustituye el refresco de 60 s por los avisos, que releen por HTTP solo lo que indican (como mucho una vez por pantalla cada 5 s), más un refresco cada 5 minutos y al recuperar el foco, porque el decaimiento no genera avisos; sin canal sigue el refresco de E02.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E10-05, cita en directo: con los dos dueños conectados y visibles, quien visita puede invitar, la otra persona acepta o no en 60 s y, si acepta, la Cita se resuelve con el comando, las reglas y el Límite de E07 y los dos ven la misma escena; si no, no pasa nada y la Cita normal sigue disponible. La Cita en directo no da más puntos de Amistad.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E10-06, invitaciones acotadas: una pendiente por persona y como mucho una por minuto, sin guardarlas ni sacarlas en el Muro; todo resultado negativo llega a los 60 s, sin motivo, y se lee «Ahora no puede», tanto si la otra persona dice que no como si no está conectada, está oculta, su Familia no se ve, ya tiene una invitación, se supera el límite, no contesta o quien invita cancela.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E10-07, sin texto ni voz: el directo no añade chat, reacciones nuevas ni indicador de «escribiendo»; los Emotes siguen siendo los de E06.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: R-E10-01 (Datos de menores), la presencia y los avisos dicen en qué momento está jugando un niño. Se decide lo conservador: presencia apagada por defecto y encendida por el adulto que administra la Familia, nunca guardada en D1 ni en registros, sin «última vez», visible solo para Miembros con sesión del mismo clan y ocultable en cada dispositivo; además, quien no ve conectado al autor de un hecho no recibe aviso de él. Riesgo que queda: el dueño del Carogotchi afectado recibe el aviso y sabe quién actuó y cuándo, lo mismo que le dirán el Muro y «Mientras no estabas».
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: R-E10-02 (Coste (OKR-5)), los Durable Objects tienen cuota gratuita diaria; si las medidas del spike indican que el directo obliga a pagar, la decisión de seguir es del responsable de producto. Workers Paid cuesta 5 USD al mes (AD-21 exige compararlo).
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: R-E10-03 (Irreversible), ninguna decisión lo es: apagar el directo con la variable de configuración cierra las conexiones abiertas y devuelve el juego al refresco de 60 s sin migrar nada.
- Assumption: los valores de reconexión (1, 2, 5, 15 y 60 s), tamaño (1 KiB), mensajes (10 en 10 s), cierre (30 minutos) y latido (30 s) son de trabajo hasta el spike 10.1.
- Assumption: «a la vez» significa con el retraso del aviso, que mide el spike (objetivo: percentil 95 de 2 s); no hay reloj compartido.
- Assumption: aplazado a la historia 10.2: el punto propio solo se pinta cuando los demás pueden ver al Miembro (su Familia tiene la presencia activada y su dispositivo no está oculto), aunque el mensaje `hello` siempre lo incluya.
- Assumption: aplazado a la historia 10.4: cuando el invitado dice «Ahora no» en un dispositivo, sus otros dispositivos cierran la banda sin mostrar «Ahora no puede», que es un texto para quien invita.
