---
id: 6
type: story
title: "El Administrador del Clan lee cómo va el clan"
parent: epic-cuidar-un-carogotchi
covers: ["E02-REQ-123", "E02-REQ-124", "E02-REQ-125", "E02-REQ-126", "E02-REQ-127", "E02-REQ-128", "E02-REQ-129", "E02-REQ-130", "E02-REQ-131", "E02-REQ-132", "E02-REQ-133", "E02-REQ-134", "E02-REQ-135", "E02-REQ-141", "E02-REQ-142"]
okrs: [OKR-1, OKR-2]
invariants: [INV-1, INV-6]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/contract.yaml"]
after: [3, "1.3"]
refined: true
hitl: true
risk: medium
---

# El Administrador del Clan lee cómo va el clan

## Description

El Administrador del Clan ve cada semana cerrada cuántas Familias están activas y cuántos Miembros cuidan 3 días o más, con avisos de las contramétricas. Una persona fija `openingDay` antes de abrir el juego.

## Requirements

- **E02-REQ-123 (OKR-1) (OKR-2) – Semana n:** WHEN el Sistema calcula la semana `n`, el Sistema deberá tomar los 7 Días del Clan desde el lunes de la semana que contiene `openingDay` más `7 × (n - 1)` días.
- **E02-REQ-124 – Solo semanas cerradas:** IF `week` es menor que 1, está mal formada o no está cerrada (`clanDay(now)` no posterior a su último día), THEN el Sistema deberá responder `validation_failed` con `details.fields: ["week"]`.
- **E02-REQ-125 (OKR-1) (OKR-2) – Miembro activo en la semana:** El Sistema deberá contar activo en una semana al Miembro creado hasta su último día sin ningún periodo de retirada que contenga ese final, calculado en código sin funciones de fecha de SQL.
- **E02-REQ-126 (OKR-1) – Familias activas:** WHEN se pide una semana, el Sistema deberá contar en `okr1` las Familias con algún `care.performed` o `interaction.*` de un Miembro suyo, por `actor_family_id`, entre las Familias con algún Miembro activo.
- **E02-REQ-127 (OKR-2) – Constancia de cuidado:** WHEN se pide una semana, el Sistema deberá contar en `okr2` los Miembros activos con `care.performed` en 3 o más `clan_day` distintos, entre todos los Miembros activos.
- **E02-REQ-128 (OKR-1) – Familias de un solo Miembro:** WHEN más de la mitad de las Familias activas lo son por un único Miembro, el Sistema deberá devolver `okr1SingleMemberFamilies.alarm` verdadero junto a `count` y `activeFamilies`.
- **E02-REQ-129 (OKR-2) – Carogotchis mucho tiempo enfermos:** WHEN más del 20 % de los Carogotchis no Huevo de los Miembros activos en la semana, también de los retirados después (leídos con `listCarogotchisForMetrics`), suman más de 4320 minutos seguidos `sick` con parte del tramo en la semana (hechos, transiciones pendientes y retirada descontada), el Sistema deberá devolver `okr2LongSick.alarm` verdadero con `count` y `carogotchis`.
- **E02-REQ-130 – Acceso a las métricas:** IF alguien que no es el Administrador del Clan llama a `GET /api/admin/metrics`, THEN el Sistema deberá responder `forbidden`, o `unauthenticated` sin sesión, sin exigir PIN reciente al Administrador del Clan.
- **E02-REQ-131 – Una semana por petición:** WHEN el Administrador del Clan pide las métricas de una semana cerrada, el Sistema deberá responder `{ week, latestClosedWeek, firstDay, lastDay, okr1, okr2, counters }` con numeradores y denominadores enteros, leyendo una sola semana con índices y `LIMIT` en 10 ms de CPU.
- **E02-REQ-132 – Cómo va el clan:** WHEN el Administrador del Clan abre «Cómo va el clan» en Clan (administración), la web deberá mostrar la semana cerrada más reciente («Semana 3», «Familias activas: 3 de 4», «Cuidan 3 días o más: 12 de 30») con «Anterior» y «Siguiente».
- **E02-REQ-133 – Vacío y avisos:** IF la respuesta trae `week` nulo o una contramétrica en alarma, THEN la web deberá mostrar «Aún no hay semanas cerradas», «Ojo: una sola persona mueve a muchas familias» u «Ojo: muchos llevan días malitos» según el caso.
- **E02-REQ-134 – Fecha de apertura:** El Sistema deberá tomar la semana 1 de `openingDay` de `clan.json` (provisional `2027-01-04`, un lunes), que una persona fija con un commit antes de abrir el juego.
- **E02-REQ-135 – Pruebas `@ci` de las métricas:** La integración continua deberá ejecutar con la etiqueta `@ci` el camino feliz de las métricas del Administrador del Clan y su rechazo a un Miembro.
- **E02-REQ-141 – Sin semana pedida:** WHEN el Administrador del Clan llama a `GET /api/admin/metrics` sin `week` y hay alguna semana cerrada, el Sistema deberá responder con la última cerrada, con su número en `week` y en `latestClosedWeek`.
- **E02-REQ-142 – Sin semanas cerradas:** IF no hay ninguna semana cerrada y la petición no trae `week`, THEN el Sistema deberá responder 200 `{ "week": null, "latestClosedWeek": null }` sin ningún otro campo.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-6` (Datos personales mínimos)
- Must not change: `activity` y sus disparadores, `care` (salvo la consulta nueva para métricas) y los permisos de administración de E01.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-123, 124, 134 | Semanas 1, 0, abierta y `abc` con `openingDay` `2027-01-04` | Semana 1 del 4 al 10 de enero; las demás `validation_failed` en `week` | Pruebas de API con `TestClock` |
| E02-REQ-125 | Miembros dados de alta y retirados antes y después del último día | Cuentan solo los activos al final; reactivar después no cambia la semana | Pruebas de API |
| E02-REQ-126, 127 | Hechos sembrados de 4 Familias y 30 Miembros | `okr1` 3 de 4 y `okr2` 12 de 30 | Prueba de API |
| E02-REQ-128, 129 | Familias con un único Miembro que cuida y Carogotchis enfermos más de 4320 minutos, con un tramo retirado | Alarmas solo por encima de la mitad y del 20 %, con el tiempo retirado descontado | Pruebas de API |
| E02-REQ-130, 131 | Sin sesión, Miembro, Administrador de Familia y del Clan sin PIN reciente | `unauthenticated`, `forbidden`, `forbidden` y 200 con enteros de una sola semana dentro de 10 ms de CPU | Pruebas de API y medición en `preview` |
| E02-REQ-132, 133 | Abrir la pantalla con y sin semanas cerradas y con alarmas | «Semana 3», «Anterior», «Siguiente», textos de avisos y vacío | Playwright y revisión en móvil |
| E02-REQ-135 | Subconjunto `@ci` | Camino feliz y rechazo en verde | Playwright y CI |
| E02-REQ-141, 142 | Sin `week`, antes y después de cerrar la semana 1 | 200 `{ "week": null, "latestClosedWeek": null }` y después la semana 1 con `latestClosedWeek` 1 | Pruebas de API con `TestClock` |

Verify: Con hechos sembrados de una semana cerrada, «Cómo va el clan» muestra «Familias activas: 3 de 4» y «Cuidan 3 días o más: 12 de 30», y un Miembro recibe `forbidden`.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/epic-cuidar-un-carogotchi.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (secciones «AD-8 – Actividad como registro que solo crece», «AD-9 – Un solo Día del Clan», «AD-20 – Retirada reversible y congelación»; AD-11, AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md (AD-40 a AD-49 y cálculo de métricas)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/contract.yaml

## Notes

- Orden de construcción: tras la 2.3 y la historia 1.3 de E01. Puede ir en paralelo con la 2.4 o la 2.5: añade `features/metrics`, `packages/contracts/src/metrics.ts` y una pantalla nueva.
- Lee `member_retirements` (historia 1.3 de E01) y añade la pantalla a Clan (administración) (historia 1.2 de E01): ambas deben estar fusionadas al construirla.
- Trabajo nuevo en la tubería: validar la consulta de un `GET` (`week`), que hoy no tiene entrada.
- Añade a `care` la consulta `listCarogotchisForMetrics(memberIds)`, de solo lectura y sin filtro (excepción de AD-46).
- El paso 0 añade la carpeta `metrics` a `apps/api/vitest.config.ts`.
- Choca en `policy.ts`, la tabla de rutas y `e2e/support/labels.ts`.
- Pasos de persona: fijar `openingDay` con un commit antes de abrir el juego.
- Riesgo medio: no modifica datos; un cálculo erróneo falsea la lectura de OKR-1 y OKR-2.
- Si una semana supera el presupuesto de 10 ms de CPU, la contramétrica de enfermedad pasa a otra ruta.
