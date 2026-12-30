---
type: epic
title: "Objetos y mochila"
parent: initiative-caromagotchi
covers: ["CAP-7"]
okrs: [OKR-2, OKR-3]
invariants: [INV-1, INV-3, INV-7, INV-10]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md"]
companions: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-objetos-y-mochila/arch-epic-objetos-y-mochila/arch-epic-objetos-y-mochila.md", "_bmad-output/initiative-caromagotchi/tickets/epic-objetos-y-mochila/arch-epic-objetos-y-mochila/contract.yaml"]
after: []
refined: true
risk: high
---

# Objetos y mochila

## Decisiones del orquestador pendientes de revisión

Estas decisiones cierran el efecto de los Objetos, su frecuencia (decisión aplazada de la columna) y A-UX-11 para que la épica se pueda construir; el responsable de producto puede cambiarlas.

- **D-E04-01:** Catálogo: 9 Objetos originales, 3 por tipo (comida, juguete y medicina). Alternativas: menos Objetos. Motivo: el presupuesto de arte de DESIGN.md ya contaba 9. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-02:** Cuándo se ganan: como mucho dos al día por Miembro, más los hitos: uno con el primer cuidado aceptado de cada Día del Clan (cualquier acción menos «Arriba»), un juguete con el primer «Jugar» aceptado del día, una tirita al nacer cada Carogotchi y un Objeto especial al hacerse adulto (cierra A-UX-11 y la frecuencia aplazada en la columna). Alternativas: al azar en cada cuidado o por minijuego. Motivo: premia volver cada día (OKR-2), es predecible y no se puede forzar tocando sin parar. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-03:** Qué Objeto toca: sorteo con pesos fijados en el contenido y la semilla de la petición. Alternativas: orden fijo. Motivo: sorpresa sin dejar de ser reproducible en pruebas. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-04:** Los Objetos mejoran y no sustituyen: el cuidado básico sigue gratis (A-12) y un Objeto hace el mismo cuidado con más efecto y se gasta al usarlo (cierra el efecto aplazado en la columna). Alternativas: que algún cuidado exija un Objeto. Motivo: A-12: nadie se queda sin poder cuidar. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-05:** Sin tope de cantidad por Objeto. Alternativas: tope de 99. Motivo: con dos al día no hace falta. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-06:** Elegir en la hoja ya es confirmar: al tocar Comer, Jugar o Curar con Objetos útiles se abre un `sheet` con la opción gratis primero y tocar un Objeto lo usa sin otra pregunta; desde la pestaña Mochila, «Usar» sí pregunta («¿Usar la baya con Musgo?»). Alternativas: preguntar siempre. Motivo: un toque de más cada vez cansa a un niño; en la Mochila no hay contexto y se pregunta. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-07:** El punto de novedad de la pestaña Mochila vive en memoria del dispositivo y se apaga al abrir la Mochila, sin guardarse en el servidor. Alternativas: guardarlo en el servidor. Motivo: es un adorno que no merece escrituras ni datos. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-08:** La barra de pestañas aparece con esta épica (Casa y Mochila). Alternativas: seguir sin barra hasta otra épica. Motivo: la Mochila es la segunda pestaña (D-E02-12). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-09:** La disponibilidad de una acción no depende del Objeto: usar un Objeto exige exactamente lo mismo que el cuidado básico de su acción (medidor no lleno, despierto, no enfermo para jugar, `energy − 720 > 1440` para jugar y enfermo para curar) y el Objeto solo cambia el efecto y el coste que se descuenta. Alternativas: que un juguete sin coste se pueda usar cansado. Motivo: una sola regla que la web y las pruebas pueden predecir, y el contenido queda acotado. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-10:** Sin retroactividad: los Carogotchis nacidos o crecidos antes de E04 no reciben Objeto de hito y, el día del despliegue, el primer cuidado posterior concede aunque el Miembro ya hubiera cuidado antes ese día. Alternativas: conceder los hitos pasados al desplegar. Motivo: la clave de la concesión aún no existe y no merece la pena una migración de datos. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-11:** Migración: la migración es `0009_item_stacks.sql`, porque la `0008` ya la usa E02 (`0008_activity_carogotchi_type.sql`). Alternativas: dejar el número orientativo. Motivo: la numeración no admite huecos ni repeticiones. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-12:** Riesgo: las dos historias son de riesgo alto. Alternativas: riesgo medio. Motivo: llevan migración, estado compartido y carreras entre dispositivos. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-13:** Entrega: las historias 4.1 y 4.2 van en una sola pull request, con un commit de historia cada una. Alternativas: una pull request por historia. Motivo: un Objeto que se gana y no se puede usar no sirve a nadie. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-14:** Mensajes en Casa: hay una sola cola: primero el resultado de la acción y después cada aviso de Objeto ganado, 3 s cada uno; un mensaje sin nada detrás se comporta como hasta ahora. Alternativas: avisos apilados. Motivo: se leen de uno en uno y nada tapa las teclas. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-15:** «Atrás» en la Mochila: «Atrás» desde la Mochila vuelve a Casa. Alternativas: que salga del juego. Motivo: Casa es el inicio. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-16:** Dónde se ve la barra: la barra de pestañas se ve en Casa (también con un Huevo o sin Carogotchi) y en la Mochila; no en Yo, la administración, la eclosión ni el crecimiento. Alternativas: barra en todas las pantallas. Motivo: esas pantallas tienen su propio «Atrás» o su único botón. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-17:** Barra fija: la barra está fija abajo, pero se desplaza con la página si la ventana mide menos de 480 px de alto. Alternativas: fija siempre. Motivo: en un móvil tumbado taparía el juego; es la regla del teclado de PIN. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-18:** De quién es el punto de regalo: el punto se guarda por Miembro y se borra al cambiar de perfil. Alternativas: uno por dispositivo. Motivo: en un dispositivo compartido avisaría a quien no ha ganado nada. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-19:** Aprobación de los iconos: los iconos de los Objetos se añaden a la hoja de contacto (`pnpm art:sheet`) para aprobar su originalidad en la 4.1; se dibujan como arte en texto con la leyenda única. Alternativas: aprobarlos solo sobre los mapas de `DESIGN.md`. Motivo: unas letras no son un dibujo que una persona pueda juzgar (D-E03-25). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-20:** Panel lateral de escritorio: el panel lateral de escritorio con la Mochila se aplaza. Alternativas: hacerlo en la 4.1. Motivo: ningún requisito lo cubre y la pestaña ya da acceso. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-21:** Énfasis en «¿Usar …?»: que «Usar» sea el botón principal y «No» el secundario vale solo para ese diálogo, con una propiedad de `ConfirmDialog` (4.2). Alternativas: cambiar todos los diálogos. Motivo: en los demás el botón seguro sigue siendo el principal. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-22:** Pruebas de E02: las pruebas de API de E02 que comprueban la lista exacta de hechos tras un primer cuidado siguen valiendo, según la regla que fija `apps/api/test/CONTRACTS-4.1.md`. Alternativas: relajar esas pruebas. Motivo: tienen que seguir demostrando que no hay ningún hecho de más. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-23:** Contenido en la web: la web lee nombres, artículos y efectos de los Objetos de `@caromagotchi/content`, con un módulo pequeño de Objetos; `GET /api/items` devuelve solo ids y cantidades (y de quién es la lista, D-E04-26). Alternativas: enviarlos en la respuesta. Motivo: son contenido fijo que ya va con la web. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-24:** Respuesta de nacer y crecer: `hatch` y `evolve` tienen su propio esquema de respuesta ampliado con `granted`; `adopt` y `rename` conservan `carogotchiResponseSchema`. Alternativas: añadir `granted` al esquema común. Motivo: `adopt` y `rename` no conceden nada. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-25:** Iconos de pestaña: se usan los iconos definitivos de E03 (`tab-icon-maps.ts` y `TabIcon`). Alternativas: iconos provisionales. Motivo: E03 ya los ha entregado. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-26:** De quién es la lista: `GET /api/items` lleva `memberId`, el Miembro de la sesión. Alternativas: que la web lo suponga. Motivo: en un dispositivo compartido una lista vacía no dice de quién es, y la web descarta la de otro Miembro. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-27:** Respuesta que llega tarde: salir de Casa ya no cancela la petición de un cuidado o de un crecimiento; si su respuesta trae un Objeto, una Mochila abierta se vuelve a leer y en cualquier otra pantalla se enciende el punto de regalo, sin contarlo con un mensaje. Alternativas: cancelarla al salir. Motivo: el servidor ya lo ha concedido y nadie se enteraría. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-28:** Objeto sin dibujo: un Objeto del contenido que aún no tiene dibujo se pinta con `UNKNOWN_ITEM`, un saco azul atado con una etiqueta «?». Alternativas: un bloque con «?». Motivo: no debe recordar al bloque de otro juego. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-29:** Mientras se usa desde la Mochila: además de D-E04-21, «Usar» se queda hundido y «No» desactivado hasta la respuesta, y ni Esc ni «Atrás» cierran el diálogo. Alternativas: cerrar al tocar y avisar después. Motivo: no se puede gastar dos veces ni irse sin saber qué ha pasado. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-30:** Negativas del uso: `wrong_item` es un motivo solo de `rules`: la API lo aparta antes de convertir un rechazo en `state_changed` y responde `validation_failed` con `details.fields: ["itemId"]`; quedarse sin unidades es `state_changed` con `no_item`. Alternativas: enviar `wrong_item` a la web. Motivo: un tipo equivocado es una petición mal hecha y no un cambio de estado. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-31:** Un uso es un cuidado: usar un Objeto es un solo comando `care` con `itemId` opcional, que cuenta una vez en el tope de 400 al día; el gasto, el cuidado y lo que se gane van en un lote con las guardas `memberActive` del dueño, `versionIs` del Carogotchi, `usageBelow` e `itemQuantityAtLeast`. Solo el dueño lo usa con los suyos (INV-7) y repetir el `commandId` devuelve la misma respuesta sin gastar más. Alternativas: una ruta propia para gastar. Motivo: sin lote único se podría gastar sin cuidar. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-32:** Casa lee la Mochila: Casa lee la lista de Objetos al abrirse y al volver a ella, siempre con `X-Refresh: auto`, para saber qué teclas abren hoja; si la lectura falla no dice nada y vale la última lista conocida. Pasa de la 4.1 a la 4.2. Alternativas: leerla al tocar la tecla. Motivo: la hoja se abre sin espera; la lectura de los Carogotchis ya renueva la sesión y ya avisa si se ha cerrado. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-33:** Cantidad después de usar: la respuesta de `care` no lleva la cantidad que queda: la web vuelve a leer `GET /api/items` tras un uso, tras ganar algo y tras `no_item`. Alternativas: devolver la pila en la respuesta. Motivo: una sola fuente para la lista, y un recibo repetido no enseña una cantidad vieja. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-34:** Doble toque: las opciones de la hoja de cuidado y el «Usar» del diálogo no admiten toques durante los primeros 400 ms, sin cambiar de aspecto. Alternativas: admitirlos desde el principio. Motivo: la hoja sale justo donde estaba la tecla: el segundo toque de un doble toque gastaría un Objeto sin querer. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-35:** Con quién se usa desde la Mochila: con el Carogotchi propio que muestra Casa, sin elegir otro; la Mochila lee también los Carogotchis al abrirse y al volver a ella, y si aún no los conoce «Usar» los lee antes de decidir. Alternativas: elegir a quién. Motivo: hoy hay uno por Miembro, y con lo último leído casi nunca hay que esperar. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-36:** Dónde se lee un motivo: lo que dice «Usar» sin enviar nada se lee dentro de la propia ficha, que sigue abierta; los mensajes de Casa y de la Mochila esperan mientras haya una hoja, una ficha o un diálogo encima. Alternativas: un `toast` de la página por encima. Motivo: lo que queda detrás de un diálogo modal no se ve entero ni lo anuncia un lector de pantalla. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-37:** La hoja abierta sigue a la lista: si las cantidades cambian con la hoja de cuidado abierta, cambian en ella, y sin Objetos se queda con la opción gratis; si al elegir la acción ya no está disponible, se cierra, dice el motivo y no envía nada. Alternativas: cerrarla sola. Motivo: nada desaparece bajo el dedo de un niño y no se gasta para nada. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-38:** Orden de los hechos de un uso: transiciones pendientes, `care.performed`, transiciones de la acción, `item.used` e `item.granted`. Alternativas: `item.used` el primero. Motivo: el diseño lo daba de dos maneras; así los hechos de E02 conservan su orden y lo de Objetos va detrás. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-39:** Objeto que el servidor no admite: si un uso responde `validation_failed` por `itemId`, la web vuelve a leer y dice «Ha cambiado. Mira otra vez», sin «Reintentar». Alternativas: «No ha podido ser» con «Reintentar». Motivo: repetir lo mismo fallaría siempre: la página es más antigua que el contenido del servidor. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-40:** «Reintentar» siempre a la vista: tras un fallo de un cuidado o de un uso, en Casa y en la Mochila, «Reintentar» queda entero por encima de la barra de pestañas; si el mensaje y el botón no caben a la vez, manda el botón. Alternativas: que baste con que se vea el mensaje. Motivo: el botón quedaba debajo de la barra fija y es lo que hay que tocar. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-41:** La barra no admite toques un momento: durante 400 ms después de elegir en la hoja de cuidado, de cerrarse un diálogo de confirmación o de cerrarse «Cambiar nombre» de Casa con el nombre guardado o rechazado, las pestañas no admiten toques; el teclado no se bloquea y «Cerrar» no cuenta como elegir. Alternativas: no bloquear nada, o bloquear toda la pantalla. Motivo: el segundo toque de un doble toque en la opción de abajo caía en «Mochila» y sacaba al jugador de Casa. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-42:** Lo ganado después de darse por vencido: si la respuesta de un cuidado llega después de los 10 s con Casa abierta y trae un Objeto, el punto de regalo se enciende al llegar y el aviso se dice una sola vez, cuando «Reintentar» recibe la respuesta. Alternativas: no hacer nada hasta que se toque «Reintentar». Motivo: el servidor ya lo ha concedido y el jugador podría no volver a intentarlo. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-43:** Respuesta tardía de otro Miembro: una respuesta que llega tarde de quien estaba antes en el dispositivo no cambia el punto de regalo de quien está ahora. Alternativas: contar toda respuesta. Motivo: borraba el punto del Miembro actual (D-E04-18). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-44:** El foco vuelve a lo que abrió la hoja: la hoja devuelve el foco a lo que se activó para abrirla, también en Safari, que no enfoca un botón al tocarlo. Alternativas: devolverlo a lo que tuviera el foco al abrir. Motivo: en Safari el foco acababa en la página. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-45:** Foco tras «Reintentar» de un cuidado: el foco va a la tecla que envió el cuidado, como tras cualquier elección en Casa, y no al mensaje como dice la regla general de E02. Alternativas: dejar la regla general. Motivo: el botón desaparece y el foco terminaba en «Dormir». Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-46:** Solo «¿Usar …?» se desplaza hasta «No»: en una ventana baja con el texto grande, ese diálogo se desplaza lo justo para que «No», enfocado, se vea entero; los demás diálogos se abren por el principio. Alternativas: desplazar todos o ninguno. Motivo: en «¿Usar …?» la pregunta es corta; en los demás hay que leer primero la consecuencia. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E04-47:** Una hoja abierta al cerrarse otra sigue abierta: el aviso tardío de cierre de una hoja que ya se ha ido no cierra la que se ha abierto entre tanto. Alternativas: dejarlo así. Motivo: el jugador perdía la hoja que acababa de abrir. Decidido por el orquestador; pendiente de revisión del responsable de producto.

