---
id: 1
type: story
title: "El arte se escribe como texto y Musguín se ve en Casa"
parent: epic-escena-pixel-art
covers: ["E03-REQ-01", "E03-REQ-02", "E03-REQ-03", "E03-REQ-04", "E03-REQ-05", "E03-REQ-06", "E03-REQ-07", "E03-REQ-08", "E03-REQ-09", "E03-REQ-10", "E03-REQ-11", "E03-REQ-12", "E03-REQ-13", "E03-REQ-14", "E03-REQ-15", "E03-REQ-16", "E03-REQ-17", "E03-REQ-18", "E03-REQ-19", "E03-REQ-20", "E03-REQ-21", "E03-REQ-22", "E03-REQ-23", "E03-REQ-24", "E03-REQ-25", "E03-REQ-26", "E03-REQ-27", "E03-REQ-28", "E03-REQ-29", "E03-REQ-30", "E03-REQ-31", "E03-REQ-32", "E03-REQ-76", "E03-REQ-77", "E03-REQ-78"]
okrs: []
invariants: [INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-escena-pixel-art/arch-epic-escena-pixel-art/arch-epic-escena-pixel-art.md"]
after: ["2.4"]
refined: true
hitl: false
risk: medium
---

# El arte se escribe como texto y Musguín se ve en Casa

## Description

El arte se escribe como mapas de píxeles en texto, un generador determinista lo convierte en hojas PNG comprobadas en la integración continua y Casa muestra a Musguín animado con el componente `Sprite` en lugar del arte provisional.

**Riesgo medio:** el arte publicado debe ser original (R-E03-01 y D-E03-08).

## Requirements

- **E03-REQ-01 – Arte como texto:** El Sistema deberá tener el arte fuente como mapas de píxeles en texto, un carácter por píxel, en `apps/web/art/` y las hojas generadas confirmadas en git en `apps/web/public/sprites/`.
- **E03-REQ-02 – Leyenda única:** El generador deberá interpretar una sola leyenda (`.` transparente, `K` ink, `N` night, `T` stone, `M` mist, `C` cream, `P` paper, `R` coral, `B` brick, `G` tangerine, `Y` sun, `L` leaf, `F` forest, `S` sky, `E` sea, `H` blush, `V` grape) en lugar de la leyenda provisional del arte de E02.
- **E03-REQ-03 – Archivo de Especie:** El generador deberá leer de `apps/web/art/species/{id}.art.txt` las secciones `[egg]`, `[baby]` y `[adult]`, tras una primera línea `# art v1 species`, cada una con un mapa de 32×32 y, en `baby` y `adult`, las anclas `eyes = x,y` (hueco de 12×4) y `mouth = x,y` (hueco de 6×3), pintados en el cuerpo con el color de la cara.
- **E03-REQ-04 – Glifos de cara:** El generador deberá componer las caras con los glifos compartidos de `apps/web/art/faces.art.txt` (ojos de 12×4 `open`, `blink`, `closed`, `happy`, `sad` e `ill`; bocas de 6×3 `neutral`, `open`, `smile` y `frown`), que usan solo `K`, `C`, `H` y `.`, pintados encima del cuerpo de modo que lo transparente deje verlo.
- **E03-REQ-05 – Receta del huevo:** WHEN el generador compone la hoja `egg`, el generador deberá producir la fila 0 `wobble` (quieto, mitad superior, filas 9 a 18, desplazada 1 px a la izquierda, quieto, desplazada 1 px a la derecha) y la fila 1 `hatch` (huevo con `crack` 0, con `crack` 1, con `crack` 2 abierto y cría `idle` 0 subida 6 px detrás de la mitad delantera del huevo, con el interior de la fila 19 pintado en `K`).
- **E03-REQ-06 – Receta de cría y adulto:** WHEN el generador compone una hoja `baby` o `adult`, el generador deberá aplicar la tabla «Recetas de fotogramas» de la épica, igual para todas las Especies, de modo que un desplazamiento positivo `d` deje en su sitio las 2 filas inferiores del cuerpo, baje `d` filas las demás, descarte las que pisarían esas 2 filas empezando por las más bajas de las desplazadas (el cuerpo queda `d` filas más corto) y repase después el contorno en `K`, y que uno negativo suba el dibujo entero, pies incluidos.
- **E03-REQ-07 – Filas, tiempos y bucles:** El Sistema deberá disponer las hojas con las filas, fotogramas, milisegundos y bucles de la tabla de DESIGN.md: `wobble` 4 a 200 ms con pausa de 1 s, `hatch` 4 a 300 ms sin bucle, `idle` 2 a 500 ms, `eat` 4 a 200 ms 2 veces, `sleep` 2 a 800 ms, `happy` 4 a 150 ms 2 veces, `sad` 2 a 700 ms e `ill` 2 a 600 ms.
- **E03-REQ-08 – Tamaños de hoja:** El generador deberá escribir PNG de 8 bits con paleta de 128×64 px para `egg`, de 128×192 px para `baby` y `adult`, `layers.png` con una fila por capa de 4 columnas de 32 px y `scenes.png` de 96×32 px, con las celdas sobrantes transparentes.
- **E03-REQ-09 – Siluetas y reserva:** El generador deberá escribir por cada hoja de Especie una variante `-silhouette` con todo píxel no transparente en `K` y las hojas de reserva `unknown-{stage}.png` con una silueta `T` y un «?» en `C`.
- **E03-REQ-10 – Manifiesto único:** El generador deberá escribir `apps/web/src/scene/manifest.ts` con las Especies, sus hojas, filas, fotogramas, milisegundos y bucles, como único sitio de la web que conoce la disposición de una hoja.
- **E03-REQ-11 – Hoja de estilos estática:** WHEN se ejecuta `pnpm art:build`, el generador deberá escribir `apps/web/public/sprites/sprites.css`, enlazada desde `index.html`, con las clases de animación derivadas de `manifest.ts` y cada hoja pedida con `?v=` y el hash de contenido del manifiesto, sin ninguna regla cuyo resultado dependa del orden entre `sprites.css` y `styles.css`.
- **E03-REQ-12 – Generador determinista:** WHEN `apps/web/scripts/build-art.ts` se ejecuta dos veces con las mismas fuentes, el generador deberá producir los mismos bytes en PNG, `manifest.ts` y `sprites.css`, sin reescribir un PNG cuyos píxeles no cambian, sin dependencias nuevas y usando `node:zlib`.
- **E03-REQ-13 – Generado al día:** IF los píxeles descomprimidos de un PNG, `manifest.ts` o `sprites.css` que generaría el generador difieren de lo confirmado en git, THEN `pnpm art:check` deberá fallar nombrando el archivo que difiere.
- **E03-REQ-14 – Regla 1, leyenda y tamaño:** IF un mapa tiene un carácter fuera de la leyenda, no mide 32 líneas de 32 caracteres (o el tamaño de su tipo) o su archivo no empieza por `# art v1 <tipo>`, THEN `art:check` deberá fallar con un mensaje por cada error de las fuentes, sin parar en el primero, que nombra archivo, sección, fila y columna.
- **E03-REQ-15 – Regla 2, colores:** IF una Especie usa más de 6 colores contando `K`, sin contar glifos ni capas, THEN `art:check` deberá fallar con un mensaje que nombra archivo, sección, fila y columna.
- **E03-REQ-16 – Regla 3, contorno:** IF un píxel no transparente con un vecino transparente arriba, abajo, a la izquierda o a la derecha, o en el borde de su caja, no es `K`, THEN `art:check` deberá fallar con un mensaje que nombra archivo, sección, fila y columna.
- **E03-REQ-17 – Regla 4, apoyo:** IF la fila no transparente más baja de `egg`, `baby` o `adult` no es la 28 contando desde 0, THEN `art:check` deberá fallar con un mensaje que nombra archivo, sección, fila y columna.
- **E03-REQ-18 – Regla 5, aire:** IF un cuerpo base de Especie tiene píxeles en las columnas 0, 1, 2, 29, 30 o 31 o en las filas 0 a 3, o un fotograma generado los tiene en las columnas 0, 1, 30 o 31, THEN `art:check` deberá fallar con un mensaje que nombra archivo, sección, fila y columna.
- **E03-REQ-19 – Regla 6, anclas:** IF el hueco de ojos o el de boca solapa el contorno del cuerpo (estar adyacente está permitido) o termina por debajo de la fila 24, THEN `art:check` deberá fallar con un mensaje que nombra archivo, sección, fila y columna.
- **E03-REQ-20 – Regla 7, tamaño:** IF la caja de una cría no mide de 14 a 20 px de ancho y de 12 a 18 de alto, la de un adulto no mide de 18 a 26 de ancho y de 16 a 24 de alto, o el adulto no es al menos 3 px más ancho o más alto que su cría, THEN `art:check` deberá fallar con un mensaje que nombra archivo, sección, fila y columna.
- **E03-REQ-21 – Regla 9, primer fotograma:** IF dos de los primeros fotogramas de `idle`, `sleep`, `sad` e `ill` difieren entre sí en menos de 12 píxeles, THEN `art:check` deberá fallar con un mensaje que nombra archivo, sección, fila y columna.
- **E03-REQ-22 – Puerta de CI:** La integración continua deberá ejecutar `art:check` en el trabajo `checks`, dentro de `pnpm lint` o como paso propio, y fallar si falla.
- **E03-REQ-23 – Un solo componente anima:** El Sistema deberá animar mascotas solo con el componente `Sprite({ species, stage, animation, scale, loop?, onEnd?, silhouette?, still? })` de `apps/web/src/scene/sprite.tsx`, cuyo modo `still` muestra el primer fotograma sin animar, sin `canvas`, motor de juego ni librería.
- **E03-REQ-24 – Píxel nítido:** El componente `Sprite` deberá pintar un elemento de `32 × scale` px con la hoja como `background-image`, `image-rendering: pixelated`, la fila elegida con `background-position-y` y la animación CSS `steps(n)` sobre `background-position-x`.
- **E03-REQ-25 – Escalas enteras:** La web deberá pintar la mascota de Casa a ×6 si el ancho interior de `pet-screen` mide 288 px o más, a ×8 si además la ventana mide 600 px o más y ese ancho 320 px o más, a ×3 en Carodex y a ×2 en listas y tira.
- **E03-REQ-26 – Bajada de escala:** WHEN el ancho interior de `pet-screen` mide menos de 288 px, también por el texto al 200 %, la web deberá bajar la escala de Casa a ×5 (desde 240 px) o a ×4 (por debajo) con consultas de contenedor, sin JavaScript y sin desplazamiento horizontal.
- **E03-REQ-27 – Musguín:** El Sistema deberá dibujar a Musguín (`musguin`, paleta `K L F C H`) con cría en bola de musgo de 16×16 con dos brotes finos (tallo de 1 px con una hojita) juntos en el centro de la coronilla, nunca separados a los lados, adulto de 22×18 con tres brotes, una hojita y 4 motas `F`, y huevo crema liso con una franja irregular de musgo `L` en las filas inferiores y ningún lunar.
- **E03-REQ-28 – Casa con la escena:** La web deberá mostrar el Carogotchi con `PetScene({ carogotchi, playing? })` en Casa (fondo `sky-day`, sombra y `Sprite` de atrás adelante) y con `Sprite` en todos los demás usos de `ProvisionalPet` (nido de «Sin Carogotchi», Huevo, eclosión, cría, adulto, evolución y «Sus Carogotchis»), eliminando `ProvisionalPet` y la leyenda provisional de E02. (Construido con `PetScene` en todo `pet-screen`: D-E03-41.)
- **E03-REQ-29 – Animación de reposo:** WHILE el Carogotchi está bien y no hay acción en curso, la web deberá reproducir `idle` en bucle, o `wobble` con pausa de 1 s si es un Huevo.
- **E03-REQ-30 – Especie sin hoja:** IF el manifiesto no tiene hoja para el `speciesId` recibido, THEN la web deberá usar la hoja `unknown` de su etapa.
- **E03-REQ-31 – Entrega estática:** La web deberá pedir solo las hojas que están en `manifest.ts`, cada una con su `?v=` y cuando su Especie y etapa se ven, como archivo estático sin depender de ningún servicio de Cloudflare, con `Cache-Control: public, max-age=86400` en los PNG y `Cache-Control: no-cache` en `/sprites/sprites.css`, que no lleva versión en el nombre y debe cambiar con cada despliegue.
- **E03-REQ-32 – Comprobación `@ci`:** La integración continua deberá ejecutar una sola prueba de navegador etiquetada `@ci` de la escena, que comprueba contra el build que la hoja de Musguín se sirve como `image/png` y Casa la pinta.
- **E03-REQ-76 – Regla 6, color del hueco:** IF un hueco de ojos o de boca no está relleno de un solo color elegido entre `C`, `P`, `M`, `Y`, `G`, `L`, `S`, `H` y `R`, THEN `art:check` deberá fallar con un mensaje que nombra archivo, sección, fila y columna.
- **E03-REQ-77 – Archivos y bloques PNG:** IF `apps/web/public/sprites/` no contiene exactamente el conjunto de archivos generados (ni huérfanos ni ausentes) o un PNG tiene un bloque distinto de `IHDR`, `PLTE`, `tRNS`, `IDAT` e `IEND`, THEN `art:check` deberá fallar nombrando el archivo.
- **E03-REQ-78 – Capa de nido:** WHILE un Miembro está en «Sin Carogotchi», la web deberá pintar el huevo de Musguín quieto con la capa `nest` (32×32, 1 fotograma, `apps/web/art/layers/nest.art.txt`) delante.

## Invariants & Boundaries

- Binding invariants: `INV-10` (Estado compartido único)
- Must not change: Ninguna ruta, tabla, permiso ni contrato de API; la web pinta solo lo que devuelve el servidor y los iconos de E02 siguen como están.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-04, E03-REQ-05, E03-REQ-06, E03-REQ-07, E03-REQ-08, E03-REQ-09 | Fuentes de Musguín y glifos; `pnpm art:build` | Tres hojas, sus siluetas, `unknown`, `layers.png` y `scenes.png` con la leyenda, recetas, filas y tamaños indicados; `hatch` 3 con la cría subida 6 px | Pruebas de Node sobre los PNG |
| E03-REQ-10, E03-REQ-11, E03-REQ-12, E03-REQ-13 | Generar dos veces; editar un píxel sin regenerar | Bytes idénticos y sin reescribir PNG iguales; `art:check` falla y nombra el archivo; `manifest.ts` y `sprites.css` coherentes | Pruebas de Node |
| E03-REQ-14, E03-REQ-15, E03-REQ-16, E03-REQ-17, E03-REQ-18, E03-REQ-19, E03-REQ-20, E03-REQ-21 | Una fuente mala por cada regla 1 a 7 y 9 (cabecera incluida), dos errores a la vez, más la de Musguín | Cada una falla con archivo, sección, fila y columna, y se informan todos los errores; Musguín pasa | Pruebas de Node |
| E03-REQ-22, E03-REQ-23, E03-REQ-24, E03-REQ-25, E03-REQ-26 | Pull request con arte roto; Casa a 320, 360 y 1024 px y a 360 px con texto al 200 % | CI en rojo; solo `Sprite` anima; ×5 a 320 px, ×6 a 360 px, ×8 a 1024 px y ×5 a 360 px con texto al 200 %, sin desplazamiento horizontal; `Sprite` admite ×3, ×2 y `still` | CI y Playwright |
| E03-REQ-27, E03-REQ-28, E03-REQ-29 | Carogotchi y Huevo sembrados en Casa; «Sus Carogotchis» | Musguín en `idle` o `wobble` sobre `sky-day`; no queda `ProvisionalPet` en ningún uso | Playwright y revisión del diff |
| E03-REQ-30, E03-REQ-31 | `speciesId` sin hoja; red del navegador | Hoja `unknown`; solo se piden las hojas visibles que están en el manifiesto, con `?v=`; los PNG con `Cache-Control: public, max-age=86400` y `sprites.css` con `no-cache` | Playwright |
| E03-REQ-32 | Build de producción | La prueba `@ci` ve la hoja servida como `image/png` y pintada con la CSP activa | Playwright contra el build |
| E03-REQ-76 | Hueco con `K`, con `F` y con dos colores; hueco relleno de `L` | Fallan los tres primeros y pasa el último | Pruebas de Node |
| E03-REQ-77 | Un PNG huérfano, uno ausente y un PNG con un bloque `tEXt` | `art:check` falla y nombra el archivo | Pruebas de Node |
| E03-REQ-78 | Miembro sin Carogotchi en Casa | Huevo de Musguín quieto con la capa `nest` delante | Playwright |

Verify: En `preview`, Casa pinta a Musguín desde `/sprites/` con `image-rendering: pixelated` y sin errores de CSP, y cambiar un píxel de la fuente sin regenerar hace fallar `art:check` en CI.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-escena-pixel-art/epic-escena-pixel-art.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#sprites-de-carogotchi
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-10, AD-17 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-escena-pixel-art/arch-epic-escena-pixel-art/arch-epic-escena-pixel-art.md (AD-50 a AD-56)

## Notes

- Orden de construcción: primera de E03; espera a la historia 2.4 de E02, porque sustituye `ProvisionalPet` en todos sus usos.
- Paralelismo: ninguna historia de E03 puede empezar antes; después, la 3.2 y la 3.3 pueden ir a la vez.
- Archivos de choque: `apps/web/src/features/home/` (Casa, con E04 y E05), las demás pantallas que usan `ProvisionalPet`, `styles.css`, `index.html`, `package.json`, la CI y `e2e/support/labels.ts`.
- Sin pasos de persona.
- La tabla «Recetas de fotogramas» está en la sección «Plan de oleadas» de la épica.
- Las capas y fondos `crack` (fotogramas 0 a 2 de la fila `hatch`), `nest` y `sky-day` se escriben aquí; `gift`, en la 3.4, y los demás, en la 3.2, que además pinta `crack` sobre el huevo con `hatchReady`.
- `apps/web/scripts/**` y `apps/web/art/**` son de la pista de implementación; las pruebas del generador van solo en `apps/api/test/node/art/*.test.ts`.
- Hasta que la 3.2 esté `built`, la escena no cambia de pose ni de fondo con el estado; la insignia de E02 se conserva y conviene no abrir el juego entre las dos.
- Sin `contract.yaml`: E03 no añade rutas, tablas, permisos ni contratos de API.
