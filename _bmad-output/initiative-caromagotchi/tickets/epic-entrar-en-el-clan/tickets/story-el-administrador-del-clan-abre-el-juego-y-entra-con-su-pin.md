---
id: 5
type: story
title: "El Administrador del Clan abre el juego y entra con su PIN"
parent: epic-entrar-en-el-clan
covers: ["E01-REQ-07", "E01-REQ-08", "E01-REQ-09", "E01-REQ-10", "E01-REQ-11", "E01-REQ-14", "E01-REQ-16", "E01-REQ-19", "E01-REQ-20", "E01-REQ-21", "E01-REQ-22", "E01-REQ-23", "E01-REQ-24", "E01-REQ-26", "E01-REQ-27", "E01-REQ-35", "E01-REQ-39", "E01-REQ-41", "E01-REQ-83", "E01-REQ-88", "E01-REQ-89", "E01-REQ-90", "E01-REQ-91", "E01-REQ-93", "E01-REQ-94", "E01-REQ-95", "E01-REQ-96", "E01-REQ-98", "E01-REQ-99", "E01-REQ-139", "E01-REQ-142", "E01-REQ-144", "E01-REQ-145", "E01-REQ-151"]
okrs: []
invariants: [INV-1, INV-6, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml"]
after: [1]
refined: true
hitl: true
risk: high
---

# El Administrador del Clan abre el juego y entra con su PIN

## Description

El operador arranca el Clan y su Administrador entra desde el móvil con código, perfil y PIN en `preview`, con la sesión, el pase y la autorización en su sitio. Una persona pone los secretos.

**Riesgo alto:** es acceso, sesión y permisos sobre datos de menores del clan.

## Requirements

- **E01-REQ-07 – Arranque del Clan:** WHEN el operador llama a `POST /api/operator/bootstrap` con `OPERATOR_TOKEN` válido y no existe un Clan, el Sistema deberá crear el Clan, la primera Familia, su Código de Familia y el Administrador del Clan con PIN temporal.
- **E01-REQ-08 – Arranque repetido:** IF ya existe un Clan, THEN el Sistema deberá rechazar el arranque sin cambiar datos.
- **E01-REQ-09 – Operador sin secreto:** IF `OPERATOR_TOKEN` no está configurado, THEN el Sistema deberá responder 404 en toda ruta de operador.
- **E01-REQ-10 – Secreto erróneo:** IF una ruta de operador recibe un secreto distinto de `OPERATOR_TOKEN`, THEN el Sistema deberá denegar la operación sin cambiar datos.
- **E01-REQ-11 – Rescate del Administrador del Clan:** WHEN el operador llama a `POST /api/operator/reset-clan-admin` con un secreto válido, el Sistema deberá dar un PIN temporal nuevo al Administrador del Clan cerrando sus sesiones.
- **E01-REQ-14 – Petición sin sesión:** IF una petición sin sesión pide datos del Clan fuera de la lista de perfiles con pase vigente, THEN el Sistema deberá responder `unauthenticated`.
- **E01-REQ-16 – Origen ajeno:** IF un `POST` llega sin `Origin` o con un `Origin` distinto de `PUBLIC_ORIGIN`, THEN el Sistema deberá rechazarlo sin usar la cabecera `Host`.
- **E01-REQ-19 – Canje del código:** WHEN una persona presenta un Código de Familia vigente, sin importar mayúsculas, espacios ni guion, el Sistema deberá conceder un pase de dispositivo que caduca a los 180 días sin uso.
- **E01-REQ-20 – Lista de perfiles:** WHILE un dispositivo tiene un pase vigente, el Sistema deberá mostrar solo id, nombre visible y avatar de los Miembros activos de esa Familia a quien no tenga sesión.
- **E01-REQ-21 – Código no válido:** IF el código no existe o está anulado, THEN el Sistema deberá responder en ambos casos el mismo error `family_code_invalid`.
- **E01-REQ-22 – Código protegido:** El Sistema deberá guardar de cada Código de Familia (10 caracteres Base32 de Crockford) solo su HMAC.
- **E01-REQ-23 – PIN correcto:** WHEN un Miembro escribe su PIN correcto de 4 dígitos, el Sistema deberá abrir su sesión.
- **E01-REQ-24 – PIN temporal:** WHEN un Miembro entra con un PIN temporal, el Sistema deberá permitir solo elegir un PIN nuevo, escrito dos veces.
- **E01-REQ-26 – PIN no coincide:** IF las dos escrituras de un PIN nuevo difieren, THEN la web deberá mostrar «No son iguales» sin guardar el PIN.
- **E01-REQ-27 – PIN protegido:** El Sistema deberá guardar de cada PIN solo su HMAC con pepper y sal propia del Miembro.
- **E01-REQ-35 – Salir:** WHEN un Miembro toca «Salir», el Sistema deberá borrar la sesión y conservar el pase de dispositivo.
- **E01-REQ-39 – Base de la web:** La web deberá presentar las pantallas de entrada en español, pensadas para móvil en vertical.
- **E01-REQ-41 – Sin conexión:** IF no hay conexión, THEN la web deberá mostrar «No hay conexión» con las acciones desactivadas, sin fingir el éxito.
- **E01-REQ-83 – Fallos a cero:** WHEN un Miembro acierta su PIN, el Sistema deberá poner a cero su contador de fallos.
- **E01-REQ-88 – Cookies:** El Sistema deberá entregar la sesión y el pase de dispositivo en cookies `__Host-` con `HttpOnly`, `Secure` y `SameSite=Strict`.
- **E01-REQ-89 – Token protegido:** El Sistema deberá guardar de cada token de sesión solo su SHA-256.
- **E01-REQ-90 – Sin tokens en la web:** La web deberá funcionar sin guardar tokens en `localStorage`.
- **E01-REQ-91 – Rol y estado vigentes:** WHEN llega una petición con sesión, el Sistema deberá leer de D1 el rol y el estado del Miembro.
- **E01-REQ-93 – Prueba de todas las rutas:** WHEN se ejecutan las pruebas de API, una prueba deberá recorrer todas las rutas registradas sin sesión, con otro Miembro y con otra Familia.
- **E01-REQ-94 – Teclado de PIN:** La web deberá ofrecer un teclado propio de 4 dígitos que envía al cuarto, con «Borrar» visible y admisión del teclado físico.
- **E01-REQ-95 – Tokens visuales:** La web deberá usar los colores, tipografías y componentes de `DESIGN.md`.
- **E01-REQ-96 – Accesibilidad:** La web deberá cumplir el suelo de accesibilidad de `EXPERIENCE.md` (WCAG 2.2 AA).
- **E01-REQ-98 – Carga lenta:** IF la carga de una pantalla pasa de 10 segundos, THEN la web deberá ofrecer «Reintentar» junto a «Un momento…».
- **E01-REQ-99 – Error al actuar:** IF una acción falla en el servidor, THEN la web deberá mostrar «No ha podido ser» con «Reintentar».
- **E01-REQ-139 – Texto de código no válido:** IF `/api` responde `family_code_invalid`, THEN la web deberá mostrar «Ese código no vale. Pide otro.».
- **E01-REQ-142 – Entrada solo con pase:** IF llega un inicio de sesión sin un pase de dispositivo vigente, THEN el Sistema deberá rechazarlo y la web deberá volver a «Código de Familia».
- **E01-REQ-144 – Pepper fuera de los datos:** El Sistema deberá guardar `AUTH_PEPPER` solo en los secretos del Worker y en el gestor de contraseñas de quien mantiene el juego.
- **E01-REQ-145 – Comparación constante:** El Sistema deberá comparar el HMAC del PIN en tiempo constante.
- **E01-REQ-151 – Datos inventados en `preview`:** WHEN el operador ejecuta el comando de siembra tras arrancar el Clan en `preview`, el comando de siembra deberá cargar Familias y Miembros inventados.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-6` (Datos personales mínimos), `INV-10` (Estado compartido único)
- Must not change: Las reglas de portabilidad y las costuras de la historia 1.

## Tasks

- [ ] Antes de maquetar las pantallas de entrada, contrastar `_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html` con los textos actuales de `EXPERIENCE.md#state-patterns` para los estados de código no válido y de espera por fallos. Si difieren, manda la especificación. Contraste hecho el 2026-12-26:
  - Código no válido (`codigo-error`): coincide, «✕» y «Ese código no vale. Pide otro.».
  - Espera y bloqueo (`bloqueado`): difiere. El mockup usa un solo estado con «Descansa un rato o pide ayuda». Se construyen los textos de la especificación: «Prueba en 15 minutos», «Prueba en 60 minutos», «Prueba en 24 horas», «PIN bloqueado. Pide uno nuevo.» y «Pide ayuda a quien lleva el clan», con el teclado desactivado. Los pone en pantalla la historia 4.
  - El botón «No lo recuerdo» del mockup no está en la especificación: no se construye.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-07, 08, 09, 10, 11 | Arranque sin secreto, con secreto erróneo, correcto y repetido; rescate | 404, denegado, Clan creado, rechazado; PIN temporal nuevo y sesiones cerradas | Pruebas de API |
| E01-REQ-14, 16, 93 | Recorrer las rutas sin sesión, con otro actor, sin `Origin` y con `Origin` ajeno y `Host` propio (el operador envía `Origin`) | Rechazo sin cambios | Prueba de API con datos inventados |
| E01-REQ-139, 142, 19, 20, 21, 22 | Código válido en minúsculas sin guion; código inexistente y anulado (sembrado); Miembro no activo sembrado; pase de 181 días sin uso; entrada con pase anulado | Pase y lista con id, nombre y avatar; `family_code_invalid` con «Ese código no vale. Pide otro.»; el no activo no aparece; el pase caducado o anulado vuelve a «Código de Familia»; solo HMAC en D1 | Prueba de API y consulta a D1 |
| E01-REQ-144, 145, 23, 24, 26, 27, 83 | Contador sembrado distinto de cero; PIN temporal; dos escrituras distintas y una válida; inspeccionar D1, repositorio y código | Solo deja elegir PIN; «No son iguales»; entra con el contador a 0; D1 sin PIN ni pepper; comparación en tiempo constante | Pruebas de API y app en móvil |
| E01-REQ-35, 88, 89, 90, 91 | Entrar, inspeccionar cookies, D1 y almacenamiento; cambiar rol y estado en D1 con la sesión abierta; «Salir» | Cookies `__Host-`; solo hash; sin tokens en `localStorage`; la petición siguiente refleja el cambio; conserva el pase | Pruebas de API e inspección |
| E01-REQ-39, 41, 94, 95, 96, 98, 99 | Recorrido en móvil y teclado, sin red, con respuesta lenta y con error forzado | Pantallas de `EXPERIENCE.md`, sin regresión de la CSP ni de los registros de la historia 1 | Humo de Playwright e inspección |
| E01-REQ-151 | `preview` desplegado y migrado por la CI, Clan arrancado a mano y comando de siembra | La D1 de `preview` queda con datos inventados, ninguno real; la CI no arranca el Clan ni publica credenciales | Ejecución del comando de siembra y consulta a D1 |

Verify: En preview, tras el arranque, el Administrador del Clan canjea el código en un móvil, cambia su PIN temporal, sale y vuelve a entrar.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/epic-entrar-en-el-clan.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#colors
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#typography
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (secciones «AD-11 – Autorización en un solo sitio y denegada por defecto», «AD-12 – Código de Familia y pase de dispositivo», «AD-13 – PIN de 4 dígitos con bloqueo progresivo», «AD-14 – Sesiones opacas y dispositivo compartido», «AD-15 – Arranque y rescate por el operador», Consistency conventions, Contract index; AD-16, AD-22)

## Notes

- Comprobación adicional (riesgo alto): revisión de seguridad del diff de autenticación y sesión antes de fusionar.
- Pasos de persona (`hitl`): secreto `AUTH_PEPPER` en `preview` antes de abrir la pull request; `OPERATOR_TOKEN` solo durante el arranque del Clan, y borrarlo después; comando de siembra; prueba en un móvil y en Safari sobre `preview`.
- Assumption: en E01 la pantalla tras entrar es una Casa provisional con la cabecera; la barra de 5 pestañas llega con las épicas que la llenan.
- Assumption: hay 8 avatares predefinidos hechos con la paleta de DESIGN.md.
- La CI no arranca el Clan ni tiene el token de operador: solo despliega y migra la D1 recreada. El operador arranca el Clan a mano y después ejecuta el comando de siembra (E01-REQ-151). Producción se arranca también a mano (Decision en la épica).
- WebKit descarta las cookies `__Host-` sobre `http://localhost`: en local se prueba con Chromium o Firefox y Safari se comprueba en `preview`.
