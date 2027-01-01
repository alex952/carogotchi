---
type: epic
title: "Invitar con un código QR"
parent: initiative-caromagotchi
covers: ["CAP-1"]
okrs: [OKR-1]
invariants: [INV-1, INV-2, INV-6, INV-10, INV-11]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md"]
companions: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-invitar-con-qr/arch-epic-invitar-con-qr/arch-epic-invitar-con-qr.md", "_bmad-output/initiative-caromagotchi/tickets/epic-invitar-con-qr/arch-epic-invitar-con-qr/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-invitar-con-qr/ux-epic-invitar-con-qr/ux-epic-invitar-con-qr.md"]
after: []
refined: true
risk: high
---

# Invitar con un código QR

## Decisiones

La petición del responsable de producto: «me gustaría poder generar QR codes para incluir gente a la familia o para crear una nueva familia dentro del clan con permisos admin».

Las cinco primeras son suyas.

- **D-E12-01:** El código QR para unirse a una Familia lo genera quien administra esa Familia. Quien lo escanea abre el juego con el código ya puesto y solo elige nombre y PIN. **Decidido por el responsable de producto el 2027-01-01.**
- **D-E12-02:** El código QR para crear una Familia nueva en el Clan lo genera el Administrador del Clan. Quien lo escanea crea la Familia y queda como su Administrador. **Decidido por el responsable de producto el 2027-01-01.**
- **D-E12-03:** Solo los administradores generan códigos QR. **Decidido por el responsable de producto el 2027-01-01.**
- **D-E12-04:** El orden es E09, E12, E11, la historia 1.6 y, tras el lanzamiento, E10. **Decidido por el responsable de producto el 2027-01-01.**
- **D-E12-05:** Una sola pull request por épica, con todas sus historias, siempre que se pueda. **Decidido por el responsable de producto el 2027-01-01.**

Las ocho siguientes responden a PQ-E12-1 a PQ-E12-8. También son suyas.

- **PQ-E12-1 – Quién invita:** el Administrador de una Familia invita a la suya sin pasar por el Administrador del Clan, con una invitación propia que caduca. Es un permiso nuevo. **Decidido por el responsable de producto el 2027-01-01.**
- **PQ-E12-2 – Cuánto vale la de unirse:** 7 días y 20 dispositivos. **Decidido por el responsable de producto el 2027-01-01.**
- **PQ-E12-3 – Cuánto vale la de crear una Familia:** 3 días y un solo uso. **Decidido por el responsable de producto el 2027-01-01.**
- **PQ-E12-4 – A dónde se llega:** a la lista de perfiles, con «Soy nuevo». Precisa D-E12-01. **Decidido por el responsable de producto el 2027-01-01.**
- **PQ-E12-5 – Quién pone el nombre:** quien llega; el Administrador del Clan puede cambiarlo. **Decidido por el responsable de producto el 2027-01-01.**
- **PQ-E12-6 – Cuántas Familias:** 20 como máximo. **Decidido por el responsable de producto el 2027-01-01.**
- **PQ-E12-7 – El Muro:** las llegadas no se cuentan. **Decidido por el responsable de producto el 2027-01-01.**
- **PQ-E12-8 – Una Familia creada por error:** se deja sin acceso y se le cambia el nombre; no se borra. **Decidido por el responsable de producto el 2027-01-01.**

Confirmó además que toda la épica va en una sola pull request (D-E12-05). Contexto que dio ese día: el Clan real tendrá probablemente 4 Familias y unas 20 personas; los límites se quedan como están.

Las siguientes las puede cambiar el responsable de producto.

