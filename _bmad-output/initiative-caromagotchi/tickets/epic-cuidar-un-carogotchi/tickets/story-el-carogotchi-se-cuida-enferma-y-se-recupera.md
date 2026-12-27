---
id: 3
type: story
title: "El Carogotchi se cuida, enferma y se recupera"
parent: epic-cuidar-un-carogotchi
covers: ["E02-REQ-61", "E02-REQ-62", "E02-REQ-63", "E02-REQ-64", "E02-REQ-65", "E02-REQ-66", "E02-REQ-67", "E02-REQ-68", "E02-REQ-69", "E02-REQ-70", "E02-REQ-71", "E02-REQ-72", "E02-REQ-73", "E02-REQ-74", "E02-REQ-75", "E02-REQ-76", "E02-REQ-77", "E02-REQ-78", "E02-REQ-79", "E02-REQ-80", "E02-REQ-81", "E02-REQ-82", "E02-REQ-83", "E02-REQ-84", "E02-REQ-85", "E02-REQ-86", "E02-REQ-87", "E02-REQ-88", "E02-REQ-89", "E02-REQ-90", "E02-REQ-91", "E02-REQ-92", "E02-REQ-93", "E02-REQ-138", "E02-REQ-139"]
okrs: [OKR-1, OKR-2]
invariants: [INV-5, INV-7, INV-9, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/contract.yaml"]
after: [2]
refined: true
hitl: true
risk: high
---

# El Carogotchi se cuida, enferma y se recupera

## Description

El dueño cuida a su Carogotchi con las seis teclas restantes, ve sus medidores y su estado, y un Carogotchi desatendido se pone triste, enferma y se recupera con «Curar». Una persona lo deja un día entero en `preview` y compara las bajadas.

**Riesgo alto:** hay concurrencia sobre el mismo Carogotchi y reglas que deciden si enferma; un error se ve en cada visita.

## Requirements

- **E02-REQ-61 – Comer:** WHEN el dueño envía `feed` a un Carogotchi despierto con medidor de Comida menor que 5, el Sistema deberá sumar 2880 a `food` con tope 7200.
- **E02-REQ-62 – Baño:** WHEN el dueño envía `clean` a un Carogotchi despierto con medidor de Limpieza menor que 5, el Sistema deberá sumar 4320 a `hygiene` con tope 7200.
- **E02-REQ-63 – Jugar:** WHEN el dueño envía `play` a un Carogotchi despierto, no `sick`, con medidor de Alegría menor que 5 y `energy` de 2161 o más, el Sistema deberá sumar 2880 a `happiness` con tope 7200 y restar 720 a `energy`.
- **E02-REQ-64 – Dormir y despertar:** WHEN el dueño envía `sleep` (despierto, medidor de Energía menor que 5) o `wake` (dormido), el Sistema deberá guardar `asleep` a verdadero o a falso respectivamente.
- **E02-REQ-65 – Curar:** WHEN el dueño envía `heal` a un Carogotchi `sick`, dormido o despierto, el Sistema deberá subir a 2880 cada estadística que esté por debajo y dejarlo `well` sin despertarlo.
- **E02-REQ-66 – Acción fuera de estado:** IF una acción no encaja con la etapa, el sueño o la salud del Carogotchi, THEN el Sistema deberá responder `state_changed` con `reason` `egg`, `asleep`, `awake`, `sick` o `not_sick` según corresponda.
- **E02-REQ-67 – Medidor lleno:** IF llega `feed`, `clean`, `play` o `sleep` con su medidor en 5, THEN el Sistema deberá responder `state_changed` con `reason` `not_needed` sin cambiar nada.
- **E02-REQ-68 – Demasiado cansado:** IF llega `play` con `energy` de 2160 o menos, THEN el Sistema deberá responder `state_changed` con `reason` `too_tired`.
- **E02-REQ-69 – Orden de motivos:** WHEN una acción tiene varios motivos de rechazo, el Sistema deberá devolver el primero en el orden `egg`/`not_egg`, `asleep`/`awake`, `sick`/`not_sick`, `not_needed`, `too_tired`, `cooling`.
- **E02-REQ-70 – Bienestar tras la acción:** WHEN el Sistema acepta una acción sobre un Carogotchi no `sick`, el Sistema deberá recalcular al instante su bienestar (`sad` si queda alguna estadística baja, `well` si no queda ninguna).
- **E02-REQ-71 – Recuperación registrada:** WHEN «Curar» saca a un Carogotchi de `sick`, el Sistema deberá registrar `carogotchi.recovered` con `payload` `{ "by": "owner" }` en el mismo lote.
- **E02-REQ-72 – Cuidar es gratis:** El Sistema deberá permitir las siete acciones de cuidado sin Objetos ni coste (A-12), sin más límite diario que el tope de comandos de juego.
- **E02-REQ-73 (OKR-1) (OKR-2) – Cuidado medible:** WHEN se acepta una acción del dueño distinta de `wake`, el Sistema deberá registrar `care.performed` con `payload.action`, solo cuando el autor es el dueño.
- **E02-REQ-74 – Transiciones guardadas:** WHEN un comando guarda el estado avanzado, el Sistema deberá guardar en el mismo lote cada transición pendiente sin autor, con su instante exacto y su id determinista.
- **E02-REQ-75 – Lectura con pendientes:** WHEN `listCarogotchisOf(memberId, now)` o `readCarogotchi(id, now)` del módulo `care` devuelven un Carogotchi, el Sistema deberá devolver sin escribir `{ carogotchi, pendingTransitions }`, de modo que unir por `transitionId` las pendientes con los hechos guardados no deje duplicados.
- **E02-REQ-76 – Dos cuidados a la vez:** WHEN dos comandos `care` concurren sobre el mismo Carogotchi, el Sistema deberá repetir el que pierde la guarda `versionIs` sobre el estado nuevo y responderle con éxito o con `state_changed`.
- **E02-REQ-77 – Solo intención:** El Sistema deberá aceptar en `POST /api/carogotchis/{id}/care` solo `commandId` y `action`, sin estadísticas, cantidades ni resultados del cliente.
- **E02-REQ-78 – Reintentos agotados:** IF un comando de cuidado pierde la guarda en sus 3 intentos, THEN el Sistema deberá responder `conflict` para que la web ofrezca repetirlo con el mismo `commandId`.
- **E02-REQ-79 – Un día sin visitas:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán comprobar que una cría que parte de 7200 en las cuatro muestra tras 1440 minutos 2880, 4320, 2880 y 4320 (medidores 2, 3, 2 y 3) y sigue `well`.
- **E02-REQ-80 – Pruebas de carreras de cuidado:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán cubrir dos cuidados simultáneos, una fila de `activity` sembrada con el id de una transición pendiente (que acaba en `conflict` tras 3 intentos) y un reloj anterior a `last_updated_at`, que nunca retrocede.
- **E02-REQ-81 – Pruebas `@ci` del cuidado:** La integración continua deberá ejecutar con la etiqueta `@ci` un cuidado que sube un medidor y el rechazo `forbidden` por la API de cuidar el Carogotchi de otro.
- **E02-REQ-82 – Cuatro medidores:** WHILE el Carogotchi es cría o adulto, la web deberá mostrar cuatro medidores de 5 segmentos con los nombres Comida, Limpieza, Alegría y Energía, expuestos como `meter`, en `brick` con «!» cuando la estadística está baja.
- **E02-REQ-83 – Cinco teclas:** La web deberá mostrar siempre en el mismo orden las teclas Comer, Baño, Jugar, Dormir y Curar, con las no disponibles en `aria-disabled` pero tocables.
- **E02-REQ-84 – Tecla hasta la respuesta:** WHEN alguien toca una tecla disponible, la web deberá mantenerla hundida hasta la respuesta y animar el efecto solo si el servidor lo confirma.
- **E02-REQ-85 – Tecla que explica:** WHEN alguien toca una tecla no disponible, la web deberá mostrar en un `toast` «No tiene hambre», «Ya está limpio», «No quiere jugar más», «No tiene sueño», «Está dormido», «Está cansado», «Está malito. ¡Cúralo!» o «Está sano» según la tecla y el `reason`.
- **E02-REQ-86 – Dormir y noche:** WHILE el Carogotchi duerme, la web deberá mostrar la escena de noche con la tecla «Arriba» en lugar de «Dormir».
- **E02-REQ-87 – Prioridad de la escena:** La web deberá representar un solo estado con la prioridad dormido, enfermo, triste y bien, con insignia y escenario.
- **E02-REQ-88 – Tecla que hace falta:** WHILE el Carogotchi está `sad` o `sick`, la web deberá marcar la tecla que hace falta (con «Curar» resaltada si está enfermo y «Dormir» marcada si solo la Alegría está baja y «Jugar» se rechaza por `too_tired`).
- **E02-REQ-89 – Texto alternativo vivo:** La web deberá actualizar el texto alternativo del Carogotchi con su estado y anunciar cada cambio de medidor al lector de pantalla.
- **E02-REQ-90 – Refresco sin renovar:** WHEN la pantalla recupera el foco o pasan 60 segundos con la pestaña visible, la web deberá volver a leer `GET /api/carogotchis` con `X-Refresh: auto`.
- **E02-REQ-91 – Respuesta más antigua:** IF llega una respuesta con `version` menor que la mostrada, o con la misma `version` y `serverNow` menor, THEN la web deberá descartarla.
- **E02-REQ-92 – Fallo y sin conexión:** IF no hay conexión o el servidor falla, THEN la web deberá mostrar «No hay conexión» o el `toast` «No ha podido ser» sin predecir el resultado.
- **E02-REQ-93 – Sin prisa ni culpa:** La web deberá presentar el cuidado sin cuentas atrás, temporizadores ni textos que culpen a quien no ha venido.
- **E02-REQ-138 – Tope en el resto de cuidados:** IF llega `feed`, `clean`, `play`, `sleep`, `wake` o `heal` con el tope del día alcanzado, THEN el Sistema deberá responder `daily_limit_reached` sin cambiar nada.
- **E02-REQ-139 – Aviso del tope:** IF un comando responde `daily_limit_reached`, THEN la web deberá mostrar el `toast` «Por hoy ya está. Vuelve mañana», dejando las teclas como están.

## Invariants & Boundaries

- Binding invariants: `INV-5` (Sin muerte permanente), `INV-7` (Cada uno cuida lo suyo), `INV-9` (Decaimiento determinista), `INV-10` (Estado compartido único)
- Must not change: Adopción, nacimiento, recibos y hechos de la historia 2.2.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-61, 62, 63, 64, 65 | Cada acción sobre una cría con los medidores bajos, y «Curar» con 0/0/0/0 | Comer +2880, Baño +4320, Jugar +2880 de Alegría y −720 de Energía, Dormir y Arriba, Curar deja 2880 en las cuatro y `well` | Pruebas de API con `TestClock` |
| E02-REQ-66, 67, 68, 69 | Acciones en Huevo, dormido, sano, con medidor en 5 y con `energy` 2160 | `egg`, `asleep`, `not_sick`, `not_needed`, `too_tired` en el orden fijado | Pruebas de API |
| E02-REQ-70, 71, 72, 73, 74, 75 | Curar un enfermo; cuidar sin Objetos; «Arriba»; guardar tras 56 h de abandono; llamar a `readCarogotchi` y `listCarogotchisOf` | `recovered` con `by: owner`, `care.performed` solo del dueño y ninguno por `wake`, `became_sad` y `became_sick` con su instante, y `pendingTransitions` sin duplicar | Pruebas de API, consulta a D1 y el módulo `care` por `apps/api/test/support/seams.ts` (ninguna ruta de E02 devuelve las pendientes) |
| E02-REQ-76, 77, 78, 80 | Dos cuidados a la vez, cuerpo con estadísticas, una fila de `activity` sembrada con el id de una transición pendiente y reloj anterior | Los dos se resuelven sobre el estado nuevo; `validation_failed` o campos ignorados sin efecto; `conflict` tras 3 intentos; `last_updated_at` no retrocede | Pruebas de API con el `Store` que intercala |
| E02-REQ-79 | Cría con 7200 y `TestClock` avanzado 1440 minutos | 2880/4320/2880/4320, medidores 2/3/2/3 y `well` | Prueba de API |
| E02-REQ-81 | Ejecutar el subconjunto `@ci` | Un cuidado sube un medidor y cuidar el ajeno responde `forbidden` | Playwright y CI |
| E02-REQ-82, 83, 84, 85, 86, 87 | Casa con cría bien, triste, enferma y dormida | Cuatro medidores (baja en `brick` con «!»), cinco teclas en orden, tecla hundida hasta la respuesta, texto de cada motivo, «Arriba» y noche, una sola prioridad | Playwright con estados sembrados y revisión en móvil |
| E02-REQ-88, 89, 90, 91, 92, 93 | Lector de pantalla, volver a la pestaña, 60 s, respuesta atrasada y sin red | Tecla marcada («Dormir» si solo falta Alegría y está cansado) y «Curar» resaltada, texto vivo, refresco sin renovar sesión, respuesta antigua descartada, aviso sin predicción y sin culpa | Playwright, revisión y dos pestañas |
| E02-REQ-138, 139 | Las seis acciones con 400 comandos en `daily_usage` | `daily_limit_reached` sin cambios y «Por hoy ya está. Vuelve mañana», con las teclas como estaban | Pruebas de API y Playwright con el uso sembrado |

Verify: En `preview`, tras 24 horas despierta sin abrir el juego, la cría ha bajado 4320, 2880, 4320 y 2880 como en el ejemplo A, «Comer» sube Comida y un doble toque desde dos dispositivos no aplica dos veces el mismo `commandId`.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/epic-cuidar-un-carogotchi.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (secciones «AD-3 – Decaimiento perezoso sin escrituras de lectura», «AD-4 – Un solo camino para cambiar el estado», «AD-5 – Lote atómico con guardas de versión», «AD-6 – Comandos idempotentes y límites dentro del lote»; AD-2, AD-8, AD-11, AD-18)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md (AD-40 a AD-46)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/contract.yaml

## Notes

- Orden de construcción: tercera historia; bloquea a E03, E04 y E05, que pueden empezar cuando esté `built`.
- No se ejecuta en paralelo con otra historia de E02.
- El camino genérico de `care` llega de la 2.2; esta historia aporta las pruebas de aceptación de las acciones sin Huevo, la unión de pendientes en la lectura y la web.
- El paso 0 añade la carpeta `care` a `apps/api/vitest.config.ts`.
- Choca con la 2.2 en `packages/contracts/src/carogotchi.ts`, `features/care`, `apps/web/src/features/home` y `e2e/support/labels.ts`.
- Pasos de persona: dejar una cría despierta 24 horas en `preview` sin abrirla y comparar las bajadas con las del ejemplo A (4320, 2880, 4320 y 2880); no los valores absolutos, porque un recién nacido no parte de 7200. La D1 de `preview` se recrea con cada pull request: hacer la prueba sin abrir otra entre medias.
- Comprobación adicional (riesgo alto): revisar las carreras 1, 9, 12 y 13 del arch-epic antes de fusionar.
