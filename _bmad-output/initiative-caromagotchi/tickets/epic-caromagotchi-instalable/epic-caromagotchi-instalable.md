---
type: epic
title: "Caromagotchi instalable"
parent: initiative-caromagotchi
covers: ["CAP-8"]
okrs: [OKR-2]
invariants: [INV-1, INV-6, INV-10]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md"]
companions: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md"]
after: []
refined: true
risk: high
---

# Caromagotchi instalable

## Decisiones del orquestador pendientes de revisión

Estas decisiones cierran la decisión aplazada «Caché de la aplicación, actualización e instalación» de la columna; el responsable de producto puede cambiarlas.

- **D-E09-01:** Instalar es opcional y discreto: la entrada está en «Yo» y, una sola vez por dispositivo, una tarjeta en Casa el segundo día distinto en que se abre el juego, sin avisos repetidos. Alternativas: banner permanente o nada en Casa. Motivo: ayuda a volver (OKR-2) sin insistir a niños. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E09-02:** Cómo se instala en cada plataforma: en Android y ordenador (Chromium) «Instalar» abre el diálogo del navegador; en iOS Safari (reconocido además por tener pantalla táctil, para que un Mac no reciba los pasos del iPhone) se muestran tres pasos con iconos y la línea «Mejor en tu propio móvil o tableta»; sin soporte no hay entrada. Los navegadores embebidos en otras aplicaciones no se distinguen de forma fiable y se acepta. Alternativas: las mismas instrucciones de texto en todas las plataformas. Motivo: iOS no ofrece diálogo y donde existe es el camino más corto. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E09-03:** Qué funciona sin conexión: solo el armazón, que muestra «No hay conexión» y reintenta; ningún dato del juego se guarda en el dispositivo (INV-10). Vale después de una primera apertura con red en ese dispositivo y mientras el sistema no borre la caché: la primera apertura sin red (incluida la primera de la aplicación recién instalada en iOS) muestra la página del navegador y se acepta. Alternativas: guardar el último estado. Motivo: el estado compartido es único y ver datos viejos confunde. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E09-04:** Actualización silenciosa al volver: cada vez que la página vuelve a ser visible la web busca una versión nueva y, si el service worker que la controla ha cambiado desde que se cargó, se recarga sola la próxima vez que vuelve a ser visible estando en Casa y sin ninguna acción ni entrada con PIN en curso, sin aviso ni botón y nunca en mitad de un comando. Alternativas: aviso con botón o esperar a la siguiente apertura. Motivo: una aplicación instalada puede pasar semanas abierta sin recargarse y los contratos de `/api` solo garantizan un despliegue de compatibilidad (AD-19). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E09-05:** iOS pide entrar otra vez tras instalar: la aplicación instalada arranca en «Código de Familia» y solo ahí añade «¿No tienes el código? Pídelo a quien lleva el clan». Alternativas: pasar la sesión de Safari a la aplicación. Motivo: el PRD lo admite y no se abre una vía nueva de acceso. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E09-06:** Sin push ni pantalla de inicio propia en iOS: no hay notificaciones push y en iOS se usa el color de fondo. Alternativas: imágenes de arranque por tamaño de iPhone o avisos push. Motivo: push queda fuera de E09 por el PRD y el color de fondo basta. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E09-07:** Nombre e icono: «Caromagotchi» como nombre y nombre corto y un icono propio de 32×32: un huevo crema liso con una franja de musgo `L` en la base, dentro de un nido, sobre `coral`. Alternativas: un Carogotchi como icono o un nombre corto abreviado. Motivo: es original, no imita una consola con forma de huevo y ningún huevo del juego lleva motas ni lunares (D-E03-08). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E09-08:** No se mide quién instala: no se registra nada sobre la instalación (INV-6) y el efecto se lee en OKR-2. Alternativas: contar instalaciones en el servidor. Motivo: evita un dato nuevo de menores. Decidido por el orquestador; pendiente de revisión del responsable de producto.

### Decisiones al preparar la construcción (2027-01-01)

