---
id: 12
type: story
title: "Un ataque se nota y se sabe qué apagar"
parent: epic-revision-de-seguridad
covers: ["E11-REQ-71", "E11-REQ-72", "E11-REQ-73", "E11-REQ-74", "E11-REQ-75", "E11-REQ-76"]
okrs: []
invariants: [INV-6]
context: ["_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md"]
after: [6, 7]
refined: false
hitl: true
risk: medium
---

# Un ataque se nota y se sabe qué apagar

## Description

Se comprueba qué señal dejaría cada ataque y se escribe y ensaya una guía corta de incidentes, con un `SECURITY.md` para avisar en privado. Una persona ensaya los apagados y activa los avisos privados.

Cuando algo pase, lo atenderá una sola persona, quizá desde un móvil. Esta historia comprueba qué vería, qué le avisaría y qué puede apagar.

**Riesgo medio:** no evita un ataque, pero decide cuánto dura.

**Sin refinar (`refined: false`):** se confirma al empezar, con el modelo de amenazas de la 11.1 y lo que E12 haya construido.

## Método y entrega

| Qué | Detalle |
| --- | --- |
| Estándares | Top 10 2021: A09. API 2023: API8 y API9. ASVS 5.0: V16 |
| Se lee | `apps/api/src/http/app.ts`, `apps/api/src/features/clan/security-log.ts`, los procedimientos de la 11.6, el interruptor de la 9.2 y los requisitos de vigilancia de la 1.6. |
| Se ejecuta | Los ataques de las historias anteriores, mirando qué queda en el registro; cada interruptor, en `preview`. |
| Herramientas | Wrangler, el panel de Cloudflare y los avisos privados de vulnerabilidades de GitHub. |
| Se entrega | `docs/security/guia-de-incidentes.md` y `SECURITY.md`. |
| Nivel de agente | Opus para la guía; Sonnet para los guiones; Haiku para leer registros. |
| Solo una persona | Activar los avisos privados de GitHub y hacer el simulacro. |

## Requirements

- **E11-REQ-71 – Señal por amenaza:** La revisión deberá anotar por cada amenaza alta del modelo qué señal deja, dónde se lee, cuánto se conserva y qué no se vería.
- **E11-REQ-72 – Aviso:** WHEN ocurre una de las señales que la revisión marque como urgentes, quien mantiene el juego deberá recibir un aviso sin mirar el panel, o la revisión deberá dejar escrito que se acepta no tenerlo.
- **E11-REQ-73 – Interruptores ensayados:** WHEN hay un incidente, quien mantiene el juego deberá poder cerrar todas las sesiones, anular códigos, cambiar `AUTH_PEPPER`, retirar el service worker, volver a una versión anterior y dejar de servir un entorno, cada uno con una orden exacta ya ensayada en `preview`.
- **E11-REQ-74 – Guía de incidentes:** La revisión deberá dejar en `docs/security/guia-de-incidentes.md` una guía de dos páginas como mucho: detectar, contener, arreglar, avisar a las familias y anotar.
- **E11-REQ-75 – Avisar en privado:** El repositorio deberá tener un `SECURITY.md` que nombre como contacto al responsable de producto a través de los avisos privados de GitHub («Report a vulnerability», en la pestaña Security) y diga qué se puede probar, qué no y en cuánto se responde, sin su correo ni direcciones reales del despliegue (PQ-E11-3).
- **E11-REQ-76 – Simulacro:** WHEN la guía está escrita, una persona que no la escribió deberá seguirla en un simulacro en `preview`, y la revisión deberá corregir lo que no se entienda.

## Invariants & Boundaries

- Binding invariants: `INV-6` (Datos personales mínimos)
- Must not change: las reglas del juego, los contratos de la API y las pantallas, salvo lo que exija un arreglo; si un arreglo cambia una decisión de producto o de arquitectura, se escala. Ningún detalle de un hallazgo abierto entra en el repositorio, en una pull request ni en los registros de CI.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-71, 72 | Repetir en local un ataque por cada amenaza alta | La señal prevista aparece o su falta está aceptada | Lectura de registros |
| E11-REQ-73, 76 | Simulacro completo en `preview` | Cada orden funciona tal como está escrita; tiempo anotado | Una persona |
| E11-REQ-74, 75 | Leer los dos documentos sin conocer el proyecto | Se sabe qué hacer y a quién avisar; ningún dato real | Revisión |

Verify: Una persona sigue la guía en `preview` sin ayuda y deja el juego cerrado y abierto de nuevo; `SECURITY.md` dice cómo avisar en privado.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-revision-de-seguridad/epic-revision-de-seguridad.md, section Requirements
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-15, AD-16 y Structural seed and operations)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md (AD-31)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md (AD-83)

## Notes

- El correo de aviso de `production` y la consulta diaria de salud son de la 1.6 (E01-REQ-78): aquí se decide qué más debe avisar.
- `SECURITY.md` va en la raíz del repositorio, donde GitHub lo busca.
