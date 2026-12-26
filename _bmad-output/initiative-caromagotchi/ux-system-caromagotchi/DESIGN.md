---
name: Caromagotchi
description: Consola de mascotas de bolsillo, cálida y juguetona, en pixel art original con una paleta única de 16 colores.
status: final
created: "2026-12-26"
updated: "2026-12-27"
colors:
  ink: '#2B2233'
  night: '#4A3B5C'
  stone: '#6E6072'
  mist: '#C9BDB8'
  cream: '#FFF4E0'
  paper: '#F3DFC1'
  coral: '#E4685D'
  brick: '#A8392F'
  tangerine: '#F29E4C'
  sun: '#FFD35C'
  leaf: '#6BBF59'
  forest: '#2F6B45'
  sky: '#7EC8E3'
  sea: '#2D6A9F'
  blush: '#F4A6C0'
  grape: '#7B4FA6'
typography:
  display:
    fontFamily: "'Jersey 20', 'Courier New', monospace"
    fontSize: 34px
    fontWeight: 400
    lineHeight: 40px
  title:
    fontFamily: "'Jersey 20', 'Courier New', monospace"
    fontSize: 26px
    fontWeight: 400
    lineHeight: 32px
  number:
    fontFamily: "'Atkinson Hyperlegible', system-ui, sans-serif"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 24px
  body:
    fontFamily: "'Atkinson Hyperlegible', system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  label:
    fontFamily: "'Atkinson Hyperlegible', system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 16px
rounded:
  none: 0px
  sm: 4px
  md: 8px
spacing:
  '1': 4px
  '2': 8px
  '3': 12px
  '4': 16px
  '5': 24px
  '6': 32px
  touch-min: 48px
  touch-action: 64px
  border-thin: 2px
  border-frame: 4px
  shadow-sm: 2px
  shadow-md: 4px
  sprite-grid: 32px
  icon-grid: 16px
  screen-max: 420px
components:
  device-frame: { backgroundColor: '{colors.coral}', borderColor: '{colors.ink}', borderWidth: '{spacing.border-frame}', rounded: '{rounded.md}', shadowOffset: '{spacing.shadow-md}' }
  pet-screen: { backgroundColor: '{colors.sky}', groundColor: '{colors.leaf}', borderColor: '{colors.ink}', borderWidth: '{spacing.border-frame}' }
  pet-screen-night: { backgroundColor: '{colors.night}', textColor: '{colors.cream}' }
  button-primary: { backgroundColor: '{colors.sun}', textColor: '{colors.ink}', borderColor: '{colors.ink}', height: '{spacing.touch-min}', shadowOffset: '{spacing.shadow-md}' }
  button-secondary: { backgroundColor: '{colors.cream}', textColor: '{colors.ink}', borderColor: '{colors.ink}', height: '{spacing.touch-min}', shadowOffset: '{spacing.shadow-md}' }
  button-danger: { backgroundColor: '{colors.brick}', textColor: '{colors.cream}', borderColor: '{colors.ink}', height: '{spacing.touch-min}' }
  action-key: { backgroundColor: '{colors.cream}', textColor: '{colors.ink}', height: '{spacing.touch-action}', shadowOffset: '{spacing.shadow-md}' }
  action-key-disabled: { backgroundColor: '{colors.mist}', textColor: '{colors.ink}', shadowOffset: '{rounded.none}' }
  stat-meter: { trackColor: '{colors.cream}', fillColor: '{colors.forest}', lowColor: '{colors.brick}', borderColor: '{colors.ink}' }
  badge: { backgroundColor: '{colors.sun}', textColor: '{colors.ink}', borderColor: '{colors.ink}' }
  badge-sick: { backgroundColor: '{colors.brick}', textColor: '{colors.cream}', borderColor: '{colors.ink}' }
  tab-bar: { backgroundColor: '{colors.paper}', textColor: '{colors.ink}', activeColor: '{colors.sun}', height: '{spacing.touch-action}' }
  card: { backgroundColor: '{colors.cream}', textColor: '{colors.ink}', borderColor: '{colors.ink}', borderWidth: '{spacing.border-thin}', shadowOffset: '{spacing.shadow-sm}' }
  sheet: { backgroundColor: '{colors.paper}', textColor: '{colors.ink}', borderColor: '{colors.ink}', borderWidth: '{spacing.border-frame}' }
  pin-key: { backgroundColor: '{colors.cream}', textColor: '{colors.ink}', height: '{spacing.touch-action}', typography: '{typography.number}' }
  toast: { backgroundColor: '{colors.ink}', textColor: '{colors.cream}' }
  focus-ring: { color: '{colors.sea}', colorOnCoral: '{colors.ink}', colorOnDark: '{colors.sun}', width: '{spacing.border-frame}' }