### Decisiones de riesgo

- **RIESGO – R-E04-01 Dinero (INV-3): no existe ninguna ruta, pantalla ni dato que conceda Objetos por otra vía que jugar y ningún Objeto tiene precio; se decide lo conservador: ni siquiera el operador puede conceder Objetos. No hay datos de menores nuevos ni nada irreversible.** Alternativas: una herramienta del operador para conceder o corregir Objetos. Motivo: INV-3 y no abrir una vía que alguien pueda usar para vender o favorecer. Decidido por el orquestador; pendiente de revisión del responsable de producto.

### Observaciones abiertas

No son decisiones: quedan para el responsable de producto.

- A 320×480 con el texto al 200 %, la línea del efecto en la ficha de un Objeto queda cortada sin señal de que se desplaza (UXQ-155). Cerrada el 2026-12-29: se queda así (D-E05-47).
- A ese tamaño, los diálogos de administración pueden abrirse con «No» fuera de la vista (UXQ-156). Cerrada el 2026-12-29: se quedan así (D-E05-47).
- La integración continua no instala WebKit: la prueba del foco en Safari solo corre donde WebKit está instalado.

## Description

Épica E04 del PRD, fase MVP. Cada Miembro gana comida, juguetes y medicinas al cuidar, los guarda en su Mochila y los usa con sus Carogotchis. Construye sobre E02 (la ruta `carogotchi.care`, `applyCare`, `grants`, `activity`, los recibos, el armazón y el `sheet`) y deja lista la función para gastar un Objeto que usarán los Regalos de E06. Las decisiones de arquitectura están en el arch-epic (AD-60 a AD-65).

