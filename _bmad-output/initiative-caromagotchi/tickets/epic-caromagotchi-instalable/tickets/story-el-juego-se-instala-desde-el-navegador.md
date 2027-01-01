---
id: 1
type: story
title: "El juego se instala desde el navegador"
parent: epic-caromagotchi-instalable
covers: ["E09-REQ-01", "E09-REQ-02", "E09-REQ-03", "E09-REQ-04", "E09-REQ-05", "E09-REQ-06", "E09-REQ-07", "E09-REQ-08", "E09-REQ-09", "E09-REQ-10", "E09-REQ-11", "E09-REQ-12", "E09-REQ-13", "E09-REQ-14", "E09-REQ-15", "E09-REQ-16", "E09-REQ-17", "E09-REQ-18", "E09-REQ-19", "E09-REQ-20"]
okrs: []
invariants: [INV-6]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md"]
after: ["1.5", "2.4", "3.1"]
refined: true
hitl: true
risk: medium
---

# El juego se instala desde el navegador

## Description

Cada Miembro pone Caromagotchi en su pantalla de inicio desde «Yo» o desde la tarjeta única de Casa, con nombre e icono propios. Una persona lo instala en un Android y en un iPhone reales. Necesita Casa y el `sheet` de E02 y el generador de arte de E03, al que añade la salida de los iconos. Entrega el manifiesto, los iconos generados, los metadatos, las cabeceras, las zonas seguras y `apps/web/src/features/install/`. No registra ningún service worker (llega con la 9.2). No hay `contract.yaml` porque no añade rutas, tablas ni permisos.

## Requirements

