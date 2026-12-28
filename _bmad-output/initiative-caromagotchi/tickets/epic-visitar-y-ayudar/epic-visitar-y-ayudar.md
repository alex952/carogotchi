---
type: epic
title: "Visitar y ayudar"
parent: initiative-caromagotchi
covers: ["CAP-5"]
okrs: [OKR-3]
invariants: [INV-1, INV-4, INV-5, INV-7, INV-8, INV-10]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md"]
companions: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md", "_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/contract.yaml"]
after: []
refined: true
risk: high
---

# Visitar y ayudar

## Decisiones del orquestador pendientes de revisión

Estas decisiones cierran OQ-6, OQ-8, UXQ-3, UXQ-4 y la decisión aplazada «Efecto de la Ayuda y la medicina y Límites diarios» de la columna; el responsable de producto puede cambiarlas.

- **D-E06-01:** Límites diarios por Miembro y Día del Clan (cierra OQ-8 y, con los cuadritos, UXQ-4): Ayuda 3 (compartidas entre dar comida, limpiar y animar), Regalo 1 y Emote 5; la Cita, 1, la fija E07. Alternativas: un límite por cada botón de Ayuda (9 al día) o límites más altos. Motivo: INV-8 habla de «tipo de Interacción» y los tipos del PRD son Ayuda, Regalo, Cita y Emote; con 3 Ayudas un familiar puede rescatar él solo a un enfermo en un día y nadie acapara (contramétrica de OKR-3). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E06-02:** Cómo se cura con ayuda ajena (cierra OQ-6): un familiar no puede usar «Curar»; un Carogotchi enfermo se recupera cuando recibe 3 Ayudas estando enfermo (de una o de varias personas, el mismo día o en días distintos) o cuando alguien le regala una medicina, que se aplica al momento. Alternativas: que el familiar pueda «Curar» o que solo valga la medicina. Motivo: la comprobación del PRD pide que un familiar lo recupere sin el dueño y UJ-3 dice que sin medicina «la Ayuda básica sigue disponible». Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E06-03:** Efecto de la Ayuda: el mismo que el cuidado básico del dueño (dar comida +2 segmentos, limpiar +3, animar +2 de Alegría sin gastar Energía); a un enfermo se le puede ayudar aunque el medidor esté lleno y un familiar no puede dormirlo ni despertarlo. Alternativas: no se valoraron otras. Motivo: la Ayuda se entiende igual que cuidar y permite completar las 3 Ayudas de un rescate. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E06-04:** Regalos (cierra UXQ-3 y confirma A-UX-5): la comida y la medicina se aplican al Carogotchi al regalarlas y los juguetes van a la Mochila del dueño; un Regalo no se devuelve ni se negocia y la medicina solo se puede regalar a un enfermo. Alternativas: guardar también la comida y la medicina en la Mochila del dueño. Motivo: quien recibe ayuda no tiene que estar conectado y el Regalo es unidireccional. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E06-05:** Emotes (confirma A-UX-6): los seis fijos Hola, Corazón, ¡Ánimo!, Risa, ¡Bien! y Te echo de menos, que no cambian nada del Carogotchi. Alternativas: texto libre o reacciones libres. Motivo: INV-4. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E06-06:** A quién: a cualquier Carogotchi visible de otro Miembro, de mi Familia o de otra, nunca a los propios; a un Huevo solo se le puede visitar y enviar Emotes; para OKR-3 solo cuentan los de otra Familia. Alternativas: limitar las Interacciones a otras Familias. Motivo: dentro de la Familia también hay quien necesita ayuda y OKR-3 ya separa lo que mide. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E06-07:** Una visita se anota como mucho una vez por visitante, Carogotchi y Día del Clan y como mucho 20 al día por Miembro. Alternativas: anotar cada entrada. Motivo: el Muro no se llena de repeticiones y mirar no cambia nada. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E06-08:** Una Interacción rechazada (no tiene hambre, está dormido, límite agotado) no gasta el Límite ni el Objeto. Alternativas: gastar el uso al intentarlo. Motivo: nadie pierde un uso ni un Objeto sin efecto. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E06-09:** Los tres botones de Ayuda comparten una fila de cuadritos «Ayudas de hoy»; Regalo y Emote tienen la suya. Alternativas: cuadritos por botón, como pintaba el mockup. Motivo: el Límite de Ayuda es uno solo y manda la especificación. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E06-10:** Tope de visitas: se anotan como mucho 20 por Miembro y Día del Clan; por encima, la ruta responde 200 sin guardar ni decir nada; las filas de `visits` de más de 7 días las borra la limpieza semanal. Alternativas: sin tope. Motivo: una visita anotada escribe unas 18 filas y el plan gratuito admite 100 000 al día. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E06-11:** Un Regalo de comida necesita sitio en el medidor también con un enfermo: con Comida en 5 segmentos responde `not_needed`. Alternativas: aceptarlo siempre a un enfermo. Motivo: no perder el Objeto ni el Regalo del día sin efecto. Decidido por el orquestador; pendiente de revisión del responsable de producto.

### Decisiones de riesgo

No hay decisiones de dinero.

- **RIESGO – R-E06-01 Menores y contacto entre casas:** La única comunicación son los seis Emotes y los nombres ya existentes (INV-4); no se añade texto, foto ni reacción libre. Alternativas: chat, mensajes o reacciones libres. Motivo: es la opción conservadora. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **RIESGO – R-E06-02 Irreversible:** Un Regalo aplicado no se puede deshacer y por eso se pide confirmación antes de enviarlo. Alternativas: permitir devolverlo. Motivo: INV-10 y «un Regalo es unidireccional». Decidido por el orquestador; pendiente de revisión del responsable de producto.

## Description

Épica E06 del PRD, fase MVP. Cada Miembro ve el Clan, visita Carogotchis de su Familia o de otra, los ayuda, les envía Regalos y deja Emotes, siempre con Límites diarios y sin que el dueño tenga que estar conectado. La Cita y la Amistad son de E07; el Muro y «Mientras no estabas», de E08: en E06 el autor ve el resultado al momento y el dueño verá quién le ayudó cuando llegue E08. Las decisiones de diseño están en el arch-epic (AD-90 a AD-99) y en DESIGN.md y EXPERIENCE.md.

## Outcome

Cada Miembro visita Carogotchis de su Familia o de otra, los ayuda, les envía Regalos y deja Emotes.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-3 | **Interacciones entre familias:** Ayudas, Regalos y Citas entre Familias distintas, por Miembro y semana | 0 | 0,5 (15 en total con 30 Miembros) | 1 (30) | 2 (60) | Consulta semanal de Interacciones cuyo autor y dueño son de Familias distintas. Los Emotes no cuentan | S2, S3 |

