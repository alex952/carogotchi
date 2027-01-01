---
id: 1
type: story
title: "El Muro cuenta lo que pasa en la Familia y en el Clan"
parent: epic-vida-del-clan
covers: ["E08-REQ-01", "E08-REQ-02", "E08-REQ-03", "E08-REQ-04", "E08-REQ-05", "E08-REQ-06", "E08-REQ-07", "E08-REQ-08", "E08-REQ-09", "E08-REQ-10", "E08-REQ-11", "E08-REQ-12", "E08-REQ-13", "E08-REQ-14", "E08-REQ-15", "E08-REQ-16", "E08-REQ-17", "E08-REQ-18", "E08-REQ-19", "E08-REQ-20", "E08-REQ-21", "E08-REQ-22", "E08-REQ-23", "E08-REQ-24", "E08-REQ-25", "E08-REQ-26", "E08-REQ-27", "E08-REQ-28", "E08-REQ-29"]
okrs: [OKR-3]
invariants: [INV-1, INV-4, INV-6, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/muro.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md"]
after: ["6.3"]
refined: true
hitl: false
risk: medium
---

# El Muro cuenta lo que pasa en la Familia y en el Clan

## Description

Cada Miembro ve en la pestaña Muro, por Familia o por Clan, quién visitó y ayudó a quién, quién ha nacido y quién ha enfermado, y desde ahí abre la Visita.

## Requirements

- **E08-REQ-01 – Leer el Muro:** WHEN un Miembro con sesión pide `GET /api/wall?scope=family` o `scope=clan`, el Sistema deberá responder 200 con `serverNow`, `memberId`, `today`, `entries` y `nextCursor`.
- **E08-REQ-02 – Permisos del Muro:** IF `GET /api/wall` (acción `wall.read`) llega sin sesión o con PIN temporal, THEN el Sistema deberá responder `unauthenticated` o `forbidden` respectivamente, sin exigir ningún rol a un Miembro activo.
- **E08-REQ-03 – Ámbito de Familia:** WHEN se pide `scope=family`, el Sistema deberá devolver solo los hechos cuyo autor o dueño es de la Familia del actor, tomada de la sesión y sin aceptar un id de Familia; un `egg.granted` cuenta solo por su dueño (D-E08-13).
- **E08-REQ-04 – Ámbito de Clan:** WHEN se pide `scope=clan`, el Sistema deberá devolver los hechos de todas las Familias, sin filtros ni búsqueda.
- **E08-REQ-05 – Tipos del Muro:** El Sistema deberá incluir en el Muro solo `visit.made`, `interaction.help`, `interaction.gift`, `interaction.date`, `interaction.emote`, `carogotchi.hatched`, `carogotchi.evolved`, `egg.granted` y `carogotchi.became_sick`, sin cuidados propios, Objetos ganados ni el paso a triste, y nada anterior a los últimos 30 Días del Clan (D-E08-17).
- **E08-REQ-06 – Forma de la entrada:** El Sistema deberá devolver cada entrada con `id`, `type`, `clanDay`, `actor`, `carogotchi`, `other`, `owner`, `detail` y `visitable`, con `null` en lo que el hecho no tiene, también el autor de un huevo de amistad (D-E08-13), y sin ninguna hora (`occurredAt` no sale del servidor).
- **E08-REQ-07 – Orden y página:** El Sistema deberá ordenar las entradas por `occurred_at` descendente y, a igualdad, por `id` descendente, en páginas de 20.
- **E08-REQ-08 – Cursor:** WHEN quedan entradas más antiguas, el Sistema deberá devolver en `nextCursor` el `id` de la última entrada servida, firmado por el servidor (D-E08-48), de modo que la página siguiente empiece justo después sin repetir ni saltar hechos con el mismo instante, y `null` cuando no quedan en los últimos 30 Días del Clan.
- **E08-REQ-09 – Cursor o ámbito no válidos:** IF `cursor` no es uno que el servidor haya dado, o `scope` no es `family` ni `clan`, THEN el Sistema deberá responder `validation_failed` con el campo no válido en `details.fields`.
- **E08-REQ-10 – Enfermo ahora:** WHILE un Carogotchi visible en casa del ámbito pedido está enfermo según `advance`, el Sistema deberá incluir en el Muro su último `carogotchi.became_sick`, esté o no guardado, unido a los demás hechos por `occurred_at` e `id` antes de paginar, ninguno de quien ya no está enfermo (D-E08-16) ni de quien enfermó antes de los últimos 30 Días del Clan (D-E08-31).
- **E08-REQ-11 – Sin duplicados:** WHEN una transición pendiente se guarda entre dos lecturas del Muro, el Sistema deberá mostrarla una sola vez, por su id determinista y su mismo `occurred_at`.
- **E08-REQ-12 – Nombres al leer:** El Sistema deberá resolver al leer los nombres y avatares de cada entrada a partir de los ids guardados, de modo que un renombrado se vea en todas las entradas del Carogotchi.
- **E08-REQ-13 – Miembro retirado:** WHILE un Miembro está retirado, el Sistema deberá conservar sus entradas del Muro con su nombre y avatar, con `visitable` falso en sus Carogotchis.
- **E08-REQ-14 – No visitable:** El Sistema deberá devolver `visitable` falso cuando el Carogotchi de la entrada es propio, es de un Miembro retirado, descansa o ya no es visible.
- **E08-REQ-15 – Índices del Muro:** El Sistema deberá crear con una migración propia, `0014_activity_wall_indexes.sql` (número orientativo), solo los índices `activity_owner_family` y `activity_actor_family` sobre `(owner_family_id, occurred_at, id)` y `(actor_family_id, occurred_at, id)`, sin tablas ni columnas nuevas de datos del Miembro.
- **E08-REQ-16 – Pestaña y segmentos:** La web deberá ofrecer la pestaña Muro en cuarto lugar con segmentos en forma de pestañas, recorribles con las flechas, «Familia» y «Clan», titulando el Muro del Clan con el nombre guardado del Clan.
- **E08-REQ-17 – Entrada del Muro:** La web deberá pintar cada entrada con el avatar del autor (sin autor, el del dueño), el icono del hecho, una frase, el día y el sprite a ×2 del Carogotchi, que es un huevo en `egg.granted` (el de su Especie si aún no hay Carogotchi), la cría en `carogotchi.hatched`, el adulto en `carogotchi.evolved` y la etapa actual en los demás.
- **E08-REQ-18 – Frases de Interacciones:** La web deberá escribir las visitas e Interacciones como «{autor} visitó a {nombre}», «{autor} dio de comer a {nombre}», «{autor} limpió a {nombre}», «{autor} animó a {nombre}», «{autor} hizo un regalo a {nombre}», «{propio} y {nombre} tuvieron una cita» o «{autor} saludó a {nombre}», esta última con el icono del Emote.
- **E08-REQ-19 – Frases de la vida:** La web deberá escribir el resto de hechos como «Ha nacido {nombre}», «{nombre} ya es adulto», «{dueño} tiene un huevo nuevo», «{dueño} tiene un huevo de amistad» o «{nombre} ha enfermado», llamando «un huevo» al Carogotchi en Huevo sin nombre y sin nombrar nunca la Especie de un huevo (D-E08-18).
- **E08-REQ-20 – Solo el día:** La web deberá mostrar en cada entrada solo «Hoy», «Ayer», el día de la semana hasta 6 días atrás o la fecha corta como «3 ene», nunca la hora.
- **E08-REQ-21 – Iconos del Muro:** La web deberá pintar los iconos originales de 16×16 `wall-visit`, `wall-hatch`, `wall-evolve`, `wall-egg` y `wall-sick` y reutilizar los de E06 y E07 para las Interacciones.
- **E08-REQ-22 (OKR-3) – Abrir la Visita:** WHEN alguien toca una entrada con `visitable` verdadero, incluido el botón «Visitar» de «{nombre} ha enfermado», la web deberá abrir la Visita de ese Carogotchi.
- **E08-REQ-23 – Ver más:** WHEN alguien toca «Ver más», la web deberá añadir las 20 entradas siguientes con `nextCursor`, ocultando el botón cuando es `null`.
- **E08-REQ-24 – Muro vacío:** IF el Muro no tiene entradas, THEN la web deberá mostrar «Aún no ha pasado nada» y el botón «Visitar», que lleva a Clan.
- **E08-REQ-25 – Refresco del Muro:** WHEN el Muro recupera el foco o pasan 60 segundos con la pestaña visible, la web deberá volver a leer solo la primera página con `X-Refresh: auto` y formar la lista con toda esa página seguida de las entradas ya cargadas que van después del `id` compartido más profundo y no están en ella, conservando el `nextCursor` anterior, o sustituir lista y cursor si no comparten ningún `id`, si la primera página llega sin `nextCursor` o si baja más que la única página cargada, moviendo la lista solo con la página arriba del todo (D-E08-28).
- **E08-REQ-26 – Sin contadores:** La web deberá presentar el Muro sin contadores de no leídos, sin contadores por persona, sin «última conexión» y sin texto escrito por Miembros salvo los nombres.
- **E08-REQ-27 – Muro para el lector de pantalla:** La web deberá exponer cada entrada como un elemento de lista con su frase y su día.
- **E08-REQ-28 – Pruebas del Muro:** Las pruebas de API deberán cubrir la política de la ruta, el orden y el cursor con dos hechos del mismo `occurred_at`, un cursor desconocido, la página de 20, el Muro de Familia, los 30 Días del Clan, la enfermedad antes y después de guardarse y tras curarse, los retirados, los nombres resueltos al leer, que ninguna respuesta lleva `occurredAt` y que ningún `GET` escribe.
- **E08-REQ-29 – Pruebas `@ci` del Muro:** La integración continua deberá ejecutar con la etiqueta `@ci` los casos «el Muro del Clan muestra “ha enfermado” y abre la Visita» y «el Muro sin sesión responde `unauthenticated`».

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-4` (Sin texto libre entre Miembros), `INV-6` (Datos personales mínimos), `INV-10` (Estado compartido único)
- Must not change: los hechos, la tabla `activity` y sus disparadores de solo añadir; la Visita y sus Interacciones de E06; la política de las rutas existentes.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E08-REQ-01, 02, 03, 04 | Miembro de «Olivo Uno» pide `family` y `clan`; después sin sesión y con PIN temporal | 200 con `serverNow`, `memberId`, `today`, `entries` y `nextCursor`; en `family` solo hechos de su Familia como autora o dueña, y un huevo de amistad solo en la de su dueño y en `clan` todos; `unauthenticated` y `forbidden` | Pruebas de API |
| E08-REQ-05, 06, 07 | Hechos de los nueve tipos más `care.performed`, un Objeto ganado y `became_sad`, y dos con el mismo `occurred_at` | Salen solo los nueve, con todos los campos y sin `occurredAt`, por `occurred_at` e `id` descendentes | Pruebas de API |
| E08-REQ-08, 09 | 41 hechos, dos empatados en el corte, y otro de hace 30 Días del Clan; `cursor=abc` (no existe) y `scope=otro` | Páginas de 20, 20 y 1 sin repetir ni saltar, con el `id` firmado como cursor y `nextCursor` `null` al final; `validation_failed` con `["cursor"]` y `["scope"]` | Pruebas de API |
| E08-REQ-10, 11 | Carogotchi en `sick` pendiente sin filas guardadas; después un comando guarda la transición; después se cura | «became_sick» sale una vez antes y una vez después, con el mismo `id` y `clanDay`, y ninguna tras curarse | Pruebas de API con `TestClock` |
| E08-REQ-12, 13, 14, 15 | Renombrar, retirar, poner a descansar un adulto, un Carogotchi propio; revisar la migración | Nombre nuevo en todas las entradas; las del retirado siguen con `visitable` falso, igual que el propio y el que descansa; dos índices y ninguna tabla ni columna nueva | Pruebas de API y de migraciones |
| E08-REQ-16, 17, 18, 19, 20, 21 | Abrir Muro → «Familia» y «Clan» con hechos sembrados de cada tipo, de hoy, de ayer, de hace 4 días y de hace 10, con un huevo pendiente | Cuarta pestaña, flechas entre segmentos, título con el nombre del Clan, avatar, icono, sprite ×2 (huevo, cría, adulto o etapa actual según el tipo), las 12 frases exactas y «Hoy», «Ayer», día o «3 ene» sin hora | Playwright y revisión en móvil |
| E08-REQ-22, 23, 24 | Tocar «Visitar» en un enfermo visitable, tocar una entrada propia, «Ver más» con 25 entradas y un Muro sin hechos | Se abre la Visita; la propia no abre nada; llegan 5 más y desaparece el botón; «Aún no ha pasado nada» y «Visitar» lleva a Clan | Playwright |
| E08-REQ-25, 26, 27 | Volver a la pestaña con «Ver más» ya usado, dejar pasar 60 s y usar lector de pantalla | Se lee solo la primera página con `X-Refresh: auto`, las entradas antiguas cargadas se conservan tras la página nueva; sin contadores ni texto libre; lista con frase y día | Playwright y revisión |
| E08-REQ-28, 29 | Ejecutar `pnpm test` y el subconjunto `@ci` | Pasan las pruebas de API del Muro y los dos casos `@ci` | CI |

Verify: En local, con un Carogotchi enfermo de otra Familia sin transición guardada, un Miembro abre Muro → «Clan», ve «{nombre} ha enfermado» y «Visitar» abre la Visita.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/epic-vida-del-clan.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/muro.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-3, AD-8, AD-9, AD-11, AD-16, AD-19, AD-20 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md (AD-110 a AD-117)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/contract.yaml
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md (`activity`, `advance` y Día del Clan)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md (Interacciones, Visita y Emotes)

## Notes

- Orden de construcción: primera historia; empieza cuando la 6.3 está `built` y bloquea a la 8.2 y la 8.3.
- No se ejecuta en paralelo con otra historia de E08. E07 ya está construida: el icono `date` (`DATE_ICON`) y los hechos de Cita y de huevo de amistad existen (E07-REQ-57).
- Los contratos de las tres pistas están en `apps/api/test/CONTRACTS-8.1.md` (R260 a R326 y R378, R380, R382 y R383).
- El paso 0 añade la carpeta `wall` a `apps/api/vitest.config.ts` y fija `packages/contracts/src/wall.ts`.
- Choca en `apps/web/src/app/shell.tsx`, `apps/api/src/http/policy.ts`, la tabla de rutas, `packages/contracts`, `e2e/support/labels.ts` y el número de migración de los índices, que toma el siguiente libre al fusionarse (AD-19).
- La barra pasa de cuatro a cinco pestañas: cambian `expectBar` de `e2e/support/backpack.ts` y las pruebas de cuatro pestañas de `backpack.spec.ts` y `clan.spec.ts`.
- Antes de esta historia se arregla el defecto de la Visita descrito en «Defecto conocido» del diseño de la épica.
- Los cinco iconos `wall-*` los aprobó el responsable de producto el 2026-12-31 (D-E08-27).
- Medir en `preview` la primera página del Muro del Clan: debe caber en 10 ms de CPU; `GET /api/clan` ya hace la misma lectura de Carogotchis, así que se comparan las dos.
- Pasos de persona: los de `docs/process/pasos-humanos.md`, «Épica E08» (CPU y filas en `preview`, lector de pantalla y Safari).