- **D-E12-06 – Una invitación propia para unirse, no el Código de Familia.** El enlace y el código QR llevan un secreto nuevo que cuelga del código vigente de la Familia. Alternativas: meter en el código QR el Código de Familia o dejar que el Administrador de Familia emita códigos. Motivo: D1 solo guarda el HMAC del código, así que nadie puede volver a enseñarlo, y emitir otro en cada código QR mataría el que ya se hubiera repartido. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E12-07 – El secreto viaja en el fragmento.** `https://<subdomain>.example/#…`. La web lo lee, lo quita de la barra y del historial de la pestaña con `replaceState` y lo guarda solo en memoria. Alternativas: una ruta o un parámetro. Motivo: lo que va detrás de `#` no llega al servidor, a un intermediario, a un registro ni a `Referer`. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E12-08 – Abrir el enlace no hace nada.** Canjear exige un toque, y con una sesión abierta se avisa antes. Alternativas: entrar directamente. Motivo: canjear cierra la sesión de ese navegador (AD-14), y en una tableta compartida echaría a un hermano sin querer. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E12-09 – Dos formas de secreto.** Unirse: 10 caracteres como los del Código de Familia, que también se pueden escribir en el mismo campo. Crear una Familia: 128 bits o más, solo en el enlace. Ese campo acepta además un enlace pegado. Alternativas: un único formato largo. Motivo: la aplicación instalada en iPhone no comparte nada con Safari y necesita algo que se pueda escribir; lo que da un cargo no. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E12-10 – Una tabla `invitations` que solo se añade.** Guarda tipo, Familia y código del que cuelga (vacíos al crear una Familia), HMAC con pepper y prefijo propio, quién la creó por id, creación, caducidad, usos, estado y `version`. Alternativas: columnas nuevas en `family_codes`. Motivo: un código no caduca ni cuenta usos, y AD-19 solo permite añadir. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E12-11 – La invitación vive lo que vive quien la sostiene.** Cae al sustituir o anular el código de la Familia y cuando quien la creó pierde el cargo o se retira. Sin código vigente no se puede invitar. Alternativas: que sea independiente. Motivo: el pase ya apunta a un código (`family_code_id`), y así el Administrador del Clan conserva la llave de todo con lo que ya existe. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E12-12 – Una viva por Familia para unirse y 5 por Clan para crear.** Crear otra para unirse sustituye a la anterior, con aviso, y cada administrador crea 20 al día como mucho. Alternativas: una lista sin tope. Motivo: cuantas menos puertas abiertas, menos que vigilar. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E12-13 – Se gasta en el lote que da el acceso.** Una guarda con nombre comprueba estado, caducidad y usos dentro de `commitBatch`, y el mismo lote suma el uso. Alternativas: comprobar antes y escribir después. Motivo: es la única forma de que dos usos a la vez no pasen los dos (AD-5). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E12-14 – Una sola negativa y el límite que ya hay.** Caducada, anulada, gastada o inventada responden igual y cuentan en el límite por cliente del canje. Alternativas: explicar el motivo. Motivo: el motivo confirma a un desconocido que el enlace existió. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E12-15 – El secreto se ve una vez.** Al cerrar la pantalla no se puede volver a enseñar; la lista dice plazo y usos. Alternativas: guardarlo cifrado para repetirlo. Motivo: es lo que ya hace el Código de Familia, y una copia robada de D1 no abre nada. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E12-16 – Anular no echa a nadie.** Quien ya entró sigue; para echar están retirar, anular el código y cerrar sesiones. Alternativas: anular también los pases nacidos de la invitación. Motivo: es la regla de AD-12, y separar pases por invitación dejaría fuera a familiares que entraron bien. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E12-17 – Crear la Familia es un solo lote.** Familia, código, pase, Administrador de Familia, sesión e invitación gastada, o nada. El código nace sin que nadie lo vea, y el Administrador del Clan puede emitir otro. Alternativas: crear la Familia al abrir el enlace. Motivo: no deja Familias vacías ni invitaciones gastadas a medias. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E12-18 – Un generador de QR propio.** Función pura en la web, solo modo de bytes, corrección M y versiones 1 a 10, pintada con elementos SVG en la página. Un decodificador ajeno, solo de desarrollo, la comprueba. Alternativas: una librería pequeña incluida en el build, que es el plan B si el generador no converge en dos intentos. Motivo: no añade dependencias de producción, peticiones ni cambios de CSP. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E12-19 – El código QR es siempre `ink` sobre `cream`.** Sin dibujo en el centro, con 4 módulos de margen y píxeles enteros. Alternativas: colores del juego o un Carogotchi en medio. Motivo: ya parece pixel art, da un contraste de 13,97:1 y las cámaras fallan con códigos invertidos o tapados. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E12-20 – Registro con ids y nada más.** Se añaden sucesos de seguridad de crear, usar y anular una invitación; `member_joined` y `family_created` siguen igual. Alternativas: no anotarlo. Motivo: permite investigar una filtración sin guardar secretos ni nombres (AD-16). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E12-21 – Tres historias en serie.** Enlace, código QR y Familia nueva. Alternativas: juntar las dos primeras o partir la tercera. Motivo: la primera concentra el riesgo y se puede revisar sin arte, y la segunda no toca la API. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E12-22 – La épica lleva diseño completo.** La fase 1 escribe `arch-epic`, `contract.yaml` y `ux-epic`. Alternativas: omitirlos como en E11. Motivo: hay tabla, rutas, permisos y pantallas nuevas. Decidido por el orquestador; pendiente de revisión del responsable de producto.

