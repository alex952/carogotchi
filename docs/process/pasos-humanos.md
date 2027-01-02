# Pasos humanos

Cola única de los pasos que solo puede hacer una persona, según la sección «Pasos humanos» de `docs/process/epic-loop.md`.

**Historias `built` sin verificar en un móvil real: 20 (la 1.7, la 1.8, la 1.2, la 1.3, la 2.2, la 2.3, la 2.4, la 2.5, la 2.6, la 3.1, la 3.2, la 3.3, la 3.4, la 4.1, la 4.2, la 5.1, la 5.2, la 5.3, la 7.1 y la 7.2). El tope es 2.** La 1.7 pasó el 2026-12-27 una comprobación automática en `preview` y la 1.8 una comprobación por la API. El product owner autorizó al loop a seguir por encima del tope mientras está ausente; las comprobaciones en móvil quedan en esta lista. Las historias 1.1, 1.5 y 1.4 se verificaron en `preview` el 2026-12-26, incluida la entrada desde un móvil. Quedan abiertos los pasos marcados `pendiente` más abajo.

**Aviso: `preview` solo lleva datos inventados.** No dejar que personas reales la usen: las familias esperan al entorno `production` (historia 1.6).

Una historia está `built` cuando pasa la fase 6 del loop y `done` cuando además sus pasos humanos están hechos. Al llegar al tope, el loop se detiene y pide al product owner que complete esta lista antes de empezar otra historia.

Los comandos se ejecutan desde la raíz del repositorio. El estado de cada paso es `pendiente` o `hecho`.

## Historia 1.1 – La plataforma portable despliega en preview

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/tickets/story-la-plataforma-portable-despliega-en-preview-result.md`.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Crear la cuenta de Cloudflare en Workers Free con segundo factor, dar acceso al product owner y registrar un subdominio `workers.dev` | Panel de Cloudflare | Todo lo demás de esta historia | hecho |
| 2. Iniciar sesión con Wrangler | `pnpm --filter @caromagotchi/api exec wrangler login` | Crear la base D1 | hecho |
| 3. Crear la D1 de `preview` y poner el id que imprime en `apps/api/wrangler.jsonc`, en lugar de `REPLACE_WITH_PREVIEW_D1_DATABASE_ID` | `pnpm --filter @caromagotchi/api exec wrangler d1 create caromagotchi-preview` | El job `preview`: sin el id, `.github/scripts/empty-d1.sh` rechaza `preview` y el despliegue se detiene. El cambio tiene que estar en la rama de la pull request | hecho |
| 4. Crear un token de API limitado a esta cuenta con `Workers Scripts: Edit` y `D1: Edit` | Panel de Cloudflare | El paso 5 | hecho |
| 5. Guardar el token como secreto del repositorio | `gh secret set CLOUDFLARE_API_TOKEN` | Vaciar, migrar y desplegar `preview` desde la CI | hecho |
| 6. Guardar el id de la cuenta como secreto del repositorio (lo muestra `pnpm --filter @caromagotchi/api exec wrangler whoami`) | `gh secret set CLOUDFLARE_ACCOUNT_ID` | Igual que el paso 5 | hecho |
| 7. Definir el origen de `preview`, sin barra final, con el subdominio del paso 1 | `gh variable set PREVIEW_ORIGIN --body "https://caromagotchi-preview.<subdomain>.workers.dev"` | El despliegue y la comprobación de salud de la CI | hecho |
| 8. **Antes de abrir o actualizar la pull request con la historia 1.5:** generar `AUTH_PEPPER` (64 caracteres hexadecimales), guardarlo en el gestor de contraseñas y definirlo como secreto de `preview`. Si Wrangler avisa de que el Worker no existe y pregunta si lo crea, responder que sí | `AUTH_PEPPER=$(openssl rand -hex 32)`, `printf %s "$AUTH_PEPPER" \| pbcopy` (para guardarlo) y `printf %s "$AUTH_PEPPER" \| pnpm --filter @caromagotchi/api exec wrangler secret put AUTH_PEPPER --env preview` | El despliegue de la CI: el Worker no arranca sin un `AUTH_PEPPER` válido | hecho |
| 9. Autorizar el commit, el push y la pull request (el commit de la historia ya existe en la rama `epic/e01-entrar-en-el-clan`) | GitHub. Abrir o actualizar la pull request vacía la D1 compartida de `preview` | La primera ejecución de la CI en GitHub y el primer despliegue | hecho |
| 10. Después de la ejecución, comprobar las URL de `preview`, la cabecera CSP y que Workers Logs no muestra registros de invocación | `curl -i "$PREVIEW_ORIGIN/"` y `curl -i "$PREVIEW_ORIGIN/api/health"` (con `PREVIEW_ORIGIN` definida en la terminal); panel de Cloudflare | Verificar en real los requisitos marcados `NOT VERIFIED` | pendiente |
| 11. Abrir una pull request con un test roto y confirmar que `preview` no se despliega | GitHub | Verificar E01-REQ-05 en real | pendiente |

## Historia 1.5 – El Administrador del Clan abre el juego y entra con su PIN

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/tickets/story-el-administrador-del-clan-abre-el-juego-y-entra-con-su-pin-result.md`.

`AUTH_PEPPER` es el paso 8 de la historia 1.1, porque va antes de la pull request. Los pasos siguientes van después de que el job `preview` de la pull request haya terminado (paso 9 de la historia 1.1), en la misma terminal y en este orden. Cada actualización de la pull request vacía la D1 de `preview`, así que hay que repetirlos. La CI no arranca el Clan ni siembra datos.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Generar `OPERATOR_TOKEN`, solo para esta operación (no se guarda) | `OPERATOR_TOKEN=$(openssl rand -hex 32)` | Los pasos 2 y 3 | hecho |
| 2. Definirlo como secreto de `preview` | `printf %s "$OPERATOR_TOKEN" \| pnpm --filter @caromagotchi/api exec wrangler secret put OPERATOR_TOKEN --env preview` | Las rutas de operador, que sin el secreto responden 404 | hecho |
| 3. Arrancar el Clan. Guardar `familyCode` y `temporaryPin`: solo se muestran una vez | El `curl` de debajo de la tabla | El Código de Familia y el PIN temporal del Administrador del Clan | hecho |
| 4. Cargar Familias y Miembros inventados (E01-REQ-151). Imprime sus códigos y PIN una sola vez. Si la terminal es nueva, recuperar antes `AUTH_PEPPER` del gestor de contraseñas | `AUTH_PEPPER="$AUTH_PEPPER" pnpm seed:invented --env preview --remote` | Probar con datos inventados | pendiente |
| 5. Borrar `OPERATOR_TOKEN` | `pnpm --filter @caromagotchi/api exec wrangler secret delete OPERATOR_TOKEN --env preview` | Cerrar las rutas de operador | hecho |
| 6. Repetir el `curl` del paso 3: tiene que responder 404 | El `curl` de debajo de la tabla | Comprobar que las rutas de operador están cerradas | hecho |
| 7. En un móvil, con Safari y con Chrome: escribir el código, elegir el perfil, escribir el PIN temporal, elegir otro, «Salir» y volver a entrar. Safari no se puede probar en local (WebKit descarta las cookies `__Host-` sobre `http://localhost`) | La URL de `preview` | La verificación real de la historia y de las cookies de sesión y de pase | hecho |
| 8. Revisión de seguridad del diff de autenticación y sesión antes de fusionar | La pull request en GitHub | La fusión en `main` | hecho |

`curl` de los pasos 3 y 6, con el subdominio `workers.dev` de la cuenta y sin barra final. `clanName` es el nombre del Clan que mostrará el juego (de 1 a 24 caracteres; el de abajo es inventado). Es obligatorio (E01-REQ-162 y E01-REQ-163).

```sh
PREVIEW_ORIGIN="https://caromagotchi-preview.<subdomain>.workers.dev"
curl --fail-with-body -X POST "$PREVIEW_ORIGIN/api/operator/bootstrap" \
  -H "Authorization: Bearer $OPERATOR_TOKEN" -H "Origin: $PREVIEW_ORIGIN" \
  -H 'Content-Type: application/json' \
  -d '{"clanName":"Los Olivos","familyName":"Olivo Uno","adminDisplayName":"Inventado","adminAvatarId":"avatar-1"}'
```

## Historia 1.4 – El PIN y la sesión resisten a quien no es su dueño

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/tickets/story-el-pin-y-la-sesion-resisten-a-quien-no-es-su-dueno-result.md`.

La comprobación del limitador se trasladó aquí desde la historia 1.1, porque solo se puede hacer cuando el limitador existe. Los pasos van en este orden y en la misma terminal. El push vacía la D1 de `preview`. En las URL, `<subdomain>` es el subdominio `workers.dev` de la cuenta y `<version-id>` son los 8 primeros caracteres del id de una versión.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. **Antes del push:** confirmar que una versión antigua responde en su propia URL, para que el paso 3 pruebe algo. Referencia tomada el 2026-12-26: la versión `bec9ba63` respondió 200 en `/api/health` en su URL de versión | El bloque A de debajo de la tabla | El paso 3 | hecho |
| 2. Hacer el push y leer el paso `Deploy` del job `preview`. Si Cloudflare rechaza el binding `ENTRY_LIMITER` (Rate Limiting) en Workers Free, **parar** y preguntar al product owner por E01-REQ-33 | GitHub Actions | El despliegue de la historia | hecho |
| 3. Unos minutos después del despliegue, repetir la URL de versión del paso 1: ya no debe responder `{"status":"ok"}`, y la dirección normal sí. Si aún responde, desactivarlo a mano (Workers & Pages, `caromagotchi-preview`, Settings, Domains & Routes, Version URLs, Disable) y repetir. Si ni así, nadie puede usar `preview`, porque la versión antigua no tiene esperas ni limitador y escribe en la misma base: parar y avisar al product owner. Comprobado el 2026-12-26: `bec9ba63`, `7e0f284b` y la versión más nueva responden 404 en su URL de versión, y la dirección normal 200 | El bloque A y el panel de Cloudflare | Cerrar el acceso a las versiones antiguas | hecho |
| 4. Arrancar de nuevo el Clan: pasos 1 a 3 de la historia 1.5 | Sección de la historia 1.5 | Los pasos 5 a 7 | hecho |
| 5. Comprobar el limitador: se esperan unas 60 respuestas 401 y después 429. La cuenta es aproximada. Medido el 2026-12-26: 90 seguidas, todas 401; después, 240 de 12 en 12 dieron 194 respuestas 401 y 46 respuestas 429, y 120 solo por IPv4 de 8 en 8 dieron 42 y 78, así que antes de rechazar deja pasar varias veces las 60 configuradas | El bloque B | E01-REQ-33 en real | hecho |
| 6. En un móvil, con Safari y con Chrome: elegir `1234` como PIN nuevo y verlo rechazado; fallar el PIN cinco veces y ver «Prueba en 15 minutos». Si el móvil comparte red con la terminal, esperar un minuto tras el paso 5 | La URL de `preview` | La verificación real de la historia | hecho |
| 7. Leer el registro de seguridad: solo ids, tipo e instante | `pnpm --filter @caromagotchi/api exec wrangler d1 execute DB --env preview --remote --command "SELECT * FROM security_events ORDER BY occurred_at"` | E01-REQ-75 en real | hecho |
| 8. Borrar el secreto de operador | `pnpm --filter @caromagotchi/api exec wrangler secret delete OPERATOR_TOKEN --env preview`, y comprobar el 404 como en el paso 6 de la historia 1.5 | Cerrar las rutas de operador | hecho |
| 9. Comprobar que el limitador no cuesta nada (OKR-5) | Panel de Cloudflare, facturación | Confirmar E01-REQ-33 sin coste | pendiente |

Bloque A, pasos 1 y 3. La lista muestra las 10 versiones más recientes; el paso `Deploy` de una ejecución anterior de la CI imprime también su «Current Version ID». Si en el paso 1 la versión antigua ya no responde `{"status":"ok"}`, anotarlo y seguir.

```sh
pnpm --filter @caromagotchi/api exec wrangler versions list --env preview
curl -i "https://<version-id>-caromagotchi-preview.<subdomain>.workers.dev/api/health"
curl -i "https://caromagotchi-preview.<subdomain>.workers.dev/api/health"   # la dirección normal
```

Bloque B, paso 5:

```sh
PREVIEW_ORIGIN="https://caromagotchi-preview.<subdomain>.workers.dev"
for i in $(seq 1 90); do
  curl -s -o /dev/null -w '%{http_code}\n' -X POST "$PREVIEW_ORIGIN/api/device-pass/redeem" \
    -H "Origin: $PREVIEW_ORIGIN" -H 'Content-Type: application/json' -d '{"code":"zzzzzzzzzz"}'
