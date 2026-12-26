# Pasos humanos

Cola única de los pasos que solo puede hacer una persona, según la sección «Pasos humanos» de `docs/process/epic-loop.md`.

**Historias `built` sin verificar en un entorno real: 1 (historia 1.1). El tope es 2.**

Una historia está `built` cuando pasa la fase 5 del loop y `done` cuando además sus pasos humanos están hechos. Al llegar al tope, el loop se detiene y pide al product owner que complete esta lista antes de empezar otra historia.

Los comandos se ejecutan desde la raíz del repositorio. El estado de cada paso es `pendiente` o `hecho`.

## Historia 1.1 – La plataforma portable despliega en preview

Origen: `_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/tickets/story-la-plataforma-portable-despliega-en-preview-result.md`.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Crear la cuenta de Cloudflare en Workers Free con segundo factor, dar acceso al product owner y registrar un subdominio `workers.dev` | Panel de Cloudflare | Todo lo demás de esta historia | pendiente |
| 2. Iniciar sesión con Wrangler | `pnpm --filter @caromagotchi/api exec wrangler login` | Crear la base D1 | pendiente |
| 3. Crear la D1 de `preview` y poner el id que imprime en `apps/api/wrangler.jsonc`, en lugar de `REPLACE_WITH_PREVIEW_D1_DATABASE_ID` | `pnpm --filter @caromagotchi/api exec wrangler d1 create caromagotchi-preview` | El job `preview`: sin el id, `.github/scripts/empty-d1.sh` rechaza `preview` y el despliegue se detiene. El cambio tiene que estar en la rama de la pull request | pendiente |
| 4. Crear un token de API limitado a esta cuenta con `Workers Scripts: Edit` y `D1: Edit` | Panel de Cloudflare | El paso 5 | pendiente |
| 5. Guardar el token como secreto del repositorio | `gh secret set CLOUDFLARE_API_TOKEN` | Vaciar, migrar y desplegar `preview` desde la CI | pendiente |
| 6. Guardar el id de la cuenta como secreto del repositorio (lo muestra `pnpm --filter @caromagotchi/api exec wrangler whoami`) | `gh secret set CLOUDFLARE_ACCOUNT_ID` | Igual que el paso 5 | pendiente |
| 7. Definir el origen de `preview`, sin barra final, con el subdominio del paso 1 | `gh variable set PREVIEW_ORIGIN --body "https://caromagotchi-preview.<subdomain>.workers.dev"` | El despliegue y la comprobación de salud de la CI | pendiente |
| 8. **Antes de abrir o actualizar la pull request con la historia 1.5:** definir el secreto `AUTH_PEPPER` de `preview` (64 caracteres hexadecimales, generados con `openssl rand -hex 32`) y guardarlo en el gestor de contraseñas. Si Wrangler avisa de que el Worker no existe y pregunta si lo crea, responder que sí | `pnpm --filter @caromagotchi/api exec wrangler secret put AUTH_PEPPER --env preview` | El despliegue de la CI: el Worker no arranca sin un `AUTH_PEPPER` válido | pendiente |
| 9. Autorizar el commit, el push y la pull request (el commit de la historia ya existe en la rama `epic/e01-entrar-en-el-clan`) | GitHub. Abrir o actualizar la pull request vacía la D1 compartida de `preview` | La primera ejecución de la CI en GitHub y el primer despliegue | pendiente |
| 10. Después de la ejecución, comprobar las URL de `preview`, la cabecera CSP y que Workers Logs no muestra registros de invocación | `curl -i "$PREVIEW_ORIGIN/"` y `curl -i "$PREVIEW_ORIGIN/api/health"` (con `PREVIEW_ORIGIN` definida en la terminal); panel de Cloudflare | Verificar en real los requisitos marcados `NOT VERIFIED` | pendiente |
| 11. Abrir una pull request con un test roto y confirmar que `preview` no se despliega | GitHub | Verificar E01-REQ-05 en real | pendiente |
| 12. Comprobar que el limitador por IP (binding de Rate Limiting) está disponible en el plan Workers Free (lo asigna el plan de oleadas de la épica). Se puede comprobar cuando la historia 1.4 añada el limitador | Panel y documentación de Cloudflare; comando por confirmar al cerrar la historia 1.4 | Confirmar E01-REQ-33 sin coste (OKR-5) | pendiente |

## Historia 1.5 – El Administrador del Clan abre el juego y entra con su PIN

La historia todavía no está construida: estos son los pasos conocidos hasta ahora. `AUTH_PEPPER` es el paso 8 de la historia 1.1, porque va antes de la pull request. Cada actualización de la pull request vacía la D1 de `preview`, así que hay que repetir el arranque y la siembra antes de probar. La CI no arranca el Clan ni siembra datos.

| Paso | Comando exacto o lugar | Qué desbloquea | Estado |
|---|---|---|---|
| 1. Con `preview` ya desplegado, definir `OPERATOR_TOKEN` solo para la operación (64 caracteres hexadecimales, generados con `openssl rand -hex 32`) | `pnpm --filter @caromagotchi/api exec wrangler secret put OPERATOR_TOKEN --env preview` | Las rutas de operador, que sin el secreto responden 404 | pendiente |
| 2. Arrancar el Clan | `POST /api/operator/bootstrap` sobre `preview`; comando por confirmar al cerrar la historia | El Código de Familia y el PIN temporal del Administrador del Clan | pendiente |
| 3. Borrar `OPERATOR_TOKEN` al terminar la operación | `pnpm --filter @caromagotchi/api exec wrangler secret delete OPERATOR_TOKEN --env preview` | Cerrar las rutas de operador | pendiente |
| 4. Cargar Familias y Miembros inventados (E01-REQ-151), después del arranque | Comando de siembra, comando por confirmar al cerrar la historia | Probar con datos inventados | pendiente |
| 5. En un móvil: canjear el código, cambiar el PIN temporal, salir y volver a entrar | La URL de `preview` | La verificación real de la historia | pendiente |
| 6. Repetir la entrada en Safari, porque en local no se puede probar (WebKit descarta las cookies `__Host-` sobre `http://localhost`) | La URL de `preview` en Safari | Verificar las cookies de sesión y de pase en Safari | pendiente |