E06 instrumenta OKR-3: registra `interaction.help` e `interaction.gift` con las Familias copiadas y entrega la cifra y su contramétrica; E07 sumará las Citas. La banda se lee en las semanas 5 a 8 tras la apertura, como media de esas cuatro semanas. Banda objetivo: Good; mínimo aceptable: Passable.

## Invariants

- **INV-1 – Acceso solo del clan:** SI una petición no pertenece a la sesión de un Miembro, ENTONCES el Sistema deberá denegar el acceso a los datos del Clan. Única excepción: tras presentar un Código de Familia válido, se ven los nombres y avatares de esa Familia para elegir perfil (A-6).
- **INV-4 – Sin texto libre entre Miembros:** El Sistema deberá limitar la comunicación entre Miembros a Emotes predefinidos. Los nombres de Miembro y de Carogotchi son etiquetas, no mensajes (A-7).
- **INV-5 – Sin muerte permanente:** El Sistema deberá mantener recuperable mediante cuidados a todo Carogotchi desatendido, sin importar el tiempo transcurrido.
- **INV-7 – Cada uno cuida lo suyo:** SI un Miembro intenta modificar un Carogotchi ajeno por una vía distinta de una Interacción, ENTONCES el Sistema deberá rechazar el cambio.
- **INV-8 – Interacciones con límite:** SI un Miembro supera el Límite diario de un tipo de Interacción, ENTONCES el Sistema deberá rechazar esa Interacción.
- **INV-10 – Estado compartido único:** El Sistema deberá resolver toda acción contra el estado compartido del Clan, nunca contra una copia guardada en un dispositivo. Esta regla deja abierto el camino al tiempo real (A-8).

## Requirements

**Historia 6.1 – Cada Miembro ve el Clan y visita a los Carogotchis de otros**

- **E06-REQ-01 – Leer el Clan:** WHEN un Miembro con sesión pide `GET /api/clan`, el Sistema deberá responder 200 con `serverNow`, `needHelp` y `families`, sin guardar nada.
- **E06-REQ-02 – Familias y Miembros:** El Sistema deberá devolver en `families` la Familia propia primero (`own` verdadero) y las demás por nombre, también las que no tienen Carogotchis, cada una con `id`, `name` y sus Miembros activos por nombre (`id`, `displayName`, `avatarId`, `carogotchis`).
- **E06-REQ-03 – Carogotchis en la lista:** El Sistema deberá devolver de cada Carogotchi de casa un `Mini` con solo `id`, `speciesId`, `stage`, `name`, `wellbeing`, `asleep` y `version`, en un orden estable entre lecturas y con un máximo de 500 Carogotchis por respuesta.
- **E06-REQ-04 – Quién necesita ayuda:** El Sistema deberá incluir en `needHelp` los Carogotchis visibles de otros Miembros que estén `sick` o `sad` tras `advance`, cada uno como `{ carogotchi, owner: { id, displayName, avatarId, familyId } }`, con los enfermos primero, dentro de cada grupo por nombre del Carogotchi y 20 como mucho.
- **E06-REQ-05 – Transiciones aún sin guardar:** WHEN un Carogotchi ha pasado a `sad` o `sick` por el tiempo sin que nadie haya guardado esa transición, el Sistema deberá mostrarlo con ese estado aplicando `advance` en memoria, sin escribir nada.
- **E06-REQ-06 – Retirados y descansando:** El Sistema deberá excluir de `GET /api/clan` a los Miembros retirados, sus Carogotchis y los Carogotchis que descansan, con una consulta que parte de los Miembros activos, une solo sus Carogotchis de casa y no lee los que descansan.
- **E06-REQ-07 – Ver un Carogotchi ajeno:** WHEN un Miembro pide `GET /api/carogotchis/{id}` de otro, el Sistema deberá responder `serverNow`, `carogotchi` (la vista sin `actions`), `owner` (`id`, `displayName`, `avatarId`, `family` con `id` y `name`) e `interactions`, sin guardar nada.
- **E06-REQ-08 – Usos de hoy:** El Sistema deberá devolver en `interactions` los `used` y `max` de `help`, `gift` y `emote` del Miembro que mira en el Día del Clan del `now` de la petición y en `help.kinds` el valor `ok` o el motivo de rechazo de `feed`, `clean` y `cheer` que dé `availableHelps` de `rules`.
- **E06-REQ-09 – Límites como contenido:** El paquete `content` deberá declarar en `limits.json` los Límites diarios `help` 3, `gift` 1 y `emote` 5 y el tope `visit` 20, que no se expone en `interactions`, validados contra su esquema.
- **E06-REQ-10 – Mirar uno propio:** WHEN un Miembro pide `GET /api/carogotchis/{id}` de un Carogotchi propio, el Sistema deberá responder 200 con `interactions` a `null`.
- **E06-REQ-11 – Acceso a la lectura y a la visita:** IF `GET /api/clan`, `GET /api/carogotchis/{id}` o `POST /api/carogotchis/{id}/visit` llega sin sesión, THEN el Sistema deberá responder `unauthenticated`.
- **E06-REQ-12 – PIN temporal:** IF un Miembro con PIN temporal pide cualquiera de las tres rutas de lectura o visita, THEN el Sistema deberá responder `forbidden`.
- **E06-REQ-13 – Carogotchi que no se ve:** IF el Carogotchi pedido o visitado no existe, es de un Miembro retirado o es ajeno y descansa, THEN el Sistema deberá responder `not_found`, también a los administradores.
- **E06-REQ-14 – Anotar la visita:** WHEN un Miembro envía `POST /api/carogotchis/{id}/visit` con `{}` sobre un Carogotchi ajeno visible por primera vez en el Día del Clan y por debajo del tope de visitas, el Sistema deberá responder 200 `{}` y guardar en un mismo lote la fila de `visits` (con `visited_at`), el uso `visit` y el hecho `visit.made` con `payload` `{}`, autor, dueño, sus dos Familias y el Carogotchi.
- **E06-REQ-15 – Una visita al día:** WHEN se repite la visita del mismo Miembro al mismo Carogotchi en el mismo Día del Clan, también con dos peticiones a la vez, el Sistema deberá responder 200 sin añadir otro `visit.made` ni otro uso, sin recibo y sin contar para los Límites de Interacción.
- **E06-REQ-16 – Visitarse a uno mismo:** IF un Miembro envía la visita sobre un Carogotchi propio, THEN el Sistema deberá responder `forbidden`, con cualquier rol.
- **E06-REQ-17 – Tabla de visitas:** El Sistema deberá crear con la migración `0012_social.sql` (número orientativo) la tabla `visits` con clave primaria `(visitor_member_id, carogotchi_id, clan_day)` y `visited_at INTEGER NOT NULL` y la columna `carogotchis.sick_help_count`, un entero de 0 o más con 0 por defecto, sin alterar las filas existentes.
- **E06-REQ-18 – Pestaña Clan:** La web deberá mostrar «Clan» como tercera pestaña, con la franja «Necesitan ayuda» (miniatura al doble con insignia, nombre del Carogotchi y «de {dueño}») y debajo las Familias.
- **E06-REQ-19 – Todos bien:** IF `needHelp` llega vacío, THEN la web deberá mostrar «¡Todos están bien!» en la franja.
- **E06-REQ-20 – Desplegar Familias:** La web deberá mostrar la Familia propia primero y desplegada, desplegar cada Familia a sus Miembros y cada Miembro a sus Carogotchis y enseñar en una Familia sin mascotas sus avatares con «Aún sin Carogotchi».
- **E06-REQ-21 – Abrir una mascota:** WHEN alguien toca un Carogotchi, la web deberá abrir la Visita si es ajeno, enviando la visita, o ir a Casa si es propio.
- **E06-REQ-22 – Pantalla de Visita:** La web deberá mostrar en la Visita «Atrás», el avatar del dueño, el nombre del Carogotchi (o «Huevo» si no lo tiene), «de {dueño} – {Familia}», la pantalla de la mascota en la carcasa y ninguna tecla de cuidado.
- **E06-REQ-23 – Cuadritos de la Visita:** La web deberá mostrar en la Visita la sección «Ayudar» con «Ayudas de hoy» y las filas «Regalo» y «Emote», cada una con sus cuadritos, tantos llenos como usos quedan (en un Huevo solo la fila «Emote»).
- **E06-REQ-24 – Visita para el lector de pantalla:** La web deberá describir la pantalla de la mascota con su nombre, etapa, dueño y estado, por ejemplo «{nombre}, cría de {dueño}, está malito».
- **E06-REQ-25 – Refresco de Clan y Visita:** WHEN Clan o Visita recuperan el foco o pasan 60 segundos con la pestaña visible, la web deberá volver a leer con `X-Refresh: auto`.
- **E06-REQ-26 – Mascota que ya no está:** IF la Visita recibe `not_found`, THEN la web deberá volver a la pestaña Clan, leerla de nuevo y mostrar «Ya no está».

