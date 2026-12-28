---
type: epic
title: "Escena pixel art"
parent: initiative-caromagotchi
covers: ["CAP-3"]
okrs: [OKR-2]
invariants: [INV-5, INV-10]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md"]
companions: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-escena-pixel-art/arch-epic-escena-pixel-art/arch-epic-escena-pixel-art.md"]
after: []
refined: true
risk: medium
---

# Escena pixel art

## Decisiones del orquestador pendientes de revisión

Estas decisiones cierran OQ-2 y la parte de E03 de OQ-1 para que la épica se pueda construir; el responsable de producto puede cambiarlas.

- **D-E03-01:** Autoría del arte (cierra OQ-2): los agentes dibujan el arte dentro del repositorio como mapas de píxeles en texto, revisables en un diff; un generador determinista los convierte en las hojas PNG de DESIGN.md y una persona aprueba el aspecto final en una hoja de contacto. Alternativas: encargar el arte a una persona o usar una herramienta de dibujo externa. Motivo: se puede construir sin esperar a nadie y cada píxel queda bajo revisión. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-02:** Catálogo (cierra OQ-2): 8 Especies al lanzar, las de DESIGN.md, con sus nombres provisionales como definitivos: Musguín, Nubelo, Rocalín (comunes), Chispín, Caracola (raras), Lunilla (muy rara), Trenzo y Farolete (de amistad), con ids `musguin`, `nubelo`, `rocalin`, `chispin`, `caracola`, `lunilla`, `trenzo` y `farolete`; E03 dibuja las 8 aunque `packages/content` solo conozca a Musguín, porque las hojas van por id. Alternativas: menos Especies al lanzar o dibujar solo las que ya estén en el contenido. Motivo: E05 y E07 las añaden al contenido sin volver al arte. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-03:** Arte por piezas: cada Especie y etapa es un cuerpo base de 32×32 con anclas de ojos y boca, y los fotogramas se componen con piezas compartidas y desplazamientos: 24 cuerpos (8 huevos, 8 crías y 8 adultos), 10 glifos de cara y 11 capas en lugar de 320 fotogramas a mano. Alternativas: dibujar cada fotograma a mano. Motivo: da coherencia entre Especies con un coste asumible. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-04:** Animaciones aplazables (cierra la parte de E03 de OQ-1): el alcance no se recorta, pero se trocea para soltar lo último sin replanificar: 3.1 entrega todo con Musguín, 3.2 los estados y efectos y 3.3 y 3.4 el resto de Especies, que pueden esperar porque una Especie sin hoja usa `unknown`. Alternativas: recortar animaciones ahora o exigir las 8 Especies para abrir. Motivo: el responsable de producto decide al final con el juego a la vista. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-05:** Sin sonido ni vibración: se mantiene A-UX-3. Alternativas: añadir sonidos o vibración. Motivo: nada del estado depende de ellos y el MVP queda más pequeño. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-06:** Evolución y eclosión sin destellos: la evolución muestra la cría, una capa de chispas de 4 fotogramas a 200 ms y el adulto, y nada parpadea más de 3 veces por segundo. Alternativas: un destello de pantalla completa. Motivo: protege a quien es sensible a los destellos. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-07:** Comprobación con un niño: la comprobación de lectura cero del PRD la hace una persona con un niño de unos 6 años (paso humano de la historia 3.2) y, mientras no se haga, la historia queda `built`, no `done`. Alternativas: darla por hecha con pruebas automáticas. Motivo: ninguna prueba sustituye a un niño que no lee. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-09:** Distinción de siluetas: la regla 8 solo compara crías y adultos (los huevos comparten silueta) y exige 16 píxeles de diferencia simétrica entre crías y 30 entre adultos, en lugar de un umbral único de 60. Alternativas: mantener 60 píxeles. Motivo: los huecos de cara obligan a unos 100 píxeles idénticos y 60 no era alcanzable. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-10:** Texto del resultado sin movimiento: los textos del resultado de una acción con movimiento reducido son «Ha comido», «Está limpio», «Ha jugado», «A dormir», «¡Arriba!», «¡Ya está bien!» y «Más calentito». Alternativas: dejar solo la capa quieta y los medidores, o un único «Hecho» para todas. Motivo: EXPERIENCE.md pide un icono fijo y texto, y cada frase dice qué ha pasado. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-11:** Huevo de la pantalla de carga: «Un momento…» conserva el huevo liso de E02, dibujado en la propia página, y no usa la hoja de Musguín. Alternativas: pintarlo con `Sprite`. Motivo: es lo primero que se ve y no debe esperar a otra descarga ni quedarse vacío si esta falla. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-12:** Señal de un cuidado: desde la 3.2, la animación y su capa sustituyen a los dos saltitos y al icono de la acción que E02 ponía junto al dibujo. Alternativas: conservar además el icono. Motivo: la capa ya dice qué ha pasado y dos señales a la vez confunden a quien no lee. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-13:** Tocar durante una acción: un toque a la mascota no interrumpe la animación de un cuidado confirmado; al terminar, vuelve a responder. Alternativas: que el toque la sustituya, como hace otro cuidado. Motivo: un niño toca muchas veces y perdería la respuesta de lo que ha hecho. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-14:** Final de la evolución: tras el adulto quieto se ve la animación de su estado, que puede ser triste, enfermo o dormido, porque E02 deja crecer con cualquier bienestar (D-E02-21). Alternativas: terminar siempre en `idle`. Motivo: la escena no debe decir que está bien si no lo está (AD-54). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-15:** Hoja de contacto: además de Especies, etapas y filas, enseña al final las capas y los tres fondos; los cinco iconos de pestaña, que no se ven en ninguna pantalla hasta E04, se aprueban en los mapas de DESIGN.md. Alternativas: dejar solo las Especies. Motivo: la originalidad (E03-REQ-74) también se aprueba para capas, escenas e iconos. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-16:** «¡Ya está bien!» sale siempre al curar, también con movimiento, como en E02; los demás textos del resultado, solo con movimiento reducido. Alternativas: limitarlo también al movimiento reducido. Motivo: los textos de E02 no cambian y curarse es la noticia que más importa. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-17:** Dibujo en listas: en «Sus Carogotchis» el sprite va quieto a ×2, sin fondo ni capas, y desde la 3.2 con la pose de su estado. Alternativas: siempre `idle`, o animado. Motivo: varias mascotas moviéndose distraen, y la pose basta para ver cómo está. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-18:** Tocar otra vez: un toque mientras la mascota aún salta por el toque anterior no la hace empezar de nuevo; al terminar, vuelve a responder. Alternativas: empezar de nuevo con cada toque. Motivo: con toques muy seguidos nunca se vería el salto entero, y así un toque nunca interrumpe nada. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-19:** Escena de la evolución: el fondo y las capas son desde el principio los del estado del adulto (de noche si está dormido), con la cría y el adulto quietos en `idle`, como dice EXPERIENCE.md; con movimiento reducido, la imagen del adulto es ya la de su estado. Alternativas: hacerla siempre de día y sin capas, o con la pose del estado en todas las imágenes. Motivo: el fondo y las capas de una acción son los del estado resultante (E03-REQ-80), y con movimiento reducido solo hay dos imágenes. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-20:** Final de la eclosión: al acabar `hatch` se abre Casa con la cría en `idle`, sin otra imagen de la cría en «Ponle nombre»; mientras se pone el nombre, el huevo ya enseña su grieta. Con movimiento reducido, las dos imágenes fijas se ven antes de abrir Casa. Alternativas: enseñar la cría un momento más antes de volver. Motivo: el último fotograma de `hatch` ya la enseña y la duración fijada es de 1200 ms. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-21:** Dormir manda: si durante una animación se sabe que está dormido, sigue en `sleep` y solo se ve la capa de la acción; «Dormir» y «Arriba» cortan lo que se esté viendo. Alternativas: dejar acabar la animación. Motivo: la escena no debe enseñar despierto a quien duerme (AD-54). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-22:** Cómo se comparan las siluetas: la regla 8 compara los cuerpos base tal como están dibujados, sin moverlos ni reflejarlos, y las crías y adultos de las cinco Especies de la 3.3 van centrados en la rejilla. Alternativas: buscar la posición en la que más se parecen. Motivo: la regla queda como dice DESIGN.md y un cuerpo copiado y movido un píxel no la pasa por estar descentrado. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-23:** Lo que gana el adulto no está en la cría: la gota `S` de Nubelo, la grieta de Rocalín, la panza `Y` de Chispín, las antenitas de Caracola y los lunares `Y` de Lunilla solo salen en el adulto; Nubelo conserva de adulto sus dos patitas, de 2 px de alto, y las alas de Lunilla son `H`. Alternativas: adelantar esos rasgos a la cría o dejar cada lectura a quien dibuja. Motivo: el cambio al crecer se ve de un vistazo y las fichas no lo decían todo. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-24:** Un solo dibujo por huevo: en los cinco huevos de la 3.3 la banda, la franja o el dibujo central es una única mancha seguida de un solo color, `K` solo está en el contorno y no hay sombras ni brillos. Alternativas: permitir un sombreado interior. Motivo: así se puede comprobar que no hay motas ni lunares, que es lo que protege la originalidad (D-E03-08). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-25:** Iconos en la hoja de contacto (cambia D-E03-15): la hoja enseña también los cinco iconos de pestaña, la silueta de reserva `unknown` y las siluetas de cada Especie, y cada capa sobre los tres fondos. Alternativas: aprobar los iconos en los mapas de DESIGN.md. Motivo: un mapa de letras no deja juzgar un dibujo ni su originalidad. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-26:** Qué vale una aprobación: antes de mirar la hoja se regenera con `pnpm art:sheet` y se anotan la fecha y el commit, sin nombres; si después cambia un dibujo, se vuelve a mirar solo ese. Alternativas: que `art:check` compare la hoja o aprobarla entera con cada cambio. Motivo: la hoja no es una puerta y podría quedarse atrás sin que nadie lo note. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-27:** Rasgos de Trenzo y Farolete: el cuerpo de Trenzo es `C` y `H` y `V` son solo las dos colas, sin mofletes; la cría tiene un cruce y el adulto, tres y una cinta `E` que ata la trenza; el papel de Farolete es `B` y su luz `Y` rodea la cara; el asa sale en la cría y en el adulto, y las dos borlas `G`, solo en el adulto. Alternativas: dejar a quien dibuja lo que las fichas no dicen. Motivo: el cambio al crecer se ve de un vistazo (D-E03-23) y un farolillo naranja con cara parecería una calabaza. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-28:** Huevos de Trenzo y Farolete: el de Trenzo es `H` a la izquierda y `V` a la derecha, a partes iguales, con el corazón `C` encima, y el de Farolete tiene una ventana `Y` lisa, sin barrotes; por lo demás siguen D-E03-24. Alternativas: mitades arriba y abajo o una ventana con cruz. Motivo: el dibujo central sigue siendo una única mancha y se puede comprobar. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-29:** Las letras de dormido bajo la tirita: mientras se ve `bandage` al curar a quien duerme, la capa `zzz` no se pinta y vuelve al acabar; no cambian `sleep`, la noche, la insignia ni el nombre, y las demás capas de acción no la ocultan. Alternativas: pintar las dos capas juntas o mover la tirita. Motivo: la tirita tapaba casi las dos letras y dejaba trozos sueltos que parecían un dibujo roto. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-30:** Qué es encenderse: para el límite de 3 destellos por segundo (E03-REQ-53), un píxel solo «se enciende» cuando pasa de transparente a opaco; un cambio de color no cuenta. Alternativas: contar también los cambios de color. Motivo: lo que destella es lo que aparece, y así el límite se puede medir en cada capa. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-31:** Letras exactas: cada capa y cada fondo de la 3.2 y la capa `gift` usan todas las letras de su fila y ninguna otra. Alternativas: que las letras de la tabla sean solo un máximo. Motivo: así las pruebas detectan un color cambiado o perdido. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-32:** Calor sin movimiento: con movimiento reducido, `warm` no reproduce nada: el sprite no se sustituye y no hay capa; lo dicen el medidor y «Más calentito». Alternativas: un huevo quieto durante 2 s. Motivo: Calor no tiene capa y una imagen quieta igual a la anterior no dice nada. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-33:** Qué se pesa: el tope de peso de `art:check` mide solo los archivos de `public/sprites/` tal como están en disco, huérfanos incluidos; la hoja de contacto, `manifest.ts` y los iconos de pestaña no cuentan, y `art:build` no pesa. Alternativas: pesar todo el arte o pesar también al generar. Motivo: es lo que se sirve, y el arte se puede escribir para mirarlo aunque CI lo rechace después. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-34:** Una hoja que falló se vuelve a pedir: cuando el navegador avisa de que vuelve la conexión (`online`), se piden otra vez las hojas que fallaron si hacen falta; `unknown` sigue hasta que cargan y entonces se ve el dibujo sin recargar. Ni el paso del tiempo ni un refresco las piden (cambia el «No reintenta» del diseño). Alternativas: no reintentar mientras dure la página. Motivo: sin esto, una mascota se quedaba en `unknown` hasta recargar. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-35:** Una etapa nueva espera a su hoja: al nacer y al crecer, lo que enseña primero la etapa nueva empieza cuando le toca y su hoja ha cargado o fallado, o 2000 ms después de cuando le tocaba; mientras, sigue lo que se veía. Los demás tiempos no cambian y «¡Vale!» funciona entretanto. Alternativas: seguir los tiempos aunque la escena quede vacía. Motivo: con una conexión lenta, el nacimiento acababa en una escena vacía. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-36:** Colores forzados: con los colores forzados del sistema, los segmentos encendidos de los medidores se pintan con el color del texto del sistema; la escena es una imagen y conserva sus colores. Alternativas: dejar que el sistema quite todos los fondos. Motivo: un medidor con 2 de 5 se veía vacío. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-37:** Ancho de la tecla «Calor»: la única tecla de un Huevo mide 48 px de ancho como mínimo, aunque su columna de cinco sea más estrecha. Alternativas: el ancho de su columna. Motivo: a 320 px un quinto de la fila es menos de lo que necesita un dedo. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-38:** Temporizadores y no `animationend`: cada paso de lo que se reproduce tiene su propio temporizador, que empieza al pintarlo; el movimiento reducido se lee una vez, al empezar, y el tipo de lo que se reproduce gana `touch`, el toque. Alternativas: acabar con `animationend`, como decía el diseño. Motivo: curar dormido no acaba nunca de animar y una animación cancelada no avisa. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-39:** Segundos fotogramas de la lluvia y las letras: en `rain` 1 la nube no se mueve y las gotas bajan 2 px, y en `zzz` 1 las dos letras suben 1 px y la pequeña va además 1 px a la izquierda; lo que sale de la zona de la capa o de la rejilla no se dibuja. Alternativas: encoger el recorrido para que no se pierda ningún píxel. Motivo: una gota no puede pasar por encima del cuerpo y el movimiento se sigue leyendo. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-40:** Dónde viven los iconos de pestaña: los cinco mapas están en `apps/web/src/app/tab-icon-maps.ts`, con la leyenda única, y `TabIcon` (`tab-icon.tsx`) traduce las letras y los pinta a ×2; `icon.tsx` no cambia. Alternativas: meterlos en `icon.tsx`. Motivo: la hoja de contacto los lee desde Node, que no carga un `.tsx`. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E03-41:** Una sola escena en cada `pet-screen`: el nido, Casa, la eclosión y la evolución usan `PetScene`, que gana `still`, `onTouch` y `children`; `Sprite` solo va sin escena en «Sus Carogotchis». Alternativas: `Sprite` en todo lo que no es Casa, como decían E03-REQ-28 y el diseño. Motivo: el nido, la eclosión y la evolución necesitan fondo y capas. Decidido por el orquestador; pendiente de revisión del responsable de producto.

