---
id: 2
type: story
title: "Se ve cómo está sin leer"
parent: epic-escena-pixel-art
covers: ["E03-REQ-33", "E03-REQ-34", "E03-REQ-35", "E03-REQ-36", "E03-REQ-37", "E03-REQ-38", "E03-REQ-39", "E03-REQ-40", "E03-REQ-41", "E03-REQ-42", "E03-REQ-43", "E03-REQ-44", "E03-REQ-45", "E03-REQ-46", "E03-REQ-47", "E03-REQ-48", "E03-REQ-49", "E03-REQ-50", "E03-REQ-51", "E03-REQ-52", "E03-REQ-53", "E03-REQ-54", "E03-REQ-55", "E03-REQ-56", "E03-REQ-57", "E03-REQ-58", "E03-REQ-79", "E03-REQ-80", "E03-REQ-81", "E03-REQ-82"]
okrs: [OKR-2]
invariants: [INV-5, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-escena-pixel-art/arch-epic-escena-pixel-art/arch-epic-escena-pixel-art.md"]
after: [1]
refined: true
hitl: true
risk: medium
---

# Se ve cómo está sin leer

## Description

La escena muestra bien, triste, enfermo y dormido con pose, capa y escenario, anima cada cuidado tras la respuesta del servidor y respeta el movimiento reducido. Una persona hace la comprobación de lectura cero con un niño de unos 6 años y prueba la escena en dos móviles.

**Riesgo medio:** el arte publicado debe ser original (R-E03-01).

## Requirements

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
- **E03-REQ-79 – Capas sin depender del cuerpo:** El Sistema deberá dibujar `blanket` como una franja a lo ancho delante de los pies, que ocupa las filas 22 a 29 solo en sus dos lados levantados y cuyo centro empieza en la fila 26 para no tapar nunca la boca (los huecos de cara terminan en la fila 24 como tarde), y `thermometer`, `zzz`, `bandage`, `crumbs`, `bubbles` y `sparkle` en las zonas libres (filas 0 a 11 o columnas 0 a 5 y 26 a 31), sin que ninguna capa se mueva con los fotogramas.
- **E03-REQ-80 – Escena durante una acción:** WHILE dura una animación de acción, la web deberá pintar el fondo y las capas de estado del estado resultante que devuelve el servidor.
- **E03-REQ-81 – Reproducciones seguidas:** WHEN empieza una animación de acción justo después de otra o con otra en curso, la web deberá sustituir la anterior montando el `Sprite` con una clave nueva, de modo que la animación empiece desde su primer fotograma.
- **E03-REQ-82 – Texto del resultado sin movimiento:** WHEN el servidor acepta una acción de cuidado con movimiento reducido, la web deberá mostrar el `toast` de esa acción: «Ha comido» (Comer), «Está limpio» (Baño), «Ha jugado» (Jugar), «A dormir» (Dormir), «¡Arriba!» (Arriba), «¡Ya está bien!» (Curar) y «Más calentito» (Calor).

## Invariants & Boundaries

- Binding invariants: `INV-5` (Sin muerte permanente), `INV-10` (Estado compartido único)
- Must not change: Ninguna ruta, tabla, permiso ni contrato de API; la web no calcula ni adelanta resultados y los textos, teclas y medidores de E02 siguen igual.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-33, E03-REQ-34, E03-REQ-35, E03-REQ-36, E03-REQ-37, E03-REQ-54, E03-REQ-55 | Carogotchis sembrados bien, triste, enfermo, dormido y enfermo y dormido | Fila, fondo y capas correctos según la prioridad, en orden, con texto alternativo y sin depender del color | Playwright (clase y `animation-name`, a mitad de fotograma) |
| E03-REQ-38, E03-REQ-39, E03-REQ-40, E03-REQ-41, E03-REQ-42, E03-REQ-43, E03-REQ-44, E03-REQ-49 | Huevo con `hatchReady`, cada acción de cuidado y un toque con el Carogotchi bien | Capa `crack` y cada animación con su capa; el toque reproduce `happy` sin ninguna petición | Playwright |
| E03-REQ-42, E03-REQ-80 | `heal` con el Carogotchi dormido y con uno enfermo que queda bien | Dormido mantiene `sleep` con `bandage` 1200 ms; fondo y capas del estado resultante | Playwright |
| E03-REQ-79 | Capas con la cría y con el adulto más grande | Cada capa en su zona y sin moverse con los fotogramas | Revisión y Pruebas de Node |
| E03-REQ-81 | Dos `happy` seguidos y una acción durante otra | La animación reinicia y la nueva sustituye a la anterior | Playwright |
| E03-REQ-45, E03-REQ-46 | Respuesta lenta, `state_changed` y fallo de red | Sin animación hasta la respuesta correcta; dura 2 s como máximo y vuelve al estado | Playwright con la red interceptada |
| E03-REQ-47, E03-REQ-48 | Eclosión y evolución confirmadas | Fila `hatch` y cría; cría quieta 600 ms, chispas 800 ms y adulto | Playwright |
| E03-REQ-50, E03-REQ-51, E03-REQ-52, E03-REQ-53 | Movimiento reducido en reposo, al cuidar, al nacer y al evolucionar | Fotogramas fijos, capa quieta 2 s con `toast`, dos imágenes de 1000 ms; nada parpadea más de 3 veces por segundo | Playwright y revisión |
| E03-REQ-82 | Cada acción de cuidado aceptada, incluidas «Dormir» y «Arriba», con movimiento reducido | El `toast` de la acción con su texto exacto | Playwright |
| E03-REQ-56, E03-REQ-57 | Revisión de las capas; hoja inflada por encima de 4 KiB | Tono amable sin símbolos de muerte; `art:check` falla en CI | Revisión y CI |
| E03-REQ-58 | Niño de unos 6 años, etiquetas tapadas, quieto y animado | Distingue los cuatro estados y señala «Comer»; se anota el resultado | Persona |

Verify: En `preview`, con un Carogotchi sembrado en cada estado, la escena muestra su fila, capa y fondo, «Comer» anima solo tras la respuesta y con movimiento reducido no hay ninguna animación.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-escena-pixel-art/epic-escena-pixel-art.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#sprites-de-carogotchi
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#interaction-primitives
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-escena-pixel-art/arch-epic-escena-pixel-art/arch-epic-escena-pixel-art.md (AD-50 a AD-56)

## Notes

- Orden de construcción: segunda; va después de la 3.1.
- Paralelismo: puede ir a la vez que la 3.3 (esta toca `art/layers/`, `pet-scene.tsx` y Casa; la 3.3 solo `art/species/` y lo generado).
- Archivos de choque: `public/sprites/*`, `manifest.ts` y `sprites.css` (quien fusiona segundo regenera con `pnpm art:build`), Casa y `styles.css`.
- `apps/web/scripts/**` y `apps/web/art/**` son de la pista de implementación.
- Pasos de persona: comprobación de lectura cero con un niño de unos 6 años y prueba de la escena en dos móviles; mientras no se haga, la historia queda `built`, no `done`. No se puede verificar en local.
