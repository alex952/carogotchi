---
id: 1
type: story
title: "Se sabe qué proteger, de quién y en qué orden"
parent: epic-revision-de-seguridad
covers: ["E11-REQ-01", "E11-REQ-02", "E11-REQ-03", "E11-REQ-04", "E11-REQ-05", "E11-REQ-06"]
okrs: []
invariants: [INV-1, INV-6]
context: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md"]
after: ["9.2"]
refined: false
hitl: true
risk: high
---

# Se sabe qué proteger, de quién y en qué orden

## Description

Un modelo de amenazas del sistema entero dice qué se protege, de quién y por dónde, y ordena el resto de la épica. Una persona confirma las prioridades y crea el registro privado de hallazgos.

Las revisiones hechas hasta ahora miraron el cambio de cada historia. Esta mira el sistema completo por primera vez: la web, el Worker, D1, GitHub, Cloudflare y las personas. Su resultado decide en qué orden y con qué profundidad trabajan las demás historias.

**Riesgo alto:** un actor o una frontera olvidados aquí no los mira ninguna otra historia.

**Sin refinar (`refined: false`):** se confirma al empezar, con el modelo de amenazas de la 11.1 y lo que E12 haya construido.

## Método y entrega

| Qué | Detalle |
| --- | --- |
| Estándares | Top 10 2021: A04. API 2023: API9. ASVS 5.0: V15 y el reparto de todos los capítulos |
| Se lee | PRD (Invariants), columna de arquitectura, los diseños de cada épica con su sección de amenazas, `contract.yaml` de cada épica, `apps/api/src/http/`, `apps/api/src/platform/`, `.github/workflows/`, `docs/process/pasos-humanos.md` y las notas aceptadas de `apps/api/test/CONTRACTS-*.md`. |
| Se ejecuta | Un inventario de rutas, tablas, secretos, entornos y cuentas sacado del código, no de los documentos. No se ataca nada. |
| Herramientas | STRIDE por frontera; ninguna herramienta nueva. |
| Se entrega | `docs/security/modelo-de-amenazas.md` y `docs/security/cobertura.md`, sin debilidades abiertas; el registro privado, con su plantilla. |
| Nivel de agente | Opus para el modelo; Haiku para los inventarios. |
| Solo una persona | Dar la ruta del registro privado, confirmar las prioridades y responder las preguntas de la épica. |

## Requirements

- **E11-REQ-01 – Modelo del sistema:** WHEN termina la historia, la revisión deberá dejar en `docs/security/modelo-de-amenazas.md` los activos, los actores, las fronteras de confianza con un diagrama y, por cada frontera, las seis categorías STRIDE con su defensa o «no aplica» con el motivo.
- **E11-REQ-02 – Actores mínimos:** La revisión deberá incluir como actores a un niño curioso, un hermano en una tableta compartida, un familiar que ya no es del clan, una persona ajena con el repositorio público, un Miembro malicioso, quien encuentra un enlace de invitación que no era para él, un administrador que abusa de su cargo y quien consiga una cuenta de GitHub o de Cloudflare.
- **E11-REQ-03 – Orden de la revisión:** WHEN el modelo está completo, la revisión deberá dar a cada amenaza una probabilidad, un impacto y la historia de E11 que la comprueba, y ajustar con ello el orden de las entradas que aún no han empezado.
- **E11-REQ-04 – Registro privado:** WHILE un hallazgo no tiene su arreglo fusionado, la revisión deberá guardar su detalle solo en el registro privado, fuera de todo repositorio, y nombrarlo en lo público solo por su id.
- **E11-REQ-05 – Ficha de hallazgo:** WHEN se confirma un hallazgo, la revisión deberá anotarlo en el registro privado con id `H-11.n-NN`, severidad, `archivo:línea`, escenario, evidencia que otra persona pueda repetir, estándar y estado.
- **E11-REQ-06 – Cobertura de estándares:** La revisión deberá mantener en `docs/security/cobertura.md` una fila por cada punto de OWASP Top 10 2021, de OWASP API Security Top 10 2023 y de ASVS de nivel 1 y 2, con la historia que lo comprueba o «no aplica» con el motivo.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-6` (Datos personales mínimos)
- Must not change: las reglas del juego, los contratos de la API y las pantallas, salvo lo que exija un arreglo; si un arreglo cambia una decisión de producto o de arquitectura, se escala. Ningún detalle de un hallazgo abierto entra en el repositorio, en una pull request ni en los registros de CI.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-01, 02, 03 | Leer el modelo junto al inventario de rutas, tablas, secretos y cuentas | Ningún elemento del inventario queda fuera; cada frontera tiene seis filas; cada amenaza tiene historia | Revisión por un agente distinto |
| E11-REQ-04, 05 | Crear una ficha de prueba inventada | Está en el registro privado y `git status` no muestra nada en ningún worktree | Comprobación en la terminal |
| E11-REQ-06 | Contar las filas de la cobertura contra los tres estándares | Ningún punto sin historia ni motivo | Comprobación por guion |

Verify: Cada frontera de confianza tiene sus seis filas STRIDE, cada amenaza nombra la historia que la comprueba y el registro privado existe fuera de todo repositorio.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-revision-de-seguridad/epic-revision-de-seguridad.md, section Requirements
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Invariants
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-11 a AD-16, AD-18, AD-21 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md, section Amenazas
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md (AD-80 a AD-87)
- decision – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md

## Notes

- Unknown: ¿Está construida E12? Esta línea y la clave `unknown` de la entrada se quitan al enlazar su última historia en `after`.
- Si hay una edición de OWASP Top 10 posterior a la de 2021, esta historia lo anota y añade a la cobertura lo que cambie.
- Comprobación adicional (riesgo alto): un segundo agente Opus, sin leer el modelo, enumera amenazas desde el código; las que falten se añaden.
