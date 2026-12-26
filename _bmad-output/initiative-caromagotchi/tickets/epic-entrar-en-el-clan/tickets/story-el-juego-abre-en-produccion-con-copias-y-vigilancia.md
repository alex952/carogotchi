---
id: 6
type: story
title: "El juego abre en producción con copias y vigilancia"
parent: epic-entrar-en-el-clan
covers: ["E01-REQ-76", "E01-REQ-77", "E01-REQ-78", "E01-REQ-79", "E01-REQ-80", "E01-REQ-81", "E01-REQ-115"]
okrs: [OKR-5]
invariants: [INV-6]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml"]
after: [3]
refined: true
hitl: true
risk: high
---

# El juego abre en producción con copias y vigilancia

## Description

Fusionar en `main` despliega producción en la Unión Europea, el fallo de salud avisa, hay copia cifrada semanal ensayada y el coste se comprueba. Una persona configura producción, la clave de copia y restaura una copia.

**Riesgo alto:** es acceso, sesión y permisos sobre datos de menores del clan.

## Requirements

- **E01-REQ-76 – Producción:** WHEN un cambio se fusiona en `main`, la integración continua deberá migrar, desplegar `production` (D1 en jurisdicción `eu`) y comprobar `GET /api/health`.
- **E01-REQ-77 – Errores de la web:** WHEN la web captura un error con sesión abierta, la web deberá enviar a `POST /api/client-errors` solo código, versión y ruta.
- **E01-REQ-78 (OKR-5) – Vigilancia diaria:** IF la consulta diaria de `GET /api/health` falla, THEN el flujo de GitHub deberá avisar por correo a quien mantiene el juego.
- **E01-REQ-79 – Copia semanal:** WHEN llega la ejecución semanal de madrugada, el flujo de copia deberá exportar D1, cifrarla con `age` y conservarla 90 días.
- **E01-REQ-80 – Limpieza:** WHEN se ejecuta el flujo semanal, el flujo deberá borrar las sesiones y los pases de dispositivo caducados.
- **E01-REQ-81 (OKR-5) – CPU dentro del plan:** WHEN el Clan usa las rutas de entrada en `production`, el Worker deberá mantener el percentil 95 de CPU en 5 ms o menos.
- **E01-REQ-115 – Restauración ensayada:** WHEN se prepara la apertura del juego, quien lo mantiene deberá restaurar una copia en D1 local comparando las filas por tabla.

## Invariants & Boundaries

- Binding invariants: `INV-6` (Datos personales mínimos)
- Must not change: El comportamiento ya entregado en `preview`; las migraciones solo añaden.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-76, 77 | Fusionar en `main`; provocar un error en la web | Producción migrada y `health` en verde; envío sin datos personales | CI y registros |
| E01-REQ-115, 78, 79, 80, 81 | Forzar fallo de salud; ejecutar el flujo semanal; restaurar la copia; medir CPU; leer la factura | Correo de aviso; copia cifrada restaurable con las mismas filas; caducados borrados; p95 de 5 ms o menos; factura de 0 € (OKR-5) | Ejecución manual de flujos y métricas |

Verify: En producción, `/api/health` responde tras fusionar en `main`, una copia se restaura en local con las mismas filas y la factura es 0 €.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/epic-entrar-en-el-clan.md, section Requirements
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (secciones «AD-16 – Datos personales mínimos también en registros», Structural seed and operations; AD-19, AD-21)

## Notes

- Comprobación adicional (riesgo alto): restaurar una copia en D1 local, comparar filas por tabla y borrar los datos antes de abrir el juego.
- Pasos de persona (`hitl`): D1 de `production` con jurisdicción `eu`, secretos de producción, clave `age` en el gestor de contraseñas, arranque del Clan, borrado de `OPERATOR_TOKEN`, ensayo de restauración y lectura de la factura.
- Parked: un dominio propio antes de abrir (columna de arquitectura, Open questions) lo decide el product owner; no cambia el código y cuenta para OKR-5.
