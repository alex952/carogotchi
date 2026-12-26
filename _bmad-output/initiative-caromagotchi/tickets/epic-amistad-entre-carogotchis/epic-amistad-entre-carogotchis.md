---
type: epic
title: "Amistad entre Carogotchis"
parent: initiative-caromagotchi
covers: ["CAP-5", "CAP-4"]
okrs: [OKR-3, OKR-4]
invariants: [INV-8, INV-10]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md"]
companions: []
after: []
refined: false
risk: high
---

# Amistad entre Carogotchis

## Description

Épica E07 del PRD, fase MVP. Dos Carogotchis tienen Citas, suben su Amistad y desbloquean huevos de amistad.

## Outcome

Dos Carogotchis tienen Citas, suben su Amistad y desbloquean huevos de amistad.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-3 | **Interacciones entre familias:** Ayudas, Regalos y Citas entre Familias distintas, por Miembro y semana | 0 | 0,5 (15 en total con 30 Miembros) | 1 (30) | 2 (60) | Consulta semanal de Interacciones cuyo autor y dueño son de Familias distintas. Los Emotes no cuentan | Sin historias aún |
| OKR-4 | **Huevos de amistad:** Huevos de amistad eclosionados en total hasta el final de la semana 8 | 0 | 3 | 8 | 15 | Recuento de eclosiones con origen «amistad» en el registro de Actividad | Sin historias aún |

## Invariants

- **INV-8 – Interacciones con límite:** SI un Miembro supera el Límite diario de un tipo de Interacción, ENTONCES el Sistema deberá rechazar esa Interacción.
- **INV-10 – Estado compartido único:** El Sistema deberá resolver toda acción contra el estado compartido del Clan, nunca contra una copia guardada en un dispositivo. Esta regla deja abierto el camino al tiempo real (A-8).

## Done when

- Dos Miembros de Familias distintas consiguen una Especie que no se obtiene de otra forma.
- Mueve OKR-3, OKR-4; la banda objetivo se fija al refinar la épica.

## Boundaries

- Non-goal: lo que pertenece a otra épica del Epic Map del PRD.

## References

- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Epic map, E07
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-5, AD-7, AD-8 y AD-18, AD-20; módulo friendship)

## Notes

- Decision: 2026-12-26 – guardado del PRD para esta épica: La Cita se resuelve al momento contra el estado actual del otro Carogotchi; el otro jugador ve el resultado después.
- Decision: 2026-12-26 – guardado del PRD para esta épica: Solo la Amistad entre Familias distintas da huevos de amistad.
- Parked: OQ-9 se cierra al inicio de E07.
- Decision: 2026-12-26 – AD-20: la Amistad con un retirado conserva nivel e hitos, no avanza y queda oculta.
- Waits on epic-coleccion-y-carodex because: Huevos de E05.
- Waits on epic-visitar-y-ayudar because: Interacciones de E06.
