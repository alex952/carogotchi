# Caromagotchi

<img src="docs/assets/carogotchis.svg" width="656" alt="Ocho Carogotchis adultos en pixel art, con su nombre debajo. Arriba: Musguín, una mata de musgo con brotes; Nubelo, una nube con patitas y una gota; Rocalín, un canto rodado con hierba encima; y Chispín, una llama. Abajo: Caracola, que asoma de su concha; Lunilla, con antenas curvas y alas rosas; Trenzo, junto a su cola trenzada; y Farolete, un farolillo con patas.">

Caromagotchi es un juego web de mascotas virtuales para una familia extensa repartida en varias casas, desde los niños hasta los mayores. Cada Miembro adopta, cuida y colecciona Carogotchis, y los de Familias distintas se visitan, se ayudan y se hacen amigos sin necesidad de coincidir a la vez. Algunas especies solo nacen de esa amistad.

Es un juego privado, con criaturas, nombres y arte originales: no está pensado para personas ajenas al clan.

## Cómo se juega

**El cuidado de cada día.** Cada Carogotchi tiene hambre, higiene, felicidad y energía, que cambian con el paso del tiempo. Se le da de comer, se le baña, se juega con él, se le manda a dormir y se le cura cuando enferma. Al jugar y cuidar se ganan Objetos (comida, juguetes y medicinas), y las rachas e hitos de cuidado traen Huevos nuevos.

**Crecer y coleccionar.** Un Carogotchi nace como huevo, eclosiona en cría y con buenos cuidados llega a adulto. Cada Especie descubierta queda en el Carodex de quien la consigue, y la Familia ve su colección reunida.

<img src="docs/assets/ciclo-de-vida.svg" width="492" alt="La vida de Musguín, de izquierda a derecha: el huevo, el huevo que se rompe, la cría y el adulto.">

**Estar bien, triste, enfermo o dormido.** El estado se reconoce sin leer, por la postura, la cara y lo que rodea a la mascota, no solo por el color.

<img src="docs/assets/estados.svg" width="492" alt="Musguín adulto en cuatro estados: bien, de día y con los ojos abiertos; triste, con gesto caído bajo una nube de lluvia; enfermo, con manta y termómetro; y dormido, de noche, con los ojos cerrados y unas zetas.">

**Entre casas.** Ahí está el corazón del juego:

- Se visitan Carogotchis de la propia Familia o de otra, se les ayuda, se les envían Regalos y se les dejan Emotes, con límites diarios.
- Dos Carogotchis tienen Citas y suben su Amistad. Cuando son de Familias distintas, esa Amistad da un **huevo de amistad** a cada dueño.
- El Muro cuenta qué pasa en la Familia y en el Clan, con un ranking amistoso entre Familias. Al volver, cada uno ve quién cuidó de los suyos.

La aplicación se organiza en cinco pestañas: **Casa**, **Mochila**, **Clan**, **Muro** y **Carodex**.

**Lo que el juego no hace, a propósito:**

- Ningún Carogotchi muere: por mucho tiempo que pase, se recupera con cuidados.
- Sin dinero real, publicidad ni monetización.
- Sin registro público: se entra solo con la invitación de una Familia.
- Sin chat ni texto libre entre Miembros, solo Emotes predefinidos.
- Sin mercado de intercambio: un Regalo no se negocia.
- Sin aplicaciones nativas de tienda ni criaturas copiadas de otros productos.
- Datos personales mínimos: de cada persona, solo su nombre visible y su avatar.

### Las especies

El catálogo de lanzamiento es provisional, nombres incluidos.

| Rareza | Especies |
|---|---|
| Común | Musguín, Nubelo, Rocalín |
| Rara | Chispín, Caracola |
| Muy rara | Lunilla |
| De amistad | Trenzo, Farolete |

## Cómo está organizado

Un único **Clan** agrupa varias **Familias**. Cada **Miembro** pertenece a una sola Familia y cuida sus propios Carogotchis.

```mermaid
flowchart TD
    CLAN["Clan"] --> FA["Familia Olivo Uno"]
    CLAN --> FB["Familia Olivo Dos"]
    FA --> MA["Miembros"]
    FB --> MB["Miembros"]
    MA --> CA["Carogotchis"]
    MB --> CB["Carogotchis"]
    CA -. "visitas, ayudas y amistad" .- CB
```

| Rol | Qué hace |
|---|---|
| Administrador del Clan | Pone en marcha el juego, crea las Familias, emite sus códigos, designa a sus administradores, gestiona a cualquier Miembro y reactiva a quien se retiró |
| Administrador de Familia | Un adulto que da de alta, renombra y retira a los suyos y resuelve un PIN olvidado |
| Miembro | Cuida, colecciona y visita |

