---
id: 1
type: story
title: "Las reglas del cuidado dan siempre el mismo resultado"
parent: epic-cuidar-un-carogotchi
covers: ["E02-REQ-01", "E02-REQ-02", "E02-REQ-03", "E02-REQ-04", "E02-REQ-05", "E02-REQ-06", "E02-REQ-07", "E02-REQ-08", "E02-REQ-09", "E02-REQ-10", "E02-REQ-11", "E02-REQ-12", "E02-REQ-13", "E02-REQ-14", "E02-REQ-15", "E02-REQ-16", "E02-REQ-17", "E02-REQ-18", "E02-REQ-19", "E02-REQ-20", "E02-REQ-21", "E02-REQ-22", "E02-REQ-23", "E02-REQ-24", "E02-REQ-25", "E02-REQ-26", "E02-REQ-27"]
okrs: []
invariants: [INV-5, INV-9]
context: ["_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/contract.yaml"]
after: []
refined: true
hitl: false
risk: high
---

# Las reglas del cuidado dan siempre el mismo resultado

## Description

`packages/rules` y `packages/content` calculan cómo cambia un Carogotchi con el tiempo y con cada cuidado, siempre igual para el mismo instante, y la integración continua lo comprueba. No añade rutas ni pantallas.

**Riesgo alto:** todas las épicas de juego dependen de que el mismo estado dé siempre el mismo resultado; un error aquí cambia lo que ve cada Miembro.

## Requirements

