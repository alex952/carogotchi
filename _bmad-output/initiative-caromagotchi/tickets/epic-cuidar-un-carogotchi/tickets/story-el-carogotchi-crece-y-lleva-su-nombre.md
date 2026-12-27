---
id: 4
type: story
title: "El Carogotchi crece y lleva su nombre"
parent: epic-cuidar-un-carogotchi
covers: ["E02-REQ-94", "E02-REQ-95", "E02-REQ-96", "E02-REQ-97", "E02-REQ-98", "E02-REQ-99", "E02-REQ-100", "E02-REQ-101", "E02-REQ-102", "E02-REQ-103", "E02-REQ-104", "E02-REQ-105", "E02-REQ-106", "E02-REQ-107", "E02-REQ-108", "E02-REQ-109", "E02-REQ-110", "E02-REQ-111", "E02-REQ-140"]
okrs: []
invariants: [INV-1, INV-4, INV-6, INV-7, INV-10, INV-11]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/contract.yaml"]
after: [3, "1.3"]
refined: true
hitl: false
risk: high
---

# El Carogotchi crece y lleva su nombre

## Description

Una cría bien cuidada se hace adulta cuando su dueño lo confirma, el dueño cambia su nombre, los administradores moderan el de los suyos y cualquier Miembro puede pedir los Carogotchis de otro.

**Riesgo alto:** son permisos sobre datos de otros Miembros, incluidos menores.

## Requirements

