---
type: epic
title: "Objetos y mochila"
parent: initiative-caromagotchi
covers: ["CAP-7"]
okrs: [OKR-2, OKR-3]
invariants: [INV-3, INV-10]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md"]
companions: []
after: []
refined: false
risk: medium
---

# Objetos y mochila

## Description

Épica E04 del PRD, fase MVP. Cada Miembro gana comida, juguetes y medicinas al jugar y los usa con sus Carogotchis.

## Outcome

Cada Miembro gana comida, juguetes y medicinas al jugar y los usa con sus Carogotchis.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-2 | **Constancia de cuidado:** % de Miembros que cuidan un Carogotchi al menos 3 días por semana | 0 | 30 % | 50 % | 70 % | Consulta semanal: Días del Clan distintos con cuidado, por Miembro | Sin historias aún |
| OKR-3 | **Interacciones entre familias:** Ayudas, Regalos y Citas entre Familias distintas, por Miembro y semana | 0 | 0,5 (15 en total con 30 Miembros) | 1 (30) | 2 (60) | Consulta semanal de Interacciones cuyo autor y dueño son de Familias distintas. Los Emotes no cuentan | Sin historias aún |

## Invariants

- **INV-3 – Sin dinero real:** El Sistema deberá conceder Objetos, Huevos y ventajas solo por jugar, nunca a cambio de dinero real.
- **INV-10 – Estado compartido único:** El Sistema deberá resolver toda acción contra el estado compartido del Clan, nunca contra una copia guardada en un dispositivo. Esta regla deja abierto el camino al tiempo real (A-8).

## Done when

- Un Miembro gana un Objeto, lo usa y ve su efecto.
- Mueve OKR-2, OKR-3; la banda objetivo se fija al refinar la épica.

## Boundaries

- Non-goal: lo que pertenece a otra épica del Epic Map del PRD.

## References

- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Epic map, E04
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-5, AD-6, AD-7 y AD-10, AD-20; módulo items)

## Notes

- Decision: 2026-12-26 – guardado del PRD para esta épica: Los Objetos se ganan jugando y cuidando.
- Decision: 2026-12-26 – guardado del PRD para esta épica: Los cuidados básicos siempre son posibles sin Objetos; los Objetos los mejoran (A-12).
- Waits on epic-cuidar-un-carogotchi because: acciones de cuidado de E02.