- **E02-REQ-01 – Escala y medidor:** El Sistema deberá representar `food`, `hygiene`, `happiness` y `energy` como enteros de 0 a 7200, donde más es mejor, con un medidor `meter = ceil(valor / 1440)` de 0 a 5 segmentos.
- **E02-REQ-02 – Estadística baja:** El Sistema deberá considerar baja toda estadística con valor de 1440 o menos.
- **E02-REQ-03 – Minutos completos:** WHEN `advance` recibe `now`, el Sistema deberá aplicar `m = floor((now - last_updated_at) / 60000)` minutos y sumar `m * 60000` a `last_updated_at`, de modo que los segundos sobrantes cuenten para la vez siguiente.
- **E02-REQ-04 – Instante anterior:** IF `now` es anterior a `last_updated_at`, THEN el Sistema deberá devolver el estado sin cambios.
- **E02-REQ-05 – Tasas despierto:** WHILE una cría o un adulto está despierto, el Sistema deberá restar cada minuto las tasas `awake` de su Especie y etapa (Musguín: 3, 2, 3 y 2 en la cría; 2, 2, 2 y 2 en el adulto, para Comida, Limpieza, Alegría y Energía).
- **E02-REQ-06 – Tasas dormido:** WHILE una cría o un adulto está dormido, el Sistema deberá restar cada minuto las tasas `asleep` de su Especie y sumar `energyGain` a la Energía (Musguín: 1 de Comida, 1 de Limpieza, 0 de Alegría y 10 de Energía ganada).
- **E02-REQ-07 – Recorte:** WHEN el Sistema aplica un minuto o una acción, el Sistema deberá recortar cada estadística al intervalo de 0 a 7200.
- **E02-REQ-08 – Despertar solo:** WHEN un Carogotchi dormido alcanza 7200 de Energía, el Sistema deberá despertarlo, de modo que el minuto siguiente use las tasas de despierto.
- **E02-REQ-09 – Paso a triste:** WHEN en un minuto `t_k` un Carogotchi `well` queda con alguna estadística baja, el Sistema deberá pasarlo a `sad` con `sad_since = t_k` y emitir `carogotchi.became_sad` en `t_k` con `payload.stats` igual a las estadísticas bajas en el orden `food`, `hygiene`, `happiness`, `energy`.
- **E02-REQ-10 – Paso a enfermo:** WHEN un Carogotchi `sad` conserva alguna estadística baja y han pasado 1440 minutos desde `sad_since`, el Sistema deberá pasarlo a `sick` con `sad_since = null` y emitir `carogotchi.became_sick` en ese minuto.
- **E02-REQ-11 – Vuelta a bien sin hecho:** WHEN un Carogotchi `sad` queda sin ninguna estadística baja, el Sistema deberá pasarlo a `well` con `sad_since = null` sin emitir ningún hecho de Actividad.
- **E02-REQ-12 – Enfermo persistente:** WHILE un Carogotchi está `sick`, el Sistema deberá mantenerlo `sick` hasta que una acción «Curar» lo saque.
- **E02-REQ-13 – Crecimiento solo estando bien:** WHILE una cría queda `well` tras aplicar un minuto, el Sistema deberá sumar 1 a `growth_minutes`, sin borrar lo acumulado cuando está `sad` o `sick`.
- **E02-REQ-14 – El Huevo no decae:** WHILE un Carogotchi está en etapa `egg`, el Sistema deberá avanzar solo `last_updated_at`, sin cambiar sus estadísticas ni su bienestar `well`.
- **E02-REQ-15 – Etapa lista sin cambio:** WHEN `advance` termina, el Sistema deberá informar `hatchReady` (Huevo con `warmth` igual o mayor que `warmthToHatch`) y `evolveReady` (cría con `growth_minutes` igual o mayor que `minutesWellToEvolve`) sin cambiar la etapa.
- **E02-REQ-16 – Id determinista:** El paquete `rules` deberá exportar `transitionId(carogotchiId, transition)`, que devuelve `{type}:{carogotchiId}:{occurredAt}` para cada transición de bienestar.
- **E02-REQ-17 – Mismo instante, mismo resultado:** El Sistema deberá dar el mismo estado y las mismas transiciones para el mismo estado guardado, instante y reglas de Especie, tanto si avanza de una vez como en varios cortes (INV-9).
- **E02-REQ-18 – Coste acotado:** El paquete `rules` deberá calcular `advance` por tramos entre umbrales, como mucho unos 12, con un coste que no dependa de los días transcurridos.
- **E02-REQ-19 – Ningún estado irrecuperable:** El Sistema deberá permitir llevar a `well` con cuidados a un Carogotchi desde cualquier estado, también desde las cuatro estadísticas a 0 y `sick` (INV-5).
- **E02-REQ-20 – Reglas puras:** El paquete `rules` deberá exponer `advance`, `applyCare`, `availableActions`, `hatch`, `evolve`, `rebase`, `metersOf` y `transitionId` sin E/S, reloj, azar, `Intl` ni dependencias de ejecución.
- **E02-REQ-21 – Rebase:** WHEN se llama a `rebase` con `deltaMs`, el Sistema deberá sumar `deltaMs` a `last_updated_at`, `sad_since` y `last_warmed_at` sin cambiar nada más.
- **E02-REQ-22 – Contenido validado:** La integración continua deberá validar con Zod los archivos JSON de `packages/content` (`care.json`, `clan.json` y `species/musguin.json`) y fallar si alguno no cumple su esquema.
- **E02-REQ-23 – Ids de contenido estables:** El paquete `content` deberá mantener estables los ids de contenido, retirándolos con `retired: true` sin borrarlos ni reutilizarlos.
- **E02-REQ-24 – Sin ids de Especie en el código:** El Sistema deberá decidir tasas, umbrales y adopción solo a partir de los datos de contenido, sin comparar con un id concreto de Especie, de modo que un cambio de tasas se aplique al tiempo aún no guardado.
- **E02-REQ-25 – Un solo Día del Clan:** El Sistema deberá calcular el Día del Clan (`YYYY-MM-DD`) con la única función `clanDay(now)` y la zona `Europe/Madrid` de `clan.json`, de modo que `2027-03-27T23:00:00Z` sea `2027-03-28`, `2027-03-28T22:00:00Z` sea `2027-03-29`, `2027-10-30T22:00:00Z` sea `2027-10-31` y `2027-10-31T23:00:00Z` sea `2027-11-01`.
- **E02-REQ-26 – Inicio del Día del Clan:** WHEN se llama a `startOfClanDay(day)`, el Sistema deberá devolver el instante UTC en que empieza ese día local en la zona del Clan.
- **E02-REQ-27 – Puertas y pruebas de las reglas:** La integración continua deberá ejecutar dentro de `pnpm test` las pruebas de `rules` (ejemplos A a F, componibilidad con cortes de semilla fija, recuperación desde cualquier estado, `now` anterior, `rebase` y decaimiento igual a través de un cambio de hora) y la validación de `content`.

