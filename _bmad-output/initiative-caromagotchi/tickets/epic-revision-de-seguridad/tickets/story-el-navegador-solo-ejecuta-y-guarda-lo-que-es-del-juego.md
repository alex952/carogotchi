---
id: 5
type: story
title: "El navegador solo ejecuta y guarda lo que es del juego"
parent: epic-revision-de-seguridad
covers: ["E11-REQ-26", "E11-REQ-27", "E11-REQ-28", "E11-REQ-29", "E11-REQ-30", "E11-REQ-31", "E11-REQ-32"]
okrs: []
invariants: [INV-1, INV-6, INV-10]
context: ["_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md"]
after: [1]
refined: false
hitl: false
risk: medium
---

# El navegador solo ejecuta y guarda lo que es del juego

## Description

Se comprueban contra la salida compilada la CSP, las cabeceras, el control de origen, lo que queda en el dispositivo y el service worker.

La web se sirve con CSP propia, sin recursos de terceros y, desde la 9.2, con un service worker que guarda solo el armazón. Esta historia intenta saltarse cada una de esas barreras.

**Riesgo medio:** el servidor sigue decidiendo todo, pero aquí vive la sesión de cada niño.

**Sin refinar (`refined: false`):** se confirma al empezar, con el modelo de amenazas de la 11.1 y lo que E12 haya construido.

## Método y entrega

| Qué | Detalle |
| --- | --- |
| Estándares | Top 10 2021: A05 y A08. API 2023: API8. ASVS 5.0: V3 y V14 |
| Se lee | `apps/web/public/_headers`, `apps/web/index.html`, `apps/web/src/sw/`, `apps/web/src/app/`, `apps/web/src/features/install/`, el manifiesto y las cabeceras que pone la API. |
| Se ejecuta | Intentos de violar cada directiva, página hostil en otro origen local, inventario de `localStorage`, Cache Storage y cookies tras un recorrido completo, también tras «Salir». |
| Herramientas | Playwright contra el build en Chromium, Firefox y WebKit; un evaluador de CSP sin enviar la dirección a terceros. |
| Se entrega | La tabla de cabeceras con su decisión y el inventario del dispositivo; las pruebas que falten en `e2e/specs/`. |
| Nivel de agente | Opus para el service worker y la CSP; Sonnet para las pruebas; Haiku para los inventarios. |
| Solo una persona | Nada. |

## Requirements

- **E11-REQ-26 – CSP probada:** WHEN la página intenta cargar o ejecutar algo que la CSP no permite, el navegador deberá bloquearlo, y cada directiva deberá tener su motivo escrito.
- **E11-REQ-27 – Cabeceras decididas:** El Sistema deberá enviar en la página, los archivos y la API las cabeceras de seguridad que fije la revisión, y cada cabecera habitual que no se envíe deberá tener su motivo escrito.
- **E11-REQ-28 – Petición de otro sitio:** IF un `POST` llega desde otro origen, sin `Origin`, desde un formulario o con otro tipo de contenido, THEN el Sistema deberá rechazarlo, y ninguna respuesta deberá autorizar la lectura desde otro origen ni su carga en un marco.
- **E11-REQ-29 – Qué queda en el dispositivo:** El Sistema deberá dejar en el dispositivo solo las cookies, las preferencias y el armazón descritos en la arquitectura, sin tokens legibles por la web, nombres ni datos del juego (INV-6, INV-10).
- **E11-REQ-30 – Service worker acotado:** IF una petición es de `/api`, de otro origen o una respuesta no es del armazón, THEN el service worker deberá no guardarla ni servirla, y el apagado deberá retirarlo del dispositivo.
- **E11-REQ-31 – Solo recursos y destinos propios:** El Sistema deberá cargar fuentes, imágenes, estilos y guiones solo de su origen y no deberá llevar a una dirección externa por un parámetro de la URL.
- **E11-REQ-32 – Secretos en la URL:** WHEN se abre un enlace de invitación de E12, el Sistema deberá no dejar su secreto en la barra de direcciones después de leerlo ni enviarlo en `Referer`, a una caché, a un registro o a otro origen.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-6` (Datos personales mínimos), `INV-10` (Estado compartido único)
- Must not change: las reglas del juego, los contratos de la API y las pantallas, salvo lo que exija un arreglo; si un arreglo cambia una decisión de producto o de arquitectura, se escala. Ningún detalle de un hallazgo abierto entra en el repositorio, en una pull request ni en los registros de CI.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-26, 27 | Un intento por directiva; leer las cabeceras de la página, un archivo y la API | Bloqueado en los tres navegadores; cada cabecera enviada o con motivo | Playwright contra el build y `curl` |
| E11-REQ-28 | Página en otro origen con formulario, `fetch` y marco | Todo rechazado; D1 sin cambios | Playwright |
| E11-REQ-29, 30 | Jugar, salir y mirar el dispositivo; pedir `/api` sin red; apagar | Solo lo descrito; nada de `/api`; 0 registros y 0 cachés tras apagar | Playwright contra el build |
| E11-REQ-31 | Registrar todas las peticiones de un recorrido y probar parámetros con direcciones | Un solo origen; ninguna salida | Playwright |
| E11-REQ-32 | Abrir un enlace de E12 y mirar barra, historial, cachés, `Referer` y registros | El secreto no está en ninguno tras leerlo | Playwright contra el build y registros locales |

Verify: Cada directiva y cada cabecera tienen un intento de violación que falla y el inventario del dispositivo no contiene datos del juego ni credenciales.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-revision-de-seguridad/epic-revision-de-seguridad.md, section Requirements
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-14, AD-18 y Open questions)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md (AD-80 a AD-87)
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns

## Notes

- Cierra la pregunta abierta de la columna de arquitectura sobre HSTS en `production`, con quien lleva la arquitectura.
