---
id: 11
type: story
title: "Las reglas del juego aguantan a quien hace trampas"
parent: epic-revision-de-seguridad
covers: ["E11-REQ-66", "E11-REQ-67", "E11-REQ-68", "E11-REQ-69", "E11-REQ-70"]
okrs: []
invariants: [INV-7, INV-8, INV-10, INV-11]
context: ["_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md", "_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md", "_bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis.md", "_bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md"]
after: [1, "1.9"]
refined: false
hitl: true
risk: medium
---

# Las reglas del juego aguantan a quien hace trampas

## Description

Se intenta ganar de más o fastidiar a otro con peticiones válidas, repetidas, simultáneas o fuera de hora.

Entre familiares, el ataque más probable es una trampa. Esta historia usa solo peticiones que el juego acepta: muchas a la vez, repetidas, en otro orden o justo en el cambio de día.

**Riesgo medio:** una trampa estropea el juego, pero no expone datos.

**Sin refinar (`refined: false`):** se confirma al empezar, con el modelo de amenazas de la 11.1 y lo que E12 haya construido.

## Método y entrega

| Qué | Detalle |
| --- | --- |
| Estándares | Top 10 2021: A04. API 2023: API6. ASVS 5.0: V2 y V15 |
| Se lee | `apps/api/src/store/` (lotes, guardas y recibos), `features/{care,grants,items,collection,social,friendship,wall}`, `packages/rules/` y `packages/content/src/`. |
| Se ejecuta | Secuencias aleatorias de comandos válidos contra un modelo de las reglas, con reloj controlado; comandos intercalados entre la lectura y el lote. |
| Herramientas | Vitest; un generador de secuencias propio o una librería de pruebas por propiedades, si se justifica la dependencia. |
| Se entrega | La tabla de trampas intentadas y la de perjuicios entre Miembros; las pruebas que falten. |
| Nivel de agente | Opus para diseñar las trampas; Sonnet para las pruebas. |
| Solo una persona | El responsable de producto acepta o cambia lo que un Miembro puede hacerle a otro. |

## Requirements

- **E11-REQ-66 – Premios y límites:** WHEN se combinan Ayudas, Regalos, Citas, Huevos, rachas, Objetos y ranking de cualquier forma válida, el Sistema deberá dar como mucho lo que permiten las reglas y los Límites diarios (INV-8).
- **E11-REQ-67 – Carreras:** IF llegan a la vez comandos que compiten por el mismo límite, premio, Objeto o plaza, THEN el Sistema deberá confirmar solo los que caben, sin perder ni duplicar nada.
- **E11-REQ-68 – Repeticiones:** IF un comando se repite con el mismo id, desde otra sesión o con otro contenido, THEN el Sistema deberá aplicarlo como mucho una vez y nunca devolver la respuesta guardada de otra persona.
- **E11-REQ-69 – Tiempo:** El Sistema deberá usar solo su propio reloj y la zona horaria del Clan, también en el cambio de día, en el cambio de hora y al retirar y reactivar a un Miembro.
- **E11-REQ-70 – Fastidiar a otro:** La revisión deberá anotar qué puede hacer un Miembro para perjudicar a otro dentro de las reglas, quién lo nota y cómo se deshace, y el responsable de producto deberá aceptar o cambiar cada punto.

## Invariants & Boundaries

- Binding invariants: `INV-7` (Cada uno cuida lo suyo), `INV-8` (Interacciones con límite), `INV-10` (Estado compartido único), `INV-11` (Administración acotada)
- Must not change: las reglas del juego, los contratos de la API y las pantallas, salvo lo que exija un arreglo; si un arreglo cambia una decisión de producto o de arquitectura, se escala. Ningún detalle de un hallazgo abierto entra en el repositorio, en una pull request ni en los registros de CI.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-66, 69 | Secuencias aleatorias válidas durante 30 Días del Clan simulados, con cambio de hora | Nunca más premios que el modelo de las reglas | Pruebas por propiedades |
| E11-REQ-67, 68 | Pares de comandos intercalados y repetidos, también con otra sesión | Solo caben los permitidos; un efecto por comando; ninguna respuesta ajena | Pruebas de API |
| E11-REQ-70 | Recorrer lo que un Miembro puede hacerle a otro | Cada punto con quién lo nota, cómo se deshace y su decisión | Revisión y firma |

Verify: Cada regla con premio o límite tiene su intento de trampa, y ninguno da más de lo que permiten las reglas.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-revision-de-seguridad/epic-revision-de-seguridad.md, section Requirements
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-5, AD-6, AD-7, AD-9 y AD-20)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md (AD-75)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis.md
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md

## Notes

- Espera a la 1.9 porque cambia qué pasa con las peticiones repetidas.
- D1 local ejecuta un lote cada vez: una prueba de carrera no basta para ver que falta una guarda. Se comprueba además que `members.version` sube (AD-75).