### Decisiones de riesgo

- **RIESGO – R-E03-01 Originalidad (irreversible si se publica):** ninguna criatura, huevo, icono o escena puede parecerse a un producto existente; las siluetas salen de objetos cotidianos (musgo, nube, piedra, brasa, concha, polilla, trenza y farolillo), sin carcasa con forma de huevo, sin fila de tres botones redondos, sin pantalla monocroma y con revisión de originalidad por una persona antes de abrir el juego (paso humano de la historia 3.4). No hay decisiones de dinero ni de datos. Alternativas: publicar y corregir si alguien avisa. Motivo: lo publicado en un repositorio público no se puede retirar del todo. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **RIESGO – D-E03-08 Huevo y cría de Musguín:** un huevo crema con motas verdes recuerda al de un personaje de un videojuego de plataformas muy conocido y se prohíbe: el huevo es crema liso con una franja irregular de musgo `L` en la base y ningún lunar, y la cría lleva dos brotes finos juntos en el centro de la coronilla, nunca separados a los lados (parecerían orejas de rana). Ningún huevo lleva motas ni lunares repartidos: cada Especie se distingue por una banda, una franja o un único dibujo central, y el arte provisional de E02 en DESIGN.md se corrige. Alternativas: mantener las motas y revisarlo al final. Motivo: lo publicado en un repositorio público no se puede retirar del todo. Decidido por el orquestador; pendiente de revisión del responsable de producto.