**Historia 6.2 – Un familiar ayuda a un Carogotchi y lo saca de la enfermedad**

- **E06-REQ-27 – Ayuda de un familiar:** WHEN `applyCare` recibe `ctx.by` `relative` con `ctx.help` `feed`, `clean` o `cheer`, el paquete `rules` deberá sumar, con tope 7200, 2880 a `food`, 4320 a `hygiene` o 2880 a `happiness` según `care.json`, sin gastar ni exigir `energy`, siendo `cheer` una acción propia del contexto `relative` que también vale para un `sick`.
- **E06-REQ-28 – Huevo o dormido:** IF la Ayuda es para un Huevo o para un Carogotchi dormido, THEN el Sistema deberá responder `state_changed` con `reason` `egg` o `asleep`, en ese orden de prioridad.
- **E06-REQ-29 – Medidor lleno:** IF la Ayuda es para un Carogotchi no `sick` con el medidor de esa estadística en 5, THEN el Sistema deberá responder `state_changed` con `reason` `not_needed` (un triste con Comida 7000 no admite «dar comida»).
- **E06-REQ-30 – A un enfermo siempre:** WHILE el Carogotchi está `sick` y despierto, el Sistema deberá aceptar cada Ayuda aunque su medidor esté lleno, recortando el valor a 7200 (Comida 7000 queda en 7200 y cuenta).
- **E06-REQ-31 – Contador de Ayudas al enfermo:** El Sistema deberá guardar en `carogotchis.sick_help_count` las Ayudas aceptadas desde que el Carogotchi está `sick`, escribiéndolo en todo guardado de `care`.
- **E06-REQ-32 – Sumar al enfermo:** WHEN se acepta una Ayuda sobre un Carogotchi `sick`, el Sistema deberá sumar 1 a su contador, venga de la misma persona o de otra, el mismo Día del Clan o en días distintos.
- **E06-REQ-33 – La tercera Ayuda cura:** WHEN el contador de un Carogotchi `sick` llega a 3 (`sickHelpsToRecover`), el Sistema deberá aplicar «Curar» en el mismo comando: subir a 2880 lo que esté por debajo, dejarlo `well` y poner el contador a 0.
- **E06-REQ-34 – Volver a empezar:** WHEN un Carogotchi sale de `sick` por cualquier vía (el «Curar» del dueño, una medicina o las Ayudas), el Sistema deberá poner `sickHelpCount` a 0, de modo que al volver a enfermar empiece de 0.
- **E06-REQ-35 – Bienestar tras la Ayuda:** WHEN se acepta una Ayuda sobre un Carogotchi no `sick`, el Sistema deberá recalcular al instante su bienestar (`sad` si queda alguna estadística baja, `well` si no).
- **E06-REQ-36 – Ruta de Ayuda:** WHEN un Miembro envía `POST /api/carogotchis/{id}/help` con `commandId` y `kind`, el Sistema deberá resolverlo contra el estado avanzado y responder 200 con `serverNow`, `carogotchi`, `transitions` e `interactions`.
- **E06-REQ-37 – Clase de Ayuda desconocida:** IF `kind` no es `feed`, `clean` ni `cheer` (enumerado del esquema, validado con el cuerpo antes de la sesión), THEN el Sistema deberá responder `validation_failed` sin cambiar nada.
- **E06-REQ-38 – Quién puede ayudar:** IF la Ayuda llega sin sesión, con PIN temporal o sobre un Carogotchi propio, inexistente, de un retirado o ajeno que descansa, THEN el Sistema deberá responder `unauthenticated`, `forbidden`, `forbidden`, `not_found`, `not_found` o `not_found` respectivamente.
- **E06-REQ-39 – Solo por Interacciones:** IF un Miembro envía sobre un Carogotchi ajeno un comando que no es `carogotchi.help`, `carogotchi.gift`, el `carogotchi.date` que añadirá E07, el renombrado de administración de AD-11 ni un lote de retirada o reactivación, THEN el Sistema deberá rechazarlo sin cambiar su estado, con cualquier rol.
- **E06-REQ-40 – Límite diario de Ayuda:** IF el Miembro ya lleva 3 Ayudas aceptadas en el Día del Clan (sumando `feed`, `clean` y `cheer`) y la nueva es por lo demás válida, THEN el Sistema deberá responder 409 `daily_limit_reached` sin `details` y sin guardar nada.
- **E06-REQ-41 – Uso diario en `daily_usage`:** El Sistema deberá contar la Ayuda en `daily_usage` con `usage_type` `help` y el Día del Clan del `now` de la petición, comprobándolo en el lote con la guarda `usageBelow` de E02 con `max` 3, sin que cuente para el tope de 400 comandos de juego.
- **E06-REQ-42 – Un rechazo no gasta:** IF una Interacción se rechaza, THEN el Sistema deberá dejar sin cambios el Límite diario y la Mochila.
- **E06-REQ-43 – Orden de las negativas:** WHEN una Interacción tiene varios motivos para rechazarse, el Sistema deberá responder el primero en este orden: contenido no válido (`validation_failed`), Regalo sin unidades (`no_item`), motivo de juego (`egg`, `asleep`, `not_needed` o `not_sick`) y Límite agotado (`daily_limit_reached`).
- **E06-REQ-44 – Lote de la Ayuda:** WHEN se acepta una Ayuda, el Sistema deberá guardar en un solo lote, con las guardas `memberActive` del actor y del dueño, `versionIs` del Carogotchi y `usageBelow`, el estado con `version + 1`, el uso, las transiciones pendientes sin autor, los hechos y el recibo.
- **E06-REQ-45 (OKR-3) – Hecho de la Ayuda:** WHEN se acepta una Ayuda, el Sistema deberá registrar `interaction.help` con `payload` `{ "kind" }`, el autor y su Familia, el dueño y su Familia y el Carogotchi, sin registrar `care.performed`.
- **E06-REQ-46 – Hecho de recuperación:** WHEN las Ayudas sacan a un Carogotchi de `sick`, el Sistema deberá registrar en el mismo lote `carogotchi.recovered` con `payload` `{ "by": "help" }` y quien ayuda como autor.
- **E06-REQ-47 – Reintento y doble entrega:** WHEN llega dos veces la misma Ayuda con el mismo `commandId`, el Sistema deberá devolver la respuesta guardada en el recibo, con un solo uso gastado y un solo efecto.
- **E06-REQ-48 – Dos familiares a la vez:** WHEN dos Ayudas o una Ayuda y un cuidado del dueño concurren sobre el mismo Carogotchi, el Sistema deberá repetir el que pierde `versionIs` sobre el estado nuevo y responderle con éxito o con `state_changed`.
- **E06-REQ-49 – Retirada o descanso a la vez:** IF mientras se confirma la Ayuda se retira al dueño, se retira al que ayuda o el Carogotchi pasa a descansar, THEN el Sistema deberá responder `not_found`, `unauthenticated` o `not_found` respectivamente, sin guardar la Ayuda.
- **E06-REQ-50 (OKR-3) – OKR-3 entre Familias:** El módulo `metrics` deberá calcular con la consulta con nombre `okr3CrossFamily` (`COUNT(*)` agrupado por `actor_member_id`) las `interaction.help` e `interaction.gift` de la semana con `actor_family_id` distinta de `owner_family_id`, sin contar Emotes y sí las de un Miembro retirado a mitad de semana, para entregarlas en `GET /api/admin/metrics` como `okr3: { crossFamilyInteractions, members }`, con `members` como los Miembros activos al final de la semana.
- **E06-REQ-51 – Contramétrica de acaparamiento:** El Sistema deberá entregar en `GET /api/admin/metrics` `counters.okr3TopMember` como `{ topCount, total, alarm }`, con `alarm` verdadero solo si `total` es 5 o más y un solo Miembro genera más del 40 % de las Interacciones de `okr3CrossFamily`.
- **E06-REQ-52 – Botones de Ayuda:** La web deberá ofrecer en la Visita de una cría o adulto los botones «Dar comida», «Limpiar» y «Animar» bajo los cuadritos compartidos de «Ayudas de hoy», sin teclas de dormir, despertar ni curar.
- **E06-REQ-53 – Límite agotado:** WHILE las Ayudas de hoy están agotadas, la web deberá mantener visibles los tres botones con una luna y «Mañana», con nombre accesible como «Ayudar: dar comida, vuelve mañana» y el `toast` «Vuelve mañana» al tocarlos.
- **E06-REQ-54 – Usos para el lector de pantalla:** La web deberá nombrar cada botón de Ayuda disponible con los usos que quedan, por ejemplo «Ayudar: dar comida, quedan 2 hoy».
- **E06-REQ-55 – Resultado de ayudar:** WHEN el servidor confirma una Ayuda, la web deberá animar el efecto y mostrar en un `toast` «{nombre} ha comido», «{nombre} está más limpio», «{nombre} se anima» o, si se ha curado, «¡{nombre} ya está bien!».
- **E06-REQ-56 – Rechazos de la Ayuda:** IF una Ayuda se rechaza o no está disponible, THEN la web deberá mostrar «No tiene hambre», «Ya está limpio», «Ya está contento», «Está dormido» o «Es un huevo» según la acción y el motivo y, ante `conflict`, «Reintentar», que repite la Ayuda con el mismo `commandId`.
- **E06-REQ-57 – Otro llegó antes:** IF una Interacción de cura o de Ayuda se rechaza porque el Carogotchi que la pantalla mostraba enfermo ya está curado, THEN la web deberá volver a leerlo y mostrar «¡Ya está curado!».
- **E06-REQ-58 – Ejemplos de las reglas:** Las pruebas de `rules` deberán cubrir que un enfermo en 0/0/0/0 recibe «dar comida», «limpiar» y «animar» y queda `well` en 2880/4320/2880/2880 y que un medidor lleno solo se acepta estando `sick`.
- **E06-REQ-59 – Carreras y límite exacto:** Las pruebas de API deberán comprobar con D1 que 10 Ayudas simultáneas del mismo Miembro sobre 10 Carogotchis distintos dan exactamente 3 aceptadas y 7 `daily_limit_reached`, que sobre un mismo enfermo se aceptan 3 y cada `conflict` repetido da `daily_limit_reached` o el motivo de juego y cubrir reintento, dos familiares a la vez, la tercera Ayuda desde dos personas, el cuidado del dueño a la vez y las retiradas a la vez.
- **E06-REQ-60 – Pruebas `@ci` de la Ayuda:** La integración continua deberá ejecutar con la etiqueta `@ci` los casos «un familiar de otra Familia ayuda tres veces a un enfermo y lo recupera sin que el dueño esté conectado», «con el Límite agotado la API responde `daily_limit_reached` y nada cambia» y «ayudar al Carogotchi propio o al de un retirado se rechaza».
- **E06-REQ-61 – Dos móviles de Familias distintas:** WHEN la historia está desplegada en `preview`, una persona deberá comprobar con dos móviles de Familias distintas que uno ayuda al Carogotchi del otro, que los cuadritos bajan y que el dueño ve el estado nuevo al abrir Casa.