Para entrar en un dispositivo nuevo se escribe el **Código de Familia**, se elige el perfil (o se crea uno con «Soy nuevo») y se marca un **PIN personal** de cuatro cifras. Nadie puede cambiar el Carogotchi de otra persona salvo mediante las interacciones del juego y el cambio de nombre que hacen los administradores, y un Administrador de Familia solo gestiona a su propia Familia.

## Mapa del producto

El producto se divide en diez épicas. Las ocho primeras forman la primera versión y las dos últimas quedan para más adelante.

```mermaid
flowchart LR
    E01["E01 Entrar en el clan"] --> E02["E02 Cuidar"]
    E02 --> E03["E03 Escena pixel art"]
    E02 --> E04["E04 Objetos"]
    E02 --> E05["E05 Colección"]
    E04 --> E06["E06 Visitar y ayudar"]
    E05 --> E07["E07 Amistad"]
    E06 --> E07
    E06 --> E08["E08 Vida del clan"]
    E01 -.-> E09["E09 Instalable"]
    E07 -.-> E10["E10 En directo"]
    classDef later stroke-dasharray: 5 5
    class E09,E10 later
```

| Épica | Qué aporta | Alcance |
|---|---|---|
| E01 Entrar en el clan | Familias, perfiles, PIN, roles y la base web para móvil | Primera versión |
| E02 Cuidar un Carogotchi | Estadísticas, cuidados, enfermedad y etapas de vida | Primera versión |
| E03 Escena pixel art | Mascotas animadas en una pantalla con aire de consola portátil | Primera versión |
| E04 Objetos y mochila | Ganar, guardar y usar comida, juguetes y medicinas | Primera versión |
| E05 Colección y Carodex | Huevos nuevos, especies con rareza y álbum | Primera versión |
| E06 Visitar y ayudar | Visitas, Ayudas, Regalos y Emotes | Primera versión |
| E07 Amistad | Citas, niveles de Amistad y huevos de amistad | Primera versión |
| E08 Vida del clan | Muro de la Familia y del Clan y ranking | Primera versión |
| E09 Instalable | Icono en la pantalla de inicio (PWA) | Más adelante |
| E10 En directo | Presencia y Citas en directo | Más adelante |

## Cómo está hecho

Es una web en español, pensada primero para el móvil y jugable en tableta y ordenador. Un solo Worker de Cloudflare sirve la web y la API desde el mismo origen y guarda los datos en D1.

```mermaid
flowchart LR
    NAV["Navegador con la web"] -->|"mismo origen"| WORKER["Un Worker: web y API"]
    WORKER --> DB[("Base de datos D1")]
    SHARED["Paquetes compartidos: contratos, reglas y contenido"] -.-> NAV
    SHARED -.-> WORKER
```

- **Reglas puras y compartidas:** el estado de un Carogotchi se calcula a partir de lo último guardado, el tiempo transcurrido y las reglas de su especie. No hay procesos de fondo y el mismo instante da siempre el mismo resultado.
- **Denegado por defecto:** toda ruta declara qué permiso exige y se autoriza en un único sitio.
- **Portable:** lo específico de Cloudflare está aislado. AWS es la reserva designada y no se construye mientras no haga falta ([decisión de alojamiento](_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md)).
- **Tecnología:** TypeScript y pnpm workspaces; Preact y Vite en la web; Hono, Cloudflare Workers y D1 en la API; Zod para los contratos; Vitest, Playwright y Biome para las comprobaciones.
- **Diseño:** una consola de bolsillo cálida con una [paleta única de 16 colores](_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md), Jersey 20 para los títulos y Atkinson Hyperlegible para el texto y las cifras. Los sprites son de 32×32, con contorno de un píxel, y se amplían solo a escala entera.

## Empezar a desarrollar

Hace falta:

