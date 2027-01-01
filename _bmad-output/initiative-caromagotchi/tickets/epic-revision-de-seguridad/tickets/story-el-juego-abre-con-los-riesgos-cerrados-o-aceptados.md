---
id: 14
type: story
title: "El juego abre con los riesgos cerrados o aceptados"
parent: epic-revision-de-seguridad
covers: ["E11-REQ-83", "E11-REQ-84", "E11-REQ-85", "E11-REQ-86", "E11-REQ-87", "E11-REQ-88", "E11-REQ-89", "E11-REQ-90"]
okrs: []
invariants: [INV-1, INV-6]
context: ["_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/tickets/story-el-juego-abre-en-produccion-con-copias-y-vigilancia.md"]
after: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
refined: false
hitl: true
risk: high
---

# El juego abre con los riesgos cerrados o aceptados

## Description

Se verifica cada arreglo, el responsable de producto acepta por escrito lo que queda y la historia 1.6 recibe su puerta de seguridad.

Esta historia no busca nada nuevo: comprueba que lo encontrado está cerrado, reúne lo que queda, pide la decisión y deja una revisión ligera que se repite.

**Riesgo alto:** es la última comprobación antes de que entren familias reales.

**Sin refinar (`refined: false`):** se confirma al empezar, con el modelo de amenazas de la 11.1 y lo que E12 haya construido.

## Método y entrega

| Qué | Detalle |
| --- | --- |
| Estándares | Todos los puntos de `docs/security/cobertura.md` |
| Se lee | El registro privado completo, los archivos de resultado de la épica, la historia 1.6 y `docs/process/pasos-humanos.md`. |
| Se ejecuta | Cada prueba de un arreglo crítico o alto, con y sin el arreglo, y todas las puertas del repositorio. |
| Herramientas | Las del repositorio. |
| Se entrega | `docs/security/informe-e11.md`, `docs/process/revision-de-seguridad-periodica.md` al día y la puerta escrita en la historia 1.6. |
| Nivel de agente | Opus para la verificación y el informe; Haiku para repetir las puertas. |
| Solo una persona | Aceptar por escrito el riesgo residual y aprobar el cierre de la épica. |

## Requirements

- **E11-REQ-83 – Arreglos demostrados:** WHEN un hallazgo crítico o alto se da por cerrado, la revisión deberá tener una prueba que falla sin el arreglo y pasa con él, repetida por un agente que no lo escribió.
- **E11-REQ-84 – Medios decididos:** WHEN se cierra la épica, cada hallazgo medio deberá estar arreglado o aceptado por escrito por el responsable de producto, con fecha y motivo.
- **E11-REQ-85 – Riesgo residual:** La revisión deberá entregar al responsable de producto una sola lista con todo lo aceptado, lo bajo y lo informativo, y registrar su respuesta.
- **E11-REQ-86 – Puerta cerrada:** IF queda un hallazgo crítico o alto sin cerrar, THEN la historia 1.6 no deberá abrir `production`.
- **E11-REQ-87 – Puerta de la 1.6:** La revisión deberá añadir a la historia 1.6 una lista de comprobación con la configuración, la cuenta, los ajustes del repositorio, las copias, las cabeceras y la revisión del propio cambio de la 1.6.
- **E11-REQ-88 – Informe público:** WHEN los arreglos están fusionados, la revisión deberá publicar en `docs/security/informe-e11.md` qué se revisó, con qué método y qué se arregló, sin detalles de nada que siga abierto.
- **E11-REQ-89 – Revisión que se repite:** La revisión deberá poner al día `docs/process/revision-de-seguridad-periodica.md`, la revisión ligera de dependencias, secretos, cabeceras, rutas y cuentas, con la parte automática en la CI, para repetirla cada seis meses y tras E10 (PQ-E11-5).
- **E11-REQ-90 – Cobertura completa:** WHEN se cierra la épica, `docs/security/cobertura.md` no deberá tener ninguna fila sin comprobar.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-6` (Datos personales mínimos)
- Must not change: las reglas del juego, los contratos de la API y las pantallas, salvo lo que exija un arreglo; si un arreglo cambia una decisión de producto o de arquitectura, se escala. Ningún detalle de un hallazgo abierto entra en el repositorio, en una pull request ni en los registros de CI.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-83 | Revertir cada arreglo crítico o alto y repetir su prueba | Falla sin él y pasa con él | Agente independiente |
| E11-REQ-84, 85 | Leer la lista de riesgo residual | Cada línea con respuesta, fecha y motivo | Una persona |
| E11-REQ-86, 87 | Leer la 1.6 y el árbol de tickets | La 1.6 espera a esta historia y lleva la lista | `tickets.py next` y revisión |
| E11-REQ-88, 89, 90 | Leer los documentos públicos y la cobertura | Ningún detalle de algo abierto; ninguna fila sin comprobar | Revisión independiente |

Verify: No queda ningún hallazgo crítico ni alto abierto, los medios están arreglados o aceptados con fecha y la 1.6 lleva la lista de la puerta.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-revision-de-seguridad/epic-revision-de-seguridad.md, section Requirements
- story – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/tickets/story-el-juego-abre-en-produccion-con-copias-y-vigilancia.md
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md, section Structural seed and operations
- process – docs/process/epic-loop.md, section Fase 7 – Cierre de la épica

## Notes

- Los arreglos que se apunten como entradas nuevas de la épica se añaden a los prerrequisitos de esta historia.
- La revisión recurrente no se queda en «antes de cada publicación» a secas: con la 1.6, cada fusión en `main` publica (E01-REQ-76), así que lo automático va como puerta de la CI y lo manual tiene su propia frecuencia.
- Comprobación adicional (riesgo alto): un agente Opus que no haya trabajado en la épica lee los documentos públicos buscando algo que ayude a atacar.