## Outcome

Cada Miembro gana comida, juguetes y medicinas al jugar y los usa con sus Carogotchis.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-2 | **Constancia de cuidado:** % de Miembros que cuidan un Carogotchi al menos 3 días por semana | 0 | 30 % | 50 % | 70 % | Consulta semanal: Días del Clan distintos con cuidado, por Miembro | S1 |
| OKR-3 | **Interacciones entre familias:** Ayudas, Regalos y Citas entre Familias distintas, por Miembro y semana | 0 | 0,5 (15 en total con 30 Miembros) | 1 (30) | 2 (60) | Consulta semanal de Interacciones cuyo autor y dueño son de Familias distintas. Los Emotes no cuentan | S2 |

E04 mueve OKR-2 con la recompensa por volver cada día y prepara OKR-3: los Regalos, que cuentan como Interacción, son de E06. Banda objetivo: Good; mínimo aceptable: Passable. Se lee en las semanas 5 a 8 tras la apertura.

## Invariants

- **INV-1 – Acceso solo del clan:** SI una petición no pertenece a la sesión de un Miembro, ENTONCES el Sistema deberá denegar el acceso a los datos del Clan. Única excepción: tras presentar un Código de Familia válido, se ven los nombres y avatares de esa Familia para elegir perfil (A-6).
- **INV-3 – Sin dinero real:** El Sistema deberá conceder Objetos, Huevos y ventajas solo por jugar, nunca a cambio de dinero real.
- **INV-7 – Cada uno cuida lo suyo:** SI un Miembro intenta modificar un Carogotchi ajeno por una vía distinta de una Interacción, ENTONCES el Sistema deberá rechazar el cambio.
- **INV-10 – Estado compartido único:** El Sistema deberá resolver toda acción contra el estado compartido del Clan, nunca contra una copia guardada en un dispositivo. Esta regla deja abierto el camino al tiempo real (A-8).

## Requirements

**Historia 4.1 – Cada Miembro gana Objetos al cuidar y los guarda en su Mochila**