- Node.js 24 (ver [.node-version](.node-version)).
- pnpm, en la versión fijada en [package.json](package.json).
- [uv](https://docs.astral.sh/uv/), solo para consultar los tickets.

Para trabajar en local no se necesita cuenta de Cloudflare ni ningún secreto. Todos los comandos se ejecutan desde la raíz del repositorio.

```sh
pnpm install       # instala las dependencias
pnpm db:migrate    # aplica las migraciones a la base D1 local
pnpm dev           # migra y arranca web y API
```

La aplicación queda en <http://localhost:5173> y la comprobación de salud en <http://localhost:5173/api/health>. Para entrar en local usa Chromium o Firefox: WebKit (Safari) descarta las cookies de sesión sobre `http`.

En una base vacía no hay ningún Clan. Con `pnpm dev` en marcha, se arranca así (imprime el Código de Familia y el PIN temporal):

```sh
TOKEN=$(sed -n 's/^OPERATOR_TOKEN=//p' apps/api/.dev.vars)
curl --fail-with-body -X POST http://localhost:5173/api/operator/bootstrap \
  -H "Authorization: Bearer $TOKEN" -H 'Origin: http://localhost:5173' \
  -H 'Content-Type: application/json' \
  -d '{"clanName":"Los Olivos","familyName":"Olivo Uno","adminDisplayName":"Inventado","adminAvatarId":"avatar-1"}'
pnpm seed:invented --local   # opcional: añade Familias y Miembros inventados
```

Las comprobaciones:

```sh
pnpm lint          # Biome: formato y reglas, sin modificar archivos
pnpm typecheck     # genera los tipos del Worker y comprueba todos los proyectos
pnpm test          # pruebas unitarias y de integración (Vitest, D1 local)
pnpm art:check     # el arte generado coincide con su fuente y cumple las reglas de dibujo
```

El arte del juego son mapas de texto en `apps/web/art/`. Tras cambiarlos, `pnpm art:build` escribe las hojas y los iconos de la aplicación, y `pnpm art:sheet`, la [hoja de contacto](docs/art/hoja-de-contacto.png). Los archivos generados no se editan a mano.

Las pruebas de navegador usan Playwright en tamaño móvil y de escritorio. La primera vez hay que instalar el navegador:

```sh
pnpm --filter @caromagotchi/e2e exec playwright install chromium
pnpm e2e           # contra el servidor de desarrollo: todas en móvil, y en escritorio las que dependen de él
pnpm e2e:preview   # lo mismo contra la versión compilada
pnpm e2e:all       # todas en los dos tamaños: obligatorio antes de publicar en producción
```

El service worker solo existe en la versión compilada, así que `pnpm e2e` y `pnpm e2e:all` se saltan casi todas sus pruebas. Se ejecutan aparte:

```sh
E2E_TARGET=preview pnpm --filter @caromagotchi/e2e exec playwright test specs/service-worker.spec.ts
```

La integración continua de cada pull request ejecuta las cuatro comprobaciones anteriores y un subconjunto de las pruebas de navegador, las etiquetadas `@ci` (`pnpm e2e:ci`), contra la versión compilada y repartidas en tres partes. En local, `pnpm e2e` se ejecuta en cada pull request. La suite completa en los dos tamaños también se puede lanzar a mano en GitHub Actions contra la versión compilada (flujo `CI`, opción `full`).

Estas tres órdenes reparten los archivos de pruebas entre cuatro procesos (`E2E_WORKERS` cambia el número), cada uno con su propio servidor y su propia base de datos, así que no tocan la de `pnpm dev`. En cambio, `pnpm e2e:ci` modifica la base local de siempre (entre otras cosas, el PIN y el código del Administrador del Clan).

## Estructura del repositorio

```text
apps/            aplicaciones: web (Preact) y api (Worker con Hono y D1)
packages/        código compartido: contratos, reglas de cuidado y contenido del juego
e2e/             pruebas de navegador con Playwright
docs/            proceso de trabajo, hoja de contacto del arte y gráficos de este documento
_bmad-output/    documentos de producto, diseño, arquitectura y tickets
_bmad/           configuración y scripts del método BMad
.github/         integración continua y despliegue
```

## Cómo se construye

Cada épica sigue el mismo [loop de siete fases](docs/process/epic-loop.md): se cierran las dudas de arquitectura, se divide en historias, cada historia se implementa y se prueba en dos pistas aisladas a partir de unos contratos comunes, pasa por el navegador y la revisión, y la épica se cierra con la aprobación del product owner. Las decisiones de producto son del product owner.

El plan:

- [Requisitos de producto (PRD)](_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md)
- [Sistema UX](_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/ux-system-caromagotchi.md), con el [diseño visual](_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md), la [experiencia](_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md) y las [maquetas](_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/)
- [Columna de arquitectura](_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md), que incluye entornos, despliegue y copias
- [Árbol de tickets](_bmad-output/initiative-caromagotchi/tickets/)

El avance se consulta en el árbol de tickets y en las pull requests del repositorio:

```sh
uv run _bmad/method/scripts/tickets.py --project-root . status   # también: next, trace
```

Los pasos que necesitan a una persona (cuentas, secretos y comprobaciones) se apuntan en [Pasos humanos](docs/process/pasos-humanos.md). Quien trabaje con agentes de código debe leer antes [AGENTS.md](AGENTS.md).
