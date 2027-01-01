---
id: 4
type: story
title: "Ningún texto que entra se convierte en código"
parent: epic-revision-de-seguridad
covers: ["E11-REQ-21", "E11-REQ-22", "E11-REQ-23", "E11-REQ-24", "E11-REQ-25"]
okrs: []
invariants: [INV-4, INV-6]
context: ["_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md"]
after: [1]
refined: false
hitl: false
risk: medium
---

# Ningún texto que entra se convierte en código

## Description

Se sigue cada dato que entra hasta D1, el registro y la pantalla para comprobar que siempre se trata como dato.

Casi todo lo que entra está cerrado por esquema; lo único que escriben las personas son nombres (INV-4). Esta historia sigue cada dato desde la petición hasta su último uso.

**Riesgo medio:** un fallo se ejecutaría en el navegador de otra persona o en la base común; el texto libre es poco y corto.

**Sin refinar (`refined: false`):** se confirma al empezar, con el modelo de amenazas de la 11.1 y lo que E12 haya construido.

## Método y entrega

| Qué | Detalle |
| --- | --- |
| Estándares | Top 10 2021: A03 y A10. API 2023: API7, API8 y API10. ASVS 5.0: V1, V2 y V5 |
| Se lee | `apps/api/src/store/`, `apps/api/src/platform/cloudflare/d1-store.ts`, todo SQL de `features/`, `packages/contracts/src/`, los guiones de `.github/scripts/` y `apps/web/scripts/`, y los componentes que pintan nombres o sprites. |
| Se ejecuta | Una búsqueda de SQL compuesto, de HTML crudo, de `eval` y de expresiones regulares; una lista de nombres hostiles por la API local y por las pantallas. |
| Herramientas | Semgrep con reglas públicas de TypeScript y un comprobador de expresiones regulares, lanzados fuera del repositorio; Playwright. |
| Se entrega | La tabla de entradas con su validación y su último uso; la lista de nombres hostiles como prueba. |
| Nivel de agente | Opus para seguir los datos; Haiku para las búsquedas; Sonnet para las pruebas. |
| Solo una persona | Nada. |

## Requirements

- **E11-REQ-21 – SQL con valores enlazados:** El Sistema deberá pasar a D1 todo valor de fuera como parámetro enlazado, y todo fragmento de SQL compuesto deberá salir de constantes del código.
- **E11-REQ-22 – Validar en la frontera:** WHEN llega una petición, el Sistema deberá validar con un esquema o un análisis cerrado el cuerpo, los parámetros, la consulta, las cookies y las cabeceras que usa, antes de usarlos.
- **E11-REQ-23 – Nombres hostiles:** WHEN un nombre de Miembro, Carogotchi, Familia o Clan contiene marcas, entidades, caracteres de dirección, invisibles o combinados, el Sistema deberá rechazarlo o pintarlo como texto en todas las pantallas, también en los textos `aria` y en los títulos.
- **E11-REQ-24 – Entradas costosas:** IF un cuerpo es mayor o más profundo de lo previsto, o un texto busca el peor caso de una expresión regular, THEN el Sistema deberá rechazarlo dentro del presupuesto de CPU de la petición.
- **E11-REQ-25 – Sin salidas ni ejecución:** El Sistema deberá no hacer peticiones a direcciones que vengan de fuera, no evaluar texto como código, no formar cabeceras ni rutas de archivo con texto de una persona y no mezclar claves ajenas en objetos propios.

## Invariants & Boundaries

- Binding invariants: `INV-4` (Sin texto libre entre Miembros), `INV-6` (Datos personales mínimos)
- Must not change: las reglas del juego, los contratos de la API y las pantallas, salvo lo que exija un arreglo; si un arreglo cambia una decisión de producto o de arquitectura, se escala. Ningún detalle de un hallazgo abierto entra en el repositorio, en una pull request ni en los registros de CI.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-21, 25 | Buscar todo SQL, petición de salida, evaluación, cabecera y mezcla de objetos | Cada sitio en la tabla, con sus valores enlazados o constantes | Búsqueda y lectura |
| E11-REQ-22, 24 | Cada ruta con tipos cambiados, claves `__proto__`, cuerpos grandes y textos largos | `validation_failed` sin error interno y dentro del presupuesto de CPU | Guion contra la API local |
| E11-REQ-23 | La lista de nombres hostiles en todas las pantallas que pintan nombres | Rechazados o vistos como texto; ningún aviso de CSP | API y Playwright |

Verify: Cada entrada tiene su validación localizada, cada SQL sus valores enlazados y la lista de nombres hostiles se ve como texto en todas las pantallas.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-revision-de-seguridad/epic-revision-de-seguridad.md, section Requirements
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-4, AD-5, AD-16 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