## Description

Épica E03 del PRD, fase MVP. Cada Carogotchi se ve vivo en una escena con aire de consola portátil retro. El arte se escribe como texto, un generador lo convierte en hojas de sprites, el componente `Sprite` es el único que anima y `PetScene` compone fondo, mascota y capas en Casa (y la usarán la Visita de E06 y la Cita de E07). E03 no añade rutas, tablas, permisos ni contratos de API, así que no hay `contract.yaml`; el arch-epic (AD-50 a AD-56) fija el formato del arte, el generador, `Sprite` y las comprobaciones.

## Outcome

Cada Carogotchi se ve vivo en una escena con aire de consola portátil retro.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-2 | **Constancia de cuidado:** % de Miembros que cuidan un Carogotchi al menos 3 días por semana | 0 | 30 % | 50 % | 70 % | Consulta semanal: Días del Clan distintos con cuidado, por Miembro | S2 |

E03 no instrumenta nada nuevo: la medida la entrega E02. La palanca de E03 es que el estado se entienda de un vistazo. La mínima aceptable es Passable (30 %), leída en las semanas 5 a 8 tras la apertura.

## Invariants

- **INV-5 – Sin muerte permanente:** El Sistema deberá mantener recuperable mediante cuidados a todo Carogotchi desatendido, sin importar el tiempo transcurrido.
- **INV-10 – Estado compartido único:** El Sistema deberá resolver toda acción contra el estado compartido del Clan, nunca contra una copia guardada en un dispositivo. Esta regla deja abierto el camino al tiempo real (A-8).

## Requirements

**Historia 3.1 – El arte se escribe como texto y Musguín se ve en Casa**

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

**Historia 3.2 – Se ve cómo está sin leer**

