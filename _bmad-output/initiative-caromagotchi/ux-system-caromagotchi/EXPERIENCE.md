---
name: Caromagotchi
status: final
created: "2026-12-26"
updated: "2026-12-27"
sources:
  - ../prd-caromagotchi/prd-caromagotchi.md
---

# Caromagotchi – Experiencia

Contrato de comportamiento compartido por las épicas. Lo visual está en [DESIGN.md](./DESIGN.md). Los nombres (Miembro, Familia, Carogotchi, Carodex, Interacción, Amistad) son los del [PRD](../prd-caromagotchi/prd-caromagotchi.md#shared-nouns-and-seams).

## Foundation

- Web en español, pensada para móvil en vertical y una mano; jugable en tableta y ordenador ([layout](./DESIGN.md#layout--spacing)).
- Sistema visual propio, sin librería de componentes heredada.
- Público desde unos 6 años hasta mayores. **Regla de lectura cero:** el estado del Carogotchi y los cuidados se entienden por pose, icono y posición; el texto acompaña.
- Todo ocurre contra el estado compartido (INV-10): jugar requiere conexión.
- Social asíncrono. El único texto entre Miembros son los nombres (INV-4).
- Sin sonido ni vibración en el MVP. [ASSUMPTION: A-UX-3]
- Posterior, solo con hueco reservado: instalación (E09: iconos, safe areas y pantalla completa) y presencia en directo (E10: esquina libre en cada avatar).
- **E09 – instalación:** el juego se puede poner en la pantalla de inicio. Es opcional y discreto: una fila en «Yo» y, una sola vez por dispositivo, una tarjeta en Casa. Instalado se abre sin barras del navegador, con [icono propio](./DESIGN.md#instalación-e09) y respetando las safe areas. Jugar sigue pidiendo conexión (INV-10): sin ella solo se abre el armazón. No hay avisos push (D-E09-06).

## Information Architecture

Cinco pestañas fijas. «Yo» se abre desde el avatar de la cabecera. Las teclas de cuidado solo existen en Casa.

```mermaid
flowchart TD
  C[Código de Familia] --> P[Elegir perfil o crear] --> N[PIN] --> R{¿Novedades?}
  R -- sí --> W[Mientras no estabas] --> H
  R -- no --> H
  H[Casa] --- M[Mochila] --- CL[Clan] --- MU[Muro] --- CD[Carodex]
  H --> MC[Mis Carogotchis]
  CL --> F[Familia] --> MI[Miembro] --> V[Visita]
  CL -- Necesitan ayuda --> V
  MU --> V
  CD --> E[Ficha de especie]
  H --> Y[Yo] --> AD[Mi Familia / Clan, según rol]
```

*Entrada y navegación principal.*

| Superficie | Se llega desde | Contiene | Épica |
|---|---|---|---|
| Código de Familia | Primer uso, o código anulado | Un campo y «Entrar». **E09:** en la aplicación instalada y sin pase de dispositivo, debajo del campo, «¿No tienes el código? Pídelo a quien lleva el clan» | E01 |
| Elegir perfil | Código válido; arranque en dispositivo conocido | Avatares y nombres de la Familia, «Soy nuevo» y «Otra familia» | E01 |
| PIN | Perfil elegido; sesión caducada | Teclado propio de 4 dígitos | E01 |
| **Casa** (pestaña 1, inicio) | PIN correcto | Tira de Mis Carogotchis, pantalla de la mascota, 4 medidores, 5 teclas. En E02: cabecera con el avatar «Yo» y el nombre del Carogotchi (tocarlo abre «Cambiar nombre»), sin tira y sin barra de pestañas. E09: una sola vez, debajo de las teclas, la tarjeta «Pon el juego en tu pantalla» | E02, E03 |
| Mis Carogotchis | Tira de Casa; «Todos» abre un sheet | Tira: los Carogotchis en casa (3 como mucho, Huevos incluidos), con miniatura e insignia; elegir cambia la mascota de Casa. Sheet: «En casa (2 de 3)», «Descansando» y «Huevos esperando», con «A descansar», «A casa» y «Traer a casa» | E05 |
| **Mochila** (2) | Pestaña. Al comer, jugar o curar en Casa se abre la [hoja de cuidado](#component-patterns) con los Objetos útiles; regalar llega con E06 **E06:** la ficha gana «Regalar», que lleva a la Visita y no regala desde aquí | «Yo», título «Mochila» y rejilla de Objetos con cantidad; tocar uno abre su ficha con «Usar». Vacía, «¡Juega y gana cosas!» y «Ir a Casa» | E04 |
| **Clan** (3) | Pestaña | Franja «Necesitan ayuda», luego Familias → Miembros → sus Carogotchis **E06:** es la tercera pestaña. Título con el nombre guardado del Clan y «Yo» en la cabecera. La Familia propia va primera y desplegada. Un Carogotchi ajeno abre la Visita y uno propio lleva a Casa ([Component Patterns](#component-patterns), «Clan») | E06 |
| Visita | Clan, Muro, ranking o resumen. **E06:** solo desde Clan, en «Necesitan ayuda» o en las listas de Familias; los demás accesos llegan con E08 | Mascota ajena y sus Interacciones. **E06:** «Atrás», dueño, pantalla de la mascota, «Ayudar», «Regalo» y «Emote», sin teclas de cuidado y con la barra de pestañas **E07:** además, la tarjeta «Amistad» entre la carcasa y «Ayudar» y el botón «Cita» entre «Regalo» y «Emote» | E06, E07 |
| **Muro** (4) | Pestaña | Segmentos «Familia», «Clan» y «Ranking» | E08 |
| **Carodex** (5) | Pestaña | Segmentos «Mío» y «Familia». «Mío»: «3 de 8», racha y 8 fichas; «Familia»: contador de la Familia y las 8 fichas con avatares. Tocar una descubierta abre la ficha de especie | E05 |
| Mientras no estabas | Tras entrar, si hay novedades | Resumen de lo ocurrido **E07:** la Cita recibida y el huevo de amistad esperando ([Mientras no estabas](#mientras-no-estabas)) | E06–E08 |
| Yo | Avatar de la cabecera | Nombre y avatar (con «Guardar»), «Cambiar PIN», «Menos movimiento», «Administrar el clan» (solo Administrador del Clan) y «Salir». **E09:** antes de «Salir», «Poner en la pantalla de inicio», solo si se puede instalar; en iPhone y iPad abre la hoja «Ponlo en tu pantalla» | E01 |
| Mi Familia | Yo, solo Administrador de Familia | Miembros: añadir, renombrar (también sus Carogotchis), restablecer PIN, retirar. Sin acciones de código. Desde E02, la ficha de un Miembro lista «Sus Carogotchis» | E01, E02 Desde E05, «Sus Carogotchis» enseña a los administradores solo los de casa |
| Clan (administración) | Yo, solo Administrador del Clan | Nombre del Clan (cambiar), Familias (crear), códigos (emitir o sustituir, anular), cerrar las sesiones de una Familia, designar administradores, Miembros retirados (reactivar, historia 1.3). Desde E02, «Sus Carogotchis» al desplegar un Miembro y el botón «Cómo va el clan» | E01, E02 |
| Cómo va el clan | Clan (administración), solo Administrador del Clan | Semana cerrada, «Anterior» y «Siguiente», dos cifras del clan y sus avisos | E02 |
| Eclosión | Casa, «¡Va a nacer!» | Pantalla completa: «Ponle nombre», campo «Nombre» y «Listo» | E02 |
| Evolución | Casa, «¡Está creciendo!» | Pantalla completa: «¡{nombre} ha crecido!» y «¡Vale!» | E02 |
| Cambiar nombre | Nombre en la cabecera de Casa; «Sus Carogotchis» | Sheet con el campo «Nombre» y «Guardar» | E02 |
| ¡Huevo nuevo! | Tras la acción que concede un Huevo | Pantalla completa: el huevo, «Ver huevo» (con la casa llena, el aviso y «Mis Carogotchis») y «Luego» | E05 |
| ¡Nueva especie! | Tras poner nombre al nacer una Especie nueva | Pantalla completa: la cría, su nombre y rareza, «Ver en el Carodex» y «¡Vale!» | E05 |
| ¿Quién va a la cita? | Visita, botón «Cita» | Sheet con mis Carogotchis de casa y los corazones de cada uno con el visitado | E07 |
| Escena de Cita | Cita confirmada | Pantalla completa: «¡Cita!», los dos Carogotchis, los corazones, «{mío} y {visitado} son más amigos» y «¡Vale!» | E07 |
| ¡Huevo de amistad! | Tras «¡Vale!», si la Cita concede un huevo | La pantalla de premio de E05 con este título, «Ver huevo» (con la casa llena, el aviso y «Mis Carogotchis») y «Luego» | E07 |

- **E02 – una sola pestaña:** la barra de pestañas solo se pinta cuando hay dos o más pestañas. En E02 solo existe Casa, así que no hay barra ni huecos reservados para ella. **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-53).** **E04:** ya existe la segunda pestaña, así que la barra se pinta con dos, «Casa» y «Mochila», a partes iguales; las demás llegan con sus épicas y no dejan huecos (D-E04-08). Cuando hay algo nuevo, la pestaña Mochila lleva el [punto de regalo](./DESIGN.md#components). **E05:** llega «Carodex», la quinta. La barra pinta las pestañas que existen, siempre en el orden Casa, Mochila, Clan, Muro y Carodex, a partes iguales y sin huecos: con E04 construida son «Casa», «Mochila» y «Carodex»; sin ella, «Casa» y «Carodex».
- **E02 – cabecera de Casa:** a la izquierda el botón del avatar, llamado «Yo»; a su lado el nombre del Carogotchi, que es un botón. Con un Huevo se lee «Huevo» y, sin Carogotchi, el nombre del Miembro; ninguno de los dos se puede tocar. **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-55 y UXQ-58).**
- **Nombre del Clan:** donde una pantalla con sesión nombra al Clan (los títulos de «Clan», de Clan (administración) y del Muro del Clan) usa el nombre guardado, dado al arrancar el juego y que el Administrador del Clan puede cambiar; la aplicación no lleva ninguno propio. Las etiquetas «Clan» de pestaña y segmento y frases como «quien lleva el clan» no cambian. Los nombres de Clan y de Familia admiten hasta 24 caracteres y pasan a dos líneas si no caben, sin recortarse.
- **Profundidad:** máximo tres niveles bajo una pestaña y un sheet o diálogo abierto a la vez. «Atrás» (botón visible y gesto del navegador) deshace un nivel y cierra primero el sheet.
- **E06 – Clan y Visita:** «Clan» ocupa el tercer sitio de la barra: «Casa», «Mochila» y «Clan». Si E05 está construida, «Carodex» va al final. La Visita es un nivel bajo «Clan»; desplegar una Familia o un Miembro no es un nivel. «Atrás» vuelve a la lista como estaba, con lo desplegado y la posición.
- **Puntos de ruptura:** < 600 px, una columna. 600–1023 px, consola centrada y un panel lateral (Mis Carogotchis y últimas entradas del Muro). ≥ 1024 px, dos paneles (izquierda Mis Carogotchis y Mochila; derecha Muro). Los paneles duplican accesos; nunca son el único camino. La barra de pestañas permanece en la consola. En móvil apaisado, pantalla a la izquierda y teclas a la derecha.
- **Pasos de la entrada:** cada paso es una entrada del historial del navegador, sin datos (ni nombre, ni código ni PIN): atrás y adelante mueven un nivel. La elección obligada de un PIN no se puede saltar. Desde Casa, o tras recargar la página, atrás sale de la aplicación. Cada paso se abre arriba del todo, también al llegar con atrás o adelante, y abrir una pantalla no la desplaza hasta el elemento que recibe el foco; si la pantalla trae un mensaje, se ve el mensaje ([State Patterns](#state-patterns)).

**E09:** «entrada-pin» no dibuja la línea de ayuda del código: manda este documento.

Mockups: [entrada y PIN](./mockups/entrada-pin.html), [Casa](./mockups/casa.html), [Visita](./mockups/visita.html), [Carodex](./mockups/carodex.html), [Muro](./mockups/muro.html). Son ilustrativos: las especificaciones mandan.
**E06:** el mockup «visita» dibuja cuadritos en cada botón de Ayuda: manda una sola fila «Ayudas de hoy» (D-E06-09).

**E06:** el mockup pinta límites 3/3/3/1/1/3: mandan Ayuda 3 compartidas, Regalo 1 y Emote 5.

**E06:** la tarjeta «Amistad» y el botón «Cita» del mockup son de E07; E06 no los dibuja.
**E07:** en el mockup «visita», la Amistad pasa de 2 a 3 corazones tras ayudar: solo las Citas la suben (D-E07-01). Su tarjeta «Amistad» y el cuadrito de límite de «Cita» se mantienen, con un solo cuadrito porque el Límite es 1.

**E07:** el mockup junta la escena y el huevo de amistad en una pantalla: son dos, primero la escena y después la de premio de E05.

## Voice and Tone

Tú, frases de 6 palabras como máximo, cálido y sin culpa. Sin género del jugador («¡Hola!», no «Bienvenido»). Excepción aceptada por el product owner (2026-12-26): la pista «No vale 1234, 1111 ni un año».

| Sí | No |
|---|---|
| «Musgo tiene hambre» | «¡Lo has abandonado!» |
| «Está malito. ¡Cúralo!» | «Estado: enfermo» |
| «Sara te ha ayudado» | «Has recibido 1 interacción» |
| «Vuelve mañana» | «Límite diario superado» |
| «No hay conexión» | «Error de red 503» |

## Component Patterns

| Componente | Reglas de comportamiento |
|---|---|
| Teclas de cuidado | Comer, Baño, Jugar, Dormir y Curar, siempre en ese orden y sitio. Un toque actúa; se ve la animación y sube el medidor. Comer, Jugar y Curar abren la «Hoja de cuidado» si hay Objeto útil, con la opción básica gratis primera (A-12 del PRD; E04). Curar solo se activa con el Carogotchi enfermo; desactivada, al tocarla dice «Está sano». Dormir alterna con «Arriba» (despertar; cabe en la tecla a 360 px) y la escena pasa a noche **E02:** la disponibilidad y el motivo de cada tecla los da el servidor (`actions`); la web no los calcula. Sin Objetos hasta E04, Comer y Curar actúan directamente. Una tecla no disponible se ve desactivada pero se puede tocar: no envía nada y dice su motivo en un `toast`. «Comer»: «No tiene hambre». «Baño»: «Ya está limpio». «Jugar»: «No quiere jugar más», «Está cansado» o «Está malito. ¡Cúralo!». «Dormir»: «No tiene sueño». «Curar»: «Está sano». «Calor»: «Ya está calentito», también mientras hay que esperar (`cooling`). Dormido, «Comer», «Baño» y «Jugar» dicen «Está dormido». La tecla queda hundida hasta que el servidor responde. **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-50).** |
| Acción en curso | La tecla queda hundida y no admite segundo toque hasta la respuesta. La animación empieza al confirmar el servidor **E02:** vale igual para «Adoptar mi huevo», «Listo», «¡Está creciendo!» y «Guardar»: un solo envío cada vez y nada se da por hecho antes de la respuesta. |
| Medidores | Comida (hambre), Limpieza (higiene), Alegría (felicidad) y Energía. Más segmentos siempre es mejor. Tocar uno muestra su nombre y resalta la tecla que lo sube. [ASSUMPTION: A-UX-4] **E02:** cada medidor tiene 5 segmentos: los encendidos son el valor (0 a 7200) dividido entre 1440 y redondeado hacia arriba. Con 1 segmento o ninguno está bajo: `brick` y «!». El nombre está siempre visible. Tocar un medidor marca durante 2 s la tecla que lo sube: Comida, «Comer»; Limpieza, «Baño»; Alegría, «Jugar»; Energía, «Dormir». Un Huevo no tiene estos medidores, solo el de «Calor». |
| Pantalla de la mascota | Muestra una sola animación según prioridad: dormido, enfermo, triste, bien. Tocar la mascota reproduce `happy` si está bien; no cambia estadísticas **E02:** dibujo provisional fijo ([Arte provisional](./DESIGN.md#arte-provisional-de-e02)); el estado se ve por la insignia y el escenario y se oye por el texto alternativo. Tocarla estando bien da dos saltitos. Triste, se marca cada tecla disponible que sube una estadística baja; si lo único bajo es la Alegría y «Jugar» se rechaza por cansancio (`too_tired`, Energía entre 1441 y 2160), se marca «Dormir»; enfermo, solo «Curar»; dormido, ninguna por estar triste. **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-57).** **E03** (sustituye el dibujo provisional): escena final con `Sprite` a escala entera. Una sola animación de estado, por este orden: huevo (`wobble` con 1 s de pausa), dormido (`sleep`), enfermo (`ill`), triste (`sad`) y bien (`idle`); fondo y capas en [State Patterns](#state-patterns) y acciones en [Animaciones de la mascota](#animaciones-de-la-mascota-e03). Tocarla estando bien (cría o adulto, despierto) reproduce `happy` una vez, sin llamar al servidor; en otro estado no hace nada. El toque es un botón que envuelve la imagen. Una Especie sin hoja, o una hoja que no carga, se pinta con `unknown`, la silueta con «?», y todo lo demás funciona igual |
| Huevo | Ocupa la pantalla con `wobble` y un medidor de «calor» hasta eclosionar. Solo se muestran las teclas que las reglas de E02 permitan. La eclosión es a pantalla completa, con «Ponle nombre» (máximo 12 caracteres) **E02:** medidor «Calor» de 5 segmentos y **una sola tecla**, «Calor». Cada toque aceptado enciende un segmento. Con el medidor lleno aparece el botón principal «¡Va a nacer!»; la tecla «Calor» sigue a la vista, desactivada. No hay teclas «Baño» ni «Jugar», aunque un mockup las muestre. **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-52).** **E03:** el huevo es el de su Especie ([Fichas de Especie](./DESIGN.md#fichas-de-especie)) **E05:** entre toque y toque de «Calor», un Huevo común no espera, uno raro o de amistad espera 4 horas y el muy raro 8. Mientras espera, la tecla se ve no disponible y dice «Ya está calentito», sin hora ni cuenta atrás |
| Eclosión | Se abre con «¡Va a nacer!», a pantalla completa: el huevo, «Ponle nombre», el campo «Nombre» (1 a 12 caracteres) y «Listo». «Atrás» vuelve a Casa sin hacer nada. Un nombre que no vale: «Ese nombre no vale». En curso: «Un momento…», con «Listo» y «Atrás» desactivados. Si falla: «No ha podido ser» y «Reintentar», con el nombre escrito intacto. Solo cuando el servidor confirma se ve la animación, el paso vuelve a Casa y sale el `toast` «¡Hola, {nombre}!» **E03:** fila `hatch` del huevo (4 fotogramas de 300 ms) y después la cría en `idle` |
| Evolución | Con la evolución lista, Casa muestra el botón principal «¡Está creciendo!». Al tocarlo queda hundido hasta la respuesta; confirmado, pantalla completa con la animación, «¡{nombre} ha crecido!» y «¡Vale!», que vuelve a Casa. Si falla: «No ha podido ser» y «Reintentar», sin salir de Casa **E03:** cría quieta 600 ms, `sparkle` 800 ms sobre ella y adulto quieto 600 ms antes de su `idle`, sin destellos (D-E03-06) |
| Dormir y «Arriba» | «Dormir» ocupa la cuarta tecla; dormido, esa tecla dice «Arriba» y la escena es de noche. El Carogotchi se despierta solo con la Energía llena y se ve al refrescar. Las teclas que no se pueden usar dormido dicen «Está dormido». «Curar» funciona dormido si está enfermo, sin despertarlo |
| Curar | Solo disponible enfermo. Un toque lo deja bien al momento: desaparecen insignia y escenario de enfermo, los medidores bajos suben a 2 segmentos y se lee «¡Ya está bien!». No pide confirmación, medicina ni espera |
| Cambiar nombre | Sheet «Cambiar nombre»: campo «Nombre» con el actual escrito, «Guardar» y «Cerrar». Al confirmar el servidor, se cierra y se lee «Guardado». Un nombre que no vale: «Ese nombre no vale», con el sheet abierto. Si falla: «No ha podido ser» y «Reintentar». Un Huevo no tiene nombre ni ofrece cambiarlo |
| Sus Carogotchis | En la ficha de un Miembro (Mi Familia) y al desplegarlo (Clan (administración)): una fila por Carogotchi con su dibujo, su nombre o «Huevo» y «Cambiar nombre» salvo en el huevo. Sin ninguno: «Aún sin Carogotchi». Abre el mismo sheet. Cambiar uno ajeno pide el PIN reciente como en «Administración» («Escribe tu PIN para seguir») y después se guarda. **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-55).** **E03:** el dibujo es el primer fotograma de `idle` (o del huevo) de su Especie a ×2 **E05:** un administrador solo ve los que el Miembro tiene en casa |
| Cómo va el clan | Botón en Clan (administración). Título «Cómo va el clan», la semana («Semana 3») con «Anterior» y «Siguiente» y una tarjeta: «Familias activas: 3 de 4» y «Cuidan 3 días o más: 12 de 30». Se abre en la última semana cerrada; en la primera y en la última, el botón que no lleva a nada queda desactivado. Avisos, solo cuando toca: «Ojo: una sola persona mueve a muchas familias» y «Ojo: muchos llevan días malitos». Sin porcentajes ni nombres. Cargando, «Un momento…»; si falla, «No ha podido ser» y «Reintentar». **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-54).** |
| Refresco | Casa vuelve a leer al recuperar el foco y cada 60 s mientras la pestaña está visible. Ese refresco nunca renueva la sesión. Una respuesta más antigua que lo que se ve (menor `version` o, con la misma, menor `serverNow`) se descarta. No mueve el foco ni muestra carga. Si falla por falta de red, sale la banda «No hay conexión» **E06:** Clan y Visita hacen lo mismo, con `X-Refresh: auto`. Una lista de Clan más antigua que la que se ve (menor `serverNow`) se descarta; la Visita sigue la regla de Casa |
| Lo que la web nunca hace | No predice medidores, estados ni disponibilidad; no muestra temporizadores, cuentas atrás ni «faltan X»; no anima ni celebra nada antes de que el servidor lo confirme |
| Mis Carogotchis | Tira horizontal; la seleccionada con borde doble. Insignia de estado en cada una. El orden es estable: no se reordena por urgencia **E05:** va en Casa entre la cabecera y la escena, desde el primer Carogotchi, con solo los de casa (orden de llegada) y «Todos» al final, siempre a la vista. Miniatura ×2 ([anatomía](./DESIGN.md#components)), insignia y nombre o «Huevo». Sin elección hecha se muestra el primero; la elección se guarda en memoria y sobrevive al cambio de pestaña. Si el elegido pasa a descansar desde este dispositivo, Casa muestra el primero de casa. La web no tiene pantalla «Todos descansan»: siempre queda alguno en casa |
| Mochila | Rejilla de iconos con cantidad. Tocar: «Usar» o «Regalar». Lo usado o regalado desaparece **E04:** un Objeto por casilla, solo los que tienen 1 o más, en el orden que da el servidor; cada uno es un botón con icono, nombre y [cantidad](./DESIGN.md#components). Tocarlo abre su ficha. Cada uso resta 1 y, a 0, la casilla desaparece. «Regalar» no se muestra hasta E06. Al abrir la pestaña se apaga el punto de regalo **E06:** la ficha gana «Regalar» («Regalar un Objeto desde la Mochila») |
| Ficha de un Objeto | Sheet titulado con el nombre del Objeto y «Cerrar»: su dibujo, «Tienes 3», para qué sirve ([Efecto de los Objetos](#efecto-de-los-objetos-e04)) y «Usar». Antes de preguntar, «Usar» comprueba en este orden: sin Carogotchi o con Huevo, «Todavía no puede usarlo»; acción no disponible, el motivo de «Teclas de cuidado». En los dos casos no se envía ni se gasta nada y la ficha sigue abierta **E06:** debajo de «Usar», «Regalar» (`button-secondary`) |
| Usar desde la Mochila | Con la acción disponible, «Usar» sustituye la ficha por un diálogo con la pregunta de [la tabla](#efecto-de-los-objetos-e04), «Usar» y «No», este enfocado. «No», Esc y «Atrás» vuelven a la ficha. «Usar» queda hundido y «No» desactivado hasta la respuesta. Se aplica al Carogotchi mostrado en Casa. Al confirmar el servidor, se cierra, se sigue en la Mochila y un `toast` dice el resultado: «Ha comido», «Ha jugado» o «¡Ya está bien!» (D-E04-06) |
| Hoja de cuidado | Al tocar «Comer», «Jugar» o «Curar» con la acción disponible y algún Objeto de ese tipo. Títulos: «¿Qué le das?», «¿Con qué jugáis?» y «¿Con qué lo curas?». Primera opción, siempre, la gratis: «Comida de casa», «Jugar sin nada» o «Cuidados de casa». Debajo, cada Objeto del tipo con su cantidad. Tocar una opción la envía y cierra la hoja, sin otra pregunta; la animación es la de la acción y empieza al confirmar el servidor. «Cerrar», Esc y «Atrás» no hacen nada más. Sin Objetos del tipo, o si la lista aún no se ha podido leer, la tecla actúa directamente como en E02. Con la acción no disponible no se abre: la tecla dice su motivo |
| Ganar un Objeto | Solo tras confirmarlo el servidor: `toast` «¡Has ganado {Objeto con artículo}!», por ejemplo «¡Has ganado una pelota!». Con dos, dos `toast` seguidos, uno detrás de otro y sin solaparse, 3 s cada uno. Van después del resultado de la acción y, al nacer o crecer, después de su pantalla o saludo. La pestaña Mochila muestra el punto de regalo hasta que se abre; si ya está abierta, no se enciende y la lista se vuelve a leer. El punto vive en memoria del dispositivo (D-E04-07) |
| Interacciones (Visita) | Ayuda (Dar comida, Limpiar, Animar), Regalo, Cita y Emote. Cada botón muestra los usos restantes como cuadritos; agotado, sigue visible con una luna y «Mañana» (INV-8). No existen teclas que cambien nada más (INV-7) **E06:** no hay «Cita» (E07). Las tres Ayudas comparten la fila «Ayudas de hoy»; «Regalo» y «Emote» llevan cada uno la suya, con el [contador de límite](./DESIGN.md#components) (cuadritos llenos = usos que quedan). Agotado, el botón se ve no disponible pero tocable, con la luna y «Mañana», y al tocarlo dice «Vuelve mañana»; la luna manda sobre cualquier otro motivo. Las visitas se anotan sin decir nada, también por encima de su tope; si anotarla falla, tampoco se dice nada **E07:** llega «Cita», con su [contador de límite](./DESIGN.md#components) de un cuadrito; no comparte usos con las Ayudas, el Regalo ni el Emote |
| Regalo | Elegir Objeto, confirmar. La comida y la medicina se aplican al Carogotchi visitado; los juguetes van a la Mochila de su dueño. La medicina solo se puede regalar a un enfermo: si no lo está, se ve desactivada y explica «Está sano». [ASSUMPTION: A-UX-5] **E06:** flujo en «Hoja «Elige un regalo»» y «Confirmar el Regalo». No hay Regalo a un Huevo. La comida necesita sitio en el medidor de Comida también estando malito. Un Regalo no se devuelve |
| Cita | Elegir un Carogotchi propio (no huevo), confirmar, y ver a los dos en la misma pantalla con los corazones subiendo. Se resuelve al momento **E07:** E06 no dibuja este botón **E07:** flujo en «Botón «Cita»», «Hoja «¿Quién va a la cita?»», «Confirmar la Cita» y «Escena de Cita» |
| Emotes | Sheet con 6 iconos fijos: Hola, Corazón, ¡Ánimo!, Risa, ¡Bien! y Te echo de menos. Sin campo de texto. [ASSUMPTION: A-UX-6] **E06:** hoja «Envía un emote», seis botones con [icono](./DESIGN.md#visitar-y-ayudar-e06) y nombre. Un toque envía y cierra, sin pregunta; confirmado, `toast` «Emote enviado». No cambia nada del Carogotchi. Vale para Huevos y dormidos |
| Clan | «Necesitan ayuda» lista enfermos y tristes, primero enfermos. Cada Familia se despliega a sus Miembros y cada Miembro a sus Carogotchis. La propia Familia va primera **E06:** «Franja «Necesitan ayuda»» y «Listas de Familias» |
| Muro | Entradas: avatar, icono del hecho, sprite, frase corta y «Hoy», «Ayer» o día. Hechos: visita, Ayuda, Regalo, Cita, Emote, eclosión, evolución, huevo nuevo y ha enfermado. Tocar abre la Visita. Carga de 20 en 20 con «Ver más» |
| Ranking | Todas las Familias con posición, nombre y barra; la propia resaltada. Sin rojos ni flechas de bajada. La fórmula es de E08 (OQ-10) |
| Carodex | Descubierta: sprite, nombre, rareza. Por descubrir: silueta `ink` y «?»; las de amistad muestran corazones enlazados y «Nace de una amistad». En «Familia», avatares de quienes la tienen **E05:** se abre en «Mío». 8 [fichas](./DESIGN.md#components) en el orden del contenido, en los dos segmentos. «Mío»: «{n} de 8» y la línea de racha. «Familia»: el contador de la Familia, sin racha, y en cada ficha los avatares de los Miembros activos de mi Familia que la tienen, por nombre; una Especie que nadie tiene se ve por descubrir. No hay Carodex de otra Familia. Una Especie se descubre al nacer, no al recibir el huevo. Rareza en palabra: «Común», «Rara», «Muy rara» y «De amistad»; las de amistad por descubrir añaden «Nace de una amistad». Tocar una por descubrir no abre nada: `toast` «Aún no la has descubierto». El mockup no muestra la racha: manda este documento **E07:** la ficha de una Especie de amistad deja «Nace de una amistad» y pasa a descubierta cuando su huevo eclosiona, no al ganarlo |
| Teclado de PIN | 4 dígitos; envía solo al cuarto. «Borrar» siempre visible. Acepta teclado físico. [ASSUMPTION: A-UX-7] Los cuadrados del PIN y el teclado van fijos abajo, al alcance del pulgar, y el resto de la pantalla se desplaza por detrás: ningún mensaje, pista o banda que aparezca, cambie o se vaya mueve una tecla, con ningún tamaño de texto. Motivo: con el texto al 200 %, un mensaje que desaparecía hacía que las teclas se movieran bajo el dedo. Las teclas miden 64 px de alto también con el texto al 200 % ([Layout & Spacing](./DESIGN.md#layout--spacing)). En una ventana de menos de 480 px de alto (un móvil apaisado) el teclado se desplaza con la página, porque taparía el resto; ahí un mensaje largo o la banda «No hay conexión» todavía pueden moverlo |
| Elegir perfil | Los perfiles van ordenados por nombre, no por antigüedad, para que el orden no diga quién administra el clan |
| Elegir un PIN nuevo | Vale para el PIN temporal, «Soy nuevo» y «Cambiar PIN». Al elegirlo se ve la pista «No vale 1234, 1111 ni un año». Un PIN demasiado fácil se rechaza al escribirlo la primera vez, sin pedir repetirlo ([`pin_too_weak`](#state-patterns)). Si vale, la segunda muestra «Otra vez» y «Atrás», que vuelve a la primera. A 320 px con el texto al 200 %, al abrirse la segunda arriba del todo, «Otra vez» empieza detrás del teclado y se lee al desplazar |
| Cambiar mi PIN | Desde Yo, con el Teclado de PIN: «Escribe tu PIN», «Elige un PIN nuevo» y otra vez para confirmar. Si las dos veces no coinciden, «No son iguales». Un PIN actual erróneo se trata como [PIN erróneo](#state-patterns), sin decir cuántos intentos quedan, y al quinto fallo seguido se cierra la sesión. «Elige un PIN nuevo» muestra la pista «No vale 1234, 1111 ni un año» y un PIN demasiado fácil se rechaza al escribirlo la primera vez, sin pedir repetirlo ni volver a pedir el actual (estado `pin_too_weak`). Atrás y adelante del navegador no reabren el paso del PIN nuevo una vez abandonado. Si la sesión caduca o se cierra por el quinto fallo, tras escribir el PIN se vuelve a Yo y no al teclado. Al terminar, vuelve a Yo con «PIN cambiado»; las demás sesiones del Miembro se cierran ([AD-13](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-13--pin-de-4-dígitos-con-bloqueo-progresivo), [AD-14](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-14--sesiones-opacas-y-dispositivo-compartido)) |
| Administración | Antes de una acción de administración, si el PIN no se ha escrito en los últimos 10 minutos, se abre el teclado con «Escribe tu PIN para seguir». Al acertar, la acción continúa. Un PIN erróneo dice «Prueba otra vez», sin intentos restantes. «Atrás» vuelve sin hacer la acción. Al quinto fallo seguido se cierra la sesión ([AD-11](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-11--autorización-en-un-solo-sitio-y-denegada-por-defecto), [AD-13](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-13--pin-de-4-dígitos-con-bloqueo-progresivo)) y la web va a «Elegir perfil». **Corrección respecto a «Sesión caducada», que lleva al PIN del mismo perfil. Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-34).** |
| Códigos de Familia | Solo en Clan (administración). «Emitir código», o «Emitir otro» si ya hay uno, lo muestra una vez, en una pantalla titulada con el nombre de la Familia, con «Solo se ve ahora», «Copiar» (después, «Hecho») y «Atrás»; luego solo se lee «Código activo», sin verlo ni copiarlo. «Emitir otro» mantiene los dispositivos ya conocidos; «Anular» los obliga a escribir el código nuevo para volver a entrar y no cierra las sesiones abiertas ([AD-12](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-12--código-de-familia-y-pase-de-dispositivo)) |
| Soy nuevo | Botón «Soy nuevo» en «Elegir perfil» y pantalla «Soy nuevo»: campo «Tu nombre», dibujos bajo «Elige tu dibujo», con el primero ya elegido, y «Seguir». Después, «Elige un PIN nuevo» y otra vez. Un nombre que no vale se rechaza en «Seguir» con «Ese nombre no vale». Tras el PIN, si el servidor rechaza el alta, se vuelve a la pantalla con «Ese nombre ya está» o «La familia está completa». Si un intento anterior quedó sin respuesta, se lee «Puede que ya estés. Busca tu nombre.», con el botón «Elegir perfil». **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-28).** |
| Yo | Título «Yo»: campo «Tu nombre», dibujos bajo «Tu dibujo» y «Guardar» (confirma «Guardado»; errores «Ese nombre ya está» y «Ese nombre no vale»), «Cambiar PIN», el interruptor «Menos movimiento», «Administrar el clan» solo para quien lleva el clan y «Salir». **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-29).** Para el lector de pantalla los dibujos se llaman «Dibujo 1» a «Dibujo 8», de forma provisional (UXQ-36). |
| Otra familia | Botón en «Elegir perfil». Diálogo «¿Entrar con otra familia?» con «Sí» y «No»; «No» enfocado. «Atrás» del navegador cierra antes el diálogo. **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-30).** |
| Clan (administración) | Título: el nombre guardado del Clan. «Cambiar nombre» (campo «Nombre del clan», «Guardar») y «Crear familia» (campo «Nombre de la familia», «Crear»). Errores: «Ese nombre no vale» y «Esa familia ya está». Cada Familia es una tarjeta con su nombre, «Código activo», «Emitir código» o «Emitir otro», «Anular» y «Cerrar sesiones»; tocar el nombre despliega sus Miembros, con «Miembro», «Administrador de Familia» o «Administrador del Clan» y el botón «Hacer administrador» o «Quitar administrador» (la fila de quien lleva el clan no tiene botón). Lo hecho se confirma con «Hecho», también si ya estaba hecho (`state_changed`), y las listas se vuelven a leer. **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-31).** |
| Confirmaciones de administración | Con pregunta, dos botones y «No» enfocado. «Anular»: «¿Anular el código? Ya no servirá para entrar. Quien está dentro sigue hasta salir. Para echar a todos, usa «Cerrar sesiones».», «Anular» y «No». «Emitir otro»: «¿Emitir otro código? El anterior deja de valer.», «Emitir otro» y «No». «Cerrar sesiones»: «¿Cerrar las sesiones de esta familia?», «Cerrar» y «No». «Quitar administrador»: «¿Quitar a {nombre} como administrador?», «Quitar» y «No». En la Familia propia se añade una frase: «Anular», «Es tu familia. Saca un código nuevo antes de salir.»; «Emitir otro», «Es tu familia. Apunta el código nuevo: lo necesitarás para volver a entrar.»; «Cerrar sesiones», «Es tu familia. Tú también saldrás.». Crear una Familia, emitir su primer código, nombrar un administrador y cambiar el nombre del Clan no piden confirmación. Estas preguntas pasan de 6 palabras porque dicen la consecuencia. **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-32).** |
| Tras retirar a un Miembro | Al Administrador del Clan: «¿Cambiar también el código?», con «Anular y emitir otro» y «Ahora no». Al Administrador de Familia: «Avisa a quien lleva el clan» |
| Miembros retirados | Lista en Clan (administración): avatar, nombre, Familia, fecha y «Código sin cambiar» si no se ha anulado desde entonces. No muestra sus Carogotchis. Única acción: «Reactivar», con confirmación; al terminar se ve un PIN temporal una sola vez. Familia llena: «No caben más en la familia». Nombre ya en uso: «Ese nombre ya está. Pon otro.» ([AD-20](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-20--retirada-reversible-y-congelación)) |
| Restablecer PIN de un administrador | Solo el Administrador del Clan. Un Administrador de Familia no puede restablecer, renombrar ni retirar a otro administrador: en su ficha no hay esas acciones y se lee «Lo restablece quien lleva el clan» ([AD-11](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-11--autorización-en-un-solo-sitio-y-denegada-por-defecto)) |
| Sheet «Todos» | Título «Mis Carogotchis» y «Cerrar». Grupos, en este orden: «En casa (2 de 3)», «Descansando» y «Huevos esperando»; los dos últimos no se pintan si están vacíos. Cada fila: miniatura ×2, nombre o «Huevo» y un botón. En casa: «A descansar». En un Huevo o una cría se ve desactivado y al tocarlo dice «Solo descansan los adultos». Descansando: insignia «Z» y «A casa». Huevos esperando: el huevo de su Especie (sin decir cuál), «Por tu racha» o «Por crecer» (sin línea si la web no conoce el motivo) y «Traer a casa», del más antiguo al más nuevo. Tras cada acción el sheet sigue abierto y los grupos se actualizan con lo que confirma el servidor |
| Mandar a descansar | Solo adultos, y siempre queda en casa al menos uno que no sea Huevo. «A descansar» abre el diálogo «¿{nombre} se va a descansar? No habrá que cuidarlo. Nadie podrá visitarlo.», con «A descansar» y «No», este enfocado. Al confirmar el servidor: `toast` «{nombre} está descansando». Si era el único adulto o cría en casa, el botón se ve activo y es el servidor quien lo rechaza: «Tiene que quedar uno en casa». «A casa» no pregunta: `toast` «{nombre} ya está en casa»; con la casa llena, «No caben más en casa». El texto del diálogo pasa de 6 palabras porque dice la consecuencia |
| Traer un Huevo a casa | «Traer a casa», sin preguntar. Confirmado, el huevo pasa a «En casa» y sale `toast` «El huevo ya está en casa». Con la casa llena: si se puede mandar a alguno a descansar (hay un adulto en casa y al menos dos en casa que no son Huevo), «No caben más en casa. Manda uno a descansar.»; si no, «No caben más en casa. Espera a que crezcan.». El Huevo sigue esperando y no caduca |
| Premio «¡Huevo nuevo!» | Aparece cuando el servidor confirma una acción que concede un Huevo (el primer cuidado del día que completa la racha, o crecer), después de su animación y, al crecer, después de «¡{nombre} ha crecido!» y «¡Vale!». Pantalla completa: título, el huevo, debajo «Por tu racha» (`streak`) o «Por crecer» (`evolve`), sin línea si la web no conoce el motivo, «Ver huevo» y «Luego». «Ver huevo» lo trae a casa y vuelve a Casa con ese huevo elegido. Con la casa llena, en lugar de «Ver huevo» se ven el aviso que toque de «Traer un Huevo a casa» y «Mis Carogotchis», que va a Casa y abre el sheet «Todos». «Luego» y «Atrás» cierran y el Huevo queda esperando. Si la casa se llena desde otro dispositivo antes de tocar «Ver huevo», la pantalla pasa a su versión de casa llena. Los `toast` de Objetos ganados salen después de cerrarla |
| Línea de racha | Solo en «Mío», bajo el contador: «Días seguidos: {n}» y «Huevo nuevo a los {n}». El siguiente número es 3 hasta el primer Huevo por racha, que se gana una sola vez; después 7, 14, 21… Una racha cortada se ve como «Días seguidos: 0», sin más: nunca en rojo, sin aviso, sin lo que había antes y sin cuenta atrás |
| Ficha de especie | Sheet titulado con el nombre de la Especie y «Cerrar»: huevo, cría y adulto, cada uno con «Huevo», «Cría» y «Adulto», la rareza y «Tienes {n}», que cuenta los nacidos de esa Especie, en casa o descansando. En «Familia» añade «Quién la tiene», con avatar y nombre de cada uno; si yo no la tengo, en lugar de «Tienes {n}» se lee «Aún no la has descubierto» |
| «¡Nueva especie!» | Si la eclosión es de una Especie que no tenía, tras «Listo» y la animación se ve a pantalla completa «¡Nueva especie!», la cría, su nombre de Especie, la rareza, «Ver en el Carodex» y «¡Vale!». «Ver en el Carodex» abre «Mío» con esa ficha a la vista; «¡Vale!» y «Atrás» van a Casa. El `toast` «¡Hola, {nombre}!» y los de Objetos salen después |
| Poner en la pantalla de inicio (E09) | Fila de «Yo», antes de «Salir». En Android y ordenador: el texto «Poner en la pantalla de inicio» y el botón «Instalar», que abre el diálogo del navegador; queda hundido hasta que la persona responde. En iPhone y iPad la fila entera es el botón «Poner en la pantalla de inicio» y abre la hoja de pasos. No se pinta si el navegador no admite instalar o el juego ya está instalado, salvo en Safari de iOS, donde no se puede saber y la fila sigue. No habla con el servidor: funciona también sin conexión y no se registra nada |
| Hoja «Ponlo en tu pantalla» (E09) | Solo iPhone y iPad. Lista ordenada: «1. Toca Compartir (si no lo ves, toca antes “…”)», con el icono [`install-share`](./DESIGN.md#instalación-e09); «2. Elige “Añadir a pantalla de inicio”», con `install-add`; y «3. Toca “Añadir”». Debajo, «Mejor en tu propio móvil o tableta» y «Entendido». «Entendido», Esc y «Atrás» la cierran sin hacer nada más; no dice que ya esté instalado, porque la web no lo sabe |
| Tarjeta para instalar (E09) | En Casa, debajo de las teclas y nunca encima de ellas: «Pon el juego en tu pantalla», «Ver cómo» y «Ahora no». Sale cuando el juego se ha abierto en dos días distintos en este dispositivo, se puede instalar y la tarjeta no se ha visto. «Ver cómo» hace lo mismo que «Yo» (diálogo del navegador o hoja de pasos); «Ahora no» la quita. No vuelve tras «Ver cómo», «Ahora no» o salir de Casa con la tarjeta a la vista; cerrar o recargar no cuenta como salir. Los días y la marca viven solo en el dispositivo |
| Después de instalar (E09) | Con la señal del navegador de que ya está instalado, `toast` «¡Listo! Ya está en tu pantalla», en la pantalla que esté a la vista (Yo o Casa), y desaparecen la fila y la tarjeta. En iPhone y iPad no hay señal ni `toast`: el icono aparece en la pantalla de inicio y, al abrirlo, se entra otra vez con el Código de Familia, el perfil y el PIN |
| Actualización al volver (E09) | Sin aviso, botón ni número de versión. La web busca una versión nueva cada vez que la página vuelve a verse y se recarga sola la siguiente vez que vuelve a verse estando en Casa, sin ninguna acción ni entrada con PIN en curso. Nunca a mitad de un comando |
| Franja «Necesitan ayuda» (E06) | Encabezado «Necesitan ayuda» y una lista de 20 como mucho, en el orden del servidor: primero los enfermos y, en cada grupo, por nombre del Carogotchi. Solo Carogotchis de otros Miembros, de cualquier Familia. Cada [tarjeta](./DESIGN.md#components) es un botón: miniatura ×2 con la insignia de enfermo o de triste (aunque esté dormido), nombre y «de {dueño}». Tocarla abre la Visita. Vacía, «¡Todos están bien!» sin botón |
| Listas de Familias (E06) | Debajo de la franja, encabezado «Familias»: la propia primero y desplegada; las demás por nombre y plegadas. Tocar una Familia enseña sus Miembros (avatar y nombre), por nombre; tocar un Miembro, sus Carogotchis de casa. Los Miembros empiezan plegados. Lo desplegado se guarda en memoria. Cada Carogotchi: miniatura ×2, insignia y nombre o «Huevo». Ajeno: abre la Visita. Propio: va a Casa con él elegido. Una Familia sin mascotas enseña sus avatares y «Aún sin Carogotchi»; un Miembro sin ninguno, en una Familia que sí tiene, lo mismo al desplegarlo |
| Cabecera y escena de la Visita (E06) | «Atrás», avatar del dueño, nombre del Carogotchi (o «Huevo») en `title` y «de {dueño} – {Familia}». Debajo, `pet-screen` con la escena de su estado, como en Casa, dentro de la carcasa. Sin medidores ni teclas de cuidado (INV-7). Tocar la mascota hace lo mismo que en Casa: no llama al servidor ni cambia nada |
| Sección «Ayudar» (E06) | Encabezado «Ayudar», fila «Ayudas de hoy» con 3 cuadritos y los botones «Dar comida», «Limpiar» y «Animar». Un toque envía, sin pregunta. La disponibilidad la da el servidor: la que no se puede se ve desactivada pero tocable, no envía nada y dice su motivo («No tiene hambre», «Ya está limpio», «Ya está contento» o «Está dormido»). A un enfermo despierto se le puede ayudar aunque el medidor esté lleno. Un familiar no duerme, despierta ni cura. En un Huevo no hay sección |
| Resultado de una Ayuda (E06) | Solo tras confirmar el servidor, con la animación de [E03](#animaciones-de-la-mascota-e03): «Dar comida», `eat` y `crumbs`, «{nombre} ha comido»; «Limpiar», `happy` y `bubbles`, «{nombre} está más limpio»; «Animar», `happy` y `sparkle`, «{nombre} se anima». Si esa Ayuda cura, `happy` y `bandage` y solo «¡{nombre} ya está bien!». Bajan los cuadritos |
| Fila «Regalo» y «Emote» (E06) | Dos botones, cada uno con sus cuadritos: 1 en «Regalo» y 5 en «Emote». En un Huevo solo está «Emote». «Regalo» abre «Elige un regalo» también con un dormido |
| Hoja «Elige un regalo» (E06) | `sheet` con título y «Cerrar». Una fila por Objeto de la Mochila de quien visita, con icono, nombre y cantidad, en el orden de la Mochila. Los que no se pueden regalar ahora siguen a la vista, desactivados pero tocables, con su motivo escrito debajo y también en `toast`: comida, «Está dormido» o, si Comida tiene 5 segmentos (también estando malito), «No tiene hambre»; medicina, si no está malito, «Está sano». Los juguetes siempre se pueden. Sin Objetos, «No tienes nada que regalar» |
| Confirmar el Regalo (E06) | Elegir un Objeto abre un diálogo sobre la hoja con la pregunta «¿Regalar {la baya} a {nombre}?», según [la tabla](#regalar-un-objeto-e06), «Regalar» y «No», este enfocado. «No», Esc y «Atrás» vuelven a la hoja. «Regalar» queda hundido y «No» desactivado hasta la respuesta. Confirmado, se cierran los dos, `toast` «Regalo enviado» y animación: comida, `eat` y `crumbs`; medicina, `happy` y `bandage` y un segundo `toast`, «¡{nombre} ya está bien!»; juguete, la capa [`gift`](./DESIGN.md#capas-de-efecto) 2 s, sin cambiar al Carogotchi |
| Regalar un Objeto desde la Mochila (E06) | «Regalar» en la ficha no envía ni gasta nada: en la misma hoja, debajo, aparecen «Visita a alguien para regalar» y el botón «Ir al Clan», que cierra la hoja y abre la pestaña Clan |
| Medidor de Amistad (E07) | En la Visita de una cría o un adulto, tarjeta «Amistad» con 5 [corazones](./DESIGN.md#amistad-y-cita-e07): llenos tantos como el nivel y los demás solo con contorno. Enseña una sola Amistad: la mejor entre el visitado y mis Carogotchis de casa (más puntos; a igualdad, el primero de la lista), sin decir de cuál es. Sin ninguno, o sin Citas todavía, los 5 vacíos. Entre Familias distintas termina en el icono de huevo y debajo, «Faltan citas para el huevo», también con los 5 llenos; en la misma Familia, sin icono y «Los huevos de amistad nacen entre familias distintas». Sin puntos, cifras ni cuenta atrás. No se toca. Los corazones se calculan al leer y la web no los calcula. En un Huevo no hay tarjeta |
| Botón «Cita» (E07) | Entre «Regalo» y «Emote», con un cuadrito. Disponible, abre la hoja. Agotado, sigue visible con la luna y «Mañana» y al tocarlo dice «Vuelve mañana». Con el visitado dormido se ve no disponible pero tocable y dice «Está dormido»; la luna manda. Con el visitado triste o malito funciona igual y no se dice nada de puntos. En un Huevo no hay botón. No depende de mis Carogotchis: si ninguno puede ir, lo explica la hoja |
| Hoja «¿Quién va a la cita?» (E07) | `sheet` con título y «Cerrar». Mis Carogotchis de casa, Huevos incluidos, en el orden de la tira. Cada fila es un botón: miniatura ×2 quieta, nombre o «Huevo» y sus 5 corazones con el visitado (un Huevo no lleva corazones). Los no disponibles se ven desactivados pero tocables, con su motivo debajo y en `toast`: «Es un huevo», «Está dormido» o «Está malito», en ese orden si hay más de uno. Uno triste puede ir. Si ninguno puede, encima de la lista, «Ahora no puede ir ninguno». Sin ninguno en casa, «Aún sin Carogotchi» y «Cerrar». Se abre también con un solo Carogotchi |
| Confirmar la Cita (E07) | Elegir abre un diálogo sobre la hoja, «¿{mío} queda con {visitado}?», con «¡A la cita!» y «No», este enfocado. «No», Esc y «Atrás» vuelven a la hoja. «¡A la cita!» queda hundido y «No» desactivado hasta la respuesta. Confirmada, se cierran los dos y se abre la escena. Un Huevo visitado se llama «Huevo» y no admite Cita |
| Escena de Cita (E07) | [Pantalla completa](./DESIGN.md#amistad-y-cita-e07), solo tras confirmar el servidor: título «¡Cita!», los dos Carogotchis en `happy` en el mismo `pet-screen`, fila de 5 corazones con el nivel de esta pareja (no la mejor), «{mío} y {visitado} son más amigos», «¡Ya tienen {n} corazones!» solo si sube de corazón (con 1, «¡Ya tienen 1 corazón!») y «¡Vale!». Los corazones de la fila se llenan uno a uno, uno cada 400 ms, 2 s en total como máximo. Sin subir de corazón, el texto es el mismo, también con los 5 vacíos. No se cierra sola; «¡Vale!», Esc y «Atrás» la cierran, y «¡Vale!» se puede tocar desde el principio. Vuelve a la Visita, ya releída, con los cuadritos gastados |
| ¡Huevo de amistad! (E07) | Si la respuesta trae huevo, se abre al cerrar la escena. Es la pantalla del «Premio «¡Huevo nuevo!»» con el título «¡Huevo de amistad!», el huevo de su Especie, sin línea de motivo, «Ver huevo» y «Luego». «Ver huevo» lo trae a casa y lo enseña en Casa; «Luego» y «Atrás» vuelven a la Visita y el huevo queda en «Huevos esperando». Con la casa llena, en lugar de «Ver huevo», «Mis Carogotchis» y el aviso: «No caben más en casa. Manda uno a descansar.» solo si un descanso es posible; si no, «No caben más en casa. Espera a que crezcan.» |
| Quién ve la Cita (E07) | Quien queda ve al momento la escena, los corazones y, si toca, su huevo. El otro dueño no recibe aviso en directo: ve su Carogotchi más alegre al refrescar, los corazones en sus Visitas, su huevo en «Huevos esperando» y, con E08, la Cita en «Mientras no estabas» |

### Animaciones de la mascota (E03)

Una animación de acción se ve una vez, dura 2 s como máximo y empieza solo cuando el servidor confirma (INV-10). Después vuelve la del estado. Durante ella, el fondo y las capas de estado son ya los del estado resultante. Una acción nueva sustituye a la que esté en curso y dos iguales seguidas la empiezan de nuevo. No bloquea la navegación.

| Qué pasa | Animación | Capa de acción | Duración | `toast` con movimiento reducido |
|---|---|---|---|---|
| Comer (`feed`) | `eat` 2 veces | `crumbs` | 1600 ms | «Ha comido» |
| Baño (`clean`) | `happy` 2 veces | `bubbles` | 1200 ms | «Está limpio» |
| Jugar (`play`) | `happy` 2 veces | `sparkle` | 1200 ms | «Ha jugado» |
| Curar (`heal`) | `happy` 2 veces | `bandage` | 1200 ms | «¡Ya está bien!» |
| Curar dormido | Sigue `sleep` | `bandage` | 1200 ms | «¡Ya está bien!» |
| Calor (`warm`) | `wobble` una vez, sin pausa | – | 800 ms | «Más calentito» |
| Dormir y «Arriba» | Ninguna: cambia la escena | – | – | «A dormir» al dormir y «¡Arriba!» al despertar |
| Eclosión | `hatch` y después `idle` de la cría | La grieta va en la propia hoja | 1200 ms | – |
| Evolución | Cría `idle` quieta, chispas y adulto `idle` quieto | `sparkle` | 2000 ms | – |
| Tocar estando bien | `happy` una vez | – | 600 ms | – |

Con movimiento reducido, cada acción aceptada se dice además con su `toast`, el de la última columna.

### Efecto de los Objetos (E04)

Un Objeto mejora el cuidado y se gasta; lo básico sigue gratis. **La disponibilidad de una acción no depende del Objeto:** «Jugar» con cualquier juguete no se puede exactamente cuando no se puede jugar sin nada, «Está cansado» incluido (la peonza también). El Objeto solo cambia el efecto.

La ficha dice para qué sirve con el icono del medidor, su nombre y «+n», el valor del efecto entre 1440 redondeado hacia arriba, con la cifra en Atkinson Hyperlegible negrita. Una medicina muestra el icono `key-heal` y «Cura». El coste de Energía no se muestra.

| Objeto | Tecla | Para qué sirve | Pregunta al usarlo desde la Mochila |
|---|---|---|---|
| Baya | Comer | «Comida +3» | «¿Usar la baya con {nombre}?» |
| Galleta | Comer | «Comida +2» y «Alegría +1» | «¿Usar la galleta con {nombre}?» |
| Sopa | Comer | «Comida +5» | «¿Usar la sopa con {nombre}?» |
| Pelota | Jugar | «Alegría +3» | «¿Usar la pelota con {nombre}?» |
| Peonza | Jugar | «Alegría +2» | «¿Usar la peonza con {nombre}?» |
| Cometa | Jugar | «Alegría +5» | «¿Usar la cometa con {nombre}?» |
| Tirita | Curar | «Cura» | «¿Usar la tirita con {nombre}?» |
| Jarabe | Curar | «Cura» | «¿Usar el jarabe con {nombre}?» |
| Infusión | Curar | «Cura» | «¿Usar la infusión con {nombre}?» |

El artículo sale del nombre con artículo del Objeto: «una» pasa a «la» y «un» a «el».

### Regalar un Objeto (E06)

| Objeto | A quién se le puede regalar | Pregunta |
|---|---|---|
| Baya | Cría o adulto despierto, con sitio en Comida | «¿Regalar la baya a {nombre}?» |
| Galleta | Cría o adulto despierto, con sitio en Comida | «¿Regalar la galleta a {nombre}?» |
| Sopa | Cría o adulto despierto, con sitio en Comida | «¿Regalar la sopa a {nombre}?» |
| Pelota | Cría o adulto | «¿Regalar la pelota a {nombre}?» |
| Peonza | Cría o adulto | «¿Regalar la peonza a {nombre}?» |
| Cometa | Cría o adulto | «¿Regalar la cometa a {nombre}?» |
| Tirita | Cría o adulto enfermo | «¿Regalar la tirita a {nombre}?» |
| Jarabe | Cría o adulto enfermo | «¿Regalar el jarabe a {nombre}?» |
| Infusión | Cría o adulto enfermo | «¿Regalar la infusión a {nombre}?» |

La comida y la medicina se aplican al momento; los juguetes van a la Mochila de su dueño.

### Mientras no estabas

El social es asíncrono, así que el regreso es un momento propio.

1. Al entrar, si hay hechos sobre mis Carogotchis desde la última vez que los vi, aparece una pantalla antes de Casa.
2. Orden: huevo de amistad o eclosión (a pantalla completa, uno a uno), luego una fila por persona: avatar, iconos de lo que hizo y cantidad («Sara: 2 ayudas, 1 regalo, ❤»), y al final cómo están ahora mis Carogotchis.
3. Máximo 5 filas y «Ver todo en el Muro».
4. Cada fila permite «Responder» con un Emote (cuenta para su Límite diario).
5. «¡Vale!» cierra y marca como visto para el Miembro en todos sus dispositivos. Si se cierra la aplicación antes, vuelve a salir.
6. Tras cerrar, Casa muestra los efectos: el regalo en la escena durante esa sesión y la insignia en las mascotas visitadas.

El autor de una Interacción ve su resultado al momento. El dueño lo ve aquí; en la Cita, ve reproducida la escena con los dos Carogotchis. [ASSUMPTION: A-UX-8]
**E07:** si «Mientras no estabas» (E08) se construye antes que E07, cada Cita recibida se ve como una imagen fija; E07 conecta después la escena animada y el icono [`date`](./DESIGN.md#amistad-y-cita-e07) del Muro. El huevo de quien hace la Cita puede volver a salirle aquí mientras siga esperando.

## State Patterns

| Estado | Superficie | Tratamiento |
|---|---|---|
| Bien | Mascota | `idle`, cielo despejado y sol E02: dibujo provisional, cielo `sky`, sin insignia. **E03:** `idle`, fondo `sky-day`, sin capas ni insignia |
| Triste | Mascota | `sad`, nube con lluvia e insignia de gota; la tecla que hace falta parpadea dos veces y queda marcada E02: dibujo provisional, cielo `mist` y `badge-sad`; sin lluvia hasta E03. **E03:** `sad`, fondo `sky-rain`, capa `rain` y `badge-sad` |
| Enfermo | Mascota | `ill`, manta, termómetro, `badge-sick`; Curar resaltada. Nunca hay muerte ni plazo (INV-5) E02: dibujo provisional, cielo `paper` y `badge-sick`; sin manta hasta E03. **E03:** `ill` (boca abierta y vaivén), fondo `sky-day`, capas `blanket` y `thermometer` y `badge-sick`. Gana a triste |
| Dormido | Mascota | `sleep`, escena de noche, «Z»; la tecla dice «Arriba» E02: dibujo provisional, `pet-screen-night` y `badge-sleep`; tiene prioridad sobre triste y enfermo, y si está enfermo «Curar» sigue resaltada. **E03:** `sleep`, fondo `sky-night`, capa `zzz` y `badge-sleep`. Gana a enfermo y a triste: si además está enfermo no se pintan manta ni termómetro y «Curar» sigue resaltada |
| Carga inicial | Todas | Huevo que se mece y «Un momento…»; a los 10 s, «Reintentar» |
| Carga parcial | Listas | Cajas `mist` con la forma final, sin destellos |
| Sin Carogotchi | Casa | Huevo en un nido y «Adoptar mi huevo» E02: el huevo del [Arte provisional](./DESIGN.md#arte-provisional-de-e02) sobre el nido; sin medidores ni teclas. En curso, «Un momento…»; si falla, «No ha podido ser» y «Reintentar», y el huevo sigue en el nido. **E03:** fondo `sky-day`, el huevo de Musguín quieto y delante la capa `nest` |
| Huevo | Casa | El huevo, `badge-egg`, medidor «Calor» y la tecla «Calor». Nunca triste ni enfermo. **E03:** `wobble` con 1 s de pausa, fondo `sky-day`, sin capas |
| Huevo listo para nacer | Casa | Medidor «Calor» lleno, botón principal «¡Va a nacer!» y «Calor» desactivada («Ya está calentito»). **E03:** `wobble` y, encima, el primer fotograma de `crack`, quieto |
| Eclosión en curso | Eclosión | «Un momento…», sin animación hasta la confirmación. **E03:** el huevo quieto; `hatch` empieza al confirmar |
| Evolución lista | Casa | Botón principal «¡Está creciendo!» sobre los medidores; el resto funciona igual. **E03:** la escena sigue la de su estado; evoluciona solo tras confirmar |
| Acción no disponible | Teclas | Desactivada pero tocable; `toast` con el motivo ([Component Patterns](#component-patterns), «Teclas de cuidado»). No envía nada |
| Acción en curso | Teclas y botones | Hundida, sin segundo envío, hasta la respuesta |
| Otro dispositivo actuó antes (`state_changed`) | Casa | La web vuelve a leer y dice una frase según `details.reason`: el motivo de la tecla si es uno de «Teclas de cuidado»; `awake`, «Ya está despierto»; `not_egg`, «¡Ya ha nacido!»; `not_baby`, «¡Ya ha crecido!»; `egg` o `not_ready`, «Ha cambiado. Mira otra vez». **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-51).** |
| `conflict` | Casa | «No ha podido ser» y «Reintentar», que repite el mismo comando (mismo `commandId`). Igual si se pierde la respuesta **E06:** en la Visita, igual para Ayuda, Regalo y Emote |
| Adopción ya hecha en otro dispositivo | Casa | `already_adopted`: se lee el Huevo y se muestra, con «Ya tienes tu huevo» |
| Tope del día (`daily_limit_reached`) | Casa y Cambiar nombre | `toast` «Por hoy ya está. Vuelve mañana»; las teclas se quedan como están y no se guarda nada. **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-61).** |
| Métricas sin semanas cerradas | Cómo va el clan | «Aún no hay semanas cerradas», sin «Anterior» ni «Siguiente» |
| Mochila vacía | Mochila | «¡Juega y gana cosas!» y botón a Casa **E04:** solo con la lista leída y ningún Objeto: el texto centrado y el botón principal «Ir a Casa», sin casillas vacías |
| Objeto ganado | Casa y Mochila | `toast` «¡Has ganado {Objeto con artículo}!», dos seguidos si son dos, y punto de regalo en la pestaña Mochila hasta abrirla ([Component Patterns](#component-patterns), «Ganar un Objeto») |
| Objeto ya gastado en otro dispositivo (`state_changed` `no_item`) | Casa y Mochila | `toast` «Ya no te queda»; no se hace el cuidado, se cierran la hoja, la ficha o el diálogo y la lista se vuelve a leer |
| Uso de un Objeto no disponible | Ficha de un Objeto | `toast` con el motivo, sin enviar ni gastar nada. Comida: «No tiene hambre» o «Está dormido». Juguete: «No quiere jugar más», «Está cansado», «Está malito. ¡Cúralo!» o «Está dormido». Medicina: «Está sano». Si el servidor lo rechaza porque otro dispositivo actuó antes, se vuelve a leer y se dice como en «Otro dispositivo actuó antes»; el Objeto no se gasta. Con el tope del día, «Por hoy ya está. Vuelve mañana» |
| Sin Carogotchi o con Huevo | Ficha de un Objeto | La Mochila y la ficha se ven igual; «Usar» dice «Todavía no puede usarlo» y no envía nada |
| Cargando la Mochila | Mochila | La primera vez, cajas `mist` con la forma de las casillas y «Un momento…» para el lector; a los 10 s, «Reintentar». Con una lista ya leída, se ve esa mientras se refresca, sin indicador |
| La Mochila no carga | Mochila | Sin lista previa, «No ha podido ser» y «Reintentar», sin el texto de Mochila vacía. Con lista previa, se queda la que había. Sin red, además, la banda «No hay conexión» y «Usar» desactivado |
| Error al usar un Objeto (red o `conflict`) | Casa y Mochila | Se cierran la hoja o el diálogo, «No ha podido ser» y «Reintentar», que repite el mismo comando: nunca gasta dos unidades |
| Muro vacío | Muro | «Aún no ha pasado nada» y botón «Visitar» |
| Carodex inicial | Carodex | 8 siluetas y contador «0 de 8» **E05:** «0 de 8», «Días seguidos: 0», «Huevo nuevo a los 3» y las 8 fichas por descubrir con su rareza. Sin texto de vacío ni botón |
| Familia sin descubrimientos | Carodex «Familia» | «0 de 8», 8 fichas por descubrir y «Aún no ha nacido ninguno» |
| Ficha por descubrir tocada | Carodex | `toast` «Aún no la has descubierto»; en «Familia», si nadie la tiene, «Aún no la tiene nadie» |
| Cargando el Carodex | Carodex | La primera vez, cajas `mist` con la forma de contador y fichas y «Un momento…» para el lector; a los 10 s, «Reintentar». Vale para cada segmento. Con datos ya leídos, se ven mientras se refresca |
| El Carodex no carga | Carodex | Sin datos previos, «No ha podido ser» y «Reintentar», sin contador ni fichas vacías. Con datos previos, se quedan. Sin red, además, la banda «No hay conexión» |
| Cargando Mis Carogotchis | Casa y sheet «Todos» | En la carga inicial, como en «Carga inicial». Si el sheet aún no tiene lista, cajas `mist` con la forma de las filas y «Un momento…»; a los 10 s, «Reintentar» |
| Mis Carogotchis no carga | Casa y sheet «Todos» | «No ha podido ser» y «Reintentar». Con una lista ya leída, se queda la que había. Sin red, además, la banda y las acciones desactivadas |
| Descansando | Casa | Solo se ve si otro dispositivo mandó a descansar al que se mostraba: la escena queda como estaba al empezar el descanso, con la insignia «Z», y las teclas se ven no disponibles; al tocarlas, «Está descansando». Se puede elegir otro en la tira |
| Descansando | Sheet «Todos» | Fila en «Descansando» con la miniatura quieta, la insignia «Z» y «A casa». Para los demás Miembros no existe: no sale en listas ni Visitas |
| Descansar o volver rechazado (`state_changed`) | Sheet «Todos» | La lista se vuelve a leer y un `toast` dice: `not_adult`, «Solo descansan los adultos»; `resting`, «Está descansando»; `last_at_home`, «Tiene que quedar uno en casa»; `not_resting`, «Ya está en casa»; `home_full`, «No caben más en casa» |
| Casa llena al traer un Huevo (`home_full`) | Premio y sheet «Todos» | Con un adulto en casa y al menos dos en casa que no son Huevo, «No caben más en casa. Manda uno a descansar.»; si no, «No caben más en casa. Espera a que crezcan.» |
| Huevo esperando | Sheet «Todos» | Fila en «Huevos esperando» con «Traer a casa». Sin reloj, sin caducidad y sin aviso insistente |
| Huevo ya traído desde otro dispositivo (`already_claimed`) | Premio y sheet «Todos» | `toast` «Ya lo has traído»; la lista se vuelve a leer, el premio se cierra y se va a Casa |
| Huevo que aún espera calor | Casa | «Calor» no disponible; al tocarla, «Ya está calentito». El medidor conserva sus segmentos; sin hora ni cuenta atrás |
| Traer o descansar en curso | Sheet «Todos», diálogo y premio | El botón queda hundido y los demás desactivados hasta la respuesta; a los 10 s, o si falla (red o `conflict`), «No ha podido ser» y «Reintentar», que repite el mismo comando |
| Especie sin hoja o sin E03 | Carodex, tira, sheet y premio | Se pinta con la hoja de reserva `unknown` o el [arte provisional](./DESIGN.md#arte-provisional-de-e02); nombre, rareza y botones, igual |
| Nadie necesita ayuda | Clan | «¡Todos están bien!» **E06:** en la franja, debajo de su encabezado; las listas de Familias siguen |
| Familia sin mascotas | Clan | Avatares y «Aún sin Carogotchi» **E06:** al desplegarla; los avatares no abren nada |
| Sin conexión | Todas | Banda «No hay conexión» con el icono de píxel de señal tachada ([provisional](./DESIGN.md)), para que se entienda sin leer; acciones desactivadas con el estilo desactivado de [DESIGN.md](./DESIGN.md#components), sin atenuar la pantalla; reintento automático. La banda no desplaza el teclado de PIN: la pantalla ocupa el alto que queda y el teclado va fijo abajo (salvo en una ventana de menos de 480 px de alto, ver [Teclado de PIN](#component-patterns)) |
| Error al actuar | Teclas, Interacciones | La tecla se levanta, `toast` «No ha podido ser» y «Reintentar». Nunca se finge el éxito |
| El estado cambió | Cualquiera | Si otro actuó antes (Objeto ya usado, ya curado): refrescar y explicar en una frase («¡Ya está curado!») **E06:** si la Visita mostraba enfermo y llega `state_changed`, se vuelve a leer y, si ya está sano, se cierra lo abierto y se dice «¡Ya está curado!» |
| Límite agotado | Visita | Ver [Interacciones](#component-patterns). **E06:** el detalle está en las tres filas siguientes. Si el servidor responde `daily_limit_reached` (se gastó en otro dispositivo), `toast` «Vuelve mañana», se cierran hoja y diálogo, no se gasta nada y la Visita se vuelve a leer |
| Ayudas agotadas (E06) | Visita | Los 3 cuadritos vacíos y los tres botones a la vista con la luna y «Mañana»; al tocarlos, «Vuelve mañana» |
| Regalo agotado (E06) | Visita | «Regalo» con la luna y «Mañana»; al tocarlo, «Vuelve mañana», sin abrir la hoja |
| Emotes agotados (E06) | Visita | «Emote» con la luna y «Mañana»; al tocarlo, «Vuelve mañana», sin abrir la hoja |
| Visita de un Huevo (E06) | Visita | «Huevo», «de {dueño} – {Familia}», su escena y solo «Emote»: ni «Ayudar» ni «Regalo». Si el servidor responde `egg`, «Es un huevo» y se vuelve a leer |
| Carogotchi dormido (E06) | Visita | Escena de noche. Las Ayudas y la comida dicen «Está dormido»; juguetes, medicina (si está malito) y Emotes se pueden |
| Ayuda rechazada (E06) | Visita | `state_changed`: `not_needed`, «No tiene hambre», «Ya está limpio» o «Ya está contento» según el botón; `asleep`, «Está dormido»; `egg`, «Es un huevo». No gasta nada; se vuelve a leer |
| Regalo rechazado (E06) | Visita | `state_changed`: `not_needed`, «No tiene hambre»; `asleep`, «Está dormido»; `egg`, «Es un huevo»; `not_sick`, «Está sano» (o «¡Ya está curado!» si la pantalla lo mostraba enfermo). No gasta nada; se cierran hoja y diálogo y se vuelve a leer |
| Sin Objetos para regalar (E06) | Hoja «Elige un regalo» | «No tienes nada que regalar» y «Cerrar» |
| Objeto ya gastado al regalar (`no_item`, E06) | Visita | `toast` «Ya no te queda»; se cierran hoja y diálogo y la Mochila se vuelve a leer |
| Cargando la Mochila para regalar (E06) | Hoja «Elige un regalo» | Cajas `mist` con la forma de las filas y «Un momento…»; a los 10 s, o si falla, «No ha podido ser» y «Reintentar», sin el texto de sin Objetos |
| Ya no se ve (`not_found`, E06) | Visita | El dueño ya no está o el Carogotchi descansa: se cierra lo abierto, se vuelve a Clan, se lee de nuevo y `toast` «Ya no está». Vale al leer, al refrescar y al actuar |
| Cargando Clan o Visita (E06) | Clan y Visita | La primera vez, cajas `mist` con la forma de las tarjetas (o de la cabecera, la escena y los botones) y «Un momento…» para el lector; a los 10 s, «Reintentar». Con datos ya leídos, se ven mientras se refresca |
| Clan o Visita no cargan (E06) | Clan y Visita | Sin datos previos, «No ha podido ser» y «Reintentar», sin listas vacías ni «¡Todos están bien!»; en la Visita, con «Atrás». Con datos previos, se quedan. Sin red, además, la banda «No hay conexión» y las Interacciones desactivadas |
| Interacción en curso o sin respuesta (E06) | Visita | El botón queda hundido y las demás Interacciones no envían; a los 10 s, o si falla, «No ha podido ser» y «Reintentar», que repite el mismo comando (mismo `commandId`): nunca gasta dos veces |
| Código no válido | Entrada | Icono «✕» y «Ese código no vale. Pide otro.» (`family_code_invalid`). No distingue inexistente de anulado (INV-2) |
| PIN erróneo | PIN | Los cuadrados se vacían, icono «✕» y «Prueba otra vez». Desde el tercer fallo seguido, si faltan 2 intentos o 1 para una espera, el mensaje es «Prueba otra vez. Te quedan 2 intentos» o «Prueba otra vez. Te queda 1 intento», según `details.attemptsLeft` de la respuesta; la web no los cuenta. Sin ese dato, solo «Prueba otra vez» ([AD-13](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-13--pin-de-4-dígitos-con-bloqueo-progresivo)) |
| PIN demasiado fácil (`pin_too_weak`) | Elegir o cambiar PIN | Al escribirlo la primera vez: los cuadrados se vacían, icono «!» y «Muy fácil. Elige otro.», y se sigue en el primer paso, sin pedir repetirlo. La web lo decide con la misma regla que el servidor; si es el servidor quien responde `pin_too_weak`, se ve lo mismo y vuelve al primer paso. No cuenta como PIN erróneo |
| Espera por fallos | PIN | Tras 5 fallos seguidos: teclado desactivado, icono «!» y «Prueba en 15 minutos». Fallos 6 a 9: «Prueba en 60 minutos». Administrador del Clan, desde 10 fallos: «Prueba en 24 horas». Al abrir la pantalla se ve el teclado normal: el mensaje de espera aparece tras un intento, sin cuenta atrás, con el tiempo que queda según la respuesta del servidor, redondeado hacia arriba: «menos de un minuto» por debajo de 60 s; minutos enteros hasta 60 incluidos («1 minuto», «60 minutos»); horas enteras por encima («2 horas», «24 horas»). Pasada la espera, el teclado se activa solo y el mensaje desaparece ([AD-13](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-13--pin-de-4-dígitos-con-bloqueo-progresivo)) |
| PIN bloqueado | PIN | Tras 10 fallos seguidos: teclado desactivado, icono «!» y «PIN bloqueado. Pide uno nuevo.» Debajo, una línea de ayuda dice quién lo restablece: «Pide ayuda a quien lleva tu familia» si es un Miembro; «Pide ayuda a quien lleva el clan» si es administrador. El bloqueo no termina solo. El Administrador del Clan no llega a este estado |
| Demasiadas peticiones (`rate_limited`) | Código de Familia, PIN | «Vas muy deprisa. Espera un minuto.» No cuenta como PIN erróneo. El teclado, o «Entrar», queda desactivado los segundos que diga la respuesta y después se activa solo |
| PIN temporal | PIN | Tras un restablecimiento, una reactivación o un alta hecha por un administrador, el PIN temporal se escribe en «Escribe tu PIN», como cualquier otro: la lista de perfiles no dice que sea temporal. Al entrar, el servidor obliga a «Elige un PIN nuevo», dos veces. No se puede saltar |
| Entrada en curso o sin respuesta | PIN | «Un momento…», con el teclado y «Atrás» desactivados. Si falla, o a los 10 s sin respuesta: «No ha podido ser», con el teclado vacío y activado, «Atrás» activo y sin «Reintentar». El servidor cuenta cada entrada como intento de PIN antes de comprobarlo, así que la web nunca la reenvía: quien quiera repetir escribe el PIN otra vez y es otro intento. Quien abandona el perfil cierra la sesión que se haya podido abrir, aunque la respuesta llegue tarde, antes de ver «Elegir perfil» |
| Elegir PIN en curso o sin respuesta | Elegir un PIN nuevo | «Un momento…». A los 10 s, o si falla («No ha podido ser»), «Reintentar», y «Atrás» vuelve a funcionar. Si la primera petición había llegado, la web continúa donde está la sesión |
| Canje sin éxito por un fallo | Código de Familia | «No ha podido ser» y «Reintentar» |
| Mensaje que detiene el teclado, o fallo | Elegir PIN, PIN | Todo mensaje sobre un PIN se desplaza a la vista al aparecer, sin transición: espera, bloqueo, límite, «No ha podido ser», «Prueba otra vez» con o sin los intentos que quedan, «Muy fácil. Elige otro.», «No son iguales» y la línea de sesión caducada. «Reintentar» se desplaza a la vista con su mensaje; «Un momento…» y «Otra vez» no desplazan la pantalla. El mensaje queda entero por encima de los cuadrados del PIN y nunca tapado por la banda «No hay conexión»: si la banda aparece, se vuelve a desplazar a la vista. Excepción: a 320×640 con el texto al 200 % y sin conexión, el bloqueo con su línea de ayuda y la línea de sesión caducada son más altos que el hueco y la persona desplaza para leerlos enteros |
| Cuatro dígitos escritos y un fallo a la vista | Elegir un PIN nuevo | Las teclas de dígitos quedan desactivadas y «Borrar» funciona |
| Casa provisional (hasta que llegue la mascota) | Casa | En la cabecera, el botón del avatar, llamado «Yo», y el nombre; debajo, «Estamos preparando el juego. Vuelve pronto.». «Salir» está en Yo. **Corrección: antes «Salir» figuraba en la cabecera. Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-35).** La sustituye Casa cuando llega la historia 2.2 de E02. |
| Sesión caducada | Cualquiera | Vuelve a PIN del mismo perfil; si el servidor dice que caducó (`details.reason` `expired`), con la línea «Ha pasado mucho tiempo. Escribe tu PIN otra vez» encima del teclado, y si se cerró por otro motivo, sin ella. La línea va en la misma tarjeta que los demás avisos, con el signo «!», y se escribe en una región viva que ya estaba en la página, para que se anuncie. Solo se ve si la sesión caducada es la del perfil al que la web devuelve: si otra pestaña del mismo navegador ha entrado, salido o probado un PIN mientras tanto, no se muestra ninguna línea hasta que esta pestaña vuelva a entrar o se recargue (las pestañas se avisan en memoria; no se guarda nada). Sigue mientras se escribe el PIN, también encima de «Un momento…», y se va con la primera respuesta; cualquier otro mensaje de PIN la sustituye, «No ha podido ser» incluido. No aparece tras recargar la página, al elegir un perfil a mano, al volver con adelante del navegador ni con una sesión cerrada; al entrar, a la pantalla de origen. El perfil se recuerda solo en memoria: tras recargar la página se llega a «Elegir perfil». Una pantalla abierta lo nota cuando vuelve a verse o vuelve la conexión, con una comprobación que no renueva la sesión. Una ventana que recupera el foco, o a la que otra avisa de un cambio, comprueba de quién es la sesión y, si es de otro perfil, pasa a mostrar ese (UXQ-37). El quinto PIN erróneo del teclado de administración es la excepción: lleva a «Elegir perfil» ([Component Patterns](#component-patterns), «Administración»). Caduca a los 90 días sin uso (365 como máximo) o, en un dispositivo compartido, a los 30 minutos sin uso ([AD-14](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-14--sesiones-opacas-y-dispositivo-compartido)) |
| Miembro retirado | Todas | Él y sus Carogotchis desaparecen de perfiles, listas, Visitas, Carodex de Familia y ranking. Sus entradas del Muro siguen, sin abrir la Visita ni ofrecer «Responder». En su dispositivo, la sesión se cierra y vuelve a Elegir perfil, donde ya no está |
| Sin permiso | Rutas de administración o datos ajenos | «Aquí no se puede pasar» y botón «Casa» (INV-1, INV-7, INV-11). Las pantallas no tienen dirección: se ve cuando el servidor responde `forbidden` a una pantalla de administración (UXQ-33) |
| Instalación no disponible (E09) | Yo y Casa | El navegador no admite instalar: ni fila ni tarjeta, sin hueco ni explicación |
| Instalación disponible (E09) | Yo y Casa | Android y ordenador: fila con «Instalar»; la tarjeta, si toca ([Component Patterns](#component-patterns), «Tarjeta para instalar») |
| Instrucciones en iPhone y iPad (E09) | Yo y Casa | La fila y «Ver cómo» abren la hoja «Ponlo en tu pantalla». En Safari la fila sigue aunque el juego ya esté instalado |
| Juego instalado (E09) | Yo y Casa | Abierto desde el icono, o recién aceptado el diálogo: ni fila ni tarjeta |
| Diálogo de instalar en curso (E09) | Yo y Casa | «Instalar» queda hundido y sin segundo envío hasta que la persona responde. Desde «Ver cómo», la tarjeta se quita al tocarlo |
| Diálogo cerrado sin instalar (E09) | Yo y Casa | Sin mensaje ni insistencia: desaparecen la fila y la tarjeta hasta que el navegador vuelva a ofrecer instalar |
| El diálogo de instalar no se abre (E09) | Yo y Casa | `toast` «No ha podido ser»; la fila y la tarjeta desaparecen hasta que el navegador vuelva a ofrecerlo. Sin «Reintentar», porque esa oferta ya no sirve |
| Abrir sin red tras haber abierto con red (E09) | Arranque | El armazón: la pantalla de [Carga inicial](#state-patterns) con la banda «No hay conexión», «No ha podido ser» y «Reintentar»; además reintenta sola y, al volver la red, sigue a la entrada o a Casa. No se ve ningún dato del juego guardado (INV-10) |
| Primera apertura sin red (E09) | Arranque | La página del navegador: todavía no hay armazón en el dispositivo. Vale también para la primera apertura de la aplicación recién instalada en iOS y si el sistema ha borrado la caché. Se acepta |
| Versión nueva (E09) | Casa | Recarga sola al volver a la aplicación, como una apertura más y sin aviso. Fuera de Casa, o con una acción o un PIN en curso, espera a la vuelta siguiente |
| Aplicación instalada sin pase (E09) | Código de Familia | Debajo del campo y antes de «Entrar», «¿No tienes el código? Pídelo a quien lleva el clan», también junto a un error del código. En iOS es siempre la primera apertura. En el navegador la línea no se ve |
| Amistad en la misma Familia (E07) | Visita y escena de Cita | Los corazones suben igual. Sin icono de huevo, con «Los huevos de amistad nacen entre familias distintas» en la tarjeta. Nunca sale «¡Huevo de amistad!» |
| Amistad completa (E07) | Visita | 5 corazones llenos. Entre Familias distintas, siguen el icono de huevo y «Faltan citas para el huevo», porque la pareja gana más huevos. «Cita» sigue disponible |
| Cita agotada (E07) | Visita | «Cita» con la luna y «Mañana»; al tocarlo, «Vuelve mañana», sin abrir la hoja. La tarjeta «Amistad» no cambia |
| Visitado dormido (E07) | Visita | «Cita» no disponible pero tocable; dice «Está dormido» y no abre la hoja |
| Visitado malito o triste (E07) | Visita | La Cita se puede; no se dice nada de puntos ni se avisa de nada |
| Visita de un Huevo (E07) | Visita | Ni tarjeta «Amistad» ni botón «Cita» |
| Mi Carogotchi no puede ir (E07) | Hoja «¿Quién va a la cita?» | Fila desactivada con «Es un huevo», «Está dormido» o «Está malito» |
| Ningún Carogotchi puede ir (E07) | Hoja «¿Quién va a la cita?» | «Ahora no puede ir ninguno» y las filas con sus motivos; sin ninguno en casa, «Aún sin Carogotchi» |
| Cita rechazada (E07) | Visita | No gasta nada y no hay escena. `state_changed` `own_unavailable`, «Elige otro»: se cierra el diálogo, la hoja sigue y se vuelve a leer. Lo mismo si mi Carogotchi ya no existe o descansa (`validation_failed`). `asleep`, «Está dormido», y `egg`, «Es un huevo»: se cierran hoja y diálogo y se relee la Visita. `daily_limit_reached`, «Vuelve mañana», igual. `not_found`, como en «Ya no se ve» |
| Cita en curso, sin respuesta o `conflict` (E07) | Diálogo de Cita | «¡A la cita!» hundido, «No» desactivado. Si falla, o a los 10 s, se cierran hoja y diálogo y la Visita muestra «No ha podido ser» y «Reintentar», que repite el mismo comando (mismo `commandId`): nunca gasta dos Citas. Sin red, «Cita» desactivado con la banda «No hay conexión» |
| Cargando para la Cita (E07) | Hoja «¿Quién va a la cita?» | Cajas `mist` con la forma de las filas y «Un momento…»; a los 10 s, o si falla, «No ha podido ser» y «Reintentar», sin textos de lista vacía |
| Huevo de amistad con casa llena (E07) | Premio | El aviso que toque y «Mis Carogotchis». El huevo espera sin caducar |
| Huevo de amistad sin pantalla (E07) | Sheet «Todos» | Si el huevo se concede sin que la respuesta lo traiga (dos Citas a la vez, o la del otro dueño), no sale pantalla: espera en «Huevos esperando» con «Traer a casa» |
| Escena de Cita con movimiento reducido (E07) | Escena de Cita | Una sola imagen fija: los dos Carogotchis, la capa de corazones quieta, los corazones ya llenos hasta su nivel y «2 de 5» (el nivel que toque) |
| Foco | Todas | `focus-ring` visible siempre que se navega con teclado |
| Acción destructiva | Anular código, retirar Miembro, restablecer PIN; además, sustituir un código, cerrar sesiones y quitar un administrador | Diálogo con la consecuencia; botón seguro enfocado por defecto. La consecuencia cabe en una frase salvo en «Anular» y en la Familia propia ([Component Patterns](#component-patterns), «Confirmaciones de administración»). **Corrección: antes solo se listaban las tres primeras y «en una frase». Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-32).** |

## Interaction Primitives

- **Tocar** es el único gesto necesario. Deslizar solo desplaza listas; nada depende de pulsación larga, arrastre o doble toque.
- Confirmación solo cuando se gasta algo o no hay vuelta atrás (Regalo, Cita, usar un Objeto, administración). Cuidar no confirma. **E04:** elegir un Objeto en la hoja de cuidado ya es confirmar; «Usar» desde la Mochila pregunta, porque allí no se ve a quién (D-E04-06).
- Animaciones de acción de 2 s como máximo; no bloquean la navegación.
- Cambiar de pestaña conserva la mascota elegida y la posición de la lista.
- **Movimiento en E02:** una animación de cuidado dura 2 s como máximo y empieza solo cuando el servidor confirma. La eclosión son 4 fotogramas de 300 ms, una sola vez; la evolución, igual ([Arte provisional](./DESIGN.md#arte-provisional-de-e02)). La tecla que hace falta parpadea dos veces y queda marcada. Nada parpadea más de 3 veces por segundo. **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-60).**
- **Movimiento en E03** (sustituye los fotogramas provisionales de E02): tiempos de las hojas de [DESIGN.md](./DESIGN.md#sprites-de-carogotchi) y duraciones de [Animaciones de la mascota](#animaciones-de-la-mascota-e03); ninguna acción pasa de 2 s ni empieza antes de que el servidor confirme. Nada parpadea más de 3 veces por segundo: las capas cambian como mucho cada 200 ms (2,5 veces por segundo), `happy` a 150 ms mueve la mascota sin encenderla ni apagarla y la evolución no tiene destellos.
- **E05:** mandar a descansar pregunta, porque dice una consecuencia; volver a casa, traer un Huevo y «Luego» no preguntan. Las pantallas «¡Huevo nuevo!» y «¡Nueva especie!» no se cierran solas. Cambiar de segmento en el Carodex conserva la posición de cada lista.
- **E06:** ayudar y enviar un Emote son un toque, sin pregunta; regalar pregunta, porque gasta un Objeto y no hay vuelta atrás. No hay texto libre ni respuesta que escribir. Los cuadritos no son botones.
- **E07:** la Cita pregunta, porque gasta el Límite del día. La escena y «¡Huevo de amistad!» no se cierran solas. Los corazones aparecen uno cada 400 ms como mucho (menos de 3 por segundo), sin destellos; en la escena nada se mueve más de 2 s: `happy` hace sus 2 repeticiones, la capa de corazones sus 4 fotogramas y la fila se llena, y después todo queda quieto.
- **Prohibido:** temporizadores en pantalla, mensajes de culpa, rachas rotas en rojo, contadores de no leídos en números grandes (solo un punto con forma de regalo), chat y compras.

## Accessibility Floor

Objetivo: WCAG 2.2 AA en texto, controles y foco.

- **Contraste:** solo los pares de [Colors](./DESIGN.md#colors). Bordes e indicadores ≥ 3:1.
- **Color nunca solo:** estado = pose + insignia + escenario; medidor = segmentos + «!»; rareza = número de estrellas + palabra; pestaña activa = fondo + subrayado.
- **Táctil:** 48 px como mínimo; teclas 64 px.
- **Teclado:** todo operable con Tab, Mayús+Tab, Intro, Espacio y Esc (cierra sheet). Pestañas y segmentos con flechas. En PIN, dígitos y Retroceso. Orden del foco igual al visual; al cerrar un sheet, el foco vuelve a su origen.
- **Lector de pantalla:** cada botón con nombre completo («Comer», «Ayudar: dar comida, quedan 2 hoy»). La pantalla de la mascota es una imagen con texto alternativo vivo («Musgo, cría, está triste»). Medidores como `meter` («Comida, 2 de 5»). Resultados y toasts en una región `aria-live` educada. El PIN anuncia «2 de 4», nunca los dígitos. Los sprites decorativos quedan ocultos.
- **Movimiento reducido** (`prefers-reduced-motion` o «Menos movimiento» en Yo): sin bucles ni transiciones; se ve el primer fotograma de cada estado y el resultado de la acción se indica con un icono fijo y texto. La eclosión son dos imágenes: huevo y cría. Ningún elemento parpadea más de 3 veces por segundo.
- **Texto:** ampliable al 200 % sin cortes; los sprites bajan un paso de escala antes que provocar scroll horizontal.
- **E02 – acciones:** cada tecla se llama «Comer», «Baño», «Jugar», «Dormir», «Arriba», «Curar» o «Calor». La no disponible lleva `aria-disabled="true"` (nunca `disabled`), sigue en el orden del foco y al activarla su motivo se anuncia en la región `aria-live` educada.
- **E02 – texto alternativo vivo:** «{nombre}, cría, está triste», «Huevo, calor 2 de 5», «{nombre}, adulto, está dormido». El estado es «está bien», «está triste», «está malito» o «está dormido». La insignia y el escenario son decorativos para el lector.
- **E02 – medidores:** `role="meter"` con nombre y valor: «Comida, 2 de 5», «Calor, 2 de 5». El toque que marca la tecla es un botón hermano del medidor (no lo envuelve) llamado «Comida: Comer», «Limpieza: Baño», «Alegría: Jugar» o «Energía: Dormir» (dormido, Energía no tiene este botón).
- **E02 – orden del foco en Casa:** «Yo», nombre del Carogotchi, pantalla de la mascota, medidores (Comida, Limpieza, Alegría, Energía o Calor), botón principal si lo hay y teclas de izquierda a derecha. El botón principal va en la página donde le toca en este orden, debajo de los medidores. Un refresco no mueve el foco.
- **E02 – movimiento reducido:** la eclosión son dos imágenes fijas (huevo y cría) y la evolución otras dos (cría y adulto). Sin saltos ni parpadeo: la tecla que hace falta aparece ya marcada.
- **E02 – 320 px y texto al 200 %:** los medidores van en 2×2 y, si un nombre no cabe junto al icono, pasa encima de los segmentos. Las teclas siguen en 5 columnas hasta 320 px, con la etiqueta bajo el icono. Para que quepan, primero encoge la pantalla de la mascota (un paso de escala), después el relleno de `device-frame` (de 8 a 4 px) y por último las etiquetas de las teclas, que crecen solo hasta caber en una línea, nunca por debajo de 14 px. Sin scroll horizontal; la página sí puede desplazarse en vertical. **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-59).**
- **E03 – movimiento reducido:** no se anima nada. Se ve el primer fotograma de la fila de estado, con su fondo y sus capas quietas. El resultado de una acción es el primer fotograma de su capa durante 2 s y el texto del `toast` (Calor no tiene capa: solo el medidor y el texto). Eclosión y evolución son dos imágenes fijas de 1000 ms cada una: huevo y cría, cría y adulto.
- **E03 – escala y texto:** a 320 px la mascota va a ×5; a 360 px, a ×6; a 360 px con el texto al 200 %, a ×5. Si el ancho interior de `pet-screen` baja de 240 px, ×4. Nunca hay desplazamiento horizontal ([Reglas de render](./DESIGN.md#reglas-de-render)).
- **Comprobación de lectura cero (E03):** con la etiqueta tapada, un niño de unos 6 años distingue bien, triste, enfermo y dormido y encuentra qué tecla da de comer. Probar con fotogramas quietos y animados. La hace una persona (D-E03-07, Decidido por el orquestador; pendiente de revisión del responsable de producto):
  1. Preparar Casa de una cría de Musguín en cada estado, en un móvil, tapando el nombre y las etiquetas de teclas y medidores. Las insignias y los iconos se ven.
  2. Primera vuelta, quietos («Menos movimiento» activado), en este orden: bien, enfermo, dormido y triste. En cada uno preguntar solo «¿Cómo está?», sin ofrecer respuestas ni corregir.
  3. Segunda vuelta, animados, en otro orden: triste, dormido, bien y enfermo, con la misma pregunta.
  4. Volver a una mascota que pueda comer y preguntar «¿Con qué botón le das de comer?».
  5. **Pasa** si nombra los cuatro estados con sus palabras (por ejemplo «contento», «triste», «malito» y «dormido») en las dos vueltas y señala «Comer» sin ayuda. Si falla, anotar qué confundió, sin ningún dato del niño.
- **E04 – nombres:** cada casilla de la Mochila es un botón llamado «Baya, tienes 3», igual que la opción de ese Objeto en la hoja de cuidado; el dibujo y el número quedan ocultos al lector. La rejilla es una lista llamada «Mochila». La opción gratis se llama como se lee. En la ficha, cada efecto se oye como «Comida, más 3», «Alegría, más 3» o «Cura». Las pestañas son «Casa» y «Mochila»; con el punto, «Mochila, hay cosas nuevas».
- **E04 – foco y teclado:** orden en la Mochila: «Yo», casillas por filas y barra de pestañas; en Casa la barra va detrás de las teclas. La hoja de cuidado se abre con el foco en la opción gratis; la ficha, en «Usar»; el diálogo, en «No». El foco no sale del sheet o diálogo abierto y Esc lo cierra. Al cerrar la hoja vuelve a su tecla; al cerrar la ficha, a su casilla. Del diálogo, «No» vuelve a «Usar». Tras usar, vuelve a la casilla y, si se gastó la última, a la siguiente, a la anterior o a «Ir a Casa». Todo se activa con Intro o Espacio.
- **E04 – avisos:** los resultados, los motivos y «¡Has ganado …!» se anuncian en la región `aria-live` educada, en su orden y también con un sheet abierto. El `toast` se pinta por encima del sheet. El punto se distingue por su forma de regalo, no solo por el color.
- **E04 – movimiento reducido:** el `toast` aparece y desaparece sin deslizarse; el punto de regalo nunca se mueve ni parpadea (tampoco sin movimiento reducido) y las hojas y el diálogo se abren sin transición.
- **E04 – 320 px y texto al 200 %:** la Mochila va en 3 columnas a 320 y 360 px y en 4 a 420 px; con el texto al 200 %, en 2. Los nombres no se recortan. Las opciones de la hoja ocupan todo el ancho, miden 64 px como mínimo y crecen con el texto; la hoja se desplaza por dentro. Sin scroll horizontal.
- **E05 – nombres:** la tira es una lista llamada «Mis Carogotchis»; cada miniatura es un botón con `aria-pressed` llamado como el texto alternativo de la mascota («Musgo, adulto, está triste», «Huevo, calor 2 de 5»). «Todos» se llama «Todos». Cada ficha del Carodex es un botón: «Musguín, común, descubierta», «Por descubrir, rara» o «Por descubrir, de amistad», con la descripción «Nace de una amistad» en las de amistad y, en «Familia», «La tienen Leo y Marta». Dibujos, estrellas, corazones y avatares quedan ocultos al lector. En la ficha, los dibujos se llaman «Huevo», «Cría» y «Adulto» y los Miembros van en una lista «Quién la tiene». El contador se oye «3 de 8».
- **E05 – sheet y segmentos:** cada grupo del sheet es una lista con su encabezado («En casa (2 de 3)», «Descansando», «Huevos esperando»). Cada botón dice sobre quién actúa: «A descansar: Musgo», «A casa: Nube», «Traer a casa: huevo 1 de 2». «A descansar» desactivado usa `aria-disabled="true"`, sigue en el orden del foco y anuncia su motivo. «Mío» y «Familia» son pestañas (`tablist`, `tab`, `tabpanel`) que se cambian con las flechas.
- **E05 – foco:** orden en Casa: «Yo», nombre, miniaturas, «Todos» y lo de E02. El sheet «Todos» se abre con el foco en «Cerrar» y al cerrar vuelve a «Todos». El diálogo de descanso se abre en «No», que vuelve a su «A descansar». Tras descansar, el foco va al «A casa» de esa fila; tras volver, a su «A descansar»; tras traer un Huevo, a su fila en «En casa». La ficha de especie se abre en «Cerrar» y al cerrar vuelve a su ficha. «¡Huevo nuevo!» y «¡Nueva especie!» se abren con el foco en su botón principal y el título se anuncia; al cerrarlas, el foco va a la mascota de Casa o, desde «Ver en el Carodex», a su ficha. Esc hace lo mismo que «Atrás». Los `toast` de resultados y rechazos se anuncian en la región `aria-live` educada.
- **E05 – movimiento reducido:** «¡Huevo nuevo!» enseña el huevo quieto (primer fotograma de `wobble`) y «¡Nueva especie!» la cría quieta (primero de `idle`). Las dos pantallas, el sheet y el diálogo aparecen sin transición y la ficha que se descubre no se anima.
- **E05 – 320 px y texto al 200 %:** el Carodex va en 2 columnas de fichas con `min-height` de 176 px, que crecen con el texto; si una columna bajaría de `9rem`, pasa a 1 (con el texto al 200 % en un móvil). Los nombres no se recortan. La tira se desplaza por dentro, con «Todos» siempre a la vista, y la página no tiene scroll horizontal. En las filas del sheet, el botón pasa debajo del nombre si no cabe. En la ficha de especie, los tres dibujos bajan a ×2 si a ×3 no caben. Objetivos táctiles de 48 px como mínimo.
- **E09 – nombres y semántica:** «Instalar» se llama «Instalar» y lleva como descripción «Poner en la pantalla de inicio»; en iPhone y iPad el botón se llama «Poner en la pantalla de inicio». La hoja es un diálogo llamado «Ponlo en tu pantalla» y los pasos son una lista ordenada (`ol`): cada paso tiene texto completo y los iconos van a su lado, ocultos al lector. La tarjeta es una región con el encabezado «Pon el juego en tu pantalla» y los botones «Ver cómo» y «Ahora no». La línea del código es la descripción del campo. El `toast` se anuncia en la región `aria-live` educada; la tarjeta no roba el foco ni se anuncia sola.
- **E09 – foco y teclado:** en Casa, los botones de la tarjeta van detrás de las teclas y antes de la barra de pestañas. La hoja se abre con el foco en «Entendido», sin desplazarse; el foco no sale de ella y Esc la cierra. Al cerrarla, el foco vuelve a la fila de «Yo» o, desde la tarjeta, a «Yo» de la cabecera. «Ahora no» también lleva el foco a «Yo». Si la fila desaparece tras el diálogo del navegador, el foco va al control anterior de «Yo», nunca a «Salir». Todo se activa con Intro o Espacio y los objetivos miden 48 px como mínimo.
- **E09 – movimiento reducido:** la hoja, la tarjeta y el `toast` aparecen y desaparecen sin transición; el huevo de la carga se ve quieto.
- **E09 – safe areas:** la barra de pestañas y el teclado de PIN suman la zona segura inferior; la cabecera, la superior; la banda «No hay conexión» queda debajo de la zona segura superior; y los lados suman las suyas. Ningún control queda bajo la muesca ni bajo el indicador de inicio.
- **E09 – 320 px y texto al 200 %:** el botón «Instalar» pasa debajo de su texto si no cabe; los botones de la tarjeta se apilan a todo el ancho; la hoja se desplaza por dentro y cada paso parte en líneas junto a su icono. La línea del código parte en líneas sin recortarse. Sin scroll horizontal.
- **E06 – nombres y listas:** «Necesitan ayuda» y «Familias» son encabezados con su lista. Cada tarjeta de la franja es un botón llamado «{nombre}, de {dueño}, está malito» (o «está triste»). Familias y Miembros son botones con `aria-expanded`, llamados como se leen, y lo que despliegan es una lista. Cada Carogotchi es un botón llamado como el texto alternativo de la mascota («Musgo, cría, está triste»). Miniaturas, avatares, insignias e iconos quedan ocultos al lector.
- **E06 – Visita:** la pantalla es una imagen con texto alternativo vivo, «{nombre}, cría de {dueño}, está malito» (estados: «está bien», «está triste», «está malito» o «está dormido») o «Huevo de {dueño}». Los botones se llaman «Ayudar: dar comida, quedan 2 hoy», «Ayudar: limpiar, quedan 2 hoy», «Ayudar: animar, quedan 2 hoy», «Regalo, queda 1 hoy» y «Emote, quedan 5 hoy»; con un solo uso, «queda 1»; agotados, «Ayudar: dar comida, vuelve mañana», «Regalo: vuelve mañana» y «Emote: vuelve mañana». La fila de cuadritos de la Ayuda se oye como texto, «Ayudas de hoy: quedan 2 de 3»; los de «Regalo» y «Emote» van ocultos, porque el nombre del botón ya lo dice. El no disponible lleva `aria-disabled="true"`, sigue en el orden del foco y anuncia su motivo. Llenos y vacíos se distinguen por el relleno, no solo por el color.
- **E06 – hojas y diálogo:** «Elige un regalo» y «Envía un emote» son diálogos con ese nombre; dentro, una lista. Cada regalo se llama «Baya, tienes 3» y, desactivado, «Baya, tienes 3. No tiene hambre». Cada Emote se llama como se lee. La pregunta del Regalo es el nombre del diálogo de confirmación.
- **E06 – foco y teclado:** orden en Clan: «Yo», franja, Familias y barra de pestañas. La Visita se abre con el foco en «Atrás»; orden: «Atrás», mascota, «Dar comida», «Limpiar», «Animar», «Regalo», «Emote» y barra. «Atrás» devuelve el foco a la tarjeta que la abrió; tras «Ya no está», al título de Clan. «Elige un regalo» se abre en el primer Objeto que se puede regalar, o en «Cerrar»; el diálogo, en «No», que vuelve a su Objeto. «Envía un emote» se abre en «Hola». El foco no sale de la hoja ni del diálogo; Esc cierra lo de encima. Al cerrar o enviar, vuelve a «Regalo» o «Emote». Tras «Regalar» en la Mochila, el foco va a «Ir al Clan». Un refresco no mueve el foco. Todo se activa con Intro o Espacio.
- **E06 – avisos y objetivos:** resultados, motivos y «Ya no está» se anuncian en la región `aria-live` educada, también con una hoja abierta. Los tres botones de Ayuda miden 64 px de alto como mínimo y el resto, 48 px.
- **E06 – movimiento reducido:** no se anima nada: el resultado es el primer fotograma de su capa (`crumbs`, `bubbles`, `sparkle`, `bandage` o `gift`) durante 2 s y el `toast`. Hojas, diálogo y listas se abren sin transición.
- **E06 – 320 px y texto al 200 %:** las Ayudas van en 3 columnas y, si una etiqueta no cabe en dos líneas, en 1; «Regalo» y «Emote», en 2 o en 1. Los Emotes van en 3 columnas, en 2 con el texto al 200 %. «de {dueño} – {Familia}» parte en líneas sin recortarse. Las hojas se desplazan por dentro. Sin scroll horizontal; la página sí en vertical.
- **E07 – nombres y semántica:** la tarjeta es un `meter` de 0 a 5 que se oye «Amistad, 2 de 5»; corazones e icono de huevo quedan ocultos al lector y la línea de debajo se lee como texto. El botón se llama «Cita, queda 1 hoy» con las cifras de cada momento; agotado, «Cita: vuelve mañana». No disponible lleva `aria-disabled="true"`, sigue en el orden del foco y anuncia su motivo. La hoja es un diálogo llamado «¿Quién va a la cita?» con una lista; cada fila se llama «{nombre}, Amistad 2 de 5», desactivada «{nombre}, Amistad 0 de 5. Está dormido», y la de un Huevo «Huevo. Es un huevo». La pregunta da nombre al diálogo de confirmación. La escena de Cita es una imagen con texto alternativo vivo, «{mío} y {visitado} en una cita», y su fila de corazones, un `meter` igual. Al abrirse se anuncian en la región `aria-live` educada el título, el texto, la subida y «Amistad, 2 de 5», una sola vez y no corazón a corazón.
- **E07 – foco y teclado:** orden en la Visita: «Atrás», mascota, «Dar comida», «Limpiar», «Animar», «Regalo», «Cita», «Emote» y barra. La hoja se abre en el primer Carogotchi que puede ir, o en «Cerrar»; el diálogo, en «No», que vuelve a su fila. El foco no sale de la hoja ni del diálogo; Esc cierra lo de encima y, al cerrar la hoja, vuelve a «Cita». La escena se abre con el foco en «¡Vale!»; «¡Huevo de amistad!», en «Ver huevo» o «Mis Carogotchis». Al cerrar la escena o tocar «Luego», el foco va a «Cita». «Ver huevo» lo lleva a la mascota de Casa y «Mis Carogotchis», al sheet «Todos», como en E05. Todo se activa con Tab, Intro o Espacio y los objetivos miden 48 px como mínimo (64 px las filas y «Cita»).
- **E07 – movimiento reducido:** la escena es una imagen fija con «2 de 5»; «¡Huevo de amistad!» enseña el huevo quieto. Hoja, diálogo y pantallas aparecen sin transición.
- **E07 – 320 px y texto al 200 %:** «Regalo», «Cita» y «Emote» van en 3 columnas o, si una etiqueta no cabe, en 1. Los corazones pasan de línea bajo «Amistad» si no caben y los textos parten en líneas. En la hoja, los corazones van bajo el nombre. En la escena, los dos dibujos bajan un paso de escala antes de provocar scroll horizontal y la página se desplaza en vertical.

## Key Flows

### UJ-1 – Una familia entra en el juego

Marta recibe el código por la mensajería de siempre; Leo tiene 8 años.

1. Marta escribe el Código de Familia y toca «Entrar».
2. Toca «Soy nuevo», pone nombre, elige avatar y fija su PIN dos veces. Entra como Miembro. Después, el Administrador del Clan la designa Administradora de su Familia (A-14 del PRD) y ella vuelve a escribir su PIN.
3. Leo, en su móvil, escribe el código, toca «Soy nuevo», elige avatar y PIN.
4. Casa muestra un huevo en un nido. Leo toca «Adoptar mi huevo».
5. Leo toca «Calor» cinco veces; el medidor de calor se llena y aparece «¡Va a nacer!».
6. **Clímax:** Leo toca «¡Va a nacer!», le pone nombre y toca «Listo»: el huevo se agrieta (en E02, se mece), sale la cría animada y se lee «¡Hola, {nombre}!».

Fallos: código no válido; PIN que no coincide («No son iguales»); sin conexión al adoptar (el huevo sigue en el nido).

### UJ-2 – Un día cualquiera con premio

Leo, después del colegio.

1. Toca su avatar y marca el PIN. No hay novedades: va a Casa.
2. Comida a 1 segmento con «!», la escena triste y «Comer» marcada. Toca Comer; como tiene una baya (E04), se abre «¿Qué le das?» y elige «Comida de casa», la primera. Cuando el servidor confirma, `eat` (en E02, dos saltitos con el icono de comida), el medidor sube y, por ser el primer cuidado del día, se lee «¡Has ganado una galleta!».
3. Toca Baño: burbujas. Toca Jugar: sin juguetes, actúa directamente (con alguno se abriría «¿Con qué jugáis?»): `happy` (en E02, el icono de cada acción sobre el dibujo). Cada tecla solo actúa si su medidor no está lleno y, para Jugar, si le queda Energía.
4. Por ser el primer «Jugar» del día, `toast` «¡Has ganado una pelota!»; la pestaña Mochila muestra el punto de regalo.
5. Al tercer día seguido, con su primer cuidado, se abre «¡Huevo nuevo!». Toca «Ver huevo» (E05): tiene sitio, así que va a casa y se ve en Casa, ya en la tira.
6. Toca «Calor». El huevo es raro: el segundo toque responde «Ya está calentito» y Leo vuelve más tarde. Con el quinto, «¡Va a nacer!», le pone nombre y toca «Listo».
7. **Clímax:** «¡Nueva especie!». Toca «Ver en el Carodex»: la silueta se llena de color y «3 de 8» sube a «4 de 8»; en «Familia» aparece el avatar de Leo.

Fallo: la acción no llega al servidor; la tecla se levanta y ofrece «Reintentar». Con 3 en casa, el premio dice «No caben más en casa…» y el Huevo espera en «Huevos esperando».

### UJ-3 – Un rescate que acaba en amistad

Sara, prima de Leo y de otra Familia. Leo está de campamento.

1. Sara abre Clan y ve a Musgo en «Necesitan ayuda». Con E08, también «Musgo ha enfermado» en Muro → «Clan».
2. Toca la tarjeta: se abre la Visita con Musgo bajo la manta y «de Leo – Olivo Uno».
3. Toca «Dar comida» y «Limpiar»: «Musgo ha comido», «Musgo está más limpio» y «Ayudas de hoy» baja de 3 a 1.
4. Toca «Regalo», elige la tirita de su Mochila y toca «Regalar». La medicina se aplica al momento: «Regalo enviado» y «¡Musgo ya está bien!».
5. Sin medicina, la tercera Ayuda, «Animar», también lo cura: tres Ayudas estando malito, suyas o de varias personas, en uno o varios días. Con las Ayudas agotadas, los botones muestran la luna y «Mañana».
6. Con Musgo ya bien, Sara (E07) toca «Cita», elige a Chispa en «¿Quién va a la cita?» y confirma con «¡A la cita!». En «¡Cita!» ven «Chispa y Musgo son más amigos»; Musgo está bien, así que suman 2 puntos, aún sin corazón lleno. «Vuelve mañana» hasta el día siguiente.
7. Sara repite la Cita otros días y los corazones suben, uno cada 4 puntos: «¡Ya tienen 1 corazón!», «¡Ya tienen 2 corazones!»… Si Leo, al volver a tener conexión, también queda, avanzan antes. A los 20 puntos (10 días si solo queda Sara, 5 si quedan los dos a diario), Sara ve «¡Huevo de amistad!» y toca «Ver huevo» o «Luego». Cada dueño recibe su huevo y le espera sin caducar.
8. **Clímax:** Leo vuelve, entra y la pantalla «Mientras no estabas» (E08) le muestra el huevo de amistad y «Sara te ha ayudado», sin que haya tenido que estar conectado. Sin E08, el huevo le espera en «Huevos esperando».

Fallos: otro familiar lo cura antes («¡Ya está curado!»); Sara sin medicina (la Ayuda básica sigue disponible); Leo ya no está o Musgo se ha ido a descansar («Ya no está», vuelta a Clan). **E07:** Chispa duerme o está malita («Está dormido» o «Está malito» en la hoja); Musgo se duerme antes de confirmar («Está dormido», sin gastar la Cita); con 3 en casa, «No caben más en casa…» y el huevo espera.

### UX-4 – Un PIN olvidado

1. Leo no recuerda su PIN. Marta entra, abre Yo → «Mi Familia».
2. Toca a Leo → «Restablecer PIN» y confirma. Si hace más de 10 minutos que escribió su PIN, antes lo escribe otra vez.
3. Marta ve un PIN temporal una sola vez y se lo dice a Leo en persona.
4. Leo toca su avatar y escribe el PIN temporal.
5. La aplicación le obliga a elegir un PIN nuevo, dos veces.
6. **Clímax:** Leo ve a su Carogotchi, sin ayuda técnica.

Fallo: si quien olvida el PIN es Administradora de Familia, otra administradora de la Familia no puede restablecerlo; la pantalla dice «Pide ayuda a quien lleva el clan».

### UX-5 – Un día sin cuidar

1. Leo deja a su cría con todo lleno y no vuelve en unas 38 horas.
2. Entra y la ve triste: cielo gris, gota, «Comer» y «Jugar» marcadas y dos medidores con «!».
3. Toca «Comer» y «Jugar». Los medidores suben y la escena vuelve a estar bien, sin reproches.
4. Otra vez no vuelve en tres días. La ve malita: termómetro y «Curar» resaltada.
5. Toca «Curar»: «¡Ya está bien!», con los medidores a 2 segmentos.
6. **Clímax:** toca «Comer», la cría da dos saltitos y el medidor sube.

Fallo: sin conexión, las teclas quedan desactivadas bajo la banda «No hay conexión»; nunca se finge el éxito. Si la tiene dormida, «Comer» dice «Está dormido» y «Arriba» la despierta.

## Responsive & Platform

Definido en [Information Architecture](#information-architecture). Navegadores móviles actuales (Android e iOS) y de escritorio. La orientación no se bloquea.

**E09:** instalado, el juego se abre en modo `standalone`, sin barras del navegador, así que todo nivel conserva su «Atrás» o su «Cerrar» a la vista. En iOS la aplicación instalada guarda sus datos aparte de Safari, y por eso pide entrar otra vez; en Android y ordenador comparte sesión y pase con el navegador.

## Open Questions

| ID | Pregunta | Valor de trabajo aquí | Quién y cuándo |
|---|---|---|---|
| UXQ-1 | Catálogo y autoría del arte (OQ-2) | **Cerrada (2026-12-27):** arte en mapas de texto dentro del repositorio, con aprobación de una persona (D-E03-01), y 8 especies con los nombres de [DESIGN.md](./DESIGN.md#catálogo-de-lanzamiento) (D-E03-02). Decidido por el orquestador; pendiente de revisión del responsable de producto | E03 |
| UXQ-2 | ¿Qué cuidados admite un Huevo y cómo se ve su avance? (OQ-5) | **Cerrada (2026-12-27):** medidor de calor; teclas según reglas, que en E02 son una sola, «Calor», 5 toques sin espera. Decidido por el orquestador; pendiente de revisión del responsable de producto | E02 |
| UXQ-3 | ¿La medicina regalada cura sola o hace falta más? ¿La comida regalada se aplica o se guarda? (OQ-6) | **Cerrada (2026-12-27):** la medicina cura al momento y la comida se aplica al Carogotchi; los juguetes van a la Mochila. Sin medicina, curan 3 Ayudas recibidas estando enfermo (D-E06-02 y D-E06-04). Decidido por el orquestador; pendiente de revisión del responsable de producto | E06 |
| UXQ-4 | Límites diarios, y si Ayudar cuenta como uno o por acción (OQ-8) | **Cerrada (2026-12-27):** por Miembro y Día del Clan, Ayuda 3 compartidas entre las tres acciones, Regalo 1 y Emote 5; la Cita, 1, en E07 (D-E06-01). Decidido por el orquestador; pendiente de revisión del responsable de producto | E06 |
| UXQ-5 | Longitud del PIN, intentos y duración de sesión (OQ-4) | **Cerrada:** 4 dígitos, bloqueo progresivo y sesión según el dispositivo ([AD-13](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-13--pin-de-4-dígitos-con-bloqueo-progresivo), [AD-14](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-14--sesiones-opacas-y-dispositivo-compartido)) | Cerrada por la arquitectura |
| UXQ-6 | ¿Qué se ve de un Miembro retirado? (OQ-3) | **Cerrada:** nada. Él y sus Carogotchis desaparecen de las listas; las entradas pasadas del Muro se quedan. Solo el Administrador del Clan lo ve, en Miembros retirados, y puede reactivarlo ([AD-20](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-20--retirada-reversible-y-congelación)) | Cerrada por el product owner |
| UXQ-7 | Tope de Carogotchis por Miembro (OQ-7) | **Cerrada (2026-12-27):** sin tope total; 3 en casa, Huevos incluidos, y el resto descansa (D-E05-01). Decidido por el orquestador; pendiente de revisión del responsable de producto | E05 |
| UXQ-8 | ¿«Jugar» será un minijuego? | **Cerrada (2026-12-27):** un toque con animación y sin minijuego, que gasta Energía. Decidido por el orquestador; pendiente de revisión del responsable de producto | E02/E04 |
| UXQ-9 | ¿Se necesita tema oscuro? | No en el MVP | Product owner, tras el lanzamiento |

**Pendientes para el responsable de UX (historias 1.4, 1.5 y 1.7).** Sin decidir, salvo las marcadas como cerradas. En las abiertas, el valor de trabajo es lo que hace la web hoy.

| ID | Pregunta | Valor de trabajo aquí | Quién y cuándo |
|---|---|---|---|
| UXQ-10 | «Sin conexión» pide el último estado atenuado y `DESIGN.md` prohíbe las transparencias parciales: ¿cómo se atenúa? | **Cerrada (2026-12-26):** no se atenúa; banda con icono y acciones desactivadas ([State Patterns](#state-patterns), «Sin conexión») | Cerrada por el product owner |
| UXQ-11 | ¿Se avisa antes del quinto fallo, que inicia una espera? | **Cerrada (2026-12-26):** sí, con los intentos que quedan desde el tercer fallo ([State Patterns](#state-patterns), «PIN erróneo») | Cerrada por el product owner |
| UXQ-12 | ¿El mensaje de espera dice que el PIN ha fallado demasiadas veces? | No lo dice | Responsable de UX |
| UXQ-13 | ¿Se anuncia el final de una espera? | El teclado se activa en silencio | Responsable de UX |
| UXQ-14 | Tras una sesión caducada, ¿«Escribe tu PIN» explica por qué? | **Cerrada (2026-12-26):** sí, con una línea encima del teclado ([State Patterns](#state-patterns), «Sesión caducada») | Cerrada por el product owner |
| UXQ-15 | «Muy fácil. Elige otro.» no dice qué hace fácil un PIN y solo aparece tras escribirlo dos veces | **Cerrada (2026-12-26):** pista al elegir y rechazo al escribirlo la primera vez ([Component Patterns](#component-patterns), «Elegir un PIN nuevo») | Cerrada por el product owner |
| UXQ-16 | ¿«✕» y «!» pasan de caracteres de texto a iconos de píxel? «✕» es un carácter de la fuente del sistema y puede verse distinto en cada dispositivo | Caracteres de texto | Responsable de UX |
| UXQ-17 | Tras `rate_limited`, «Reintentar» sigue activo en la carga inicial y en Casa | Aceptado por ahora | Responsable de UX |
| UXQ-18 | Si el servidor no contesta nunca, «Entrar» del código y «Salir» quedan desactivados, sin «Un momento…» ni otra salida que recargar | Así | Responsable de UX |
| UXQ-19 | Con el texto al 200 %, «Prueba otra vez», «Muy fácil. Elige otro.» y «No son iguales» pueden quedar por encima de la parte visible | **Cerrada (2026-12-27):** se desplazan a la vista como los demás mensajes de PIN, y el teclado no se mueve ([State Patterns](#state-patterns), «Mensaje que detiene el teclado, o fallo») | Cerrada por decisión de producto durante la historia 1.7 |
| UXQ-20 | ¿Se confirman estos textos y signos puestos al construir: «Pide ayuda a quien lleva tu familia», «menos de un minuto» y «1 minuto». También el icono «!» en espera, bloqueo y límite. ¿Y «Vas muy deprisa. Espera un minuto.» en la carga inicial, Casa y el PIN nuevo cuando limita el borde? | Aceptados por ahora | Responsable de UX |
| UXQ-21 | La línea de ayuda de un bloqueo casi toca la tarjeta de encima | Así | Responsable de UX |
| UXQ-22 | La pantalla de carga no tiene título y el foco se queda en `body` | Así | Responsable de UX |
| UXQ-23 | Un niño puede leer «No vale 1234, 1111 ni un año» como la lista completa y no entender «un año» como cuatro cifras | El texto aprobado | Responsable de UX |
| UXQ-24 | «Te quedan 2 intentos» y «Te queda 1 intento» no dicen qué pasa al llegar a cero | No lo dicen | Responsable de UX |
| UXQ-25 | En una segunda pestaña puede quedar a la vista un aviso de intentos que ya no es cierto | Así | Responsable de UX |
| UXQ-26 | `DESIGN.md` se contradice: en [Typography](./DESIGN.md#typography), «**Jersey 20** (`display`, `title`): títulos, nombres y etiquetas cortas», pero el token `typography.label` de su cabecera es Atkinson Hyperlegible y la misma sección dice «**Atkinson Hyperlegible** (`body`, `label`): todo lo que se lee». ¿Qué fuente llevan las etiquetas de los botones? | La del texto (Atkinson Hyperlegible), por el token `label` | Responsable de UX |
| UXQ-27 | ¿Es aceptable el teclado fijo abajo en pantallas muy pequeñas o apaisadas? Deja poco hueco a 320 px con el texto al 200 % y, por debajo de 480 px de alto, se desplaza con la página | Así | Responsable de UX |

**Historia 1.2.** UXQ-28 a UXQ-37 son decisiones ya construidas: «Decidido por el orquestador; pendiente de revisión del responsable de producto». El valor de trabajo es lo que hace la web hoy.

| ID | Pregunta | Valor de trabajo aquí | Quién y cuándo |
|---|---|---|---|
| UXQ-28 | ¿Se aprueban los textos de «Soy nuevo», el primer dibujo ya elegido y «Puede que ya estés. Busca tu nombre.» tras un alta sin respuesta? | [Component Patterns](#component-patterns), «Soy nuevo» | Responsable de producto |
| UXQ-29 | ¿Se aprueban los textos de «Yo»? | «Yo» | Responsable de producto |
| UXQ-30 | ¿«Otra familia» va en «Elegir perfil» con el diálogo «¿Entrar con otra familia?»? | «Otra familia» | Responsable de producto |
| UXQ-31 | ¿Se aprueban los textos y el funcionamiento de Clan (administración): nombres de los roles, desplegar al tocar el nombre y «Hecho» cuando ya estaba hecho? | «Clan (administración)» | Responsable de producto |
| UXQ-32 | ¿Se aprueban las confirmaciones y sus textos? E01-REQ-101 pide «la consecuencia en una frase» y el diálogo de «Anular» usa tres | «Confirmaciones de administración» | Responsable de producto |
| UXQ-33 | Las pantallas no tienen dirección: ¿basta con mostrar «Aquí no se puede pasar» cuando el servidor responde `forbidden` (E01-REQ-103)? | Así | Responsable de producto |
| UXQ-34 | Tras el quinto PIN erróneo, «Cambiar PIN» lleva al PIN del mismo perfil y el teclado de administración a «Elegir perfil». ¿Se mantiene la diferencia? | Así | Responsable de producto |
| UXQ-35 | ¿«Salir» pasa de la cabecera de Casa a Yo ya, sin esperar a la mascota? | En Yo | Responsable de producto |
| UXQ-36 | ¿Cómo se llaman los 8 dibujos para el lector de pantalla? | «Dibujo 1» a «Dibujo 8» | Responsable de UX |
| UXQ-37 | ¿Una ventana que ve que otra ha entrado con otro perfil pasa a ese perfil sin decir nada? | Así | Responsable de UX |
| UXQ-38 | Un nombre que no vale, ¿se rechaza en «Seguir» o tras el PIN? | En «Seguir» | Responsable de producto |
| UXQ-39 | Un nombre repetido solo se descubre después de escribir el PIN dos veces | Así | Responsable de UX |
| UXQ-40 | Si se pierde la respuesta de «Crear» o de un código nuevo, puede quedar un código activo que nadie ha visto. ¿Se avisa? | «No ha podido ser» y «Reintentar»; al reintentar «Crear», «Esa familia ya está». El código se sustituye con «Emitir otro» | Responsable de UX |
| UXQ-41 | Recargar o caducar la sesión con un código a la vista lo pierde sin aviso | Así: solo queda «Código activo» | Responsable de UX |
| UXQ-42 | ¿Qué dice la pantalla ante `conflict`? | «No ha podido ser», con «Reintentar» donde la acción lo tiene | Responsable de UX |
| UXQ-43 | ¿La fila de quien lleva el clan ofrece un botón de rol? | No | Responsable de UX |
| UXQ-44 | ¿A dónde lleva «Atrás» desde el código recién emitido? | A la lista de Familias, como estaba | Responsable de UX |
| UXQ-45 | El quinto PIN erróneo deja en otra pantalla sin explicar por qué | Sin explicación | Responsable de UX |
| UXQ-46 | ¿Valen nombres como «-» o «123»? | Sí (AD-28) | Responsable de producto |
| UXQ-47 | ¿Los nombres de Familia que se parecen (apóstrofos, letras latinas y cirílicas) cuentan como repetidos? Lo mismo vale para los de Miembro | No (AD-28) | Responsable de producto |
| UXQ-48 | Un «Guardar» enviado en el instante en que otra ventana entra con otro perfil llega al servidor con la sesión nueva. Cerrarlo exige cambiar el contrato | Hueco aceptado por ahora | Responsable de arquitectura |
| UXQ-49 | Dos cambios de PIN a la vez no están en la tabla de carreras del diseño de E01. ¿Qué debe recibir el que pierde? | Un 401: `pin_incorrect` o `unauthenticated` según la sesión | Responsable de arquitectura |

**Épica E02.** UXQ-50 a UXQ-61 son decisiones de diseño de la épica: «Decidido por el orquestador; pendiente de revisión del responsable de producto».

| ID | Pregunta | Valor de trabajo aquí | Quién y cuándo |
|---|---|---|---|
| UXQ-50 | ¿Se aprueban los textos de rechazo de las teclas? | [Component Patterns](#component-patterns), «Teclas de cuidado» | Responsable de producto |
| UXQ-51 | ¿Qué se dice cuando otro dispositivo actuó antes? | «Ya está despierto», «¡Ya ha nacido!», «¡Ya ha crecido!», «Ha cambiado. Mira otra vez» y «Ya tienes tu huevo» | Responsable de producto |
| UXQ-52 | ¿El Huevo tiene una sola tecla? | Sí, «Calor» | Responsable de producto |
| UXQ-53 | ¿Hay barra de pestañas en E02? | No, hasta que exista una segunda pestaña | Responsable de producto |
| UXQ-54 | ¿Se aprueban los textos de «Cómo va el clan»? El primer aviso pasa de 6 palabras | [Component Patterns](#component-patterns), «Cómo va el clan» | Responsable de producto |
| UXQ-55 | ¿Se cambia el nombre tocándolo en la cabecera y, los administradores, desde «Sus Carogotchis»? | Sí | Responsable de producto |
| UXQ-56 | ¿Vale el arte provisional y su escenario (cielo `mist` si triste, `paper` si enfermo) hasta E03? | [Arte provisional](./DESIGN.md#arte-provisional-de-e02) | Responsable de producto |
| UXQ-57 | ¿Qué teclas se marcan como necesarias? | Triste, todas las disponibles que suben una estadística baja; enfermo, solo «Curar» | Responsable de producto |
| UXQ-58 | ¿Qué se lee en la cabecera con un Huevo o sin Carogotchi? | «Huevo» o el nombre del Miembro | Responsable de producto |
| UXQ-59 | ¿Es aceptable que a 320 px las etiquetas de las teclas no lleguen al 200 %? | Crecen solo hasta caber en una línea | Responsable de producto |
| UXQ-60 | ¿Cómo se ven la eclosión y la evolución con arte provisional? | 4 fotogramas de 300 ms, una vez | Responsable de producto |
| UXQ-61 | ¿Se aprueba «Por hoy ya está. Vuelve mañana» al llegar al tope del día? | [State Patterns](#state-patterns), «Tope del día» | Responsable de producto |

**Épica E03.** UXQ-62 a UXQ-67 son decisiones de arte y de textos de la épica: «Decidido por el orquestador; pendiente de revisión del responsable de producto».

| ID | Pregunta | Valor de trabajo aquí | Quién y cuándo |
|---|---|---|---|
| UXQ-62 | ¿Se aprueban como definitivos los 8 nombres? | Sí: Musguín, Nubelo, Rocalín, Chispín, Caracola, Lunilla, Trenzo y Farolete | Responsable de producto |
| UXQ-63 | ¿Vale el huevo de Musguín crema liso con musgo en la base, y huevos sin motas en todas las especies? | Sí, por originalidad (R-E03-01) | Responsable de producto |
| UXQ-64 | ¿Los efectos van al lado, arriba o delante de los pies, y no sobre el cuerpo? | Sí: la manta es una franja delante de los pies | Responsable de producto |
| UXQ-65 | ¿Todas las especies comparten los mismos ojos y bocas? | Sí, 6 y 4 glifos | Responsable de producto |
| UXQ-66 | ¿Se aprueban el aspecto y la originalidad con la [hoja de contacto](./DESIGN.md#hoja-de-contacto)? | Pendiente hasta que exista la hoja | Persona, en E03 y antes de abrir el juego |
| UXQ-67 | ¿Se aprueban los textos del resultado de una acción con movimiento reducido? Decidido por el orquestador; pendiente de revisión del responsable de producto | «Ha comido», «Está limpio», «Ha jugado», «A dormir», «¡Arriba!», «¡Ya está bien!» y «Más calentito» ([Animaciones de la mascota](#animaciones-de-la-mascota-e03)) | Responsable de producto |

**Épica E04.** UXQ-68 a UXQ-76 son decisiones de diseño de la épica: «Decidido por el orquestador; pendiente de revisión del responsable de producto».

| ID | Pregunta | Valor de trabajo aquí | Quién y cuándo |
|---|---|---|---|
| UXQ-68 | ¿Elegir en la hoja de cuidado gasta el Objeto sin otra pregunta? (D-E04-06) | Sí; desde la Mochila, «Usar» pregunta | Responsable de producto |
| UXQ-69 | ¿Se aprueban los títulos de las hojas y los nombres de la opción gratis? | [Component Patterns](#component-patterns), «Hoja de cuidado»; la opción gratis lleva el icono de casita | Responsable de producto |
| UXQ-70 | ¿El punto de novedad vive solo en memoria? (D-E04-07) | Sí: se apaga al abrir la Mochila y se pierde al recargar | Responsable de producto |
| UXQ-71 | ¿El efecto se dice con cifras? | «+n» segmentos como máximo y «Cura» en las tres medicinas; sin coste de Energía. En la hoja de cuidado, solo nombre y cantidad | Responsable de producto |
| UXQ-72 | ¿Cómo se ordena y encabeza la Mochila? | «Yo» y «Mochila»; orden del contenido, en 3 o 4 columnas | Responsable de producto |
| UXQ-73 | Tras usar desde la Mochila, ¿se va a Casa? | No: se sigue en la Mochila con «Ha comido», «Ha jugado» o «¡Ya está bien!» | Responsable de producto |
| UXQ-74 | ¿Cuánto duran dos avisos seguidos? | 3 s cada uno | Responsable de producto |
| UXQ-75 | ¿Qué hace una tecla si la Mochila no se ha podido leer? | Actúa sin Objeto, como en E02 | Responsable de producto |
| UXQ-76 | ¿Qué iconos llevan las dos pestañas antes de E03? | Los mapas `tab-home` y `tab-backpack`, provisionales | Responsable de producto |

**Épica E05.** UXQ-77 a UXQ-86 son decisiones de diseño de la épica: «Decidido por el orquestador; pendiente de revisión del responsable de producto».

| ID | Pregunta | Valor de trabajo aquí | Quién y cuándo |
|---|---|---|---|
| UXQ-77 | ¿Se aprueban 3 en casa y que el resto descanse? (D-E05-01) | Sí: la tira admite 3 y el resto está en «Todos» | Responsable de producto |
| UXQ-78 | ¿Solo descansan los adultos y queda siempre uno que no sea Huevo? (D-E05-11) | Sí; «Solo descansan los adultos» y «Tiene que quedar uno en casa». El último adulto o cría ve el botón activo y lo rechaza el servidor | Responsable de producto |
| UXQ-79 | ¿Se aprueba la confirmación del descanso? | «¿{nombre} se va a descansar? No habrá que cuidarlo. Nadie podrá visitarlo.»; volver a casa no pregunta | Responsable de producto |
| UXQ-80 | ¿Cómo se dice la racha? (D-E05-10) | «Días seguidos: {n}» y «Huevo nuevo a los {n}»: 3 una sola vez y después 7, 14, 21…; cortada, «0» sin aviso | Responsable de producto |
| UXQ-81 | ¿Cómo es el premio de un Huevo? | Pantalla completa con «Ver huevo» y «Luego»; con la casa llena, su aviso y «Mis Carogotchis» | Responsable de producto |
| UXQ-82 | ¿Se aprueban los nombres de rareza y sus signos? | «Común», «Rara», «Muy rara» y «De amistad», con 1, 2 y 3 estrellas o dos corazones | Responsable de producto |
| UXQ-83 | ¿Qué pasa con los Huevos que no caben? (D-E05-07) | Esperan sin caducar en «Huevos esperando», con «Por tu racha» o «Por crecer» y sin decir la Especie; sin punto ni aviso en «Todos» | Responsable de producto |
| UXQ-84 | ¿Se aprueban los textos de resultado y de vacío nuevos? | «{nombre} está descansando», «{nombre} ya está en casa», «El huevo ya está en casa», «Aún no ha nacido ninguno» y «Aún no la tiene nadie» | Responsable de producto |
| UXQ-85 | ¿Qué dibujo lleva una ficha y su silueta? | La cría; el adulto solo se ve en la ficha de especie | Responsable de producto |
| UXQ-86 | ¿Los grupos vacíos del sheet se esconden y la tira sale con un solo Carogotchi? | Sí a las dos | Responsable de producto |

**Épica E09.** UXQ-87 a UXQ-95 son decisiones de diseño de la épica: «Decidido por el orquestador; pendiente de revisión del responsable de producto».

| ID | Pregunta | Valor de trabajo aquí | Quién y cuándo |
|---|---|---|---|
| UXQ-87 | ¿Dónde se ofrece instalar? (D-E09-01) | Fila en «Yo» y, una sola vez por dispositivo, tarjeta en Casa el segundo día distinto; sin avisos repetidos | Responsable de producto |
| UXQ-88 | ¿Dónde va la tarjeta y a dónde va el foco al quitarla? | Debajo de las teclas, para que ninguna se mueva; el foco, a «Yo». En pantallas bajas hay que desplazar para verla | Responsable de producto |
| UXQ-89 | ¿Se aprueban los tres pasos de iOS y la hoja con un solo botón? | [Component Patterns](#component-patterns), «Hoja «Ponlo en tu pantalla»»; se cierra con «Entendido», sin «Cerrar». El texto se comprueba en un iPhone real | Responsable de producto |
| UXQ-90 | ¿Cómo llega una versión nueva? (D-E09-04) | Actualización silenciosa al volver: recarga sola en Casa sin nada en curso, sin aviso ni botón | Responsable de producto |
| UXQ-91 | ¿Se mide quién instala? (D-E09-08) | No: no se registra nada; el efecto se lee en OKR-2 | Responsable de producto |
| UXQ-92 | ¿Qué se dice sobre las tabletas compartidas? (R-E09-03) | «Mejor en tu propio móvil o tableta» bajo los pasos de iOS y, en los pasos humanos, no instalar en tabletas compartidas | Responsable de producto |
| UXQ-93 | ¿Qué pasa si el diálogo se cierra sin instalar o no se abre? | La fila y la tarjeta desaparecen hasta una oferta nueva del navegador; sin mensaje al cerrarlo y «No ha podido ser» si no se abre | Responsable de producto |
| UXQ-94 | ¿Quién ve la línea de ayuda del código? | La aplicación instalada sin pase, en cualquier sistema | Responsable de producto |
| UXQ-95 | ¿Se aprueba el icono? (D-E09-07) | Huevo crema liso con musgo en la base, en un nido, sobre `coral` ([DESIGN.md](./DESIGN.md#instalación-e09)) | Responsable de producto |

**Épica E06.** UXQ-96 a UXQ-106 son decisiones de diseño de la épica: «Decidido por el orquestador; pendiente de revisión del responsable de producto».

| ID | Pregunta | Valor de trabajo aquí | Quién y cuándo |
|---|---|---|---|
| UXQ-96 | ¿Cómo se ven los usos de Ayuda? (D-E06-09) | Una fila «Ayudas de hoy» compartida; «Regalo» y «Emote», con la suya. Cuadritos llenos = quedan | Responsable de producto |
| UXQ-97 | ¿Se aprueban los textos de resultado y de rechazo? | [Component Patterns](#component-patterns) y [State Patterns](#state-patterns); «¡Ya está curado!», «Ya no está» y «Vuelve mañana» | Responsable de producto |
| UXQ-98 | ¿Qué hace «Regalar» en la Mochila? | Muestra en la ficha «Visita a alguien para regalar» y «Ir al Clan»; no regala desde ahí | Responsable de producto |
| UXQ-99 | ¿Qué se ve al visitar un Huevo? | Solo «Emote» | Responsable de producto |
| UXQ-100 | ¿Se dice algo al anotar una visita o al pasar su tope? | Nada: se anota en silencio | Responsable de producto |
| UXQ-101 | ¿Cómo se despliega Clan? | La propia Familia desplegada, las demás y los Miembros plegados; lo desplegado vive en memoria. La franja enseña la insignia de enfermo o de triste aunque esté dormido | Responsable de producto |
| UXQ-102 | ¿La Visita enseña los medidores? | No: el estado se ve por la escena y la insignia, y las Ayudas que no hacen falta dicen su motivo | Responsable de producto |
| UXQ-103 | ¿Dónde van las Interacciones respecto a la carcasa? | Debajo de ella, sobre `paper`, para que no parezcan teclas de cuidado | Responsable de producto |
| UXQ-104 | ¿Cómo se ve un Regalo confirmado? | «Regalo enviado»; si cura, además «¡{nombre} ya está bien!». El juguete enseña la capa `gift`; un Emote, solo «Emote enviado» | Responsable de producto |
| UXQ-105 | ¿Se aprueban los textos de lector nuevos? | «Huevo de {dueño}», «Ayudas de hoy: quedan 2 de 3», «{nombre}, de {dueño}, está malito» y los nombres de botón de [Accessibility Floor](#accessibility-floor) | Responsable de producto |
| UXQ-106 | ¿Se aprueban los dibujos de los seis Emotes y de la Visita? | Los mapas de [DESIGN.md](./DESIGN.md#visitar-y-ayudar-e06); «¡Ánimo!» es un brazo y «¡Bien!», una estrella | Responsable de producto |
**Épica E07.** UXQ-107 a UXQ-115 son decisiones de diseño de la épica: «Decidido por el orquestador; pendiente de revisión del responsable de producto».

| ID | Pregunta | Valor de trabajo aquí | Quién y cuándo |
|---|---|---|---|
| UXQ-107 | ¿Solo las Citas suben la Amistad? (D-E07-01) | Sí; Ayudas, Regalos y Emotes no, aunque el mockup lo sugería. Decidido por el orquestador; pendiente de revisión del responsable de producto | Responsable de producto |
| UXQ-108 | ¿Qué Amistad enseña la Visita? | La mejor entre el visitado y mis Carogotchis de casa, sin decir cuál; la de cada uno se ve en la hoja. Decidido por el orquestador; pendiente de revisión del responsable de producto | Responsable de producto |
| UXQ-109 | ¿Qué se dice bajo el medidor? | «Faltan citas para el huevo», sin cifras ni cuenta atrás y también con los 5 corazones llenos. Decidido por el orquestador; pendiente de revisión del responsable de producto | Responsable de producto |
| UXQ-110 | ¿Cómo es la escena de Cita? | Pantalla completa con los dos `happy` y los corazones uno a uno; sin subida, también con 0 corazones tras la primera Cita, el mismo texto; con 1, «¡Ya tienen 1 corazón!»; después, si toca, «¡Huevo de amistad!» sin línea de motivo y «Luego» vuelve a la Visita. Decidido por el orquestador; pendiente de revisión del responsable de producto | Responsable de producto |
| UXQ-111 | ¿Qué se dice en la misma Familia? (D-E07-07) | «Los huevos de amistad nacen entre familias distintas», que pasa de 6 palabras porque dice la regla. Decidido por el orquestador; pendiente de revisión del responsable de producto | Responsable de producto |
| UXQ-112 | ¿Se aprueba la hoja «¿Quién va a la cita?»? | Todos los de casa, con motivo si no pueden; «Ahora no puede ir ninguno» y «Aún sin Carogotchi». «Cita» no disponible si el visitado duerme. Decidido por el orquestador; pendiente de revisión del responsable de producto | Responsable de producto |
| UXQ-113 | ¿Se aprueban los textos de lector nuevos? | «Cita: vuelve mañana», «{nombre}, Amistad 2 de 5» y «Huevo. Es un huevo». Decidido por el orquestador; pendiente de revisión del responsable de producto | Responsable de producto |
| UXQ-114 | ¿Se aprueban los dibujos de la Cita? | Los mapas de [DESIGN.md](./DESIGN.md#amistad-y-cita-e07); `date` son dos caras con un corazón. Decidido por el orquestador; pendiente de revisión del responsable de producto | Responsable de producto |
| UXQ-115 | **Aviso: el ritmo de la Amistad es la apuesta menos segura (R-E07-01).** ¿Sirven 2 o 1 puntos, 4 por corazón, huevo a los 20 y cada 30, y 1 Cita al día? | Sí, hasta tener datos. Son contenido y no interfaz: cambiarlos no toca estas pantallas, pero `pointsPerLevel` no se sube con el juego abierto porque quitaría corazones a la vista. Decidido por el orquestador; pendiente de revisión del responsable de producto | Responsable de producto: puntos por pareja en la semana 2 y huevos en la semana 4 |

## Assumptions

Ni el PRD ni las respuestas del product owner lo fijaban; cada punto espera confirmación.

- **A-UX-1 – Fuentes:** Jersey 20 y Atkinson Hyperlegible, autoalojadas.
- **A-UX-2 – Especies:** nombres, siluetas y reparto 3 comunes, 2 raras, 1 muy rara y 2 de amistad.
- **A-UX-3 – Sin sonido** ni vibración en el MVP.
- **A-UX-4 – Etiquetas:** «Comida», «Limpieza», «Alegría», «Energía», en 5 segmentos.
- **A-UX-5 – Regalos:** comida y medicina se aplican al recibir; juguetes van a la Mochila. **Cerrada (2026-12-27):** así (D-E06-04). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **A-UX-6 – Emotes:** los seis listados. **Cerrada (2026-12-27):** así (D-E06-05). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **A-UX-7 – PIN y dispositivo:** nombres de Miembro y de Carogotchi de hasta 12 caracteres, y de Clan y de Familia de hasta 24. El PIN de 4 dígitos queda decidido ([AD-13](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-13--pin-de-4-dígitos-con-bloqueo-progresivo)). El dispositivo no guarda el Código de Familia, sino un pase que caduca a los 180 días sin uso y se invalida si se anula el código. Al tocar «Otra familia», la sesión termina y el pase se marca como liberado, sin borrarlo; el siguiente pase canjeado en ese dispositivo hereda su historial de dispositivo compartido ([AD-12](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-12--código-de-familia-y-pase-de-dispositivo), [AD-14](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-14--sesiones-opacas-y-dispositivo-compartido)).
- **A-UX-8 – Visto:** «Mientras no estabas» guarda la marca de visto por Miembro en el servidor (afecta a la arquitectura).
- **A-UX-9 – Muro:** incluye «ha enfermado», que E08 no lista pero UJ-3 necesita.
- **A-UX-10 – Ajustes:** «Menos movimiento» propio además del ajuste del sistema; no se guarda como dato personal (INV-6): vive en el dispositivo.
- **A-UX-11 – Recompensa de juego:** el momento y la frecuencia del Objeto ganado los fija E04. **Cerrada (2026-12-27):** uno con el primer cuidado del Día del Clan, un juguete con el primer «Jugar» del día, una tirita al nacer y un Objeto especial al hacerse adulto. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **A-UX-12 – Arte provisional:** tres dibujos fijos con insignia y escenario bastan hasta E03; la comprobación de lectura cero se hace con el arte de E03.
- **A-UX-13 – Refresco:** 60 s bastan para que dos dispositivos se vean al día; no hay aviso en directo.
- **A-UX-14 – Sin Carogotchi:** el huevo del nido es el de Musguín, porque antes de adoptar no hay Especie.
- **A-UX-15 – Tamaño de la Mochila:** con 9 Objetos no hace falta buscar, filtrar ni paginar.
- **A-UX-16 – Tamaño de las listas:** con 3 en casa y el ritmo previsto de Huevos, el sheet «Todos» no necesita buscar, filtrar ni paginar; una Familia cabe entera en los avatares de una ficha.
- **A-UX-17 – Insignia de descanso:** reutilizar `badge-sleep` no confunde, porque quien descansa está en su propio grupo, con la palabra «Descansando».
- **A-UX-18 – Tarjeta para instalar:** cerrar o recargar la aplicación con la tarjeta a la vista no cuenta como salir de Casa.
- **A-UX-19 – Navegadores con instalación:** solo Safari de iOS y los basados en Chromium ofrecen la entrada. Un navegador embebido en otra aplicación no se distingue de forma fiable.
- **A-UX-20 – Tamaño de las listas del Clan:** con las Familias y Miembros desplegables no hace falta buscar ni paginar.
- **A-UX-21 – Emotes recibidos:** hasta E08 el dueño no ve quién le ha visitado, ayudado o enviado algo; ve el estado nuevo de su Carogotchi y el juguete en su Mochila, sin punto de regalo.
- **A-UX-22 – Cita recibida sin E08:** el dueño ausente se entera por los corazones, la Alegría de su Carogotchi y su huevo en «Huevos esperando», sin aviso ni punto de regalo.