done | sort | uniq -c
```

## Historia 1.7 – Los avisos de entrada se entienden a la primera

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/tickets/story-los-avisos-de-entrada-se-entienden-a-la-primera-result.md`.

El 2026-12-27 la historia se verificó en `preview` con un navegador automático a tamaño de móvil, en Chromium y en WebKit (el motor de Safari): el PIN débil se rechaza a la primera con la pista a la vista, los dos avisos tras el tercer y el cuarto PIN erróneo salen sin que las teclas se muevan, la banda sin conexión sale con su icono y sin nada atenuado, y WebKit acepta las dos cookies `__Host-` y las conserva tras recargar y en una página nueva. Faltan un móvil real, el Safari real y el texto del sistema al máximo. Esas comprobaciones se hacen tras el despliegue de la historia 1.8, con los pasos 1 a 4 de su sección, porque el push vacía la D1 de `preview`. En el móvil se usan solo datos inventados.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Reconocer lo que revela `attemptsLeft`, o pedir otra respuesta. Recomendación del orquestador: aceptar | Las «Notes» de la épica E01 y el apartado «Residual risks» del archivo de resultado | Cerrar la decisión provisional | pendiente |
| 2. Hacer el push y esperar a que termine el job `preview` | GitHub Actions | El despliegue de la historia | hecho |
| 3. Arrancar de nuevo el Clan: pasos 1 a 3 de la historia 1.5 | Sección de la historia 1.5 | Los pasos 4 y 5 | hecho |
| 4. En un móvil, con Safari y con Chrome: entrar con el PIN temporal, escribir `1234` como PIN nuevo y ver «Muy fácil. Elige otro.» a la primera, con la pista a la vista. Elegir otro y «Salir». Fallar el PIN cuatro veces y leer «Te quedan 2 intentos» y «Te queda 1 intento». Activar el modo avión y ver la banda con su icono, sin nada atenuado | La URL de `preview` | La verificación real de la historia | pendiente. La comprobación automática pasó; falta el móvil real con Safari y Chrome |
| 5. Con el texto del sistema al máximo: entrar con el PIN elegido en el paso 4 (pone a cero los fallos), «Salir» y repetir las cuatro entradas erróneas. Las teclas del PIN no se mueven | La URL de `preview` | La verificación real con texto grande | pendiente. La comprobación automática no cubre el texto del sistema al máximo |
| 6. Borrar el secreto de operador | `pnpm --filter @caromagotchi/api exec wrangler secret delete OPERATOR_TOKEN --env preview`, y comprobar el 404 como en el paso 6 de la historia 1.5 | Cerrar las rutas de operador | hecho |

## Historia 1.8 – El Clan tiene el nombre que le pone quien lo instala

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/tickets/story-el-clan-tiene-el-nombre-que-le-pone-quien-lo-instala-result.md`.

Los pasos van en este orden y en la misma terminal. El nombre del Clan se ve en pantalla desde la historia 1.2.

Verificada en `preview` por la API, sin navegador: el arranque sin `clanName` responde 422 `validation_failed`; con un nombre con espacios de más responde 201 con el nombre normalizado; `/api/profiles` no lleva el nombre del Clan; la entrada y `/api/me` devuelven `clanName`; y la ruta de operador responde 404 tras borrar el token. Falta la comprobación en un móvil.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Hacer el push y esperar a que termine el job `preview`. El push vacía la D1 de `preview` | GitHub Actions | El despliegue de la historia | hecho |
| 2. Definir un `OPERATOR_TOKEN` temporal: pasos 1 y 2 de la historia 1.5 | `OPERATOR_TOKEN=$(openssl rand -hex 32)` y `printf %s "$OPERATOR_TOKEN" \| pnpm --filter @caromagotchi/api exec wrangler secret put OPERATOR_TOKEN --env preview` | El paso 3 | hecho |
| 3. Arrancar el Clan con un nombre inventado. Guardar `familyCode` y `temporaryPin`: solo se muestran una vez | El `curl` de la historia 1.5, con `clanName` «Los Olivos» y `familyName` «Olivo Uno» | E01-REQ-162 en real | hecho |
| 4. Cargar Familias y Miembros inventados. Recuperar antes `AUTH_PEPPER` del gestor de contraseñas | `AUTH_PEPPER="$AUTH_PEPPER" pnpm seed:invented --env preview --remote` | Probar con datos inventados | pendiente |
| 5. Borrar `OPERATOR_TOKEN` y repetir el `curl` del paso 3: tiene que responder 404 | `pnpm --filter @caromagotchi/api exec wrangler secret delete OPERATOR_TOKEN --env preview` | Cerrar las rutas de operador | hecho |
| 6. En un móvil, con Safari y con Chrome: escribir el código, elegir el perfil, escribir el PIN temporal, elegir otro y entrar. Aprovechar para los pasos 4 y 5 de la historia 1.7 | La URL de `preview` | La verificación real de la historia | pendiente |

## Historia 1.2 – Cada Familia entra desde su móvil

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/tickets/story-cada-familia-entra-desde-su-movil-result.md`.

Los pasos 1 a 3 van en este orden y en la misma terminal; el push vacía la D1 de `preview`. En los móviles se usan solo datos inventados. Las decisiones y preguntas de los pasos 9 y 10 están en `_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md`, «Open Questions».

Comprobación automática en `preview` del 2026-12-27, con un navegador en modo móvil (Chromium y WebKit, 360×740 con táctil) sobre el commit `cc9be98`: entrada con código y PIN temporal, «Soy nuevo» desde un segundo dispositivo, «Yo», «Salir», «Otra familia», aviso de PIN de administración, crear Familia con el código mostrado una vez, nombrar y quitar administrador, «Emitir otro», «Anular», «Cerrar sesiones», cambio de nombre del Clan, rechazo del código reemplazado y del anulado, rechazo de quien no administra y el botón «Adelante» tras «Cambiar PIN». Todo pasó. Las dos cookies `__Host-` llevan `HttpOnly`, `Secure` y `SameSite=Strict`; no hay cabecera HSTS; el token de operador se borró y sus rutas responden 404. No sustituye a los pasos en móviles reales, Safari y lector de pantalla de esta tabla. El product owner dio la historia por buena el 2026-12-27 y autorizó fusionar la pull request #2.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Hacer el push y esperar a que termine el job `preview` | GitHub Actions | El despliegue de la historia | pendiente |
| 2. Arrancar de nuevo el Clan: pasos 1 a 3 de la historia 1.5. Guardar `familyCode` y `temporaryPin` | Sección de la historia 1.5 | Los pasos 4 a 8 | pendiente |
| 3. Borrar el secreto de operador | `pnpm --filter @caromagotchi/api exec wrangler secret delete OPERATOR_TOKEN --env preview`, y comprobar el 404 como en el paso 6 de la historia 1.5 | Cerrar las rutas de operador | pendiente |
| 4. Con dos móviles reales, uno con Safari: entrar con el Código de Familia, crear un perfil con «Soy nuevo» en cada uno y ver los dos en «Elegir perfil». En «Yo», cambiar nombre, dibujo y PIN, activar «Menos movimiento», recargar y ver quieto el huevo de la carga | La URL de `preview` | E01-REQ-47, 57, 58, 59 y 61 en real | pendiente |
| 5. Como Administrador del Clan: crear una Familia, tocar «Copiar» y pegar el código en otra aplicación. Entrar con él en el segundo móvil, tocar «Emitir otro» (el móvil sigue dentro y conoce la Familia) y después «Anular» (quien está dentro sigue hasta salir y luego no entra sin el código nuevo) | La URL de `preview` | E01-REQ-42, 43 y 44 en real | pendiente |
| 6. En un dispositivo compartido, durante varios días: entrar con dos perfiles, tocar «Otra familia», escribir otra vez el código, entrar y comprobar que 30 minutos sin uso piden el PIN | La URL de `preview` | E01-REQ-132 en real | pendiente |
| 7. Con un lector de pantalla: los dibujos, «Menos movimiento», los avisos y los diálogos de «Otra familia», «Anular», «Emitir otro», «Cerrar sesiones» y «Quitar administrador» | La URL de `preview` | La accesibilidad de la historia | pendiente |
| 8. En Workers Logs, comprobar que no hay códigos ni nombres | Panel de Cloudflare | E01-REQ-146 en real | pendiente |
| 9. Revisar los textos y las confirmaciones decididos por el orquestador (UXQ-28 a UXQ-37) | `EXPERIENCE.md` | Cerrar las decisiones provisionales | pendiente |
| 10. Acusar recibo de las preguntas abiertas de la historia (UXQ-38 a UXQ-49) y responderlas o aplazarlas | `EXPERIENCE.md` | El siguiente lote de producto, UX y arquitectura | pendiente |
| 11. Antes de la historia 1.6, decidir dónde se guarda la copia semanal: el repositorio es público | `arch-spine-caromagotchi.md`, «Copias y recuperación» | La copia de `production` | pendiente |

## Historia 1.3 – El Administrador de Familia gestiona a los suyos

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/tickets/story-el-administrador-de-familia-gestiona-a-los-suyos-result.md`.

Los pasos 1 a 3 van en este orden y en la misma terminal; el push vacía la D1 de `preview`. En los móviles se usan solo datos inventados.

Comprobación automática en `preview` del 2026-12-27, con un navegador en modo móvil (Chromium y WebKit, 360×740 con táctil) sobre el commit `7791330`: añadir un Miembro y entrar con su PIN temporal, el rechazo de nombrar administrador a quien aún no ha elegido PIN, «Mi Familia», renombrar, restablecer el PIN, retirar con la sesión abierta, la lista de retirados, reactivar, «Anular y emitir otro», los rechazos por permisos y el aviso de PIN caducado tras diez minutos. Todo pasó. No hay cabecera HSTS; el token de operador se borró y sus rutas responden 404. No sustituye a los pasos en móviles reales, Safari y lector de pantalla de esta tabla, ni a la lectura de `security_events` y de Workers Logs. El product owner autorizó el 2026-12-27 fusionar la pull request #4 cuando pasaran la CI y esta comprobación.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Hacer el push y esperar a que termine el job `preview` | GitHub Actions | El despliegue de la historia | pendiente |
| 2. Arrancar de nuevo el Clan: pasos 1 a 3 de la historia 1.5 | Sección de la historia 1.5 | Los pasos 4 a 7 | pendiente |
| 3. Borrar el secreto de operador | `pnpm --filter @caromagotchi/api exec wrangler secret delete OPERATOR_TOKEN --env preview`, y comprobar el 404 como en el paso 6 de la historia 1.5 | Cerrar las rutas de operador | pendiente |
| 4. Con dos móviles reales, uno con Safari: como Administrador de Familia, añadir un niño y entrar con su PIN temporal en el otro móvil; restablecer su PIN y entrar otra vez; retirarlo con su sesión abierta y ver que el móvil vuelve a «Elegir perfil»; reactivarlo como Administrador del Clan y entrar | La URL de `preview` | E01-REQ-63, 65, 71, 106 y 137 en real | pendiente |
| 5. Como Administrador del Clan: retirar a un Miembro, tocar «Anular y emitir otro» y comprobar que el móvil antiguo necesita el código nuevo | La URL de `preview` | E01-REQ-70 en real | pendiente |
| 6. Con un lector de pantalla: la ficha de un Miembro, los diálogos, el PIN temporal y «Miembros retirados» | La URL de `preview` | La accesibilidad de la historia | pendiente |
| 7. Leer `security_events` y Workers Logs: ni nombres ni PIN | `pnpm --filter @caromagotchi/api exec wrangler d1 execute DB --env preview --remote --command "SELECT * FROM security_events ORDER BY occurred_at"` y el panel de Cloudflare | E01-REQ-147 en real | pendiente |
| 8. Revisar las decisiones UXQ-144 a UXQ-154 | `_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md`, «Open Questions» | Cerrar las decisiones provisionales | pendiente |
| 9. Revisar las enmiendas de arquitectura de la historia y la nueva historia 1.9 | «Enmiendas de la historia 1.3» de `arch-epic-entrar-en-el-clan.md` y `story-las-peticiones-repetidas-no-cuentan-dos-veces.md` | Aprobar la 1.9 antes de construirla | pendiente |

## Historia 2.1 – Las reglas del cuidado dan siempre el mismo resultado

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/tickets/story-las-reglas-del-cuidado-dan-siempre-el-mismo-resultado-result.md`.