- **E03-REQ-33 (OKR-2) – Bienestar sin leer:** WHEN la web muestra un Carogotchi, la web deberá expresar su bienestar (bien, triste, enfermo, dormido) con pose, capa y escenario sin texto.
- **E03-REQ-34 – Orden de capas:** La web deberá apilar la escena de atrás adelante como fondo, sombra, `Sprite` del Carogotchi, capas de estado y capa de acción.
- **E03-REQ-35 – Fondos:** La web deberá usar `sky-rain` si el Carogotchi está triste, `sky-night` (cielo `N`, luna `C`, suelo `F`) si está dormido y `sky-day` (cielo `S`, suelo `L`, sol `Y`) en los demás casos.
- **E03-REQ-36 – Capas de estado:** La web deberá añadir la capa `rain` si está triste, las capas `blanket` y `thermometer` si está enfermo y la capa `zzz` si está dormido.
- **E03-REQ-37 – Prioridad de estado:** WHEN coinciden varios estados, la web deberá elegir uno con la prioridad dormido (`sleep`), enfermo (`ill`), triste (`sad`) y bien (`idle`).
- **E03-REQ-38 – Huevo a punto de nacer:** WHILE un Huevo tiene `hatchReady`, la web deberá reproducir `wobble` con su pausa de 1 s y añadir la capa `crack`.
- **E03-REQ-39 – Comer:** WHEN el servidor confirma `feed`, la web deberá reproducir `eat` 2 veces con la capa `crumbs`.
- **E03-REQ-40 – Baño:** WHEN el servidor confirma `clean`, la web deberá reproducir `happy` 2 veces con la capa `bubbles`.
- **E03-REQ-41 – Jugar:** WHEN el servidor confirma `play`, la web deberá reproducir `happy` 2 veces con la capa `sparkle`.
- **E03-REQ-42 – Curar:** WHEN el servidor confirma `heal`, la web deberá reproducir `happy` 2 veces con la capa `bandage`, o, si el Carogotchi está dormido, mantener `sleep` con la capa `bandage` durante 1200 ms.
- **E03-REQ-43 – Calor:** WHEN el servidor confirma `warm`, la web deberá reproducir `wobble` una vez sin pausa.
- **E03-REQ-44 – Dormir y despertar:** WHEN el servidor confirma `sleep` o `wake`, la web deberá cambiar de escena sin animación de acción añadida.
- **E03-REQ-45 – Solo tras confirmar:** La web deberá empezar una animación de acción, de eclosión o de evolución solo después de la respuesta correcta del servidor, pintando únicamente lo que esa respuesta devuelve (INV-10).
- **E03-REQ-46 – Duración y regreso:** WHEN termina una animación de acción, que dura 2 s como máximo y se ve una vez, la web deberá volver a la animación de estado sin haber bloqueado la navegación.
- **E03-REQ-47 – Eclosión:** WHEN el servidor confirma la eclosión, la web deberá reproducir la fila `hatch` (4 fotogramas de 300 ms) y después `idle` de la cría.
- **E03-REQ-48 – Evolución:** WHEN el servidor confirma la evolución, la web deberá mostrar la cría quieta 600 ms, la capa `sparkle` (4 fotogramas de 200 ms, 800 ms) y después el adulto.
- **E03-REQ-49 – Tocar la mascota:** WHEN alguien toca un Carogotchi que está bien, la web deberá reproducir `happy` una vez sin llamar al servidor.
- **E03-REQ-50 – Reposo sin movimiento:** WHILE está activo «Menos movimiento» o `prefers-reduced-motion`, la web deberá mostrar sin animación el primer fotograma de la fila del estado.
- **E03-REQ-51 – Acción sin movimiento:** WHEN el servidor confirma una acción con movimiento reducido, la web deberá mostrar quieto el primer fotograma de la capa de acción durante 2 s junto con el texto del `toast`.
- **E03-REQ-52 – Eclosión y evolución sin movimiento:** WHEN el servidor confirma una eclosión o una evolución con movimiento reducido, la web deberá mostrarla como dos imágenes fijas de 1000 ms cada una, la de antes y la de después.
- **E03-REQ-53 – Sin destellos:** La web deberá evitar que cualquier elemento de la escena parpadee más de 3 veces por segundo.
- **E03-REQ-54 – Texto alternativo:** La web deberá exponer la escena como una imagen (`role="img"`) con el texto alternativo vivo de E02, envuelta en un botón para el toque y con las capas y el sprite ocultos al lector de pantalla.
- **E03-REQ-55 – Nunca solo color:** La web deberá distinguir cada estado por pose, capa, escenario e insignia, de modo que ninguna información dependa solo del color.
- **E03-REQ-56 – Tono amable:** El arte de la escena deberá representar la enfermedad y el abandono sin calaveras, lápidas, fantasmas ni cuentas atrás (INV-5).
- **E03-REQ-57 – Presupuesto de peso:** IF una hoja supera 4 KiB o el total de `apps/web/public/sprites` supera 150 KiB, THEN `art:check` deberá fallar en la integración continua.
- **E03-REQ-58 – Comprobación de lectura cero:** Una persona deberá comprobar, con la etiqueta tapada y con fotogramas quietos y animados, que un niño de unos 6 años distingue bien, triste, enfermo y dormido y encuentra qué tecla da de comer.

**Historia 3.3 – Las Especies comunes y raras tienen su arte**