- **E09-REQ-01 – Manifiesto:** La web deberá enlazar desde `index.html` el archivo `apps/web/public/manifest.webmanifest` con `name` y `short_name` «Caromagotchi», `lang` `es`, `start_url` `/`, `scope` `/`, `display` `standalone`, `theme_color` `#E4685D`, `background_color` `#F3DFC1` y sin `orientation`.
- **E09-REQ-02 – Iconos del manifiesto:** La web deberá declarar en `icons` del manifiesto `icon-192.png` e `icon-512.png` con propósito `any` e `icon-maskable-512.png` con propósito `maskable` y el dibujo dentro de un círculo de radio 17 píxeles de arte desde el centro del mapa de 32×32.
- **E09-REQ-03 – Metadatos de la página:** La web deberá incluir en `index.html` `<meta name="theme-color">`, `<link rel="apple-touch-icon" href="/icons/apple-touch-icon-180.png">`, `<meta name="mobile-web-app-capable" content="yes">`, `<meta name="apple-mobile-web-app-title" content="Caromagotchi">` y `viewport-fit=cover` en el `viewport`.
- **E09-REQ-04 – Icono propio:** La web deberá dibujar su icono en `apps/web/art/app-icon.art.txt` como un mapa de píxeles original de 32×32, con la leyenda de E03, que muestra un huevo crema liso con una franja de musgo `L` en la base, dentro de un nido, sobre fondo `coral`.
- **E09-REQ-05 – Escalado de los iconos:** WHEN se ejecuta `art:build`, el generador de arte de E03 deberá escalar el mapa del icono por vecino más próximo y sin dependencias nuevas a 192 (×6), 512 (×16), 180 (×5, 160 centrados sobre `coral`) y `maskable` de 512 (×12, 384 centrados sobre `coral`).
- **E09-REQ-06 – Iconos al día:** IF un PNG confirmado en git difiere de lo que produce el generador, THEN `art:check` deberá fallar.
- **E09-REQ-07 – Prueba del generador:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán comprobar que el generador produce los tamaños exactos y los mismos bytes en dos ejecuciones.
- **E09-REQ-08 – Cabeceras de instalación:** La web deberá declarar en `apps/web/public/_headers` para `/manifest.webmanifest` `Cache-Control: no-cache` y `Content-Type: application/manifest+json` y para `/icons/*` `Cache-Control: public, max-age=86400`, con la CSP `default-src 'self'` y `manifest-src 'self'` solo si el navegador lo exige.
- **E09-REQ-09 – Zonas seguras:** La web deberá sumar `env(safe-area-inset-bottom)` en la barra de pestañas y el teclado de PIN, `env(safe-area-inset-top)` en la cabecera y la banda «No hay conexión» y los márgenes seguros en los laterales.
- **E09-REQ-10 – Entrada en «Yo»:** WHILE el juego se puede instalar y no está instalado, la web deberá mostrar en «Yo» la fila «Poner en la pantalla de inicio».
- **E09-REQ-11 – Diálogo del navegador:** WHEN el navegador emite `beforeinstallprompt`, la web deberá llamar a `preventDefault()`, guardar el evento solo en memoria y abrir con él el diálogo del navegador al tocar «Instalar».
- **E09-REQ-12 – Aviso de instalado:** WHEN llega el evento `appinstalled`, la web deberá mostrar el `toast` «¡Listo! Ya está en tu pantalla», también si se instaló desde la tarjeta de Casa, en cuyo caso se muestra sobre Casa. Con otra pantalla a la vista no se dice nada (D-E09-20).
- **E09-REQ-13 – Pasos en iOS:** WHEN un Miembro toca la fila en iOS Safari (`navigator.standalone` definido, sin `beforeinstallprompt` y con `navigator.maxTouchPoints > 0`), la web deberá mostrar el `sheet` «Ponlo en tu pantalla» con «1. Toca Compartir (si no lo ves, toca antes “…”)», «2. Elige “Añadir a pantalla de inicio”», «3. Toca “Añadir”», sus iconos de píxel (cuadrado con flecha hacia arriba y cuadrado con «+»), bajo los pasos «Mejor en tu propio móvil o tableta» y el botón «Entendido».
- **E09-REQ-14 – Pasos accesibles:** La web deberá presentar los pasos de iOS como una lista ordenada con iconos acompañados de texto, en un `sheet` que se cierra con Esc y devuelve el foco.
- **E09-REQ-15 – Sin entrada cuando no toca:** IF el navegador no admite instalar, el juego ya está instalado o llega `appinstalled`, THEN la web deberá ocultar la fila de «Yo» y la tarjeta de Casa, salvo la fila en Safari de iOS, donde no se puede saber que ya está instalado.
- **E09-REQ-16 – Tarjeta única en Casa:** WHEN un Miembro abre Casa con dos fechas guardadas en `install.openDays`, sin `install.cardSeen` puesto y con el juego instalable, la web deberá mostrar la tarjeta «Pon el juego en tu pantalla» con «Ver cómo» y «Ahora no».
- **E09-REQ-17 – Respuesta a la tarjeta:** WHEN un Miembro toca «Ver cómo» o «Ahora no» o sale de Casa con la tarjeta a la vista, la web deberá escribir `install.cardSeen` y no volver a mostrarla en ese dispositivo, abriendo con «Ver cómo» el diálogo del navegador o los pasos de iOS. Solo sale de Casa quien toca otra pestaña o «Yo»: una pantalla que se abre sola no cuenta (D-E09-14). Está «a la vista» si al menos la mitad de la tarjeta ha estado en la ventana desde que se abrió esa Casa (D-E09-21).
- **E09-REQ-18 – Datos solo en el dispositivo:** La web deberá guardar lo relativo a la instalación solo en `localStorage`, en `install.openDays` (hasta 2 fechas locales) e `install.cardSeen`, sin enviar nada al servidor ni registrar quién instala.
- **E09-REQ-19 – Prueba del manifiesto:** Las pruebas de navegador deberán comprobar en `e2e/specs/install.spec.ts`, contra el build en Chromium y sin etiqueta `@ci` (puerta local o ejecución manual `full`), que el manifiesto se sirve con su tipo y sus campos.
- **E09-REQ-20 – Instalación en teléfonos reales:** Una persona deberá instalar el juego desde `preview` o producción en un Android real y en un iPhone real y comprobar el icono, el nombre «Caromagotchi», las zonas seguras en un iPhone con muesca y que el texto de los pasos de iOS corresponde a lo que se ve en ese iPhone.

## Invariants & Boundaries