---

# Caromagotchi – Sistema visual

Contrato visual del producto. El comportamiento está en [EXPERIENCE.md](./EXPERIENCE.md). Los mockups de [mockups/](./mockups/) ilustran; si un mockup contradice a `DESIGN.md` o a `EXPERIENCE.md`, mandan los documentos. Los mockups son anteriores al cambio de la fuente de títulos a Jersey 20 (2026-12-26): en tipografía manda la especificación.

## Brand & Style

Una consola de bolsillo hecha en casa: un terrario con pantalla, marco de arcilla coral y teclas cuadradas que se hunden al pulsar. Cálida, juguetona, sin prisa y sin castigos. Las criaturas son redondas, expresivas y propias del clan.

La originalidad es una regla: ninguna criatura, carcasa, disposición de botones o icono imita a un producto existente. En concreto: sin carcasa con forma de huevo, sin fila de tres botones redondos y sin pantalla LCD monocroma verdosa.

## Colors

Una sola paleta de 16 colores para sprites, iconos y UI. No se usan degradados, transparencias parciales ni colores fuera de la tabla. Tema único claro; la noche (dormir) usa `{colors.night}` dentro de la misma paleta.

| Token | Hex | Uso principal | En sprites |
|---|---|---|---|
| `ink` | `#2B2233` | Texto, bordes, sombras | Contorno de 1 px |
| `night` | `#4A3B5C` | Escena de noche | Sombra oscura |
| `stone` | `#6E6072` | Texto secundario | Gris medio |
| `mist` | `#C9BDB8` | Deshabilitado, skeleton | Gris claro |
| `cream` | `#FFF4E0` | Superficie base | Brillo, blanco |
| `paper` | `#F3DFC1` | Fondo de página, sheets, tab bar | Beige |
| `coral` | `#E4685D` | Carcasa | Cuerpo cálido |
| `brick` | `#A8392F` | Enfermo, acción destructiva, nivel bajo | Sombra roja |
| `tangerine` | `#F29E4C` | Rareza «Rara», comida | Cuerpo naranja |
| `sun` | `#FFD35C` | Acción principal, pestaña activa, foco sobre oscuro | Amarillo |
| `leaf` | `#6BBF59` | Suelo de la escena | Verde |
| `forest` | `#2F6B45` | Medidor lleno, confirmación | Verde oscuro |
| `sky` | `#7EC8E3` | Cielo de la escena | Azul claro |
| `sea` | `#2D6A9F` | Foco, agua, enlaces | Azul oscuro |
| `blush` | `#F4A6C0` | Amistad, corazones | Mejillas |
| `grape` | `#7B4FA6` | Rareza «Muy rara» y «De amistad» | Morado |

**Contraste verificado** (WCAG 2.x, ratio texto/fondo). Solo se permiten estos pares para texto:

| Texto | Fondo y ratio |
|---|---|
| `ink` | `cream` 13.97, `paper` 11.70, `sun` 10.67, `mist` 8.30, `sky` 8.16, `blush` 8.02, `tangerine` 7.08, `leaf` 6.69, `coral` 4.67 |
| `cream` | `night` 9.30, `brick` 5.85, `forest` 5.82, `grape` 5.49, `sea` 5.24 |
| `stone` | `cream` 5.38, `paper` 4.51 |
| `sea` | `cream` 5.24 (sobre `paper` da 4.39: no usar para texto) |
| `sun` | `ink` 10.67, `night` 7.11 |

El color nunca es la única señal: cada estado, rareza y aviso lleva además icono o forma y, donde hay sitio, palabra.

## Typography

