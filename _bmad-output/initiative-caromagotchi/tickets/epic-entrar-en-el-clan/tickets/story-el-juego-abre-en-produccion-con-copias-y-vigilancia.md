---
id: 6
type: story
title: "El juego abre en producción con copias y vigilancia"
parent: epic-entrar-en-el-clan
covers: ["E01-REQ-76", "E01-REQ-77", "E01-REQ-78", "E01-REQ-79", "E01-REQ-80", "E01-REQ-81", "E01-REQ-115"]
okrs: [OKR-5]
invariants: [INV-6]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml"]
after: [9, "11.14"]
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
- Limpieza de recibos: el archivo SQL del flujo semanal debe borrar también los recibos de más de 7 días (`command_receipts`, tabla de E02, que guarda los nombres que los niños dan a sus Carogotchis), con la sentencia del diseño de E02: `DELETE FROM command_receipts WHERE created_at <= :now - 604800000;`. Una prueba debe comprobar que el archivo de limpieza real, el que ejecuta el flujo, la contiene. Si la tabla aún no existe al construir esta historia, la sentencia la añade la historia de E02 que la cree.
- Limpieza de invitaciones (E12): el mismo archivo SQL debe borrar las terminadas hace más de 30 días, con la sentencia de «Vida de una invitación» de `arch-epic-invitar-con-qr.md`.
- Decision: 2027-01-01 – decidido por el responsable de producto (PQ-E11-7): no hay un proceso especial para borrar los datos de un niño, porque el único dato personal es el nombre, que puede ser inventado. La 11.10 comprueba que es cierto. El registro de Actividad solo añade filas; guarda ids y no nombres, pero impide borrar la fila del Miembro. Las copias semanales conservan los datos anteriores hasta que caducan.
- Open question (responsable de producto): el destino de la copia semanal sigue sin decidir porque el repositorio es público (paso 11 de la historia 1.2 en `docs/process/pasos-humanos.md`).
- Condiciones de salida que deja E03: los PNG de `/sprites/` se guardan un día y, durante un despliegue, una hoja equivocada puede quedar guardada bajo su `?v=`; antes de abrir, valorar el hash en el nombre del archivo o un `max-age` más corto. La prueba de `Cache-Control` solo corre contra la salida compilada (`pnpm e2e:preview`), no en la CI de la pull request: pasarla antes de publicar.
- Parked: un dominio propio antes de abrir (columna de arquitectura, Open questions) lo decide el product owner; no cambia el código y cuenta para OKR-5.
- El flujo de `production` pasa la variable del repositorio `SW_DISABLED` a su paso de compilación, como el de `preview` desde la 9.2 (E09-REQ-44, D-E09-16): sin ella no se puede retirar un service worker defectuoso de los móviles.
- Lista de publicación que deja la 9.2, porque `pnpm e2e:all` corre contra el servidor de desarrollo y se salta casi todas las pruebas del service worker. En el commit que se publica: 1) `E2E_TARGET=preview pnpm --filter @caromagotchi/e2e exec playwright test specs/service-worker.spec.ts`, o el flujo de CI a mano con `full`; 2) `SW_DISABLED` conectada a la compilación de `production`; 3) en un móvil real, un ensayo de actualización y otro de apagado y vuelta; 4) las cabeceras de `/sw.js` en el borde; 5) una actualización y una vuelta atrás entre dos despliegues reales, con el juego abierto en Android y en iPhone. Los pasos de persona están en `docs/process/pasos-humanos.md`, Épica E09.
- Decision: 2027-01-01 – decidido por el responsable de producto: esta historia va después de E12 y de E11, la revisión de seguridad en profundidad, y espera a la 11.14.
- Puerta de seguridad: la 11.14 añade aquí la lista que hay que pasar antes de abrir `production` (E11-REQ-86 y E11-REQ-87). IF queda un hallazgo crítico o alto sin cerrar, THEN no se abre. La lista incluye revisar el propio cambio de esta historia (entorno `production`, flujos, copias y errores de la web), que E11 no puede ver porque se construye después.
- La 11.7 deja la configuración que debe tener `production`, la 11.10 comprueba que no hay más dato personal que el nombre y dice quién puede leer las copias, y la 11.12 dice qué más debe avisar.