- **E03-REQ-59 – Hojas comunes y raras:** El generador deberá producir las hojas `egg`, `baby` y `adult`, con sus variantes de silueta, de `nubelo`, `rocalin`, `chispin`, `caracola` y `lunilla`, sin depender de que `packages/content` las conozca.
- **E03-REQ-60 – Huevo común:** El Sistema deberá dibujar todos los huevos con la misma silueta, un óvalo de 16×20 apoyado en la fila 28, cambiando solo el dibujo interior, sin motas ni lunares repartidos y distinguiendo cada Especie por una banda, una franja o un único dibujo central.
- **E03-REQ-61 – Cuerpos y caras compartidos:** El Sistema deberá dibujar cada cría y adulto como un cuerpo base redondeado y bajo, sin extremidades largas y con los glifos de cara compartidos.
- **E03-REQ-62 – Nubelo:** El Sistema deberá dibujar a Nubelo (`K C S M H`) con cría en nube baja de tres lóbulos de 18×15 con dos patitas de 2 px, adulto de 24×16 con cuatro lóbulos y una gota `S` colgando; el huevo es `C` con banda `S`.
- **E03-REQ-63 – Rocalín:** El Sistema deberá dibujar a Rocalín (`K T M L C`) con cría en canto rodado de 16×15 con flequillo de hierba de 3 briznas, adulto de 22×16 con 5 briznas y una grieta `K`; el huevo es `M` con una franja inclinada `T`.
- **E03-REQ-64 – Chispín:** El Sistema deberá dibujar a Chispín (`K G Y B C`) con cría en gota de brasa de 14×16 con cresta de una punta, adulto de 20×22 con cresta de tres puntas y panza `Y`; el huevo es `G` con llama `Y`.
- **E03-REQ-65 – Caracola:** El Sistema deberá dibujar a Caracola (`K P R C H`) con cría en concha en espiral de 2 vueltas de 20×15 con la cara asomando abajo a la derecha, adulto de 24×18 con 3 vueltas y dos antenitas; el huevo es `P` con espiral `R`.
- **E03-REQ-66 – Lunilla:** El Sistema deberá dibujar a Lunilla (`K V H C Y`) con cría en polilla redonda de 16×14 con antenas en media luna y alas pequeñas, adulto de 24×18 con las alas abiertas y un lunar `Y` en cada una; el huevo es `V` con media luna `C`.
- **E03-REQ-67 – Regla 8, distinción:** IF las siluetas de dos Especies difieren en menos de 16 píxeles entre sus crías o de 30 entre sus adultos (diferencia simétrica de las máscaras), THEN `art:check` deberá fallar con un mensaje que nombra archivo, sección, fila y columna.

**Historia 3.4 – Las Especies de amistad y las pestañas tienen su arte**

- **E03-REQ-68 – Trenzo:** El Sistema deberá dibujar a Trenzo (`K H V C E`) con cría de cuerpo redondo de 18×14 con dos colas entrelazadas (una `H`, una `V`), adulto de 24×18 con trenza de tres cruces y huevo mitad `H` y mitad `V` con un corazón `C`.
- **E03-REQ-69 – Farolete:** El Sistema deberá dibujar a Farolete (`K B Y C G`) con cría en farolillo redondo con asa de 14×16 y luz `Y` dentro, adulto de 20×22 con dos borlas abajo y una luz `Y` más grande; el huevo es `B` con ventana `Y`.
- **E03-REQ-70 – Capa de regalo:** El generador deberá incluir en `layers.png` la capa `gift` de `apps/web/art/layers/gift.art.txt`, reservada para E06 y sin pintarse en ninguna pantalla de E03.
- **E03-REQ-71 – Iconos de pestaña:** El Sistema deberá ofrecer los 5 iconos de pestaña de 16×16 `tab-home`, `tab-backpack`, `tab-clan`, `tab-wall` y `tab-carodex` con el mecanismo de iconos existente.
- **E03-REQ-72 – Hoja de contacto:** WHEN se ejecuta `pnpm art:sheet`, el generador deberá escribir `docs/art/hoja-de-contacto.png` con todas las Especies, etapas y filas a ×4 sobre fondo `paper`.
- **E03-REQ-73 – Hoja no desplegada:** La web deberá desplegarse sin la hoja de contacto entre sus archivos publicados.
- **E03-REQ-74 – Originalidad:** El arte del juego deberá ser original, sin carcasa con forma de huevo, sin fila de tres botones redondos, sin aspecto de pantalla monocroma y sin parecido a criaturas, huevos, iconos o escenas de un producto existente.
- **E03-REQ-75 – Aprobación humana:** Una persona deberá aprobar en la hoja de contacto el aspecto final y la originalidad del arte antes de abrir el juego.

**Añadidos tras la revisión independiente (76 a 78, historia 3.1; 79 a 82, historia 3.2)**

- **E03-REQ-76 – Regla 6, color del hueco:** IF un hueco de ojos o de boca no está relleno de un solo color elegido entre `C`, `P`, `M`, `Y`, `G`, `L`, `S`, `H` y `R`, THEN `art:check` deberá fallar con un mensaje que nombra archivo, sección, fila y columna.
- **E03-REQ-77 – Archivos y bloques PNG:** IF `apps/web/public/sprites/` no contiene exactamente el conjunto de archivos generados (ni huérfanos ni ausentes) o un PNG tiene un bloque distinto de `IHDR`, `PLTE`, `tRNS`, `IDAT` e `IEND`, THEN `art:check` deberá fallar nombrando el archivo.
- **E03-REQ-78 – Capa de nido:** WHILE un Miembro está en «Sin Carogotchi», la web deberá pintar el huevo de Musguín quieto con la capa `nest` (32×32, 1 fotograma, `apps/web/art/layers/nest.art.txt`) delante.
- **E03-REQ-79 – Capas sin depender del cuerpo:** El Sistema deberá dibujar `blanket` como una franja a lo ancho delante de los pies, que ocupa las filas 22 a 29 solo en sus dos lados levantados y cuyo centro empieza en la fila 26 para no tapar nunca la boca (los huecos de cara terminan en la fila 24 como tarde), y `thermometer`, `zzz`, `bandage`, `crumbs`, `bubbles` y `sparkle` en las zonas libres (filas 0 a 11 o columnas 0 a 5 y 26 a 31), sin que ninguna capa se mueva con los fotogramas.
- **E03-REQ-80 – Escena durante una acción:** WHILE dura una animación de acción, la web deberá pintar el fondo y las capas de estado del estado resultante que devuelve el servidor.
- **E03-REQ-81 – Reproducciones seguidas:** WHEN empieza una animación de acción justo después de otra o con otra en curso, la web deberá sustituir la anterior montando el `Sprite` con una clave nueva, de modo que la animación empiece desde su primer fotograma.
- **E03-REQ-82 – Texto del resultado sin movimiento:** WHEN el servidor acepta una acción de cuidado con movimiento reducido, la web deberá mostrar el `toast` de esa acción: «Ha comido» (Comer), «Está limpio» (Baño), «Ha jugado» (Jugar), «A dormir» (Dormir), «¡Arriba!» (Arriba), «¡Ya está bien!» (Curar) y «Más calentito» (Calor).

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | El arte se escribe como texto y Musguín se ve en Casa | E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-04, E03-REQ-05, E03-REQ-06, E03-REQ-07, E03-REQ-08, E03-REQ-09, E03-REQ-10, E03-REQ-11, E03-REQ-12, E03-REQ-13, E03-REQ-14, E03-REQ-15, E03-REQ-16, E03-REQ-17, E03-REQ-18, E03-REQ-19, E03-REQ-20, E03-REQ-21, E03-REQ-22, E03-REQ-23, E03-REQ-24, E03-REQ-25, E03-REQ-26, E03-REQ-27, E03-REQ-28, E03-REQ-29, E03-REQ-30, E03-REQ-31, E03-REQ-32, E03-REQ-76, E03-REQ-77, E03-REQ-78 | INV-10 | – |
| **S2** | Se ve cómo está sin leer | E03-REQ-33, E03-REQ-34, E03-REQ-35, E03-REQ-36, E03-REQ-37, E03-REQ-38, E03-REQ-39, E03-REQ-40, E03-REQ-41, E03-REQ-42, E03-REQ-43, E03-REQ-44, E03-REQ-45, E03-REQ-46, E03-REQ-47, E03-REQ-48, E03-REQ-49, E03-REQ-50, E03-REQ-51, E03-REQ-52, E03-REQ-53, E03-REQ-54, E03-REQ-55, E03-REQ-56, E03-REQ-57, E03-REQ-58, E03-REQ-79, E03-REQ-80, E03-REQ-81, E03-REQ-82 | INV-5, INV-10 | OKR-2 |
| **S3** | Las Especies comunes y raras tienen su arte | E03-REQ-59, E03-REQ-60, E03-REQ-61, E03-REQ-62, E03-REQ-63, E03-REQ-64, E03-REQ-65, E03-REQ-66, E03-REQ-67 | INV-5 | – |
| **S4** | Las Especies de amistad y las pestañas tienen su arte | E03-REQ-68, E03-REQ-69, E03-REQ-70, E03-REQ-71, E03-REQ-72, E03-REQ-73, E03-REQ-74, E03-REQ-75 | INV-5 | – |