**Historia 6.3 – Los Miembros se envían Regalos y Emotes**

- **E06-REQ-62 – Ruta de Regalo:** WHEN un Miembro envía `POST /api/carogotchis/{id}/gift` con `commandId` e `itemId`, el Sistema deberá responder 200 con `serverNow`, `carogotchi`, `transitions`, `interactions` y `applied`.
- **E06-REQ-63 – Regalar comida:** WHEN se regala comida a una cría o adulto despierto con Comida por debajo de 5 segmentos, el Sistema deberá aplicar al momento el efecto del Objeto, con tope 7200, respondiendo `applied` verdadero.
- **E06-REQ-64 – Regalar medicina:** WHEN se regala una medicina a un Carogotchi `sick`, dormido o despierto, el Sistema deberá subir hasta su `healFloor` lo que esté por debajo, dejarlo `well` con el contador a 0 y registrar `carogotchi.recovered` con `{ "by": "gift" }` y quien regala como autor.
- **E06-REQ-65 – Regalar un juguete:** WHEN se regala un juguete a una cría o adulto, dormido o despierto, el Sistema deberá sumar 1 a la pila del dueño sin tocar el Carogotchi y responder `applied` falso.
- **E06-REQ-66 – Regalo que no encaja:** IF el Regalo no encaja con el Carogotchi, THEN el Sistema deberá responder `state_changed` con `reason` `egg` para un Huevo (también con un juguete), `asleep` para comida a un dormido, `not_needed` para comida con el medidor de Comida en 5, esté o no `sick`, o `not_sick` para medicina a un sano.
- **E06-REQ-67 – Sin unidades:** IF el Miembro que regala no tiene ninguna unidad del `itemId`, THEN el Sistema deberá responder `state_changed` con `reason` `no_item` sin cambiar nada.
- **E06-REQ-68 – Objeto desconocido:** IF el `itemId` es desconocido o está retirado, THEN el manejador deberá responder `validation_failed`.
- **E06-REQ-69 – Gasto de la pila:** WHEN se acepta un Regalo, el Sistema deberá restar 1 a la pila del que regala con `spend` de `items` bajo la guarda `itemQuantityAtLeast` en el mismo lote que el efecto, sin que el Objeto pueda devolverse.
- **E06-REQ-70 – Límite de Regalo:** IF el Miembro ya ha hecho 1 Regalo en el Día del Clan y el nuevo tiene unidades y encaja con el Carogotchi, THEN el Sistema deberá responder `daily_limit_reached` sin gastar el Objeto ni cambiar nada, con la guarda `usageBelow` de `usage_type` `gift` en el lote.
- **E06-REQ-71 – Lote del Regalo:** WHEN se acepta un Regalo, el Sistema deberá guardar en un solo lote, con `memberActive` de actor y dueño y además `versionIs` del Carogotchi solo si es comida o medicina (un juguete que coincide con «mandar a descansar» se acepta), el gasto, el efecto o la pila del dueño, las transiciones pendientes, el uso, los hechos y el recibo.
- **E06-REQ-72 (OKR-3) – Hecho del Regalo:** WHEN se acepta un Regalo, el Sistema deberá registrar `interaction.gift` con `payload` `{ "itemId", "applied" }`, el autor y su Familia, el dueño y su Familia y el Carogotchi, sin fila en `grants` ni hecho `item.used`.
- **E06-REQ-73 – Enviar un Emote:** WHEN un Miembro envía `POST /api/carogotchis/{id}/emote` con `commandId` y `emoteId` sobre un Carogotchi ajeno visible, Huevo, dormido y mandado a descansar a la vez incluidos, el Sistema deberá responder 200 con `serverNow` e `interactions` sin cambiar nada del Carogotchi.
- **E06-REQ-74 – Seis Emotes fijos:** El paquete `content` deberá declarar en `emotes.json` solo los ids `hola`, `corazon`, `animo`, `risa`, `bien` y `te-echo-de-menos` con los nombres «Hola», «Corazón», «¡Ánimo!», «Risa», «¡Bien!» y «Te echo de menos».
- **E06-REQ-75 – Sin texto libre:** IF el cuerpo de un Emote trae un `emoteId` fuera del enumerado o cualquier texto en su lugar (validado con el cuerpo, antes de la sesión) o un Emote retirado (comprobado en el manejador), THEN el Sistema deberá responder `validation_failed` sin guardar nada.
- **E06-REQ-76 – Límite de Emotes:** WHEN se acepta un Emote, el Sistema deberá guardar en un solo lote, con `memberActive` de ambos y `usageBelow` (`emote`, 5), el uso, `interaction.emote` con `{ "emoteId" }` y el recibo, respondiendo `daily_limit_reached` al sexto del Día del Clan.
- **E06-REQ-77 – Quién puede regalar y enviar:** IF un Regalo o un Emote llega sin sesión, con PIN temporal o sobre un Carogotchi propio, de un retirado o ajeno que descansa, THEN el Sistema deberá responder `unauthenticated`, `forbidden`, `forbidden`, `not_found` o `not_found` respectivamente, sin gastar nada.
- **E06-REQ-78 – Mismo `commandId`:** WHEN llega dos veces el mismo Regalo o Emote con el mismo `commandId`, el Sistema deberá devolver la respuesta guardada, con un solo uso, un solo gasto y un solo efecto.
- **E06-REQ-79 – Regalo y Emote en la Visita:** La web deberá ofrecer en la Visita los botones «Regalo» y «Emote» con sus cuadritos (en un Huevo solo «Emote») y, agotado su Límite, mantenerlos visibles con una luna, «Mañana» y el `toast` «Vuelve mañana».
- **E06-REQ-80 – Elegir un regalo:** WHEN alguien toca «Regalo» con usos disponibles, la web deberá abrir un `sheet` «Elige un regalo» con la Mochila de quien visita, con los Objetos que no se pueden regalar ahora desactivados y con su motivo («No tiene hambre», «Está dormido» o «Está sano»), decididos con `meters.food`, la etapa, el sueño y `wellbeing`, no con `help.kinds`.
- **E06-REQ-81 – Mochila vacía:** IF quien visita no tiene ningún Objeto, THEN la web deberá mostrar «No tienes nada que regalar» en la hoja.
- **E06-REQ-82 – Confirmar el Regalo:** WHEN alguien elige un Objeto, la web deberá preguntar en un diálogo «¿Regalar {la baya} a {nombre}?», con el nombre con artículo del Objeto, «Regalar» y «No» (este enfocado) para enviar solo tras «Regalar».
- **E06-REQ-83 – Elegir un Emote:** WHEN alguien toca «Emote» con usos disponibles, la web deberá abrir un `sheet` «Envía un emote» con los 6 iconos y su nombre y enviarlo con un solo toque.
- **E06-REQ-84 – Resultado de regalar y enviar:** WHEN el servidor confirma, la web deberá mostrar el `toast` «Regalo enviado» o «Emote enviado», animar el efecto del Regalo aplicado y, si el Regalo cura, mostrar después «¡{nombre} ya está bien!».
- **E06-REQ-85 – Rechazos del Regalo:** IF un Regalo responde `no_item`, THEN la web deberá mostrar «Ya no te queda» y volver a leer la Mochila.
- **E06-REQ-86 – Iconos originales:** La web deberá pintar con iconos de píxel originales de 16×16 los botones de Ayuda, Regalo, Emote, la luna y los 6 Emotes (mano, corazón, brazo, risa, estrella y carta con corazón), con los mapas de DESIGN.md.
- **E06-REQ-87 – Pruebas de Regalos y Emotes:** Las pruebas de API deberán cubrir la última unidad regalada desde dos dispositivos (el segundo, `no_item`), la comida a un enfermo con el medidor lleno (`not_needed`), el segundo Regalo del día con una baya sobre Comida por debajo de 5 segmentos, 10 Emotes simultáneos con exactamente 5 aceptados, un juguete regalado mientras el dueño gasta el suyo, el límite de `gift` y `emote`, el reintento, la política de las 6 rutas y que `okr3CrossFamily` cuenta solo Familias distintas y ningún Emote.
- **E06-REQ-88 – Prueba `@ci` del Regalo:** La integración continua deberá ejecutar con la etiqueta `@ci` el caso «regalar una medicina cura y gasta el Objeto».