## Invariants & Boundaries

- Binding invariants: `INV-5` (Sin muerte permanente), `INV-9` (Decaimiento determinista)
- Must not change: Nada de E01: no toca rutas, sesión, permisos ni migraciones.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01, 02 | Estadísticas 0, 1, 1440, 1441, 5761 y 7200 | Medidores 0, 1, 1, 2, 5 y 5; baja con 1440 o menos | Pruebas de `rules` |
| E02-REQ-03, 04 | `advance` de `L + 1440 min + 59 s`, de `L + 30 s` y con `now` anterior a `L` | 1440 minutos aplicados y 59 s sobrantes; 0 minutos; estado sin cambios | Pruebas de `rules` |
| E02-REQ-05, 06, 07, 08, 14 | Cría despierta, adulto despierto, dormida con `energy` 1000 y un Huevo | Tasas de la Especie; a los 620 minutos `energy` 7200 y despierta, con `food` 4380; el Huevo no decae | Pruebas de `rules` (ejemplo C) |
| E02-REQ-09, 10, 11, 12, 13, 16 | Abandono desde 7200 en las cuatro | `became_sad` en `L + 1920 min` con `["food","happiness"]`, `became_sick` en `L + 3360 min`, `growth_minutes` 1919 y `transitionId` devuelve `{type}:{carogotchiId}:{occurredAt}` para cada transición | Pruebas de `rules` (ejemplo B) |
| E02-REQ-15, 17, 18 | Avanzar en cortes de semilla fija, repetir el mismo instante y avanzar 100 días | Mismo estado y mismas transiciones; la etapa no cambia e informa `hatchReady` y `evolveReady`; como mucho unos 12 tramos | Pruebas de `rules` |
| E02-REQ-19, 20, 21 | Desde 0/0/0/0 `sick`, curar y comer; desde `sad`, avanzar el tiempo y cuidar; `rebase` de 864000000 ms; revisar dependencias | «Curar» deja al momento 2880 en las cuatro y `well`, luego 5760 y 7200; desde `sad` se llega a `well`; solo se desplazan los tres instantes; `rules` sin E/S, reloj, azar ni `Intl` | Pruebas de `rules` (ejemplos E y F) y revisión |
| E02-REQ-22, 23, 24 | Un JSON mal formado; búsqueda de ids de Especie en el código | La integración continua falla; no hay comparaciones con `musguin` | CI y revisión |
| E02-REQ-25, 26 | Los instantes del ejemplo G | `2027-03-28` desde las 23:00Z del 27 de marzo y `2027-11-01` desde las 23:00Z del 31 de octubre; `startOfClanDay` devuelve ese instante | Pruebas unitarias de `clan-day` |
| E02-REQ-27 | Una pull request que rompe una prueba de `rules` | La integración continua no despliega | CI |

Verify: `pnpm test` pasa las pruebas de `rules` con los ejemplos A a F y falla si un JSON de `packages/content` no cumple su esquema.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/epic-cuidar-un-carogotchi.md, section Requirements
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (secciones «AD-2 – Reglas puras y deterministas», «AD-3 – Decaimiento perezoso sin escrituras de lectura», «AD-10 – Contenido como datos»; AD-9, AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md (AD-40 a AD-49 y ejemplos numéricos)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/contract.yaml

## Notes

- Orden de construcción: primera historia de E02. Puede construirse mientras termina E01: solo crea `packages/rules`, `packages/content` y `clanDay`, y no depende de las historias 1.3 ni 1.6.
- Choca con E01 solo en `pnpm-workspace.yaml`, `package.json` y los flujos de CI.
- Comprobación adicional (riesgo alto): revisar la prueba de componibilidad con al menos dos semillas distintas antes de fusionar.
- El paso 0 añade la carpeta `clan-day` a `apps/api/vitest.config.ts`, que enumera las carpetas de pruebas una a una; las pruebas de aceptación de `clanDay` van en `apps/api/test/clan-day/`.
- `care.json` lleva también `dailyCommandMax: 400` (D-E02-15), que consume la 2.2.
- `clanDay` y `startOfClanDay` viven en `apps/api/src/features/activity/clan-day.ts` porque `rules` no puede usar `Intl`; sus pruebas van junto al código (`clan-day.unit.test.ts`).
