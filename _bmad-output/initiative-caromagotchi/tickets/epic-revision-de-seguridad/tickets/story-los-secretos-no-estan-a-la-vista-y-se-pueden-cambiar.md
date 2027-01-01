---
id: 6
type: story
title: "Los secretos no están a la vista y se pueden cambiar"
parent: epic-revision-de-seguridad
covers: ["E11-REQ-33", "E11-REQ-34", "E11-REQ-35", "E11-REQ-36", "E11-REQ-37", "E11-REQ-38"]
okrs: []
invariants: [INV-1, INV-6]
context: ["_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md"]
after: [1]
refined: false
hitl: true
risk: high
---

# Los secretos no están a la vista y se pueden cambiar

## Description

Se revisa cada hash, firma y número al azar, se ensaya cambiar `AUTH_PEPPER` y se buscan secretos en todo el historial y en los registros públicos. Una persona revoca lo que haga falta y confirma las alertas de GitHub.

El repositorio y los registros de CI son públicos, y un solo secreto protege PIN, códigos y cursor del Muro. Esta historia mira el código criptográfico, lo que se ha publicado alguna vez y qué pasa el día en que haya que cambiar ese secreto.

**Riesgo alto:** un secreto publicado no se puede despublicar: solo se puede cambiar.

**Sin refinar (`refined: false`):** se confirma al empezar, con el modelo de amenazas de la 11.1 y lo que E12 haya construido.

## Método y entrega

| Qué | Detalle |
| --- | --- |
| Estándares | Top 10 2021: A02. API 2023: API2 y API8. ASVS 5.0: V11, V13 y V14 |
| Se lee | `apps/api/src/features/clan/crypto.ts` y quien lo usa, `apps/api/src/platform/cloudflare/app-config.ts`, `apps/api/.dev.vars.example`, AD-27 de E01 y AD-111 de E08. |
| Se ejecuta | Un análisis de secretos sobre un clon espejo (`git clone --mirror`) hecho fuera de los worktrees; descarga y análisis de los registros de CI; ensayo del cambio de pepper sobre una D1 local con datos inventados. |
| Herramientas | gitleaks o equivalente con versión fijada y salida censurada, `gh run view --log` y Wrangler en local. |
| Se entrega | El inventario criptográfico y el procedimiento de cambio de `AUTH_PEPPER`, que recoge la guía de incidentes de la 11.12; el resultado del análisis, en el registro privado. |
| Nivel de agente | Opus para la criptografía y el procedimiento; Haiku para lanzar los análisis. |
| Solo una persona | Activar y leer las alertas de secretos de GitHub, revocar lo que aparezca y decidir si se pide al soporte de GitHub purgar referencias antiguas. |

## Requirements

- **E11-REQ-33 – Inventario criptográfico:** WHEN termina la historia, la revisión deberá tener una fila por cada hash, firma y token, incluidos los de las invitaciones de E12, con su algoritmo, su clave, su prefijo de separación, lo que protege y lo que ocurre si se filtra.
- **E11-REQ-34 – Azar y comparación:** El Sistema deberá generar todo token, código, sal y PIN temporal con el generador criptográfico de la plataforma y sin sesgo, y comparar en tiempo constante todo valor secreto o justificar por qué no hace falta.
- **E11-REQ-35 – Cambio de `AUTH_PEPPER`:** WHEN hay que cambiar `AUTH_PEPPER`, quien mantiene el juego deberá poder seguir un procedimiento escrito y ensayado que diga qué deja de valer, cómo vuelve a entrar cada Familia y cuánto se tarda.
- **E11-REQ-36 – Historial sin secretos:** La revisión deberá analizar todos los commits que se alcanzan desde cualquier referencia del repositorio remoto, incluidas las de pull requests cerradas, sin dejar ningún secreto válido ni dato personal sin resolver.
- **E11-REQ-37 – Registros públicos sin secretos:** La revisión deberá analizar los registros y artefactos de CI que GitHub conserva y la salida de despliegue sin dejar ningún secreto válido, dato personal ni dirección real sin resolver.
- **E11-REQ-38 – Revocar primero:** IF aparece un secreto real publicado, THEN una persona deberá revocarlo y sustituirlo antes de intentar borrarlo del historial.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-6` (Datos personales mínimos)
- Must not change: las reglas del juego, los contratos de la API y las pantallas, salvo lo que exija un arreglo; si un arreglo cambia una decisión de producto o de arquitectura, se escala. Ningún detalle de un hallazgo abierto entra en el repositorio, en una pull request ni en los registros de CI.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-33, 34 | Buscar todo uso de `crypto` y toda comparación con un secreto | Cada uso en el inventario; azar sin sesgo en 1 000 000 de muestras | Lectura y prueba |
| E11-REQ-35 | Cambiar el pepper en una D1 local con dos Familias | Se cumple lo que dice el procedimiento y todos vuelven a entrar | Ensayo cronometrado |
| E11-REQ-36, 37 | Analizar el clon espejo y los registros de CI, con un secreto falso de control | El de control aparece; ningún otro queda sin resolver | Herramienta y revisión |
| E11-REQ-38 | Leer la guía con un secreto inventado | El primer paso es revocar | Revisión |

Verify: El análisis del clon espejo completo no deja ningún secreto válido sin resolver y el cambio de `AUTH_PEPPER` está ensayado en local paso a paso.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-revision-de-seguridad/epic-revision-de-seguridad.md, section Requirements
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-12, AD-13, AD-14 y AD-15)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md (AD-27)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md (AD-111)

## Notes

- La salida del análisis puede contener secretos: va censurada y solo al registro privado, nunca a una pull request ni a un archivo de resultado.
- Comprobación adicional (riesgo alto): una segunda herramienta sobre el mismo clon.