**Historia 6.1 – Añadidos tras la revisión**

- **E06-REQ-89 – Tope de visitas:** IF el Miembro ya tiene 20 visitas anotadas en el Día del Clan (`daily_usage` con `usage_type` `visit`, comprobado en el lote con la guarda `usageBelow`), THEN el Sistema deberá responder 200 `{}` a una visita nueva sin guardar nada ni avisar de ello.
- **E06-REQ-90 – Limpieza de visitas:** El Sistema deberá declarar en el archivo SQL de limpieza semanal o, si la historia 1.6 de E01 aún no lo ha creado, en el arch-epic de E06 la sentencia `DELETE FROM visits WHERE visited_at <= :now - 604800000;`, en la que el flujo solo sustituye `:now`.

**Historia 6.3 – Añadidos tras la revisión**

- **E06-REQ-91 – Regalar desde la Mochila:** La web deberá ofrecer en la ficha de un Objeto de la Mochila el botón «Regalar», que no regala desde ahí: solo muestra «Visita a alguien para regalar» y el botón «Ir al Clan».

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Cada Miembro ve el Clan y visita a los Carogotchis de otros | E06-REQ-01, E06-REQ-02, E06-REQ-03, E06-REQ-04, E06-REQ-05, E06-REQ-06, E06-REQ-07, E06-REQ-08, E06-REQ-09, E06-REQ-10, E06-REQ-11, E06-REQ-12, E06-REQ-13, E06-REQ-14, E06-REQ-15, E06-REQ-16, E06-REQ-17, E06-REQ-18, E06-REQ-19, E06-REQ-20, E06-REQ-21, E06-REQ-22, E06-REQ-23, E06-REQ-24, E06-REQ-25, E06-REQ-26, E06-REQ-89, E06-REQ-90 | INV-1, INV-4, INV-7, INV-10 |  |
| **S2** | Un familiar ayuda a un Carogotchi y lo saca de la enfermedad | E06-REQ-27, E06-REQ-28, E06-REQ-29, E06-REQ-30, E06-REQ-31, E06-REQ-32, E06-REQ-33, E06-REQ-34, E06-REQ-35, E06-REQ-36, E06-REQ-37, E06-REQ-38, E06-REQ-39, E06-REQ-40, E06-REQ-41, E06-REQ-42, E06-REQ-43, E06-REQ-44, E06-REQ-45, E06-REQ-46, E06-REQ-47, E06-REQ-48, E06-REQ-49, E06-REQ-50, E06-REQ-51, E06-REQ-52, E06-REQ-53, E06-REQ-54, E06-REQ-55, E06-REQ-56, E06-REQ-57, E06-REQ-58, E06-REQ-59, E06-REQ-60, E06-REQ-61 | INV-1, INV-5, INV-7, INV-8, INV-10 | OKR-3 |
| **S3** | Los Miembros se envían Regalos y Emotes | E06-REQ-62, E06-REQ-63, E06-REQ-64, E06-REQ-65, E06-REQ-66, E06-REQ-67, E06-REQ-68, E06-REQ-69, E06-REQ-70, E06-REQ-71, E06-REQ-72, E06-REQ-73, E06-REQ-74, E06-REQ-75, E06-REQ-76, E06-REQ-77, E06-REQ-78, E06-REQ-79, E06-REQ-80, E06-REQ-81, E06-REQ-82, E06-REQ-83, E06-REQ-84, E06-REQ-85, E06-REQ-86, E06-REQ-87, E06-REQ-88, E06-REQ-91 | INV-1, INV-4, INV-5, INV-7, INV-8, INV-10 | OKR-3 |

