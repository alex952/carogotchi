---
type: epic
title: "Visitar y ayudar"
parent: initiative-caromagotchi
covers: ["CAP-5"]
okrs: [OKR-3]
invariants: [INV-4, INV-7, INV-8, INV-10]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md"]
companions: []
after: []
refined: false
risk: medium
---

# Visitar y ayudar

## Description

Épica E06 del PRD, fase MVP. Cada Miembro visita Carogotchis de su Familia o de otra, los ayuda, les envía Regalos y deja Emotes.

## Outcome

Cada Miembro visita Carogotchis de su Familia o de otra, los ayuda, les envía Regalos y deja Emotes.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-3 | **Interacciones entre familias:** Ayudas, Regalos y Citas entre Familias distintas, por Miembro y semana | 0 | 0,5 (15 en total con 30 Miembros) | 1 (30) | 2 (60) | Consulta semanal de Interacciones cuyo autor y dueño son de Familias distintas. Los Emotes no cuentan | Sin historias aún |

## Invariants

- **INV-4 – Sin texto libre entre Miembros:** El Sistema deberá limitar la comunicación entre Miembros a Emotes predefinidos. Los nombres de Miembro y de Carogotchi son etiquetas, no mensajes (A-7).
- **INV-7 – Cada uno cuida lo suyo:** SI un Miembro intenta modificar un Carogotchi ajeno por una vía distinta de una Interacción, ENTONCES el Sistema deberá rechazar el cambio.
- **INV-8 – Interacciones con límite:** SI un Miembro supera el Límite diario de un tipo de Interacción, ENTONCES el Sistema deberá rechazar esa Interacción.
- **INV-10 – Estado compartido único:** El Sistema deberá resolver toda acción contra el estado compartido del Clan, nunca contra una copia guardada en un dispositivo. Esta regla deja abierto el camino al tiempo real (A-8).

## Done when

- Un familiar ayuda a recuperarse a un Carogotchi enfermo de otra Familia sin que su dueño esté conectado.
- Mueve OKR-3; la banda objetivo se fija al refinar la épica.

## Boundaries

- Non-goal: lo que pertenece a otra épica del Epic Map del PRD.

## References

- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Epic map, E06
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-4 a AD-6, AD-9 y AD-11, AD-20; módulo social)

## Notes

- Decision: 2026-12-26 – guardado del PRD para esta épica: Ayudar es alimentar, limpiar o animar.
- Decision: 2026-12-26 – guardado del PRD para esta épica: Los Regalos son comida u otros Objetos.
- Decision: 2026-12-26 – guardado del PRD para esta épica: La Ayuda tiene Límite diario.
- Parked: OQ-6 y OQ-8 se cierran al inicio de E06.
- Decision: 2026-12-26 – AD-20: los Carogotchis de un Miembro retirado no se ven ni admiten Interacciones; el Límite diario no se toca.
- Waits on epic-objetos-y-mochila because: Objetos de E04 y, a través de ella, el cuidado de E02.
