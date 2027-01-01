---
id: 13
type: story
title: "El juego se ataca en `preview` antes de que lo haga otro"
parent: epic-revision-de-seguridad
covers: ["E11-REQ-77", "E11-REQ-78", "E11-REQ-79", "E11-REQ-80", "E11-REQ-81", "E11-REQ-82"]
okrs: []
invariants: [INV-1, INV-2, INV-6, INV-7, INV-8, INV-11]
context: ["_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml"]
after: [2, 3, 4, 5, 7, 9, 11]
refined: false
hitl: true
risk: high
---

# El juego se ataca en `preview` antes de que lo haga otro

## Description

Un escaneo, una prueba aleatoria de cada ruta y una intrusión a mano contra `preview`, con datos inventados. Una persona autoriza la ventana y prepara el entorno.

Las historias anteriores leen el código sabiendo cómo está hecho. Esta ataca lo desplegado desde fuera y desde dentro, como lo haría una persona ajena o un Miembro.

**Riesgo alto:** es la única que comprueba el conjunto desplegado.

**Sin refinar (`refined: false`):** se confirma al empezar, con el modelo de amenazas de la 11.1 y lo que E12 haya construido.

## Método y entrega

| Qué | Detalle |
| --- | --- |
| Estándares | Todo lo anterior, comprobado desde fuera. API 2023: API1 a API9. ASVS 5.0: verificación de nivel 2 en lo que se puede probar sin código |
| Se lee | El modelo de amenazas, el registro privado y los `contract.yaml`. |
| Se ejecuta | Entradas aleatorias primero en local y después, con poco volumen, en `preview`; escaneo sin sesión y con sesión; intrusión a mano. Sin pruebas de carga ni de denegación de servicio. |
| Herramientas | OWASP ZAP o equivalente con versión fijada, un generador de entradas desde los esquemas Zod, `curl` y Playwright. |
| Se entrega | El informe de la prueba en el registro privado; el generador de entradas se queda como prueba de `apps/api/test/`. |
| Nivel de agente | Opus para la intrusión; Sonnet para el generador; Haiku para clasificar alertas repetidas. |
| Solo una persona | Autorizar la ventana, arrancar el Clan inventado de `preview`, no subir nada al repositorio mientras dura y limpiar al acabar. |

## Requirements

- **E11-REQ-77 – Autorización:** WHEN va a empezar la prueba, una persona deberá autorizar por escrito la ventana, el objetivo y el volumen tras leer la política vigente de Cloudflare sobre pruebas en recursos propios.
- **E11-REQ-78 – Solo `preview`:** IF el objetivo no es la API local o la dirección de `preview` dada para la ventana, THEN los guiones de la prueba deberán negarse a empezar.
- **E11-REQ-79 – Escaneo:** WHEN se escanea `preview` sin sesión y con una sesión de cada papel, la revisión deberá clasificar cada alerta como hallazgo con ficha o falso positivo con motivo.
- **E11-REQ-80 – Entradas aleatorias:** WHEN cada ruta recibe entradas aleatorias generadas desde su esquema, válidas e inválidas, el Sistema deberá responder siempre con una respuesta de su contrato y nunca con un error interno.
- **E11-REQ-81 – Intrusión a mano:** La revisión deberá intentar cada recorrido de ataque que el modelo marque como alto, también los que empiezan en un enlace o un código QR de invitación de E12, encadenando lo encontrado en las historias anteriores, y anotar hasta dónde llegó.
- **E11-REQ-82 – Limpieza:** WHEN termina la ventana, una persona deberá borrar el secreto de operador y vaciar `preview`, y la revisión deberá confirmar que no queda nada de la prueba.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-2` (Sin registro público), `INV-6` (Datos personales mínimos), `INV-7` (Cada uno cuida lo suyo), `INV-8` (Interacciones con límite), `INV-11` (Administración acotada)
- Must not change: las reglas del juego, los contratos de la API y las pantallas, salvo lo que exija un arreglo; si un arreglo cambia una decisión de producto o de arquitectura, se escala. Ningún detalle de un hallazgo abierto entra en el repositorio, en una pull request ni en los registros de CI.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-77, 78 | Lanzar los guiones sin autorización y con otra dirección | No envían ninguna petición | Terminal |
| E11-REQ-79, 81 | Escaneo y recorridos de ataque | Cada alerta y cada recorrido, con su resultado | Herramienta y revisión |
| E11-REQ-80 | Al menos 1 000 entradas por ruta en local y una muestra en `preview` | Ningún `internal`; toda respuesta cumple su contrato | Generador |
| E11-REQ-82 | Mirar los secretos y la base de `preview` al acabar | Sin `OPERATOR_TOKEN` y sin filas de la prueba | Wrangler |

Verify: Cada ruta ha recibido entradas aleatorias sin un error interno, el escaneo está clasificado y los recorridos de ataque del modelo se han intentado.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-revision-de-seguridad/epic-revision-de-seguridad.md, section Requirements
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-11 a AD-16)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml
- process – docs/process/pasos-humanos.md, section Historia 1.5

## Notes

- Abrir o actualizar una pull request vacía y redespliega `preview`: durante la ventana nadie sube nada.
- Decision: 2027-01-01 – decidido por el responsable de producto: no hay prueba externa hecha por personas (PQ-E11-1). Esta prueba la hacen agentes, con los guiones primero en local y el ataque solo contra `preview`.
- Comprobación adicional (riesgo alto): un segundo agente Opus repite la intrusión sin leer el registro privado.