- **Jersey 20** (`display`, `title`): títulos, nombres y etiquetas cortas, nunca cifras. Nunca por debajo de 20 px ni en párrafos. Tiene un solo grosor (400). Motivo: el product owner la eligió el 2026-12-26 tras una comparación, porque Pixelify Sans confundía C con O y B con G. Es más estrecha y parece más pequeña: `display` pasa de 28 a 34 px y `title` de 20 a 26 px.
- **I y l en Jersey 20:** la «I» mayúscula y la «l» minúscula casi no se distinguen. No se usa en códigos, PIN ni nada que haya que copiar; eso va en Atkinson Hyperlegible.
- **Sin ligaduras** en la fuente de títulos (`font-variant-ligatures: none`): la ligadura «fi» hacía leer «Elegir perAl» en lugar de «Elegir perfil».
- **Cifras** (`number`): toda cifra que muestre la interfaz (teclas de PIN, contadores, estadísticas, niveles y las que aparezcan dentro de un título o un nombre) va en Atkinson Hyperlegible negrita. Motivo: el product owner probó el teclado de PIN el 2026-12-26 y las cifras no se leían en la fuente de píxeles.
- **Atkinson Hyperlegible** (`body`, `label`): todo lo que se lee. Mínimo 14 px.
- Ambas fuentes se sirven desde la propia aplicación (licencia OFL), sin peticiones a terceros. [ASSUMPTION: A-UX-1]
- Tamaños en `rem` equivalentes a los px indicados, para respetar el zoom y el tamaño de texto del sistema hasta 200 %. Excepción: con el texto al 200 % en pantallas estrechas, el título `display`, el campo del código y «Borrar» crecen solo hasta donde caben en una línea; «Borrar», nunca por debajo de 14 px, y el interlineado del título encoge con sus letras. Otra excepción, en px y no en `rem`: el alto de las teclas de PIN (64 px) y el relleno de las tarjetas de mensaje (8 px arriba y abajo, 12 px a los lados), para que con texto grande quede sitio para las palabras. Motivo: con el texto al 200 %, un mensaje que desaparecía hacía que las teclas se movieran bajo el dedo ([Teclado de PIN](./EXPERIENCE.md#component-patterns)). Una tecla de PIN solo crece si su cifra no cabe.
- Sin mayúsculas sostenidas: cuestan más a quien aprende a leer.

## Layout & Spacing

- **Nombres de Clan y de Familia** (hasta 24 caracteres): pasan a dos líneas cuando no caben en una; nunca se recortan ni llevan puntos suspensivos.
Rejilla de 4 px (`spacing.1`). Todo margen, relleno y tamaño es múltiplo de 4, salvo los bordes de 2 px.

- **Móvil (< 600 px):** una columna, margen `spacing.3`, barra de pestañas fija abajo y respeto de las safe areas. Las acciones frecuentes quedan en el tercio inferior (pulgar).
- **Tableta (600–1023 px):** la consola centrada con `screen-max` 420 px y un panel lateral.
- **Ordenador (≥ 1024 px):** consola centrada y dos paneles laterales. Fondo `{colors.paper}`.
- Zona táctil mínima `spacing.touch-min` (48 px). Teclas de acción y de PIN `spacing.touch-action` (64 px). Separación mínima entre teclas `spacing.2`.

## Elevation & Depth

Sin desenfoques. La profundidad es un desplazamiento de píxeles sólido en `{colors.ink}`:

- `shadow-sm` (0 2px): tarjetas.
- `shadow-md` (0 4px): botones, teclas y carcasa.
- **Pulsado:** el elemento baja `translateY(4px)` y la sombra pasa a 0.
- **Deshabilitado:** sin sombra, fondo `{colors.mist}` y borde discontinuo.

## Shapes

Rectángulos con borde `{colors.ink}`. `rounded.sm` (4 px) en botones y tarjetas, `rounded.md` (8 px) solo en la carcasa y los sheets. Sin píldoras ni círculos, salvo lo dibujado dentro de un sprite.

## Components

| Componente | Anatomía y estados |
|---|---|
| `device-frame` | Marco coral con borde `ink` de 4 px. Envuelve cabecera, pantalla y teclas en Casa y Visita |
| `pet-screen` | Cuadrada. Cielo `sky`, suelo `leaf`, sprite centrado a escala entera. Variante `pet-screen-night` al dormir. Lluvia (triste) y manta con termómetro (enfermo) son capas de sprite |
| `button-primary`, `button-secondary`, `button-danger` | Icono 16×16 a ×2 más etiqueta. Una sola acción primaria por vista |
| `action-key` | Icono 16×16 a ×2 sobre etiqueta `label`. Rejilla de 5 columnas. Variante `action-key-disabled` |
| `stat-meter` | Icono más 5 segmentos con borde `ink`. Lleno `forest`; con 1 segmento o ninguno, `brick` más un signo «!» |
| `badge`, `badge-sick` | Cuadro de 24 px en la esquina de una miniatura: gota o lágrima (triste), termómetro (enfermo), «Z» (dormido), huevo (huevo), regalo (novedad) |
| `tab-bar` | 5 pestañas, icono sobre palabra. Activa: fondo `sun`, borde `ink` y subrayado de 4 px |
| `card` | Fila o ficha de Miembro, Carogotchi, entrada del Muro o especie |
| `sheet` | Sube desde abajo, altura máxima 80 %, título `title` y botón cerrar de 48 px |
| `pin-key` | Teclado 3×4 propio. Los dígitos escritos se ven como cuadrados rellenos. Tecla desactivada: fondo `mist`, borde discontinuo y sin sombra. Con los cuatro dígitos escritos se desactivan las cifras, no «Borrar». Alto de tecla de 64 px fijos, no en `rem`. Los cuadrados y el teclado van fijos abajo sobre fondo `paper`; en una ventana de menos de 480 px de alto se desplazan con la página |
| `toast` | Una línea con icono, sobre la barra de pestañas |
| `focus-ring` | Contorno de 4 px separado 2 px: `sea` sobre claro, `ink` sobre `coral`, `sun` sobre `night` o `ink` |
| Rareza | 1 estrella «Común», 2 «Rara», 3 «Muy rara», 2 corazones enlazados «De amistad». Forma, número y palabra, además de color |
| Medidor de Amistad | 5 corazones `blush` con borde `ink`; vacíos sin relleno. Entre Familias distintas termina en un icono de huevo |

### Sprites de Carogotchi

| Regla | Valor |
|---|---|
| Rejilla | 32×32 px por fotograma, fondo transparente (alfa 0 o 1) |
| Colores | Solo la paleta. Contorno `ink` de 1 px. Máximo 6 colores por especie |
| Render | Escala entera y `image-rendering: pixelated`: ×6 (192 px) en Casa móvil, ×8 (256 px) en pantallas ≥ 600 px, ×3 (96 px) en Carodex, ×2 (64 px) en listas |
| Apoyo | Los pies en la fila 28; 2 px de aire como mínimo a los lados |
| Archivo | Un PNG por especie y etapa: `{species}-{stage}.png`, con `stage` = `egg`, `baby` o `adult` |

| Hoja | Fila | Animación | Fotogramas | ms por fotograma | Bucle |
|---|---|---|---|---|---|
| `egg` (128×64) | 0 | `wobble` | 4 | 200 | sí, con pausa de 1 s |
| `egg` | 1 | `hatch` | 4 | 300 | no |
| `baby`, `adult` (128×192) | 0 | `idle` | 2 | 500 | sí |
| | 1 | `eat` | 4 | 200 | 2 veces |
| | 2 | `sleep` | 2 | 800 | sí |
| | 3 | `happy` | 4 | 150 | 2 veces |
| | 4 | `sad` | 2 | 700 | sí |
| | 5 | `ill` | 2 | 600 | sí |

Las celdas sobrantes quedan transparentes. El **primer fotograma** de cada fila debe expresar el estado por sí solo, porque es lo que se ve con movimiento reducido. Baño y curar reutilizan `happy` con una capa de efecto (burbujas, venda).

### Catálogo de lanzamiento

Respuesta de trabajo a la pregunta OQ-2 del PRD, **pendiente de confirmación del product owner**: 8 especies, cada una con huevo, cría y adulto, dibujadas en el repositorio por quienes desarrollan. Nombres provisionales. [ASSUMPTION: A-UX-2]

| Especie (provisional) | Rareza | Idea de silueta |
|---|---|---|
| Musguín | Común | Bola de musgo con dos brotes |
| Nubelo | Común | Nube baja con patitas |
| Rocalín | Común | Canto rodado con flequillo de hierba |
| Chispín | Rara | Gota de brasa con cresta |
| Caracola | Rara | Criatura que asoma de una concha en espiral |
| Lunilla | Muy rara | Polilla redonda con antenas de media luna |
| Trenzo | De amistad | Dos colas entrelazadas |
| Farolete | De amistad | Cuerpo de farolillo con luz dentro |

**Presupuesto de arte:** 8 especies × 40 fotogramas (8 huevo, 16 cría, 16 adulto) = **320 fotogramas** en 24 hojas. Además, iconos 16×16: 5 cuidados, 4 estadísticas, 5 pestañas, 6 Emotes y unos 9 Objetos (29), más unas 8 capas de efecto.

Además, un icono de señal tachada para la banda «No hay conexión»: cuatro barras que suben, en `cream`, y una cruz aparte en la esquina que dejan libre, en `coral`, sobre la rejilla de 16 px y a ×2. No crece con el tamaño del texto. Arte provisional, como los demás iconos.

## Do's and Don'ts

| Sí | No |
|---|---|
| Escala entera y bordes nítidos | Escalar un sprite a 1.5× o suavizarlo |
| Mismo contorno `ink` en sprites, iconos y UI | Colores nuevos «solo para esta pantalla» |
| Icono y palabra juntos | Estado comunicado solo con color |
| Un tono amable para enfermo (manta, termómetro) | Calaveras, lápidas, fantasmas o cuentas atrás |
| Criaturas y carcasa propias | Parecidos a mascotas o consolas comerciales |
