---
type: epic
title: "Cuidar un Carogotchi"
parent: initiative-caromagotchi
covers: ["CAP-2"]
okrs: [OKR-1, OKR-2]
invariants: [INV-5, INV-7, INV-9, INV-10]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md"]
companions: []
after: []
refined: false
risk: high
---

# Cuidar un Carogotchi

## Description

Épica E02 del PRD, fase MVP. Cada Miembro adopta su primer Huevo, lo cuida y lo ve crecer; un Carogotchi desatendido enferma y se recupera.

## Outcome

Cada Miembro adopta su primer Huevo, lo cuida y lo ve crecer; un Carogotchi desatendido enferma y se recupera.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | **Familias activas:** % de Familias con al menos un Miembro que cuida o interactúa en la semana | 0 | 60 % | 80 % | 100 % | Consulta semanal del registro de Actividad por Familia | Sin historias aún |
| OKR-2 | **Constancia de cuidado:** % de Miembros que cuidan un Carogotchi al menos 3 días por semana | 0 | 30 % | 50 % | 70 % | Consulta semanal: Días del Clan distintos con cuidado, por Miembro | Sin historias aún |

## Invariants

- **INV-5 – Sin muerte permanente:** El Sistema deberá mantener recuperable mediante cuidados a todo Carogotchi desatendido, sin importar el tiempo transcurrido.
- **INV-7 – Cada uno cuida lo suyo:** SI un Miembro intenta modificar un Carogotchi ajeno por una vía distinta de una Interacción, ENTONCES el Sistema deberá rechazar el cambio.
- **INV-9 – Decaimiento determinista:** El Sistema deberá calcular las estadísticas de un Carogotchi solo a partir del último estado guardado, las marcas de tiempo y las reglas de su Especie. Dos consultas para el mismo instante dan el mismo resultado.
- **INV-10 – Estado compartido único:** El Sistema deberá resolver toda acción contra el estado compartido del Clan, nunca contra una copia guardada en un dispositivo. Esta regla deja abierto el camino al tiempo real (A-8).

## Done when

- Tras un día sin visitas, las estadísticas reflejan el tiempo exacto transcurrido y los cuidados las recuperan.
- Mueve OKR-1, OKR-2; la banda objetivo se fija al refinar la épica.

## Boundaries

- Non-goal: lo que pertenece a otra épica del Epic Map del PRD.

## References

- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Epic map, E02
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-2 a AD-10 y AD-20; módulos care, grants, activity, metrics y rules)

## Notes

- Decision: 2026-12-26 – guardado del PRD para esta épica: Acciones: dar de comer, limpiar o bañar, jugar, dormir y curar.
- Decision: 2026-12-26 – guardado del PRD para esta épica: El decaimiento se calcula cuando alguien mira, sin proceso de fondo.
- Decision: 2026-12-26 – guardado del PRD para esta épica: La evolución depende de los cuidados a lo largo del tiempo.
- Parked: OQ-5 (ritmo de juego) se cierra al inicio de E02.
- Decision: 2026-12-26 – decisión del product owner (OQ-3): los Carogotchis de un Miembro retirado se ocultan y se congelan (sin decaimiento ni Interacciones) y se restauran al reactivarlo; E02 añade a los lotes de retirada y reactivación de E01 el `advance` y el `rebase` de AD-20.
- Parked: Administrador de Familia y del Clan renombran Carogotchis ajenos (AD-11); la ruta la crea E02.
- Waits on epic-entrar-en-el-clan because: Miembros, sesión, política y commitBatch de E01.
