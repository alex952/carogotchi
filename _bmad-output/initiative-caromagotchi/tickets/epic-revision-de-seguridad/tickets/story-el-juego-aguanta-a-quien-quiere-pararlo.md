---
id: 9
type: story
title: "El juego aguanta a quien quiere pararlo"
parent: epic-revision-de-seguridad
covers: ["E11-REQ-52", "E11-REQ-53", "E11-REQ-54", "E11-REQ-55", "E11-REQ-56", "E11-REQ-57", "E11-REQ-58"]
okrs: [OKR-5]
invariants: [INV-1, INV-2, INV-8]
context: ["_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md"]
after: [1, "1.9"]
refined: false
hitl: true
risk: high
---

# El juego aguanta a quien quiere pararlo

## Description

Se mide cuánto cuesta agotar el plan gratuito o llenar la base, desde fuera y desde dentro del clan.

El plan gratuito no genera facturas, pero se agota (AD-1, AD-116). Quien lo agote deja a todo el clan sin juego hasta las 00:00 UTC. Esta historia mide, en local, quién puede hacerlo y con cuánto esfuerzo.

**Riesgo alto:** una persona sola no debería poder dejar sin juego a los demás.

**Sin refinar (`refined: false`):** se confirma al empezar, con el modelo de amenazas de la 11.1 y lo que E12 haya construido.

## Método y entrega

| Qué | Detalle |
| --- | --- |
| Estándares | Top 10 2021: A04. API 2023: API4 y API6. ASVS 5.0: V2 y V4 |
| Se lee | Los límites de `apps/api/src/http/` y `packages/content/src/limits.json`, las consultas más caras de cada módulo, la limpieza semanal prevista en la 1.6, «Coste y capacidad» de la columna y AD-116. |
| Se ejecuta | Un guion de carga contra D1 local que cuenta filas leídas y escritas por ruta y extrapola. Nunca carga contra un entorno desplegado. |
| Herramientas | Vitest, las cifras de filas que da D1 y un guion propio. |
| Se entrega | La tabla de límites, la de coste por ruta y la de crecimiento por tabla. |
| Nivel de agente | Opus para el peor caso; Haiku para medir; Sonnet para los límites que falten. |
| Solo una persona | Nada: el tope del peor día ya está fijado (PQ-E11-6). Si no se cumple, lo decide el responsable de producto. |

## Requirements

- **E11-REQ-52 – Límite por ruta:** La revisión deberá dejar una tabla con cada ruta, su límite por cliente, por Miembro o por Día del Clan y, si no tiene, el motivo.
- **E11-REQ-53 – Coste sin sesión:** WHEN se llama a una ruta sin sesión, el Sistema deberá gastar como mucho las filas y la CPU que la revisión fije como aceptables, medidas en local por petición.
- **E11-REQ-54 (OKR-5) – Peor día:** WHEN un solo Miembro repite durante un día las peticiones más caras que su sesión permite, el Sistema deberá quedarse en la mitad de la cuota diaria del plan gratuito como máximo, con coste 0 € (PQ-E11-6).
- **E11-REQ-55 – Crecimiento acotado:** La revisión deberá dejar por cada tabla quién puede hacerla crecer, cuánto al día y qué la limpia, contra los 500 MB de D1.
- **E11-REQ-56 – Plan agotado:** IF se agota una cuota diaria, THEN el Sistema deberá volver solo cuando se renueve, sin lotes a medias ni datos incoherentes.
- **E11-REQ-57 – Altas y extracción:** La revisión deberá medir cuántos perfiles se pueden crear con un código válido y cuánto del clan puede extraer un Miembro de forma automática, con el resultado aceptado o limitado.
- **E11-REQ-58 – Invitaciones en masa:** La revisión deberá medir cuántas Familias, perfiles e invitaciones se pueden crear con una invitación de E12 reenviada fuera del clan, con el resultado aceptado o limitado.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-2` (Sin registro público), `INV-8` (Interacciones con límite)
- Must not change: las reglas del juego, los contratos de la API y las pantallas, salvo lo que exija un arreglo; si un arreglo cambia una decisión de producto o de arquitectura, se escala. Ningún detalle de un hallazgo abierto entra en el repositorio, en una pull request ni en los registros de CI.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-52, 53 | Llamar a cada ruta con una D1 del tamaño de un año y medir | Límite o motivo en todas; filas y CPU por petición anotadas | Guion en local |
| E11-REQ-54 | Repetir un día de las peticiones más caras de un Miembro | La mitad de la cuota diaria como máximo; 0 € (OKR-5) | Cálculo sobre medidas |
| E11-REQ-55, 57 | Crear perfiles hasta el tope y recorrer el clan con una sesión | Topes y volumen anotados; crecimiento por tabla y día | Guion en local |
| E11-REQ-56 | Hacer fallar D1 a mitad de cada tipo de lote | Ningún estado a medias; el juego sigue al volver | Pruebas de API con fallos inyectados |
| E11-REQ-58 | Usar y repetir una invitación de E12 desde muchos clientes | Topes anotados; ninguna alta por encima de lo que fija E12 | Guion en local |

Verify: Cada ruta tiene su límite o su motivo y el peor día de un solo Miembro está medido contra el plan gratuito.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-revision-de-seguridad/epic-revision-de-seguridad.md, section Requirements
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-1, AD-3, AD-6 y AD-13; Coste y capacidad)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md (AD-116)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md

## Notes

- Espera a la 1.9 porque acota las escrituras de la renovación de sesión (E01-REQ-176) y cambia las cifras.
- Las cuotas del plan se leen en la documentación vigente al empezar: las de la columna son de 2026.
- Comprobación adicional (riesgo alto): contrastar el coste de cinco rutas con el panel de `preview`, sin carga.