- **E04-REQ-01 – Catálogo de Objetos:** El paquete `content` deberá declarar en `items.json` nueve Objetos con id estable, `name`, `nameWithArticle`, `kind` y `effect`: comida (`food`) `baya` («Baya», «una baya», `{ "food": 4320 }`), `galleta` («Galleta», «una galleta», `{ "food": 2880, "happiness": 1440 }`) y `sopa` («Sopa», «una sopa», `{ "food": 7200 }`); juguetes (`toy`) `pelota` («Pelota», «una pelota», `{ "happiness": 4320, "energyCost": 720 }`), `peonza` («Peonza», «una peonza», `{ "happiness": 2880, "energyCost": 0 }`) y `cometa` («Cometa», «una cometa», `{ "happiness": 7200, "energyCost": 720 }`); medicinas (`medicine`) `tirita` («Tirita», «una tirita», `{ "healFloor": 4320 }`), `jarabe` («Jarabe», «un jarabe», `{ "healFloor": 5760 }`) e `infusion` («Infusión», «una infusión», `{ "healFloor": 7200 }`).
- **E04-REQ-02 – Tablas de sorteo:** El paquete `content` deberá declarar en `drops.json` las tablas con pesos `careDay` (`baya` 40, `galleta` 25, `tirita` 20, `peonza` 15), `playDay` (`pelota` 50, `peonza` 30, `cometa` 20), `hatch` (`tirita` 1) y `evolve` (`sopa` 60, `jarabe` 25, `infusion` 15).
- **E04-REQ-03 – Contenido de Objetos validado:** IF `items.json` o `drops.json` no cumplen `items-schema.ts`, un peso no es un entero positivo o un `itemId` de `drops.json` no existe o está retirado (`retired`), THEN la integración continua deberá fallar.
- **E04-REQ-04 – Sin ids de Objeto en el código:** El Sistema deberá decidir qué hace un Objeto solo por su `kind` y su `effect`, sin comparar con un id concreto de Objeto.
- **E04-REQ-05 – Sorteo reproducible:** WHEN se llama a `pick<T>(entries: readonly { value: T; weight: number }[], seed: number): T` de `packages/rules/src/pick.ts`, el paquete `rules` deberá devolver, sin E/S ni azar propio, el `value` de la primera entrada cuyo peso acumulado supere `seed` módulo la suma de pesos (con `careDay`: 0 y 39 dan `baya`, 40 y 64 `galleta`, 65 y 84 `tirita`, 85 y 199 `peonza`).
- **E04-REQ-06 – Semilla de cada sorteo:** WHEN una petición hace un sorteo, el Sistema deberá usar la semilla actual y avanzarla con `nextSeed(seed) = (seed × 1664525 + 1013904223) mod 2^32` (`packages/rules/src/pick.ts`, aritmética entera sin signo de 32 bits), en el orden fijo Objeto de `careDay`, Objeto de `playDay`, Objeto de hito (`hatch` o `evolve`) y Huevo (E05 y E07), sin avanzarla por un sorteo que no ocurre y partiendo del puerto `Seed { next(): number }`, leído una vez por petición y reutilizado en los reintentos.
- **E04-REQ-07 – Tabla de pilas:** La integración continua deberá crear con la migración `0009_item_stacks.sql` la tabla `STRICT` `item_stacks` con `member_id`, `item_id`, `quantity` (`CHECK (quantity >= 0)`), `version` y clave primaria `(member_id, item_id)`.
- **E04-REQ-08 – Un solo dueño de las pilas:** El módulo `items` deberá ser el único que escribe `item_stacks`, entregando con `grantStatements(memberId, itemId)` un aumento relativo de 1 en `quantity` y en `version`, sin tope de cantidad.
- **E04-REQ-09 (OKR-2) – Objeto por el primer cuidado del día:** WHEN se acepta el primer `warm`, `feed`, `clean`, `play`, `sleep` o `heal` del dueño en el Día del Clan calculado con el `now` de la petición, el Sistema deberá conceder un Objeto de `careDay` con `grant_key` `care-day:{memberId}:{clanDay}` y motivo `care_day`, sin contar `wake`.
- **E04-REQ-10 – Juguete por el primer juego del día:** WHEN se acepta el primer `play` del dueño en el Día del Clan, el Sistema deberá conceder un Objeto de `playDay` con `grant_key` `play-day:{memberId}:{clanDay}` y motivo `play_day`.
- **E04-REQ-11 – Dos Objetos en un juego:** WHEN un mismo `play` es el primer cuidado y el primer juego del día, el Sistema deberá conceder dos Objetos, el de `careDay` con `seed` y el de `playDay` con `nextSeed(seed)`.
- **E04-REQ-12 – Objetos por los hitos:** WHEN se confirma una eclosión o una evolución, el Sistema deberá conceder en su mismo lote un Objeto de `hatch` (`hatch-item:{carogotchiId}`, motivo `hatch`) o de `evolve` (`evolve-item:{carogotchiId}`, motivo `evolve`) respectivamente, sin conceder los hitos anteriores a E04.
- **E04-REQ-13 – Concesión en un solo lote:** WHEN se concede un Objeto, el Sistema deberá confirmar en el lote del comando la fila de `grants` (`kind` `item`, `status` `delivered`), el aumento de la pila y el hecho `item.granted` con `payload` `{ "itemId", "reason" }`, el Miembro como autor y dueño y el Carogotchi cuidado.
- **E04-REQ-14 – Una sola vez por clave:** IF la `grant_key` de una concesión ya existe, también porque otro comando la insertó a la vez, THEN el Sistema deberá resolver el comando sin conceder ese Objeto.
- **E04-REQ-15 – Un rechazo no concede:** IF un cuidado, una eclosión o una evolución se rechaza, THEN el Sistema deberá dejar sin cambios `grants`, `item_stacks` y los hechos de Objetos.
- **E04-REQ-16 – Lo ganado en la respuesta:** WHEN el Sistema acepta `carogotchi.care`, `carogotchi.hatch` o `carogotchi.evolve`, el Sistema deberá incluir en la respuesta `granted`, una lista de `{ "kind": "item", "itemId" }` vacía si no se gana nada y ordenada como Objeto de `careDay`, Objeto de `playDay`, Objeto de hito y, después, huevos.
- **E04-REQ-17 – Repetición sin doble concesión:** WHEN llega de nuevo el `commandId` de un comando que concedió, el Sistema deberá devolver la respuesta del recibo con su `granted` sin conceder otra vez.
- **E04-REQ-18 – Mi Mochila:** WHEN un Miembro llama a `GET /api/items`, el Sistema deberá responder 200 `{ serverNow, memberId, items: [{ itemId, quantity }] }`, con el `memberId` del Miembro de la sesión (D-E04-26), solo con sus pilas de `quantity` mayor que 0, en el orden del contenido.
- **E04-REQ-19 – Mochila con sesión:** IF `GET /api/items` llega sin sesión o con PIN temporal, THEN el Sistema deberá responder `unauthenticated` o `forbidden` respectivamente (INV-1).
- **E04-REQ-20 – Solo por jugar:** El Sistema deberá conceder Objetos solo por las concesiones de juego, sin ninguna ruta, pantalla ni dato que les ponga precio, que permita a alguien (también al operador) crearlos, borrarlos o cambiar su cantidad ni que muestre la Mochila de otro Miembro (INV-3).
- **E04-REQ-21 – Barra de pestañas:** La web deberá pintar en `shell.tsx` la `tab-bar` con las pestañas Casa y Mochila, en ese orden y con los iconos de pestaña de E03 (`TabIcon`).
- **E04-REQ-22 – Rejilla de la Mochila:** WHEN se abre la Mochila con Objetos, la web deberá mostrar una rejilla con el icono 16×16 de cada Objeto a ×3, su nombre y su cantidad en Atkinson Hyperlegible negrita.
- **E04-REQ-23 – Mochila vacía:** WHILE el Miembro no tiene ningún Objeto, la web deberá mostrar en la Mochila «¡Juega y gana cosas!» con el botón «Ir a Casa».
- **E04-REQ-24 – Aviso de lo ganado:** WHEN una respuesta trae Objetos en `granted`, la web deberá mostrar un `toast` «¡Has ganado {Objeto con artículo}!» (el `nameWithArticle`; por ejemplo «¡Has ganado una pelota!») por cada uno, uno detrás de otro.
- **E04-REQ-25 – Punto de novedad:** WHILE se ha ganado un Objeto y la Mochila no se ha abierto desde entonces, la web deberá mostrar en la pestaña Mochila un punto con forma de regalo, guardado solo en la memoria del dispositivo.
- **E04-REQ-26 – Mochila accesible:** La web deberá exponer cada Objeto como un botón con nombre y cantidad («Baya, tienes 3») y anunciar la pestaña con novedad como «Mochila, hay cosas nuevas».
- **E04-REQ-27 – Iconos de los Objetos:** La web deberá pintar los nueve Objetos con los mapas de píxeles 16×16 de DESIGN.md, con contorno `K` y como mucho 4 colores cada uno.
- **E04-REQ-28 – Pruebas del sorteo:** WHEN se ejecuta `pnpm test`, las pruebas de `rules` deberán comprobar `pick` con las semillas 0, 39, 40, 64, 65, 84, 85 y 199 y el cálculo de `nextSeed`.
- **E04-REQ-29 – Pruebas de concesión:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán cubrir en `apps/api/test/items/`, con un doble del puerto `Seed` de valor fijo, la política de `items.listMine`, cada disparador una sola vez, el segundo cuidado del día sin concesión, el día siguiente con concesión (`TestClock` y cambio de Día del Clan), dos primeros cuidados a la vez con una sola concesión, el hecho `item.granted` y un recorrido de rutas sin ninguna que cree Objetos.

**Historia 4.2 – Cada Miembro usa sus Objetos con sus Carogotchis**