## Done when

- Un niño de unos 6 años reconoce sin leer si su Carogotchi está bien, triste, enfermo o dormido y encuentra la tecla de comer (paso de persona de la 3.2).
- `art:check` pasa en la integración continua con lo generado igual a lo confirmado.
- Casa muestra a Musguín desde la salida del build, con la CSP activa.
- Las 8 Especies pasan la regla 8 de distinción.
- Con movimiento reducido no hay ninguna animación y cada estado y acción se sigue entendiendo.
- Cada hoja pesa 4 KiB o menos y `public/sprites` 150 KiB o menos.

## Plan de oleadas

Análisis de la fase 2 de `docs/process/epic-loop.md`, 2026-12-27. El orden y las dependencias mandan en `tickets/tickets.toml`; esta sección añade propiedad de archivos, pistas y pasos de persona.

### Grafo y orden

```mermaid
flowchart LR
  E02["2.4 Crecimiento y nombre (E02)"] --> S1["3.1 Formato, generador y Musguín"]
  S1 --> S2["3.2 Estados y efectos"]
  S1 --> S3["3.3 Comunes y raras"]
  S3 --> S4["3.4 Amistad y pestañas"]
```

Sin ciclos. El orden de construcción es 3.1, 3.2, 3.3 y 3.4, con la 3.2 y la 3.3 en paralelo si hay dos pares de pistas. La 3.1 espera a la historia 2.4 de E02 porque sustituye `ProvisionalPet` en todos sus usos, evolución y «Sus Carogotchis» incluidos.

### Historias de contrato

No hay contratos de API. La 3.1 fija los contratos internos que las demás consumen: la leyenda y el formato de `.art.txt`, la salida del generador, `manifest.ts`, las propiedades de `Sprite` y de `PetScene`.

### Cómo trabajan las dos pistas

- **Propiedad.** `apps/web/scripts/**` y `apps/web/art/**` son de la pista de implementación en las cuatro historias.
- **Paso 0 de cada historia (pista de implementación, se confirma antes de abrir las dos pistas).** En la 3.1 fija los tipos de `manifest.ts`, las firmas de `Sprite` y `PetScene`, los scripts `art:build`, `art:check` y `art:sheet` sin lógica, el formato de los `.art.txt` y la forma de sembrar cada estado. No hay migraciones, esquemas ni rutas.
- **Pista de tests.** Posee `apps/api/test/**`, `e2e/**`, `apps/api/vitest.config.ts` y `e2e/playwright.config.ts`. Escribe desde las cláusulas EARS.
- **Pista de implementación.** Posee `apps/web/art/**`, `apps/web/scripts/**`, `apps/web/src/scene/**`, `apps/web/public/sprites/**`, el resto de `apps/web/src/**`, `docs/art/**`, `apps/api/tsconfig.node.json`, `package.json`, `index.html` y la CI. `apps/web` no tiene Vitest, así que no hay pruebas unitarias junto a su código: el generador se prueba en Node y los componentes en el navegador.
- **Cruces.** La pista de tests no toca `package.json` ni `src/`; la de implementación no edita los tests de aceptación. Los archivos generados nunca se fusionan a mano: quien fusiona segundo ejecuta `pnpm art:build`.

### Oleadas

| Oleada | Historia | Tras | Riesgo |
| --- | --- | --- | --- |
| 1 | 3.1 El arte se escribe como texto y Musguín se ve en Casa | 2.4 | Medio: fija el formato, el generador y el componente que usan E03, E05, E06 y E07 |
| 2 | 3.2 Se ve cómo está sin leer | 3.1 | Medio: es lo que un niño entiende o no; paso de persona |
| 2 | 3.3 Las Especies comunes y raras tienen su arte | 3.1 | Medio: originalidad |
| 3 | 3.4 Las Especies de amistad y las pestañas tienen su arte | 3.3 | Medio: originalidad y aprobación de persona |

### Archivos y contratos por historia

| Historia | Carpetas y archivos que crea (C) o amplía (A) | Contratos que crea | Contratos que consume |
| --- | --- | --- | --- |
| 3.1 | C: `apps/web/art/species/musguin.art.txt`, `faces.art.txt`, `unknown.art.txt`, `art/layers/{sky-day,crack,nest}.art.txt`, `apps/web/scripts/build-art.ts`, `apps/web/public/sprites/`, `apps/web/src/scene/{sprite,pet-scene}.tsx` y `manifest.ts`. A: Casa y los demás usos de `ProvisionalPet`, `index.html`, `_headers`, `styles.css`, `apps/api/tsconfig.node.json`, `package.json`, `biome.json`, CI. Elimina `ProvisionalPet` | Formato del arte, manifiesto, `Sprite`, `PetScene` | Vista de Carogotchi de E02 |
| 3.2 | C: capas y fondos en `art/layers/`. A: `pet-scene.tsx`, Casa, lo generado | Capas y prioridad de estado | `Sprite`, `manifest.ts`, resultados de `care`, eclosión y evolución de E02 |
| 3.3 | C: cinco `art/species/*.art.txt`. A: regla 8 en `art:check`, lo generado | Ninguno | Formato y generador de la 3.1 |
| 3.4 | C: `trenzo` y `farolete`, `art/layers/gift.art.txt`, `docs/art/hoja-de-contacto.png`, `scripts/art/contact-sheet.ts`, `app/tab-icon-maps.ts` y `app/tab-icon.tsx`. A: lo generado (D-E03-40) | Iconos de pestaña y capa `gift` | Formato y generador de la 3.1 |

