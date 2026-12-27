---
title: "Caromagotchi – Sistema UX"
template: ux-system
label: "System UX Design"
version: 1.0.1
category: ux-product
status: final
created: "2026-12-26"
updated: "2026-12-27"
sources:
  - ../prd-caromagotchi/prd-caromagotchi.md
  - ../initiative-caromagotchi.md
  - "Respuestas de diseño del product owner, entregadas en la sesión del 2026-12-26 (no existen como archivo)"
---

# Caromagotchi – Sistema UX

## Table of Contents

- [Design brief and foundation](#design-brief-and-foundation) – alcance y contratos
- [Visual identity and tokens](#visual-identity-and-tokens) – paleta, tipos, rejilla
- [Information architecture](#information-architecture) – pestañas y entrada
- [Component and state patterns](#component-and-state-patterns) – componentes y estados
- [Interaction and accessibility](#interaction-and-accessibility) – gestos, voz, mínimos
- [Key system flows](#key-system-flows) – recorridos UJ
- [Artifacts and handoffs](#artifacts-and-handoffs) – mockups
- [Open questions](#open-questions) – pendientes

## Design brief and foundation

Índice del sistema UX de la iniciativa. Los dos contratos son [DESIGN.md](./DESIGN.md) (identidad visual) y [EXPERIENCE.md](./EXPERIENCE.md) (comportamiento). Parten del [PRD](../prd-caromagotchi/prd-caromagotchi.md) y de la [iniciativa](../initiative-caromagotchi.md). Web móvil primero, en español, con capa de marca nueva y sin librería heredada. El detalle de pantalla de cada épica queda para su `ux-epic`, que hereda estos documentos sin copiarlos.

## Visual identity and tokens

Consola de bolsillo cálida y original; 16 colores, rejilla de 4 px, sprites de 32×32 y fuentes Jersey 20 y Atkinson Hyperlegible (las cifras, siempre en Atkinson Hyperlegible negrita). Ver [Colors](./DESIGN.md#colors), [Typography](./DESIGN.md#typography) y [Components](./DESIGN.md#components), que incluye el formato de las hojas de sprites, el arte en mapas de texto (leyenda, glifos de cara y reglas), la escena de la mascota, las fichas de las 8 Especies y el presupuesto de arte.

## Information architecture

Entrada Código de Familia → perfil → PIN. Cinco pestañas: Casa, Mochila, Clan, Muro y Carodex; «Yo» y la administración desde la cabecera. Ver [Information Architecture](./EXPERIENCE.md#information-architecture).

## Component and state patterns

Visual en [DESIGN.md](./DESIGN.md#components); comportamiento en [Component Patterns](./EXPERIENCE.md#component-patterns) (incluye «Mientras no estabas») y [State Patterns](./EXPERIENCE.md#state-patterns).

## Interaction and accessibility

Todo se hace tocando, con lectura mínima, mínimo WCAG 2.2 AA y movimiento reducido. Ver [Voice and Tone](./EXPERIENCE.md#voice-and-tone), [Interaction Primitives](./EXPERIENCE.md#interaction-primitives) y [Accessibility Floor](./EXPERIENCE.md#accessibility-floor).

## Key system flows

[Key Flows](./EXPERIENCE.md#key-flows): UJ-1 – Una familia entra en el juego, UJ-2 – Un día cualquiera con premio, UJ-3 – Un rescate que acaba en amistad, UX-4 – Un PIN olvidado, UX-5 – Un día sin cuidar y UX-6 – Una cita en directo (E10).

## Artifacts and handoffs

Mockups HTML estáticos y autocontenidos, con selector de estados. Las criaturas dibujadas son provisionales y no son el arte final. Si un mockup contradice a los contratos, mandan los contratos. Sin herramientas externas de diseño.

| Mockup | Muestra |
|---|---|
| [entrada-pin.html](./mockups/entrada-pin.html) | Código, perfil, PIN y sus errores |
| [casa.html](./mockups/casa.html) | Bienestar, huevo, «Mientras no estabas» y sin conexión |
| [visita.html](./mockups/visita.html) | Visita con Interacciones, límite agotado y Cita |
| [carodex.html](./mockups/carodex.html) | Mi álbum, el de la Familia y el vacío |
| [muro.html](./mockups/muro.html) | Muro del Clan, ranking y vacío |

## Open questions

Ninguna bloquea la arquitectura ni el desglose en épicas. La lista con dueño y momento de revisión está en [EXPERIENCE.md](./EXPERIENCE.md#open-questions) y los supuestos en [Assumptions](./EXPERIENCE.md#assumptions).
