---
id: 10
type: story
title: "Los datos de los niños son pocos, tienen plazo y se pueden borrar"
parent: epic-revision-de-seguridad
covers: ["E11-REQ-59", "E11-REQ-60", "E11-REQ-61", "E11-REQ-62", "E11-REQ-63", "E11-REQ-64", "E11-REQ-65"]
okrs: []
invariants: [INV-1, INV-6]
context: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md"]
after: [1]
refined: false
hitl: true
risk: high
---

# Los datos de los niños son pocos, tienen plazo y se pueden borrar

## Description

Un inventario dice qué se guarda de cada persona, quién lo ve, cuánto dura y cómo se borra. Una persona decide sobre los plazos y sobre la consulta legal.

El juego guarda poco a propósito (INV-6, AD-16), pero lo que guarda es de menores y cuenta cuándo juegan. Esta historia lo inventaría entero y propone plazos y borrado a la medida de un juego familiar.

**Riesgo alto:** son datos de menores y la apertura los hace reales.

**Sin refinar (`refined: false`):** se confirma al empezar, con el modelo de amenazas de la 11.1 y lo que E12 haya construido.

## Método y entrega

| Qué | Detalle |
| --- | --- |
| Estándares | Top 10 2021: A01, A02 y A04. API 2023: API3. ASVS 5.0: V14 y V16. RGPD como guía proporcionada, no como dictamen |
| Se lee | `apps/api/migrations/`, los contratos de respuesta, `apps/api/src/http/app.ts`, el registro de seguridad, las decisiones de riesgo sobre menores de E06, E08, E09 y E10 y las preguntas abiertas de la 1.6. |
| Se ejecuta | Un recorrido completo en local capturando registros y volcando D1; un ensayo de borrado de un Miembro y de una Familia inventados. |
| Herramientas | Wrangler y D1 locales; ninguna herramienta nueva. |
| Se entrega | `docs/security/datos-personales.md` con el inventario y el procedimiento de borrado, y la lista de preguntas para una persona. |
| Nivel de agente | Opus para la revisión; Haiku para el inventario. |
| Solo una persona | Decidir plazos y borrado, aceptar lo que se deduce de otros y decidir si se pide consejo legal. Un agente no da dictamen legal. |

## Requirements

- **E11-REQ-59 – Inventario de datos:** WHEN termina la historia, la revisión deberá tener una fila por cada columna, registro, copia y dato del dispositivo que hable de una persona, con su motivo, quién lo lee, su plazo y cómo se borra.
- **E11-REQ-60 – Solo lo necesario:** IF un dato personal no tiene un motivo que el juego use hoy, THEN el Sistema deberá dejar de guardarlo o el responsable de producto deberá aceptarlo por escrito.
- **E11-REQ-61 – Plazo y borrado:** WHEN una Familia se va o pide borrar los datos de un Miembro, quien mantiene el juego deberá poder seguir un procedimiento ensayado en local que diga qué desaparece, qué queda sin nombre y cuándo caduca en las copias.
- **E11-REQ-62 – Lo que se deduce de otro:** La revisión deberá anotar qué puede saber o deducir un Miembro sobre otro, de su Familia o de otra, sumando todas las pantallas y respuestas, y el responsable de producto deberá aceptar o cambiar cada punto.
- **E11-REQ-63 – Registros sin personas:** El Sistema deberá escribir en sus registros solo los campos de AD-16, comprobado sobre la salida real tras recorrer todas las rutas, también las que fallan.
- **E11-REQ-64 – Copias:** La revisión deberá fijar para la historia 1.6 quién puede leer una copia, con qué clave, dónde vive y cuándo se borra.
- **E11-REQ-65 – Lo que pide una persona:** La revisión deberá entregar una lista corta de las preguntas que no puede responder un agente, como el consentimiento de los menores, si se aplica la excepción doméstica del RGPD y qué se dice a las familias, cada una con quien la responde.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-6` (Datos personales mínimos)
- Must not change: las reglas del juego, los contratos de la API y las pantallas, salvo lo que exija un arreglo; si un arreglo cambia una decisión de producto o de arquitectura, se escala. Ningún detalle de un hallazgo abierto entra en el repositorio, en una pull request ni en los registros de CI.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-59, 60 | Comparar el inventario con el esquema de D1 y el volcado | Ninguna columna personal fuera; motivo en todas | Guion y revisión |
| E11-REQ-61 | Borrar un Miembro y una Familia inventados en local | Sus nombres no aparecen en ningún sitio del volcado; el Muro sigue leyendo | Ensayo |
| E11-REQ-62 | Mirar todas las respuestas desde una sesión de otra Familia | Lista de lo que se sabe y se deduce, con decisión | Revisión y firma |
| E11-REQ-63 | Capturar los registros de un recorrido con fallos | Solo los campos de AD-16 | Guion |
| E11-REQ-64, 65 | Leer lo fijado para las copias y la lista de preguntas | Cada punto con responsable y fecha | Una persona |

Verify: Cada dato personal tiene motivo, quién lo ve, plazo y forma de borrarlo, y las preguntas legales están respondidas o asignadas a una persona.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-revision-de-seguridad/epic-revision-de-seguridad.md, section Requirements
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Invariants
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-8, AD-16 y AD-20; Copias y recuperación)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md (AD-31)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md (AD-110 y AD-115)
- story – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/tickets/story-el-juego-abre-en-produccion-con-copias-y-vigilancia.md, section Notes

## Notes

- Recoge la pregunta abierta de la 1.6 sobre el borrado de los datos de un niño y le da respuesta para su construcción.
- Comprobación adicional (riesgo alto): una persona adulta de una Familia lee el texto para las familias y dice si lo entiende.