La historia no añade pantallas ni rutas, así que no tiene paso en un móvil. E02-REQ-27 (una pull request que rompe una prueba de `rules` no se despliega) solo se verifica con una ejecución real de la CI, cuando la rama esté en GitHub.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Revisar las decisiones D-E02-17 a D-E02-26 y los puntos abiertos de la historia. El orquestador confirmó D-E02-21 (`evolve` con cualquier bienestar) antes de la historia 2.4; falta la revisión del product owner | `_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/epic-cuidar-un-carogotchi.md`, «Decisiones del orquestador pendientes de revisión» | Cerrar las decisiones provisionales | pendiente |
| 2. Con la rama en GitHub, romper una prueba de `packages/rules` en la pull request y confirmar que `preview` no se despliega. Después deshacer el cambio | La pull request y GitHub Actions | E02-REQ-27 en real | pendiente |

## Épica E02 – Antes de aprobar el bloque de las historias 2.2 a 2.6

Vale para las cinco historias. Los pasos de cada una están en sus secciones, debajo.

Comprobación automática en `preview` del 2026-12-28, con un navegador en Chromium y en WebKit y solo con datos inventados, del bloque de las historias 2.2 a 2.6 (pull request #5). Todo pasó, sin defectos: la entrada; adoptar, dar calor, poner nombre y ver nacer; «Comer», «Baño» y «Jugar», con los motivos que se muestran cuando no se puede; cambiar el nombre como dueño, como Administrador de Familia con su PIN y como Administrador del Clan; «Sus Carogotchis»; retirar y reactivar a un Miembro, que recupera el mismo huevo; «Cómo va el clan» sin semanas cerradas y sus rechazos; las cabeceras de seguridad y las cookies; y las pantallas a 320 px.

No se puede comprobar allí, porque el tiempo no se puede mover: «Dormir», «Arriba» y «Curar»; los estados triste, enfermo y dormido; el paso a adulto; y las métricas con semanas cerradas. El token de operador se borró. Esta comprobación no sustituye a los pasos en móviles reales ni con lector de pantalla de las tablas de abajo.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Revisión de seguridad. Confirmar que se acepta: (a) el suceso `carogotchi_renamed` anota el dueño y el pase del dispositivo, pero no quién actuó ni qué Carogotchi; (b) el dueño puede deshacer al momento el cambio de nombre de un administrador; (c) un Administrador de Familia puede renombrar el Carogotchi de otro administrador de su Familia, el Administrador del Clan incluido | `apps/api/test/CONTRACTS-2.4.md` | Cerrar la revisión de seguridad | pendiente |
| 2. Antes de que la usen familias reales: la limpieza de los recibos (historia 1.6) y las escrituras acotadas al renovar la sesión (historia 1.9) | Las dos historias | Condición de salida a uso real | pendiente |
| 3. Decidir dos dudas de QA: si la sesión caduca al poner o cambiar un nombre, lo escrito se pierde; sin conexión, «Yo» está desactivado y no se llega a «Salir» ni a «Menos movimiento» | `EXPERIENCE.md` | El siguiente lote de producto y UX | pendiente |
| 4. Defecto abierto: el aviso de nombre no válido de «Cambiar nombre» pinta «✕» y `DESIGN.md` pide «!» (desde la 9.2, el icono de aviso). Decidir cuál se corrige | `apps/web/src/app/notice.tsx` y `DESIGN.md`, `sheet` | Cerrar el defecto | pendiente |
| 5. En un móvil real: el teclado en pantalla sobre la hoja «Cambiar nombre», una ventana muy baja con el texto al 200 %, Safari y un lector de pantalla | La URL de `preview` | La verificación real de las pantallas | pendiente |
| 6. Revisar D-E02-21 y D-E02-27 a D-E02-33 | `epic-cuidar-un-carogotchi.md`, «Decisiones del orquestador pendientes de revisión» | Cerrar las decisiones provisionales | pendiente |

Además, antes de abrir: fijar `openingDay` (paso 1 de la historia 2.6) y medir la CPU de las métricas (paso 3 de la historia 2.6).

## Historia 2.2 – Cada Miembro adopta su primer Huevo y lo ve nacer

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/tickets/story-cada-miembro-adopta-su-primer-huevo-y-lo-ve-nacer-result.md`.

El push vacía la D1 de `preview`: antes de probar, arrancar de nuevo el Clan (pasos 1 a 3 de la historia 1.5) y borrar después el secreto de operador. En el móvil, solo datos inventados.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Hacer el push y comprobar en el job `preview` que se aplican las migraciones `0005` a `0008`, disparadores incluidos | GitHub Actions | E02-REQ-28 y 29 en real | pendiente |
| 2. En un móvil, con Safari y con Chrome: «Adoptar mi huevo», «Calor» 5 veces, «¡Va a nacer!», poner nombre y «Listo» | La URL de `preview` | UJ-1 en real (E02-REQ-57 a 60) | pendiente |

## Historia 2.3 – El Carogotchi se cuida, enferma y se recupera

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/tickets/story-el-carogotchi-se-cuida-enferma-y-se-recupera-result.md`.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Cuidar a una cría con las teclas en un móvil, y ver si un niño distingue dormido, malito, triste y bien | La URL de `preview` | E02-REQ-82 a 89 en real | pendiente |
| 2. Dejar una cría despierta 24 horas sin abrir el juego ni hacer push, y comparar las bajadas con el ejemplo A: 4320, 2880, 4320 y 2880 | La URL de `preview` | E02-REQ-79 en real | pendiente |

## Historia 2.4 – El Carogotchi crece y lleva su nombre

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/tickets/story-el-carogotchi-crece-y-lleva-su-nombre-result.md`.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. En un móvil: cambiar el nombre desde Casa y, como Administrador de Familia, desde «Sus Carogotchis» | La URL de `preview` | E02-REQ-107 y 108 en real | pendiente |
| 2. Cuando una cría lleve 72 horas estando bien, tocar «¡Está creciendo!» y juzgar el dibujo del adulto | La URL de `preview`, sin push en esos días | E02-REQ-106 en real | pendiente |

## Historia 2.5 – Retirar y reactivar congela y restaura a los Carogotchis

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/tickets/story-retirar-y-reactivar-congela-y-restaura-a-los-carogotchis.md`.

La historia no añade pantallas, textos ni migraciones.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Revisar las decisiones D-E02-27 (nadie evita su retirada cuidando), D-E02-28 (el tiempo se ajusta al reactivar) y D-E02-29 (los diálogos no mencionan a los Carogotchis). Decidido por el orquestador; pendiente de revisión del responsable de producto | `_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/epic-cuidar-un-carogotchi.md`, «Decisiones del orquestador pendientes de revisión» | Cerrar las decisiones provisionales | pendiente |

## Historia 2.6 – El Administrador del Clan lee cómo va el clan

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/tickets/story-el-administrador-del-clan-lee-como-va-el-clan.md`.

La historia no añade migraciones. Ninguna semana cierra hasta el lunes siguiente a la semana de `openingDay`, así que las pruebas de navegador ven las semanas cerradas con respuestas inventadas; el cálculo se prueba entero en la API con un reloj de prueba.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Fijar la fecha de apertura antes de abrir el juego: cambiar `openingDay` (hoy `2027-01-04`, provisional), pasar las pruebas y confirmar el cambio con un commit. La semana 1 empieza el lunes de la semana de esa fecha. No cambiarla con el juego abierto: renumera todas las semanas | `packages/content/src/clan.json` y `pnpm test` | E02-REQ-134 y las semanas 5 a 8 de los OKR | pendiente |
| 2. Tras cerrar la primera semana, abrir «Cómo va el clan» en un móvil y comprobar que las dos cifras son creíbles | Yo → «Administrar el clan» → «Cómo va el clan» | E02-REQ-132 en real | pendiente |
| 3. Leer la CPU de `GET /api/admin/metrics` con una semana cerrada: 10 ms como máximo. Si no cabe, la contramétrica de enfermedad pasa a otra ruta | Panel de Cloudflare, métricas del Worker | E02-REQ-131 en real | pendiente |
| 4. Revisar las decisiones D-E02-30 (Familias de un solo Miembro), D-E02-31 (quién cuenta), D-E02-32 (qué es mucho tiempo enfermo) y D-E02-33 (qué no enseña la pantalla). Decidido por el orquestador; pendiente de revisión del responsable de producto | `_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/epic-cuidar-un-carogotchi.md`, «Decisiones del orquestador pendientes de revisión» | Cerrar las decisiones provisionales | pendiente |

## Épica E03 – Escena pixel art

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-escena-pixel-art/epic-escena-pixel-art.md`. Las cuatro historias van en una sola pull request. Los pasos 2 a 4 se hacen cuando esté desplegada en `preview`; el push vacía su D1, así que antes hay que arrancar de nuevo el Clan (pasos 1 a 3 de la historia 1.5) y borrar después el secreto de operador.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Revisar las decisiones D-E03-01 a D-E03-21 y R-E03-01. Las nuevas son: el huevo de la carga (D-E03-11), la señal de un cuidado (D-E03-12), tocar durante una acción (D-E03-13), el final de la evolución (D-E03-14), qué enseña la hoja de contacto (D-E03-15), cuándo sale «¡Ya está bien!» (D-E03-16), el dibujo en las listas (D-E03-17), tocar dos veces seguidas (D-E03-18), la escena de la evolución (D-E03-19), el final de la eclosión (D-E03-20) y qué se ve si se duerme en medio de una animación (D-E03-21). Decidido por el orquestador; pendiente de revisión del responsable de producto. | `epic-escena-pixel-art.md`, «Decisiones del orquestador pendientes de revisión» | Cerrar las decisiones provisionales | pendiente |
| 2. Historia 3.1: comprobar que `/sprites/sprites.css` lleva `Cache-Control: no-cache` y una hoja PNG, `public, max-age=86400` | `curl -I "$PREVIEW_ORIGIN/sprites/sprites.css"` y `curl -I "$PREVIEW_ORIGIN/sprites/musguin-baby.png"` | E03-REQ-31 en real | pendiente |
| 3. Historia 3.2: con un niño de unos 6 años y las etiquetas tapadas, ver si distingue bien, triste, enfermo y dormido y encuentra la tecla de comer | `EXPERIENCE.md`, «Comprobación de lectura cero (E03)» | E03-REQ-58; mientras no se haga, la historia queda `built` | pendiente |
| 4. Historia 3.2: ver la escena en dos móviles reales, uno con Safari: píxeles nítidos y animación fluida | La URL de `preview` | La verificación real de la escena | pendiente |
| 5. Historia 3.4: aprobar el aspecto y la originalidad de las 8 Especies, las siluetas, las capas, los fondos y los cinco iconos de pestaña. Se hace en local, sin `preview`, y conviene hacerlo antes del push: lo publicado en un repositorio público no se puede retirar del todo. **Como tarde, antes de abrir el juego.** Las Especies van por orden alfabético de su id, tres filas cada una (huevo, cría y adulto); después, las capas sobre cada fondo y, en la última fila, la reserva y los iconos (`apps/api/test/CONTRACTS-3.4.md`, «The contact sheet»). Lo que no se debe parecer a nada está en `DESIGN.md`, «No dibujar» de cada ficha. En «Estado», anotar «aprobada», la fecha y el commit, sin nombres, o la lista de cambios (D-E03-26) | `pnpm art:sheet` y abrir `docs/art/hoja-de-contacto.png` | E03-REQ-75 y R-E03-01; mientras no se haga, la historia queda `built` | hecho: aprobada el 2026-12-28 antes del push, sobre la hoja del commit `d849829` (el último que la cambió). Dudas anotadas al aprobar: Trenzo es la más floja; el asa de Farolete parece un sombrero; Caracola es un caracol genérico; la gota del Nubelo adulto; la manta de enfermo puede leerse como una bandeja; y `gift` deja asomar un poco de sol o luna sobre el lazo (para E06) |
| 6. Historia 3.3: revisar D-E03-22 (cómo se comparan las siluetas), D-E03-23 (qué gana cada adulto) y D-E03-24 (un solo dibujo por huevo). Decidido por el orquestador; pendiente de revisión del responsable de producto. El aspecto y la originalidad de las cinco Especies se aprueban en el paso 5 | `epic-escena-pixel-art.md`, «Decisiones del orquestador pendientes de revisión» | Cerrar las decisiones provisionales | pendiente |
| 7. Historia 3.4: revisar D-E03-25 (los iconos, en la hoja de contacto), D-E03-26 (qué vale una aprobación), D-E03-27 (rasgos de Trenzo y Farolete) y D-E03-28 (sus huevos). Decidido por el orquestador; pendiente de revisión del responsable de producto | `epic-escena-pixel-art.md`, «Decisiones del orquestador pendientes de revisión» | Cerrar las decisiones provisionales | pendiente |
| 8. Revisar las decisiones D-E03-29 a D-E03-41, tomadas al construir: las letras de dormido bajo la tirita, qué es encenderse, las letras exactas, Calor sin movimiento, qué se pesa, volver a pedir una hoja que falló, la espera de una etapa nueva, los colores forzados, el ancho de «Calor», los temporizadores, los segundos fotogramas de `rain` y `zzz`, los iconos de pestaña y la escena en cada `pet-screen`. Decidido por el orquestador; pendiente de revisión del responsable de producto | `epic-escena-pixel-art.md`, «Decisiones del orquestador pendientes de revisión» | Cerrar las decisiones provisionales | pendiente |
| 9. Decidir dos cosas vistas al construir: la mascota sigue siendo un botón que recibe el foco y no hace nada cuando está triste, enferma o dormida; y si `sprites.css` no carga, la escena queda vacía | La URL de `preview` o `pnpm dev` | El siguiente lote de producto y UX | pendiente |
| 10. Antes de publicar (historia 1.6): los PNG se guardan un día y un despliegue puede dejar guardada una hoja equivocada (valorar el hash en el nombre o un `max-age` más corto); la prueba de `Cache-Control` solo corre contra la salida compilada, no en la CI de la pull request | `pnpm e2e:preview` y `story-el-juego-abre-en-produccion-con-copias-y-vigilancia.md` | Condición de salida a uso real | pendiente |

La comprobación de lectura cero con un niño (paso 3, E03-REQ-58) y la prueba en dos móviles reales (paso 4) siguen pendientes.

## Épica E04 – Objetos y mochila

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-objetos-y-mochila/epic-objetos-y-mochila.md`. Las dos historias van en una sola pull request (D-E04-13). Los pasos 2 y 3 se hacen cuando esté desplegada en `preview`; el push vacía su D1, así que antes hay que arrancar de nuevo el Clan (pasos 1 a 3 de la historia 1.5) y borrar después el secreto de operador. En el móvil, solo datos inventados.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Historia 4.1: aprobar la originalidad de los nueve iconos de Objeto y del saco `UNKNOWN_ITEM` (D-E04-19) | `pnpm art:sheet` y abrir `docs/art/hoja-de-contacto.png`, última línea | La historia 4.1 | hecho: aprobados el 2026-12-29, sobre la hoja del commit `dca4793` (el último que la cambió) |
| 2. En un móvil, con Safari y con Chrome: cuidar para ganar un Objeto, usarlo desde Casa o desde la Mochila y ver que el medidor sube y la cantidad baja en 1 | La URL de `preview` | E04-REQ-57; mientras no se haga, las historias quedan `built` | pendiente |
| 3. Con un lector de pantalla: elegir en la hoja de cuidado y usar desde la Mochila, y comprobar que el mensaje que sale al cerrarse la hoja, la ficha o el diálogo se oye, igual que «¡Has ganado …!» | La URL de `preview` | La accesibilidad de la épica | pendiente |
| 4. Revisar las decisiones D-E04-01 a D-E04-10 y R-E04-01, tomadas al refinar, y D-E04-11 a D-E04-47, tomadas al construir y tras la QA. Con ellas, lo marcado como PINNED o «Decidido por el orquestador» en `apps/api/test/CONTRACTS-4.1.md` y `CONTRACTS-4.2.md`. Decidido por el orquestador; pendiente de revisión del responsable de producto | `epic-objetos-y-mochila.md`, «Decisiones del orquestador pendientes de revisión» | Cerrar las decisiones provisionales | pendiente |
| 5. Decidir la observación abierta: la prueba del foco en Safari solo corre donde WebKit está instalado, y la integración continua no lo instala | `EXPERIENCE.md`, «Open Questions» (UXQ-157 y UXQ-158) | El siguiente lote de producto y UX | pendiente. La UXQ-157 la cerró el orquestador el 2026-12-30 con D-E06-25, aprobada por el responsable de producto el 2026-12-31. Las dos observaciones sobre el texto al 200 % (UXQ-155 y UXQ-156) quedan cerradas: el 2026-12-29 el responsable de producto decidió que no hace falta (D-E05-47) |
| 6. Decidir si los próximos commits usan la dirección `noreply` de GitHub: los metadatos de los commits de un repositorio público llevan una dirección de correo | GitHub, Settings, Emails («Keep my email addresses private») y `git config user.email "<dirección noreply>"` | No publicar más direcciones | hecho: el 2026-12-31 la dirección de autor de los commits pasó a ser la personal del responsable del repositorio, también en el historial de `main` |

## Épica E05 – Colección y Carodex

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/epic-coleccion-y-carodex.md`. Las tres historias van en una sola pull request (D-E05-39), fusionada en `main` el 2026-12-30 (pull request #9).

El 2026-12-30 el responsable de producto decidió no esperar tres días seguidos reales en `preview`. El premio de la racha se comprueba al verificar la pull request de E06 (paso 2): se escriben en la base de `preview` dos días de cuidado ya pasados de un Miembro inventado y el tercer cuidado se hace de verdad en el navegador. Cambia lo que decían D-E05-43 y D-E06-45 sobre esos tres días.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. **Antes del primer push.** Historia 5.3: aprobar la originalidad de la estrella de rareza, con sus tres colores, y de los corazones enlazados (D-E05-42) | `pnpm art:sheet` y abrir `docs/art/hoja-de-contacto.png`, última línea | El push y la historia 5.3 | hecho: aprobados el 2026-12-29, sobre la hoja del commit `cd0c3aa` (el último que la cambió) |
| 2. **Al verificar la pull request de E06.** Historia 5.2: ver que el tercer día seguido de cuidado trae un Huevo (E05-REQ-54, D-E05-43). Con la rama de E06 desplegada: arrancar de nuevo el Clan (pasos 1 a 3 de la historia 1.5) y borrar después el secreto de operador; entrar con un Miembro inventado y adoptar su Huevo, sin cuidarlo todavía; escribir sus dos días pasados con el bloque de debajo de la tabla; y hacer el tercer cuidado en el navegador, que puede ser «Calor». Tiene que salir «¡Huevo nuevo!». No hay que esperar ningún día. Un push a cualquier pull request vacía la D1 de `preview`: si llega en medio, se empieza otra vez. Solo datos inventados | El bloque de debajo de la tabla y la URL de `preview` | La historia 5.2 pasa de `built` a `done` | pendiente |
| 3. Revisar las decisiones D-E05-01 a D-E05-11 y R-E05-01, tomadas al refinar, y D-E05-12 a D-E05-72, tomadas al construir y tras la QA, salvo D-E05-47, D-E05-48 y D-E05-64, que ya son del responsable de producto. Dos cambian respuestas ya escritas: cuándo sale la tira (D-E05-27, UXQ-86) y el punto de regalo en «Todos» (D-E05-29, UXQ-83). Con ellas, lo marcado como PINNED o «Decidido por el orquestador» en `apps/api/test/CONTRACTS-5.1.md`, `CONTRACTS-5.2.md` y `CONTRACTS-5.3.md`. Decidido por el orquestador; pendiente de revisión del responsable de producto | `epic-coleccion-y-carodex.md`, «Decisiones del orquestador pendientes de revisión» | Cerrar las decisiones provisionales | pendiente |
| 4. **Antes del primer push.** Historia 5.2: elegir el dibujo de la insignia de quien descansa, en lugar de la «Z» (D-E05-48), y aprobar las pantallas de la 5.2 | `docs/art/hoja-de-contacto.png`, línea de las pestañas, y `DESIGN.md`, `badge-rest` | El push y la historia 5.2 | hecho: aprobadas el 2026-12-29 la tumbona con sombrilla, también a 24 px, y las pantallas |
| 5. Historia 5.3: acordar cuántos avatares enseña una ficha de «Familia» (D-E05-64) | `DESIGN.md`, «Ficha del Carodex (especie)» | La historia 5.3 | hecho: acordado el 2026-12-29, 4 avatares como mucho y «+N» |
| 6. Decidir si el texto al 200 % se exige a lo nuevo (D-E05-47) | `EXPERIENCE.md`, «Accessibility Floor» | Las historias de E05 y las siguientes | hecho: decidido el 2026-12-29, no se exige; cuentan 360×740, 320×480, 1280×800 y los colores forzados |
| 7. En un móvil, con Safari y con Chrome: con dos o más Carogotchis, elegir en la tira, mandar uno a descansar y traerlo a casa; ver «¡Huevo nuevo!», traer el Huevo y abrir el Carodex en «Mío» y en «Familia». Conviene hacerlo al acabar el paso 2, con sus mismos datos: el Huevo de la racha ya espera, y para descansar hacen falta un adulto y otro que no sea Huevo | La URL de `preview` | La verificación real de las historias 5.1, 5.2 y 5.3; mientras no se haga, quedan `built` | pendiente |
| 8. En un móvil Android, con el botón «Atrás» del sistema: cierra primero la pregunta «¿… se va a descansar?» y después «Todos», sin salir del juego antes; en «¡Huevo nuevo!» hace lo mismo que «Luego»; cierra la ficha de especie; en «¡Nueva especie!» va a Casa. Playwright no reproduce que Chrome se salte entradas del historial | La URL de `preview` | Las reglas de «Atrás» de E05 (`CONTRACTS-5.1.md`, ruling 11) | pendiente |
| 9. Con un lector de pantalla real: qué se oye al abrirse «¡Huevo nuevo!» y «¡Nueva especie!», en «Todos» y su pregunta, y en el Carodex: segmentos, fichas con su descripción y ficha de especie | La URL de `preview` | La accesibilidad de la épica | pendiente |
| 10. Decidir qué se hace con lo que queda del texto al 200 %: si se quitan las pruebas anteriores que lo comprueban, que hoy se quedan como están y no se amplían, y si se retira esa parte del paso 5 del bloque de E02 («una ventana muy baja con el texto al 200 %») | `EXPERIENCE.md`, «Accessibility Floor», y la sección «Épica E02» de este documento | Quitar o mantener esas pruebas y ese paso | pendiente |
| 11. Decidir las tres diferencias entre documentos y código vistas al cerrar E05: la posición de la lista al cambiar de pestaña, los paneles laterales desde 600 px y el color de «Traer a casa» | `EXPERIENCE.md`, «Open Questions» (UXQ-159 a UXQ-161) | El siguiente lote de producto y UX | pendiente. La primera (UXQ-159) la cerró el orquestador el 2026-12-30 con D-E06-27, aprobada por el responsable de producto el 2026-12-31 |
| 12. Sigue abierta la elección de la dirección de autor de los commits: es el paso 6 de la épica E04 y conviene resolverla antes del próximo push | El paso 6 de «Épica E04» | No publicar más direcciones | hecho: el 2026-12-31 la dirección de autor de los commits pasó a ser la personal del responsable del repositorio, también en el historial de `main` |

Bloque del paso 2. `<member-id>` es el id del Miembro inventado, que sale en la respuesta de `GET /api/me`, y `<ayer>`, el día de ayer en la hora de Madrid, con la forma `AAAA-MM-DD`. Deja la racha en dos días, el último ayer:

```sh
pnpm --filter @caromagotchi/api exec wrangler d1 execute DB --env preview --remote --command "INSERT INTO streaks (member_id, current, best, last_day, version) VALUES ('<member-id>', 2, 2, '<ayer>', 1) ON CONFLICT (member_id) DO UPDATE SET current = 2, best = 2, last_day = excluded.last_day, version = streaks.version + 1"
```

## Épica E06 – Visitar y ayudar

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/epic-visitar-y-ayudar.md`. Las tres historias van en una sola pull request, que se abre con E05 ya en `main` (D-E06-43), donde está desde el 2026-12-30. **Los tres días seguidos de E05 ya no detienen ningún push de E06**: el responsable de producto decidió el 2026-12-30 no esperarlos, y el premio de la racha se comprueba al verificar esta pull request (paso 2 de «Épica E05»). En los móviles, solo datos inventados.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. **Antes del primer push.** Historia 6.3: aprobar la originalidad y la lectura de los doce iconos: comer, limpiar, animar, la luna, el regalo, el bocadillo y los seis Emotes (D-E06-44). En «Estado», anotar «aprobados», la fecha y el commit, sin nombres, o la lista de cambios | `pnpm art:sheet` y abrir `docs/art/hoja-de-contacto.png`, línea de Visita | El push y la historia 6.3 | hecho: aprobados el 2026-12-30, sobre la hoja del commit `c6fd824`. «¡Ánimo!» se queda con el brazo dibujado de nuevo |
| 2. **Antes de abrir la pull request.** Fusionar E05 en `main`. Sus tres días seguidos ya no se esperan: el premio de la racha se comprueba con esta pull request desplegada en `preview` | El paso 2 de «Épica E05» | La pull request de E06 | hecho: E05 se fusionó el 2026-12-30 (pull request #9). La comprobación de la racha sigue en el paso 2 de «Épica E05» |
| 3. **Después de fusionar.** Historia 6.2: con dos móviles de Familias distintas, uno ayuda al Carogotchi del otro, los cuadritos bajan y el dueño ve el estado nuevo al abrir Casa (E06-REQ-61). Repetirlo con uno malito hasta curarlo con tres Ayudas: tarda en enfermar unas 40 horas sin cuidados desde que nace, o 56 con los medidores llenos, y en ese tiempo no se puede abrir ni actualizar **ninguna** pull request del repositorio (D-E06-45). Mirar si se echa en falta saber cuántas Ayudas quedan (D-E06-36) | La URL de `preview` | La historia 6.2 pasa de `built` a `done` | pendiente |
| 4. En un móvil, con Safari y con Chrome: abrir Clan, desplegar una Familia, visitar, volver con «Atrás» del botón y del sistema y ver que la lista sigue donde estaba; abrir y cerrar «Elige un regalo» y «Envía un emote» | La URL de `preview` | La verificación real de las historias 6.1 y 6.3; mientras no se haga, quedan `built` | pendiente |
| 5. Con un lector de pantalla real: la franja «Necesitan ayuda», una Familia desplegada, la Visita con sus botones y lo que se dice dentro de las dos hojas | La URL de `preview` | La accesibilidad de la épica | pendiente |
| 6. Tras el primer despliegue: comprobar que la migración `0012_social.sql` se ha aplicado y mirar la CPU de `GET /api/clan` (AD-97) | El registro del despliegue y el panel de Cloudflare | La migración en real y el presupuesto de CPU | pendiente |
| 7. **Antes de abrir en `production`.** Confirmar que cada casa puede ver los nombres, los avatares y los Carogotchis de todas las demás, y quién está malito (R-E06-01, D-E06-40), junto con UXQ-132 | `epic-visitar-y-ayudar.md`, «Decisiones de riesgo» | Condición de salida a uso real | pendiente. Lo de R-E06-01 y D-E06-40 lo aceptó el responsable de producto el 2026-12-31, tal como está construido; queda UXQ-132, que es de la E08 |
| 8. En las primeras semanas: si 3 Ayudas, 1 Regalo y 5 Emotes al día resultan bien (D-E06-01) | El juego en uso | Cambiar o no `limits.json` | pendiente |
| 9. Revisar las decisiones D-E06-01 a D-E06-11, R-E06-01 y R-E06-02, tomadas al refinar, D-E06-12 a D-E06-45, tomadas antes de construir, y D-E06-46 a D-E06-96, tomadas al construir, al revisar y en el QA. Están revisadas la D-E06-59 (la Visita hace lo mismo que Casa), las D-E06-03 y D-E06-11 (por la D-E06-93) y las D-E06-45 y D-E06-76. Cuatro cambian lo que ya estaba escrito: `memberId` en los comandos (D-E06-12), qué se dice con una hoja abierta (D-E06-25, UXQ-157), la posición de las listas (D-E06-27, UXQ-159) y dos pruebas que dejan de ir en el navegador (D-E06-33). Decidido por el orquestador; pendiente de revisión del responsable de producto | `epic-visitar-y-ayudar.md`, «Decisiones del orquestador pendientes de revisión» | Cerrar las decisiones provisionales | hecho: el responsable de producto aprobó las decisiones el 2026-12-31, tal como está construido |
| 10. Puntos abiertos que dejaron la revisión y el QA, para el responsable de producto: si una `infusion` regalada, que todavía llena los cuatro medidores, debe respetar también el tope de la D-E06-93; si «¡Todos están bien!» está bien dicho cuando los Carogotchis propios están malitos (la franja solo mira los ajenos); que nada avisa de los botones que quedan bajo la ventana a 320×480, ni de los nombres largos en la cabecera de la Visita; los cuadritos sin rótulo debajo de «Regalo» y «Emote»; la pregunta del Regalo con el color de papel de la hoja que tiene detrás; el cielo más bajo de la Visita (D-E06-94); y los demás iconos que pierden el contorno con los colores forzados en oscuro: «Regalo», «Emote», la luna y los de las pestañas | La Visita y Clan en local o en `preview` | Cerrar o cambiar cada punto | hecho: el responsable de producto aceptó los puntos tal como está construido el 2026-12-31 |
| 11. **Antes de abrir en `production`** (historia 1.6): la limpieza semanal tiene que borrar las filas de `visits` y de `command_receipts` de más de 7 días. El comentario de `apps/api/migrations/0012_social.sql` lo promete y ningún flujo lo hace todavía. La sentencia de las visitas es `DELETE FROM visits WHERE visited_at <= :now - 604800000;` y la de los recibos, `DELETE FROM command_receipts WHERE created_at <= :now - 604800000;` | Historia 1.6 de E01 | Condición de salida a uso real | pendiente |
| 12. En la misma prueba de los pasos 4 y 5: con Safari, que al cerrar cada hoja el foco vuelve a su botón; el gesto de «atrás» del móvil desde una Visita; un lector de pantalla en Clan y en la Visita; y, con dos móviles, lo de E06-REQ-61 (paso 3) | La URL de `preview` | La verificación real de las historias 6.1 a 6.3 | pendiente |

## Épica E07 – Amistad entre Carogotchis

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/epic-amistad-entre-carogotchis.md`. Las dos historias van en una sola pull request. El push vacía la D1 de `preview`: antes de probar, arrancar de nuevo el Clan (pasos 1 a 3 de la historia 1.5), crear una segunda Familia y borrar después el secreto de operador. En los móviles, solo datos inventados.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. **Antes del primer push.** Aprobar el arte: el corazón lleno y el vacío, la posición de los corazones de la escena (D-E07-17) y el icono `friendship-egg` (D-E07-28) | `pnpm art:sheet` y abrir `docs/art/hoja-de-contacto.png` | El push | hecho: aprobado el 2026-12-31. El último commit que cambió la hoja es `f852bc6` |
| 2. Elegir el icono de «Cita»: dos corazones solapados, en lugar de las dos caras de `DESIGN.md` (D-E07-20) | La misma hoja | La historia 7.1 | hecho: decidido el 2026-12-31 |
| 3. Decidir si la tarjeta «Amistad» dice cuántas Citas faltan para el huevo (D-E07-27). Cómo se calcula el número (D-E07-29) lo decidió el orquestador y va en el paso 9 | La Visita entre Familias distintas | La historia 7.2 | hecho: decidido el 2026-12-31, con número |
| 4. **Después del push.** Comprobar que el job `preview` aplica la migración `0013_friendships.sql` | El registro del despliegue | La migración en real | pendiente |
| 5. Con dos móviles de Familias distintas: cada uno hace una Cita con el Carogotchi del otro. Las dos Citas suman 4 puntos y los corazones pasan de 0 a 1 (una sola no llega a un corazón). Ver la escena, la tarjeta en las dos Visitas, «Vuelve mañana» en la segunda Cita del mismo Miembro y los rechazos con el visitado dormido | La URL de `preview` | E07-REQ-34; la historia 7.1 pasa de `built` a `done` | pendiente |
| 6. El huevo de amistad: con los dos Carogotchis ya nacidos, dejar su Amistad a 19 puntos con el bloque de debajo de la tabla y hacer una Cita en el navegador. La pareja no puede haber tenido ninguna Cita (otra que la del paso 5) y quien la hace no puede haber gastado la suya del día. Quien la hace ve «¡Huevo de amistad!» y el otro, el huevo en «Huevos esperando» con «Por una amistad». Hacerlo nacer pide 5 toques de «Calor» con 4 horas entre uno y otro, sin ningún push en medio | El bloque de debajo de la tabla y la URL de `preview` | La historia 7.2 en real | pendiente |
| 7. En los mismos móviles, uno con Safari: el gesto y el botón «Atrás» del sistema en «¿Quién va a la cita?», en la pregunta, en la escena y en «¡Huevo de amistad!» | La URL de `preview` | La verificación real de las dos historias | pendiente |
| 8. Con un lector de pantalla real: la tarjeta «Amistad», una fila que no puede ir, lo que se oye al abrirse la escena y al salir el premio | La URL de `preview` | La accesibilidad de la épica | pendiente |
| 9. Revisar las decisiones y los puntos de debajo | `epic-amistad-entre-carogotchis.md`, «Decisiones del orquestador pendientes de revisión», y su diseño, «Puntos para el responsable de producto» | Cerrar las decisiones provisionales | hecho: el responsable de producto aprobó las decisiones y aceptó los puntos el 2026-12-31, tal como está construido |
| 10. Con datos reales, en la semana 2 tras abrir (puntos por pareja) y en la 4 (huevos nacidos): decidir si cambian los números de `friendship.json` o de `limits.json` (E07-REQ-56, R-E07-01) | `GET /api/admin/metrics` y la tabla `friendships` | Cerrar R-E07-01 | pendiente |

Además, junto con el paso 5 y con los casos de la E06 (paso 3 de «Épica E06»), verificar en `preview` los recorridos de la Cita y el huevo de amistad. De la E06 siguen sin verificar en ningún entorno desplegado «la tercera Ayuda cura a uno malito» y «una medicina regalada cura»: ningún documento dice cómo poner malito allí a un Carogotchi de forma segura, y esperar pide 40 horas o más sin ningún push (D-E06-45).

Bloque del paso 6. Los ids de los dos Carogotchis salen de la primera orden. Sustituirlos en la segunda, que deja la pareja a 19 puntos y 4 corazones, sin ningún huevo concedido. Vale solo para dos Miembros de Familias distintas:

```sh
pnpm --filter @caromagotchi/api exec wrangler d1 execute DB --env preview --remote --command "SELECT c.id, c.name, m.display_name FROM carogotchis c JOIN members m ON m.id = c.member_id"
UNO='<carogotchi-id-1>'; OTRO='<carogotchi-id-2>'; AHORA=$(($(date +%s) * 1000))
pnpm --filter @caromagotchi/api exec wrangler d1 execute DB --env preview --remote --command "INSERT INTO friendships (id, carogotchi_a_id, carogotchi_b_id, cross_family, points, level, milestones_granted, created_at, last_date_at, version) VALUES ('$(uuidgen | tr 'A-Z' 'a-z')', min('$UNO', '$OTRO'), max('$UNO', '$OTRO'), 1, 19, 4, 0, $AHORA, $AHORA, 1)"
```

El 2026-12-31, a petición del responsable de producto, se actualizaron el PRD, `EXPERIENCE.md`, `DESIGN.md` y la columna de arquitectura con la E07 tal como está construida (commit `da3a938`). Ese mismo día, el responsable de producto aprobó las decisiones D-E07 pendientes y aceptó los puntos de debajo, tal como está construido (paso 9).

Decisiones de la E07 aprobadas por el responsable de producto el 2026-12-31:

- **D-E07-01:** la Amistad solo crece con Citas.
- **D-E07-02:** una Cita da 2 puntos, o 1 si el visitado está triste o malito.
- **D-E07-03:** 1 Cita por Miembro y Día del Clan.
- **D-E07-04:** 5 corazones de 4 puntos y huevo a los 20.
- **D-E07-05:** otro huevo cada 30 puntos más.
- **D-E07-06:** la Especie es una de amistad que ese dueño no tiene.
- **D-E07-07:** en la misma Familia no hay huevo.
- **D-E07-08:** la Amistad no baja nunca.
- **D-E07-09:** el huevo espera sin caducar.
- **D-E07-10:** como mucho un hito por Cita.
- **D-E07-11:** una Cita no llena la Alegría del visitado.
- **D-E07-12:** tampoco la del propio.
- **D-E07-13:** la tarjeta va debajo de «Regalo», «Cita» y «Emote».
- **D-E07-14:** «¡Vale!» espera 400 ms.
- **D-E07-15:** «Cita» entra en «una Interacción cada vez».
- **D-E07-16:** la escena no habla de la Alegría.
- **D-E07-17:** los corazones de la escena van en triángulo (la posición, ya aprobada con D-E07-28).
- **D-E07-18:** sin conexión no se cierra la hoja ni la pregunta.
- **D-E07-19:** si el visitado se va con la escena abierta, al cerrarla se va a Clan.
- **D-E07-21:** «Por una amistad» en «Huevos esperando».
- **D-E07-22:** el huevo se enseña aunque el visitado se haya ido.
- **D-E07-23:** el icono de huevo y su línea, solo en la tarjeta.
- **D-E07-24:** si el visitado se va antes de la respuesta, no hay escena ni premio.
- **D-E07-25:** al recargar, la app empieza sin el premio.
- **D-E07-26:** a 320×480 el premio se puede desplazar.
- **D-E07-29:** el número de la tarjeta cuenta con dos Carogotchis bien.
- **D-E07-30:** el premio que sale de la escena espera un segundo.
- **D-E07-31:** el cielo cede sitio a una cabecera alta.
- **D-E07-32:** «Elige otro» solo si hay otro que pueda ir.
- **R-E07-01:** el ritmo de la Amistad es la apuesta menos segura.
- **R-E07-02:** un huevo concedido no se retira.

Con ellas, lo marcado como PINNED o «Decidido por el orquestador» en `apps/api/test/CONTRACTS-7.1.md` y `CONTRACTS-7.2.md`.

Puntos que el responsable de producto aceptó el 2026-12-31, tal como está construido:

- La tarjeta «Amistad» no dice de cuál de mis Carogotchis son los corazones.
- En la primera Cita salen tres corazones de adorno en la escena mientras el medidor dice «0 de 5».
- Rotar de pareja da algún huevo más (7, 8 o 10 en 56 días con una, tres o nueve parejas).
- Con solo dos Familias, la alarma `okr4TopFamilyPair` salta siempre desde 6 huevos.
- «Aún sin Carogotchi» sigue encima de «Está descansando» en la hoja.
- Con los nombres más largos, la barra sigue tapando parte de los botones de enviar y hay que desplazar.
- Si la conexión se pierde o va lenta con la escena abierta, el premio sale con el cielo sin huevo hasta que vuelve.
- En horizontal, «¡Vale!» empieza fuera de la vista; con zoom al 200 %, los corazones se salen de su caja.

## Épica E08 – Vida del clan

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/epic-vida-del-clan.md`. Las historias 8.1 y 8.2 fueron juntas en una pull request y la 8.3, el ranking, va en otra (D-E08-24). El push vacía la D1 de `preview`: antes de probar, arrancar de nuevo el Clan (pasos 1 a 3 de la historia 1.5), crear una segunda Familia y borrar después el secreto de operador. En los móviles, solo datos inventados.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Aprobar el arte: los cinco iconos `wall-*` (D-E08-27) | `docs/art/hoja-de-contacto.png` | El push | hecho: aprobado el 2026-12-31 |
| 2. **Después del push.** Comprobar que el job `preview` aplica las migraciones `0014_activity_wall_indexes.sql` y `0015_activity_seen.sql` | El registro del despliegue | Las migraciones en real | pendiente |
| 3. Con dos móviles de Familias distintas, uno con Safari: uno ayuda al Carogotchi del otro y este, al volver al día siguiente, ve quién le ayudó antes de Casa, responde con un Emote, toca «¡Vale!» y no vuelve a salir. Sin ningún push en medio | La URL de `preview` | E08-REQ-53; la historia 8.2 pasa de `built` a `done` | pendiente |
| 4. Dejar la aplicación abierta en Casa, con el móvil dormido, hasta otro Día del Clan, mientras el otro móvil actúa sobre su Carogotchi: al volver sale «Mientras no estabas» (D-E08-34) | La URL de `preview` | E08-REQ-70 en real | pendiente |
| 5. En un móvil, con Safari y con Chrome: el Muro, sus segmentos, «Ver más», abrir una Visita y volver con «Atrás» del botón y del sistema; en «Mientras no estabas», el gesto de atrás en el huevo, en una Cita y en el resumen, y los toques dobles en «Ver huevo», «Seguir» y «¡Vale!» | La URL de `preview` | La verificación real de las dos historias | pendiente |
| 6. Con un lector de pantalla real: la lista del Muro, cada paso de «Mientras no estabas», «Responder» y su hoja y el anillo de foco de la mascota | La URL de `preview` | La accesibilidad de la épica | pendiente |
| 7. Tocar «¡Vale!» a la vez en dos dispositivos del mismo Miembro y comprobar que los dos van a Casa y el resumen no vuelve a salir. D1 local es un solo proceso y no lo prueba | La URL de `preview` | Las marcas simultáneas en una D1 desplegada | pendiente |
| 8. `0014` sobre una D1 desplegada que ya tiene hechos. `preview` se vacía con cada pull request, así que ahí se crea sobre una base vacía: comprobarlo antes de aplicarla a cualquier base cuyos datos se conserven | El registro del despliegue | La migración con datos | pendiente; `production` aún no existe (historia 1.6) |
| 9. Tras el despliegue: mirar la CPU y las filas leídas de `GET /api/wall?scope=clan` junto a las de `GET /api/clan`, con el Muro y la pestaña refrescando (AD-116) | El panel de Cloudflare | El presupuesto de CPU y de filas | pendiente |
| 10. Revisar las decisiones de debajo, y con ellas lo marcado como PINNED o «Decidido por el orquestador» en `apps/api/test/CONTRACTS-8.1.md` a `CONTRACTS-8.3.md` | `epic-vida-del-clan.md`, «Decisiones del orquestador pendientes de revisión», y su diseño, «Decisiones al empezar a construir» | Cerrar las decisiones provisionales | pendiente |
| 11. **Antes de abrir en `production`** (historia 1.6): decidir lo que queda de UXQ-132, el Muro (R-E08-01; lo que deja deducir el ranking lo aceptó el responsable de producto el 2027-01-01, D-E08-75), y si el ranking sale en el primer lanzamiento (D-E08-24, OQ-1) | `EXPERIENCE.md`, «Open Questions» | Condición de salida a uso real | pendiente |
| 12. En las primeras semanas: si alguna familia echa de menos el «ha enfermado» de quien ya se ha curado (D-E08-16) | El juego en uso | Cambiar o no la decisión | pendiente |
| 13. **Historia 8.3.** Aplicar `0016_activity_actor_day.sql` a una hora tranquila en cualquier base que ya tenga muchos hechos: crear el índice escribe más o menos una fila por hecho, y con 50 000 hechos es cerca de la mitad de las escrituras gratuitas de D1 en un día. En `preview`, que se vacía con cada pull request, no se nota | El despliegue, y el panel de Cloudflare para contar antes los hechos y mirar después las filas escritas | La migración con datos | pendiente; `production` aún no existe (historia 1.6) |
| 14. **Historia 8.3.** En un iPhone, con Safari y VoiceOver: en el Muro, con más de 20 entradas, tocar «Ver más» y comprobar que el foco va a la primera entrada nueva y no al principio de la pantalla. En local se ha probado con el WebKit de Playwright, no con un teléfono | La URL de `preview` | R435 en real | pendiente |
| 15. **Historia 8.3.** En un móvil, con Safari y con Chrome, y con un lector de pantalla real: «Muro», «Ranking», con dos Familias; tocar los segmentos con la página desplazada, también dos veces seguidas, y comprobar que se oye la lista en orden, cada posición una sola vez y ninguna cifra de puntuación. Lo de hoy no cuenta hasta el día siguiente: hace falta haber jugado otro día | La URL de `preview` | E08-REQ-61 a 65 en real | pendiente |
| 16. **Historia 8.3.** Tras el despliegue: mirar la CPU y las filas leídas de `GET /api/ranking` | El panel de Cloudflare | E08-REQ-73 en una D1 desplegada | pendiente |
| 17. **Historia 8.3.** En las primeras semanas: si un niño entiende las barras, que lo de hoy se cuenta mañana y «La semana pasada», y si alguna Familia se siente señalada | El juego en uso | Mantener o no el ranking (R-E08-02) | pendiente |

Decisiones de la E08 pendientes de revisión del responsable de producto, además de D-E08-01 a D-E08-08, R-E08-01 y R-E08-02, tomadas al refinar:

- **D-E08-25:** la fila «Ayudas de hoy» mide 40 px.
- **D-E08-26:** el Muro no dice ni manda qué Objeto se regaló.
- **D-E08-28:** lo nuevo empuja la lista solo con la página arriba del todo.
- **D-E08-29:** la espera de 400 ms al volver al Muro, y tras «Ver más», cubre «Yo» y los segmentos.
- **D-E08-30:** las entradas de más abajo guardan su «visitable» hasta recargar su segmento.
- **D-E08-31:** quien lleva enfermo más de 30 días no tiene entrada en el Muro.
- **D-E08-32:** «Atrás», Esc y atrás van a Casa sin marcar desde cualquier paso del resumen.
- **D-E08-33:** «¡Vale!» marca hasta lo que enseñaron los pasos.
- **D-E08-34:** el resumen se vuelve a pedir en Casa otro día, o si no hay ninguna respuesta.
- **D-E08-35:** un huevo separado de su Cita por el tope de 200 no sale en el resumen.
- **D-E08-36:** en «Así están ahora», un huevo se llama «Huevo», sin su calor.
- **D-E08-37:** en el resumen se hace una sola cosa a la vez.
- **D-E08-38:** cada paso del resumen espera 400 ms.
- **D-E08-39:** la capa de regalo sale en Casa solo tras «¡Vale!».
- **D-E08-40:** toda entrada pide el resumen, salvo las dos excepciones ya previstas.
- **D-E08-41:** una Cita que no se puede leer se cuenta, no se enseña y su huevo sí sale.
- **D-E08-42:** si «Responder» desaparece, el foco se queda en su fila o va al título.
- **D-E08-43:** al salir del resumen, el foco va a la mascota, se salga como se salga.
- **D-E08-44:** más Emotes usados que el tope es «Vuelve mañana».
- **D-E08-45:** al volver, una respuesta sin novedades cuenta como leída.
- **D-E08-46:** un límite de peticiones en el resumen dice «Vas muy deprisa. Espera un minuto.».
- **D-E08-47:** los huevos de las Citas propias no se leen.
- **D-E08-48:** el cursor del Muro va firmado por el servidor.
- **D-E08-49:** «¡Vale!» no puede marcar más allá de lo que se le puede contar a quien pregunta.
- **D-E08-50:** cada Cita del resumen espera 1000 ms.
- **D-E08-51:** «Salir», u otro perfil, olvida el Muro guardado en la página.
- **D-E08-52:** la banda «No hay conexión» se ve entera sobre los segmentos fijos.
- **D-E08-53:** un toque que no cuenta no mueve el foco.
- **D-E08-54:** el anillo de foco de la mascota rodea todo el cielo.
- **D-E08-55:** el resumen que sigue a un huevo o a una Cita espera 1000 ms.
- **D-E08-56:** en «Ranking» la pantalla sigue llamándose «Muro» y «Esta semana» es el título del segmento.
- **D-E08-57:** el nombre de la Familia se ve como en Clan y se oye con «Familia» delante.
- **D-E08-58:** la última respuesta del ranking se queda hasta que llega otra.
- **D-E08-59:** un nombre largo de Familia ocupa las líneas que necesite (`DESIGN.md` todavía dice «hasta dos líneas»).
- **D-E08-65 a D-E08-68:** el mínimo de la barra es un `score` de 5, el día de llegada cuenta entero y el pie es «Da igual ser muchos o pocos: cuenta jugar cada día». La frase del lunes de D-E08-65 la cambian D-E08-69 y D-E08-70.
- **D-E08-69:** el lunes sale entera la semana que acaba de terminar, como «La semana pasada».
- **D-E08-70:** la frase «Aún no hay días que contar» sale solo si nadie pudo jugar.
- **D-E08-71:** el lunes, quien llega y quien se retira cuentan con las mismas reglas.
- **D-E08-72 y D-E08-77:** «Lo de hoy se cuenta mañana» va bajo el título de la semana.
- **D-E08-73:** con colores forzados, la barra se lee por su fondo.
- **D-E08-74:** a quien se retira mientras lee el ranking le llega esa última respuesta.
- **D-E08-76:** mientras nadie ha jugado no se ve ni se oye ninguna posición.

D-E08-60 y D-E08-61 están sustituidas. Ya decididas por el responsable de producto el 2027-01-01, sin revisión pendiente: D-E08-62 (solo cuentan los días terminados), D-E08-63 (quien llega cuenta desde ese día), D-E08-64 (quien ha jugado tiene algo de barra) y D-E08-75 (se acepta lo que el ranking deja deducir).

## Épica E09 – Caromagotchi instalable

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/epic-caromagotchi-instalable.md`. Los pasos 4 y 5 necesitan la 9.1 en `preview` y los pasos 6 a 9 y 13, la 9.2. Del responsable de producto son el arte (UXQ-95), aprobado, y D-E09-28, el icono de aviso, cuyo dibujo falta por aprobar (paso 14). De D-E09-01 a D-E09-27 ninguna es suya todavía. En los móviles, solo datos inventados. El push vacía la D1 de `preview`: antes de probar, arrancar de nuevo el Clan (pasos 1 a 3 de la historia 1.5) y borrar después el secreto de operador. No instalar el juego en tabletas compartidas (R-E09-03).

**Desplegar `preview` a mano sin vaciar la base** (pasos 7 y 8). Un push cierra todas las sesiones, así que no sirve para comprobar que se conservan. Con la sesión de Wrangler iniciada, desde la rama ya desplegada y con la dirección de `preview` en la variable `PREVIEW_ORIGIN` de la terminal, sin escribirla en ningún archivo (orden tomada de `ci.yml`, sin probar a mano):

```bash
export CLOUDFLARE_ENV=preview
pnpm build && pnpm --filter @caromagotchi/web exec wrangler deploy --var "PUBLIC_ORIGIN:$PREVIEW_ORIGIN"
```

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Revisar D-E09-21 (la tarjeta cuenta como vista con la mitad a la vista), D-E09-22 (tras la recarga sola se ve el primer Carogotchi) y D-E09-23 (ofrecer instalar desde el primer día), que toman la recomendación de UXQ-162 a UXQ-164, D-E09-24 (sin recarga sola sin conexión ni con «Reintentar» a la vista), D-E09-25 (antes de recargar se comprueba que el servidor responde), D-E09-26 (mientras llega la página nueva, la antigua no acepta nada) y D-E09-27 (la pantalla de carga que ha fallado también se recarga) | `EXPERIENCE.md`, «Open Questions», Épica E09 | Nada espera en la construcción; D-E09-23, antes de la 1.6 | pendiente |
| 2. Aprobar el arte: el icono de la aplicación y los pictogramas `install-share` e `install-add` (UXQ-95) | `DESIGN.md`, «Instalación (E09)»; `apps/web/public/icons/` y la última línea de `docs/art/hoja-de-contacto.png` | El push de la 9.1 | hecho el 2027-01-01 |
| 3. Revisar D-E09-01 a D-E09-08, R-E09-01 a R-E09-03, UXQ-87 a UXQ-94, D-E09-10 a D-E09-20 y lo marcado como PINNED o «Decidido por el orquestador» en `apps/api/test/CONTRACTS-9.1.md` y `CONTRACTS-9.2.md`, responder UXQ-165 a UXQ-167 (no bloquean) y cambiar en el PRD el disparador de E09 si se confirman el orden (D-E09-09) y ofrecerlo desde el primer día (D-E09-23) | `epic-caromagotchi-instalable.md`, su diseño y `EXPERIENCE.md`, «Open Questions», Épica E09 | Cerrar las decisiones provisionales | pendiente |
| 4. **Historia 9.1.** En un Android real con Chrome: «Yo», «Instalar», aceptar; comprobar el aviso, que la fila desaparece, el icono recortado por el lanzador y el nombre entero «Caromagotchi» | La URL de `preview` | E09-REQ-20 | pendiente |
| 5. **Historia 9.1.** En un iPhone real con muesca y Safari: seguir los tres pasos de la hoja y comprobar que cada texto corresponde a lo que se ve, que nada queda bajo la muesca ni bajo el indicador de inicio (Casa, teclado de PIN, una hoja y la banda sin conexión) y el icono y el nombre. Repetir los pasos con Chrome de iPhone. Abrir además el enlace desde dentro de una aplicación de mensajes, sin pasar a Safari: ver si salen la fila y la tarjeta y si allí se pueden seguir los pasos; si no, anotarlo para decidir un texto como «Ábrelo en Safari» | La URL de `preview` | E09-REQ-20 y E09-REQ-09 | pendiente |
| 6. **Historia 9.2.** Abrir el juego instalado: en Android, entra sin pedir nada; en iPhone pide código, perfil y PIN una vez, con la línea «¿No tienes el código?», y no los vuelve a pedir al cerrarlo del todo y abrirlo tres veces, una al día siguiente. Sin ningún push en medio | La URL de `preview` | E09-REQ-41 | pendiente |
| 7. **Historia 9.2.** Cambiar algo que se vea en una copia local, desplegar a mano como arriba, volver a la aplicación en Casa dos veces y comprobar en los dos móviles que se ve el cambio y que no se pide entrar. Después, desplegar otra vez la rama sin el cambio | Las órdenes de arriba | E09-REQ-41 y E09-REQ-42 en real | pendiente |
| 8. **Historia 9.2.** Ensayar el apagado antes de la 1.6: desplegar a mano con `export SW_DISABLED=1`, abrir el juego dos o tres veces con un par de segundos entre una y otra, o alguna más, hasta que deje de abrir sin conexión; poner el modo avión y comprobar que ya no abre; después, `unset SW_DISABLED` y desplegar de nuevo | Las órdenes de arriba | E09-REQ-31 en real | pendiente |
| 9. **Historia 9.2.** En los dos móviles, modo avión y abrir el juego instalado: el huevo con «No hay conexión» y «Reintentar»; al quitarlo, entra solo | La URL de `preview` | E09-REQ-32 | pendiente |
| 10. Tras el primer despliegue, comprobar las cabeceras en el borde: `sw.js` y el manifiesto con `no-cache` y los iconos con un día | `curl -sI "$PREVIEW_ORIGIN/sw.js"`, `curl -sI "$PREVIEW_ORIGIN/manifest.webmanifest"` y `curl -sI "$PREVIEW_ORIGIN/icons/icon-192.png"` | E09-REQ-08 y E09-REQ-30 | pendiente |
| 11. Si algún día hay que apagarlo de verdad: variable del repositorio a `1`, desplegar, comprobar y volver a `0` | `gh variable set SW_DISABLED --body 1` y, después, `gh variable set SW_DISABLED --body 0` | Retirar un service worker defectuoso | solo si hace falta |
| 12. Antes de abrir `production`, borrar de los móviles de prueba la aplicación instalada desde `preview`: tiene el mismo nombre e icono | Los móviles de prueba | No confundir las dos | pendiente |
| 13. **Historia 9.2.** En el Android, al instalar desde «Yo», medir cuánto tarda en salir «¡Listo! Ya está en tu pantalla» tras aceptar: la recarga sola lo espera 60 s como mucho. En los dos móviles, abrir además el juego en una ventana privada y cuidar una vez: funciona igual | La URL de `preview` | R501 y R506 de `CONTRACTS-9.2.md` en real | pendiente |
| 14. Aprobar el icono de aviso `warning`, que sustituye al «!» escrito delante de los avisos (D-E09-28), y decir si «✓» y «✕», que siguen siendo caracteres, pasan también a icono (UXQ-16) | `DESIGN.md`, «Icono de aviso (16×16)», la última línea de `docs/art/hoja-de-contacto.png` y las capturas de la 9.2 | El push de la 9.2 | pendiente |
| 15. **Antes de publicar en `production` (historia 1.6), en el commit que se publica.** Pasar las pruebas del service worker contra la versión compilada, que `pnpm e2e:all` se salta; comprobar que la compilación de `production` recibe `SW_DISABLED`; repetir en un móvil los pasos 7 y 8; repetir el paso 10 con la dirección de `production`; y, con el juego abierto en un Android y en un iPhone, publicar una versión y volver a la anterior | `E2E_TARGET=preview pnpm --filter @caromagotchi/e2e exec playwright test specs/service-worker.spec.ts` y los pasos 7, 8 y 10 | Publicar en `production` | pendiente |

## Épica E12 – Invitar con un código QR

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-invitar-con-qr/epic-invitar-con-qr.md`. Va después de E09 y antes de E11. Toda la épica va en una sola pull request: los pasos 4 a 14 se hacen una vez, al final, con las tres historias en `preview`. Solo el paso 1 puede parar la construcción. En los móviles, solo datos inventados. El push vacía la D1 de `preview`: antes de probar, arrancar de nuevo el Clan (pasos 1 a 3 de la historia 1.5) y borrar después el secreto de operador. Los pasos están sin probar: el cierre de la épica los confirma. No publicar capturas de un código QR que siga vivo.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Responder PQ-E12-9 (qué ve quien acaba de crear su Familia) y PQ-E12-10 (cuántas invitaciones vivas por Familia). PQ-E12-1 a PQ-E12-8 quedaron respondidas el 2027-01-01 | `epic-invitar-con-qr.md`, «Preguntas abiertas» | PQ-E12-9, el commit de contratos de la 12.3; PQ-E12-10 no para nada, pero mejor antes de las pantallas de la 12.1 | pendiente |
| 2. Revisar D-E12-06 a D-E12-39 y UXQ-168 a UXQ-173 y cambiar en el PRD lo que lista la épica | `epic-invitar-con-qr.md`, «Decisiones» y «Notes», su diseño técnico, su diseño de pantallas y el PRD | Cerrar las decisiones provisionales | pendiente |
| 3. **Las tres historias.** Aprobar las pantallas y los textos nuevos y, en la 12.2, el aspecto del código QR, el icono `invite` y el uso de `install-share` en «Compartir» | `ux-epic-invitar-con-qr.md`, capturas en local y `docs/art/hoja-de-contacto.png` | El push de la épica | pendiente |
| 4. **Historia 12.1.** Enviar un enlace de invitación por la mensajería de siempre y abrirlo en un Android y en un iPhone reales, también sin salir de la aplicación de mensajes: se ve la llegada, la barra de direcciones no enseña el código y, al cerrar y volver a abrir el navegador, la sesión sigue | La URL de `preview` | E12-REQ-10 y E12-REQ-13 en real; R-E12-03 | pendiente |
| 5. **Historia 12.2.** Escanear el código QR de otra pantalla con la cámara de un Android real y de un iPhone real, con el brillo normal y bajo, y crear un perfil | La URL de `preview` | E12-REQ-34 | pendiente |
| 6. **Historia 12.2.** Imprimir una captura del código QR, de unos 4 cm de lado, y escanearla con los dos móviles; destruir el papel y anular la invitación | La URL de `preview` y una impresora | E12-REQ-34 | pendiente |
| 7. **Historia 12.2.** Tocar «Compartir» en los dos móviles: se abre la hoja del sistema, el mensaje lleva el enlace y ningún nombre, y cancelar no da error | La URL de `preview` | E12-REQ-31 en real | pendiente |
| 8. **Historia 12.2.** Con el juego instalado en los dos móviles, escanear y anotar si se abre la aplicación o el navegador; repetir en el Android con la aplicación ya abierta en Casa y comprobar que sale la llegada y que «Ahora no» vuelve a Casa. En el iPhone, entrar en la aplicación instalada escribiendo el código y, otra vez, pegando el enlace | La URL de `preview` | E12-REQ-19 y E12-REQ-57 en real; R-E12-04 | pendiente |
| 9. **Historia 12.3.** Con dos móviles: el Administrador del Clan invita, la otra persona crea la Familia «Olivo Dos», invita desde «Mi Familia» y comprueba que no puede tocar «Olivo Uno». Escanear otra vez el primer código QR: «Este enlace ya no vale» | La URL de `preview` | E12-REQ-39 a E12-REQ-44 en real | pendiente |
| 10. **Historia 12.3.** Ensayar una invitación filtrada: en Clan (administración), sobre la Familia recién creada, «Anular» el código, «Cerrar sesiones», retirar a sus Miembros y «Cambiar nombre», en ese orden; comprobar en su móvil, tras los dos primeros, que ya no entra | La URL de `preview` | E12-REQ-52; R-E12-02 | pendiente |
| 11. **Historia 12.1.** Mirar la vista previa que pinta la mensajería al pegar el enlace: solo el nombre del juego, sin Familia, Clan ni personas. Después, mirar el historial del navegador y el de la cámara y anotar si guardan el enlace entero | La URL de `preview` | Confirmar los riesgos aceptados del diseño, «El enlace y el código QR» | pendiente |
| 12. **Historia 12.2.** Abrir el código QR en un móvil pequeño, en horizontal y con el texto del sistema al máximo: se ve entero y se lee | La URL de `preview` | E12-REQ-26 en real | pendiente |
| 13. **Historia 12.1.** En el iPhone, con Safari, sin conexión y con el juego abierto antes: abrir un enlace, ver la llegada con «No hay conexión», recuperar la red y entrar | La URL de `preview` | E12-REQ-22 en real | pendiente |
| 14. Confirmar si el tope de dos historias `built` sin verificar se cuenta al abrir la épica siguiente, porque una pull request con tres historias lo supera | `docs/process/epic-loop.md`, «Pasos humanos» | La regla del loop | pendiente |

## Épica E11 – Revisión de seguridad en profundidad

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-revision-de-seguridad/epic-revision-de-seguridad.md`. Orden de lo que queda, decidido por el responsable de producto el 2027-01-01: E09, E12 (códigos QR), E11, la historia 1.6 y, tras el lanzamiento, E10. Los pasos 2 y 3 van antes de cerrar la 11.1. Las órdenes están sin probar: cada historia las confirma al refinarse.

**El detalle de un hallazgo sin arreglar no se escribe aquí**, ni en ningún otro archivo, rama, pull request o incidencia del repositorio: vive en el registro privado, la carpeta `.security/` del checkout principal, que nunca se confirma. Este archivo es público: en la columna «Estado» se anota solo `hecho` y la fecha.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Responder PQ-E11-1 a PQ-E11-7 | `epic-revision-de-seguridad.md`, «Preguntas respondidas» | Refinar la épica | hecho el 2027-01-01 |
| 2. Revisar D-E11-02 a D-E11-08 y decidir si el PRD recoge E11 en su Epic Map (D-E11-01 ya es del responsable de producto) | `epic-revision-de-seguridad.md`, «Decisiones», y el PRD | Cerrar las decisiones provisionales | pendiente |
| 3. **Historia 11.1.** Confirmar las prioridades del modelo de amenazas. La carpeta del registro privado, `.security/`, ya existe en la raíz del checkout principal y git la ignora | `export CARO_SECURITY_DIR="$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")/.security"` da su ruta desde cualquier worktree | Todas las historias de E11 | pendiente |
| 4. **Historia 11.6.** Activar el análisis de secretos de GitHub y su bloqueo al subir, y leer las alertas. Si aparece un secreto real: primero revocarlo y sustituirlo, después pensar en el historial | GitHub, Settings, «Code security»; `gh api 'repos/{owner}/{repo}/secret-scanning/alerts'` | E11-REQ-36 y E11-REQ-38 | pendiente |
| 5. **Historia 11.6.** Con el resultado del análisis, decidir si se pide al soporte de GitHub purgar las referencias de pull requests cerradas («Historial del repositorio», más abajo) | El formulario de soporte de GitHub | E11-REQ-36 | pendiente |
| 6. **Historia 11.7.** Recorrer la lista de la cuenta: segundo factor de cada acceso, miembros, alcance y caducidad de cada token y quién puede desplegar, leer D1 y leer registros | Panel de Cloudflare, «Manage Account» y «API Tokens»; la lista la da la 11.7 | E11-REQ-41 | pendiente |
| 7. **Historia 11.8.** Recorrer la lista del repositorio: protección de `main`, quién aprueba, fusiona y lanza flujos, permisos por defecto y aprobación de flujos de forks | GitHub, Settings, «Rules», «Actions» y «Collaborators»; `gh api 'repos/{owner}/{repo}/rulesets'` y `gh secret list` | E11-REQ-50 | pendiente |
| 8. **Historia 11.8.** Abrir desde un fork la pull request inocua que prepara la historia, sin explicar en ella qué se comprueba, y cerrarla después | GitHub, desde otra cuenta | E11-REQ-48 | pendiente |
| 9. **Historia 11.11.** Aceptar o cambiar lo que un Miembro puede hacerle a otro. El tope del peor día de la 11.9 ya está fijado: la mitad de la cuota diaria (PQ-E11-6) | La lista que entrega la historia, en el registro privado | E11-REQ-70 | pendiente |
| 10. **Historia 11.10.** Aceptar lo que un Miembro deduce de otro y leer lo que contradiga que el nombre es el único dato personal (PQ-E11-7), también que retirar conserva el nombre y que una Familia no se puede quitar. No hay consulta legal (PQ-E11-2) | La lista que entrega la 11.10 | E11-REQ-61, E11-REQ-62 y E11-REQ-65; las copias de la 1.6 | pendiente |
| 11. **Historia 11.12.** Activar los avisos privados de vulnerabilidades del repositorio, que son el contacto de `SECURITY.md` (PQ-E11-3), y comprobar desde otra cuenta que se ve «Report a vulnerability» | GitHub, Settings, «Advanced Security», «Private vulnerability reporting», o `gh api -X PUT 'repos/{owner}/{repo}/private-vulnerability-reporting'` | E11-REQ-75 | pendiente |
| 12. **Historia 11.12.** Hacer el simulacro en `preview` con la guía delante y sin ayuda, mejor desde un móvil y alguien que no la haya escrito | `docs/security/guia-de-incidentes.md`, que crea la historia | E11-REQ-73 y E11-REQ-76 | pendiente |
| 13. **Historia 11.13.** Leer la política vigente de Cloudflare sobre pruebas en recursos propios y autorizar por escrito la ventana, el objetivo y el volumen | La documentación de Cloudflare; la autorización, en el registro privado | E11-REQ-77 | pendiente |
| 14. **Historia 11.13.** Arrancar el Clan inventado de `preview` (pasos 1 a 3 de la historia 1.5) y no subir nada al repositorio durante la ventana: una pull request vacía `preview` | `preview` | La prueba dinámica | pendiente |
| 15. **Historia 11.13.** Al acabar, borrar el secreto de operador, vaciar `preview` y comprobarlo | `pnpm --filter @caromagotchi/api exec wrangler secret delete OPERATOR_TOKEN --env preview` y, después, `pnpm --filter @caromagotchi/api exec wrangler secret list --env preview` | E11-REQ-82 | pendiente |
| 16. **Historia 11.14.** Aceptar por escrito, con fecha y motivo, cada hallazgo medio sin arreglar y el riesgo residual, y aprobar el cierre de la épica | La lista única que entrega la 11.14, en el registro privado | La historia 1.6 | pendiente |
| 17. **Cada seis meses, tras E10 y antes de publicar un cambio de acceso, permisos, service worker o despliegue.** Abrir una sesión nueva de agente y darle la guía | `docs/process/revision-de-seguridad-periodica.md` | Mantener lo revisado (PQ-E11-5) | pendiente |

## Historial del repositorio

El 2026-12-31, a petición del responsable de producto, se reescribió el historial de `main` para que la dirección de correo de autor y de quien confirma cada commit sea su dirección personal. Los ids de commit que citan los documentos se actualizaron a los nuevos y se borraron las once ramas remotas ya fusionadas. Las referencias de las pull requests cerradas en GitHub todavía guardan los commits antiguos y solo el soporte de GitHub puede purgarlas.