### Recetas de fotogramas

| Hoja | Fila | Animación | Fotogramas | Receta de cada fotograma (desplazamiento vertical en px, ojos, boca) |
| --- | --- | --- | --- | --- |
| `egg` | 0 | `wobble` | 4 | 0; inclinado 1 px a la izquierda (mitad superior, filas 9 a 18, desplazada); 0; inclinado 1 px a la derecha |
| `egg` | 1 | `hatch` | 4 | huevo con `crack` 0; `crack` 1; `crack` 2 (se abre); cría `idle` 0 subida 6 px detrás de la mitad delantera del huevo, con el interior de la fila 19 en `K` |
| `baby`, `adult` | 0 | `idle` | 2 | 0, `open`, `neutral`; −1, `open`, `neutral` |
| | 1 | `eat` | 4 | 0, `open`, `open`; 0, `happy`, `neutral`; 0, `open`, `open`; 0, `happy`, `smile` |
| | 2 | `sleep` | 2 | +1, `closed`, `neutral`; +2, `closed`, `neutral` |
| | 3 | `happy` | 4 | 0, `happy`, `smile`; −2, `happy`, `smile`; −3, `happy`, `open`; −1, `happy`, `smile` |
| | 4 | `sad` | 2 | +1, `sad`, `frown`; +1, `blink`, `frown` |
| | 5 | `ill` | 2 | +1 y 1 px a la izquierda, `ill`, `open`; +1 y 1 px a la derecha, `ill`, `open` |

En un desplazamiento positivo `d`, las 2 filas inferiores del cuerpo se quedan en su sitio y las demás bajan `d` filas; las que pisarían esas 2 filas se descartan, empezando por las más bajas de las desplazadas, así que el cuerpo queda `d` filas más corto; después una pasada repasa el contorno en `K`. Uno negativo sube el dibujo entero, pies incluidos.

### Dónde viven los tests de aceptación

- Generador y `art:check`: un solo sitio, `apps/api/test/node/art/*.test.ts` (pista de tests, en Node, con el Vitest del API, que ya ejecuta `test/node`); `apps/api/tsconfig.node.json` incluye `../web/scripts` para que `build-art.ts` pase la comprobación de tipos.
- Navegador: `e2e/specs/scene.spec.ts` (3.1) y `e2e/specs/scene-states.spec.ts` (3.2). Cada estado sembrado muestra su fila (nombre de la clase y `animation-name`, muestreando a mitad de fotograma), el movimiento reducido no anima y las escalas se miran a 320, 360 y 1024 px.
- `@ci`: una sola prueba, la hoja de Musguín servida desde el build y pintada en Casa, porque solo el build aplica la CSP a `sprites.css`. Lo demás va sin etiqueta.

### Pasos de persona y verificación local

- 3.1 y 3.3 se verifican enteras en local y en CI.
- 3.2: comprobación de lectura cero con un niño de unos 6 años y prueba en dos móviles; no verificable en local.
- 3.4: una persona aprueba la hoja de contacto y la originalidad.

### Qué puede ir en paralelo y dónde choca

- **Dentro de la épica:** 3.2 y 3.3 pueden ir a la vez tras 3.1: la 3.2 toca `art/layers/`, `pet-scene.tsx` y Casa; la 3.3 solo `art/species/` y lo generado.
- **Punto de choque:** los archivos generados (`public/sprites/*.png`, `manifest.ts` y `sprites.css`) cambian en las dos. Quien fusiona segundo regenera con `pnpm art:build`, nunca resuelve a mano.
- **Con otras épicas:** E03 no toca API, migraciones, política ni contratos. Choca solo en `apps/web/src/features/home/` (Casa) con E04 (teclas que abren la Mochila) y E05 (tira de Mis Carogotchis) y en `styles.css`.

### Revisión de las fases 1 y 2 antes de construir (2026-12-28)

Hecha con E02 ya en `main`. Las cuatro historias van en una sola pull request, en el orden 3.1, 3.2, 3.3 y 3.4. Los contratos de la 3.1 están en `apps/api/test/CONTRACTS-3.1.md`.

| Historia | Ya existe | Falta | Depende de | Riesgo y modelo |
| --- | --- | --- | --- | --- |
| 3.1 | Casa, eclosión, evolución y «Sus Carogotchis» con `ProvisionalPet`; insignias, textos y estados; los mapas de Musguín, caras, `crack` y `nest` en DESIGN.md | Generador, reglas 1 a 7 y 9, `unknown`, `sky-day`, componentes, `_headers` y puerta de CI | 2.4, hecha | Medio; Sonnet |
| 3.2 | Prioridad de estados, toque, textos del resultado salvo «Más calentito» | 10 capas y fondos, animaciones tras la respuesta, movimiento reducido y tope de peso | 3.1 | Medio; Opus, por los temporizadores y las respuestas tardías en Casa |
| 3.3 | Solo las fichas de DESIGN.md | 15 cuerpos y la regla 8 | 3.1 | Medio; Opus dibuja, por la originalidad |
| 3.4 | Fichas, `gift` e iconos en DESIGN.md | 6 cuerpos, `gift`, iconos y hoja de contacto | 3.3 | Medio; Opus dibuja, Sonnet el resto |

- **Datos y API:** ninguna historia tiene migraciones, rutas, permisos ni contenido nuevo, y ninguna es solo de API. No hace falta revisión de seguridad propia: basta mirar en el diff `_headers`, la CI y que no entre ningún estilo o imagen que la CSP rechace.
- **Tamaño:** la 3.1 tiene 35 requisitos, por encima de los 30 orientativos. No se parte, porque sin pantalla el generador no se puede ver; se construye en dos commits, generador y web.
- **Otras épicas:** E04 y E05 chocan en Casa y en `styles.css`. E05 usa las siluetas; E06, `gift` y `PetScene`; E07, dos `Sprite`, y E09, el generador para su icono.

