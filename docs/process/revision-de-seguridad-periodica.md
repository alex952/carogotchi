# Revisión de seguridad periódica

Esta guía es el encargo completo para una sesión nueva de agente. No hace falta más contexto: léela entera y síguela en orden.

## Para qué

Caromagotchi es un juego web privado para un clan familiar, con niños. El código y los registros de la integración continua son públicos. La épica E11 revisó el sistema entero una vez; esta revisión ligera comprueba que lo cambiado desde entonces no ha abierto nada. No añade funciones ni repite E11.

## Cuándo

- Cada seis meses. El responsable de producto dijo «bianualmente» el 2027-01-01 y se apuntó como dos veces al año.
- Una vez al terminar E10.
- Antes de publicar un cambio que toque el acceso, los permisos, el service worker o el despliegue.

## Reglas

1. **El repositorio es público.** En un commit, una rama, una pull request, una incidencia o un registro de CI no entra ningún secreto, nombre real, dirección del despliegue ni correo.
2. **El detalle de un hallazgo sin arreglar vive solo en `.security/`**, en la raíz del checkout principal. Git la ignora por su archivo local de exclusiones. Antes de escribir en ella, comprueba que `git check-ignore` la reconoce. En lo público, un hallazgo es solo su id.
3. **Solo local y `preview`, nunca `production`.** Sin pruebas de carga contra un entorno desplegado y siempre con datos inventados. Abrir o actualizar una pull request vacía la base de `preview`.
4. **No reescribas el historial, no fusiones y no despliegues** sin que el responsable de producto lo diga en esa sesión. Un secreto publicado se revoca primero, y lo hace una persona.
5. **Reparte por nivel de modelo**, siempre con el modelo escrito al lanzar el agente: Haiku para inventarios y para ejecutar órdenes, Sonnet para pruebas y arreglos acotados, Opus para acceso, permisos, criptografía, service worker y el juicio de cada hallazgo. Un segundo agente reproduce cada hallazgo alto o crítico.
6. **Evidencia, no afirmaciones.** Lo que no se haya podido comprobar se anota como `NOT VERIFIED`, con el motivo.
7. **Esta sesión revisa, no arregla.** Los arreglos se proponen y esperan la respuesta del responsable de producto.

## Preparación

1. Lee `AGENTS.md`, las decisiones AD-11 a AD-16, AD-18, AD-19 y AD-22 de `_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md` y, cuando existan, `docs/security/modelo-de-amenazas.md`, `docs/security/cobertura.md` y `docs/security/informe-e11.md`.
2. Trabaja en un worktree propio desde `origin/main`, como dice `AGENTS.md`.
3. Busca el commit de la última revisión en `docs/security/revisiones.md`. Si el archivo no existe, es la primera: usa el commit de cierre de E11 o, si E11 no ha terminado, el primero del repositorio.
4. Prepara la terminal. La dirección de `preview` la da una persona y no se escribe en ningún archivo.

```bash
export CARO_SECURITY_DIR="$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")/.security"
export LAST_REVIEW=<commit>
export REVIEW_DIR="$CARO_SECURITY_DIR/$(date +%F)"
git -C "$(dirname "$CARO_SECURITY_DIR")" check-ignore -q .security/x && mkdir -p "$REVIEW_DIR"
pnpm install --frozen-lockfile
```

## Comprobaciones

En este orden. Cada una acaba en «sin hallazgos», en hallazgos con ficha o en `NOT VERIFIED`.

### 1. Dependencias y archivo de bloqueo

- `pnpm audit` y `pnpm audit --prod`. Un aviso alto o crítico acaba en actualización propuesta o en la prueba de que no afecta.
- `git diff "$LAST_REVIEW"..HEAD -- pnpm-lock.yaml pnpm-workspace.yaml package.json '*/package.json'`. Por cada paquete nuevo: quién lo pide, origen, huella y si ejecuta guiones al instalarse.
- `@cloudflare/vite-plugin` sigue en 1.x a propósito (`AGENTS.md`, «Known pitfalls»): no propongas subirlo sin más.

### 2. Secretos en el árbol y en el historial

- El repositorio no trae un buscador de secretos. Usa uno reconocido, como `gitleaks`, con versión fijada, instalado fuera del repositorio y con la salida censurada. Comprueba sus opciones con `--help`:

```bash
gitleaks dir . --redact --report-path "$REVIEW_DIR/secretos-arbol.json"
gitleaks git . --redact --log-opts="$LAST_REVIEW..HEAD" --report-path "$REVIEW_DIR/secretos-historial.json"
```

- Busca además direcciones del despliegue, correos y nombres reales en lo cambiado. `apps/api/test/node/no-built-in-names.test.ts` cubre solo los nombres fijados en el código.
- `apps/api/.dev.vars.example` lleva valores inventados: confirma que lo siguen siendo.

### 3. GitHub Actions

Mira cada archivo de `.github/workflows/` y `.github/scripts/`:

- cada `uses:` viene de un origen esperado y se fija como decidió la historia 11.8 (cuando exista);
- `permissions` es el mínimo y ningún trabajo lo amplía sin motivo;
- no hay disparadores que den secretos a una pull request de un fork (`pull_request_target`, `workflow_run`), y el trabajo `preview` conserva su condición de mismo repositorio;
- ningún texto de una pull request se ejecuta dentro de un `run:`.

`apps/api/test/node/ci-workflow.test.ts` comprueba una parte.

### 4. Configuración y cabeceras

