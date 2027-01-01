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

Un inventario dice qué se guarda de cada persona, quién lo ve, cuánto dura y cómo se borra. Comprueba que no hay más dato personal que el nombre.

El juego guarda poco a propósito (INV-6, AD-16), pero lo que guarda es de menores y cuenta cuándo juegan. Esta historia lo inventaría entero y comprueba la respuesta del responsable de producto: no hay datos personales más allá del nombre, que puede ser inventado.

**Riesgo alto:** son datos de menores y la apertura los hace reales.

**Sin refinar (`refined: false`):** se confirma al empezar, con el modelo de amenazas de la 11.1 y lo que E12 haya construido.

## Método y entrega

| Qué | Detalle |
| --- | --- |
| Estándares | Top 10 2021: A01, A02 y A04. API 2023: API3. ASVS 5.0: V14 y V16. RGPD como guía proporcionada, no como dictamen |
| Se lee | `apps/api/migrations/`, los contratos de respuesta, `apps/api/src/http/app.ts`, el registro de seguridad, las decisiones de riesgo sobre menores de E06, E08, E09 y E10 y las preguntas abiertas de la 1.6. |
| Se ejecuta | Un recorrido completo en local capturando registros y volcando D1; un ensayo de retirar a un Miembro inventado, mirando qué queda de él. |
| Herramientas | Wrangler y D1 locales; ninguna herramienta nueva. |
| Se entrega | `docs/security/datos-personales.md` con el inventario, lo que queda al retirar a un Miembro y la lista de lo que un agente no puede juzgar. |
| Nivel de agente | Opus para la revisión; Haiku para el inventario. |
| Solo una persona | Aceptar lo que se deduce de otros y decidir sobre lo que contradiga PQ-E11-7. Un agente no da dictamen legal. |

## Requirements

- **E11-REQ-59 – Inventario de datos:** WHEN termina la historia, la revisión deberá tener una fila por cada columna, registro, copia y dato del dispositivo que hable de una persona, con su motivo, quién lo lee, su plazo y cómo se borra.
- **E11-REQ-60 – Solo lo necesario:** IF un dato personal no tiene un motivo que el juego use hoy, THEN el Sistema deberá dejar de guardarlo o el responsable de producto deberá aceptarlo por escrito.
- **E11-REQ-61 – Solo el nombre:** La revisión deberá comprobar en la base y en los registros que el nombre, que puede ser inventado, es el único dato personal, mirando también los avatares de la lista fija, los nombres de Carogotchi y la Actividad, informar de todo lo que lo contradiga y describir qué hace hoy retirar a un Miembro, sin añadir un proceso de borrado (PQ-E11-7).
- **E11-REQ-62 – Lo que se deduce de otro:** La revisión deberá anotar qué puede saber o deducir un Miembro sobre otro, de su Familia o de otra, sumando todas las pantallas y respuestas, y el responsable de producto deberá aceptar o cambiar cada punto.
- **E11-REQ-63 – Registros sin personas:** El Sistema deberá escribir en sus registros solo los campos de AD-16, comprobado sobre la salida real tras recorrer todas las rutas, también las que fallan.
- **E11-REQ-64 – Copias:** La revisión deberá fijar para la historia 1.6 quién puede leer una copia, con qué clave, dónde vive y cuándo se borra.
- **E11-REQ-65 – Lo que no juzga un agente:** La revisión deberá entregar una lista corta de lo que un agente no puede juzgar, como el consentimiento de los menores o si se aplica la excepción doméstica del RGPD, dicho con claridad y sin encargar una consulta legal (PQ-E11-2).

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-6` (Datos personales mínimos)
- Must not change: las reglas del juego, los contratos de la API y las pantallas, salvo lo que exija un arreglo; si un arreglo cambia una decisión de producto o de arquitectura, se escala. Ningún detalle de un hallazgo abierto entra en el repositorio, en una pull request ni en los registros de CI.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-59, 60 | Comparar el inventario con el esquema de D1 y el volcado | Ninguna columna personal fuera; motivo en todas | Guion y revisión |
| E11-REQ-61 | Volcar D1 y los registros tras un recorrido completo y tras retirar a un Miembro inventado | Ningún dato personal fuera del nombre, o un hallazgo por cada uno; lo que queda del retirado, anotado | Ensayo |
| E11-REQ-62 | Mirar todas las respuestas desde una sesión de otra Familia | Lista de lo que se sabe y se deduce, con decisión | Revisión y firma |
| E11-REQ-63 | Capturar los registros de un recorrido con fallos | Solo los campos de AD-16 | Guion |
| E11-REQ-64, 65 | Leer lo fijado para las copias y la lista de lo que un agente no puede juzgar | Las copias, con responsable y fecha; la lista, sin consulta encargada | Una persona |

Verify: Cada dato personal tiene motivo, quién lo ve, plazo y forma de borrarlo, y está escrito lo que un agente no puede juzgar.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-revision-de-seguridad/epic-revision-de-seguridad.md, section Requirements
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Invariants
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-8, AD-16 y AD-20; Copias y recuperación)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md (AD-31)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md (AD-110 y AD-115)
- story – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/tickets/story-el-juego-abre-en-produccion-con-copias-y-vigilancia.md, section Notes

## Notes

- Decision: 2027-01-01 – decidido por el responsable de producto: no se planea un proceso especial de borrado (PQ-E11-7) ni consejo legal (PQ-E11-2).
- Source conflict: la respuesta a PQ-E11-7 cuenta con lo que ya existe, retirar a un Miembro y quitar una Familia. Hoy retirar conserva el nombre en D1, para poder reactivar (AD-20), y no hay ninguna forma de quitar una Familia. La historia lo confirma y lo enseña al responsable de producto.
- Comprobación adicional (riesgo alto): un segundo agente Opus, sin leer el inventario, busca datos personales en un volcado de D1 y en los registros.