- **E04-REQ-30 – Petición con Objeto:** El Sistema deberá aceptar en `POST /api/carogotchis/{id}/care` solo `commandId`, `action` y un `itemId` opcional, respondiendo `validation_failed` a cualquier campo extra, también a una cantidad.
- **E04-REQ-31 – Objeto que no vale:** IF el `itemId` no existe, está retirado o su `kind` no corresponde a la acción (`food` con `feed`, `toy` con `play`, `medicine` con `heal`), THEN el Sistema deberá responder `validation_failed` con `details.fields: ["itemId"]`.
- **E04-REQ-32 – Misma disponibilidad:** WHEN llega un cuidado con Objeto, el Sistema deberá exigir exactamente lo mismo que el cuidado básico de su acción, sea cual sea el Objeto (medidor no lleno, despierto, no enfermo para jugar, `energy − 720 > 1440` para jugar y enfermo para curar), de modo que una `galleta` con Comida llena dé `not_needed` aunque Alegría no lo esté.
- **E04-REQ-33 – Efecto de la comida:** WHEN se acepta `feed` con un Objeto, `applyCare` deberá aplicar su `effect` en `ctx.item` en lugar del básico, sumando `food` y `happiness` con tope 7200 (con Comida 1000 y Alegría 6000, la `galleta` deja 3880 y 7200).
- **E04-REQ-34 – Efecto de los juguetes:** WHEN se acepta `play` con un Objeto, `applyCare` deberá sumar su `happiness` con tope 7200 y restar su `energyCost` en lugar del coste básico (con Alegría 3000 y Energía 2161, la `peonza` deja 5880 y 2161).
- **E04-REQ-35 – Juguete con cansancio:** IF `energy − 720` es 1440 o menos al jugar con cualquier juguete, también con `energyCost` 0, THEN el Sistema deberá responder `state_changed` con `reason` `too_tired` sin gastar el Objeto (con Energía 1500, ni la `pelota` ni la `peonza`).
- **E04-REQ-36 – Efecto de las medicinas:** WHEN se acepta `heal` con un Objeto, `applyCare` deberá usar su `healFloor` en lugar del suelo 2880 y dejar al Carogotchi `well` (un enfermo en 0/0/0/0 con `jarabe` queda en 5760/5760/5760/5760).
- **E04-REQ-37 – Un rechazo no gasta:** IF un cuidado con Objeto se rechaza, THEN el Sistema deberá conservar la cantidad de la pila sin conceder nada.
- **E04-REQ-38 – Solo el dueño usa:** IF un Miembro envía `care` con `itemId` sobre un Carogotchi ajeno, THEN el Sistema deberá responder `forbidden` sin gastar ningún Objeto (INV-7).
- **E04-REQ-39 – Guarda de existencias:** WHEN se confirma un cuidado con Objeto, el Sistema deberá exigir la guarda `itemQuantityAtLeast { memberId, itemId, min }` en el mismo lote que resta 1 a `quantity` y suma 1 a `version` de la pila.
- **E04-REQ-40 (OKR-3) – Gasto disponible para regalar:** El módulo `items` deberá entregar a otros módulos con `spend(memberId, itemId)` la guarda y la sentencia de gasto `{ guard, statement }`, que `care` incluye en su lote y que E06 incluirá al regalar.
- **E04-REQ-41 – Hechos del uso:** WHEN se confirma un cuidado con Objeto, el Sistema deberá registrar en el mismo lote `item.used` con `payload` `{ "itemId", "action" }` y `care.performed` con `payload` `{ "action", "itemId" }`.
- **E04-REQ-42 – Sin unidades:** IF el Miembro no tiene ninguna unidad del `itemId`, también porque otro dispositivo gastó la última a la vez, THEN el Sistema deberá responder 409 `state_changed` con `details.reason` `no_item` sin cambiar nada, después de rechazar un Objeto no válido y antes que cualquier motivo de juego (también `resting` cuando exista E05) y que el tope del día.
- **E04-REQ-43 – Repetición sin doble gasto:** WHEN llega dos veces el mismo `commandId` de un cuidado con Objeto, el Sistema deberá gastar una sola unidad y devolver la respuesta guardada.
- **E04-REQ-44 – Hoja en Casa:** WHEN alguien toca Comer, Jugar o Curar con la acción básica disponible y algún Objeto de ese tipo, la web deberá abrir un `sheet` con el título «¿Qué le das?», «¿Con qué jugáis?» o «¿Con qué lo curas?» respectivamente.
- **E04-REQ-45 – La opción gratis primero:** WHILE la hoja de cuidado está abierta, la web deberá mostrar siempre como primera opción «Comida de casa», «Jugar sin nada» o «Cuidados de casa» según la tecla y debajo cada Objeto del tipo con su cantidad.
- **E04-REQ-46 – Elegir es confirmar:** WHEN alguien toca una opción de la hoja de cuidado, la web deberá enviar la acción (con su `itemId` si es un Objeto) y cerrar la hoja sin otra pregunta.
- **E04-REQ-47 – Tecla sin Objetos:** WHILE el Miembro no tiene ningún Objeto del tipo de la tecla, la web deberá enviar la acción básica al tocarla, sin abrir la hoja, como en E02.
- **E04-REQ-48 – «Usar» en la ficha:** WHILE la ficha de un Objeto está abierta, la web deberá mostrar el botón «Usar».
- **E04-REQ-49 – Confirmar al usar desde la Mochila:** WHEN alguien toca «Usar» con la acción disponible, la web deberá preguntar en un diálogo con el artículo definido (por ejemplo «¿Usar la baya con {nombre}?»), con «Usar» y «No», este enfocado, y aplicar el Objeto solo tras «Usar» al Carogotchi mostrado en Casa.
- **E04-REQ-50 – Acción no disponible desde la Mochila:** IF la acción del Objeto no está disponible para el Carogotchi mostrado, THEN la web deberá mostrar el `toast` del motivo de E02 sin enviar nada. (Construido: el motivo se lee dentro de la ficha y no en un `toast`: D-E04-36.)
- **E04-REQ-51 – Sin quien lo use:** IF el Miembro no tiene Carogotchi o el mostrado es un Huevo, THEN la web deberá mostrar «Todavía no puede usarlo» sin enviar nada.
- **E04-REQ-52 – Ya no queda:** IF un cuidado responde `state_changed` con `no_item`, THEN la web deberá mostrar «Ya no te queda» y volver a leer `GET /api/items`.
- **E04-REQ-53 – Pruebas del efecto:** WHEN se ejecuta `pnpm test`, las pruebas de `rules` deberán cubrir los efectos de comida, juguete y medicina con las cifras de la galleta, el jarabe, la pelota y la peonza, el `too_tired` de la `peonza` con Energía 1500 y el rechazo de un Objeto del tipo equivocado.
- **E04-REQ-54 – Pruebas de carreras del uso:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán cubrir la última unidad gastada desde dos dispositivos, un uso a la vez que una concesión del mismo Objeto, el mismo `commandId` dos veces, un uso a la vez que otro cuidado llena el medidor (`not_needed` sin gasto), el campo extra y el hecho `item.used`.
- **E04-REQ-55 – Recorrido `@ci` de Objetos:** La integración continua deberá ejecutar en `e2e/specs/backpack.spec.ts`, etiquetado `@ci` y partiendo de un Miembro sin fila en `grants` para ese día, «gana un Objeto, lo usa y ve su efecto».
- **E04-REQ-56 – Regresión `@ci` de acceso:** La integración continua deberá ejecutar con la etiqueta `@ci` «el cuidado con un Objeto de otro Miembro o sin unidades se rechaza por la API».
- **E04-REQ-57 – Comprobación en un móvil:** WHEN la historia está desplegada en `preview`, una persona deberá comprobar en un móvil que se gana un Objeto, se usa y se ve su efecto.

**Añadidos tras la revisión (la historia de cada uno está en la matriz)**