## Done when

- Un familiar de otra Familia recupera con 3 Ayudas a un Carogotchi enfermo sin que su dueño esté conectado (comprobación del PRD) y el caso pasa en la integración continua.
- Regalar una medicina a un enfermo lo cura, gasta el Objeto una sola vez y queda registrado como `interaction.gift`.
- Las pruebas de API demuestran que 10 Ayudas simultáneas con Límite 3 aceptan exactamente 3 y que ningún comando cambia un Carogotchi ajeno salvo las Interacciones, el renombrado de administración y los lotes de retirada y reactivación (INV-7, INV-8).
- Los Carogotchis de un Miembro retirado y los que descansan no aparecen en Clan ni admiten visitas ni Interacciones.
- El Administrador del Clan lee `okr3` y `counters.okr3TopMember` de una semana cerrada con `GET /api/admin/metrics`; la banda se lee en las semanas 5 a 8. Banda objetivo: Good; mínimo aceptable: Passable.

## Plan de oleadas

Análisis de la fase 2 de `docs/process/epic-loop.md`, 2026-12-27. El orden y las dependencias mandan en `tickets/tickets.toml`; esta sección añade propiedad de archivos, pistas y pasos de persona.

### Grafo y orden

```mermaid
flowchart LR
  E25["2.5 Retirada (E02)"] --> S1["6.1 Clan y Visita"]
  E41["4.1 Ganar Objetos (E04)"] --> S1
  E26["2.6 Métricas (E02)"] --> S2
  S1 --> S2["6.2 Ayudar"] --> S3["6.3 Regalos y Emotes"]
  E42["4.2 Usar Objetos (E04)"] --> S3
  S3 --> E07["E07"]
  S3 --> E08["E08"]
```

