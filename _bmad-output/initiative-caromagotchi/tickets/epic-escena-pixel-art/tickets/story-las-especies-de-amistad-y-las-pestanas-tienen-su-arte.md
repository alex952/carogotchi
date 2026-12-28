---
id: 4
type: story
title: "Las Especies de amistad y las pestañas tienen su arte"
parent: epic-escena-pixel-art
covers: ["E03-REQ-68", "E03-REQ-69", "E03-REQ-70", "E03-REQ-71", "E03-REQ-72", "E03-REQ-73", "E03-REQ-74", "E03-REQ-75"]
okrs: []
invariants: [INV-5]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-escena-pixel-art/arch-epic-escena-pixel-art/arch-epic-escena-pixel-art.md"]
after: [3]
refined: true
hitl: true
risk: medium
---

# Las Especies de amistad y las pestañas tienen su arte

## Description

Trenzo y Farolete tienen su arte, quedan listas la capa de regalo y los cinco iconos de pestaña y se genera la hoja de contacto. Una persona aprueba el aspecto final y la originalidad en esa hoja.

**Riesgo medio:** el arte publicado debe ser original (R-E03-01).

## Requirements

- **E03-REQ-68 – Trenzo:** El Sistema deberá dibujar a Trenzo (`K H V C E`) con cría de cuerpo redondo de 18×14 con dos colas entrelazadas (una `H`, una `V`), adulto de 24×18 con trenza de tres cruces y huevo mitad `H` y mitad `V` con un corazón `C`.
- **E03-REQ-69 – Farolete:** El Sistema deberá dibujar a Farolete (`K B Y C G`) con cría en farolillo redondo con asa de 14×16 y luz `Y` dentro, adulto de 20×22 con dos borlas abajo y una luz `Y` más grande; el huevo es `B` con ventana `Y`.
- **E03-REQ-70 – Capa de regalo:** El generador deberá incluir en `layers.png` la capa `gift` de `apps/web/art/layers/gift.art.txt`, reservada para E06 y sin pintarse en ninguna pantalla de E03.
- **E03-REQ-71 – Iconos de pestaña:** El Sistema deberá ofrecer los 5 iconos de pestaña de 16×16 `tab-home`, `tab-backpack`, `tab-clan`, `tab-wall` y `tab-carodex` con el mecanismo de iconos existente.
- **E03-REQ-72 – Hoja de contacto:** WHEN se ejecuta `pnpm art:sheet`, el generador deberá escribir `docs/art/hoja-de-contacto.png` con todas las Especies, etapas y filas a ×4 sobre fondo `paper`.
- **E03-REQ-73 – Hoja no desplegada:** La web deberá desplegarse sin la hoja de contacto entre sus archivos publicados.
- **E03-REQ-74 – Originalidad:** El arte del juego deberá ser original, sin carcasa con forma de huevo, sin fila de tres botones redondos, sin aspecto de pantalla monocroma y sin parecido a criaturas, huevos, iconos o escenas de un producto existente.
- **E03-REQ-75 – Aprobación humana:** Una persona deberá aprobar en la hoja de contacto el aspecto final y la originalidad del arte antes de abrir el juego.

## Invariants & Boundaries

- Binding invariants: `INV-5` (Sin muerte permanente)
- Must not change: Sin barra de pestañas nueva, sin Emotes ni iconos de Objetos y sin cambios en la API o en `packages/content`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-68, E03-REQ-69 | Mapas de Trenzo y Farolete; `pnpm art:check` | Paleta, medidas y rasgos de la ficha; las 8 Especies pasan las nueve reglas | Revisión y CI |
| E03-REQ-70 | `pnpm art:build` con `gift` | Fila `gift` en `layers.png` sin uso en pantalla | Prueba de Node y revisión del diff |
| E03-REQ-71 | Los cinco iconos a escala entera | Cinco dibujos de 16×16 distinguibles | Revisión visual |
| E03-REQ-72, E03-REQ-73 | `pnpm art:sheet` y build de producción | Hoja a ×4 sobre `paper` con todo; no está en el build | Prueba de Node e inspección del build |
| E03-REQ-74, E03-REQ-75 | Persona con la hoja de contacto | Aprobación de aspecto y originalidad anotada con fecha, o lista de cambios | Persona |

Verify: `pnpm art:sheet` genera `docs/art/hoja-de-contacto.png` con las 8 Especies, `art:check` pasa las nueve reglas y la hoja no está en el build.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-escena-pixel-art/epic-escena-pixel-art.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#catálogo-de-lanzamiento
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#dos-and-donts
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-escena-pixel-art/arch-epic-escena-pixel-art/arch-epic-escena-pixel-art.md (AD-50 a AD-52, AD-55 y AD-56)

## Notes

- Orden de construcción: cuarta; va después de la 3.3.
- Paralelismo: puede ir a la vez que la 3.2 si aquella sigue abierta, con la misma regla de regenerar.
- Archivos de choque: lo generado. Los iconos van en `tab-icon-maps.ts` y `tab-icon.tsx`; `icon.tsx` y `pixel-art.tsx` no cambian (D-E03-40).
- Pasos de persona: aprobar la hoja de contacto y la originalidad antes de abrir el juego (R-E03-01).
- Si el lanzamiento aprieta puede esperar (D-E03-04).
- `apps/web/scripts/**` y `apps/web/art/**` son de la pista de implementación.