- **E04-REQ-58 – Contenido acotado:** IF el `energyCost` de un juguete no está entre 0 y 720, el `healFloor` de una medicina no está entre 2880 y 7200 o el `food` de una comida o el `happiness` de un juguete es menor que 2880, THEN la integración continua deberá fallar.
- **E04-REQ-59 – `granted` tolerante:** WHEN la web recibe la respuesta de un cuidado, una eclosión o una evolución, la web deberá aceptar `granted` ausente o con cualquier número de entradas y mostrar solo las de un `kind` que conoce (una prueba de la web de 4.1 recibe tres entradas, una de `kind` desconocido, y muestra solo las dos que conoce).
- **E04-REQ-60 – Ficha de un Objeto:** WHEN alguien toca un Objeto en la Mochila, la web deberá abrir un `sheet` titulado con su nombre, con «Cerrar», su dibujo, «Tienes 3» (su cantidad) y para qué sirve, un segmento por cada 1440 (baya «Comida +3», galleta «Comida +2» y «Alegría +1», sopa «Comida +5», pelota «Alegría +3», peonza «Alegría +2», cometa «Alegría +5» y tirita, jarabe e infusión «Cura»), sin botón «Usar», que añade la 4.2.
- **E04-REQ-61 – Teclas sin la lista:** WHILE la web no tiene leída la lista de pilas, porque la lectura está en curso o ha fallado, la web deberá enviar la acción básica al tocar Comer, Jugar o Curar, sin abrir la hoja.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Cada Miembro gana Objetos al cuidar y los guarda en su Mochila | E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-06, E04-REQ-07, E04-REQ-08, E04-REQ-09, E04-REQ-10, E04-REQ-11, E04-REQ-12, E04-REQ-13, E04-REQ-14, E04-REQ-15, E04-REQ-16, E04-REQ-17, E04-REQ-18, E04-REQ-19, E04-REQ-20, E04-REQ-21, E04-REQ-22, E04-REQ-23, E04-REQ-24, E04-REQ-25, E04-REQ-26, E04-REQ-27, E04-REQ-28, E04-REQ-29, E04-REQ-58, E04-REQ-59, E04-REQ-60 | INV-1, INV-3, INV-10 | OKR-2 |
| **S2** | Cada Miembro usa sus Objetos con sus Carogotchis | E04-REQ-30, E04-REQ-31, E04-REQ-32, E04-REQ-33, E04-REQ-34, E04-REQ-35, E04-REQ-36, E04-REQ-37, E04-REQ-38, E04-REQ-39, E04-REQ-40, E04-REQ-41, E04-REQ-42, E04-REQ-43, E04-REQ-44, E04-REQ-45, E04-REQ-46, E04-REQ-47, E04-REQ-48, E04-REQ-49, E04-REQ-50, E04-REQ-51, E04-REQ-52, E04-REQ-53, E04-REQ-54, E04-REQ-55, E04-REQ-56, E04-REQ-57, E04-REQ-61 | INV-1, INV-3, INV-7, INV-10 | OKR-3 |

## Done when

- Un Miembro gana un Objeto, lo usa y ve su efecto (comprobación del PRD), en la integración continua con `@ci` y en un móvil sobre `preview`.
- Las pruebas de API demuestran que cada disparador concede una sola vez, también con dos cuidados a la vez, y que la última unidad no se gasta dos veces.
- El recorrido de rutas demuestra que ninguna crea Objetos ni acepta cantidades (INV-3) y que nadie usa Objetos sobre un Carogotchi ajeno (INV-7).
- Todo cuidado básico sigue disponible sin Objetos (A-12).
- `items` entrega `spend` con su guarda y su sentencia, lista para los Regalos de E06.

## Plan de oleadas

Análisis de la fase 2 de `docs/process/epic-loop.md`, 2026-12-27. El orden y las dependencias mandan en `tickets/tickets.toml`; esta sección añade propiedad de archivos, pistas y pasos de persona.

### Grafo y orden

```mermaid
flowchart LR
  E24["2.4 Crecer y nombre (E02)"] --> S1["4.1 Ganar y guardar"] --> S2["4.2 Usar"]
  S2 --> E06["E06 Regalos"]
```

Sin ciclos. La 4.1 espera a la 2.4 de E02, que trae la evolución (uno de los disparadores) y el componente `sheet`. La 4.2 va detrás de la 4.1.

### Historias de contrato

- **4.1** fija `items-schema.ts`, `items.json`, `drops.json`, las firmas de `pick` y `nextSeed`, `contracts/src/items.ts` (lista y `grantedSchema`), la tabla `item_stacks`, `grantStatements` y la ruta `items.listMine`. La `pick` es una sola y genérica, compartida con E05: la crea quien se construya antes.
- **4.2** fija `itemId` y `no_item` en `contracts/src/carogotchi.ts`, `ctx.item`, la guarda `itemQuantityAtLeast` y `spend`, que consume E06.

### Cómo trabajan las dos pistas

Valen las reglas de «Cómo trabajan las dos pistas» de `epic-entrar-en-el-clan` (paso 0 de contratos, pista de tests, pista de implementación y cruces) y las de E02 para `packages/rules` y `packages/content`. Además:

- El paso 0 de 4.1 añade la carpeta `items` a `apps/api/vitest.config.ts`, que las enumera una a una (4.2 la reutiliza), y añade `item_stacks` a las limpiezas de `apps/api/test/support/database.ts` y `e2e/support/database.ts`, que ya borran las concesiones antes que los Miembros. El puerto `Seed` y `Call.seed` ya existen (E02).
- Las pruebas de navegador de E02 que esta épica rompe las adapta la pista de tests: la 4.1, la que dice que Casa no tiene barra de pestañas (`e2e/specs/adoption.spec.ts`): busca un `tablist` y la barra es un `<nav>`, así que seguiría pasando sin comprobar nada y hay que reescribirla; la 4.2, las que pulsan Jugar, Comer o Curar cuando ya hay Objetos (ahora se abre la hoja).
- `e2e/specs/backpack.spec.ts` y, en la 4.2, `e2e/specs/use-items.spec.ts` son de la pista de tests.

### Oleadas

| Oleada | Historia | Tras | Riesgo |
| --- | --- | --- | --- |
| 1 | 4.1 Cada Miembro gana Objetos al cuidar y los guarda en su Mochila | 2.4 | Alto |
| 2 | 4.2 Cada Miembro usa sus Objetos con sus Carogotchis | 4.1 | Alto |

### Archivos y contratos por historia

| Historia | Carpetas y archivos que crea (C) o amplía (A) | Contratos que crea | Contratos que consume |
| --- | --- | --- | --- |
| 4.1 | C: `packages/content/src/{items.json,drops.json,items-schema.ts}`, `packages/rules/src/pick.ts` (si E05 no la ha creado), `packages/rules/src/drops.ts`, `apps/api/src/features/items`, `packages/contracts/src/items.ts`, `apps/web/src/features/backpack`, `apps/web/src/app/item-icon-maps.ts`, `0009_item_stacks.sql`. A: `features/care`, `features/grants`, `features/activity`, `http` (rutas y `policy.ts`), `apps/api/vitest.config.ts`, `shell.tsx`, `apps/web/src/features/home` (`toast`), `e2e/support/{database,labels}.ts` y la prueba de navegador de E02 sin barra de pestañas | `pick`, `nextSeed`, `grantedSchema`, lista de Mochila, `grantStatements`, `item.granted` | Rutas `care`, `hatch` y `evolve`, `grants`, recibos, `clanDay` y el puerto `Seed` de E02, `TabIcon` y la hoja de contacto de E03 |
| 4.2 | A: `packages/rules/src/care.ts`, `packages/contracts/src/carogotchi.ts`, `features/items` (`spend`), `features/care`, `features/activity`, `store` y `platform/cloudflare` (guarda), `apps/web/src/features/{home,backpack}`, `e2e/support/labels.ts` y las pruebas de navegador de E02 que pulsan Jugar, Comer o Curar | `itemId`, `no_item`, `itemQuantityAtLeast`, `spend`, `item.used` | 4.1, `applyCare`, `availableActions`, `sheet` y `confirm-dialog` |

