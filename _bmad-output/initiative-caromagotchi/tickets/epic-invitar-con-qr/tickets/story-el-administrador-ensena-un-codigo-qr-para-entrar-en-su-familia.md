---
id: 2
type: story
title: "El administrador enseña un código QR para entrar en su Familia"
parent: epic-invitar-con-qr
covers: ["E12-REQ-23", "E12-REQ-24", "E12-REQ-25", "E12-REQ-26", "E12-REQ-27", "E12-REQ-28", "E12-REQ-29", "E12-REQ-30", "E12-REQ-31", "E12-REQ-32", "E12-REQ-33", "E12-REQ-34"]
okrs: []
invariants: [INV-1, INV-6]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md"]
after: [1]
refined: false
hitl: true
risk: medium
---

# El administrador enseña un código QR para entrar en su Familia

## Description

«Invitar» enseña el enlace como un código QR dibujado en el propio dispositivo, con el código para escribirlo, «Copiar enlace» y «Compartir». Una persona lo escanea con móviles reales.

La 12.1 deja un enlace que hay que enviar. Con el código QR, quien está delante solo apunta con la cámara. No cambia la API ni los permisos.

**Riesgo medio:** un código QR que no se lee en un móvil concreto solo se descubre con ese móvil.

**Sin refinar (`refined: false`):** los requisitos son la propuesta al abrir la épica. Se confirman al empezar, con las respuestas del responsable de producto y el diseño de la épica.

## Pistas y entrega

| Pista | Qué hace |
| --- | --- |
| API | Ninguno |
| Web | Generador de QR puro, pantalla del código QR y «Compartir» |
| Arte | Iconos `invite` y `share` si se aprueban (UX de la épica) |
| Pruebas | Unidad: vectores del estándar y decodificador ajeno. Navegador: pantalla, teclado, 320 px y colores forzados |
| Nivel de agente | Opus para el generador; Sonnet para las pantallas y las pruebas |
| Solo una persona | Aprobar el aspecto del código QR y los iconos antes del push. Escanear con móviles reales, también en papel, y probar «Compartir». |

## Requirements

- **E12-REQ-23 – QR del enlace:** WHEN se crea una invitación, la web deberá enseñar un código QR que contiene exactamente su enlace y nada más.
- **E12-REQ-24 – Hecho en el dispositivo:** El Sistema deberá generar el código QR en el navegador, sin peticiones para dibujarlo, sin servicios de terceros, sin una dependencia nueva en producción y sin cambiar la CSP.
- **E12-REQ-25 – Se puede leer:** El Sistema deberá dibujar el código QR con módulos cuadrados de un número entero de píxeles, `ink` sobre `cream`, margen claro de 4 módulos, corrección de errores M y nada encima.
- **E12-REQ-26 – Siempre claro:** WHILE hay colores forzados o el texto está al 200 %, la web deberá mantener el código QR oscuro sobre claro, entero en la ventana desde 320 px de ancho y sin suavizar.
- **E12-REQ-27 – Lector independiente:** WHEN se genera el código QR de un enlace de cualquier longitud admitida, un decodificador ajeno al generador deberá devolver el mismo enlace.
- **E12-REQ-28 – Invitar desde la administración:** El Sistema deberá ofrecer «Invitar» en «Mi Familia» y en la tarjeta de cada Familia de la administración del Clan, y en ningún otro sitio ni a quien no administra.
- **E12-REQ-29 – Solo se ve ahora:** WHEN se cierra la pantalla del código QR, la web deberá olvidar el secreto, y volver a invitar deberá crear otra invitación.
- **E12-REQ-30 – Sin cámara:** La pantalla del código QR deberá ofrecer además el código para escribirlo y «Copiar enlace», con la fecha en que deja de valer.
- **E12-REQ-31 – Compartir:** WHERE el navegador puede compartir, la web deberá ofrecer «Compartir» con el enlace y sin el nombre de la Familia, del Clan ni de nadie, y cancelar no deberá mostrar un error.
- **E12-REQ-32 – Lector de pantalla:** El código QR deberá tener un nombre que diga para qué es, sin leer el secreto en voz alta, y cada forma de invitar deberá poder usarse con teclado.
- **E12-REQ-33 – Aviso de a quién se da:** La pantalla del código QR deberá decir, en una frase, que quien tenga el código puede entrar en la Familia.
- **E12-REQ-34 – Móviles reales:** WHEN se escanea el código QR de una pantalla y de un papel con la cámara de un Android y de un iPhone reales, el móvil deberá abrir la pantalla de llegada del juego.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-6` (Datos personales mínimos)
- Must not change: la API, la política, la CSP y las dependencias de producción.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E12-REQ-23, 27, 30, 33 | Generar códigos QR de longitudes límite y leerlos con otro programa | El mismo enlace, con margen y módulos enteros | Unidad |
| E12-REQ-24, 28, 29 | Abrir, cerrar y volver a invitar mirando la red | Ninguna petición para dibujar; el secreto anterior ya no está | Playwright contra el build |
| E12-REQ-25, 26, 31, 32 | 320 px, texto al 200 %, colores forzados, teclado y sin `navigator.share` | Entero, oscuro sobre claro, con nombre y sin el botón que no se puede usar | Playwright |
| E12-REQ-34 | Cámara de un Android y de un iPhone, en pantalla y en papel | Se abre la pantalla de llegada | Persona |

Verify: Un decodificador ajeno lee en la pantalla el mismo enlace, sin ninguna petición de red para dibujarlo; un Android y un iPhone reales lo abren con su cámara.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-invitar-con-qr/epic-invitar-con-qr.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#colors
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-17 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md (AD-81 y AD-82)

## Notes

- El decodificador ajeno es una dependencia solo de desarrollo; su elección se cierra al refinar, con su licencia y su historial de avisos.
