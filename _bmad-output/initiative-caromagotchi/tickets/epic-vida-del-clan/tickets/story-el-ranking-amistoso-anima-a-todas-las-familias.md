---
id: 3
type: story
title: "El ranking amistoso anima a todas las Familias"
parent: epic-vida-del-clan
covers: ["E08-REQ-54", "E08-REQ-55", "E08-REQ-56", "E08-REQ-57", "E08-REQ-58", "E08-REQ-59", "E08-REQ-60", "E08-REQ-61", "E08-REQ-62", "E08-REQ-63", "E08-REQ-64", "E08-REQ-65", "E08-REQ-66", "E08-REQ-67", "E08-REQ-72", "E08-REQ-73"]
okrs: [OKR-1]
invariants: [INV-1, INV-6, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/muro.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md"]
after: [1]
refined: true
hitl: false
risk: low
---

# El ranking amistoso anima a todas las Familias

## Description

Cada Miembro ve en el segmento Ranking la posición amistosa de todas las Familias en la semana, calculada por días jugados.

## Requirements

- **E08-REQ-54 – Leer el ranking:** WHEN un Miembro con sesión pide `GET /api/ranking`, el Sistema deberá responder 200 con `serverNow`, `memberId`, `week` (`firstDay`, `lastDay`, `daysElapsed`) y `families` (`id`, `name`, `own`, `score`, `position`), sin escribir nada.
- **E08-REQ-55 – Permisos del ranking:** IF `GET /api/ranking` (acción `ranking.read`) llega sin sesión o con PIN temporal, THEN el Sistema deberá responder `unauthenticated` o `forbidden` respectivamente, sin exigir ningún rol a un Miembro activo.
- **E08-REQ-56 – Semana en curso:** El Sistema deberá calcular el ranking sobre la semana en curso del Día del Clan, de lunes a domingo, con `daysElapsed` de 1 a 7 contando hoy, sin histórico ni premios.
- **E08-REQ-57 (OKR-1) – Días jugados:** El Sistema deberá contar en `memberDays` los pares distintos de Miembro activo de la Familia y `clan_day` de la semana con al menos un `care.performed` o `interaction.*` de ese autor, los mismos hechos (`ACTIVE_TYPES`) con los que `metrics` calcula OKR-1.
- **E08-REQ-58 – Puntuación:** El Sistema deberá calcular `score` como el porcentaje `100 × memberDays / (miembrosActivos × daysElapsed)` redondeado al múltiplo de 5 más cercano, con las mitades hacia arriba, de 0 a 100.
- **E08-REQ-59 – Retirados y Familias vacías:** El Sistema deberá excluir del cálculo a los Miembros retirados y omitir las Familias sin Miembros activos.
- **E08-REQ-60 – Posiciones:** El Sistema deberá ordenar `families` por `score` descendente y, a igualdad, por nombre, dando a los empates la misma `position` sin saltar la siguiente (1, 1, 2) y marcando con `own` la Familia del actor.
- **E08-REQ-61 – Segmento Ranking:** La web deberá ofrecer en el Muro el segmento «Ranking», tercero tras «Familia» y «Clan», con el título «Esta semana».
- **E08-REQ-62 – Tarjetas de Familia:** La web deberá mostrar una tarjeta por cada Familia con la posición en Atkinson Hyperlegible negrita, el nombre y una barra `forest` sobre `cream` proporcional a `score`, con la propia sobre fondo `sun` y el texto «tu familia».
- **E08-REQ-63 – Ranking amistoso:** La web deberá presentar el ranking sin cifras de puntuación, rojos, flechas de bajada ni último puesto señalado, con el pie «Gana la familia donde más gente juega cada día».
- **E08-REQ-64 – Lista para el lector de pantalla:** La web deberá exponer el ranking como una lista ordenada con entradas como «1. Familia Olivo Uno».
- **E08-REQ-65 – Cuándo se lee el ranking:** WHEN se abre el segmento «Ranking» o la aplicación recupera el foco con él a la vista, la web deberá leer el ranking (con `X-Refresh: auto` al recuperar el foco) y sustituir la semana entera, sin refresco cada 60 segundos ni mezcla de semanas distintas.
- **E08-REQ-66 – Pruebas del ranking:** Las pruebas de API deberán comprobar un miércoles que una Familia de 2 con 5 días jugados (83,3 %) recibe 85, una de 10 con 20 (66,7 %) recibe 65, una de 1 que jugó los 3 días recibe 100, los empates, la exclusión de retirados y que el `GET` no escribe.
- **E08-REQ-67 – Pruebas `@ci` del ranking:** La integración continua deberá ejecutar con la etiqueta `@ci` el caso «el ranking muestra todas las Familias».
- **E08-REQ-72 – Índice del ranking:** El Sistema deberá crear con la migración `0016_activity_actor_day.sql` (número orientativo) el índice `activity_actor_day` sobre `(actor_member_id, clan_day, type)` de `activity`, sin tablas ni columnas nuevas.
- **E08-REQ-73 – Lectura acotada del ranking:** El Sistema deberá calcular los días jugados recorriendo Miembros activos × días transcurridos con `EXISTS` sobre `activity_actor_day`, con los días pasados como `VALUES`, de modo que las filas leídas no crezcan con la historia de `activity`.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-6` (Datos personales mínimos), `INV-10` (Estado compartido único)
- Must not change: las consultas de `metrics` que calculan OKR-1 ni las cifras de «Cómo va el clan»; sin tablas ni columnas nuevas (solo la migración del índice).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E08-REQ-54, 55 | Pedir la ruta con sesión, sin sesión y con PIN temporal | 200 con `memberId`, `week` y `families`; `unauthenticated` y `forbidden` | Pruebas de API |
| E08-REQ-56, 57, 58 | Miércoles: 2 Miembros con 5 días, 10 con 20 y 1 con 3, más cuidados de la semana anterior | 85, 65 y 100 con `daysElapsed` 3; lo anterior no cuenta | Pruebas de API con `TestClock` |
| E08-REQ-59, 60 | Un Miembro retirado, una Familia sin activos y dos Familias empatadas a 100 con una tercera | El retirado no cuenta, la Familia vacía no sale, posiciones 1, 1, 2 y empate por nombre | Pruebas de API |
| E08-REQ-61, 62, 63, 64 | Abrir Muro → «Ranking» con tres Familias y usar lector de pantalla | «Esta semana», tarjetas con posición, nombre y barra, «tu familia» en `sun`, el pie exacto, sin cifras ni rojo, lista ordenada | Playwright y revisión en móvil |
| E08-REQ-65 | Abrir el segmento, volver a la aplicación, esperar 60 s y cruzar de domingo a lunes | Lee al abrir y al volver, no a los 60 s, y sustituye la semana entera | Playwright |
| E08-REQ-66, 67 | Ejecutar `pnpm test` y el subconjunto `@ci` | Pasan los ejemplos y el caso `@ci` | CI |
| E08-REQ-72, 73 | Aplicar la migración; `EXPLAIN QUERY PLAN` de la consulta del ranking con 40 Miembros y 7 días | Existe `activity_actor_day`, la subconsulta lo usa y no hay tablas ni columnas nuevas | Pruebas de migraciones y de API |

Verify: En local, un miércoles con las Familias sembradas de los ejemplos, `GET /api/ranking` devuelve 100, 85 y 65 en las posiciones 1, 2 y 3.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/epic-vida-del-clan.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/muro.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-8, AD-9, AD-11, AD-20 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md (AD-110 a AD-117)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/contract.yaml
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md (`activity`, `advance` y Día del Clan)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md (Interacciones, Visita y Emotes)

## Notes

- Se construye en su propia pull request; si sale en el primer lanzamiento se decide antes de la historia 1.6 (D-E08-24).
- Orden de construcción: tercera y última historia, a propósito: el responsable de producto puede dejarla fuera del primer lanzamiento (R-E08-02, OQ-1) sin replanificar.
- Puede ir en paralelo con la 8.2.
- Choca con la 8.2 en `apps/api/src/http/policy.ts`, la tabla de rutas, `packages/contracts/src/wall.ts` y `e2e/support/labels.ts`; con la 8.1 comparte `apps/web/src/features/wall`.
- Una migración de índice (`0016`, orientativo), que añade una fila escrita por hecho. Sin pasos de persona.