Sin ciclos. Dentro de la épica es una cadena 6.1 → 6.2 → 6.3. La 6.1 espera a la 2.5 (los retirados no se ven) y a la 4.1 (barra de pestañas); la 6.2 espera además a la 2.6 (`metrics`); la 6.3 espera además a la 4.2 (`spend` e `itemQuantityAtLeast`). Si E05 ya existe, los Carogotchis que descansan no se ven.

### Historias de contrato

- **6.1** fija `clan-view.ts`, `interactions.ts` (forma de `interactions`), `limits.json`, la migración, el consumo de usos (`visit`), `availableHelps` en `rules`, el módulo `social` y las rutas de lectura y visita.
- **6.2** fija `ctx.by` y `ctx.help` en `care.ts`, `sickHelpCount` en `CareState`, los motivos de rechazo, `interaction.help` y la forma de la respuesta de un comando de Interacción, que amplía la 6.3.

### Cómo trabajan las dos pistas

Valen las reglas de «Cómo trabajan las dos pistas» de `epic-entrar-en-el-clan` (paso 0 de contratos, pista de tests, pista de implementación y cruces) y las de E02 para `packages/rules` y `packages/content`. Además:

- El paso 0 de 6.1 añade la carpeta `social` a `apps/api/vitest.config.ts`, que las enumera una a una; 6.2 y 6.3 la reutilizan.
- El módulo `social` es dueño de `visits` y de los tipos de uso `help`, `gift`, `emote` y `visit` sobre `daily_usage`; pide a `care` las sentencias sobre `carogotchis`, a `items` las de pilas y a `activity` los hechos.
- `e2e/specs/clan.spec.ts` y `e2e/specs/visit.spec.ts` son de la pista de tests.

### Oleadas

| Oleada | Historia | Tras | Riesgo |
| --- | --- | --- | --- |
| 1 | 6.1 Cada Miembro ve el Clan y visita a los Carogotchis de otros | 2.5, 4.1 | Medio |
| 2 | 6.2 Un familiar ayuda a un Carogotchi y lo saca de la enfermedad | 6.1, 2.6 | Alto: concurrencia sobre un Carogotchi ajeno y Límite exacto |
| 3 | 6.3 Los Miembros se envían Regalos y Emotes | 6.2, 4.2 | Alto: gasto de Objetos sin vuelta atrás |

Las historias de riesgo alto se implementan en Opus (fase 3 del loop) con revisión de seguridad del diff.

### Archivos y contratos por historia

| Historia | Carpetas y archivos que crea (C) o amplía (A) | Contratos que crea | Contratos que consume |
| --- | --- | --- | --- |
| 6.1 | C: `apps/api/src/features/social`, `packages/contracts/src/{clan-view,interactions}.ts`, `packages/content/src/limits.json`, `apps/web/src/features/{clan,visit}`, `0012_social.sql`, la sentencia de limpieza de `visits`. A: `packages/rules/src/care.ts` (`availableHelps`), `features/clan`, `features/care`, `features/usage`, `features/activity`, `http` (rutas y `policy.ts`), `shell.tsx` | `clan.read`, `carogotchi.read`, `carogotchi.visit`, `Mini`, `visit.made` | `readCarogotchi` y `listCarogotchisOf` de `care`, `advance`, `daily_usage`, `usageBelow`, barra de pestañas de 4.1 |
| 6.2 | A: `packages/rules/src/care.ts`, `packages/content/src/care.json`, `features/social`, `features/care` (sentencias), `features/activity`, `features/metrics`, `contracts/src/{interactions,carogotchi,metrics}.ts`, `policy.ts`, `features/visit` | `carogotchi.help`, `ctx.by`, `interaction.help`, `okr3CrossFamily` | 6.1, `applyCare`, `usageBelow`, `versionIs`, `memberActive`, recibos |
| 6.3 | C: `packages/content/src/emotes.json`. A: `packages/rules/src/care.ts`, `features/social`, `features/care`, `features/items`, `features/activity`, `contracts/src/interactions.ts`, `policy.ts`, `features/visit`, `features/backpack` («Regalar»), iconos en `apps/web/src/app` y DESIGN.md | `carogotchi.gift`, `carogotchi.emote`, `interaction.gift`, `interaction.emote` | 6.2, `spend` e `itemQuantityAtLeast` de 4.2, `sheet` y `confirm-dialog` |

Migración: `0012_social.sql`, en 6.1. El número es orientativo: una prueba existente (`apps/api/test/node/sql-and-migrations.test.ts`) exige numeración sin huecos, así que toma el siguiente número libre al fusionarse y quien fusiona segundo renumera (AD-19).

### Dónde viven los tests de aceptación

| Historia | Vitest (pista de tests) | Playwright (pista de tests) | Pista de implementación |
| --- | --- | --- | --- |
| 6.1 | `apps/api/test/social/**` | `e2e/specs/clan.spec.ts` | Archivos de la fila 6.1 |
| 6.2 | `packages/rules/test/**` y `apps/api/test/social/**` | `e2e/specs/visit.spec.ts` (tres casos `@ci`) | Archivos de la fila 6.2 y sus `*.unit.test.ts` |
| 6.3 | `packages/rules/test/**` y `apps/api/test/social/**` | `e2e/specs/visit.spec.ts` (un caso `@ci`) | Archivos de la fila 6.3 y sus `*.unit.test.ts` |

No hay control de reloj en el navegador: los estados se siembran en D1.

### Pasos de persona y verificación local

