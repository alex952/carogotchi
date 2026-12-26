---
type: epic
title: "Juntos en directo"
parent: initiative-caromagotchi
covers: ["CAP-9"]
okrs: [OKR-3]
invariants: [INV-4, INV-10]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md"]
companions: []
after: []
refined: false
risk: medium
---

# Juntos en directo

## Description

Épica E10 del PRD, fase posterior. Los Miembros ven quién está conectado y comparten Citas en directo.

## Outcome

Los Miembros ven quién está conectado y comparten Citas en directo.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-3 | **Interacciones entre familias:** Ayudas, Regalos y Citas entre Familias distintas, por Miembro y semana | 0 | 0,5 (15 en total con 30 Miembros) | 1 (30) | 2 (60) | Consulta semanal de Interacciones cuyo autor y dueño son de Familias distintas. Los Emotes no cuentan | Sin historias aún |

## Invariants

- **INV-4 – Sin texto libre entre Miembros:** El Sistema deberá limitar la comunicación entre Miembros a Emotes predefinidos. Los nombres de Miembro y de Carogotchi son etiquetas, no mensajes (A-7).
- **INV-10 – Estado compartido único:** El Sistema deberá resolver toda acción contra el estado compartido del Clan, nunca contra una copia guardada en un dispositivo. Esta regla deja abierto el camino al tiempo real (A-8).

## Done when

- Dos Miembros en casas distintas ven la misma Cita a la vez.
- Mueve OKR-3; la banda objetivo se fija al refinar la épica.

## Boundaries

- Non-goal: lo que pertenece a otra épica del Epic Map del PRD.

## References

- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Epic map, E10
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-14, AD-18 y AD-21)

## Notes

- Decision: 2026-12-26 – guardado del PRD para esta épica: Presencia y Citas en directo.
- Parked: se empieza solo con OKR-3 en Good y el clan pidiendo coincidir en línea.
- Decision: 2026-12-26 – AD-20: un Miembro retirado no aparece en presencia ni en Citas en directo.
- Waits on epic-amistad-entre-carogotchis because: Citas de E07 y estado compartido (INV-10).