Al refinar, el 2027-01-01, el orquestador tomó **D-E12-23 a D-E12-39**, también pendientes de su revisión; su texto, con las alternativas, está en [«Decisiones al refinar» del diseño](./arch-epic-invitar-con-qr/arch-epic-invitar-con-qr.md#decisiones-al-refinar). Ninguna de las anteriores ha resultado errónea. Tres se precisan: D-E12-11 (perder el cargo anula la invitación para siempre y restablecer el PIN también, D-E12-26 y D-E12-39), D-E12-12 (sustituir exige saber cuál se sustituye, D-E12-25) y el arte («Compartir» usa un dibujo ya aprobado, D-E12-31).

### Lo que hay hoy y lo que cambia

Leído en el código en `9f9ae50`.

| Hoy | Qué pide la petición | Cambio más pequeño |
| --- | --- | --- |
| Hay tres papeles: Miembro, Administrador de Familia y un único Administrador del Clan | Nada nuevo | Ninguno |
| Solo el Administrador del Clan emite y anula códigos (OQ-12, AD-12); «Mi Familia» no tiene acciones de código | Que invite quien administra la Familia | Permiso nuevo para crear, ver y anular invitaciones de la propia Familia; los códigos siguen igual (PQ-E12-1) |
| El código se ve una vez al emitirlo y D1 guarda solo su HMAC | Enseñarlo como código QR cuando haga falta | Una invitación con secreto propio (D-E12-06) |
| Una Familia la crea vacía el Administrador del Clan; quien entra es siempre Miembro y el cargo se da después | Que quien escanea la cree y la administre | Un comando nuevo que hace las dos cosas en un lote (D-E12-17) |
| Un perfil nuevo exige un Código de Familia válido (INV-2) | Entrar y crear Familia sin escribirlo | INV-1 e INV-2 pasan a hablar de código o invitación válidos: lo cambia el responsable de producto en el PRD |
| No se puede cambiar el nombre de una Familia ni borrarla | Que el nombre lo ponga otra persona | Cambiar el nombre (PQ-E12-5); borrar queda fuera (PQ-E12-8) |

### Preguntas abiertas para el responsable de producto

PQ-E12-1 a PQ-E12-8 están cerradas (arriba). Al refinar han salido dos, que nadie ha respondido de forma provisional:

| ID | Pregunta | Opciones y consecuencias | Bloquea | Recomendación |
| --- | --- | --- | --- | --- |
| PQ-E12-9 | ¿Qué ve quien acaba de crear su Familia? Ahora lleva una Familia vacía y el botón de invitar está en «Yo», «Mi Familia» | A: una pantalla «¡Familia creada!» con «Invitar a los míos», que va a «Mi Familia», y «A jugar», que va a Casa. Una pantalla más, una sola vez. B: directo a Casa, como cualquiera: nada que construir, pero tendrá que encontrar solo cómo invitar. C: directo a «Mi Familia»: invita enseguida, pero empieza por la administración y no por su huevo | El commit de contratos de la 12.3 | A |
| PQ-E12-10 | ¿Cuántas invitaciones para unirse puede tener vivas una Familia? El código QR se ve una sola vez: quien lo envía el lunes a la abuela y quiere enseñar otro el martes al tío, deja sin valor el de la abuela | A: una. Menos que vigilar y un solo botón para cerrarlo todo; el segundo día hay que reenviar el mensaje del chat o volver a avisar a quien faltaba. B: hasta 3: nadie se queda fuera, a cambio de una lista en cada Familia y de tres enlaces que anular. C: una, que se puede volver a enseñar: lo más cómodo, pero el servidor tendría que guardar el secreto cifrado, y quien robara la base y la clave tendría enlaces que abren | Nada: la tabla admite A y B. Mejor antes de las pantallas de la 12.1 | A, y pasar a B si molesta los primeros días |

## Description

Un administrador enseña un código QR y quien lo escanea entra en su Familia o crea una Familia nueva en el Clan. La pidió el responsable de producto y no está en el Epic Map del PRD.

**Por qué ahora.** La apertura mete en pocos días a todas las familias del clan. Hoy cada persona escribe diez caracteres dictados o copiados de un chat, y cada Familia nueva necesita al Administrador del Clan dos veces. Va antes de E11 para que la revisión de seguridad cubra también esta vía de entrada.

**Qué añade.** Enlaces de invitación, su código QR, una pantalla de llegada, un recorrido para crear una Familia y la lista de invitaciones del Clan. Escribir el código a mano sigue funcionando.

## Outcome

Una familia entera entra en el juego el primer día apuntando con la cámara, sin dictar códigos y sin que el Administrador del Clan tenga que estar delante.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | **Familias activas:** % de Familias con al menos un Miembro que cuida o interactúa en la semana | 0 | 60 % | 80 % | 100 % | Consulta semanal del registro de Actividad por Familia | S1 |

E12 quita un obstáculo para entrar; no añade instrumentación. Banda objetivo: Good.

## Invariants

- **INV-1 – Acceso solo del clan:** SI una petición no pertenece a la sesión de un Miembro, ENTONCES el Sistema deberá denegar el acceso a los datos del Clan. Única excepción: tras presentar un Código de Familia válido, se ven los nombres y avatares de esa Familia para elegir perfil (A-6).
- **INV-2 – Sin registro público:** SI una persona intenta crear un perfil sin un Código de Familia válido, ENTONCES el Sistema deberá rechazar la creación.
- **INV-6 – Datos personales mínimos:** El Sistema deberá guardar como únicos datos personales de un Miembro su nombre visible y su avatar. El PIN es una credencial y nunca se muestra.
- **INV-10 – Estado compartido único:** El Sistema deberá resolver toda acción contra el estado compartido del Clan, nunca contra una copia guardada en un dispositivo. Esta regla deja abierto el camino al tiempo real (A-8).
- **INV-11 – Administración acotada:** SI un Administrador de Familia intenta gestionar a un Miembro de otra Familia, ENTONCES el Sistema deberá rechazar la operación.

En INV-1 e INV-2, esta épica lee «Código de Familia válido» como «Código de Familia o invitación válidos». El texto lo cambia el responsable de producto (ver Notes).

## Recorridos

```mermaid
flowchart TD
  A["Administrador toca «Invitar»"] --> Q["Código QR, código y enlace"]
  Q --> L["Llegada: nada cambia hasta tocar"]
  L --> V{"¿Vale?"}
  V -- No --> X["La misma negativa siempre"]
  V -- "Unirse" --> P["Elegir perfil o «Soy nuevo»"] --> J["Casa"]
  V -- "Crear Familia" --> F["Nombre de la Familia, nombre, dibujo y PIN"] --> J
```

*Los dos tipos de invitación comparten todo menos lo que se pide al llegar.*

## Pantallas y textos propuestos

Resumen: los estados y los textos exactos los fija el [diseño de pantallas](./ux-epic-invitar-con-qr/ux-epic-invitar-con-qr.md), que manda sobre esta tabla. **Ninguna pantalla ni dibujo nuevo se sube sin la aprobación del responsable de producto.**

| Pantalla | Dónde | Propuesta de texto | Historia |
| --- | --- | --- | --- |
| «Invitar» | «Mi Familia» y la tarjeta de cada Familia en la administración del Clan | «Invitar». Con otra viva: «¿Hacer otra? La anterior deja de valer.» Sin código: «Falta el código. Pídelo a quien lleva el clan.» | 12.1 |
| Invitación viva | La misma tarjeta | «Vale hasta el 8 ene», «Han entrado 2 dispositivos», «Hacer otra» y «Anular» | 12.1 |
| Llegada para unirse | Al abrir el enlace | «¡Te invitan a jugar!», «Entrar» y «Ahora no». Con sesión: «Ahora juega Leo. Si entras, saldrá.», «Seguir con Leo» y «Entrar» | 12.1 |
| Negativa | Al tocar «Entrar» o «Empezar» | «Este enlace ya no vale. Pide otro.» | 12.1 |
| Código QR | Pantalla completa, como la del código de hoy | «Apunta con la cámara», el código para escribir, «Copiar enlace», «Compartir», «Solo se ve ahora», «Quien lo tenga puede entrar» | 12.2 |
| «Invitar a una familia nueva» e «Invitaciones» | Administración del Clan | «Para un adulto. Llevará su familia. Vale una vez.» Estados: «Pendiente», «Usada», «Caducada», «Anulada» | 12.3 |
| Llegada para crear una Familia | Al abrir el enlace | «¡Crea tu familia!», «Esto lo hace un adulto» y «Empezar»; después, «Nombre de la familia», «Tu nombre», «Elige tu dibujo» y el PIN dos veces | 12.3 |
| Respuesta perdida | Al final del recorrido | «Puede que ya esté creada», «Pide ayuda a quien lleva el clan.» y «Ver si ya está» | 12.3 |
| Cambiar el nombre de una Familia | Su tarjeta en la administración del Clan | «Cambiar nombre» | 12.3 |

**Arte nuevo:** el aspecto del código QR y un icono 16×16, `invite`. «Compartir» usa `install-share`, ya aprobado. La llegada usa lo que ya hay. También cambia la ayuda de E09 en la aplicación instalada, que pasa a «Pídelo a quien te invitó», porque ahora también puede darlo quien lleva la Familia.

## Seguridad y abuso

Resumen. El análisis completo, con cada control y cada riesgo aceptado, está en [«Security and privacy» del diseño](./arch-epic-invitar-con-qr/arch-epic-invitar-con-qr.md#security-and-privacy).

| Amenaza | Defensa | Lo que queda |
| --- | --- | --- |
| Adivinar una invitación | 50 bits para unirse y 128 o más para crear una Familia, caducidad, límite por cliente y negativa única | El limitador de Cloudflare es aproximado, como hoy |
| Foto o reenvío del código QR para unirse | Plazo, número de dispositivos, anular y una sola viva | Hasta entonces, quien lo tenga ve los nombres y dibujos de esa Familia y puede crear un perfil, igual que con el código de hoy. Se deshace retirando el perfil; si además hay que quitarle el pase, lo hace el Administrador del Clan anulando el código |
| Reenvío del código QR de crear Familia | Un uso y plazo corto; el Administrador del Clan ve qué Familia creó | Si se adelanta un extraño, lee el Clan como Administrador de una Familia nueva hasta que se le echa (E12-REQ-52). El invitado de verdad recibe la negativa y avisa |
| Código QR en una pantalla olvidada o impreso | Caduca solo; en papel no dice de quién es | Vale hasta que caduca o se anula |
| Dos usos a la vez | Guarda y suma en el mismo lote | Nada |
| Llenar el Clan o una Familia | 12 Miembros por Familia, 20 Familias, 5 vivas y 20 creaciones al día | Una Familia puede llenarse de perfiles falsos hasta que se retiran, como hoy |
| El enlace cierra la sesión de otro | Nada ocurre sin un toque y la llegada dice de quién es la sesión | Quien tiene la tableta en la mano puede salir igual que hoy |
| El secreto se queda por el camino | Fragmento, `replaceState`, memoria y registros sin URL | La aplicación de mensajes ve el enlace entero, y el historial global del navegador o el de la cámara pueden guardarlo. Lo acotan la caducidad y el uso único |
| Un administrador que deja de serlo | La invitación cae con su cargo y no vuelve con él | Nada |

## Requirements

**Historia 12.1 – Quien abre un enlace de invitación entra en su Familia**

- **E12-REQ-01 – Quién invita a su Familia:** WHEN un Administrador de Familia, en la suya, o el Administrador del Clan, en cualquiera, pide una invitación con el PIN escrito hace 10 minutos o menos, el Sistema deberá crear una invitación para unirse a esa Familia y devolver su secreto una sola vez (INV-11).
- **E12-REQ-02 – Quién no invita:** IF pide crear, ver o anular una invitación un Miembro sin cargo, alguien sin sesión o un Administrador de Familia sobre otra Familia, THEN el Sistema deberá rechazarlo con la respuesta de la matriz de permisos del diseño, sin cambiar nada (INV-11).
- **E12-REQ-03 – Familia sin código:** IF la Familia no tiene un Código de Familia vigente, THEN el Sistema deberá no crear la invitación y la web deberá decir a quién pedirlo.
- **E12-REQ-04 – Una viva por Familia:** WHEN se crea una invitación para unirse y la Familia ya tenía otra viva, el Sistema deberá anular la anterior en el mismo lote, solo si es la que la pantalla enseñaba; si es otra, deberá no crear nada y la web enseñar la que hay. La web deberá haber avisado y pedido confirmación antes.
- **E12-REQ-05 – Caduca y se gasta:** IF han pasado 7 días desde que se creó una invitación para unirse o ya han entrado con ella 20 dispositivos, THEN el Sistema deberá dejar de aceptarla sin que nadie haga nada.
- **E12-REQ-06 – Cae con el código:** WHEN se sustituye o se anula el Código de Familia del que cuelga, el Sistema deberá dejar de aceptar la invitación desde ese momento.
- **E12-REQ-07 – Cae con quien invitó:** IF quien creó la invitación está retirado, ya no tiene un cargo que permita crearla o le han restablecido el PIN después, THEN el Sistema deberá no aceptarla, tampoco si después recupera el cargo o se reactiva.
- **E12-REQ-08 – Solo la huella:** El Sistema deberá guardar de una invitación solo el HMAC de su secreto, con un prefijo propio, y nunca el secreto.
- **E12-REQ-09 – Secreto en el fragmento:** El Sistema deberá formar el enlace con el secreto solo detrás de `#`, de modo que no viaje en la petición de la página, en `Referer` ni en un registro (INV-1).
- **E12-REQ-10 – Se lee y se quita:** WHEN la web se abre, o cambia su fragmento, con un enlace de invitación, la web deberá leer el secreto y quitarlo de la barra de direcciones y de la entrada actual del historial antes de pedir nada, y conservarlo solo en memoria hasta usarlo o descartarlo (INV-6).
- **E12-REQ-11 – Abrir no es entrar:** WHEN se abre un enlace de invitación, la web deberá enseñar la pantalla de llegada y no deberá canjear nada hasta que la persona toque el botón de entrar.
- **E12-REQ-12 – Sesión abierta:** WHILE hay una sesión abierta en ese dispositivo, la pantalla de llegada deberá decir de quién es y que entrar la cerrará, y ofrecer como botón principal seguir jugando sin tocar la sesión ni el pase.
- **E12-REQ-13 – Entrar con la invitación:** WHEN la persona acepta una invitación válida, el Sistema deberá crear un pase de dispositivo de esa Familia con el mismo alcance, la misma duración y la misma herencia de dispositivo compartido que al canjear su código, y la web deberá seguir en la lista de perfiles con «Soy nuevo» (INV-1, INV-2).
- **E12-REQ-14 (OKR-1) – De ahí a jugar:** WHEN quien llega es nuevo, la web deberá pedirle solo nombre, dibujo y PIN, y el Sistema deberá crearlo como Miembro sin cargo.
- **E12-REQ-15 – Una sola negativa:** IF el secreto está mal formado, no existe, ha caducado, está anulado, gastado o sustituido, o su código o quien la creó ya no la sostienen, THEN el Sistema deberá responder siempre `family_code_invalid` sin detalles y la web con el mismo texto, sin decir el motivo ni nombrar a la Familia o al Clan.
- **E12-REQ-16 – Límite al probar:** El Sistema deberá contar cada intento de usar o comprobar una invitación en el mismo límite por cliente que el canje de un código y el inicio de sesión.
- **E12-REQ-17 – Límite al crear:** IF un administrador pasa de 20 invitaciones creadas en 24 horas, THEN el Sistema deberá rechazar la siguiente sin crearla.
- **E12-REQ-18 – Última plaza a la vez:** IF varios dispositivos usan a la vez la última entrada de una invitación, THEN el Sistema deberá aceptar solo los que caben, y IF la Familia ya tiene 12 Miembros activos, THEN deberá rechazar el alta con «La familia está completa».
- **E12-REQ-19 – Escribirla a mano:** WHEN alguien escribe el código de la invitación o pega su enlace en «Código de Familia», el Sistema deberá aceptarlo igual que si lo hubiera escaneado, y el Código de Familia deberá seguir funcionando como hoy.
- **E12-REQ-20 – Ver y anular:** WHEN un administrador abre la invitación viva de una Familia, el Sistema deberá enseñar cuándo caduca y cuántos dispositivos han entrado, sin secreto ni quién la usó, y permitir anularla; anular cierra la puerta sin echar a quien ya entró.
- **E12-REQ-21 – Nada en los registros:** El Sistema deberá anotar que se creó, usó o anuló una invitación solo con los ids que permite AD-16, y no deberá escribir en ningún registro su secreto, su enlace ni un nombre (INV-6).
- **E12-REQ-22 – Sin conexión y con service worker:** WHILE no hay conexión y el juego ya se ha abierto antes en ese dispositivo, la pantalla de llegada deberá abrirse, conservar la invitación en memoria y dejar entrar al volver la red, y el service worker no deberá guardar ni usar como clave una dirección con fragmento (INV-10).
- **E12-REQ-55 – Qué es un dispositivo:** El Sistema deberá contar como dispositivo cada canje que da un pase nuevo. No deberá contar el de un navegador que presenta un pase vigente de la misma Familia, que pierde ese pase y sus sesiones, ni guardar nada que identifique al dispositivo aparte del pase (INV-6).
- **E12-REQ-56 – Nada se recarga con una invitación en la mano:** WHILE hay una invitación en memoria, la web no deberá recargarse sola para actualizarse, y IF el enlace llega con la recarga ya decidida, THEN la página nueva deberá leerlo.
- **E12-REQ-57 – Con el juego en marcha:** WHEN un enlace de invitación llega a una página ya abierta, la web deberá enseñar la llegada encima de lo que hubiera sin mover ese paso, y «Atrás», «Ahora no» o «Seguir con {nombre}» deberán volver a él; con una acción en camino, deberá esperar a su respuesta.
- **E12-REQ-58 – Quien lleva el clan lo ve todo:** El Sistema deberá enseñar al Administrador del Clan, en la tarjeta de cada Familia, su invitación viva, con el plazo y los dispositivos, la haya creado quien la haya creado, y permitirle anularla.
- **E12-REQ-59 – Retirar con una invitación viva:** WHEN un Administrador de Familia retira a un Miembro y la Familia tiene una invitación viva, la web deberá pedirle que la anule además de avisar a quien lleva el clan.

**Historia 12.2 – El administrador enseña un código QR para entrar en su Familia**

- **E12-REQ-23 – QR del enlace:** WHEN se crea una invitación, la web deberá enseñar un código QR que contiene exactamente su enlace y nada más.
- **E12-REQ-24 – Hecho en el dispositivo:** El Sistema deberá generar el código QR en el navegador, sin peticiones para dibujarlo, sin servicios de terceros, sin una dependencia nueva en producción y sin cambiar la CSP.
- **E12-REQ-25 – Se puede leer:** El Sistema deberá dibujar el código QR con módulos cuadrados de un número entero de píxeles, 3 como mínimo, `ink` sobre `cream`, margen claro de 4 módulos, corrección de errores M y nada encima.
- **E12-REQ-26 – Siempre claro:** WHILE hay colores forzados o el texto está al 200 %, la web deberá mantener el código QR oscuro sobre claro, entero en la ventana desde 320 px de ancho y sin suavizar.
- **E12-REQ-27 – Lector independiente:** WHEN se genera el código QR de un enlace de cualquier longitud admitida (hasta 213 bytes), un decodificador ajeno al generador deberá devolver el mismo enlace.
- **E12-REQ-28 – Invitar desde la administración:** El Sistema deberá ofrecer «Invitar» en «Mi Familia» y en la tarjeta de cada Familia de la administración del Clan, y en ningún otro sitio ni a quien no administra.
- **E12-REQ-29 – Solo se ve ahora:** WHEN se cierra la pantalla del código QR, la web deberá olvidar el secreto, y volver a invitar deberá crear otra invitación.
- **E12-REQ-30 – Sin cámara:** La pantalla del código QR deberá ofrecer además el código para escribirlo y «Copiar enlace», con la fecha en que deja de valer.
- **E12-REQ-31 – Compartir:** WHERE el navegador puede compartir, la web deberá ofrecer «Compartir» con el enlace y sin el nombre de la Familia, del Clan ni de nadie, y cancelar no deberá mostrar un error.
- **E12-REQ-32 – Lector de pantalla:** El código QR deberá tener un nombre que diga para qué es, sin leer el secreto en voz alta, y cada forma de invitar deberá poder usarse con teclado.
- **E12-REQ-33 – Aviso de a quién se da:** La pantalla del código QR deberá decir, en una frase, que quien tenga el código puede entrar en la Familia.
- **E12-REQ-34 – Móviles reales:** WHEN se escanea el código QR de una pantalla y de un papel con la cámara de un Android y de un iPhone reales, el móvil deberá abrir la pantalla de llegada del juego.
- **E12-REQ-60 – Portapapeles:** La web deberá escribir en el portapapeles solo cuando la persona toca «Copiar enlace», y no deberá leerlo nunca (INV-6).

**Historia 12.3 – Una invitación crea una Familia nueva con su administrador**

- **E12-REQ-35 – Quién invita a crear:** WHEN el Administrador del Clan, con el PIN escrito hace 10 minutos o menos, pide invitar a una Familia nueva, el Sistema deberá crear una invitación de un solo uso que vale 3 días y devolver su secreto una sola vez.
- **E12-REQ-36 – Nadie más:** IF pide crear, ver o anular una invitación para crear una Familia alguien que no es el Administrador del Clan, THEN el Sistema deberá rechazarlo con la respuesta de la matriz de permisos del diseño (INV-11).
- **E12-REQ-37 – Secreto más largo:** El Sistema deberá dar a la invitación para crear una Familia un secreto de 128 bits o más, distinto en forma del de unirse, que solo viaja en el enlace y no se ofrece para escribirlo.
- **E12-REQ-38 – Comprobar sin gastar:** WHEN la persona toca el botón de empezar, el Sistema deberá decir si la invitación vale sin gastarla, antes de pedirle ningún dato, con el límite y la negativa única de las demás invitaciones.
- **E12-REQ-39 – Crear la Familia:** WHEN quien llega envía el nombre de la Familia, su nombre, su dibujo y su PIN, el Sistema deberá crear en un solo lote la Familia, su código, su pase, su perfil como Administrador de Familia y su sesión, y gastar la invitación (INV-2).
- **E12-REQ-40 – Todo o nada:** IF falla cualquier parte de ese lote, THEN el Sistema deberá no crear nada y dejar la invitación sin gastar.
- **E12-REQ-41 – Un solo uso:** IF dos dispositivos usan a la vez la misma invitación para crear una Familia, THEN el Sistema deberá crear una sola Familia y dar al otro la negativa única.
- **E12-REQ-42 – Nombres:** IF el nombre de la Familia no cumple la regla de nombres o ya existe en el Clan, THEN el Sistema deberá rechazarlo sin gastar la invitación y la web deberá permitir corregirlo conservando el nombre y el dibujo de la persona; el PIN se escribe otra vez (D-E12-30).
- **E12-REQ-43 – PIN propio:** El Sistema deberá exigir a quien crea la Familia un PIN no débil elegido por él, y nunca deberá darle un PIN temporal.
- **E12-REQ-44 – Solo su Familia:** WHEN se crea la Familia, el Sistema deberá dar a su Administrador los permisos de cualquier Administrador de Familia y ninguno sobre otra Familia ni sobre el Clan (INV-11).
- **E12-REQ-45 – Sin nombrar al Clan:** WHILE quien llega no ha creado su Familia, el Sistema no deberá enseñarle el nombre del Clan ni de ninguna Familia o Miembro, salvo lo que revele que un nombre de Familia ya existe (INV-1).
- **E12-REQ-46 – Respuesta perdida:** IF se pierde la respuesta de la creación, o llega una negativa después de haberla enviado, THEN la web deberá decir que la Familia puede estar ya creada y a quién pedir ayuda, y ofrecer mirarlo sin reenviar la petición ni tomar por buena la sesión de quien ya jugaba en ese dispositivo.
- **E12-REQ-47 – Tope de Familias:** IF el Clan tiene 20 Familias, THEN el Sistema deberá rechazar crear otra, por invitación o desde la administración, también si las últimas plazas se piden a la vez, sin gastar la invitación.
- **E12-REQ-48 – Pocas vivas:** IF ya hay 5 invitaciones para crear una Familia sin usar ni caducar, THEN el Sistema deberá pedir que se anule una antes de crear otra.
- **E12-REQ-49 – Qué ve quien lleva el clan:** WHEN el Administrador del Clan abre las invitaciones, el Sistema deberá enseñar las pendientes con su plazo y las usadas, caducadas y anuladas de los últimos 30 días, y de una usada, la Familia que creó, sin ningún secreto.
- **E12-REQ-50 – Anular:** WHEN el Administrador del Clan anula una invitación pendiente, el Sistema deberá dejar de aceptarla desde ese momento, y IF ya se había usado, THEN deberá decirlo.
- **E12-REQ-51 – Cambiar el nombre de una Familia:** WHEN el Administrador del Clan cambia el nombre de una Familia con el PIN reciente, el Sistema deberá guardarlo con la misma regla que al crearla, y nadie más deberá poder cambiarlo.
- **E12-REQ-52 – Deshacer una invitación filtrada:** WHEN una Familia la ha creado quien no debía, el Administrador del Clan deberá poder dejarla sin acceso con lo que ya existe: anular su código, que anula también sus pases, cerrar sus sesiones, retirar a sus Miembros y cambiarle el nombre, en ese orden. Tras los dos primeros pasos nadie de esa Familia deberá poder leer el Clan ni volver a entrar, y nada de lo que haga mientras tanto deberá poder impedirlos.
- **E12-REQ-53 – Nadie lo cuenta:** WHEN alguien entra o crea una Familia con una invitación, el Sistema no deberá añadir nada a Actividad, al Muro ni a «Mientras no estabas».
- **E12-REQ-54 – QR de Familia nueva:** El Sistema deberá enseñar la invitación para crear una Familia con la pantalla del código QR de la 12.2, con un texto que diga que es para un adulto, que da un cargo y que vale una sola vez.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Quien abre un enlace de invitación entra en su Familia | E12-REQ-01, E12-REQ-02, E12-REQ-03, E12-REQ-04, E12-REQ-05, E12-REQ-06, E12-REQ-07, E12-REQ-08, E12-REQ-09, E12-REQ-10, E12-REQ-11, E12-REQ-12, E12-REQ-13, E12-REQ-14, E12-REQ-15, E12-REQ-16, E12-REQ-17, E12-REQ-18, E12-REQ-19, E12-REQ-20, E12-REQ-21, E12-REQ-22, E12-REQ-55, E12-REQ-56, E12-REQ-57, E12-REQ-58, E12-REQ-59 | INV-1, INV-2, INV-6, INV-10, INV-11 | OKR-1 |
| **S2** | El administrador enseña un código QR para entrar en su Familia | E12-REQ-23, E12-REQ-24, E12-REQ-25, E12-REQ-26, E12-REQ-27, E12-REQ-28, E12-REQ-29, E12-REQ-30, E12-REQ-31, E12-REQ-32, E12-REQ-33, E12-REQ-34, E12-REQ-60 | INV-1, INV-6 |  |
| **S3** | Una invitación crea una Familia nueva con su administrador | E12-REQ-35, E12-REQ-36, E12-REQ-37, E12-REQ-38, E12-REQ-39, E12-REQ-40, E12-REQ-41, E12-REQ-42, E12-REQ-43, E12-REQ-44, E12-REQ-45, E12-REQ-46, E12-REQ-47, E12-REQ-48, E12-REQ-49, E12-REQ-50, E12-REQ-51, E12-REQ-52, E12-REQ-53, E12-REQ-54 | INV-1, INV-2, INV-6, INV-11 |  |

## Done when

- Una persona sin cuenta escanea el código QR de una Familia con un Android y con un iPhone reales y llega a Casa sin escribir ningún código.
- Una persona adulta escanea el del Clan, crea su Familia, la administra e invita a los suyos desde «Mi Familia».
- Una invitación caducada, anulada, gastada o inventada da la misma respuesta, y dos usos a la vez de una de un solo uso crean una sola Familia.
- Ningún registro, caché, petición de página ni fila de D1 contiene el secreto de una invitación.
- Escribir el Código de Familia funciona como antes y la CSP y las dependencias de producción no han cambiado.
- El responsable de producto ha aprobado las pantallas, los textos y el arte.

## Plan de oleadas

Confirmado por la fase 2 de `docs/process/epic-loop.md` el 2027-01-01. Qué fija cada commit de contratos, las pistas, los archivos y las etiquetas `@ci` están en [«Dependency analysis» del diseño](./arch-epic-invitar-con-qr/arch-epic-invitar-con-qr.md#dependency-analysis).

```mermaid
flowchart LR
  E13["1.3 (E01)"] --> S1["12.1 Enlace"]
  E92["9.2 (E09)"] --> S1
  S1 --> S2["12.2 Código QR"]
  S2 --> S3["12.3 Familia nueva"]
  S3 --> E11["11.1 Amenazas (E11)"]
```

*Van en serie: las tres escriben en la entrada y en las pantallas de administración.*

| Oleada | Historia | Tras | Riesgo | Persona | Nivel de agente |
| --- | --- | --- | --- | --- | --- |
| 1 | 12.1 Quien abre un enlace de invitación entra en su Familia | 1.3, 9.2 | Alto | Sí | Opus en API y en la llegada; Sonnet en el resto de la web; revisión de seguridad independiente con Opus |
| 2 | 12.2 El administrador enseña un código QR para entrar en su Familia | 12.1 | Medio | Sí | Opus para el generador; Sonnet para las pantallas y las pruebas |
| 3 | 12.3 Una invitación crea una Familia nueva con su administrador | 12.2 | Alto | Sí | Opus en API; Sonnet en la web; revisión de seguridad independiente con Opus |

Las tres convergen una tras otra en la rama `epic/e12-invitar-con-qr`, cada una con su commit de contratos, sus pistas, su revisión y su QA. La aprobación de las pantallas, el push, la comprobación en `preview` y el permiso para fusionar se piden una sola vez, al final. El generador de códigos QR es lo único que puede adelantarse.

Las pistas de cada historia están en su archivo. Los pasos de persona están en `docs/process/pasos-humanos.md`, «Épica E12».

## Riesgos

- **R-E12-01 – Una llave que se reenvía:** un código QR se fotografía y se reenvía con más facilidad que un código dictado. Lo acotan el plazo, los usos y anular; no desaparece.
- **R-E12-02 – Un extraño con cargo:** es el peor caso de la épica y afecta a datos de menores. Por eso la 12.3 lleva un solo uso, una revisión de seguridad independiente y un ensayo de cómo se deshace.
- **R-E12-03 – Navegador dentro de un chat:** un enlace abierto dentro de una aplicación de mensajes puede guardar la sesión aparte del navegador de siempre. Se prueba en móviles reales; la persona puede volver a entrar con su perfil y su PIN.
- **R-E12-04 – iPhone con la aplicación instalada:** la cámara abre Safari, no la aplicación. Allí se escribe el código de la invitación o se pega el enlace (D-E12-09).
- **R-E12-05 – Códigos QR que no se leen:** pantallas con poco brillo, papel arrugado o cámaras antiguas. Siempre queda el código escrito.
- **R-E12-06 – El historial dentro de la página:** un enlace que llega con el juego abierto crea una entrada del historial que el juego no ha puesto. Medido en Chromium y WebKit; es lo más delicado de la web de la 12.1 y tiene sus propias pruebas.
- **R-E12-07 – Tres historias sin verificar a la vez:** la pull request única junta lo que solo se ve en un móvil real. Si algo falla en `preview`, falla al final.

## Boundaries

- Non-goal: escanear desde dentro del juego; lo hace la cámara del móvil, sin pedir permisos.
- Non-goal: invitar por correo, SMS o avisos, o guardar a quién se envió.
- Non-goal: que un Miembro sin cargo invite, o dar el cargo de Administrador del Clan.
- Non-goal: un botón para imprimir; una captura basta.
- Non-goal: borrar o fusionar Familias (PQ-E12-8).
- Non-goal: cambiar el Código de Familia, el PIN o la duración de las sesiones.
- Touch point: códigos, pases, política y límites; owner: epic-entrar-en-el-clan.
- Touch point: limpieza semanal; owner: epic-entrar-en-el-clan, historia 1.6, que deberá borrar también las invitaciones terminadas hace más de 30 días.
- Touch point: service worker y aplicación instalada; owner: epic-caromagotchi-instalable.
- Touch point: revisión de seguridad; owner: epic-revision-de-seguridad.

## References

- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-invitar-con-qr/arch-epic-invitar-con-qr/arch-epic-invitar-con-qr.md
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-invitar-con-qr/arch-epic-invitar-con-qr/contract.yaml
- ux – _bmad-output/initiative-caromagotchi/tickets/epic-invitar-con-qr/ux-epic-invitar-con-qr/ux-epic-invitar-con-qr.md
- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, sections Invariants, Shared nouns and seams y E01
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-5, AD-11, AD-12, AD-14, AD-16, AD-18, AD-19 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md, section Amenazas
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md (AD-82 y AD-83)
- process – docs/process/epic-loop.md

## Notes

- Waits on epic-entrar-en-el-clan because: reutiliza códigos, pases, roles y pantallas de administración. No espera a la 1.6 ni a la 1.9.
- Waits on epic-caromagotchi-instalable because: el service worker de la 9.2 también sirve la página a la que llega un enlace.
- Source conflict: el PRD no recoge E12 y no se ha tocado. Cambios que necesita, a cargo del responsable de producto:
  - Epic Map y CAP-1: añadir E12.
  - INV-1 e INV-2: «código o invitación válidos».
  - Shared nouns: «Código de Familia» ya no es la única invitación; entrada nueva, «Invitación» (viva, usada, caducada, anulada), dueña E12.
  - OQ-12: los códigos siguen siendo del Administrador del Clan; un Administrador de Familia invita a la suya (PQ-E12-1).
  - A-6 y A-14: se puede llegar con una invitación, y el primer Administrador de una Familia puede nacer de una (D-E12-02).
  - E01 y su «Saved for this epic»: tope de 20 Familias y cambio de nombre de una Familia (PQ-E12-5 y PQ-E12-6).
  - UJ-1 y «Contactos con el exterior»: el enlace o el código QR además del código compartido a mano.
- Source conflict: AD-11, AD-12 y AD-16 de la columna, y «Códigos de Familia» y «Mi Familia» de `EXPERIENCE.md`, dicen que solo el Administrador del Clan maneja códigos. La columna ya lleva las enmiendas de E12 (1.5.17). `EXPERIENCE.md` se enmienda en el commit de contratos de la 12.1, para no chocar con la 9.2, que lo cambia y aún no está fusionada (D-E12-35).
- Assumption: la cifra de 20 invitaciones por administrador y día y la de 5 vivas son topes técnicos contra el abuso, no límites que una familia vaya a notar.
