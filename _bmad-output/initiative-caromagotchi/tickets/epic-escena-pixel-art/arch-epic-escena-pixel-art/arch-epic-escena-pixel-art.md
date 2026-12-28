---
title: "Escena pixel art – Diseño técnico"
template: arch-epic
label: "Epic Technical Design"
version: 1.0.0
category: delivery
status: final
created: "2026-12-27"
updated: "2026-12-28"
sources:
  - ../epic-escena-pixel-art.md
  - ../tickets/story-el-arte-se-escribe-como-texto-y-musguin-se-ve-en-casa.md
  - ../tickets/story-se-ve-como-esta-sin-leer.md
  - ../tickets/story-las-especies-comunes-y-raras-tienen-su-arte.md
  - ../tickets/story-las-especies-de-amistad-y-las-pestanas-tienen-su-arte.md
  - ../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md
  - ../../../prd-caromagotchi/prd-caromagotchi.md
  - ../../../ux-system-caromagotchi/DESIGN.md
  - ../../../ux-system-caromagotchi/EXPERIENCE.md
companions: []
---

# Escena pixel art – Diseño técnico

## Table of Contents

- [Context and inherited spine](#context-and-inherited-spine) – qué se hereda y por qué no hay contrato
- [Codebase grounding](#codebase-grounding) – cómo se dibuja hoy y qué impone la CSP
- [Story seam contracts](#story-seam-contracts) – paso 0, archivos por historia y costuras de prueba
- [Art source format](#art-source-format) – gramática de los `.art.txt`
- [Frame recipes](#frame-recipes) – recetas y algoritmo de composición
- [Sheets and generated files](#sheets-and-generated-files) – hojas, PNG, manifiesto y CSS
- [Validation rules](#validation-rules) – las 9 reglas de `art:check`
- [Sprite and PetScene](#sprite-and-petscene) – componentes, estados y escalas
- [Invariants and decisions](#invariants-and-decisions) – AD-50 a AD-56
- [Performance and budget](#performance-and-budget) – peso, caché y peticiones
- [Security and privacy](#security-and-privacy) – CSP, datos y originalidad
- [Test strategy](#test-strategy) – pruebas y lo no verificable
- [Portability](#portability) – reserva de AWS
- [Spine impact and deferred](#spine-impact-and-deferred) – columna y lo aplazado
- [Open questions](#open-questions) – ninguna abierta
- [Assumptions](#assumptions) – lo que nadie había fijado

## Context and inherited spine

Este documento fija lo que comparten las historias 3.1 a 3.4 de [E03](../epic-escena-pixel-art.md): el formato del arte, el generador, las hojas, los componentes `Sprite` y `PetScene` y sus comprobaciones.

**No hay `contract.yaml`.** E03 no añade rutas, tablas, permisos ni esquemas de API: solo pinta la vista de Carogotchi de E02. La fase 1 de [`docs/process/epic-loop.md`](../../../../../docs/process/epic-loop.md) permite omitirlo en una épica sin contratos nuevos si se anota el motivo.

| Historia | Qué entrega | Tras |
|---|---|---|
| 3.1 – El arte se escribe como texto y Musguín se ve en Casa | Formato, generador, `art:check` (reglas 1 a 7 y 9), puerta de CI, `manifest.ts`, `sprites.css`, `Sprite`, `PetScene` con estado de reposo, Musguín, `unknown`, `nest` y la sustitución de `ProvisionalPet` | Historia 2.4 |
| 3.2 – Se ve cómo está sin leer | Capas, fondos, prioridad de estado, animaciones de acción, eclosión, evolución y movimiento reducido | 3.1 |
| 3.3 – Las Especies comunes y raras tienen su arte | Nubelo, Rocalín, Chispín, Caracola, Lunilla y la regla 8 | 3.1 |
| 3.4 – Las Especies de amistad y las pestañas tienen su arte | Trenzo, Farolete, capa `gift`, 5 iconos de pestaña y hoja de contacto | 3.3 |

- **Capacidad:** escena pixel art (CAP-3). **OKR:** constancia de cuidado (OKR-2).
- **Invariantes:** la web no decide resultados (INV-10) y ningún arte sugiere muerte (INV-5).

| Decisión heredada de la [columna](../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md) | Qué obliga aquí |
|---|---|
| Contenido como datos (AD-10) | Las hojas van por id; ningún código compara con un id concreto de Especie |
| Preact y sprites con CSS (AD-17) | DOM, PNG, `steps()`, escala entera y `pixelated`; sin `<canvas>`, motor ni librería |
| Migraciones que solo añaden (AD-19) | No aplica: no hay migraciones |
| Portabilidad (AD-22) | Todo lo nuevo son archivos estáticos |
| CSP (convenciones) | `default-src 'self'`: sin estilos ni scripts en línea ni terceros |

## Codebase grounding

Leído en este worktree el 2026-12-27.

| Costura | Qué hace hoy | Qué cambia en E03 |
|---|---|---|
| `apps/web/src/app/pixel-art.tsx` | SVG con un `<rect fill>` por píxel, leyenda propia en minúsculas (13 colores; faltan `stone`, `mist` y `brick`), `aria-hidden` y `mirror` | Sigue para iconos. Se le añade `stone`, el único color que faltaba a los iconos de pestaña |
| `apps/web/src/app/icon.tsx` | Iconos como matrices de cadenas en código | Nada: los 5 iconos de pestaña de 16×16 (3.4) van en `tab-icon-maps.ts` y los pinta `tab-icon.tsx` (D-E03-40) |
| `apps/web/src/app/styles.css` | Una hoja, 7 variables de color (E02 define las 16); `.wobble` (el huevo de la pantalla de carga) bajo `prefers-reduced-motion: no-preference` y `html:not(.less-motion)` | Estilos de `pet-screen`. El mismo patrón de movimiento en `sprites.css`, con nombres que no chocan con `.wobble` |
| `apps/web/src/app/less-motion.ts` | Clase `less-motion` en `<html>` desde `localStorage` | `Sprite` la consulta para sus temporizadores |
| `apps/web/index.html` | Enlaza `styles.css` con `<link>`: importar CSS desde TypeScript inyectaría un `<style>` que la CSP bloquea | Segundo `<link>` a `/sprites/sprites.css` |
| `apps/web/public/_headers` | CSP `default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`, `Referrer-Policy` y `nosniff` | Reglas de caché de `/sprites/*` y de `/sprites/sprites.css` |
| `apps/web/vite.config.ts` | El servidor de desarrollo repite la CSP; `assetsInlineLimit: 0` evita URL `data:` | Nada |
| `apps/web/package.json` y raíz | `dev`, `build`, `typecheck`; `lint` es `biome ci .` | `art:build`, `art:check`, `art:sheet` |
| `biome.json` | Formatea y analiza `apps/**` | Excluye `manifest.ts` y `public/sprites/**`: los guarda `art:check` |
| `.github/workflows/ci.yml` | Trabajo `checks`: `lint`, `typecheck`, `test`; los `e2e` corren contra la salida compilada, la única con `_headers` | Paso `pnpm art:check` en `checks` |
| `apps/api/vitest.config.ts` | Proyecto `node` con `test/node/**/*.test.ts` | Ahí van las pruebas del generador |
| `apps/api/tsconfig.node.json` | Tipos de lo que corre en Node en el API | Incluye `../web/scripts` para que `build-art.ts` pase la comprobación de tipos |
| Casa y `ProvisionalPet` (E02) | SVG de 32×32 para huevo, cría y adulto con su propia leyenda; lo usan el nido, Casa, eclosión, evolución y «Sus Carogotchis» | `PetScene` y `Sprite` lo sustituyen en todos sus usos; `ProvisionalPet` y su leyenda se borran en 3.1 |

**Cómo limita la CSP.** `default-src 'self'` cubre `style-src`, `img-src` y `script-src`: el navegador rechaza `style="…"`, `<style>` y las imágenes `data:`. Por eso toda la presentación de sprites son **clases** de una hoja estática y las imágenes son archivos propios. Los iconos SVG valen porque `fill` es un atributo de presentación, no un estilo en línea.

## Story seam contracts

### Paso 0 y archivos por historia

El paso 0 se confirma antes de abrir las pistas de pruebas y de implementación y deja las puertas en verde.

| Historia | Paso 0 | Archivos que posee |
|---|---|---|
| 3.1 | Este formato; `species/musguin.art.txt` mínimo pero válido (bloques lisos con contorno que pasan las reglas 1 a 7 y 9); scripts `art:build`, `art:check` y `art:sheet` registrados (vacíos, salen con 0); firmas del generador; `sprite.tsx` y `pet-scene.tsx` con sus props y su DOM, sin animación; tipos de `manifest.ts` | `apps/web/scripts/`, `art/faces.art.txt`, `art/unknown.art.txt`, `art/species/musguin.art.txt`, `art/layers/{sky-day,crack,nest}.art.txt`, `src/scene/`, `public/sprites/`, `features/home/` y los demás usos de `ProvisionalPet`, `index.html`, `_headers`, `styles.css`, `apps/api/tsconfig.node.json`, `package.json` (web y raíz), `ci.yml`, `biome.json` |
| 3.2 | Nombres de capas, tipo `playing` y clases de capa | `art/layers/` (`rain`, `blanket`, `thermometer`, `zzz`, `bubbles`, `bandage`, `crumbs`, `sparkle`, `sky-rain`, `sky-night`), `pet-scene.tsx`, `features/home/` |
| 3.3 | Caso de la regla 8 | `art/species/{nubelo,rocalin,chispin,caracola,lunilla}.art.txt` y la regla 8 en `scripts/art/validate.ts` |
| 3.4 | Nombres de los iconos | `art/species/{trenzo,farolete}.art.txt`, `art/layers/gift.art.txt`, `app/tab-icon-maps.ts`, `app/tab-icon.tsx`, `scripts/art/contact-sheet.ts`, `docs/art/hoja-de-contacto.png` |

`crack`, `nest` y `sky-day` entran en 3.1 porque la fila `hatch` del huevo, el nido y la escena de reposo los necesitan; `gift` es de 3.4 (se dibuja ahí y la usa E06) y el resto de capas y fondos son de 3.2, que además decide cuándo se ve `crack` sobre el huevo.

`apps/web/scripts/**` y `apps/web/art/**` son de la pista de implementación en las cuatro historias.

3.2 y 3.3 pueden ir a la vez. Chocan en `public/sprites/`, `manifest.ts` y `sprites.css`: quien fusiona segundo ejecuta `pnpm art:build`, nunca resuelve a mano. Con otras épicas, `features/home/` (E04 y E05) y `styles.css`.

**Comandos**

| Comando (raíz) | Ejecuta | Efecto |
|---|---|---|
| `pnpm art:build` | `node apps/web/scripts/build-art.ts` | Valida y escribe `public/sprites/*`, `sprites.css` y `src/scene/manifest.ts`; con errores no escribe nada |
| `pnpm art:check` | El mismo con `--check` | No escribe; sale con 1 si hay un error de regla o si lo confirmado difiere de lo generado |
| `pnpm art:sheet` | El mismo con `--sheet` | Escribe `docs/art/hoja-de-contacto.png` |

**Firmas del generador** (`apps/web/scripts/art/`)

```ts
type Grid = readonly string[];                       // una cadena por fila, letras de la leyenda
interface ArtProblem { file: string; section: string; row: number; column: number; rule: 1|2|3|4|5|6|7|8|9; message: string }
function loadSources(artDir: string): ArtSources;    // reúne todos los errores de gramática (regla 1) y lanza con la lista completa
function composeFrame(body: SpeciesStage, recipe: Recipe, faces: Faces): Grid;
function composeSheet(sources: ArtSources, speciesId: string, stage: Stage): Grid;
function validate(sources: ArtSources): ArtProblem[];
function encodePng(grid: Grid): Uint8Array;
function buildArt(artDir: string): Map<string, string | Uint8Array>;  // ruta relativa a apps/web
function silhouetteOf(grid: Grid): Grid;
function problemLine(problem: ArtProblem): string;
function writeArt(webDir: string): string[];          // art:build: rutas escritas o borradas
function checkArt(webDir: string): string[];          // art:check: una línea por problema
function overweight(sizes: Map<string, number>): string[];
function contactSheet(sources: ArtSources, icons: readonly Grid[]): Grid;      // a ×1
function writeContactSheet(webDir: string, icons: readonly Grid[]): string[];  // art:sheet
```

### Costuras de prueba

| Necesidad | Cómo |
|---|---|
| Qué animación se ve | `[data-testid="pet-sprite"]` lleva `data-species`, `data-stage`, `data-animation` y las clases `sheet-{species}-{stage}` y `anim-{animation}`; se lee el nombre de la clase y `animation-name` calculado |
| Qué fotograma se ve, sin comparar píxeles | `el.getAnimations()[0]`: `pause()`, fijar `currentTime` a mitad de un fotograma, `(k + 0,5) × ms`, nunca en el instante del cambio, y leer `background-position-x` calculado (`0%`, `33.3333%`, `66.6667%` o `100%`) |
| Que anima o no | `animation-name` calculado: `frames-2`, `frames-3`, `frames-4`, `wobble-pause` o `none` |
| Capas y fondo | `[data-layer="rain"]` y `data-scene="sky-day\|sky-rain\|sky-night"` |
| Forzar movimiento reducido | `page.emulateMedia({ reducedMotion: 'reduce' })`, o `localStorage['less-motion'] = 'true'` con `addInitScript` |
| Sembrar un estado | SQL de `e2e/support/database.ts` sobre `carogotchis` (E02), respetando sus `CHECK`: `asleep = 1`, `wellbeing = 'sick'`, `wellbeing = 'sad'` con `sad_since`, `warmth = 5`. Las estadísticas sembradas deben ser coherentes con el estado, porque la lectura aplica el decaimiento |
| Hoja que falla | `page.route('**/musguin-baby.png*', r => r.abort())` |
| Generador | Funciones puras sobre texto literal o sobre una copia temporal de `art/` |

## Art source format

Fuente en `apps/web/art/`; generado y confirmado en `apps/web/public/sprites/`. Texto UTF-8 con saltos LF.

### Leyenda

Un carácter por píxel. Sustituye a la leyenda provisional del arte de E02. La de `pixel-art.tsx` es otra y sigue solo para iconos.

| Car. | Token | Hex | Car. | Token | Hex |
|---|---|---|---|---|---|
| `.` | transparente | – | `Y` | `sun` | `#FFD35C` |
| `K` | `ink` | `#2B2233` | `L` | `leaf` | `#6BBF59` |
| `N` | `night` | `#4A3B5C` | `F` | `forest` | `#2F6B45` |
| `T` | `stone` | `#6E6072` | `S` | `sky` | `#7EC8E3` |
| `M` | `mist` | `#C9BDB8` | `E` | `sea` | `#2D6A9F` |
| `C` | `cream` | `#FFF4E0` | `H` | `blush` | `#F4A6C0` |
| `P` | `paper` | `#F3DFC1` | `V` | `grape` | `#7B4FA6` |
| `R` | `coral` | `#E4685D` | | | |
| `B` | `brick` | `#A8392F` | | | |
| `G` | `tangerine` | `#F29E4C` | | | |

El índice de paleta de cada letra es su posición en `.KNTMCPRBGYLFSEHV` (0 a 16).

### Gramática

```text
file    = header { blank | comment | section }
header  = "# art v1 " tipo LF          (primera línea; tipo = "species" | "faces" | "layer" | "unknown")
comment = "#" texto
section = "[" name "]" LF { key " = " value LF } { row LF }
row     = 1*( letra de la leyenda )
```

Filas y columnas se cuentan desde 0. Una cabecera ausente o distinta y una sección desconocida, repetida o que falta son errores de la regla 1. `loadSources` reúne todos los errores en lugar de parar en el primero.

| Archivo | Secciones | Claves | Tamaño del mapa |
|---|---|---|---|
| `species/{id}.art.txt` | `[egg]`, `[baby]`, `[adult]` | `eyes = x,y` y `mouth = x,y` en `baby` y `adult` | 32×32 |
| `faces.art.txt` | `[eyes open]`, `[eyes blink]`, `[eyes closed]`, `[eyes happy]`, `[eyes sad]`, `[eyes ill]`, `[mouth neutral]`, `[mouth open]`, `[mouth smile]`, `[mouth frown]` | – | 12×4 los ojos y 6×3 las bocas; solo `K`, `C`, `H` y `.` |
| `layers/{name}.art.txt` | `[0]` a `[3]`, seguidas | `ms = N` antes de `[0]`, mínimo 200 | 32×32 |
| `unknown.art.txt` | `[egg]`, `[baby]`, `[adult]` | – | 32×32, solo `T`, `C` y `.` |

`eyes` es la esquina superior izquierda de un hueco de 12×4 y `mouth`, la de un hueco de 6×3. El cuerpo pinta esos huecos con el color de la cara y los glifos van encima.

### Ejemplo: sección `[baby]` de Musguín

Es el mapa de [DESIGN.md](../../../ux-system-caromagotchi/DESIGN.md#mapas-base-de-musguín): cuerpo de 16×16 en las columnas 8 a 23 y las filas 13 a 28, con dos brotes finos juntos en el centro de la coronilla.

```text
[baby]
eyes = 10,18
mouth = 13,22
................................
................................
................................
................................
................................
................................
................................
................................
................................
................................
................................
................................
................................
............KK....KK............
...........KLLK..KLLK...........
............KKKK.KKK............
...............KK...............
..........KKKKKKKKKKKK..........
.........KLLLLLLLLLLLLK.........
........KLLLLLLLLLLLLLLK........
.........KLLLLLLLLLLLLK.........
........KLLLLLLLLLLLLLLK........
........KLLLLLLLLLLLLLLK........
........KLHHLLLLLLLLHHLK........
........KFLLLLLLLLLLLLFK........
.........KFLLLLLLLLLLFK.........
........KFFFLLLLLLLLFFFK........
.........KKFFFFKKFFFFKK.........
...........KKKK..KKKK...........
................................
................................
................................
```

### `faces.art.txt`

Cada glifo de ojos lleva el ojo izquierdo en las columnas 1 a 3 y el derecho en las 8 a 10. Ningún glifo dibuja ojos en aspa (INV-5).

```text
# art v1 faces

[eyes open]
............
.KC......KC.
.KK......KK.
............

[eyes blink]
............
............
.KK......KK.
............

[eyes closed]
............
............
.KKK....KKK.
............

[eyes happy]
............
..K......K..
.K.K....K.K.
............

[eyes sad]
...K....K...
.KK......KK.
.KC......KC.
............

[eyes ill]
............
.KKK....KKK.
..K......K..
............

[mouth neutral]
......
.KKKK.
......

[mouth open]
.KKKK.
.KHHK.
..KK..

[mouth smile]
K....K
.KKKK.
......

[mouth frown]
......
.KKKK.
K....K
```

### Capas y fondos

Una capa es transparente salvo su efecto. Un fondo es opaco en sus 1024 píxeles y sus filas 29 a 31 son el suelo.

Ninguna capa se dibuja sobre el cuerpo, porque los cuerpos miden de 14×12 a 26×24, y ninguna se mueve con los fotogramas. `blanket` es una franja a lo ancho delante de los pies: ocupa las filas 22 a 29 solo en sus dos lados levantados y su centro empieza en la fila 26, así que nunca tapa la boca (los huecos de cara terminan en la fila 24 como tarde). `thermometer`, `zzz`, `bandage`, `crumbs`, `bubbles` y `sparkle` van en las zonas libres de arriba y de los lados (filas 0 a 11 o columnas 0 a 5 y 26 a 31). `crack` se dibuja dentro del contorno del huevo, con sus fotogramas numerados desde 0, y `nest` va delante del huevo.

| Capa | Fotogramas | `ms` | Se usa en | Historia |
|---|---|---|---|---|
| `rain` | 2 | 400 | Triste | 3.2 |
| `blanket` | 1 | 200 | Enfermo. Lados en las filas 22 a 29, centro desde la fila 26 | 3.2 |
| `thermometer` | 1 | 200 | Enfermo | 3.2 |
| `zzz` | 2 | 600 | Dormido | 3.2 |
| `bubbles` | 2 | 300 | Baño | 3.2 |
| `bandage` | 1 | 200 | Curar | 3.2 |
| `crumbs` | 2 | 200 | Comer | 3.2 |
| `sparkle` | 4 | 200 | Jugar y evolución | 3.2 |
| `crack` | 3 | 300 | Huevo listo y `hatch` | 3.1 |
| `nest` | 1 | 200 | «Sin Carogotchi» | 3.1 |
| `gift` | 1 | 200 | Reservada para E06 | 3.4 |

| Fondo | Cielo | Suelo | Astro | Historia |
|---|---|---|---|---|
| `sky-day` | `S` | `L` | Sol `Y` | 3.1 |
| `sky-rain` | `M` | `L` | – | 3.2 |
| `sky-night` | `N` | `F` | Luna `C` | 3.2 |

## Frame recipes

Iguales para todas las Especies. Cada fotograma es (desplazamiento vertical en px, ojos, boca); positivo baja.

| Hoja | Fila | Animación | Fotogramas | Receta |
|---|---|---|---|---|
| `egg` | 0 | `wobble` | 4 | 0; mitad superior 1 px a la izquierda; 0; mitad superior 1 px a la derecha |
| `egg` | 1 | `hatch` | 4 | Huevo con `crack` 0; con `crack` 1; con `crack` 2 (se abre); cría `idle` 0 subida 6 px detrás de la mitad delantera, con el borde de la cáscara en `K` |
| `baby`, `adult` | 0 | `idle` | 2 | 0 `open` `neutral`; −1 `open` `neutral` |
| | 1 | `eat` | 4 | 0 `open` `open`; 0 `happy` `neutral`; 0 `open` `open`; 0 `happy` `smile` |
| | 2 | `sleep` | 2 | +1 `closed` `neutral`; +2 `closed` `neutral` |
| | 3 | `happy` | 4 | 0 `happy` `smile`; −2 `happy` `smile`; −3 `happy` `open`; −1 `happy` `smile` |
| | 4 | `sad` | 2 | +1 `sad` `frown`; +1 `blink` `frown` |
| | 5 | `ill` | 2 | +1 y 1 px a la izquierda, `ill` `open`; +1 y 1 px a la derecha, `ill` `open` |

### Algoritmo de un fotograma de cría o adulto

1. Copiar el mapa base.
2. Pegar el glifo de ojos en `eyes` y el de boca en `mouth`. Un `.` del glifo deja ver el cuerpo.
3. Desplazar en vertical `d` píxeles. La cara se mueve con el cuerpo.
   - `d > 0` (bajar sobre los pies fijos): las 2 filas inferiores del cuerpo (27 y 28) se quedan en su sitio; todas las demás filas del cuerpo bajan `d` filas; las que pisarían esas 2 filas se descartan, empezando por las más bajas de las desplazadas, así que el cuerpo queda `d` filas más corto. Es decir, `salida[r] = entrada[r − d]` para `r` de `d` a 26, las filas por encima de `d` quedan transparentes y después se repasa el contorno (paso 5).
   - `d < 0` (saltar): `salida[r] = entrada[r + |d|]`, pies incluidos.
4. Desplazamiento lateral, si lo hay: cada fila se mueve 1 px a la izquierda o a la derecha.
5. **Repasar el contorno:** en una sola pasada sobre el resultado de 4, todo píxel opaco que no sea `K` y tenga un vecino transparente (arriba, abajo, izquierda o derecha) o esté en el borde de la rejilla pasa a `K`.
6. Variante de silueta: todo píxel no transparente pasa a `K`.

Ejemplo de juguete del paso 3 con `d = 1`, en un cuerpo de 6 filas (las filas se numeran de 0 a 5 y la salida tiene una fila transparente más arriba):

```text
      entrada     bajada      repasada
      ........    ........    ........
0     ..KKKK..    ........    ........
1     .KLLLLK.    ..KKKK..    ..KKKK..
2     KLLLLLLK    .KLLLLK.    .KLLLLK.
3     .KLLLLK.    KLLLLLLK    KKLLLLKK
4     ..KLLK..    ..KLLK..    ..KLLK..
5     ...KK...    ...KK...    ...KK...
```

Las filas 4 y 5 no se mueven, las filas 0 a 2 bajan una, la fila 3 (la más baja de las desplazadas) se descarta y el repaso pasa a `K` los dos píxeles `L` que han quedado sobre un hueco.

### Fotogramas del huevo

- `wobble` 1 y 3: las filas 9 a 18 (mitad superior del óvalo de 16×20) se mueven 1 px a la izquierda o a la derecha; después, el paso 5.
- `hatch` 0 a 2: huevo base y encima el fotograma 0, 1 o 2 de `crack`, dibujado dentro del contorno del huevo; un píxel opaco de la capa sustituye al de debajo.
- `hatch` 3: cría `idle` 0 **subida 6 px**, encima la mitad delantera (filas 19 a 28 del huevo base), los píxeles opacos del interior de la fila 19 pintados en `K` como borde de la cáscara y paso 5. Sin subir la cría, el huevo le taparía los ojos.

### Ejemplo resuelto

Cría del ejemplo. `idle` 1 es el segundo fotograma (−1, `open`, `neutral`) y `sleep` 0, el primero (+1, `closed`, `neutral`). Filas 12 a 29; las demás son transparentes.

```text
      base                              idle 1                            sleep 0
12    ................................  ............KK....KK............  ................................
13    ............KK....KK............  ...........KLLK..KLLK...........  ................................
14    ...........KLLK..KLLK...........  ............KKKK.KKK............  ............KK....KK............
15    ............KKKK.KKK............  ...............KK...............  ...........KLLK..KLLK...........
16    ...............KK...............  ..........KKKKKKKKKKKK..........  ............KKKK.KKK............
17    ..........KKKKKKKKKKKK..........  .........KLLLLLLLLLLLLK.........  ...............KK...............
18    .........KLLLLLLLLLLLLK.........  ........KLLKCLLLLLLKCLLK........  ..........KKKKKKKKKKKK..........
19    ........KLLLLLLLLLLLLLLK........  .........KLKKLLLLLLKKLK.........  .........KLLLLLLLLLLLLK.........
20    .........KLLLLLLLLLLLLK.........  ........KLLLLLLLLLLLLLLK........  ........KLLLLLLLLLLLLLLK........
21    ........KLLLLLLLLLLLLLLK........  ........KLLLLLLLLLLLLLLK........  .........KLKKKLLLLKKKLK.........
22    ........KLLLLLLLLLLLLLLK........  ........KLHHLLKKKKLLHHLK........  ........KLLLLLLLLLLLLLLK........
23    ........KLHHLLLLLLLLHHLK........  ........KFLLLLLLLLLLLLFK........  ........KLLLLLLLLLLLLLLK........
24    ........KFLLLLLLLLLLLLFK........  .........KFLLLLLLLLLLFK.........  ........KLHHLLKKKKLLHHLK........
25    .........KFLLLLLLLLLLFK.........  ........KFFFLLLLLLLLFFFK........  ........KFLLLLLLLLLLLLFK........
26    ........KFFFLLLLLLLLFFFK........  .........KKFFFFKKFFFFKK.........  .........KFLLLLLLLLLLFK.........
27    .........KKFFFFKKFFFFKK.........  ...........KKKK..KKKK...........  .........KKFFFFKKFFFFKK.........
28    ...........KKKK..KKKK...........  ................................  ...........KKKK..KKKK...........
29    ................................  ................................  ................................
```

En `sleep` 0, la antigua fila 26 caería en la 27 y se descarta; la antigua 25 queda en la 26, sobre los pies, y el paso 5 repasa su contorno. Frente a `idle` 0, `sleep` 0 difiere en 106 píxeles, `sad` 0 en 104 e `ill` 0 (boca `open`, 1 px a la izquierda) en 114. Entre sí, `sleep` 0 y `ill` 0 difieren en 90, `sad` 0 e `ill` 0 en 92 y `sleep` 0 y `sad` 0 en 12, justo el mínimo de la regla 9.

## Sheets and generated files

| Archivo | Tamaño | Disposición |
|---|---|---|
| `{species}-egg.png` | 128×64 | 4 columnas de 32; filas `wobble`, `hatch` |
| `{species}-baby.png`, `{species}-adult.png` | 128×192 | 4 columnas; filas `idle`, `eat`, `sleep`, `happy`, `sad`, `ill`; celdas sobrantes transparentes |
| `{species}-{stage}-silhouette.png` | Igual | Igual, todo en `K` |
| `unknown-{stage}.png` | Igual | El mapa de `unknown.art.txt` (silueta `T` con «?» en `C`) repetido en cada celda usada |
| `layers.png` | 128×352 | Una fila por capa en el orden de la tabla de capas, con `gift` al final; 4 columnas |
| `scenes.png` | 96×32 | `sky-day`, `sky-rain`, `sky-night` |

Con las 8 Especies son 53 PNG. `art:check` exige el conjunto exacto de archivos de `public/sprites/`, `sprites.css` incluido, sin huérfanos ni ausentes. Una capa o un fondo sin archivo deja su fila o columna vacía, así la disposición no cambia entre historias. Una Especie sin archivo no tiene hojas.

### Codificación PNG

- Firma, `IHDR`, `PLTE`, `tRNS`, `IDAT` e `IEND`. No lleva nada más: sin `tIME` ni textos. `art:check` comprueba que no hay otro bloque.
- Color indexado de 8 bits (tipo 3), sin entrelazado. `PLTE` de 17 entradas en el orden de la leyenda (la 0, `#000000`); `tRNS` de un byte `0`: solo el índice 0 es transparente.
- Filtro 0 en todas las líneas y `zlib.deflateSync` con `level: 9`; CRC propio.
- La misma entrada con la versión de Node de `.node-version` y la misma plataforma produce los mismos bytes. La compresión de `zlib` puede variar entre arquitecturas, así que `art:check` compara los PNG por `IHDR`, `PLTE`, `tRNS` y los datos **descomprimidos** y `manifest.ts` y `sprites.css` byte a byte. Por lo mismo, `art:build` no reescribe un PNG cuyos píxeles no cambian.
- `?v=` son los 8 primeros caracteres hexadecimales del SHA-256 de ancho, alto y líneas sin comprimir, también estable entre plataformas.
- La hoja de contacto se genera a ×4 sobre `paper` y mide 2184×4224: por cada Especie, en orden de id, una línea para `egg` (con las tres siluetas), otra para `baby` y otra para `adult`; después, cada cielo con todas las capas encima y, al final, `unknown` y los cinco iconos de pestaña. 31 líneas y ningún texto. No se compara ni se despliega.

### `manifest.ts`

Generado; es el único sitio que conoce la disposición de una hoja.

```ts
export type Stage = 'egg' | 'baby' | 'adult';
export type Animation = 'wobble' | 'hatch' | 'idle' | 'eat' | 'sleep' | 'happy' | 'sad' | 'ill';
export type LayerName =
  | 'rain' | 'blanket' | 'thermometer' | 'zzz' | 'bubbles'
  | 'bandage' | 'crumbs' | 'sparkle' | 'crack' | 'nest' | 'gift';
export type SceneName = 'sky-day' | 'sky-rain' | 'sky-night';

export interface AnimationSpec {
  readonly row: number;
  readonly frames: 2 | 4;
  readonly msPerFrame: number;
  readonly iterations: number | 'infinite';
  readonly pauseMs?: number; // solo wobble: 1000
}
export interface Sheet { readonly src: string; readonly silhouette: string } // con ?v=

export interface Manifest {
  readonly nestSpecies: string;                 // la Especie del nido; la escribe el generador
  readonly stages: Record<Stage, {
    readonly width: 128;
    readonly height: 64 | 192;
    readonly animations: Partial<Record<Animation, AnimationSpec>>;
  }>;
  readonly species: Readonly<Record<string, Record<Stage, Sheet>>>;
  readonly unknown: Record<Stage, string>;
  readonly layers: {
    readonly src: string;
    readonly rows: Record<LayerName, { row: number; frames: number; msPerFrame: number }>;
  };
  readonly scenes: { readonly src: string; readonly columns: Record<SceneName, number> };
}
export declare const manifest: Manifest; // el archivo generado exporta el valor
```

Tiempos, los de la tabla de hojas de DESIGN.md: `wobble` 4×200 con 1 s de pausa; `hatch` 4×300 una vez; `idle` 2×500 en bucle; `eat` 4×200 dos veces; `sleep` 2×800 en bucle; `happy` 4×150 dos veces; `sad` 2×700 y `ill` 2×600 en bucle.

### `sprites.css`

| Clase | Qué fija |
|---|---|
| `.sprite` | `display: block`, `image-rendering: pixelated`, `background-repeat: no-repeat`, `background-size: 400% 600%`, posición `0% 0%` |
| `.stage-egg` | `background-size: 400% 200%` |
| `.sheet-{species}-{stage}`, `…-silhouette`, `.sheet-unknown-{stage}` | `background-image` |
| `.anim-{animation}` | `background-position-y` y, con movimiento permitido, `animation` |
| `.anim-once` | Una sola iteración; en `wobble`, además sin pausa |
| `.sprite-still` | Sprite o capa quietos en su primer fotograma |
| `.sprite-x2`, `.sprite-x3`, `.sprite-x4`, `.sprite-x5`, `.sprite-x6`, `.sprite-x8`, `.sprite-home` | `width` y `height` |
| `.layer`, `.layer-{name}` | `layers.png`, `400% 1100%`; fila `r` en `r × 10 %` |
| `.scene`, `.scene-{name}` | `scenes.png`, `300% 100%`; `0%`, `50%` o `100%` |

Las posiciones van en porcentajes, así que la animación no depende de la escala: la columna `k` está en `k × 100/3 %`.

```css
.sheet-musguin-baby { background-image: url("/sprites/musguin-baby.png?v=1a2b3c4d"); }
.anim-eat { background-position-y: 20%; }
.anim-wobble { background-position-y: 0%; }

@media (prefers-reduced-motion: no-preference) {
  html:not(.less-motion) .anim-eat {
    animation: frames-4 800ms steps(4, jump-none) 2 forwards;
  }
  html:not(.less-motion) .anim-wobble {
    animation: wobble-pause 1800ms steps(1, end) infinite;
  }
  html:not(.less-motion) .anim-wobble.anim-once {
    animation: frames-4 800ms steps(4, jump-none) 1 forwards;
  }
}
@keyframes frames-4 { to { background-position-x: 100%; } }
@keyframes wobble-pause {
  0% { background-position-x: 0%; }
  11.111% { background-position-x: 33.3333%; }
  22.222% { background-position-x: 66.6667%; }
  33.333% { background-position-x: 100%; }
  44.444%, 100% { background-position-x: 0%; }
}
```

- `steps(n, jump-none)` enseña los `n` fotogramas por igual y acaba en el último, sin caer en una celda vacía. `frames-2` acaba en `33.3333%` y `frames-3` en `66.6667%`. La duración es `n × ms` (800 ms aquí).
- El «1 s de pausa» de `wobble` son 1800 ms: 4 × 200 ms y 1000 ms en el primer fotograma.
- Ninguna regla depende del orden entre `sprites.css` y `styles.css`, porque el build los reordena: las dos hojas no declaran la misma propiedad para el mismo elemento.
- **Movimiento reducido:** toda regla `animation` vive dentro de la consulta de medios y detrás de `html:not(.less-motion)`; sin ella se ve la columna 0 de la fila.

## Validation rules

Mensaje, una línea por error:

```text
{archivo} [{sección}] row {fila}, column {columna}: R{n} {texto}
apps/web/art/species/musguin.art.txt [baby] row 18, column 9: R3 outline pixel must be K, found L
```

En una regla sin píxel culpable se da la esquina superior izquierda de la caja (mínima que contiene los píxeles opacos). En una regla sobre un fotograma, la sección es `baby sad#0`. `art:check` informa todos los errores, no solo el primero.

| # | Definición precisa | Texto | Pasa | Falla |
|---|---|---|---|---|
| 1 | Gramática completa con su cabecera `# art v1 <tipo>`, solo caracteres permitidos en ese tipo de archivo y cada mapa con su número exacto de filas y columnas | `expected 32 columns, found 31` / `unknown character X` | Fila de 32 con `.` y `K` | Fila de 31; una `k` minúscula; sin cabecera |
| 2 | Letras distintas, sin `.`, en las tres secciones de una Especie juntas: 6 como mucho, `K` incluida. Glifos y capas no cuentan | `species uses 7 colours, maximum 6` | `K L F C H Y` | `K L F C H Y S` |
| 3 | En cada sección de Especie, un píxel opaco con un vecino transparente (4 direcciones) o en el borde de la rejilla es `K`. Se repite en cada fotograma generado, como control | `outline pixel must be K, found L` | `.KLK.` | `.LK..` |
| 4 | La fila opaca más baja del mapa base de `egg`, `baby` y `adult` es la 28 | `lowest row is 27, expected 28` | Pies en 28 | Pies en 27 o en 29 |
| 5 | Columnas 0, 1, 2, 29, 30 y 31 y filas 0 a 3 transparentes en el mapa base de `egg`, `baby` y `adult` (3 px de aire por lado); columnas 0, 1, 30 y 31 transparentes en todo fotograma generado | `column 29 must be transparent` / `row 3 must be transparent` | Cuerpo en columnas 3 a 28 | Un píxel en la columna 29 o en la fila 3 |
| 6 | Todo píxel de los huecos de `eyes` y `mouth` es opaco y no es contorno (no tiene vecino transparente; estar adyacente está permitido); los huecos no se solapan y acaban en la fila 24 o antes. Cada hueco va relleno de un solo color entre `C`, `P`, `M`, `Y`, `G`, `L`, `S`, `H` y `R`, con contraste suficiente con `K` | `eye hole overlaps the outline` / `eye hole must be one colour of CPMYGLSHR` | Hueco de 12 en un cuerpo de 14 de ancho con `x` = borde + 1; boca en `y = 22`; hueco todo `L` | El mismo hueco 1 px más a un lado; boca en `y = 23`; hueco con `F` o con dos colores |
| 7 | Caja de la cría: ancho de 14 a 20 y alto de 12 a 18. Adulto: ancho de 18 a 26 y alto de 16 a 24. Además, `ancho(adult) − ancho(baby) ≥ 3` o `alto(adult) − alto(baby) ≥ 3` | `adult box 20x16 is not 3 px larger than baby 18x14` | Cría 16×16 y adulto 22×18 | Cría 13×14; cría 18×14 y adulto 20×16 |
| 8 | Para cada par de Especies, solo en `baby` y en `adult`, los píxeles opacos en una máscara y no en la otra son 16 o más entre crías y 30 o más entre adultos. No se aplica a `egg`, cuya silueta es común | `silhouette differs from nubelo by 15 px, minimum 16` | Crías 16; adultos 30 | Crías 15; adultos 29 |
| 9 | Los fotogramas 0 de `idle`, `sleep`, `sad` e `ill` difieren entre sí, dos a dos, en 12 píxeles o más (posiciones con distinto índice de paleta) | `sad#0 differs from idle#0 by 11 px, minimum 12` | 12 | 11 |

- La regla 6 admite el hueco pegado al contorno: en un cuerpo de 14 px de ancho el interior mide justo 12.
- El límite de la fila 24 en la regla 6 garantiza que bajar 2 px no recorta la cara.
- El adulto más grande (26×24) deja 3 px a cada lado, caben el paso lateral de `ill` y, con la fila superior en la 5, el salto de 3 px.
- Las reglas 2, 3, 6, 7, 8 y 9 no se aplican a `unknown.art.txt`; las 2 a 9 no se aplican a capas ni fondos.
- Además de las nueve reglas, `art:check` comprueba lo generado contra lo confirmado, el conjunto exacto de archivos, los bloques de cada PNG (y que no haya datos en `IEND` ni tras las líneas de `IDAT`) y el peso de `public/sprites/` (D-E03-33). Con una regla rota no compara ni pesa.
- La regla 8 llega en 3.3 y cuenta todas las Especies con archivo, así que 3.4 la cumple también contra Trenzo y Farolete.

## Sprite and PetScene

### `Sprite` (`apps/web/src/scene/sprite.tsx`)

```ts
interface SpriteProps {
  readonly species: string;            // id; sin hoja, `unknown`
  readonly stage: Stage;
  readonly animation: Animation;
  readonly scale: 2 | 3 | 4 | 5 | 6 | 8 | 'home';
  readonly loop?: boolean;             // por defecto, lo del manifiesto; false añade anim-once
  readonly onEnd?: () => void;
  readonly silhouette?: boolean;
  readonly still?: boolean;            // primer fotograma, sin animar
}
interface SheetLayerProps { readonly name: LayerName; readonly scale: SpriteProps['scale']; readonly still?: boolean }
```

- Pinta un solo `<span>`: `class="sprite stage-baby sheet-musguin-baby anim-idle sprite-home"`, `data-species`, `data-stage`, `data-animation`, `aria-hidden="true"`. Sin `style`.
- `sprite.tsx` exporta `Sprite` y `SheetLayer` (un `<span class="layer layer-rain …" data-layer="rain">`). Es el único módulo que aplica clases animadas en la escena.
- Cada reproducción de una animación de acción monta el `Sprite` con una clave nueva, así dos `happy` seguidos reinician la animación, y una acción nueva sustituye a la que estuviera en curso, cuyos temporizadores se cancelan.
- `onEnd`: en `animationend`. Con movimiento reducido no hay evento: un temporizador de 2000 ms lo llama. Se cancela al desmontar. `PetScene` no lo usa: cronometra cada paso con su propio temporizador (D-E03-38).
- **Hoja que no carga:** un fondo CSS no avisa. `Sprite` pide la misma URL con `new Image()` y, con `onerror`, o si la Especie no está en el manifiesto, cambia a `sheet-unknown-{stage}`. Cuando vuelve la conexión (`online`), se vuelve a pedir y `unknown` sigue hasta que carga; la regla de `sprites.css` conserva la imagen que falló, así que la web vuelve a poner su `background-image` (D-E03-34).

### `PetScene` (`apps/web/src/scene/pet-scene.tsx`)

```ts
// look.ts
type Playing = 'feed' | 'clean' | 'play' | 'heal' | 'warm' | 'touch' | 'hatch' | 'evolve';  // `touch`: D-E03-38
// use-playing.ts: un objeto nuevo reproduce desde el principio
interface Played { readonly action: Playing; readonly onEnd: () => void }
// pet-scene.tsx
interface PetSceneProps {
  readonly carogotchi: CarogotchiView | null;  // null: «Sin Carogotchi», huevo de Musguín quieto con `nest`
  readonly playing?: Played;
  readonly still?: boolean;                    // primer fotograma, sin animar
  readonly onTouch?: () => void;               // hace botón a una cría o un adulto; solo si está bien
  readonly children?: ComponentChildren;       // lo que Casa pone encima, como la insignia
}
```

```text
div.pet-screen [.pet-screen--rain | --night]   borde; color de cielo
  children
  span.pet-screen__ground                     suelo a todo el ancho, 3 filas de sprite
  button.pet-scene | div.pet-scene            toque; cuadrado de 32×escala, centrado y apoyado abajo
    span.pet-image[role=img][aria-label]      imagen con el texto alternativo vivo
      span.scene.scene-{name}                 1. fondo
      span.pet-shadow                         2. sombra (CSS, sin archivo)
      span.sprite …                           3. Carogotchi
      span.layer …                            4. capas de estado
      span.layer …                            5. capa de acción
```

Todo `pet-screen` es una `PetScene`: el nido, Casa, la eclosión y la evolución; `Sprite` solo va sin escena en «Sus Carogotchis» (D-E03-41).

La sombra es un bloque opaco de 16×1 píxeles de sprite en la fila 29, `forest` de día e `ink` de noche. El texto alternativo vivo es el de E02 («{nombre}, cría, está triste»); todo lo de dentro va oculto al lector. El toque conserva el control, el nombre y el orden de foco que E02 da a la pantalla de la mascota.

**Prioridad de estado** (gana la primera; solo se pintan sus capas)

| Condición | Animación | Fondo | Capas |
|---|---|---|---|
| Sin Carogotchi | `wobble` en modo `still` | `sky-day` | `nest` |
| `stage = egg` | `wobble` | `sky-day` | `crack` 0 quieta si `hatchReady` |
| `asleep` | `sleep` | `sky-night` | `zzz` (no mientras se ve `bandage`, D-E03-29) |
| `wellbeing = sick` | `ill` | `sky-day` | `blanket`, `thermometer` |
| `wellbeing = sad` | `sad` | `sky-rain` | `rain` |
| Resto | `idle` | `sky-day` | – |

Ninguna información depende solo del color: pose, capa, escenario y la insignia de E02.

**Acciones.** `playing` se fija solo después de la respuesta correcta del servidor (INV-10), o con un toque. Durante la animación, el fondo y las capas de estado son los de la vista más nueva, normalmente la del estado resultante; al acabar se llama a `onEnd` y vuelve la animación de estado. No bloquea la navegación. Cada paso tiene su temporizador, que empieza al pintarlo, y el movimiento reducido se lee una vez, al empezar (D-E03-38).

| `action` | Secuencia | Duración |
|---|---|---|
| `feed` | `eat` 2 veces con `crumbs` | 1600 ms |
| `clean` | `happy` 2 veces con `bubbles` | 1200 ms |
| `play` | `happy` 2 veces con `sparkle` | 1200 ms |
| `heal` | `happy` 2 veces con `bandage`; dormido, mantiene `sleep` y muestra `bandage` | 1200 ms |
| `warm` | `wobble` una vez, sin pausa | 800 ms |
| `hatch` | Fila `hatch` del huevo y después `idle` de la cría | 1200 ms |
| `evolve` | Cría quieta (`still`) 600 ms, `sparkle` 800 ms, adulto quieto en `idle` 600 ms y después su estado (D-E03-14, D-E03-19) | 2000 ms |
| `touch` | `happy` una vez | 600 ms |

- `sleep` y `wake` cambian de escena, sin animación extra, y cortan lo que se esté viendo; si se sabe que duerme, sigue en `sleep` y solo se ve la capa de la acción (D-E03-21).
- Al nacer y al crecer, el paso que enseña la etapa nueva espera a que su hoja cargue o falle, 2000 ms como mucho desde que le tocaba (D-E03-35). Las hojas de la cría (eclosión) y de la cría y el adulto (evolución) se piden al empezar.
- Tocar la mascota estando bien (cría o adulto, despierto y `well`) reproduce `happy` una vez, sin llamar al servidor. En otro estado no hace nada, y tampoco mientras se reproduce algo (D-E03-13 y D-E03-18). Con movimiento reducido solo borra el mensaje.
- **Movimiento reducido:** fotograma 0 de la fila de estado y capa de acción quieta 2 s, con el texto del `toast`; `warm` y el toque no reproducen nada (D-E03-32). `hatch` y `evolve` son dos imágenes fijas (`still`), antes y después, 1000 ms cada una: el huevo con `crack` y la cría; la cría y el adulto ya en el primer fotograma de su estado.
- Nada parpadea más de 3 veces por segundo: la evolución no tiene destellos, solo las chispas de 4 fotogramas a 200 ms.

### Escalas

El sprite mide `32 × escala` px. Listas y tira usan ×2, Carodex ×3 y Casa `.sprite-home`, que se adapta por el ancho interior de `.pet-screen` (`container: pet / inline-size`, sin relleno horizontal: las 2 columnas de aire de la rejilla ya lo dan).

| Ventana | Ancho interior de `pet-screen` | Escala | Lado |
|---|---|---|---|
| Cualquiera | menos de 240 px | ×4 | 128 px |
| Cualquiera | desde 240 px | ×5 | 160 px |
| Cualquiera | desde 288 px | ×6 | 192 px |
| 600 px o más | desde 320 px | ×8 | 256 px |

```css
.sprite-home { width: 128px; height: 128px; }
@container pet (min-width: 240px) { .sprite-home { width: 160px; height: 160px; } }
@container pet (min-width: 288px) { .sprite-home { width: 192px; height: 192px; } }
@media (min-width: 600px) {
  @container pet (min-width: 320px) { .sprite-home { width: 256px; height: 256px; } }
}
```

No hay paso ×7. El ancho interior mide 364 px tanto en móviles grandes como en escritorio, así que el contenedor solo no distingue ×8 y hace falta la consulta de ventana. Con estos umbrales sale ×5 a 320 px, ×6 a 360 px y ×5 a 360 px con el texto al 200 %, como pide EXPERIENCE.md.

Todo va en px: con el texto al 200 % crecen los márgenes, el contenedor encoge y la escala baja un paso antes que provocar desplazamiento horizontal. La escena y el suelo usan los mismos umbrales. `pet-screen` sigue siendo cuadrada.

## Invariants and decisions

La numeración es la de esta épica: AD-50 a AD-56.

### AD-50 – El arte es texto

- **Binds:** 3.1 a 3.4 y toda épica que dibuje sprites
- **Prevents:** imágenes que no se pueden revisar en un diff y tres leyendas distintas.
- **Rule:** Todo sprite, capa y fondo nace en `apps/web/art/` con la leyenda de este documento. Cada Especie es un cuerpo base por etapa; caras, capas y movimientos son compartidos.
- **Why:** 24 cuerpos, 10 glifos y 11 capas sustituyen a 320 fotogramas a mano y cada píxel queda bajo revisión.

### AD-51 – Lo generado se confirma y no se toca a mano

- **Binds:** 3.1 a 3.4
- **Prevents:** hojas que no corresponden a su fuente y conflictos resueltos píxel a píxel.
- **Rule:** El generador, sin dependencias nuevas, es el único que escribe `public/sprites/` y `manifest.ts`. Salida determinista, sin fechas. Un conflicto se resuelve regenerando.
- **Why:** la compilación sigue siendo la de siempre y la revisión ve fuente y resultado.

### AD-52 – `art:check` es la puerta

- **Binds:** 3.1 a 3.4 y CI
- **Prevents:** un arte que rompa el contorno, el apoyo o la lectura sin movimiento.
- **Rule:** CI ejecuta `art:check`: las 9 reglas, la igualdad entre lo generado y lo confirmado, el conjunto exacto de archivos, los bloques PNG y el peso. Una regla no se desactiva por Especie.
- **Why:** quienes dibujan son agentes; lo que se puede medir no depende de mirar.

### AD-53 – Solo `Sprite` anima y solo el manifiesto conoce la hoja

- **Binds:** 3.1, 3.2, E05, E06, E07
- **Prevents:** filas y tiempos repetidos por las pantallas y estilos en línea que la CSP rechaza.
- **Rule:** Las pantallas pasan Especie, etapa y animación. La presentación son clases de `sprites.css`, enlazada desde `index.html`; nada de `style` ni CSS inyectado.
- **Why:** AD-17 y la CSP.

### AD-54 – La escena es función de la vista del servidor

- **Binds:** 3.2, E04, E06, E07
- **Prevents:** animar un cuidado que no se guardó o calcular en la web el estado (INV-10).
- **Rule:** El estado sale de `stage`, `asleep`, `wellbeing` y `hatchReady` con la prioridad de este documento. Una acción se anima solo tras la respuesta correcta.
- **Why:** dos dispositivos ven lo mismo.

### AD-55 – Presupuesto de arte

- **Binds:** 3.1 a 3.4 y E04 a E07
- **Prevents:** que la escena frene el primer juego en un móvil modesto.
- **Rule:** Cada PNG ≤ 4096 bytes, `public/sprites/` ≤ 150 KiB, hojas pedidas solo cuando se ven, solo si están en `manifest.ts`, con los PNG cacheados un día y `sprites.css` revalidado siempre (`no-cache`). `art:check` falla si se pasa.
- **Why:** con las 8 Especies son 53 PNG de 30.124 bytes en total (40.870 con `sprites.css`) y el mayor pesa 1.040 bytes; el margen es amplio. La comprobación de peso llega con la 3.2.

### AD-56 – Portabilidad

- **Binds:** 3.1 a 3.4
- **Prevents:** que las imágenes dependan de un servicio de la plataforma.
- **Rule:** Solo PNG y CSS servidos como archivos. Sin transformación de imágenes, sin Worker en medio y sin almacenamiento propio del proveedor.
- **Why:** AD-22.

## Performance and budget

| Límite | Valor | Quién lo comprueba |
|---|---|---|
| Cada PNG | ≤ 4096 bytes | `art:check` |
| `public/sprites/` completo, `sprites.css` incluido | ≤ 150 KiB (153 600 bytes) | `art:check` |
| Primera visita a Casa | 4 peticiones: `sprites.css`, la hoja de la Especie y etapa, `scenes.png` y `layers.png` | Prueba de navegador |

Peso construido: 53 PNG, 30.124 bytes (40.870 con `sprites.css`), y el mayor, 1.040 bytes. `PetScene` pide `layers.png` al montarse para que la primera acción no llegue sin capa. Las siluetas y `unknown` no se piden en Casa salvo fallo. Refrescar la vista no repite peticiones; una hoja que falló se vuelve a pedir al volver la conexión (D-E03-34).

Se añade a `_headers`:

```text
/sprites/*
  Cache-Control: public, max-age=86400
/sprites/sprites.css
  ! Cache-Control
  Cache-Control: no-cache
```

- **PNG:** un día, con `?v=` tomado de `manifest.ts`, y sin `immutable`: la web sirve `index.html` como respuesta de reserva a las rutas que no existen y una regla de un año guardaría ese HTML como si fuera una hoja. Por lo mismo, la web solo pide hojas que estén en `manifest.ts`.
- **`sprites.css`:** `no-cache`, porque no lleva versión en el nombre y debe cambiar con cada despliegue; una copia vieja pediría hojas con `?v=` antiguos.
- La línea `! Cache-Control` quita la cabecera que hereda de `/sprites/*`; sin ella Cloudflare uniría los dos valores con una coma.

La prueba `@ci` comprueba que la hoja se sirve como `image/png`.

## Security and privacy

- **CSP sin cambios.** Sin estilos ni scripts en línea; imágenes y CSS solo del propio origen; sin `data:`, `blob:` ni terceros.
- **Nada personal en el arte.** Los PNG y el CSS son públicos, sin sesión y solo dicen qué Especies existen. Ni nombres, ni siglas, ni alusiones a personas en píxeles, ids, comentarios o metadatos. La escena no registra ni envía nada.
- **Originalidad.** Criaturas, huevos, iconos y escenas salen de objetos cotidianos (musgo, nube, piedra, brasa, concha, polilla, trenza, farolillo). Sin carcasa de huevo, sin tres botones redondos, sin pantalla monocroma y sin parecido con un producto existente. Una persona la revisa antes de abrir el juego (3.4): publicar no tiene vuelta atrás.
- **Tono (INV-5).** Sin calaveras, lápidas, fantasmas, ojos en aspa ni cuentas atrás. Enfermo se cuenta con manta y termómetro, sin cruz roja.

## Test strategy

| Capa | Dónde | Qué demuestra |
|---|---|---|
| Generador | `apps/api/test/node/art/*.test.ts`, único sitio (pista de tests, en Node, con el Vitest del API) | Gramática; composición contra el ejemplo resuelto; aplastado, salto, lateral y repaso; huevo; silueta; PNG decodificado; dos ejecuciones con los mismos bytes |
| `art:check` | Igual | Cada regla con su caso que pasa y su caso que falla, el formato del mensaje, el presupuesto, lo generado editado a mano y el repositorio real en verde |
| Navegador | `e2e/specs/scene.spec.ts` y `scene-states.spec.ts` | Cada estado sembrado muestra su fila, fondo y capas; fotogramas por `currentTime`; acciones solo tras respuesta y ninguna si falla; duración; movimiento reducido sin animaciones; nombre de clase y `animation-name`, muestreo a mitad de fotograma; escalas a 320, 360 y 1024 px y texto al 200 % sin desplazamiento; hoja abortada usa `unknown` |

**Una sola prueba `@ci`:** «la hoja de Musguín se sirve desde el build y Casa la pinta». Es una comprobación de plataforma: solo la salida compilada lleva `_headers`, así que solo ahí se ve que la CSP admite `sprites.css` y las imágenes. Comprueba respuesta `image/png`, `background-image` puesto, 192 px de lado a 360 px y ninguna violación de CSP. El resto va sin etiqueta.

**No verificable en local:**

| Qué | Quién y dónde |
|---|---|
| Lectura cero: un niño de unos 6 años distingue los cuatro estados y encuentra «Comer», con fotogramas quietos y animados | Persona (3.2); hasta entonces la historia queda `built` |
| Nitidez y animación en dos móviles reales, Safari incluido | Persona en `preview` (3.2) |
| Aspecto y originalidad de las 8 Especies | Persona con la hoja de contacto (3.4) |
| Que el borde aplique las dos reglas de caché de `/sprites/` | Primer despliegue de `preview` |

## Portability

| Pieza | En Cloudflare | En AWS (AD-21) |
|---|---|---|
| PNG y `sprites.css` | Archivos estáticos del Worker | S3 con el resto de la web |
| Caché | `_headers` | Las mismas cabeceras en CloudFront o en los metadatos de cada objeto |
| Generador y `art:check` | Node en CI | Igual |

## Spine impact and deferred

Este documento no edita la columna.

| Dónde | Qué |
|---|---|
| AD-17 | Aclarar que las hojas PNG se generan desde fuentes de texto y se confirman en el repositorio |
| Structural seed | Añadir `apps/web/art/` (fuente del arte) y `apps/web/scripts/` (generador) |
| Contract index, «Formato de hoja de sprites» | Definido en este documento, con ruta `apps/web/src/scene/manifest.ts` (generado) y `apps/web/art/` |
| DESIGN.md | La sección «Arte provisional de E02» deja de describir criaturas en 3.1; los tiempos de la tabla de hojas no cambian |
| DESIGN.md, huevo provisional de E02 | Se redibuja por originalidad (D-E03-08): sin motas ni lunares repartidos |

**Lo que añade cada épica con este circuito:** iconos de Objetos (E04), iconos de Emote y uso de la capa `gift` (E06), siluetas en el Carodex (E05) y la escena de dos mascotas de una Cita (E07, con `Sprite` dos veces). Sonido y vibración quedan fuera.

## Open questions

Ninguna abierta. Las decisiones de producto pendientes de revisión están en `D-E03-nn` y el riesgo de originalidad en `R-E03-01`, en la [épica](../epic-escena-pixel-art.md).

## Assumptions

- **A-E03-1 – Balanceo del huevo:** «fila superior desplazada» es la mitad superior, filas 9 a 18.
- **A-E03-2 – `unknown`:** sale de `unknown.art.txt`.
- **A-E03-3 – Capas:** fotogramas y milisegundos de la tabla de capas; `sky-rain` usa cielo `M`.
- **A-E03-4 – Estados combinados:** dormido y enfermo pinta solo lo de dormido; la insignia de E02 no cambia.
- **A-E03-5 – Fondo:** el fondo de 32×32 no se repite a lo ancho (duplicaría el sol); los lados los pintan los colores de cielo y suelo.
- **A-E03-6 – Nido:** sin Carogotchi no hay Especie, así que el huevo del nido es el de Musguín, quieto (A-UX-14 de EXPERIENCE.md).
