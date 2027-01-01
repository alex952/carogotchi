---
id: 2
type: story
title: "Nadie ve ni cambia lo que no le toca"
parent: epic-revision-de-seguridad
covers: ["E11-REQ-07", "E11-REQ-08", "E11-REQ-09", "E11-REQ-10", "E11-REQ-11", "E11-REQ-12", "E11-REQ-13"]
okrs: []
invariants: [INV-1, INV-2, INV-6, INV-7, INV-11]
context: ["_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md"]
after: [1]
refined: false
hitl: false
risk: high
---

# Nadie ve ni cambia lo que no le toca

## Description

Cada ruta se prueba con cada papel contra la tabla de política, también con ids ajenos, campos de más y Miembros retirados.

La autorización vive en un solo sitio y se deniega por defecto (AD-11). Esta historia comprueba que es cierto en todas las rutas a la vez: por función, por objeto y por campo. También en los enlaces de invitación y los códigos QR que añade E12.

**Riesgo alto:** un fallo aquí deja ver o cambiar datos de menores de otra Familia.

**Sin refinar (`refined: false`):** se confirma al empezar, con el modelo de amenazas de la 11.1 y lo que E12 haya construido.

## Método y entrega

| Qué | Detalle |
| --- | --- |
| Estándares | Top 10 2021: A01 y A04. API 2023: API1, API3, API5 y API9. ASVS 5.0: V8 y V4 |
| Se lee | `apps/api/src/http/policy.ts`, `routes.ts`, `pipeline.ts` y los archivos de rutas; las consultas públicas de `features/clan` y `features/care`; los `contract.yaml`. |
| Se ejecuta | Un guion contra la API local, con D1 recién creada y las Familias inventadas, que recorre la matriz de rutas por papeles y compara el JSON sin normalizar. |
| Herramientas | Vitest y el arnés de `apps/api/test/`; nada nuevo. |
| Se entrega | La matriz con lo esperado y lo observado en el registro privado; al cerrar, las pruebas que falten en `apps/api/test/`. |
| Nivel de agente | Opus para la revisión; Haiku para la matriz; Sonnet para las pruebas y los arreglos acotados. |
| Solo una persona | Nada. |

## Requirements

- **E11-REQ-07 – Ruta con política:** El Sistema deberá tener una acción de la tabla de política por cada ruta registrada y ninguna ruta que se sirva sin pasar por ella.
- **E11-REQ-08 – Matriz por papel:** WHEN se prueba cada ruta sin cookies, con pase, con PIN temporal, como Miembro, como Administrador de Familia, como Administrador del Clan, con la sesión de un retirado y como operador, el Sistema deberá responder en cada caso lo que dice la política.
- **E11-REQ-09 – Objeto ajeno:** IF una petición nombra el id de un Miembro, una Familia, un Carogotchi, un Huevo o un Objeto que no le corresponde, THEN el Sistema deberá responder según la política sin cambiar nada ni confirmar más de lo que la arquitectura acepta (INV-7, INV-11).
- **E11-REQ-10 – Campos de más:** IF una petición lleva campos que su contrato no declara, THEN el Sistema deberá rechazarla o ignorarlos sin ningún efecto.
- **E11-REQ-11 – Campos de la respuesta:** El Sistema deberá devolver a cada papel solo los campos de su contrato, y cada campo que hable de otra persona deberá tener su motivo escrito (INV-1, INV-6).
- **E11-REQ-12 – Ruta de operador:** IF una ruta de operador se llama sin el secreto configurado o con un token erróneo, THEN el Sistema deberá responder igual que a una ruta que no existe (AD-15).
- **E11-REQ-13 – Invitación con alcance:** WHEN se usa un enlace de invitación o un código QR de E12, el Sistema deberá permitir solo lo que esa invitación concede, en la Familia o el Clan para el que se creó, y solo a quien la política deje crearla o anularla (INV-1, INV-2, INV-11).

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-2` (Sin registro público), `INV-6` (Datos personales mínimos), `INV-7` (Cada uno cuida lo suyo), `INV-11` (Administración acotada)
- Must not change: las reglas del juego, los contratos de la API y las pantallas, salvo lo que exija un arreglo; si un arreglo cambia una decisión de producto o de arquitectura, se escala. Ningún detalle de un hallazgo abierto entra en el repositorio, en una pull request ni en los registros de CI.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-07, 08 | Recorrer todas las rutas con los ocho papeles | Ninguna celda sin probar; lo observado coincide con la política | Guion contra la API local |
| E11-REQ-09, 10 | Ids de otra Familia, de otro Miembro y de un retirado; campos de más en cada `POST` | La respuesta de la política; D1 sin cambios | Guion y comparación de filas |
| E11-REQ-11 | Comparar el JSON crudo de cada respuesta con su contrato | Ningún campo fuera del contrato; motivo escrito en los de otra persona | Guion y revisión |
| E11-REQ-12 | Llamar sin secreto, con token erróneo y a una ruta inventada | Las tres respuestas son iguales en código, cuerpo y cabeceras | Guion |
| E11-REQ-13 | Invitaciones de E12 creadas, usadas y anuladas por cada papel y en otra Familia | Lo que dice la política de E12; D1 sin cambios en lo rechazado | Guion contra la API local |

Verify: La matriz de rutas por papeles no tiene ninguna celda sin probar y toda diferencia con la política es un hallazgo con ficha.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-revision-de-seguridad/epic-revision-de-seguridad.md, section Requirements
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-4, AD-11, AD-12, AD-15 y AD-20)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md (AD-95)

## Notes

- Comprobación adicional (riesgo alto): retirar a mano una regla de la política en una copia local y ver que la matriz lo detecta.