| Historia | Solo una persona | Un agente construye y verifica en local |
| --- | --- | --- |
| 6.1 | Ninguno | Todo, con D1 local, `TestClock` y estados sembrados |
| 6.2 | Probar en `preview` con dos móviles de Familias distintas | Todo lo demás |
| 6.3 | Ninguno obligatorio | Todo |

### Qué puede ir en paralelo y dónde choca

- **Dentro de la épica:** nada en paralelo; la cadena es 6.1 → 6.2 → 6.3.
- **Con otras épicas:** E06 va después de E04 y puede ir a la vez que E03, E05 y E09. E07 y E08 esperan a la 6.3; E08 puede empezar tras la 6.2 si se acepta que Regalos y Emotes lleguen después.
- **Archivos de choque:** `packages/rules/src/care.ts` (`ctx`, `CareState`), `packages/content/src/care.json`, `packages/contracts/src/carogotchi.ts`, las sentencias de `features/care`, `features/metrics`, `apps/api/src/http/policy.ts`, la tabla de rutas, `apps/web/src/app/shell.tsx` y `e2e/support/labels.ts`.
- **Migraciones:** `0012` es orientativo; la prueba de numeración sin huecos obliga a renumerar a quien fusiona segundo.

## Boundaries

- Non-goal: Citas, Amistad y huevos de amistad; owner: epic-amistad-entre-carogotchis.
- Non-goal: Muro, «Mientras no estabas», ranking y responder desde el resumen; owner: epic-vida-del-clan.
- Non-goal: presencia y coincidir en directo; owner: epic-juntos-en-directo.
- Non-goal: sprites y animación de las Especies; owner: epic-escena-pixel-art.
- Non-goal: chat, texto libre, devolver o negociar un Regalo y «Curar», dormir o jugar con un Carogotchi ajeno.
- Touch point: `applyCare`, `daily_usage`, `usageBelow` y `GET /api/admin/metrics`; owner: epic-cuidar-un-carogotchi.
- Touch point: `spend`, pilas de la Mochila y barra de pestañas; owner: epic-objetos-y-mochila.
- Touch point: visibilidad de los Carogotchis que descansan; owner: epic-coleccion-y-carodex.
- Touch point: los hechos `visit.made` e `interaction.*`, que E08 pintará; owner: epic-vida-del-clan.

## References

- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Epic map, E06
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/visita.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-3 a AD-6, AD-8, AD-9, AD-11, AD-20 y AD-22; módulo `social`)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md (AD-90 a AD-99)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/contract.yaml

## Notes

- Decision: 2026-12-26 – guardado del PRD para esta épica: Ayudar es alimentar, limpiar o animar.
- Decision: 2026-12-26 – guardado del PRD para esta épica: Los Regalos son comida u otros Objetos.
- Decision: 2026-12-26 – guardado del PRD para esta épica: La Ayuda tiene Límite diario.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: OQ-6 y OQ-8 quedan cerradas con D-E06-01 y D-E06-02.
- Decision: 2026-12-26 – AD-20: los Carogotchis de un Miembro retirado no se ven ni admiten Interacciones; el Límite diario no se toca.
- Waits on epic-objetos-y-mochila because: Objetos de E04 y, a través de ella, el cuidado de E02.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E06-01, Límites diarios por Miembro y Día del Clan (cierra OQ-8 y, con los cuadritos, UXQ-4): Ayuda 3 (compartidas entre dar comida, limpiar y animar), Regalo 1 y Emote 5; la Cita, 1, la fija E07.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E06-02, cómo se cura con ayuda ajena (cierra OQ-6): un familiar no puede usar «Curar»; un Carogotchi enfermo se recupera cuando recibe 3 Ayudas estando enfermo (de una o de varias personas, el mismo día o en días distintos) o cuando alguien le regala una medicina, que se aplica al momento.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E06-03, efecto de la Ayuda: el mismo que el cuidado básico del dueño (dar comida +2 segmentos, limpiar +3, animar +2 de Alegría sin gastar Energía); a un enfermo se le puede ayudar aunque el medidor esté lleno y un familiar no puede dormirlo ni despertarlo.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E06-04, Regalos (cierra UXQ-3 y confirma A-UX-5): la comida y la medicina se aplican al Carogotchi al regalarlas y los juguetes van a la Mochila del dueño; un Regalo no se devuelve ni se negocia y la medicina solo se puede regalar a un enfermo.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E06-05, Emotes (confirma A-UX-6): los seis fijos Hola, Corazón, ¡Ánimo!, Risa, ¡Bien! y Te echo de menos, que no cambian nada del Carogotchi.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E06-06, a quién: a cualquier Carogotchi visible de otro Miembro, de mi Familia o de otra, nunca a los propios; a un Huevo solo se le puede visitar y enviar Emotes; para OKR-3 solo cuentan los de otra Familia.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E06-07, una visita se anota como mucho una vez por visitante, Carogotchi y Día del Clan y como mucho 20 al día por Miembro.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E06-08, una Interacción rechazada (no tiene hambre, está dormido, límite agotado) no gasta el Límite ni el Objeto.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E06-09, los tres botones de Ayuda comparten una fila de cuadritos «Ayudas de hoy»; Regalo y Emote tienen la suya.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E06-10, se anotan como mucho 20 visitas por Miembro y Día del Clan; por encima, la ruta responde 200 sin guardar nada; la limpieza semanal borra las de más de 7 días.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E06-11, un Regalo de comida necesita sitio en el medidor también con un enfermo.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: R-E06-01, la única comunicación son los seis Emotes y los nombres ya existentes (INV-4); no se añade texto, foto ni reacción libre.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: R-E06-02, un Regalo aplicado no se puede deshacer y por eso se pide confirmación antes de enviarlo.
- Assumption: una Ayuda o un Regalo de comida no cuentan para el tope de 400 comandos de juego de E02; los Límites de Interacción son los suyos.
- Assumption: el Regalo de comida no suma al contador de Ayudas a un enfermo; solo lo hacen las Ayudas.
- Assumption: el Regalo de juguete a un Huevo se rechaza con `egg`, porque D-E06-06 solo admite visita y Emotes.
- Assumption: un Huevo, que aún no tiene nombre, se muestra como «Huevo».
- Assumption: «Cómo va el clan» no pinta `okr3`; E06 solo lo entrega en la ruta.
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: todo comando de juego nuevo debe exigir en su lote `memberActive` del dueño de cada Carogotchi que escribe: `versionIs` del Carogotchi solo no basta, porque una retirada en el tercer intento no los toca (D-E02-27, AD-47 de E02).