## Boundaries

- Non-goal: iconos de Objetos; owner: epic-objetos-y-mochila.
- Non-goal: iconos de Emotes y escena de Visita; owner: epic-visitar-y-ayudar.
- Non-goal: escena de Cita con dos mascotas; owner: epic-amistad-entre-carogotchis.
- Non-goal: contenido y rareza de las Especies; owner: epic-coleccion-y-carodex.
- Non-goal: sonido, vibración, `canvas` y motor de juego.
- Non-goal: cambios en la API, la base de datos o los permisos.
- Touch point: vista de Carogotchi y Casa de E02 (`speciesId`, `stage`, `wellbeing`, `asleep` y `egg.warmth`); owner: epic-cuidar-un-carogotchi.
- Touch point: `PetScene` la reutilizan la Visita y la Cita; owner: epic-escena-pixel-art.

## References

- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Epic map, E03
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#sprites-de-carogotchi
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#catálogo-de-lanzamiento
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-10, AD-17 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-escena-pixel-art/arch-epic-escena-pixel-art/arch-epic-escena-pixel-art.md (AD-50 a AD-56)

## Notes

- Decision: 2026-12-26 – guardado del PRD para esta épica: Sprites pequeños, paleta limitada y animaciones sencillas por fotogramas.
- Decision: 2026-12-26 – guardado del PRD para esta épica: Criaturas y arte originales.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E03-01, Autoría del arte (cierra OQ-2): los agentes dibujan el arte dentro del repositorio como mapas de píxeles en texto, revisables en un diff; un generador determinista los convierte en las hojas PNG de DESIGN.md y una persona aprueba el aspecto final en una hoja de contacto.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E03-02, Catálogo (cierra OQ-2): 8 Especies al lanzar, las de DESIGN.md, con sus nombres provisionales como definitivos: Musguín, Nubelo, Rocalín (comunes), Chispín, Caracola (raras), Lunilla (muy rara), Trenzo y Farolete (de amistad), con ids `musguin`, `nubelo`, `rocalin`, `chispin`, `caracola`, `lunilla`, `trenzo` y `farolete`; E03 dibuja las 8 aunque `packages/content` solo conozca a Musguín, porque las hojas van por id.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E03-03, Arte por piezas: cada Especie y etapa es un cuerpo base de 32×32 con anclas de ojos y boca, y los fotogramas se componen con piezas compartidas y desplazamientos: 24 cuerpos (8 huevos, 8 crías y 8 adultos), 10 glifos de cara y 11 capas en lugar de 320 fotogramas a mano.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E03-04, Animaciones aplazables (cierra la parte de E03 de OQ-1): el alcance no se recorta, pero se trocea para soltar lo último sin replanificar: 3.1 entrega todo con Musguín, 3.2 los estados y efectos y 3.3 y 3.4 el resto de Especies, que pueden esperar porque una Especie sin hoja usa `unknown`.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E03-05, Sin sonido ni vibración: se mantiene A-UX-3.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E03-06, Evolución y eclosión sin destellos: la evolución muestra la cría, una capa de chispas de 4 fotogramas a 200 ms y el adulto, y nada parpadea más de 3 veces por segundo.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E03-07, Comprobación con un niño: la comprobación de lectura cero del PRD la hace una persona con un niño de unos 6 años (paso humano de la historia 3.2) y, mientras no se haga, la historia queda `built`, no `done`.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E03-09, Distinción de siluetas: la regla 8 solo compara crías y adultos (los huevos comparten silueta) y exige 16 píxeles de diferencia simétrica entre crías y 30 entre adultos, en lugar de un umbral único de 60.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: R-E03-01, Originalidad (irreversible si se publica): ninguna criatura, huevo, icono o escena puede parecerse a un producto existente; las siluetas salen de objetos cotidianos (musgo, nube, piedra, brasa, concha, polilla, trenza y farolillo), sin carcasa con forma de huevo, sin fila de tres botones redondos, sin pantalla monocroma y con revisión de originalidad por una persona antes de abrir el juego (paso humano de la historia 3.4). No hay decisiones de dinero ni de datos.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E03-08, Huevo y cría de Musguín: un huevo crema con motas verdes recuerda al de un personaje de un videojuego de plataformas muy conocido y se prohíbe: el huevo es crema liso con una franja irregular de musgo `L` en la base y ningún lunar, y la cría lleva dos brotes finos juntos en el centro de la coronilla, nunca separados a los lados (parecerían orejas de rana). Ningún huevo lleva motas ni lunares repartidos: cada Especie se distingue por una banda, una franja o un único dibujo central, y el arte provisional de E02 en DESIGN.md se corrige.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E03-10, Texto del resultado sin movimiento: los textos del resultado de una acción con movimiento reducido son «Ha comido», «Está limpio», «Ha jugado», «A dormir», «¡Arriba!», «¡Ya está bien!» y «Más calentito».
- Decision: 2026-12-27 – sin `contract.yaml`: E03 no añade rutas, tablas, permisos ni contratos de API; sí hay arch-epic porque fija el formato del arte, el generador, `Sprite` y las comprobaciones.
- Decision: 2026-12-27 – las capas y fondos `crack`, `nest` y `sky-day` son de la 3.1, `gift` es de la 3.4 y los demás, de la 3.2; la 3.2 pinta `crack` sobre el huevo con `hatchReady`.
- Assumption: la regla 4 se comprueba sobre los cuerpos base.
- Assumption: `scenes.png` mide 96×32 desde la 3.1, con las celdas de `sky-rain` y `sky-night` transparentes hasta la 3.2.
- Assumption: el juego no se abre entre la 3.1 y la 3.2, porque entre las dos la pose y el fondo aún no cambian con el estado.
- Waits on epic-cuidar-un-carogotchi because: etapas y bienestar de E02, y la historia 2.4 completa los usos de `ProvisionalPet` que la 3.1 sustituye.
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: todo comando de juego nuevo debe exigir en su lote `memberActive` del dueño de cada Carogotchi que escribe: `versionIs` del Carogotchi solo no basta, porque una retirada en el tercer intento no los toca (D-E02-27, AD-47 de E02). Si una Especie del contenido falta, Casa, «Sus Carogotchis» y las métricas responden `internal`: una Especie publicada se retira con `retired: true`, nunca se borra.
