# Pasos humanos

Cola única de los pasos que solo puede hacer una persona, según la sección «Pasos humanos» de `docs/process/epic-loop.md`.

**Historias `built` sin verificar en un entorno real: 0. El tope es 2.** Las historias 1.1 y 1.5 se verificaron en `preview` el 2026-12-26: despliegue desde la CI, cabeceras, arranque del Clan y entrada desde un móvil. Quedan abiertos los pasos marcados `pendiente` más abajo, que no bloquean el loop.

**Aviso: no dejar que personas reales usen `preview` antes de la historia 1.4.** Hasta entonces, los intentos de adivinar un PIN o un Código de Familia no tienen límite.

Una historia está `built` cuando pasa la fase 5 del loop y `done` cuando además sus pasos humanos están hechos. Al llegar al tope, el loop se detiene y pide al product owner que complete esta lista antes de empezar otra historia.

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

`curl` de los pasos 3 y 6, con el subdominio `workers.dev` de la cuenta y sin barra final:

```sh
PREVIEW_ORIGIN="https://caromagotchi-preview.<subdomain>.workers.dev"
curl --fail-with-body -X POST "$PREVIEW_ORIGIN/api/operator/bootstrap" \
  -H "Authorization: Bearer $OPERATOR_TOKEN" -H "Origin: $PREVIEW_ORIGIN" \
  -H 'Content-Type: application/json' \
  -d '{"familyName":"Caro Uno","adminDisplayName":"Inventado","adminAvatarId":"avatar-1"}'
```

## Historia 1.4 – El PIN y la sesión resisten a quien no es su dueño

Esta sección no cuenta para el tope hasta que la historia 1.4 esté construida: su paso solo se puede hacer cuando exista el limitador.

| Paso | Comando o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Comprobar que el limitador por IP (binding de Rate Limiting) está disponible en el plan Workers Free (lo asigna el plan de oleadas de la épica) | Panel y documentación de Cloudflare; comando por confirmar al cerrar la historia 1.4 | Confirmar E01-REQ-33 sin coste (OKR-5) | pendiente |
