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
  MU --> V
  CD --> E[Ficha de especie]
  H --> Y[Yo] --> AD[Mi Familia / Clan, según rol]
```

*Entrada y navegación principal.*

| Superficie | Se llega desde | Contiene | Épica |
|---|---|---|---|
| Código de Familia | Primer uso, o código anulado | Un campo y «Entrar» | E01 |
| Elegir perfil | Código válido; arranque en dispositivo conocido | Avatares y nombres de la Familia, «Soy nuevo» y «Otra familia» | E01 |
| PIN | Perfil elegido; sesión caducada | Teclado propio de 4 dígitos | E01 |
| **Casa** (pestaña 1, inicio) | PIN correcto | Tira de Mis Carogotchis, pantalla de la mascota, 4 medidores, 5 teclas | E02, E03 |
| Mis Carogotchis | Tira de Casa; «Todos» abre un sheet | Miniaturas con estado; elegir cambia la mascota de Casa | E05 |
| **Mochila** (2) | Pestaña; también como sheet al comer, curar o regalar | Objetos con cantidad | E04 |
| **Clan** (3) | Pestaña | Franja «Necesitan ayuda», luego Familias → Miembros → sus Carogotchis | E06 |
| Visita | Clan, Muro, ranking o resumen | Mascota ajena y sus Interacciones | E06, E07 |
| **Muro** (4) | Pestaña | Segmentos «Familia», «Clan» y «Ranking» | E08 |
| **Carodex** (5) | Pestaña | Segmentos «Mío» y «Familia»; ficha de especie | E05 |
| Mientras no estabas | Tras entrar, si hay novedades | Resumen de lo ocurrido | E06–E08 |
| Yo | Avatar de la cabecera | Nombre y avatar (con «Guardar»), «Cambiar PIN», «Menos movimiento», «Administrar el clan» (solo Administrador del Clan) y «Salir» | E01 |
| Mi Familia | Yo, solo Administrador de Familia | Miembros: añadir, renombrar (también sus Carogotchis), restablecer PIN, retirar. Sin acciones de código | E01 |
| Clan (administración) | Yo, solo Administrador del Clan | Nombre del Clan (cambiar), Familias (crear), códigos (emitir o sustituir, anular), cerrar las sesiones de una Familia, designar administradores, Miembros retirados (reactivar, historia 1.3) | E01 |

- **Nombre del Clan:** donde una pantalla con sesión nombra al Clan (los títulos de «Clan», de Clan (administración) y del Muro del Clan) usa el nombre guardado, dado al arrancar el juego y que el Administrador del Clan puede cambiar; la aplicación no lleva ninguno propio. Las etiquetas «Clan» de pestaña y segmento y frases como «quien lleva el clan» no cambian. Los nombres de Clan y de Familia admiten hasta 24 caracteres y pasan a dos líneas si no caben, sin recortarse.
- **Profundidad:** máximo tres niveles bajo una pestaña y un sheet o diálogo abierto a la vez. «Atrás» (botón visible y gesto del navegador) deshace un nivel y cierra primero el sheet.
- **Puntos de ruptura:** < 600 px, una columna. 600–1023 px, consola centrada y un panel lateral (Mis Carogotchis y últimas entradas del Muro). ≥ 1024 px, dos paneles (izquierda Mis Carogotchis y Mochila; derecha Muro). Los paneles duplican accesos; nunca son el único camino. La barra de pestañas permanece en la consola. En móvil apaisado, pantalla a la izquierda y teclas a la derecha.
- **Pasos de la entrada:** cada paso es una entrada del historial del navegador, sin datos (ni nombre, ni código ni PIN): atrás y adelante mueven un nivel. La elección obligada de un PIN no se puede saltar. Desde Casa, o tras recargar la página, atrás sale de la aplicación. Cada paso se abre arriba del todo, también al llegar con atrás o adelante, y abrir una pantalla no la desplaza hasta el elemento que recibe el foco; si la pantalla trae un mensaje, se ve el mensaje ([State Patterns](#state-patterns)).

Mockups: [entrada y PIN](./mockups/entrada-pin.html), [Casa](./mockups/casa.html), [Visita](./mockups/visita.html), [Carodex](./mockups/carodex.html), [Muro](./mockups/muro.html). Son ilustrativos: las especificaciones mandan.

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
| Teclas de cuidado | Comer, Baño, Jugar, Dormir y Curar, siempre en ese orden y sitio. Un toque actúa; se ve la animación y sube el medidor. Comer y Curar abren la Mochila como sheet si hay Objeto útil, con la opción básica gratis primera (A-12 del PRD). Curar solo se activa con el Carogotchi enfermo; desactivada, al tocarla dice «Está sano». Dormir alterna con «Arriba» (despertar; cabe en la tecla a 360 px) y la escena pasa a noche |
| Acción en curso | La tecla queda hundida y no admite segundo toque hasta la respuesta. La animación empieza al confirmar el servidor |
| Medidores | Comida (hambre), Limpieza (higiene), Alegría (felicidad) y Energía. Más segmentos siempre es mejor. Tocar uno muestra su nombre y resalta la tecla que lo sube. [ASSUMPTION: A-UX-4] |
| Pantalla de la mascota | Muestra una sola animación según prioridad: dormido, enfermo, triste, bien. Tocar la mascota reproduce `happy` si está bien; no cambia estadísticas |
| Huevo | Ocupa la pantalla con `wobble` y un medidor de «calor» hasta eclosionar. Solo se muestran las teclas que las reglas de E02 permitan. La eclosión es a pantalla completa, con «Ponle nombre» (máximo 12 caracteres) |
| Mis Carogotchis | Tira horizontal; la seleccionada con borde doble. Insignia de estado en cada una. El orden es estable: no se reordena por urgencia |
| Mochila | Rejilla de iconos con cantidad. Tocar: «Usar» o «Regalar». Lo usado o regalado desaparece |
| Interacciones (Visita) | Ayuda (Dar comida, Limpiar, Animar), Regalo, Cita y Emote. Cada botón muestra los usos restantes como cuadritos; agotado, sigue visible con una luna y «Mañana» (INV-8). No existen teclas que cambien nada más (INV-7) |
| Regalo | Elegir Objeto, confirmar. La comida y la medicina se aplican al Carogotchi visitado; los juguetes van a la Mochila de su dueño. La medicina solo se ofrece si está enfermo. [ASSUMPTION: A-UX-5] |
| Cita | Elegir un Carogotchi propio (no huevo), confirmar, y ver a los dos en la misma pantalla con los corazones subiendo. Se resuelve al momento |
| Emotes | Sheet con 6 iconos fijos: Hola, Corazón, ¡Ánimo!, Risa, ¡Bien! y Te echo de menos. Sin campo de texto. [ASSUMPTION: A-UX-6] |
| Clan | «Necesitan ayuda» lista enfermos y tristes, primero enfermos. Cada Familia se despliega a sus Miembros y cada Miembro a sus Carogotchis. La propia Familia va primera |
| Muro | Entradas: avatar, icono del hecho, sprite, frase corta y «Hoy», «Ayer» o día. Hechos: visita, Ayuda, Regalo, Cita, Emote, eclosión, evolución, huevo nuevo y ha enfermado. Tocar abre la Visita. Carga de 20 en 20 con «Ver más» |
| Ranking | Todas las Familias con posición, nombre y barra; la propia resaltada. Sin rojos ni flechas de bajada. La fórmula es de E08 (OQ-10) |
| Carodex | Descubierta: sprite, nombre, rareza. Por descubrir: silueta `ink` y «?»; las de amistad muestran corazones enlazados y «Nace de una amistad». En «Familia», avatares de quienes la tienen |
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
| Ficha de un Miembro (historia 1.3) | La misma en «Mi Familia» y en Clan (administración), donde quien lleva el clan la abre dentro de la Familia desplegada. El nombre es un botón que despliega la ficha debajo, sin pantalla ni paso de historial nuevos, y pueden quedar varias abiertas. Tiene «Renombrar», «Restablecer PIN» y «Retirar»; el botón de rol sigue siempre a la vista en la fila. La fila propia no tiene acciones: nombre y PIN se cambian en «Yo». **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-144, UXQ-145).** |
| Acciones sobre Miembros (historia 1.3) | «Añadir miembro» despliega «Nombre», «Elige su dibujo» y «Añadir»; «Renombrar» despliega «Nombre» y «Guardar», sin diálogo. «Restablecer»: «¿Restablecer el PIN de {nombre}? Tendrá que elegir otro.», «Restablecer» y «No». «Retirar»: «¿Retirar a {nombre}? Ya no podrá entrar.», «Retirar» y «No». «Reactivar»: «¿Reactivar a {nombre}? Volverá a su familia.», «Reactivar» y «No», y si era Administrador de Familia, «Volverá como administrador de su familia.». Errores: «Ese nombre no vale», «Ese nombre ya está» y, al añadir, «La familia está completa». «Hecho» tras renombrar y, para quien lleva el clan, tras retirar (quien administra la Familia lee «Avisa a quien lleva el clan»); tras añadir, restablecer y reactivar lo confirma la pantalla del PIN temporal. Si se perdió la respuesta de un alta, al reintentar sale «Ese nombre ya está» (o «La familia está completa» si ocupó la última plaza) y la lista se vuelve a leer, para usar «Restablecer PIN». **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-146 a UXQ-148).** |
| PIN temporal a la vista (historia 1.3) | Ocupa la pantalla, con el nombre del Miembro de título, las cuatro cifras en la fuente de lectura, «Solo se ve ahora» y «Atrás». Sin «Copiar»: se dice en persona. **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-149).** |
| Miembros retirados (historia 1.3) | «Miembros retirados» despliega la lista en Clan (administración), tras el PIN si hace falta. Primero los más recientes, 100 como máximo, con el rol en palabras y la fecha como «3 dic». Vacía no dice nada. Después de retirar, si la Familia no tenía código vigente no se pregunta «¿Cambiar también el código?»; la pregunta es un diálogo con «Ahora no» enfocado y, en la Familia propia, «Es tu familia. Apunta el código nuevo: lo necesitarás para volver a entrar.». Si tras reactivar la Familia no tiene código vigente, se lee «No tiene código. Emite uno para que pueda entrar.». **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-150 a UXQ-152).** |
| Acciones que ya no se pueden (historia 1.3) | A un Miembro con PIN temporal no se le nombra administrador: «Primero tiene que entrar y elegir su PIN.». Renombrar o restablecer a quien se ha retirado entretanto dice «No ha podido ser», sin «Reintentar», y la lista se vuelve a leer. Un `forbidden` sobre el Miembro elegido, mientras quien actúa sigue siendo administrador, mantiene la pantalla, dice «No ha podido ser» y vuelve a leer la lista. **Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-153, UXQ-154).** |

### Mientras no estabas

El social es asíncrono, así que el regreso es un momento propio.

1. Al entrar, si hay hechos sobre mis Carogotchis desde la última vez que los vi, aparece una pantalla antes de Casa.
2. Orden: huevo de amistad o eclosión (a pantalla completa, uno a uno), luego una fila por persona: avatar, iconos de lo que hizo y cantidad («Sara: 2 ayudas, 1 regalo, ❤»), y al final cómo están ahora mis Carogotchis.
3. Máximo 5 filas y «Ver todo en el Muro».
4. Cada fila permite «Responder» con un Emote (cuenta para su Límite diario).
5. «¡Vale!» cierra y marca como visto para el Miembro en todos sus dispositivos. Si se cierra la aplicación antes, vuelve a salir.
6. Tras cerrar, Casa muestra los efectos: el regalo en la escena durante esa sesión y la insignia en las mascotas visitadas.

El autor de una Interacción ve su resultado al momento. El dueño lo ve aquí; en la Cita, ve reproducida la escena con los dos Carogotchis. [ASSUMPTION: A-UX-8]

## State Patterns

| Estado | Superficie | Tratamiento |
|---|---|---|
| Bien | Mascota | `idle`, cielo despejado y sol |
| Triste | Mascota | `sad`, nube con lluvia e insignia de gota; la tecla que hace falta parpadea dos veces y queda marcada |
| Enfermo | Mascota | `ill`, manta, termómetro, `badge-sick`; Curar resaltada. Nunca hay muerte ni plazo (INV-5) |
| Dormido | Mascota | `sleep`, escena de noche, «Z»; la tecla dice «Arriba» |
| Carga inicial | Todas | Huevo que se mece y «Un momento…»; a los 10 s, «Reintentar» |
| Carga parcial | Listas | Cajas `mist` con la forma final, sin destellos |
| Sin Carogotchi | Casa | Huevo en un nido y «Adoptar mi huevo» |
| Mochila vacía | Mochila | «¡Juega y gana cosas!» y botón a Casa |
| Muro vacío | Muro | «Aún no ha pasado nada» y botón «Visitar» |
| Carodex inicial | Carodex | 8 siluetas y contador «0 de 8» |
| Nadie necesita ayuda | Clan | «¡Todos están bien!» |
| Familia sin mascotas | Clan | Avatares y «Aún sin Carogotchi» |
| Sin conexión | Todas | Banda «No hay conexión» con el icono de píxel de señal tachada ([provisional](./DESIGN.md)), para que se entienda sin leer; acciones desactivadas con el estilo desactivado de [DESIGN.md](./DESIGN.md#components), sin atenuar la pantalla; reintento automático. La banda no desplaza el teclado de PIN: la pantalla ocupa el alto que queda y el teclado va fijo abajo (salvo en una ventana de menos de 480 px de alto, ver [Teclado de PIN](#component-patterns)) |
| Error al actuar | Teclas, Interacciones | La tecla se levanta, `toast` «No ha podido ser» y «Reintentar». Nunca se finge el éxito |
| El estado cambió | Cualquiera | Si otro actuó antes (Objeto ya usado, ya curado): refrescar y explicar en una frase («¡Ya está curado!») |
| Límite agotado | Visita | Ver [Interacciones](#component-patterns) |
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
| Casa provisional (hasta que llegue la mascota) | Casa | En la cabecera, el botón del avatar, llamado «Yo», y el nombre; debajo, «Estamos preparando el juego. Vuelve pronto.». «Salir» está en Yo. **Corrección: antes «Salir» figuraba en la cabecera. Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-35).** |
| Sesión caducada | Cualquiera | Vuelve a PIN del mismo perfil; si el servidor dice que caducó (`details.reason` `expired`), con la línea «Ha pasado mucho tiempo. Escribe tu PIN otra vez» encima del teclado, y si se cerró por otro motivo, sin ella. La línea va en la misma tarjeta que los demás avisos, con el signo «!», y se escribe en una región viva que ya estaba en la página, para que se anuncie. Solo se ve si la sesión caducada es la del perfil al que la web devuelve: si otra pestaña del mismo navegador ha entrado, salido o probado un PIN mientras tanto, no se muestra ninguna línea hasta que esta pestaña vuelva a entrar o se recargue (las pestañas se avisan en memoria; no se guarda nada). Sigue mientras se escribe el PIN, también encima de «Un momento…», y se va con la primera respuesta; cualquier otro mensaje de PIN la sustituye, «No ha podido ser» incluido. No aparece tras recargar la página, al elegir un perfil a mano, al volver con adelante del navegador ni con una sesión cerrada; al entrar, a la pantalla de origen. El perfil se recuerda solo en memoria: tras recargar la página se llega a «Elegir perfil». Una pantalla abierta lo nota cuando vuelve a verse o vuelve la conexión, con una comprobación que no renueva la sesión. Una ventana que recupera el foco, o a la que otra avisa de un cambio, comprueba de quién es la sesión y, si es de otro perfil, pasa a mostrar ese (UXQ-37). El quinto PIN erróneo del teclado de administración es la excepción: lleva a «Elegir perfil» ([Component Patterns](#component-patterns), «Administración»). Caduca a los 90 días sin uso (365 como máximo) o, en un dispositivo compartido, a los 30 minutos sin uso ([AD-14](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-14--sesiones-opacas-y-dispositivo-compartido)) |
| Miembro retirado | Todas | Él y sus Carogotchis desaparecen de perfiles, listas, Visitas, Carodex de Familia y ranking. Sus entradas del Muro siguen, sin abrir la Visita ni ofrecer «Responder». En su dispositivo, la sesión se cierra y vuelve a Elegir perfil, donde ya no está |
| Sin permiso | Rutas de administración o datos ajenos | «Aquí no se puede pasar» y botón «Casa» (INV-1, INV-7, INV-11). Las pantallas no tienen dirección: se ve cuando el servidor responde `forbidden` a una pantalla de administración (UXQ-33) |
| Foco | Todas | `focus-ring` visible siempre que se navega con teclado |
| Acción destructiva | Anular código, retirar Miembro, restablecer PIN; además, sustituir un código, cerrar sesiones y quitar un administrador | Diálogo con la consecuencia; botón seguro enfocado por defecto. La consecuencia cabe en una frase salvo en «Anular» y en la Familia propia ([Component Patterns](#component-patterns), «Confirmaciones de administración»). **Corrección: antes solo se listaban las tres primeras y «en una frase». Decidido por el orquestador; pendiente de revisión del responsable de producto (UXQ-32).** |

## Interaction Primitives

- **Tocar** es el único gesto necesario. Deslizar solo desplaza listas; nada depende de pulsación larga, arrastre o doble toque.
- Confirmación solo cuando se gasta algo o no hay vuelta atrás (Regalo, Cita, usar un Objeto, administración). Cuidar no confirma.
- Animaciones de acción de 2 s como máximo; no bloquean la navegación.
- Cambiar de pestaña conserva la mascota elegida y la posición de la lista.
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
- **Comprobación de lectura cero (E03):** con la etiqueta tapada, un niño de unos 6 años distingue bien, triste, enfermo y dormido y encuentra qué tecla da de comer. Probar con fotogramas quietos y animados.

## Key Flows

### UJ-1 – Una familia entra en el juego

Marta recibe el código por la mensajería de siempre; Leo tiene 8 años.

1. Marta escribe el Código de Familia y toca «Entrar».
2. Toca «Soy nuevo», pone nombre, elige avatar y fija su PIN dos veces. Entra como Miembro. Después, el Administrador del Clan la designa Administradora de su Familia (A-14 del PRD) y ella vuelve a escribir su PIN.
3. Leo, en su móvil, escribe el código, toca «Soy nuevo», elige avatar y PIN.
4. Casa muestra un huevo en un nido. Leo toca «Adoptar mi huevo».
5. Leo lo cuida; el medidor de calor se llena.
6. **Clímax:** el huevo se agrieta, sale la cría animada y Leo le pone nombre.

Fallos: código no válido; PIN que no coincide («No son iguales»); sin conexión al adoptar (el huevo sigue en el nido).

### UJ-2 – Un día cualquiera con premio

Leo, después del colegio.

1. Toca su avatar y marca el PIN. No hay novedades: va a Casa.
2. Comida a 1 segmento con «!» y la escena triste. Toca Comer y elige la comida básica. `eat`, el medidor sube.
3. Toca Baño: burbujas. Toca Jugar: `happy`.
4. `toast` «¡Has ganado una pelota!»; la pestaña Mochila muestra el punto de regalo.
5. Otro día, la racha concede un huevo: pantalla de premio y «Ver huevo».
6. Lo cuida desde Mis Carogotchis hasta que eclosiona.
7. **Clímax:** «¡Nueva especie!» y su silueta en el Carodex se llena de color; en «Familia» aparece el avatar de Leo.

Fallo: la acción no llega al servidor; la tecla se levanta y ofrece «Reintentar».

### UJ-3 – Un rescate que acaba en amistad

Sara, prima de Leo y de otra Familia. Leo está de campamento.

1. Sara abre Muro → «Clan» y ve «Musgo ha enfermado» (también en Clan → «Necesitan ayuda»).
2. Toca la entrada: se abre la Visita con Musgo bajo la manta.
3. Toca «Ayudar»: dar comida, limpiar. Los cuadritos de uso bajan.
4. Toca «Regalo», elige una medicina de su Mochila y confirma.
5. Si agota el Límite, los botones muestran la luna y «Mañana»; vuelve otro día.
6. Musgo se recupera. Sara toca «Cita», elige a Chispa y ven subir los corazones.
7. Tras más Citas, el medidor de Amistad se llena: huevo de amistad para Sara.
8. **Clímax:** Leo vuelve, entra y la pantalla «Mientras no estabas» le muestra el huevo de amistad y «Sara te ha ayudado», sin que haya tenido que estar conectado.

Fallos: otro familiar la cura antes («¡Ya está curado!»); Sara sin medicina (la Ayuda básica sigue disponible).

### UX-4 – Un PIN olvidado

1. Leo no recuerda su PIN. Marta entra, abre Yo → «Mi Familia».
2. Toca a Leo → «Restablecer PIN» y confirma. Si hace más de 10 minutos que escribió su PIN, antes lo escribe otra vez.
3. Marta ve un PIN temporal una sola vez y se lo dice a Leo en persona.
4. Leo toca su avatar y escribe el PIN temporal.
5. La aplicación le obliga a elegir un PIN nuevo, dos veces.
6. **Clímax:** Leo ve a su Carogotchi, sin ayuda técnica.

Fallo: si quien olvida el PIN es Administradora de Familia, otra administradora de la Familia no puede restablecerlo; la pantalla dice «Pide ayuda a quien lleva el clan».

## Responsive & Platform

Definido en [Information Architecture](#information-architecture). Navegadores móviles actuales (Android e iOS) y de escritorio. La orientación no se bloquea.

## Open Questions

| ID | Pregunta | Valor de trabajo aquí | Quién y cuándo |
|---|---|---|---|
| UXQ-1 | Catálogo y autoría del arte (OQ-2) | 8 especies, arte en el repositorio | Product owner, antes de E03 |
| UXQ-2 | ¿Qué cuidados admite un Huevo y cómo se ve su avance? (OQ-5) | Medidor de calor; teclas según reglas | E02 |
| UXQ-3 | ¿La medicina regalada cura sola o hace falta más? ¿La comida regalada se aplica o se guarda? (OQ-6) | Se aplica al momento | E06 |
| UXQ-4 | Límites diarios, y si Ayudar cuenta como uno o por acción (OQ-8) | Cuadritos; mockups con 3 ilustrativos | E06 |
| UXQ-5 | Longitud del PIN, intentos y duración de sesión (OQ-4) | **Cerrada:** 4 dígitos, bloqueo progresivo y sesión según el dispositivo ([AD-13](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-13--pin-de-4-dígitos-con-bloqueo-progresivo), [AD-14](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-14--sesiones-opacas-y-dispositivo-compartido)) | Cerrada por la arquitectura |
| UXQ-6 | ¿Qué se ve de un Miembro retirado? (OQ-3) | **Cerrada:** nada. Él y sus Carogotchis desaparecen de las listas; las entradas pasadas del Muro se quedan. Solo el Administrador del Clan lo ve, en Miembros retirados, y puede reactivarlo ([AD-20](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-20--retirada-reversible-y-congelación)) | Cerrada por el product owner |
| UXQ-7 | Tope de Carogotchis por Miembro (OQ-7) | La tira y el sheet admiten cualquier número | E05 |
| UXQ-8 | ¿«Jugar» será un minijuego? | Un toque con animación | E02/E04 |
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

**Historia 1.3.** UXQ-144 a UXQ-154 son decisiones ya construidas: «Decidido por el orquestador; pendiente de revisión del responsable de producto». El valor de trabajo es lo que hace la web hoy. La numeración salta de UXQ-49 a UXQ-144 porque las épicas E02 a E10 ya usan UXQ-50 a UXQ-143.

| ID | Pregunta | Valor de trabajo aquí | Quién y cuándo |
|---|---|---|---|
| UXQ-144 | ¿Quien lleva el clan gestiona a los Miembros dentro de la Familia desplegada, con la misma ficha que «Mi Familia», y varias fichas abiertas a la vez? | [Component Patterns](#component-patterns), «Ficha de un Miembro» | Responsable de producto |
| UXQ-145 | ¿La ficha propia queda sin acciones, porque nombre y PIN se cambian en «Yo»? | [Component Patterns](#component-patterns), «Ficha de un Miembro» | Responsable de producto |
| UXQ-146 | ¿Se aprueban los textos de alta y renombrado: «Añadir miembro», «Nombre», «Elige su dibujo», «Añadir», «Renombrar» y «Guardar»? | [Component Patterns](#component-patterns), «Acciones sobre Miembros» | Responsable de producto |
| UXQ-147 | ¿Se aprueban los diálogos de restablecer, retirar y reactivar, incluida la frase sobre quien vuelve como administrador? | [Component Patterns](#component-patterns), «Acciones sobre Miembros» | Responsable de producto |
| UXQ-148 | Tras un alta sin respuesta, ¿basta con «Ese nombre ya está» (o «La familia está completa») y releer la lista? | [Component Patterns](#component-patterns), «Acciones sobre Miembros» | Responsable de producto |
| UXQ-149 | ¿El PIN temporal se muestra una sola vez, sin «Copiar» y con las cifras en la fuente de lectura? | [Component Patterns](#component-patterns), «PIN temporal a la vista» | Responsable de producto |
| UXQ-150 | ¿Valen el orden, el formato de fecha sin año, el tope de 100 sin paginar, el rol en palabras y la lista vacía sin texto? | [Component Patterns](#component-patterns), «Miembros retirados» | Responsable de producto |
| UXQ-151 | ¿Se omite la pregunta por el código si la Familia no tenía ninguno vigente, y se aprueban los textos de la pregunta? | [Component Patterns](#component-patterns), «Miembros retirados» | Responsable de producto |
| UXQ-152 | ¿Se aprueba «No tiene código. Emite uno para que pueda entrar.» tras reactivar en una Familia sin código? | [Component Patterns](#component-patterns), «Miembros retirados» | Responsable de producto |
| UXQ-153 | ¿Se aprueba que un Miembro con PIN temporal no pueda ser administrador, y su texto? | [Component Patterns](#component-patterns), «Acciones que ya no se pueden» | Responsable de producto |
| UXQ-154 | ¿Basta con «No ha podido ser» y releer la lista cuando el Miembro se ha retirado o ha cambiado de cargo entretanto? | [Component Patterns](#component-patterns), «Acciones que ya no se pueden» | Responsable de producto |

## Assumptions

Ni el PRD ni las respuestas del product owner lo fijaban; cada punto espera confirmación.

- **A-UX-1 – Fuentes:** Jersey 20 y Atkinson Hyperlegible, autoalojadas.
- **A-UX-2 – Especies:** nombres, siluetas y reparto 3 comunes, 2 raras, 1 muy rara y 2 de amistad.
- **A-UX-3 – Sin sonido** ni vibración en el MVP.
- **A-UX-4 – Etiquetas:** «Comida», «Limpieza», «Alegría», «Energía», en 5 segmentos.
- **A-UX-5 – Regalos:** comida y medicina se aplican al recibir; juguetes van a la Mochila.
- **A-UX-6 – Emotes:** los seis listados.
- **A-UX-7 – PIN y dispositivo:** nombres de Miembro y de Carogotchi de hasta 12 caracteres, y de Clan y de Familia de hasta 24. El PIN de 4 dígitos queda decidido ([AD-13](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-13--pin-de-4-dígitos-con-bloqueo-progresivo)). El dispositivo no guarda el Código de Familia, sino un pase que caduca a los 180 días sin uso y se invalida si se anula el código. Al tocar «Otra familia», la sesión termina y el pase se marca como liberado, sin borrarlo; el siguiente pase canjeado en ese dispositivo hereda su historial de dispositivo compartido ([AD-12](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-12--código-de-familia-y-pase-de-dispositivo), [AD-14](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-14--sesiones-opacas-y-dispositivo-compartido)).
- **A-UX-8 – Visto:** «Mientras no estabas» guarda la marca de visto por Miembro en el servidor (afecta a la arquitectura).
- **A-UX-9 – Muro:** incluye «ha enfermado», que E08 no lista pero UJ-3 necesita.
- **A-UX-10 – Ajustes:** «Menos movimiento» propio además del ajuste del sistema; no se guarda como dato personal (INV-6): vive en el dispositivo.
- **A-UX-11 – Recompensa de juego:** el momento y la frecuencia del Objeto ganado los fija E04.