- Binding invariants: `INV-6` (Datos personales mínimos)
- Must not change: Las rutas, tablas, permisos y contratos de `/api`; las cookies y sesiones de E01; la CSP salvo la directiva que el navegador exija.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-01, 02, 03, 19 | Pedir `/manifest.webmanifest` y abrir `index.html` del build | `application/manifest+json`, «Caromagotchi», `standalone`, `#E4685D`, `#F3DFC1`, tres iconos y los metadatos con `viewport-fit=cover` | Playwright `install.spec.ts` y revisión |
| E09-REQ-04, 05, 06, 07 | Generar dos veces y cambiar un píxel del mapa sin regenerar | Huevo crema liso con franja de musgo en un nido; PNG de 192, 512, 180 y `maskable` 512 con los mismos bytes y el dibujo en un círculo de radio 17; `art:check` falla con el mapa cambiado | Prueba de Node y `art:check` |
| E09-REQ-08, 09 | Pedir el manifiesto y un icono; abrir a 320 px y en un móvil con muesca | `no-cache` y `max-age=86400`; CSP sin violaciones; barra, teclado, cabecera, laterales y banda respetan las zonas seguras | Peticiones contra el build y revisión |
| E09-REQ-10, 11, 12 | Chromium que emite `beforeinstallprompt`; tocar «Instalar», aceptar y emitir `appinstalled`, desde «Yo» y desde la tarjeta | Fila «Poner en la pantalla de inicio», diálogo del navegador y «¡Listo! Ya está en tu pantalla» (sobre Casa si vino de la tarjeta) | Playwright con los eventos simulados |
| E09-REQ-13, 14 | iOS Safari táctil: tocar la fila, pulsar Esc; Safari de Mac (`maxTouchPoints` 0) | `sheet` «Ponlo en tu pantalla» con 3 pasos en lista ordenada, «Mejor en tu propio móvil o tableta» y «Entendido»; Esc cierra y el foco vuelve a la fila; en el Mac no hay fila | Playwright con `navigator.standalone` y `maxTouchPoints` simulados |
| E09-REQ-15 | Navegador sin soporte, modo instalado, evento `appinstalled` y Safari de iOS con el juego ya instalado | Ni fila ni tarjeta, salvo la fila en Safari de iOS | Playwright |
| E09-REQ-16, 17, 18 | Abrir un día y otro día; recargar con la tarjeta a la vista; salir de Casa o tocar «Ahora no»; volver a Casa; revisar la red | Sin tarjeta el primer día; tarjeta el segundo, que sigue tras recargar; si «Mientras no estabas» se abre solo encima, la tarjeta sigue sin verse; después de salir o tocar, `install.cardSeen` y nunca más; `install.openDays` con 2 fechas y ninguna petición con esos datos | Playwright con fecha controlada |
| E09-REQ-20 | Instalar en un Android y en un iPhone reales | Icono del huevo en el nido, nombre «Caromagotchi», zonas seguras correctas y pasos que corresponden a lo que se ve | Persona |

Verify: En `preview`, en un Android real, «Instalar» en «Yo» abre el diálogo del navegador y deja el icono «Caromagotchi»; en un iPhone, la fila enseña los tres pasos.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/epic-caromagotchi-instalable.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-17, AD-18, AD-19, AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md (AD-80, AD-81, AD-84 y AD-85; «Decisiones al preparar la construcción»)

## Notes

- Orden de construcción: primera historia; necesita la 1.5 de E01 (base web y entrada), la 2.4 de E02 y la 3.1 de E03, ya hechas; no espera a la 1.6 (D-E09-09).
- No va en paralelo con la 9.2. Puede ir en paralelo con historias de otras épicas que no toquen `apps/web/index.html`, `_headers`, `vite.config.ts`, `styles.css`, «Yo», Casa ni el generador de arte.
- Commit de contratos y pistas: «Qué fija el commit de contratos» del diseño. Está en `apps/api/test/CONTRACTS-9.1.md`. La tarjeta de Casa entra con lo demás: UXQ-162 la cierra D-E09-21.
- Arte nuevo: el icono de la aplicación, `install-share` e `install-add`. El push espera a que el responsable de producto lo apruebe (UXQ-95).
- Pantallas: ninguna nueva; una fila en «Yo», una tarjeta en Casa y una hoja.
- La salida de iconos se añade al generador de E03 (`apps/web/scripts/build-art.ts`).
- Pasos de persona: instalar en un Android y en un iPhone reales y comprobar que el texto de los pasos corresponde a lo que se ve en ese iPhone. Se recomienda no instalar el juego en tabletas compartidas (R-E09-03).
