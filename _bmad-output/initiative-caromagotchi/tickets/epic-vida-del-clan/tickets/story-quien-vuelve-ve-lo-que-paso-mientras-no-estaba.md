---
id: 2
type: story
title: "Quien vuelve ve lo que pasó mientras no estaba"
parent: epic-vida-del-clan
covers: ["E08-REQ-30", "E08-REQ-31", "E08-REQ-32", "E08-REQ-33", "E08-REQ-34", "E08-REQ-35", "E08-REQ-36", "E08-REQ-37", "E08-REQ-38", "E08-REQ-39", "E08-REQ-40", "E08-REQ-41", "E08-REQ-42", "E08-REQ-43", "E08-REQ-44", "E08-REQ-45", "E08-REQ-46", "E08-REQ-47", "E08-REQ-48", "E08-REQ-49", "E08-REQ-50", "E08-REQ-51", "E08-REQ-52", "E08-REQ-53", "E08-REQ-68", "E08-REQ-69", "E08-REQ-70", "E08-REQ-71"]
okrs: [OKR-3]
invariants: [INV-1, INV-4, INV-6, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md"]
after: [1]
refined: true
hitl: true
risk: medium
---

# Quien vuelve ve lo que pasó mientras no estaba

## Description

Quien vuelve ve antes de Casa quién cuidó de sus Carogotchis, sus Citas y sus huevos de amistad, responde con un Emote y lo marca como visto. Una persona lo comprueba en `preview` con dos móviles: uno ayuda y el otro vuelve al día siguiente.

## Requirements

- **E08-REQ-30 – Marca de visto:** El Sistema deberá crear con la migración `0015_activity_seen.sql` (número orientativo), solo de estructura, la tabla `activity_seen` del módulo `activity`, con `member_id` como clave primaria, `last_seen_seq` de 0 o más, sin guardar cuándo se marcó (D-E08-22) y valiendo la marca 0 sin fila.
- **E08-REQ-31 – Leer lo pasado:** WHEN un Miembro con sesión pide `GET /api/while-away`, el Sistema deberá responder 200 con `serverNow`, `memberId`, `today`, `nextDayAt`, `upToSeq`, `eggs`, `people`, `more`, `dates`, `carogotchis` y `emotes` (`used` y `max`), sin escribir nada.
- **E08-REQ-32 – Permisos:** IF `GET /api/while-away` (`whileAway.read`) o `POST /api/while-away/seen` (`whileAway.markSeen`) llega sin sesión o con PIN temporal, THEN el Sistema deberá responder `unauthenticated` o `forbidden` respectivamente, sin exigir ningún rol a un Miembro activo.
- **E08-REQ-33 – Hechos considerados:** El Sistema deberá considerar solo los hechos con `seq` mayor que la marca y cuyo dueño es el Miembro que pide que sean `visit.made` o `interaction.*` de otro autor, o `egg.granted` de amistad de una Cita que hizo el otro dueño (D-E08-21) y que también va tras la marca (D-E08-47).
- **E08-REQ-34 – Tope de lectura:** El Sistema deberá leer como mucho 200 de esos hechos por el índice `activity_owner_seq` en orden de `seq`, devolviendo en `upToSeq` el `seq` más alto leído o la marca actual si no hay ninguno.
- **E08-REQ-35 – Agrupar por persona:** El Sistema deberá agrupar `people` por autor, con `counts` de `visit`, `help`, `gift`, `date` y `emote` y el `clanDay` de su hecho más reciente, sin ninguna hora, ordenado por ese hecho, con 5 personas como mucho y `more` verdadero si hay más.
- **E08-REQ-36 – A quién responder:** El Sistema deberá devolver en `replyTo` el Carogotchi con el que esa persona tuvo la Cita más reciente o, si no hubo Cita, su primer Carogotchi visible en casa, y `null` si no tiene ninguno.
- **E08-REQ-37 – Autor retirado:** WHEN el autor de un hecho está retirado, el Sistema deberá mostrarlo en `people` con su nombre y avatar y con `replyTo` a `null`.
- **E08-REQ-38 – Huevos, Citas y estado actual:** El Sistema deberá devolver en `eggs` los huevos de amistad cuya concesión siga `pending` (leídas por `member_id` y cruzadas en código), en `dates` las 5 Citas más recientes con `own`, `other`, `level` y `clanDay` y en `carogotchis` mis Carogotchis como están ahora según `advance`, nunca según hechos antiguos, con `gifted` verdadero en los que recibieron un Regalo en ese tramo.
- **E08-REQ-39 – Marcar como visto:** WHEN llega `POST /api/while-away/seen` con `memberId` y `upToSeq`, el Sistema deberá insertar la fila si falta y actualizar la marca solo si `upToSeq` es mayor, guardando `memberActive`, sin `commandId` y respondiendo 200 `{}`; si `memberId` no es el de la sesión, deberá responder `forbidden` sin guardar nada (D-E08-11).
- **E08-REQ-40 – Marca imposible:** IF `upToSeq` es mayor que la marca y que el último hecho que se le puede contar (D-E08-49), THEN el Sistema deberá responder `validation_failed` sin guardar nada.
- **E08-REQ-41 – Antes de Casa:** WHEN un Miembro entra, tras el PIN o al abrir con sesión, la web deberá pedir el resumen bajo la pantalla de carga, antes de pintar Casa, y mostrar «Mientras no estabas» si `people` o `eggs` no están vacíos.
- **E08-REQ-42 – Sin novedades:** IF `people` y `eggs` llegan vacíos, la lectura falla o no responde en 10 s, THEN la web deberá ir a Casa sin mostrar la pantalla ni marcar nada.
- **E08-REQ-43 – Huevo de amistad:** WHEN hay huevos de amistad, la web deberá mostrar primero cada uno a pantalla completa con «¡Huevo de amistad!», «{mío} y {otro} son amigos» (sin un nombre, solo el título) y «Ver huevo».
- **E08-REQ-44 – Cada Cita:** WHEN hay Citas, la web deberá mostrar después de los huevos, por cada una, la escena de Cita de E07 (E07-REQ-57) con «Seguir» en lugar de «¡Vale!» y además «Saltar», que deja atrás las Citas que queden, sin la línea «¡Ya tienen {n} corazones!»; con movimiento reducido, su imagen fija (D-E08-14); sus botones esperan 1000 ms (D-E08-50).
- **E08-REQ-45 – Filas por persona:** La web deberá mostrar después una fila por persona con avatar, nombre e iconos con cantidad, como «2 ayudas», «1 regalo» y el corazón, y, cuando `more` es verdadero, «Ver todo en el Muro», que abre el Muro sin marcar como visto.
- **E08-REQ-46 – Así están ahora:** La web deberá mostrar al final la sección «Así están ahora» con mis Carogotchis, un huevo como «Huevo» (D-E08-36) y sin la sección si no hay ninguno, y el botón «¡Vale!».
- **E08-REQ-47 (OKR-3) – Responder:** WHEN alguien toca «Responder» en una fila con `replyTo`, la web deberá abrir la hoja de Emotes de E06 para ese Carogotchi, pintando los usos que quedan según `emotes` y, sin usos, la luna con «Mañana», sin ofrecer el botón cuando `replyTo` es `null`.
- **E08-REQ-48 – Vale:** WHEN alguien toca «¡Vale!», la web deberá enviar `upToSeq` a `POST /api/while-away/seen` e ir a Casa solo tras un 200, quedándose en la pantalla con «No ha podido ser» si falla (o «Vas muy deprisa. Espera un minuto.» con `rate_limited`, D-E08-46), de modo que si la aplicación se cierra antes la pantalla vuelva a salir.
- **E08-REQ-49 – Efectos en Casa:** WHILE dura la sesión en la que se cerró la pantalla con «¡Vale!» y hasta que se recarga, la web deberá mostrar en Casa la capa de regalo en los Carogotchis que recibieron algo (D-E08-39).
- **E08-REQ-50 – Dos dispositivos y llegadas tardías:** Las pruebas de API deberán comprobar que dos dispositivos con marcas distintas dejan la mayor, que una Interacción posterior a la lectura sale la vez siguiente, que un hecho registrado con fecha pasada no se pierde y que lo propio no sale.
- **E08-REQ-51 – Pruebas `@ci` del regreso:** La integración continua deberá ejecutar con la etiqueta `@ci` el caso «un Miembro que vuelve ve quién visitó y ayudó a su Carogotchi y, tras “¡Vale!”, no vuelve a salir».
- **E08-REQ-52 – Política y sin escrituras:** Las pruebas de API deberán cubrir la política de las dos rutas, que la marca no retrocede, el `upToSeq` imposible, el corte en 5 personas y en 5 Citas, que quien hizo la Cita no vuelve a ver su huevo, `emotes`, el `memberId` de otro perfil y que ningún `GET` escribe.
- **E08-REQ-53 – Comprobación en dos móviles:** Una persona deberá comprobar en `preview` con dos móviles que uno ayuda al Carogotchi del otro y que este, al volver al día siguiente, ve quién le ayudó antes de Casa.
- **E08-REQ-68 – Sin marca inicial:** El Sistema no deberá llevar ninguna migración de datos para `activity_seen`: un Miembro sin fila tiene la marca en 0, también quien ya existía (D-E08-23).
- **E08-REQ-69 – Paso de la entrada:** La web deberá tratar «Mientras no estabas» como un paso de la entrada que sale como mucho una vez por entrada o arranque, sin pedir el resumen cuando la entrada restaura pasos anteriores (vuelta a otra pestaña, a una Visita, a «Yo» o a la administración tras una sesión caducada) ni tras «Aquí no se puede pasar», y en el que «Atrás», Esc y el botón atrás llevan a Casa sin marcar desde cualquier pantalla (D-E08-32 y D-E08-40).
- **E08-REQ-70 – Volver a la aplicación:** WHEN alguien vuelve a la aplicación estando en Casa y sin nada en curso y ha llegado `nextDayAt` (el Día del Clan ha cambiado desde la última vez que la web pidió el resumen) o la web no tiene ninguna respuesta de ese Miembro (D-E08-34), la web deberá pedirlo de nuevo y mostrar «Mientras no estabas» si trae novedades.
- **E08-REQ-71 – Prueba de la vuelta:** Las pruebas de navegador deberán comprobar que una aplicación que sigue abierta pide el resumen al volver a ella cuando ha cambiado el Día del Clan y no lo pide el mismo día.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-4` (Sin texto libre entre Miembros), `INV-6` (Datos personales mínimos), `INV-10` (Estado compartido único)
- Must not change: la tabla `activity` (solo se lee), los Límites diarios y la ruta de Emote de E06, y `meSchema`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E08-REQ-30, 31, 32 | Miembro sin fila de marca pide la ruta; sin sesión y con PIN temporal en las dos rutas | Marca 0; 200 con los once campos sin escrituras; `unauthenticated` y `forbidden` | Pruebas de API y de migraciones |
| E08-REQ-33, 34, 35 | Hechos propios, ajenos y un huevo de amistad, 6 autores y más de 200 hechos | Solo lo ajeno sobre lo mío y el huevo; 200 como mucho y `upToSeq` del último leído; 5 personas y `more` verdadero | Pruebas de API |
| E08-REQ-36, 37, 38 | Autor con dos Citas, autor sin Cita, autor sin Carogotchi en casa y autor retirado; 7 Citas, un huevo ya traído a casa, un huevo de una Cita que hizo quien pregunta, un Regalo y un Carogotchi enfermo pendiente | `replyTo` el de la Cita más reciente, el primero visible en casa o `null`; el retirado sale con nombre; 5 en `dates`; el huevo entregado y el de su propia Cita no salen; `gifted` cierto; `carogotchis` lo muestra enfermo | Pruebas de API |
| E08-REQ-39, 40 | Marcar 40 y luego 30, marcar un `seq` que no existe y marcar con el `memberId` de otro perfil | La marca queda en 40; `validation_failed` y `forbidden` sin cambios | Pruebas de API |
| E08-REQ-41, 42 | Entrar con novedades, sin novedades y con la lectura fallando | La pantalla sale antes de Casa solo en el primer caso; en los otros, Casa sin marcar | Playwright |
| E08-REQ-43, 44, 45, 46 | Un huevo de amistad, una Cita, dos personas con «2 ayudas» y «1 regalo» y `more` | Huevo, escena de la Cita con «Seguir» y «Saltar», filas, «Ver todo en el Muro» sin marcar, «Así están ahora» y «¡Vale!», en ese orden y con los textos exactos | Playwright con hechos sembrados |
| E08-REQ-47, 48, 49 | Tocar «Responder» con usos y sin usos, cerrar sin «¡Vale!», reabrir, tocar «¡Vale!» con `seen` fallando y después bien | Hoja de Emotes de E06 con sus usos o la luna con «Mañana»; la pantalla vuelve a salir; «No ha podido ser» y se queda; tras el 200, Casa con la capa de regalo y no sale más | Playwright |
| E08-REQ-50, 51, 52 | Dos dispositivos, hecho con fecha pasada, Interacción entre leer y marcar, y el subconjunto `@ci` | No se pierde ni se repite nada y el caso `@ci` pasa | Pruebas de API, Playwright y CI |
| E08-REQ-53 | Dos móviles en `preview`: uno ayuda y el otro entra al día siguiente | Ve antes de Casa quién le ayudó y, tras «¡Vale!», no vuelve a salir | Persona |
| E08-REQ-68 | Base con Miembros y hechos anteriores; aplicar la migración; alta posterior | Ninguno tiene fila y la marca de todos vale 0 | Pruebas de migraciones y de API |
| E08-REQ-69 | Entrar, pulsar «Atrás»; volver a «Yo» tras una sesión caducada; pasar por «Aquí no se puede pasar» | «Atrás» lleva a Casa sin marcar; en los otros dos casos no se pide el resumen | Playwright |
| E08-REQ-70, 71 | Aplicación abierta en Casa; volver el mismo día y después de `nextDayAt` | El mismo día no se pide; al cambiar el día se pide y sale si hay novedades | Playwright con `page.clock` |

Verify: En local, con una visita y una Ayuda sembradas sobre su Carogotchi, un Miembro entra, ve quién fue, toca «¡Vale!» y al volver a entrar la pantalla no sale.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/epic-vida-del-clan.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-3, AD-6, AD-8, AD-9, AD-11, AD-19, AD-20 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md (AD-110 a AD-117)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/contract.yaml
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md (`activity`, `advance` y Día del Clan)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md (Interacciones, Visita y Emotes)

## Notes

- Orden de construcción: segunda historia, tras la 8.1.
- Los contratos de las tres pistas están en `apps/api/test/CONTRACTS-8.2.md` (R327 a R377 y R379, R381 y R384 a R386).
- Puede ir en paralelo con la 8.3.
- Choca con la 8.3 en `apps/api/src/http/policy.ts`, la tabla de rutas, `packages/contracts/src/wall.ts` y `e2e/support/labels.ts`; con E07 y otras épicas en `shell.tsx`, el flujo de entrada (`apps/web/src/features/entry`) y los números de migración (`0015` es orientativo).
- La escena de Cita es la de E07: `DateScreen` (`apps/web/src/features/visit/date-screen.tsx`) se amplía para otro botón final y «Saltar» y deja de exigir `leveledUp`. La hoja es `EmoteSheet`. Las pruebas siembran los hechos en D1.
- Las pruebas de navegador en las que un dueño entra después de que otro haya actuado sobre su Carogotchi encuentran ahora esta pantalla: se revisan `friendship.spec.ts`, `gifts-emotes.spec.ts` y `visit.spec.ts`. `activity_seen` entra en `TABLES` de `apps/api/test/support/database.ts` y en `forgetGame` de `e2e/support/database.ts`.
- Pasos de persona: con dos móviles en `preview`, uno ayuda y el otro vuelve al día siguiente. La D1 de `preview` se recrea con cada pull request: hacer la prueba sin abrir otra entre medias.
