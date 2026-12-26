# Caromagotchi

Caromagotchi es un juego web privado de mascotas virtuales para el clan Caro, con criaturas, nombres y arte originales. Cada miembro adopta, cuida y colecciona Carogotchis, unas mascotas en pixel art, dentro de su familia. Los Carogotchis de familias distintas se visitan, se ayudan y se hacen amigos sin necesidad de coincidir a la vez, y algunas especies solo nacen de esa amistad. No está pensado para personas ajenas al clan.

## Estado actual

- La planificación está hecha: PRD, sistema UX, arquitectura y el desglose en diez épicas (E01–E10).
- La épica E01, «Entrar en el clan», está en curso.
- Funciona la entrada del Administrador del Clan: Código de Familia, perfil, PIN, elección de un PIN nuevo y una Casa provisional con «Salir». El operador arranca el Clan y rescata a su Administrador, y `GET /api/health` lee la base de datos.
- La entrada está protegida: esperas y bloqueo tras PIN erróneos, rechazo de PIN fáciles, límite de peticiones por dirección IP y caducidad de la sesión, más corta en un dispositivo compartido.
- Todavía no existen: perfiles nuevos, «Yo», la gestión de Familias y Miembros (tampoco anular códigos ni restablecer desde una pantalla un PIN bloqueado) ni los Carogotchis.
- Hay un entorno `preview`, solo con datos inventados: las historias 1.1 y 1.5 están verificadas allí y la 1.4 todavía no. No hay entorno de producción. Lo que falta por hacer a una persona está en [Pasos humanos](docs/process/pasos-humanos.md).

## Requisitos

- Node.js 24 (ver [.node-version](.node-version)).
- pnpm 12.31.0 (fijado en [package.json](package.json)).
- [uv](https://docs.astral.sh/uv/), solo para consultar los tickets.

No hace falta cuenta de Cloudflare ni ningún secreto para trabajar en local.

## Primeros pasos

Todos los comandos se ejecutan desde la raíz del repositorio.

```sh
pnpm install       # instala las dependencias
pnpm db:migrate    # aplica las migraciones a la base D1 local
pnpm dev           # migra y arranca web y API
```

La aplicación queda en <http://localhost:5173> y la comprobación de salud en <http://localhost:5173/api/health>.

En una base vacía no hay ningún Clan. Con `pnpm dev` en marcha, se arranca así (imprime el Código de Familia y el PIN temporal):

```sh
TOKEN=$(sed -n 's/^OPERATOR_TOKEN=//p' apps/api/.dev.vars)
curl --fail-with-body -X POST http://localhost:5173/api/operator/bootstrap \
  -H "Authorization: Bearer $TOKEN" -H 'Origin: http://localhost:5173' \
  -H 'Content-Type: application/json' \
  -d '{"familyName":"Caro Uno","adminDisplayName":"Inventado","adminAvatarId":"avatar-1"}'
pnpm seed:invented --local   # opcional: añade Familias y Miembros inventados
```

## Comprobaciones

```sh
pnpm lint          # Biome: formato y reglas, sin modificar archivos
pnpm typecheck     # genera los tipos del Worker y comprueba todos los proyectos
pnpm test          # pruebas unitarias y de integración de la API y de los contratos (Vitest, D1 local)
```

Las pruebas de extremo a extremo usan Playwright en tamaño móvil y de escritorio. La primera vez hay que instalar el navegador:

```sh
pnpm --filter @caromagotchi/e2e exec playwright install chromium
pnpm e2e           # arranca pnpm dev si no hay nada escuchando en el puerto 5173
```

Para probar la versión compilada, `pnpm e2e:preview` la construye, la sirve en <http://localhost:4173> y lanza las pruebas contra ella.

## Estructura del repositorio

```text
apps/            aplicaciones: web (Preact) y api (Worker de Cloudflare con Hono y D1)
packages/        código compartido: hoy solo contracts, los esquemas comunes
e2e/             pruebas de navegador con Playwright
docs/            proceso de trabajo
_bmad-output/    documentos de producto, diseño, arquitectura y tickets
_bmad/           configuración y scripts del método BMad
.github/         integración continua y despliegue a preview
```

## Dónde está el plan

- [Requisitos de producto (PRD)](_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md)
- [Sistema UX](_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/ux-system-caromagotchi.md), con el [diseño visual](_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md) y la [experiencia](_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md)
- [Maquetas](_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/)
- [Columna de arquitectura](_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md)
- [Decisión de alojamiento](_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md): Cloudflare como principal y AWS como reserva designada, sin construir
- [Árbol de tickets](_bmad-output/initiative-caromagotchi/tickets/)
- [Loop por épica](docs/process/epic-loop.md), las seis fases que sigue cada épica

Para ver el estado de los tickets:

```sh
uv run _bmad/method/scripts/tickets.py --project-root . status   # también: next, trace
```

## Despliegue

Los entornos, el despliegue y las copias previstas están descritos en [Structural seed and operations](_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md#structural-seed-and-operations). La CI despliega `preview` en cada pull request, después de vaciar su base de datos; el despliegue a producción aún no existe. Los pasos que necesitan a una persona (cuentas, secretos, arranque del Clan y comprobaciones) están en [Pasos humanos](docs/process/pasos-humanos.md).