Migración: `0009_item_stacks.sql`, en 4.1 (D-E04-11). Una prueba existente (`apps/api/test/node/sql-and-migrations.test.ts`) exige numeración sin huecos: si otra épica fusiona antes una `0009`, quien fusiona segundo renumera (AD-19).

### Dónde viven los tests de aceptación

| Historia | Vitest (pista de tests) | Playwright (pista de tests) | Pista de implementación |
| --- | --- | --- | --- |
| 4.1 | `packages/rules/test/**` y `apps/api/test/items/**` | `e2e/specs/backpack.spec.ts` (ganar y ver, ficha, vacío, `granted` tolerante; sin etiqueta) y la adaptación de la prueba de E02 sin barra de pestañas | Archivos de la fila 4.1 y sus `*.unit.test.ts` |
| 4.2 | `packages/rules/test/**` y `apps/api/test/items/**` | `e2e/specs/backpack.spec.ts` (los dos casos `@ci`), `e2e/specs/use-items.spec.ts` (usar desde Casa y Mochila, opción gratis primero) y la adaptación de las pruebas de E02 que pulsan Jugar, Comer o Curar | Archivos de la fila 4.2 y sus `*.unit.test.ts` |

### Pasos de persona y verificación local

| Historia | Solo una persona | Un agente construye y verifica en local |
| --- | --- | --- |
| 4.1 | Aprobar en la hoja de contacto que los iconos de los Objetos son originales (D-E04-19) | Todo lo demás, con D1 local, `TestClock` y estados sembrados |
| 4.2 | Probar en un móvil sobre `preview` que se gana, se usa y se ve el efecto | Todo lo demás |

### Qué puede ir en paralelo y dónde choca

- **Dentro de la épica:** nada en paralelo; la 4.2 va tras la 4.1.
- **Con otras épicas:** E04 puede ir a la vez que E03 y E05. E06 necesita la 4.2.
- **Archivos de choque:** `packages/contracts/src/carogotchi.ts` y el manejador de `carogotchi.care` (también los tocan E05 y E06), `packages/rules/src/care.ts` (`ctx`), `apps/web/src/features/home/` (teclas; E03 cambia la escena y E05 la tira), `apps/web/src/app/shell.tsx` (registro de pestañas), `apps/api/src/http/policy.ts`, la tabla de rutas, `e2e/support/labels.ts`, `e2e/support/database.ts` y `packages/rules/src/pick.ts` (compartida con E05).
- **Migraciones:** E04 usa la `0009`; la prueba de numeración sin huecos obliga a renumerar a quien fusiona segundo.

## Boundaries

- Non-goal: Regalos, Ayuda y usar Objetos sobre un Carogotchi ajeno; owner: epic-visitar-y-ayudar.
- Non-goal: rachas y Huevos como premio; owner: epic-coleccion-y-carodex.
- Non-goal: iconos de las pestañas, sprites y animaciones; owner: epic-escena-pixel-art. Los iconos de los Objetos sí son de esta épica.
- Non-goal: el panel lateral de escritorio con la Mochila, aplazado (D-E04-20).
- Non-goal: dinero, precios, tienda o intercambio; nunca (PRD).
- Non-goal: minijuego para ganar Objetos.
- Touch point: ruta `carogotchi.care`, `applyCare`, `grants`, recibos y armazón; owner: epic-cuidar-un-carogotchi.
- Touch point: `spend` y su guarda, que E06 usa al regalar; owner: epic-visitar-y-ayudar.
- Touch point: las pilas de un Miembro retirado no cambian (AD-20), sin pasos nuevos en `member.retire`; owner: epic-entrar-en-el-clan.

## References

- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Epic map, E04
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-4 a AD-7, AD-10, AD-20 y AD-22; módulo `items`)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-objetos-y-mochila/arch-epic-objetos-y-mochila/arch-epic-objetos-y-mochila.md (AD-60 a AD-65)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md (AD-40 a AD-49)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-objetos-y-mochila/arch-epic-objetos-y-mochila/contract.yaml

## Notes

