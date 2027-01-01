---
id: 7
type: story
title: "Cada entorno enseña solo lo que debe"
parent: epic-revision-de-seguridad
covers: ["E11-REQ-39", "E11-REQ-40", "E11-REQ-41", "E11-REQ-42", "E11-REQ-43", "E11-REQ-44"]
okrs: []
invariants: [INV-1, INV-6]
context: ["_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md"]
after: [1]
refined: false
hitl: true
risk: high
---

# Cada entorno enseña solo lo que debe

## Description

Se contrasta la configuración de cada entorno con lo que de verdad responde en internet. Una persona revisa la cuenta de Cloudflare.

Un Worker bien escrito se puede publicar mal. Esta historia compara `wrangler.jsonc`, la cuenta de Cloudflare y las respuestas reales de `preview`, y deja escrita la configuración que `production` debe tener cuando la cree la 1.6.

**Riesgo alto:** quien controla la cuenta o una dirección olvidada se salta todo lo demás.

**Sin refinar (`refined: false`):** se confirma al empezar, con el modelo de amenazas de la 11.1 y lo que E12 haya construido.

## Método y entrega

| Qué | Detalle |
| --- | --- |
| Estándares | Top 10 2021: A05. API 2023: API8 y API9. ASVS 5.0: V12, V13 y V16 |
| Se lee | `apps/api/wrangler.jsonc`, `apps/web/vite.config.ts`, `apps/api/src/http/app.ts`, `.github/scripts/empty-d1.sh` y las secciones de despliegue de la columna. |
| Se ejecuta | Peticiones sueltas de solo lectura a `preview` (métodos, rutas inexistentes, errores, cabeceras y caché) y lectura de la configuración desplegada con Wrangler. |
| Herramientas | `curl`, Wrangler y el panel de Cloudflare. |
| Se entrega | La tabla de configuración por entorno y la lista de la cuenta, que la 11.14 lleva a la puerta de la 1.6. |
| Nivel de agente | Opus para el juicio; Haiku para las comprobaciones. |
| Solo una persona | Recorrer la lista de la cuenta en el panel de Cloudflare: un agente no entra en ella. |

## Requirements

- **E11-REQ-39 – Configuración con motivo:** La revisión deberá dejar una tabla con cada clave de `wrangler.jsonc` por entorno, su valor efectivo y su motivo, y la configuración que la historia 1.6 debe dar a `production`.
- **E11-REQ-40 – Direcciones esperadas:** El Sistema deberá responder solo en las direcciones públicas previstas para cada entorno, sin direcciones por versión.
- **E11-REQ-41 – Cuenta de Cloudflare:** WHEN se prepara la apertura, una persona deberá confirmar el segundo factor de cada acceso, quién es miembro de la cuenta, el alcance y la caducidad de cada token y quién puede desplegar, leer D1 y leer registros.
- **E11-REQ-42 – Errores sin detalles:** IF una petición falla, THEN el Sistema deberá responder con el envoltorio de error, sin pila, SQL, rutas de archivo ni versiones.
- **E11-REQ-43 – Métodos y caché:** IF una ruta recibe un método que no admite, THEN el Sistema deberá rechazarlo sin efectos, y toda respuesta de la API deberá impedir que se guarde en una caché compartida.
- **E11-REQ-44 – `preview` aislado:** El Sistema deberá tener en `preview` una base, unos secretos y un limitador propios, de modo que tomar `preview` no dé acceso a `production`.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-6` (Datos personales mínimos)
- Must not change: las reglas del juego, los contratos de la API y las pantallas, salvo lo que exija un arreglo; si un arreglo cambia una decisión de producto o de arquitectura, se escala. Ningún detalle de un hallazgo abierto entra en el repositorio, en una pull request ni en los registros de CI.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-39, 44 | Comparar `wrangler.jsonc` con lo desplegado | Cada clave con motivo; nada compartido entre entornos salvo la cuenta | Wrangler y revisión |
| E11-REQ-40, 42, 43 | Direcciones por versión, métodos no admitidos, rutas inexistentes y errores provocados | Solo responden las previstas; envoltorio de error; `no-store` en la API | `curl` contra `preview` |
| E11-REQ-41 | Recorrer la lista de la cuenta | Cada punto confirmado con fecha | Una persona, en el panel |

Verify: Cada clave de configuración y cada dirección pública tienen un motivo y la lista de la cuenta de Cloudflare está firmada.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-revision-de-seguridad/epic-revision-de-seguridad.md, section Requirements
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-1, AD-15, AD-16 y AD-21; Structural seed and operations)
- decision – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md

## Notes

- Las direcciones reales no se escriben en ningún archivo: se leen de variables de la terminal, como en `docs/process/pasos-humanos.md`.
- La 1.6 crea `production` después de esta historia: su propio cambio se revisa con esta tabla antes de abrir (puerta de la 11.14).
- Comprobación adicional (riesgo alto): una segunda persona con acceso repite la lista de la cuenta, si la hay.