- `apps/api/wrangler.jsonc`: en cada entorno, `workers_dev: true` y `preview_urls: false`; un `ratelimits` propio con su `namespace_id`; `invocation_logs: false`; una base propia. `apps/api/test/node/worker-config.test.ts` comprueba una parte.
- `apps/web/public/_headers`: la CSP sigue siendo `default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`, con `Referrer-Policy` y `X-Content-Type-Options`. Toda relajación necesita una decisión escrita.
- `apps/api/src/http/app.ts` envía las mismas cabeceras en la API.

### 5. Política contra rutas

- Saca del código, no de los documentos, la lista de rutas de `apps/api/src/http/*-routes.ts` y crúzala con la tabla de `apps/api/src/http/policy.ts`. Toda ruta tiene una `action` y lo que no aparece se deniega.
- Cruza la tabla con la matriz de permisos del diseño de cada épica (`arch-epic-*.md`). Una diferencia es un hallazgo, no una corrección del documento.
- Lanza `policy.unit.test.ts`, `routes.unit.test.ts` y `pipeline.unit.test.ts`, de `apps/api/src/http/`.

### 6. Lo nuevo contra el modelo de amenazas

```bash
git diff --stat "$LAST_REVIEW"..HEAD -- apps/api/src/http apps/api/migrations packages/contracts/src
git diff "$LAST_REVIEW"..HEAD -- apps/web/src | grep -nE '^\+.*(localStorage|sessionStorage|indexedDB|caches|BroadcastChannel|document\.cookie)'
```

- Cada ruta, tabla, columna y clave de almacenamiento nuevas tienen su fila en `docs/security/modelo-de-amenazas.md` (cuando exista) o en la sección de amenazas del diseño de su épica. Si faltan, es un hallazgo.
- Las invitaciones por enlace y código QR de E12 (cuando existan): el secreto solo va detrás de `#`, D1 guarda su huella y todas las negativas son iguales.
- Ningún dato personal nuevo además del nombre y el avatar (INV-6).

### 7. Service worker

Cuando exista la historia 9.2. Sus reglas son absolutas: no responde ni guarda nada de `/api`, nada que no sea `GET` y nada de otro origen.

- Lanza su prueba de Node con peticiones aleatorias. Si no existe, escríbela en `$REVIEW_DIR` contra el código compilado, con rutas, métodos, mayúsculas, codificaciones y fragmentos raros, y propón quedártela.
- Confirma que el apagado con `SW_DISABLED` sigue conectado al despliegue.

### 8. Lo que sirve `preview`

Con la dirección en `PREVIEW_ORIGIN`, sin escribirla en ningún informe público:

```bash
curl -sI "$PREVIEW_ORIGIN/"
curl -sI "$PREVIEW_ORIGIN/sw.js"
curl -sI "$PREVIEW_ORIGIN/manifest.webmanifest"
curl -si "$PREVIEW_ORIGIN/api/health"
curl -si "$PREVIEW_ORIGIN/api/me"
```

- Las cabeceras de seguridad llegan en la página y en la API. `/sw.js` (cuando exista) llega como JavaScript y con `no-cache`, no como la página.
- `/api/me` sin sesión responde `unauthenticated`, sin pila, SQL ni versiones.

### 9. Registros

- Recorre en local las rutas, también las que fallan, y lee lo que escribe `apps/api/src/http/app.ts`: solo los campos de AD-16. Ningún cuerpo, cookie, nombre, PIN, código, invitación, IP ni `User-Agent`.
- Los tipos de `apps/api/src/features/clan/security-log.ts` guardan solo ids.

### 10. Riesgos aceptados

- Relee la lista de riesgos aceptados de la historia 11.14 (cuando exista; su detalle está en `.security/`). Por cada uno: ¿sigue siendo cierto el motivo? ¿Ha cambiado algo que lo agrave?
- Un motivo que ya no vale vuelve a ser un hallazgo.

## Puertas

Lánzalas al final, en este orden, y anota el resultado de cada una tal como sale:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm art:check
pnpm e2e:ci
```

`pnpm e2e:ci` cambia la base local de siempre y necesita libre el puerto 4173. Lanza una sola suite de navegador a la vez en la máquina.

## Informe

**Privado, en `.security/<fecha>/informe.md`.** Una ficha por hallazgo:

| Campo | Qué lleva |
|---|---|
| Id | `H-<fecha>-NN` |
| Severidad | Crítico, Alto, Medio, Bajo o Informativo, como los define la épica E11 en «Cómo se tratan los hallazgos» |
| Lugar | `archivo:línea` |
| Escenario | Quién lo hace, qué necesita y qué consigue |
| Evidencia | Los pasos exactos para repetirlo |
| Arreglo propuesto | El cambio más pequeño y la prueba que fallaría sin él |

Debajo, lo que quedó `NOT VERIFIED` y los riesgos aceptados que han cambiado.

**Público, una fila en `docs/security/revisiones.md`:** fecha, commit revisado y número de hallazgos por severidad. Nada más: ni títulos, ni archivos, ni pistas de qué está abierto. Crea el archivo si no existe y no lo subas hasta que el responsable de producto lo apruebe.

## Qué preguntar al terminar

En un solo lote, con tu recomendación en cada punto:

1. ¿Se arregla ya lo crítico y lo alto? Hasta entonces no se publica nada nuevo.
2. De lo medio, ¿qué se arregla y qué se acepta por escrito?
3. ¿Siguen valiendo los riesgos aceptados que han cambiado?
4. ¿Se puede subir la fila pública?
5. Lo que solo puede mirar una persona: ¿siguen bien los accesos y el segundo factor de Cloudflare y de GitHub, los tokens y su caducidad, la protección de `main` y los avisos privados de vulnerabilidades?
6. ¿Ha entrado o salido alguien que obligue a anular códigos o cerrar sesiones?