- **E02-REQ-94 – Evolución lista:** WHEN una cría acumula 4320 minutos en `well`, el Sistema deberá devolver `evolveReady` verdadero en su vista sin cambiar la etapa.
- **E02-REQ-95 – Evolucionar:** WHEN el dueño llama a `POST /api/carogotchis/{id}/evolve` con `evolveReady`, el Sistema deberá pasarlo a `adult` con `evolved_at` y el hecho `carogotchi.evolved`, sin cambiar estadísticas ni sueño.
- **E02-REQ-96 – Evolución no lista:** IF llega `evolve` sobre una cría sin `evolveReady` o sobre algo que no es una cría, THEN el Sistema deberá responder `state_changed` con `reason` `not_ready` o `not_baby` según el caso.
- **E02-REQ-97 – Renombrar lo propio:** WHEN el dueño llama a `POST /api/carogotchis/{id}/rename` con un nombre válido, el Sistema deberá responder 200 con ese nombre guardado, sumando 1 a `version` solo si cambia, sin ejecutar `advance` ni tocar estadísticas.
- **E02-REQ-98 – El Huevo no se renombra:** IF llega `rename` sobre un Huevo, THEN el Sistema deberá responder `state_changed` con `reason` `egg`.
- **E02-REQ-99 – Nombre no válido:** IF el nombre nuevo no cumple `displayNameSchema` (1 a 12 caracteres), THEN el Sistema deberá responder `validation_failed` sin cambios.
- **E02-REQ-100 – Administrador de Familia:** WHEN un Administrador de Familia renombra el Carogotchi de cualquier Miembro de su Familia, administradores incluidos, con PIN escrito en los últimos 10 minutos, el Sistema deberá guardar el nombre, respondiendo `pin_required` si el PIN no es reciente.
- **E02-REQ-101 – Fuera de alcance:** IF un Miembro intenta renombrar un Carogotchi ajeno, o un Administrador de Familia uno de otra Familia, THEN el Sistema deberá responder `forbidden` (INV-7).
- **E02-REQ-102 – Administrador del Clan:** WHEN el Administrador del Clan renombra cualquier Carogotchi de un Miembro activo con PIN reciente, el Sistema deberá guardar el nombre nuevo.
- **E02-REQ-103 – Suceso de seguridad:** WHEN un administrador renombra un Carogotchi ajeno, el Sistema deberá anotar en el mismo lote el suceso `carogotchi_renamed` con los ids del dueño, de su Familia y del pase de dispositivo de la petición, el tipo y el instante, sin nombres.
- **E02-REQ-104 – Lista de Carogotchis de un Miembro:** WHEN una sesión llama a `GET /api/members/{id}/carogotchis`, el Sistema deberá responder 200 con hasta 50 Carogotchis sin `actions`, o `not_found` si el Miembro no existe o está retirado.
- **E02-REQ-105 – Tasas de adulto:** WHILE un Carogotchi es adulto, el Sistema deberá aplicarle las tasas `adult` de su Especie (Musguín: 2 por minuto en las cuatro despierto).
- **E02-REQ-106 – Crecer en la web:** WHEN la vista llega con `evolveReady`, la web deberá mostrar «¡Está creciendo!», que abre «¡{nombre} ha crecido!» con «¡Vale!» tras confirmar el servidor.
- **E02-REQ-107 – Cambiar nombre en la web:** WHEN el dueño toca el nombre en Casa, la web deberá abrir el `sheet` «Cambiar nombre» con el campo, «Guardar», el aviso «Guardado» y el error «Ese nombre no vale».
- **E02-REQ-108 – Sus Carogotchis:** WHEN un administrador abre la ficha de un Miembro en «Mi Familia» o lo despliega en Clan (administración), la web deberá listar «Sus Carogotchis» con «Cambiar nombre».
- **E02-REQ-109 – Carreras de crecimiento y nombre:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán cubrir dos eclosiones, dos evoluciones, un renombrado a la vez que un cuidado y un renombrado mientras quitan el cargo al administrador, que recibe `unauthenticated`.
- **E02-REQ-110 – Acceso al renombrar:** La integración continua deberá ejecutar con la etiqueta `@ci` el rechazo del renombrado de un Administrador de Familia a un Carogotchi de otra Familia.
- **E02-REQ-111 – Evolución de extremo a extremo:** La integración continua deberá ejecutar con la etiqueta `@ci` el camino feliz de una evolución sembrada en D1.
- **E02-REQ-140 – Tope al crecer y renombrar:** IF llega `evolve` o `rename` (también el de un administrador, que cuenta para quien actúa) con el tope del día alcanzado, THEN el Sistema deberá responder `daily_limit_reached` sin guardar nada.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-4` (Sin texto libre entre Miembros), `INV-6` (Datos personales mínimos), `INV-7` (Cada uno cuida lo suyo), `INV-10` (Estado compartido único), `INV-11` (Administración acotada)
- Must not change: Las reglas de cuidado de la historia 2.3 y la pantalla «Mi Familia» de la historia 1.3 salvo la lista nueva.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-94, 95, 96, 105 | Cría con 4319 y con 4320 minutos en `well`; `evolve` dos veces | `evolveReady` falso y verdadero; `adult` con `carogotchi.evolved`; `not_ready` o `not_baby`; 2 puntos por minuto en adulto | Pruebas de API con estado sembrado |
| E02-REQ-97, 98, 99 | Renombrar el propio, repetir el nombre, un Huevo y 13 caracteres | 200 y `version` + 1 sin cambiar estadísticas, sin subirla al repetir el mismo nombre; `egg`; `validation_failed` | Pruebas de API |
| E02-REQ-100, 101, 102, 103 | Renombrar como Miembro, Administrador de Familia y del Clan, con y sin PIN reciente | `forbidden` fuera de alcance, `pin_required`, nombre guardado (también el de otro administrador de su Familia) y `carogotchi_renamed` con los ids del dueño, su Familia y el pase, sin nombres | Pruebas de API y consulta a D1 |
| E02-REQ-104 | Pedir los Carogotchis de un Miembro activo, de uno retirado y de un id inexistente | 200 sin `actions`, `not_found` y `not_found` | Pruebas de API |
| E02-REQ-106, 107, 108 | Evolución lista y nombre en Casa; «Mi Familia» y Clan (administración) | «¡Está creciendo!», «¡{nombre} ha crecido!», `sheet` «Cambiar nombre» con «Guardado» o «Ese nombre no vale», «Sus Carogotchis» | Playwright y revisión en móvil |
| E02-REQ-109 | Las carreras 6, 7 y 8 | Una sola eclosión o evolución; renombrado y cuidado se aplican los dos; `unauthenticated` al perder el cargo | Pruebas de API con el `Store` que intercala |
| E02-REQ-110, 111 | Subconjunto `@ci` | Rechazo entre Familias y evolución en verde | Playwright y CI |
| E02-REQ-140 | `evolve`, renombrar propio y renombrar como administrador con 400 comandos de quien actúa | `daily_limit_reached` sin cambios | Pruebas de API con el uso sembrado |

Verify: Con una cría sembrada con 4320 minutos en `well`, el dueño toca «¡Está creciendo!» y la ve adulta; un Administrador de Familia renombra el Carogotchi de un Miembro suyo y recibe `forbidden` con otro de otra Familia.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/epic-cuidar-un-carogotchi.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (secciones «AD-11 – Autorización en un solo sitio y denegada por defecto», «AD-3 – Decaimiento perezoso sin escrituras de lectura», «AD-10 – Contenido como datos»; AD-5, AD-8, AD-16)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md (AD-42, AD-45, AD-46)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/contract.yaml

## Notes

- Orden de construcción: tras la 2.3 y la historia 1.3 de E01, que aporta «Mi Familia».
- La 2.5 va después: se verifica con `rename` y `GET /api/members/{id}/carogotchis`. No depende de la 2.6 y puede ir en paralelo con ella.
- El paso 0 añade la carpeta `growth-names` a `apps/api/vitest.config.ts`.
- Choca en `policy.ts`, la tabla de rutas, `packages/contracts/src/carogotchi.ts`, `styles.css` y `e2e/support/labels.ts`.
- Comprobación adicional (riesgo alto): revisión de seguridad del diff de la política de `carogotchi.rename` antes de fusionar.
