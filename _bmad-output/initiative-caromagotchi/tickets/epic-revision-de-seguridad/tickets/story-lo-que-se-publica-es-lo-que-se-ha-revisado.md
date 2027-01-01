---
id: 8
type: story
title: "Lo que se publica es lo que se ha revisado"
parent: epic-revision-de-seguridad
covers: ["E11-REQ-45", "E11-REQ-46", "E11-REQ-47", "E11-REQ-48", "E11-REQ-49", "E11-REQ-50", "E11-REQ-51"]
okrs: []
invariants: [INV-1]
context: ["_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md"]
after: [1]
refined: false
hitl: true
risk: high
---

# Lo que se publica es lo que se ha revisado

## Description

Se revisan las dependencias, los flujos de GitHub y quién puede hacer que algo se despliegue desde un repositorio público. Una persona comprueba los ajustes del repositorio.

Cualquiera puede abrir una pull request en un repositorio público, y una dependencia comprometida entra con los mismos permisos que el código propio. Esta historia mira todo lo que hay entre un commit y el Worker publicado.

**Riesgo alto:** un fallo aquí publica código ajeno en los móviles de todo el clan.

**Sin refinar (`refined: false`):** se confirma al empezar, con el modelo de amenazas de la 11.1 y lo que E12 haya construido.

## Método y entrega

| Qué | Detalle |
| --- | --- |
| Estándares | Top 10 2021: A06 y A08. API 2023: API10. ASVS 5.0: V13 y V15 |
| Se lee | `package.json` de cada paquete, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `.github/workflows/`, `.github/scripts/` y los guiones que se ejecutan al compilar. |
| Se ejecuta | Auditoría del archivo de bloqueo, análisis estático de los flujos, pull request inocua desde un fork propio y dos compilaciones en limpio comparadas. |
| Herramientas | `pnpm audit`, osv-scanner y zizmor o equivalentes, con versión fijada y fuera del repositorio; `gh`. |
| Se entrega | La tabla de dependencias con guiones, la de acciones y la comprobación automática de dependencias que se queda en la CI. |
| Nivel de agente | Opus para los flujos; Haiku para la auditoría; Sonnet para los arreglos. |
| Solo una persona | Revisar los ajustes de GitHub y abrir la pull request de prueba desde un fork. |

## Requirements

- **E11-REQ-45 – Dependencias sin avisos:** La revisión deberá contrastar todo el archivo de bloqueo con las bases públicas de avisos, y cada aviso alto o crítico deberá acabar actualizado o con la prueba de que no afecta.
- **E11-REQ-46 – Origen e instalación:** El Sistema deberá instalar solo versiones fijadas con su huella desde el registro previsto, y cada paquete con permiso para ejecutar guiones al instalarse deberá tener su motivo escrito.
- **E11-REQ-47 – Acciones de terceros:** La revisión deberá dejar por cada acción de GitHub su origen, la forma en que se fija su versión, los permisos que recibe y el motivo, según la guía de seguridad de GitHub Actions.
- **E11-REQ-48 – Pull request de un fork:** IF una pull request viene de un fork, THEN la integración continua deberá ejecutarla sin secretos, sin permiso de escritura, sin desplegar y sin dejar cachés que use después un flujo con permisos.
- **E11-REQ-49 – Permisos mínimos:** La integración continua deberá dar a cada trabajo solo los permisos y secretos que usa, sin ejecutar como orden ningún texto que venga de una pull request.
- **E11-REQ-50 – Ajustes del repositorio:** WHEN se prepara la apertura, una persona deberá confirmar la protección de `main`, quién puede aprobar, fusionar y lanzar flujos a mano, y la política de aprobación de flujos de forks.
- **E11-REQ-51 – Salida repetible:** WHEN se compila dos veces el mismo commit en limpio, la compilación deberá producir los mismos archivos o la revisión deberá explicar cada diferencia.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan)
- Must not change: las reglas del juego, los contratos de la API y las pantallas, salvo lo que exija un arreglo; si un arreglo cambia una decisión de producto o de arquitectura, se escala. Ningún detalle de un hallazgo abierto entra en el repositorio, en una pull request ni en los registros de CI.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-45, 46 | Auditar el archivo de bloqueo e instalar en limpio | Ningún aviso alto sin resolver; guiones solo donde hay motivo | `pnpm audit`, osv-scanner y lectura |
| E11-REQ-47, 49 | Analizar los flujos | Cada acción y cada permiso con motivo; ningún texto ajeno en una orden | zizmor y lectura |
| E11-REQ-48 | Abrir una pull request inocua desde un fork | Sin secretos, sin escritura y sin despliegue | Registro de la ejecución |
| E11-REQ-50 | Recorrer la lista de ajustes | Cada punto confirmado con fecha | Una persona, en GitHub |
| E11-REQ-51 | Compilar dos veces el mismo commit | Mismas huellas o diferencias explicadas | Guion |

Verify: Ningún aviso alto de dependencias queda sin resolver y una pull request de un fork de prueba no lee secretos ni despliega.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-revision-de-seguridad/epic-revision-de-seguridad.md, section Requirements
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-19 y Structural seed and operations; A-ARQ-2)
- decision – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md

## Notes

- La pull request de prueba no explica qué comprueba: su texto es público.
- Abrir una pull request desde este repositorio vacía `preview`; desde un fork, el trabajo de despliegue no debe ejecutarse.
- Comprobación adicional (riesgo alto): un segundo agente lee los flujos sin conocer el resultado de la herramienta.
