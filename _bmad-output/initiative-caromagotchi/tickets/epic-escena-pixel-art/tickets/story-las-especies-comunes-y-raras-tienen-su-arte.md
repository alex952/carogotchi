---
id: 3
type: story
title: "Las Especies comunes y raras tienen su arte"
parent: epic-escena-pixel-art
covers: ["E03-REQ-59", "E03-REQ-60", "E03-REQ-61", "E03-REQ-62", "E03-REQ-63", "E03-REQ-64", "E03-REQ-65", "E03-REQ-66", "E03-REQ-67"]
okrs: []
invariants: [INV-5]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-escena-pixel-art/arch-epic-escena-pixel-art/arch-epic-escena-pixel-art.md"]
after: [1]
refined: true
hitl: false
risk: medium
---

# Las Especies comunes y raras tienen su arte

## Description

Nubelo, Rocalín, Chispín, Caracola y Lunilla tienen huevo, cría y adulto, y `art:check` exige que las siluetas de dos Especies se distingan.

**Riesgo medio:** el arte publicado debe ser original (R-E03-01).

## Requirements

- **E03-REQ-59 – Hojas comunes y raras:** El generador deberá producir las hojas `egg`, `baby` y `adult`, con sus variantes de silueta, de `nubelo`, `rocalin`, `chispin`, `caracola` y `lunilla`, sin depender de que `packages/content` las conozca.
- **E03-REQ-60 – Huevo común:** El Sistema deberá dibujar todos los huevos con la misma silueta, un óvalo de 16×20 apoyado en la fila 28, cambiando solo el dibujo interior, sin motas ni lunares repartidos y distinguiendo cada Especie por una banda, una franja o un único dibujo central.
- **E03-REQ-61 – Cuerpos y caras compartidos:** El Sistema deberá dibujar cada cría y adulto como un cuerpo base redondeado y bajo, sin extremidades largas y con los glifos de cara compartidos.
- **E03-REQ-62 – Nubelo:** El Sistema deberá dibujar a Nubelo (`K C S M H`) con cría en nube baja de tres lóbulos de 18×15 con dos patitas de 2 px, adulto de 24×16 con cuatro lóbulos y una gota `S` colgando; el huevo es `C` con banda `S`.
- **E03-REQ-63 – Rocalín:** El Sistema deberá dibujar a Rocalín (`K T M L C`) con cría en canto rodado de 16×15 con flequillo de hierba de 3 briznas, adulto de 22×16 con 5 briznas y una grieta `K`; el huevo es `M` con una franja inclinada `T`.
- **E03-REQ-64 – Chispín:** El Sistema deberá dibujar a Chispín (`K G Y B C`) con cría en gota de brasa de 14×16 con cresta de una punta, adulto de 20×22 con cresta de tres puntas y panza `Y`; el huevo es `G` con llama `Y`.
- **E03-REQ-65 – Caracola:** El Sistema deberá dibujar a Caracola (`K P R C H`) con cría en concha en espiral de 2 vueltas de 20×15 con la cara asomando abajo a la derecha, adulto de 24×18 con 3 vueltas y dos antenitas; el huevo es `P` con espiral `R`.
- **E03-REQ-66 – Lunilla:** El Sistema deberá dibujar a Lunilla (`K V H C Y`) con cría en polilla redonda de 16×14 con antenas en media luna y alas pequeñas, adulto de 24×18 con las alas abiertas y un lunar `Y` en cada una; el huevo es `V` con media luna `C`.
- **E03-REQ-67 – Regla 8, distinción:** IF las siluetas de dos Especies difieren en menos de 16 píxeles entre sus crías o de 30 entre sus adultos (diferencia simétrica de las máscaras), THEN `art:check` deberá fallar con un mensaje que nombra archivo, sección, fila y columna.

## Invariants & Boundaries

- Binding invariants: `INV-5` (Sin muerte permanente)
- Must not change: Solo `apps/web/art/species/` y lo generado: sin cambios en `packages/content`, en pantallas ni en el generador salvo la regla 8.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-59 | `pnpm art:build` con las cinco fuentes y el contenido solo con Musguín | 15 hojas nuevas y sus siluetas | Pruebas de Node |
| E03-REQ-60, E03-REQ-61 | Los cinco huevos, crías y adultos | Misma silueta de huevo sin motas ni lunares; cuerpos bajos con glifos compartidos | Revisión visual |
| E03-REQ-62, E03-REQ-63 | Mapas de Nubelo y Rocalín | Paleta, medidas y rasgos de la ficha | Revisión contra DESIGN.md y `art:check` |
| E03-REQ-64, E03-REQ-65, E03-REQ-66 | Mapas de Chispín, Caracola y Lunilla | Paleta, medidas y rasgos de la ficha | Revisión contra DESIGN.md y `art:check` |
| E03-REQ-67 | Dos crías con 15 y 16 píxeles de diferencia y dos adultos con 29 y 30 | Fallan 15 y 29; pasan 16 y 30 | Pruebas de Node |

Verify: `pnpm art:check` pasa con seis Especies y falla al copiar el cuerpo de Nubelo sobre el de Rocalín por la regla 8.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-escena-pixel-art/epic-escena-pixel-art.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#sprites-de-carogotchi
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#catálogo-de-lanzamiento
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-escena-pixel-art/arch-epic-escena-pixel-art/arch-epic-escena-pixel-art.md (AD-50 a AD-52 y AD-55)

## Notes

- Orden de construcción: tercera; va después de la 3.1.
- Paralelismo: puede ir a la vez que la 3.2.
- Archivos de choque: `public/sprites/*`, `manifest.ts` y `sprites.css`; quien fusiona segundo regenera con `pnpm art:build`, nunca resuelve a mano. También `apps/web/scripts/` si la 3.2 toca el generador.
- Sin pasos de persona.
- `apps/web/scripts/**` y `apps/web/art/**` son de la pista de implementación.
- Si el lanzamiento aprieta puede esperar (D-E03-04): las Especies sin hoja usan `unknown`.