- Decision: 2026-12-26 – guardado del PRD para esta épica: Los Objetos se ganan jugando y cuidando.
- Decision: 2026-12-26 – guardado del PRD para esta épica: Los cuidados básicos siempre son posibles sin Objetos; los Objetos los mejoran (A-12).
- Waits on epic-cuidar-un-carogotchi because: acciones de cuidado de E02.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-01, catálogo: 9 Objetos originales, 3 por tipo (comida, juguete y medicina).
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-02, cuándo se ganan: como mucho dos al día por Miembro, más los hitos: uno con el primer cuidado aceptado de cada Día del Clan (cualquier acción menos «Arriba»), un juguete con el primer «Jugar» aceptado del día, una tirita al nacer cada Carogotchi y un Objeto especial al hacerse adulto (cierra A-UX-11 y la frecuencia aplazada en la columna).
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-03, qué Objeto toca: sorteo con pesos fijados en el contenido y la semilla de la petición.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-04, los Objetos mejoran y no sustituyen: el cuidado básico sigue gratis (A-12) y un Objeto hace el mismo cuidado con más efecto y se gasta al usarlo (cierra el efecto aplazado en la columna).
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-05, sin tope de cantidad por Objeto.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-06, elegir en la hoja ya es confirmar: al tocar Comer, Jugar o Curar con Objetos útiles se abre un `sheet` con la opción gratis primero y tocar un Objeto lo usa sin otra pregunta; desde la pestaña Mochila, «Usar» sí pregunta («¿Usar la baya con Musgo?»).
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-07, el punto de novedad de la pestaña Mochila vive en memoria del dispositivo y se apaga al abrir la Mochila, sin guardarse en el servidor.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-08, la barra de pestañas aparece con esta épica (Casa y Mochila).
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: R-E04-01, dinero (INV-3): no existe ninguna ruta, pantalla ni dato que conceda Objetos por otra vía que jugar y ningún Objeto tiene precio; se decide lo conservador: ni siquiera el operador puede conceder Objetos. No hay datos de menores nuevos ni nada irreversible.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-09, la disponibilidad de una acción no depende del Objeto, también `too_tired` (`energy − 720 > 1440`) con un juguete sin coste.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-10, sin retroactividad: no hay Objeto por hitos anteriores a E04 y el primer cuidado posterior al despliegue concede.
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-11, migración: la migración es `0009_item_stacks.sql`, porque la `0008` ya la usa E02 (`0008_activity_carogotchi_type.sql`).
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-12, riesgo: las dos historias son de riesgo alto.
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-13, entrega: las historias 4.1 y 4.2 van en una sola pull request, con un commit de historia cada una.
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-14, mensajes en Casa: hay una sola cola: primero el resultado de la acción y después cada aviso de Objeto ganado, 3 s cada uno; un mensaje sin nada detrás se comporta como hasta ahora.
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-15, «Atrás» en la Mochila: «Atrás» desde la Mochila vuelve a Casa.
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-16, dónde se ve la barra: la barra de pestañas se ve en Casa (también con un Huevo o sin Carogotchi) y en la Mochila; no en Yo, la administración, la eclosión ni el crecimiento.
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-17, barra fija: la barra está fija abajo, pero se desplaza con la página si la ventana mide menos de 480 px de alto.
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-18, de quién es el punto de regalo: el punto se guarda por Miembro y se borra al cambiar de perfil.
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-19, aprobación de los iconos: los iconos de los Objetos se añaden a la hoja de contacto (`pnpm art:sheet`) para aprobar su originalidad en la 4.1; se dibujan como arte en texto con la leyenda única.
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-20, panel lateral de escritorio: el panel lateral de escritorio con la Mochila se aplaza.
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-21, énfasis en «¿Usar …?»: que «Usar» sea el botón principal y «No» el secundario vale solo para ese diálogo, con una propiedad de `ConfirmDialog` (4.2).
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-22, pruebas de E02: las pruebas de API de E02 que comprueban la lista exacta de hechos tras un primer cuidado siguen valiendo, según la regla que fija `apps/api/test/CONTRACTS-4.1.md`.
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-23, contenido en la web: la web lee nombres, artículos y efectos de los Objetos de `@caromagotchi/content`, con un módulo pequeño de Objetos; `GET /api/items` devuelve solo ids y cantidades.
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-24, respuesta de nacer y crecer: `hatch` y `evolve` tienen su propio esquema de respuesta ampliado con `granted`; `adopt` y `rename` conservan `carogotchiResponseSchema`.
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-25, iconos de pestaña: se usan los iconos definitivos de E03 (`tab-icon-maps.ts` y `TabIcon`).
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-26, de quién es la lista: `GET /api/items` lleva `memberId`, el Miembro de la sesión.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-27, respuesta que llega tarde: salir de Casa ya no cancela la petición de un cuidado o de un crecimiento; si su respuesta trae un Objeto, una Mochila abierta se vuelve a leer y en cualquier otra pantalla se enciende el punto de regalo, sin contarlo con un mensaje.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-28, objeto sin dibujo: un Objeto del contenido que aún no tiene dibujo se pinta con `UNKNOWN_ITEM`, un saco azul atado con una etiqueta «?».
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-29, mientras se usa desde la Mochila: además de D-E04-21, «Usar» se queda hundido y «No» desactivado hasta la respuesta, y ni Esc ni «Atrás» cierran el diálogo.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-30, negativas del uso: `wrong_item` es un motivo solo de `rules`: la API lo aparta antes de convertir un rechazo en `state_changed` y responde `validation_failed` con `details.fields: ["itemId"]`; quedarse sin unidades es `state_changed` con `no_item`.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-31, un uso es un cuidado: usar un Objeto es un solo comando `care` con `itemId` opcional, que cuenta una vez en el tope de 400 al día; el gasto, el cuidado y lo que se gane van en un lote con las guardas `memberActive` del dueño, `versionIs` del Carogotchi, `usageBelow` e `itemQuantityAtLeast`. Solo el dueño lo usa con los suyos (INV-7) y repetir el `commandId` devuelve la misma respuesta sin gastar más.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-32, casa lee la Mochila: Casa lee la lista de Objetos al abrirse y al volver a ella, siempre con `X-Refresh: auto`, para saber qué teclas abren hoja; si la lectura falla no dice nada y vale la última lista conocida. Pasa de la 4.1 a la 4.2.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-33, cantidad después de usar: la respuesta de `care` no lleva la cantidad que queda: la web vuelve a leer `GET /api/items` tras un uso, tras ganar algo y tras `no_item`.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-34, doble toque: las opciones de la hoja de cuidado y el «Usar» del diálogo no admiten toques durante los primeros 400 ms, sin cambiar de aspecto.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-35, con quién se usa desde la Mochila: con el Carogotchi propio que muestra Casa, sin elegir otro; la Mochila lee también los Carogotchis al abrirse y al volver a ella, y si aún no los conoce «Usar» los lee antes de decidir.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-36, dónde se lee un motivo: lo que dice «Usar» sin enviar nada se lee dentro de la propia ficha, que sigue abierta; los mensajes de Casa y de la Mochila esperan mientras haya una hoja, una ficha o un diálogo encima.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-37, la hoja abierta sigue a la lista: si las cantidades cambian con la hoja de cuidado abierta, cambian en ella, y sin Objetos se queda con la opción gratis; si al elegir la acción ya no está disponible, se cierra, dice el motivo y no envía nada.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-38, orden de los hechos de un uso: transiciones pendientes, `care.performed`, transiciones de la acción, `item.used` e `item.granted`.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-39, objeto que el servidor no admite: si un uso responde `validation_failed` por `itemId`, la web vuelve a leer y dice «Ha cambiado. Mira otra vez», sin «Reintentar».
- Assumption: la pregunta al usar desde la Mochila toma el artículo definido de `nameWithArticle` («una» pasa a «la» y «un» a «el») seguido del nombre en minúscula, sin campo nuevo en el contenido.
- Assumption: con dos Objetos a la vez, `granted` y los `toast` van en el orden `careDay` y después `playDay` (con los hitos y los huevos detrás).
- Assumption: las filas «Comer» y «Curar abren la Mochila» de EXPERIENCE.md se amplían a Jugar y «Regalar» queda para E06.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-40, «Reintentar» siempre a la vista: tras un fallo de un cuidado o de un uso, en Casa y en la Mochila, «Reintentar» queda entero por encima de la barra de pestañas; si el mensaje y el botón no caben a la vez, manda el botón.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-41, la barra no admite toques un momento: durante 400 ms después de elegir en la hoja de cuidado, de cerrarse un diálogo de confirmación o de cerrarse «Cambiar nombre» de Casa con el nombre guardado o rechazado, las pestañas no admiten toques; el teclado no se bloquea y «Cerrar» no cuenta como elegir.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-42, lo ganado después de darse por vencido: si la respuesta de un cuidado llega después de los 10 s con Casa abierta y trae un Objeto, el punto de regalo se enciende al llegar y el aviso se dice una sola vez, cuando «Reintentar» recibe la respuesta.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-43, respuesta tardía de otro Miembro: una respuesta que llega tarde de quien estaba antes en el dispositivo no cambia el punto de regalo de quien está ahora.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-44, el foco vuelve a lo que abrió la hoja: la hoja devuelve el foco a lo que se activó para abrirla, también en Safari, que no enfoca un botón al tocarlo.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-45, foco tras «Reintentar» de un cuidado: el foco va a la tecla que envió el cuidado, como tras cualquier elección en Casa, y no al mensaje como dice la regla general de E02.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-46, solo «¿Usar …?» se desplaza hasta «No»: en una ventana baja con el texto grande, ese diálogo se desplaza lo justo para que «No», enfocado, se vea entero; los demás diálogos se abren por el principio.
- Decision: 2026-12-29 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E04-47, una hoja abierta al cerrarse otra sigue abierta: el aviso tardío de cierre de una hoja que ya se ha ido no cierra la que se ha abierto entre tanto.
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: todo comando de juego nuevo debe exigir en su lote `memberActive` del dueño de cada Carogotchi que escribe: `versionIs` del Carogotchi solo no basta, porque una retirada en el tercer intento no los toca (D-E02-27, AD-47 de E02).