Tomadas por motivos de arquitectura al contrastar el diseño con lo construido hasta E08. El detalle y las alternativas están en el [diseño](./arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md#decisiones-al-preparar-la-construcción).

- **D-E09-09:** E09 se construye antes de la historia 1.6, según el orden que fijó el responsable de producto el 2026-12-30.
- **D-E09-10:** la lista de precarga admite hasta 768 KiB, no 512.
- **D-E09-11:** el código de build del service worker vive en `apps/web/scripts/sw/`.
- **D-E09-12:** las pruebas de navegador de la 9.2 van en `e2e/specs/service-worker.spec.ts` y su puerta se ejecuta contra el build.
- **D-E09-13:** la recarga la autoriza Casa con el `isFree` que ya tiene y la cuenta de `POST` en curso, solo al volver a ser visible la página.
- **D-E09-14:** una pantalla que se abre sola sobre Casa no da la tarjeta por vista.
- **D-E09-15:** la hoja de iOS usa `Sheet` sin «Cerrar» y, al cerrarse, retiene un instante los toques de lo que tapaba.
- **D-E09-16:** la 9.2 conecta `SW_DISABLED` en `preview`; la 1.6, en `production`.
- **D-E09-17:** la sesión tras un despliegue se comprueba con un despliegue a mano que no vacía la base.
- **D-E09-18:** el icono pasa por el generador como fuente obligatoria y los dos pictogramas, por la hoja de contacto.
- **D-E09-19:** la tarjeta va detrás del aviso y de «Reintentar» de Casa.
- **D-E09-20:** el aviso de instalado solo se dice en «Yo» y en Casa.

Las tres siguientes responden a UXQ-162, UXQ-163 y UXQ-164 con la opción recomendada. Decidido por el orquestador; pendiente de revisión del responsable de producto.

- **D-E09-21:** la tarjeta de Casa solo cuenta como vista si al menos la mitad ha estado en la ventana.
- **D-E09-22:** tras la recarga sola de la 9.2 se ve el primer Carogotchi, como en toda apertura.
- **D-E09-23:** instalar se ofrece desde el primer día en `production`. El PRD (A-5) dice otra cosa y no se ha cambiado.

Del commit de contratos de la 9.2:

- **D-E09-24:** la recarga sola espera también a la conexión y a que no haya un «Reintentar» a la vista. Decidido por el orquestador; pendiente de revisión del responsable de producto.

De la revisión y del recorrido en el navegador de la 9.2:

- **D-E09-25:** antes de recargar sola, la página comprueba que el servidor responde, y no se recarga si la persona ya ha tocado algo. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E09-26:** desde que decide recargarse hasta que llega la nueva, la página antigua no acepta toques ni teclas ni envía nada. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E09-27:** la pantalla de carga que ha fallado también puede recargarse cuando hay versión nueva. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E09-28:** el «!» de los avisos pasa de carácter a icono de píxel. Decidido por el responsable de producto el 2027-01-01; falta que apruebe el dibujo.

### Preguntas abiertas para el responsable de producto

UXQ-95 la aprobó el responsable de producto el 2027-01-01. Siguen sin respuesta UXQ-165 a UXQ-167, que no bloquean nada. Las opciones y sus consecuencias están en [EXPERIENCE.md](../../ux-system-caromagotchi/EXPERIENCE.md#open-questions).

| ID | Pregunta | Bloquea | Recomendación |
| --- | --- | --- | --- |
| UXQ-95 | ¿Se aprueban el icono y los dos pictogramas de los pasos? | El push de la 9.1 | Aprobados por el responsable de producto el 2027-01-01 |
| UXQ-162 | La tarjeta cae fuera de la ventana en un móvil de 360×740: ¿cuándo cuenta como vista? | La tarjeta de la 9.1 (E09-REQ-17) | Solo si se ha visto de verdad. Tomada: D-E09-21 |
| UXQ-163 | Tras la recarga sola, ¿qué Carogotchi se ve en Casa? | Una prueba de la 9.2 (E09-REQ-42) | El primero, como en toda apertura. Tomada: D-E09-22 |
| UXQ-164 | Con E09 antes de abrir, ¿se ofrece instalar desde el primer día? | La publicación en `production` (1.6), no la construcción | Sí. Tomada: D-E09-23; falta que cambie el PRD |
| UXQ-165 | Tras «Ahora no», ¿se dice que instalar sigue en «Yo»? | Nada | Sí, una sola vez |
| UXQ-166 | ¿Se explica que «Instalar» solo añade un icono? | Nada | Una línea en «Yo» |
| UXQ-167 | ¿Dicen los pasos de iOS dónde está «Compartir»? | Nada | No, hasta probarlos en un iPhone real |

### Decisiones de riesgo

- **RIESGO – R-E09-01 Datos de menores:** el contador de días abiertos en el dispositivo y la marca de tarjeta vista viven solo en `localStorage` y nunca viajan al servidor. Alternativas: guardarlos en el servidor por Miembro. Motivo: es la opción conservadora. No hay decisiones de dinero. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **RIESGO – R-E09-02 Caché y sesión:** la protección es por ruta: solo se guardan los archivos de la lista de precarga y los archivos con hash del mismo origen; nunca se intercepta ni se guarda nada de `/api/*` ni una petición que no sea `GET`, nunca se repite ni se encola un `POST` (la web no reenvía entradas con PIN) y se puede desactivar con un despliegue (AD-83). Alternativas: no registrar service worker o usar una librería que cachee también datos. Motivo: un service worker mal hecho puede servir una web antigua o respuestas privadas. No hay decisiones de dinero. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **RIESGO – R-E09-03 Tableta compartida instalada en iOS:** la aplicación instalada estrena pase y pierde el historial de dispositivo compartido de Safari, así que tiene la sesión larga hasta que entra un segundo Miembro (AD-14). Se acepta, los pasos se acompañan de «Mejor en tu propio móvil o tableta» y los pasos humanos recomiendan no instalar el juego en tabletas compartidas. Alternativas: sesión corta en toda aplicación instalada en iOS o no enseñar los pasos en iOS. Motivo: no hay forma de saber que una tableta es compartida antes del segundo Miembro y AD-14 no cambia. Decidido por el orquestador; pendiente de revisión del responsable de producto.

## Description

Épica E09 del PRD, fase posterior al MVP. Cada Miembro abre el juego desde un icono en su pantalla de inicio. Se construye tras E08 y antes de abrir `production` (D-E09-09). Necesita la base web de E01, Casa y el `sheet` de E02 y el generador de arte de E03. Entrega el manifiesto, los iconos, la instalación desde «Yo» y Casa y un service worker que guarda solo el armazón. No añade rutas, tablas, permisos ni contratos de API, por lo que no tiene `contract.yaml`. Las decisiones de diseño están en el arch-epic (AD-80 a AD-87).

## Outcome

Cada Miembro abre el juego desde un icono en su pantalla de inicio.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-2 | **Constancia de cuidado:** % de Miembros que cuidan un Carogotchi al menos 3 días por semana | 0 | 30 % | 50 % | 70 % | Consulta semanal: Días del Clan distintos con cuidado, por Miembro | S2 |

E09 no añade instrumentación (INV-6): su efecto se lee en OKR-2, en las semanas 5 a 8. Banda objetivo: Good; mínimo aceptable: Passable.

## Invariants

- **INV-1 – Acceso solo del clan:** SI una petición no pertenece a la sesión de un Miembro, ENTONCES el Sistema deberá denegar el acceso a los datos del Clan. Única excepción: tras presentar un Código de Familia válido, se ven los nombres y avatares de esa Familia para elegir perfil (A-6).
- **INV-6 – Datos personales mínimos:** El Sistema deberá guardar como únicos datos personales de un Miembro su nombre visible y su avatar. El PIN es una credencial y nunca se muestra.
- **INV-10 – Estado compartido único:** El Sistema deberá resolver toda acción contra el estado compartido del Clan, nunca contra una copia guardada en un dispositivo. Esta regla deja abierto el camino al tiempo real (A-8).

## Requirements

**Historia 9.1 – El juego se instala desde el navegador**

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

**Historia 9.2 – La aplicación instalada abre sola, se actualiza y avisa sin conexión**

- **E09-REQ-21 – Build del service worker:** La web deberá generar `dist/client/sw.js` desde `apps/web/src/sw/sw.ts` con un plugin local de `apps/web/vite.config.ts` que inyecta la lista de precarga sacada de `generateBundle`, sin dependencias nuevas y rompiendo el build si la lista pasa de 768 KiB (D-E09-10).
- **E09-REQ-22 – Registro solo en build:** WHEN termina el evento `load` en el build de producción o de `preview`, la web deberá llamar a `navigator.serviceWorker.register('/sw.js')`, sin registrarlo en `pnpm dev`.
- **E09-REQ-23 – Precarga:** WHEN se instala el service worker, la web deberá precargar `/`, JS, CSS, fuentes, hojas de sprites e iconos de la lista y llamar a `skipWaiting()`.
- **E09-REQ-24 – Limpieza de cachés:** WHEN se activa el service worker, la web deberá borrar las cachés de versiones anteriores, nombradas `caromagotchi-{hash}` con el hash del contenido de la lista, del código del service worker y de `_headers`, y llamar a `clients.claim()`.
- **E09-REQ-25 – La API no se toca:** IF una petición no es `GET`, es de otro origen o su ruta empieza por `/api/`, THEN el service worker deberá dejarla ir a la red sin llamar a `respondWith` y sin guardarla, repetirla ni encolarla.
- **E09-REQ-26 – Navegación:** WHEN llega una petición de navegación (`mode: navigate`), el service worker deberá pedirla primero a la red y servir `/` de la caché si la red falla o si no responde en 4 s habiendo armazón en caché.
- **E09-REQ-27 – Archivos estáticos:** WHEN llega una petición de un archivo estático propio, el service worker deberá servir primero de la caché los que llevan hash en el nombre (si faltan, red y guardar) y primero de la red `manifest.webmanifest`, `sw.js`, los iconos y `/sprites/`.
- **E09-REQ-28 – Respuestas que no se guardan:** IF una respuesta no es de un archivo de la lista de precarga ni de un archivo con hash del mismo origen, o no es un 200 de tipo `basic` con el `Content-Type` esperado para su extensión, THEN el service worker deberá no guardarla en ninguna caché.
- **E09-REQ-29 – Buscar versión al volver:** WHEN la página vuelve a ser visible, la web deberá llamar a `registration.update()` para que una versión nueva se descargue en segundo plano, sin aviso ni botón.
- **E09-REQ-30 – Cabeceras del service worker:** La web deberá declarar en `_headers` para `/sw.js` `Cache-Control: no-cache` y `Service-Worker-Allowed: /`, con `worker-src 'self'` en la CSP solo si el navegador lo exige.
- **E09-REQ-31 – Interruptor de apagado:** WHEN se activa un service worker construido con la variable `SW_DISABLED=1` (constante `DISABLED = true`), la web deberá borrar todas las cachés y darlo de baja con `registration.unregister()`.
- **E09-REQ-32 – Abrir sin conexión:** IF la aplicación instalada se abre sin red en un dispositivo donde ya se abrió con red y el sistema no ha borrado la caché, THEN la web deberá mostrar la pantalla de carga con la banda «No hay conexión» y reintentar sola, sin mostrar una página de error del navegador.
- **E09-REQ-33 – Nada del juego en el dispositivo:** La web deberá guardar en la caché del dispositivo solo el armazón estático, sin datos del juego ni respuestas de `/api` y sin enviar al servidor los errores del service worker.
- **E09-REQ-34 – Ayuda sin código:** WHILE la aplicación está instalada y sin pase de dispositivo, la web deberá mostrar bajo el campo del código «¿No tienes el código? Pídelo a quien lleva el clan».
- **E09-REQ-35 – Modo instalado:** La web deberá detectar el modo instalado con `matchMedia('(display-mode: standalone)')` o `navigator.standalone` solo para pintar la ayuda y ocultar la entrada de instalar, sin enviarlo al servidor.
- **E09-REQ-36 (OKR-2) – Casa sin volver a entrar:** WHEN un Miembro abre la aplicación instalada con una sesión vigente, la web deberá mostrar Casa, o antes «Mientras no estabas» si hay novedades (E08), sin pedir código ni PIN.
- **E09-REQ-37 – Prueba de la lista de precarga:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán comprobar que la lista de precarga contiene `/` y ningún recurso de `/api`.
- **E09-REQ-38 – La API fuera de la caché:** La integración continua deberá ejecutar en `e2e/specs/service-worker.spec.ts`, etiquetada `@ci`, la prueba «el service worker no guarda ni sirve respuestas de `/api`», en la que `/api/me` llega a la red y no aparece en `caches`.
- **E09-REQ-39 – Arranque sin red:** La integración continua deberá ejecutar en `service-worker.spec.ts`, etiquetada `@ci` como comprobación de plataforma y anotada como excepción en `apps/api/test/README.md`, la prueba «la aplicación abre sin red y muestra la banda».
- **E09-REQ-40 – Ciclo de vida en el navegador:** Las pruebas de navegador deberán comprobar en `service-worker.spec.ts`, sin etiqueta `@ci` (puerta local contra el build o ejecución manual `full`), que el service worker controla la página tras recargar, borra las cachés antiguas tras un despliegue con otra lista y con `SW_DISABLED=1` se da de baja, recargando y sondeando hasta ver 0 cachés y 0 registros, sin volver a recargar mientras un worker se instala o se activa.
- **E09-REQ-41 – Sesión en teléfonos reales:** Una persona deberá comprobar tras instalar y tras un despliegue que Android conserva la sesión y que en iOS se pide Código de Familia, perfil y PIN una sola vez y la sesión se conserva entre aperturas.
- **E09-REQ-42 – Recarga al volver a Casa:** IF el service worker que controla la página ha cambiado desde que se cargó, THEN la web deberá recargarse sola la próxima vez que vuelva a ser visible estando en Casa y sin ninguna acción ni entrada con PIN en curso. Antes comprueba que el servidor responde (D-E09-25), y vale también la pantalla de carga que ha fallado (D-E09-27).
- **E09-REQ-43 – Prueba de la recarga:** Las pruebas de navegador deberán comprobar en `service-worker.spec.ts`, sin etiqueta `@ci` (puerta local contra el build o ejecución manual `full`), que tras un cambio de service worker la web no se recarga con un comando en curso ni fuera de Casa y sí al volver a ser visible en Casa sin nada en curso.
- **E09-REQ-44 – Variable de apagado en el despliegue:** La integración continua deberá pasar la variable del repositorio `SW_DISABLED` al paso de compilación de cada despliegue: el de `preview` en esta historia y el de `production` cuando la 1.6 cree su flujo (D-E09-16).
- **E09-REQ-45 – Carga diferida con fallo tratado:** IF la web carga un módulo con `import()` dinámico, THEN la web deberá tratar su fallo, porque un trozo antiguo deja de existir tras actualizar.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | El juego se instala desde el navegador | E09-REQ-01, E09-REQ-02, E09-REQ-03, E09-REQ-04, E09-REQ-05, E09-REQ-06, E09-REQ-07, E09-REQ-08, E09-REQ-09, E09-REQ-10, E09-REQ-11, E09-REQ-12, E09-REQ-13, E09-REQ-14, E09-REQ-15, E09-REQ-16, E09-REQ-17, E09-REQ-18, E09-REQ-19, E09-REQ-20 | INV-6 |  |
| **S2** | La aplicación instalada abre sola, se actualiza y avisa sin conexión | E09-REQ-21, E09-REQ-22, E09-REQ-23, E09-REQ-24, E09-REQ-25, E09-REQ-26, E09-REQ-27, E09-REQ-28, E09-REQ-29, E09-REQ-30, E09-REQ-31, E09-REQ-32, E09-REQ-33, E09-REQ-34, E09-REQ-35, E09-REQ-36, E09-REQ-37, E09-REQ-38, E09-REQ-39, E09-REQ-40, E09-REQ-41, E09-REQ-42, E09-REQ-43, E09-REQ-44, E09-REQ-45 | INV-1, INV-6, INV-10 | OKR-2 |

## Done when

- La épica empieza con E08 cerrada, antes de la historia 1.6 (D-E09-09; el PRD todavía pone como disparador el MVP en uso, A-5).
- Un Miembro instala el juego en Android y en iOS y conserva su sesión al abrirlo. En iOS se admite entrar una vez más tras instalar, porque la aplicación instalada guarda sus datos aparte del navegador.
- Contra el build, las pruebas `@ci` demuestran que ninguna respuesta de `/api` se guarda ni se sirve desde caché y que sin red, tras una primera apertura con red en ese dispositivo, la aplicación abre con la banda «No hay conexión» (INV-10).
- Un despliegue llega a la aplicación instalada en la siguiente apertura o al volver a ella en Casa sin nada en curso y un despliegue con `SW_DISABLED=1` retira el service worker.
- Mueve OKR-2 (banda objetivo Good, 50 %; mínimo aceptable Passable, 30 %), leído en las semanas 5 a 8, sin registrar nada sobre quién instala (INV-6).

## Plan de oleadas

Análisis de la fase 2 de `docs/process/epic-loop.md`, 2026-12-27, revisado el 2027-01-01. El orden y las dependencias mandan en `tickets/tickets.toml`; esta sección añade propiedad de archivos, pistas y pasos de persona.

### Grafo y orden

```mermaid
flowchart LR
  E24["2.4 (E02: Casa y sheet)"] --> S1["9.1 Instalar"] --> S2["9.2 Abrir, actualizar y sin conexión"]
  S2 -.-> E16["1.6 Producción (E01)"]
  E31["3.1 (E03: generador de arte)"] --> S1
  E15["1.5 (E01: base web y entrada)"] --> S1
```

Sin ciclos. La línea de puntos es el orden acordado, no una dependencia. El orden es `9.1 → 9.2`: la 9.2 guarda en caché y comprueba en dispositivos lo que la 9.1 hace instalable.

### Historias de contrato

- No hay contratos de API. La 9.1 fija el manifiesto, los nombres de los iconos, las claves de `localStorage` y la detección de instalación que usa la 9.2.

### Cómo trabajan las dos pistas

Valen las reglas de «Cómo trabajan las dos pistas» de `epic-entrar-en-el-clan` (paso 0 de contratos, pista de tests, pista de implementación y cruces) y las precisiones de `epic-cuidar-un-carogotchi`. Además:

- El paso 0 no toca `packages/contracts`: fija nombres de archivo, textos, claves y la forma de la lista de precarga.
- Las pruebas de Node van en `apps/api/test/node/`, que el proyecto `node` de Vitest ya incluye.
- Las pruebas de navegador de la 9.2 solo valen contra el build.
- Las demás pruebas de navegador se ejecutan con `serviceWorkers: 'block'` para que `page.route` siga interceptando; solo `service-worker.spec.ts` permite el service worker.
- No hay pista de API. En la 9.1 la implementación se puede partir en dos pistas sin archivos comunes: arte (`apps/web/art/`, `apps/web/scripts/art/`, `public/icons/` y hoja de contacto) y web (todo lo demás). La 9.2 es una sola pista.
- `pnpm e2e` corre contra el servidor de desarrollo y se salta `service-worker.spec.ts`: la convergencia y cada ronda de la 9.2 añaden `E2E_TARGET=preview` sobre ese archivo (D-E09-12).

### Oleadas

| Oleada | Historia | Tras | Riesgo |
| --- | --- | --- | --- |
| 1 | 9.1 El juego se instala desde el navegador | 1.5, 2.4 y 3.1, ya hechas | Medio |
| 2 | 9.2 La aplicación instalada abre sola, se actualiza y avisa sin conexión | 9.1 | Alto: caché, sesión y versiones antiguas |

La 9.2 se implementa en Opus (fase 3 del loop) con revisión de seguridad del diff.

### Archivos y contratos por historia

| Historia | Carpetas y archivos que crea (C) o amplía (A) | Contratos que crea | Contratos que consume |
| --- | --- | --- | --- |
| 9.1 | C: `apps/web/public/manifest.webmanifest`, `apps/web/public/icons`, `apps/web/art/app-icon.art.txt`, `apps/web/src/features/install`. A: generador de arte de E03 (`apps/web/scripts/`), `apps/web/index.html`, `apps/web/public/_headers`, `styles.css`, `features/me`, `features/entry/entry.tsx`, Casa, `app/sheet.tsx`, `docs/art/hoja-de-contacto.png`, `e2e/playwright.config.ts` | Manifiesto, claves `install.openDays` e `install.cardSeen` | Base web de E01, Casa y `sheet` de E02, generador de E03 |
| 9.2 | C: `apps/web/src/sw/` (con su `tsconfig.json`), `apps/web/scripts/sw/`, `e2e/specs/service-worker.spec.ts`. A: `apps/web/vite.config.ts`, `apps/web/src/main.tsx`, `apps/web/src/app`, `apps/web/public/_headers`, `features/entry`, Casa, `biome.json`, `.github/workflows/`, `apps/api/test/README.md` | `dist/client/sw.js` y `SW_DISABLED` | 9.1, sesión y pase de E01 |

No hay migraciones: E09 no toca datos. En las demás épicas los números de migración son orientativos porque una prueba exige numeración sin huecos.

### Dónde viven los tests de aceptación

| Historia | Vitest (pista de tests) | Playwright (pista de tests) | Pista de implementación |
| --- | --- | --- | --- |
| 9.1 | `apps/api/test/node/**` (generador de iconos y estados de instalación) | `e2e/specs/install.spec.ts` | Archivos de la fila 9.1 |
| 9.2 | `apps/api/test/node/**` (lista de precarga) | `e2e/specs/service-worker.spec.ts` | Archivos de la fila 9.2 |

La CI de la pull request solo ejecuta las pruebas `@ci`: aquí, «el service worker no guarda ni sirve respuestas de `/api`» y «la aplicación abre sin red y muestra la banda». La segunda es una comprobación de plataforma, aunque `apps/api/test/README.md` deje sin etiqueta la banda sin conexión, y la 9.2 añade esa excepción al README. Lo demás va sin etiqueta y es de la puerta local o de la ejecución manual `full`.

### Pasos de persona y verificación local

| Historia | Solo una persona | Un agente construye y verifica en local |
| --- | --- | --- |
| 9.1 | Instalar en un Android y un iPhone reales y ver icono, nombre, zonas seguras y que el texto de los pasos corresponde a lo que se ve en ese iPhone; se recomienda no instalar el juego en tabletas compartidas | Manifiesto, iconos, cabeceras, «Yo», tarjeta y pasos de iOS simulados |
| 9.2 | Comprobar la sesión en Android e iOS tras instalar y tras un despliegue; si hay que retirar el service worker, poner la variable `SW_DISABLED` a `1`, desplegar, comprobar y volver a `0` | Service worker, caché, actualización, sin conexión, apagado y línea de ayuda, contra el build |

### Qué puede ir en paralelo y dónde choca

- **Dentro de la épica:** nada en paralelo; la 9.2 va tras la 9.1 y ambas comparten `_headers`, `main.tsx` y Casa.
- **Con otras épicas:** E09 no toca API, datos ni política, así que solo choca en la web.
- **Archivos de choque:** `apps/web/index.html`, `apps/web/public/_headers`, `apps/web/vite.config.ts`, `styles.css` (zonas seguras), la pantalla «Yo» (`features/me`), Casa, `apps/web/src/app` (`api-client.ts`), `.github/workflows/` y el generador de arte de E03.

## Boundaries

- Non-goal: notificaciones push; fuera de E09 por el PRD (disparador aparte en el PRD).
- Non-goal: jugar o consultar datos sin conexión; ninguna épica lo entrega (INV-10).
- Non-goal: presencia y avisos en directo; owner: epic-juntos-en-directo.
- Non-goal: medir instalaciones.
- Touch point: pantalla «Yo», Código de Familia, sesión y pase; owner: epic-entrar-en-el-clan.
- Touch point: Casa; owner: epic-cuidar-un-carogotchi.
- Touch point: generador de arte y leyenda de píxeles; owner: epic-escena-pixel-art.

## References

- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Epic map, E09
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-14, AD-17, AD-18, AD-19, AD-21 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md (AD-80 a AD-87)

## Notes

- Decision: 2026-12-26 – guardado del PRD para esta épica: PWA instalable, deseable según el brief.
- Waits on epic-entrar-en-el-clan because: base web de E01, ya construida; no espera a su historia 1.6 (D-E09-09).
- Waits on epic-cuidar-un-carogotchi because: Casa y el `sheet` (historia 2.4).
- Waits on epic-escena-pixel-art because: generador de arte (historia 3.1).
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: E09 no tiene `contract.yaml` porque no añade rutas, tablas, permisos ni contratos de API.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E09-01, instalar es opcional y discreto: la entrada está en «Yo» y, una sola vez por dispositivo, una tarjeta en Casa el segundo día distinto en que se abre el juego, sin avisos repetidos.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E09-02, cómo se instala en cada plataforma: en Android y ordenador (Chromium) «Instalar» abre el diálogo del navegador; en iOS Safari (reconocido además por tener pantalla táctil, para que un Mac no reciba los pasos del iPhone) se muestran tres pasos con iconos y la línea «Mejor en tu propio móvil o tableta»; sin soporte no hay entrada. Los navegadores embebidos en otras aplicaciones no se distinguen de forma fiable y se acepta.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E09-03, qué funciona sin conexión: solo el armazón, que muestra «No hay conexión» y reintenta; ningún dato del juego se guarda en el dispositivo (INV-10). Vale después de una primera apertura con red en ese dispositivo y mientras el sistema no borre la caché: la primera apertura sin red (incluida la primera de la aplicación recién instalada en iOS) muestra la página del navegador y se acepta.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E09-04, actualización silenciosa al volver: cada vez que la página vuelve a ser visible la web busca una versión nueva y, si el service worker que la controla ha cambiado desde que se cargó, se recarga sola la próxima vez que vuelve a ser visible estando en Casa y sin ninguna acción ni entrada con PIN en curso, sin aviso ni botón y nunca en mitad de un comando.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E09-05, iOS pide entrar otra vez tras instalar: la aplicación instalada arranca en «Código de Familia» y solo ahí añade «¿No tienes el código? Pídelo a quien lleva el clan».
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E09-06, sin push ni pantalla de inicio propia en iOS: no hay notificaciones push y en iOS se usa el color de fondo.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E09-07, nombre e icono: «Caromagotchi» como nombre y nombre corto y un icono propio de 32×32: un huevo crema liso con una franja de musgo `L` en la base, dentro de un nido, sobre `coral`.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E09-08, no se mide quién instala: no se registra nada sobre la instalación (INV-6) y el efecto se lee en OKR-2.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: R-E09-01, datos de menores: el contador de días abiertos en el dispositivo y la marca de tarjeta vista viven solo en `localStorage` y nunca viajan al servidor.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: R-E09-02, caché y sesión: la protección es por ruta; solo se guardan la lista de precarga y los archivos con hash del mismo origen, nunca `/api/*` ni lo que no sea `GET`, ningún `POST` se repite ni se encola y el service worker se puede desactivar con un despliegue (AD-83).
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: R-E09-03, tableta compartida instalada en iOS: la aplicación instalada tiene la sesión larga hasta que entra un segundo Miembro (AD-14); se acepta y se recomienda no instalar el juego en tabletas compartidas.
- Decision: 2027-01-01 – orden E07, E08, E09, 1.6 y E10, acordado por el responsable de producto el 2026-12-30: la 9.1 deja de esperar a la 1.6 (D-E09-09).
- Decision: 2027-01-01 – D-E09-10 a D-E09-20, tomadas por motivos de arquitectura al contrastar el diseño con lo construido hasta E08.
- Decision: 2027-01-01 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E09-21, D-E09-22 y D-E09-23, que cierran UXQ-162, UXQ-163 y UXQ-164 con la opción A.
- Decision: 2027-01-01 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E09-24, la recarga sola espera también a la conexión y a que no haya un «Reintentar» a la vista; sale del commit de contratos de la 9.2.
- Decision: 2027-01-01 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E09-25, D-E09-26 y D-E09-27, de la revisión y del recorrido en el navegador de la 9.2.
- Decision: 2027-01-01 – D-E09-28, del responsable de producto: el «!» de los avisos es un icono de píxel.
- Open question (responsable de producto): UXQ-165 a UXQ-167. UXQ-95 está aprobada desde el 2027-01-01.
- Assumption: cerrar o recargar la aplicación con la tarjeta a la vista no cuenta como salir de Casa.
- Assumption: iOS y Chromium son los únicos navegadores con entrada de instalar.
- Assumption: la prueba del generador de iconos y la de la lista de precarga corren en el proyecto `node` de `apps/api`.
