---
type: epic
title: "Vida del clan"
parent: initiative-caromagotchi
covers: ["CAP-6"]
okrs: [OKR-1, OKR-3]
invariants: [INV-1, INV-4, INV-6, INV-10]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md"]
companions: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/contract.yaml"]
after: []
refined: true
risk: medium
---

# Vida del clan

## Decisiones del orquestador pendientes de revisión

Estas decisiones cierran OQ-10, A-UX-8, A-UX-9 (el Muro incluye «ha enfermado») y la política del archivo de Actividad; el responsable de producto puede cambiarlas.

- **D-E08-01 – Qué sale en el Muro:** visita, Ayuda, Regalo, Cita, Emote, eclosión, evolución, huevo nuevo y «ha enfermado» (los nueve de EXPERIENCE.md); no salen los cuidados propios, los Objetos ganados ni «se ha puesto triste». Alternativas: mostrarlo todo. Motivo: el Muro cuenta lo que une a las casas, no cada toque. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-02 – Ámbitos del Muro:** Muro de la Familia con los hechos en los que el autor o el dueño es de mi Familia y Muro del Clan con todos, sin filtros ni búsqueda. Alternativas: filtros por persona o por tipo, o una búsqueda. Motivo: dos vistas bastan para un clan de decenas de personas. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-03 – Solo el día, nunca la hora:** cada entrada dice «Hoy», «Ayer», el día de la semana (hasta 6 días) o «3 ene», y ninguna hora sale del servidor (las respuestas llevan `clanDay` y `today`). Queda un resto: el id determinista de una transición de «ha enfermado» contiene su instante en milisegundos y viaja como identificador de la entrada; no se muestra ni nada lo convierte en hora, pero quien inspeccione la respuesta puede leerlo y se acepta. Alternativas: mostrar la hora. Motivo: basta para saber quién vino y no expone horarios de niños. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-04 – «Mientras no estabas»:** sale al entrar (tras el PIN o al abrir con sesión) y al volver a la aplicación en Casa si ha cambiado el Día del Clan, cuando hay Interacciones de otros sobre mis Carogotchis o huevos de amistad desde la última vez que pulsé «¡Vale!». Es un paso de la entrada, una vez por entrada o arranque, que se salta al restaurar pasos anteriores y tras «Aquí no se puede pasar»; «Atrás» lleva a Casa sin marcar. La marca es por Miembro y vale en todos sus dispositivos (cierra A-UX-8); sin fila, la marca vale 0, sin migración de datos (D-E08-23). Como mucho 5 personas, las 5 Citas más recientes y «Ver todo en el Muro», que no marca. Cada Cita es la escena de E07 (D-E08-14). Alternativas: una marca por dispositivo o una ventana fija de 7 días en el estreno. Motivo: quien juega en dos aparatos no ve lo mismo dos veces y quien vuelve tras muchos días no pierde nada. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-05 – «Responder»:** envía un Emote (cuenta para el Límite diario de E06) al Carogotchi con el que esa persona tuvo la Cita o, si no hubo Cita, a su primer Carogotchi visible en casa; si no tiene ninguno, no hay botón. Alternativas: elegir el Carogotchi destinatario a mano. Motivo: responder cuesta un solo gesto. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-06 – Fórmula del ranking (cierra OQ-10):** puntuación semanal de 0 a 100 por Familia igual al porcentaje de «días jugados» sobre los posibles, redondeado al múltiplo de 5 más cercano con las mitades hacia arriba (83,3 → 85, 66,7 → 65, 100 → 100): se cuenta un día por cada Miembro activo y Día del Clan de la semana en curso en que ese Miembro cuidó o hizo una Interacción y se divide entre Miembros activos × días transcurridos; una Familia de dos que juega a diario empata con una de diez que juega a diario. El ranking se lee al abrir su segmento y al recuperar el foco, no cada 60 segundos, para no agotar las lecturas diarias de D1. Alternativas: suma de puntos (ganan las grandes) o media con bonus por Interacciones entre Familias. Motivo: es la fórmula por persona más simple, la entiende un niño («gana la familia donde más gente juega cada día») y usa los mismos hechos que OKR-1. Decidido por el orquestador; pendiente de revisión del responsable de producto. Cambiada por D-E08-62 a D-E08-64: solo cuentan los días terminados, cada Miembro desde el día en que llega, y quien ha jugado tiene siempre algo de barra.
- **D-E08-07 – Ranking amistoso:** se ven todas las Familias con su posición y una barra, la propia resaltada; los empates (también los que crea el redondeo) comparten posición; sin rojos, flechas de bajada ni último puesto señalado; semana en curso de lunes a domingo, sin histórico ni premios; se actualiza al abrirlo y al volver a la aplicación. Alternativas: un podio con premios e histórico. Motivo: anima a jugar sin señalar a nadie. Decidido por el orquestador; pendiente de revisión del responsable de producto. Precisada por D-E08-69: el lunes sale la semana que acaba de terminar, solo ese día.
- **D-E08-08 – Archivo de Actividad:** no se construye nada en el MVP y nadie borra filas antes del cierre de la semana 8; cuando D1 llegue a 300 MB, quien mantenga el juego exporta y archiva fuera las filas de más de un año, lo que exige cambiar la regla de «solo crece» en dos despliegues: queda como trabajo futuro con ese disparador y sin historia. Alternativas: construir ya el archivado. Motivo: el tamaño del clan está lejos del disparador. Decidido por el orquestador; pendiente de revisión del responsable de producto.

D-E08-09 a D-E08-14 se tomaron el 2026-12-31, al contrastar el diseño con el código de E01 a E07. D-E08-15 a D-E08-25 se tomaron ese mismo día, al empezar a construir: responden a Q-E08-1 a Q-E08-9 y su texto completo, con las alternativas, está en [«Decisiones al empezar a construir» del diseño](./arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#decisiones-al-empezar-a-construir).

- **D-E08-09 – El Muro reutiliza la lectura del Clan:** los enfermos sin guardar salen de `listClanCarogotchis` y, en el Muro de la Familia, de `listRoster`, que ya existen; no se construyen `listPendingSick` ni `mayFallSick`. Alternativas: una consulta propia que solo avance a quien puede enfermar. Motivo: `GET /api/clan` ya hace esa misma lectura cada 60 s y devuelve `pendingTransitions` para esto; dos filtros de visibilidad acabarían distintos (AD-46). Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-10 – Un módulo `wall` que compone:** `apps/api/src/features/wall` compone el Muro y el regreso; las consultas sobre `activity` y la tabla `activity_seen` siguen en `activity`, que no importa ningún módulo; el ranking va en `metrics`. Alternativas: ponerlo todo en `features/activity`. Motivo: `care`, `clan` y `grants` importan `activity`, así que lo contrario cierra un círculo. Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-11 – De quién es la respuesta y quién marca:** las tres lecturas llevan `memberId`, el Miembro de la sesión, y `POST /api/while-away/seen` exige el del perfil que enseña la pantalla: si no es el de la sesión, `forbidden` sin guardar. Alternativas: que la web lo suponga. Motivo: en un dispositivo compartido, el «¡Vale!» de un perfil borraría el resumen de otro (como D-E06-12 y D-E06-13). Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-12 – Los usos de Emote, con su máximo:** el resumen lleva `emotes: { used, max }` en lugar de `emotesLeft` con un máximo fijo de 5. Alternativas: mantener el 5 en el esquema. Motivo: los máximos son contenido (`limits.json`) y no contrato (D-E06-15), y `LimitCounter` ya pinta esa forma. Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-13 – El huevo de amistad es de su dueño:** en el Muro, `actor` va a `null` y se pinta el avatar del dueño; en el Muro de la Familia, un huevo sale solo en la de su dueño. Alternativas: enseñar como autor al otro dueño, que es lo que guarda el hecho. Motivo: el hecho guarda al amigo como autor (AD-105) y la frase habla del dueño: saldría la cara de otra persona, y el Muro de una Familia contaría los huevos de otra. Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-14 – La Cita del resumen es la escena de E07:** se reutiliza `DateScreen` con «Seguir» y «Saltar» y sin «¡Ya tienen {n} corazones!»; la imagen fija queda solo para el movimiento reducido. Alternativas: construir la imagen fija de reserva. Motivo: E07 ya está construida (E07-REQ-57) y el hecho `interaction.date` guarda el nivel, no si ha subido. Aprobado por el responsable de producto el 2026-12-31.

- **D-E08-15 – La Visita reserva siempre la fila de Ayudas gastadas:** el cielo de la mascota pierde 12 px a 360×740 (232 y no 244) para que «Regalo», «Cita» y «Emote» se vean enteros también con las Ayudas gastadas, y nada se mueve al gastar la tercera. Las cifras y las alternativas, en [el diseño](./arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#decisiones-al-empezar-a-construir). Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-16 a D-E08-24:** «ha enfermado» solo mientras sigue enfermo; 30 Días del Clan como mucho; los huevos que esperan se ven sin nombrar su Especie; se ve qué Emote se envió; una Cita con huevos deja tres entradas en un orden estable; quien hizo la Cita no vuelve a ver su huevo en el resumen; la marca de visto no guarda cuándo; sin migración de la marca inicial; y el ranking en su propia pull request. Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-25 – «Ayudas de hoy», 40 px de alto:** la fila no se toca y deja 8 px al cielo de la Visita. Completa D-E08-15. Decidido durante la construcción; pendiente de revisión del responsable de producto.
- **D-E08-26 – La entrada de un regalo no lleva el Objeto:** el Muro no dice ni manda qué Objeto fue. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-27 – Arte de la 8.1, aprobado:** el responsable de producto aprobó el 2026-12-31 los cinco iconos del Muro, `wall-visit`, `wall-hatch`, `wall-evolve`, `wall-egg` y `wall-sick`, tal como están dibujados en el commit `84c7c9b` (UXQ-131). Aprobado por el responsable de producto el 2026-12-31.
- **D-E08-28 a D-E08-31:** lo nuevo empuja la lista solo con la página arriba del todo; la espera de 400 ms al volver al Muro, y tras «Ver más», cubre también «Yo» y los segmentos; las entradas de más abajo guardan su «visitable» hasta que se vuelve a cargar su segmento; y un Carogotchi enfermo desde hace más de 30 Días del Clan no tiene entrada aunque Clan lo enseñe malito. Descritas en [el diseño](./arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#decisiones-al-empezar-a-construir). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-32 a D-E08-40 (historia 8.2):** «Atrás», Esc y atrás van a Casa desde cualquier paso; «¡Vale!» marca hasta lo que enseñaron los pasos; cuándo toca pedir el resumen al volver; una Cita y su huevo separados por el tope de 200; un huevo de «Así están ahora» se llama «Huevo»; una sola cosa a la vez; cada paso espera 400 ms; la capa de regalo, solo tras «¡Vale!»; y toda entrada pide el resumen. Descritas en [el diseño](./arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#decisiones-al-empezar-a-construir). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-41 a D-E08-47 (historia 8.2, convergencia):** una Cita que no se puede leer se cuenta y no se enseña, y su huevo sí; dónde queda el foco cuando «Responder» desaparece y al volver a Casa; más Emotes usados que el tope es «Vuelve mañana»; una respuesta sin novedades cuenta como leída; un límite de peticiones dice «Vas muy deprisa. Espera un minuto.»; y los huevos de las Citas propias no se leen. Descritas en [el diseño](./arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#decisiones-al-empezar-a-construir). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-48 a D-E08-54 (ronda de arreglos):** el cursor del Muro va firmado; «¡Vale!» no pasa de lo que se le puede contar; cada Cita del resumen espera 1000 ms; «Salir» olvida el Muro; la banda «No hay conexión» se ve entera; un toque que no cuenta no mueve el foco; y el anillo de foco de la mascota rodea el cielo. Descritas en [el diseño](./arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#decisiones-al-empezar-a-construir). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-55 (ronda de simplificación):** el resumen que sigue a un huevo o a una Cita espera 1000 ms; si es la primera pantalla, 400 ms. Precisa D-E08-38. Descrita en [el diseño](./arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#decisiones-al-empezar-a-construir). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-56 a D-E08-61 (historia 8.3):** la pantalla sigue llamándose «Muro» y «Esta semana» es el título del segmento; el nombre se ve como en Clan y se oye «1. Familia Olivo Uno»; la última respuesta se queda hasta que llega otra; un nombre largo no se corta; quien mire a menudo puede saber cuándo juega cada día quien está solo en su Familia (D-E08-60, sustituida por D-E08-62); y la fórmula no tiene excepciones para quien llega a mitad de semana ni para quien juega poco (D-E08-61, sustituida por D-E08-63 y D-E08-64). Descritas en [el diseño](./arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#decisiones-al-empezar-a-construir). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-62 a D-E08-64 (historia 8.3):** que solo cuentan los días terminados de la semana, nunca hoy; que quien llega cuenta desde el día en que llega; y que una Familia que ha jugado tiene siempre algo de barra. Cambian E08-REQ-54, 56, 57, 58, 59, 62, 66 y 73. Descritas en [el diseño](./arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#decisiones-al-empezar-a-construir). Decidido por el responsable de producto el 2027-01-01.
- **D-E08-65 a D-E08-68 (historia 8.3):** el lunes sale una frase y ninguna Familia (D-E08-65, cambiada por D-E08-69 y D-E08-70); el mínimo de la barra es un `score` de 5, que da la API; el día de llegada cuenta entero al terminar y una Familia sin días posibles sale con la barra vacía; y el pie pasa a ser «Da igual ser muchos o pocos: cuenta jugar cada día». Descritas en [el diseño](./arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#decisiones-al-empezar-a-construir). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-69 a D-E08-72 (historia 8.3):** el lunes sale entera la semana que acaba de terminar, como «La semana pasada», así que lo que se juega en domingo cuenta; la frase del principio queda solo para cuando nadie pudo jugar ningún día de la semana que se enseña; quien llega y quien se retira cuentan el lunes con las mismas reglas; y bajo el pie se lee «Lo de hoy se cuenta mañana», que D-E08-77 sube bajo el título. Cambian D-E08-65 y E08-REQ-54, 56 a 59, 61, 63, 66 y 67. Descritas en [el diseño](./arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#decisiones-al-empezar-a-construir). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-73 y D-E08-74 (historia 8.3, convergencia):** con colores forzados, la parte llena de la barra se distingue de la vacía por su fondo; y a quien se retira mientras lee el ranking le llega esa última respuesta, sin su Familia si estaba solo en ella. Descritas en [el diseño](./arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#decisiones-al-empezar-a-construir). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E08-75 (historia 8.3, ronda de arreglos):** se acepta lo que el ranking deja deducir de las Familias pequeñas al cruzarlo con la lista de Miembros, y los documentos lo dicen entero. Completa R-E08-02. Descrita en [el diseño](./arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#decisiones-al-empezar-a-construir). Decidido por el responsable de producto el 2027-01-01.
- **D-E08-76 y D-E08-77 (historia 8.3, ronda de arreglos):** mientras nadie ha jugado no se ve ni se oye ninguna posición; y «Lo de hoy se cuenta mañana» pasa a ir bajo el título de la semana. Cambian E08-REQ-62 a 64. Descritas en [el diseño](./arch-epic-vida-del-clan/arch-epic-vida-del-clan.md#decisiones-al-empezar-a-construir). Decidido por el orquestador; pendiente de revisión del responsable de producto.

### Decisiones de riesgo

No hay decisiones de dinero.

- **RIESGO – R-E08-01 Menores:** el Muro del Clan enseña a todo el clan qué hace cada niño; se decide lo conservador: solo hechos ya visibles en el juego, solo el día, sin horas, sin texto, sin contadores por persona ni «última conexión», y nada sale del clan (INV-1). Aun así, (a) cualquiera puede listar los días en que cada niño visitó o interactuó y (c) quien refresca a menudo puede saber aproximadamente cuándo ocurrió algo, aunque la respuesta no lleve horas; ambas cosas se aceptan. Alternativas: un Muro solo de Familia o con horas y contadores. Motivo: es lo mínimo que permite el rescate de UJ-3. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **RIESGO – R-E08-02 Comparación entre Familias:** un ranking puede hacer sentir mal a una casa que juega poco y (b) con la puntuación y la lista de Miembros se pueden deducir los días jugados de una Familia pequeña (en una de un solo Miembro, la barra equivale a sus días). Se decide lo conservador (D-E08-07), se redondea `score` a múltiplos de 5 para reducir la deducción, se acepta lo que queda y la historia del ranking va la última para que el responsable de producto pueda dejarla fuera del primer lanzamiento (OQ-1) sin replanificar. Alternativas: no hacer ranking. Motivo: el PRD pide un ranking amistoso y queda fácil de retirar. Decidido por el orquestador; pendiente de revisión del responsable de producto. Desde D-E08-62 la barra no dice nada de hoy: no se puede saber a qué hora juega nadie, aunque en una Familia de un solo Miembro se sigue pudiendo deducir qué días terminados jugó. En las demás Familias pequeñas también se deduce más de lo que aquí se decía: lo detalla D-E08-75, con la que el responsable de producto lo aceptó el 2027-01-01.

## Description

Épica E08 del PRD, fase MVP. Cada Miembro ve en un solo lugar qué pasa en su Familia y en el Clan: el Muro, «Mientras no estabas» al volver y un ranking amistoso entre Familias. Se construye sobre la Actividad, `advance` y el Día del Clan de E02 y las Interacciones, la Visita y los Emotes de E06, y muestra los hechos de E05 y E07. E01 a E07 ya están construidas. Solo lee `activity`; su única tabla nueva es la marca de «visto» y añade índices. Un Carogotchi que descansa (solo los adultos pueden, E05) no es visible para otros Miembros, así que una entrada del Muro sobre él no abre la Visita. Las decisiones de diseño están en el arch-epic (AD-110 a AD-117) y en DESIGN.md y EXPERIENCE.md.

## Outcome

Cada Miembro ve en un solo lugar qué pasa en su Familia y en el Clan, incluida la posición amistosa de cada Familia.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | **Familias activas:** % de Familias con al menos un Miembro que cuida o interactúa en la semana | 0 | 60 % | 80 % | 100 % | Consulta semanal del registro de Actividad por Familia | S3 |
| OKR-3 | **Interacciones entre familias:** Ayudas, Regalos y Citas entre Familias distintas, por Miembro y semana | 0 | 0,5 (15 en total con 30 Miembros) | 1 (30) | 2 (60) | Consulta semanal de Interacciones cuyo autor y dueño son de Familias distintas. Los Emotes no cuentan | S1, S2 |

E08 no añade medidas: el ranking muestra a cada Familia los días jugados con los mismos hechos que OKR-1 y el Muro y «Responder» son la palanca hacia la Visita y las Interacciones. La banda se lee en las semanas 5 a 8 tras la apertura. Banda objetivo: Good; mínimo aceptable: Passable.

## Invariants

- **INV-1 – Acceso solo del clan:** SI una petición no pertenece a la sesión de un Miembro, ENTONCES el Sistema deberá denegar el acceso a los datos del Clan. Única excepción: tras presentar un Código de Familia válido, se ven los nombres y avatares de esa Familia para elegir perfil (A-6).
- **INV-4 – Sin texto libre entre Miembros:** El Sistema deberá limitar la comunicación entre Miembros a Emotes predefinidos. Los nombres de Miembro y de Carogotchi son etiquetas, no mensajes (A-7).
- **INV-6 – Datos personales mínimos:** El Sistema deberá guardar como únicos datos personales de un Miembro su nombre visible y su avatar. El PIN es una credencial y nunca se muestra.
- **INV-10 – Estado compartido único:** El Sistema deberá resolver toda acción contra el estado compartido del Clan, nunca contra una copia guardada en un dispositivo. Esta regla deja abierto el camino al tiempo real (A-8).

## Requirements

**Historia 8.1 – El Muro cuenta lo que pasa en la Familia y en el Clan**

- **E08-REQ-01 – Leer el Muro:** WHEN un Miembro con sesión pide `GET /api/wall?scope=family` o `scope=clan`, el Sistema deberá responder 200 con `serverNow`, `memberId`, `today`, `entries` y `nextCursor`.
- **E08-REQ-02 – Permisos del Muro:** IF `GET /api/wall` (acción `wall.read`) llega sin sesión o con PIN temporal, THEN el Sistema deberá responder `unauthenticated` o `forbidden` respectivamente, sin exigir ningún rol a un Miembro activo.
- **E08-REQ-03 – Ámbito de Familia:** WHEN se pide `scope=family`, el Sistema deberá devolver solo los hechos cuyo autor o dueño es de la Familia del actor, tomada de la sesión y sin aceptar un id de Familia; un `egg.granted` cuenta solo por su dueño (D-E08-13).
- **E08-REQ-04 – Ámbito de Clan:** WHEN se pide `scope=clan`, el Sistema deberá devolver los hechos de todas las Familias, sin filtros ni búsqueda.
- **E08-REQ-05 – Tipos del Muro:** El Sistema deberá incluir en el Muro solo `visit.made`, `interaction.help`, `interaction.gift`, `interaction.date`, `interaction.emote`, `carogotchi.hatched`, `carogotchi.evolved`, `egg.granted` y `carogotchi.became_sick`, sin cuidados propios, Objetos ganados ni el paso a triste, y nada anterior a los últimos 30 Días del Clan (D-E08-17).
- **E08-REQ-06 – Forma de la entrada:** El Sistema deberá devolver cada entrada con `id`, `type`, `clanDay`, `actor`, `carogotchi`, `other`, `owner`, `detail` y `visitable`, con `null` en lo que el hecho no tiene, también el autor de un huevo de amistad (D-E08-13), y sin ninguna hora (`occurredAt` no sale del servidor).
- **E08-REQ-07 – Orden y página:** El Sistema deberá ordenar las entradas por `occurred_at` descendente y, a igualdad, por `id` descendente, en páginas de 20.
- **E08-REQ-08 – Cursor:** WHEN quedan entradas más antiguas, el Sistema deberá devolver en `nextCursor` el `id` de la última entrada servida, firmado por el servidor (D-E08-48), de modo que la página siguiente empiece justo después sin repetir ni saltar hechos con el mismo instante, y `null` cuando no quedan en los últimos 30 Días del Clan.
- **E08-REQ-09 – Cursor o ámbito no válidos:** IF `cursor` no es uno que el servidor haya dado, o `scope` no es `family` ni `clan`, THEN el Sistema deberá responder `validation_failed` con el campo no válido en `details.fields`.
- **E08-REQ-10 – Enfermo ahora:** WHILE un Carogotchi visible en casa del ámbito pedido está enfermo según `advance`, el Sistema deberá incluir en el Muro su último `carogotchi.became_sick`, esté o no guardado, unido a los demás hechos por `occurred_at` e `id` antes de paginar, ninguno de quien ya no está enfermo (D-E08-16) ni de quien enfermó antes de los últimos 30 Días del Clan (D-E08-31).
- **E08-REQ-11 – Sin duplicados:** WHEN una transición pendiente se guarda entre dos lecturas del Muro, el Sistema deberá mostrarla una sola vez, por su id determinista y su mismo `occurred_at`.
- **E08-REQ-12 – Nombres al leer:** El Sistema deberá resolver al leer los nombres y avatares de cada entrada a partir de los ids guardados, de modo que un renombrado se vea en todas las entradas del Carogotchi.
- **E08-REQ-13 – Miembro retirado:** WHILE un Miembro está retirado, el Sistema deberá conservar sus entradas del Muro con su nombre y avatar, con `visitable` falso en sus Carogotchis.
- **E08-REQ-14 – No visitable:** El Sistema deberá devolver `visitable` falso cuando el Carogotchi de la entrada es propio, es de un Miembro retirado, descansa o ya no es visible.
- **E08-REQ-15 – Índices del Muro:** El Sistema deberá crear con una migración propia, `0014_activity_wall_indexes.sql` (número orientativo), solo los índices `activity_owner_family` y `activity_actor_family` sobre `(owner_family_id, occurred_at, id)` y `(actor_family_id, occurred_at, id)`, sin tablas ni columnas nuevas de datos del Miembro.
- **E08-REQ-16 – Pestaña y segmentos:** La web deberá ofrecer la pestaña Muro en cuarto lugar con segmentos en forma de pestañas, recorribles con las flechas, «Familia» y «Clan», titulando el Muro del Clan con el nombre guardado del Clan.
- **E08-REQ-17 – Entrada del Muro:** La web deberá pintar cada entrada con el avatar del autor (sin autor, el del dueño), el icono del hecho, una frase, el día y el sprite a ×2 del Carogotchi, que es un huevo en `egg.granted` (el de su Especie si aún no hay Carogotchi), la cría en `carogotchi.hatched`, el adulto en `carogotchi.evolved` y la etapa actual en los demás.
- **E08-REQ-18 – Frases de Interacciones:** La web deberá escribir las visitas e Interacciones como «{autor} visitó a {nombre}», «{autor} dio de comer a {nombre}», «{autor} limpió a {nombre}», «{autor} animó a {nombre}», «{autor} hizo un regalo a {nombre}», «{propio} y {nombre} tuvieron una cita» o «{autor} saludó a {nombre}», esta última con el icono del Emote.
- **E08-REQ-19 – Frases de la vida:** La web deberá escribir el resto de hechos como «Ha nacido {nombre}», «{nombre} ya es adulto», «{dueño} tiene un huevo nuevo», «{dueño} tiene un huevo de amistad» o «{nombre} ha enfermado», llamando «un huevo» al Carogotchi en Huevo sin nombre y sin nombrar nunca la Especie de un huevo (D-E08-18).
- **E08-REQ-20 – Solo el día:** La web deberá mostrar en cada entrada solo «Hoy», «Ayer», el día de la semana hasta 6 días atrás o la fecha corta como «3 ene», nunca la hora.
- **E08-REQ-21 – Iconos del Muro:** La web deberá pintar los iconos originales de 16×16 `wall-visit`, `wall-hatch`, `wall-evolve`, `wall-egg` y `wall-sick` y reutilizar los de E06 y E07 para las Interacciones.
- **E08-REQ-22 (OKR-3) – Abrir la Visita:** WHEN alguien toca una entrada con `visitable` verdadero, incluido el botón «Visitar» de «{nombre} ha enfermado», la web deberá abrir la Visita de ese Carogotchi.
- **E08-REQ-23 – Ver más:** WHEN alguien toca «Ver más», la web deberá añadir las 20 entradas siguientes con `nextCursor`, ocultando el botón cuando es `null`.
- **E08-REQ-24 – Muro vacío:** IF el Muro no tiene entradas, THEN la web deberá mostrar «Aún no ha pasado nada» y el botón «Visitar», que lleva a Clan.
- **E08-REQ-25 – Refresco del Muro:** WHEN el Muro recupera el foco o pasan 60 segundos con la pestaña visible, la web deberá volver a leer solo la primera página con `X-Refresh: auto` y formar la lista con toda esa página seguida de las entradas ya cargadas que van después del `id` compartido más profundo y no están en ella, conservando el `nextCursor` anterior, o sustituir lista y cursor si no comparten ningún `id`, si la primera página llega sin `nextCursor` o si baja más que la única página cargada, moviendo la lista solo con la página arriba del todo (D-E08-28).
- **E08-REQ-26 – Sin contadores:** La web deberá presentar el Muro sin contadores de no leídos, sin contadores por persona, sin «última conexión» y sin texto escrito por Miembros salvo los nombres.
- **E08-REQ-27 – Muro para el lector de pantalla:** La web deberá exponer cada entrada como un elemento de lista con su frase y su día.
- **E08-REQ-28 – Pruebas del Muro:** Las pruebas de API deberán cubrir la política de la ruta, el orden y el cursor con dos hechos del mismo `occurred_at`, un cursor desconocido, la página de 20, el Muro de Familia, los 30 Días del Clan, la enfermedad antes y después de guardarse y tras curarse, los retirados, los nombres resueltos al leer, que ninguna respuesta lleva `occurredAt` y que ningún `GET` escribe.
- **E08-REQ-29 – Pruebas `@ci` del Muro:** La integración continua deberá ejecutar con la etiqueta `@ci` los casos «el Muro del Clan muestra “ha enfermado” y abre la Visita» y «el Muro sin sesión responde `unauthenticated`».

**Historia 8.2 – Quien vuelve ve lo que pasó mientras no estaba**

- **E08-REQ-30 – Marca de visto:** El Sistema deberá crear con la migración `0015_activity_seen.sql` (número orientativo), solo de estructura, la tabla `activity_seen` del módulo `activity`, con `member_id` como clave primaria, `last_seen_seq` de 0 o más, sin guardar cuándo se marcó (D-E08-22) y valiendo la marca 0 sin fila.
- **E08-REQ-31 – Leer lo pasado:** WHEN un Miembro con sesión pide `GET /api/while-away`, el Sistema deberá responder 200 con `serverNow`, `memberId`, `today`, `nextDayAt`, `upToSeq`, `eggs`, `people`, `more`, `dates`, `carogotchis` y `emotes` (`used` y `max`), sin escribir nada.
- **E08-REQ-32 – Permisos:** IF `GET /api/while-away` (`whileAway.read`) o `POST /api/while-away/seen` (`whileAway.markSeen`) llega sin sesión o con PIN temporal, THEN el Sistema deberá responder `unauthenticated` o `forbidden` respectivamente, sin exigir ningún rol a un Miembro activo.
- **E08-REQ-33 – Hechos considerados:** El Sistema deberá considerar solo los hechos con `seq` mayor que la marca y cuyo dueño es el Miembro que pide que sean `visit.made` o `interaction.*` de otro autor, o `egg.granted` de amistad de una Cita que hizo el otro dueño (D-E08-21) y que también va tras la marca (D-E08-47).
- **E08-REQ-34 – Tope de lectura:** El Sistema deberá leer como mucho 200 de esos hechos por el índice `activity_owner_seq` en orden de `seq`, devolviendo en `upToSeq` el `seq` más alto leído o la marca actual si no hay ninguno.
- **E08-REQ-35 – Agrupar por persona:** El Sistema deberá agrupar `people` por autor, con `counts` de `visit`, `help`, `gift`, `date` y `emote` y el `clanDay` de su hecho más reciente, sin ninguna hora, ordenado por ese hecho, con 5 personas como mucho y `more` verdadero si hay más.
- **E08-REQ-36 – A quién responder:** El Sistema deberá devolver en `replyTo` el Carogotchi con el que esa persona tuvo la Cita más reciente o, si no hubo Cita, su primer Carogotchi visible en casa, y `null` si no tiene ninguno.
- **E08-REQ-37 – Autor retirado:** WHEN el autor de un hecho está retirado, el Sistema deberá mostrarlo en `people` con su nombre y avatar y con `replyTo` a `null`.
- **E08-REQ-38 – Huevos, Citas y estado actual:** El Sistema deberá devolver en `eggs` los huevos de amistad cuya concesión siga `pending` (leídas por `member_id` y cruzadas en código), en `dates` las 5 Citas más recientes con `own`, `other`, `level` y `clanDay` y en `carogotchis` mis Carogotchis como están ahora según `advance`, nunca según hechos antiguos, con `gifted` verdadero en los que recibieron un Regalo en ese tramo.
- **E08-REQ-39 – Marcar como visto:** WHEN llega `POST /api/while-away/seen` con `memberId` y `upToSeq`, el Sistema deberá insertar la fila si falta y actualizar la marca solo si `upToSeq` es mayor, guardando `memberActive`, sin `commandId` y respondiendo 200 `{}`; si `memberId` no es el de la sesión, deberá responder `forbidden` sin guardar nada (D-E08-11).
- **E08-REQ-40 – Marca imposible:** IF `upToSeq` es mayor que la marca y que el último hecho que se le puede contar (D-E08-49), THEN el Sistema deberá responder `validation_failed` sin guardar nada.
- **E08-REQ-41 – Antes de Casa:** WHEN un Miembro entra, tras el PIN o al abrir con sesión, la web deberá pedir el resumen bajo la pantalla de carga, antes de pintar Casa, y mostrar «Mientras no estabas» si `people` o `eggs` no están vacíos.
- **E08-REQ-42 – Sin novedades:** IF `people` y `eggs` llegan vacíos, la lectura falla o no responde en 10 s, THEN la web deberá ir a Casa sin mostrar la pantalla ni marcar nada.
- **E08-REQ-43 – Huevo de amistad:** WHEN hay huevos de amistad, la web deberá mostrar primero cada uno a pantalla completa con «¡Huevo de amistad!», «{mío} y {otro} son amigos» (sin un nombre, solo el título) y «Ver huevo».
- **E08-REQ-44 – Cada Cita:** WHEN hay Citas, la web deberá mostrar después de los huevos, por cada una, la escena de Cita de E07 (E07-REQ-57) con «Seguir» en lugar de «¡Vale!» y además «Saltar», que deja atrás las Citas que queden, sin la línea «¡Ya tienen {n} corazones!»; con movimiento reducido, su imagen fija (D-E08-14); sus botones esperan 1000 ms (D-E08-50).
- **E08-REQ-45 – Filas por persona:** La web deberá mostrar después una fila por persona con avatar, nombre e iconos con cantidad, como «2 ayudas», «1 regalo» y el corazón, y, cuando `more` es verdadero, «Ver todo en el Muro», que abre el Muro sin marcar como visto.
- **E08-REQ-46 – Así están ahora:** La web deberá mostrar al final la sección «Así están ahora» con mis Carogotchis, un huevo como «Huevo» (D-E08-36) y sin la sección si no hay ninguno, y el botón «¡Vale!».
- **E08-REQ-47 (OKR-3) – Responder:** WHEN alguien toca «Responder» en una fila con `replyTo`, la web deberá abrir la hoja de Emotes de E06 para ese Carogotchi, pintando los usos que quedan según `emotes` y, sin usos, la luna con «Mañana», sin ofrecer el botón cuando `replyTo` es `null`.
- **E08-REQ-48 – Vale:** WHEN alguien toca «¡Vale!», la web deberá enviar `upToSeq` a `POST /api/while-away/seen` e ir a Casa solo tras un 200, quedándose en la pantalla con «No ha podido ser» si falla (o «Vas muy deprisa. Espera un minuto.» con `rate_limited`, D-E08-46), de modo que si la aplicación se cierra antes la pantalla vuelva a salir.
- **E08-REQ-49 – Efectos en Casa:** WHILE dura la sesión en la que se cerró la pantalla con «¡Vale!» y hasta que se recarga, la web deberá mostrar en Casa la capa de regalo en los Carogotchis que recibieron algo (D-E08-39).
- **E08-REQ-50 – Dos dispositivos y llegadas tardías:** Las pruebas de API deberán comprobar que dos dispositivos con marcas distintas dejan la mayor, que una Interacción posterior a la lectura sale la vez siguiente, que un hecho registrado con fecha pasada no se pierde y que lo propio no sale.
- **E08-REQ-51 – Pruebas `@ci` del regreso:** La integración continua deberá ejecutar con la etiqueta `@ci` el caso «un Miembro que vuelve ve quién visitó y ayudó a su Carogotchi y, tras “¡Vale!”, no vuelve a salir».
- **E08-REQ-52 – Política y sin escrituras:** Las pruebas de API deberán cubrir la política de las dos rutas, que la marca no retrocede, el `upToSeq` imposible, el corte en 5 personas y en 5 Citas, que quien hizo la Cita no vuelve a ver su huevo, `emotes`, el `memberId` de otro perfil y que ningún `GET` escribe.
- **E08-REQ-53 – Comprobación en dos móviles:** Una persona deberá comprobar en `preview` con dos móviles que uno ayuda al Carogotchi del otro y que este, al volver al día siguiente, ve quién le ayudó antes de Casa.

**Historia 8.3 – El ranking amistoso anima a todas las Familias**

- **E08-REQ-54 – Leer el ranking:** WHEN un Miembro con sesión pide `GET /api/ranking`, el Sistema deberá responder 200 con `serverNow`, `memberId`, `week` (`kind`, `firstDay`, `lastDay`, `finishedDays`) y `families` (`id`, `name`, `own`, `score`, `position`), sin escribir nada.
- **E08-REQ-55 – Permisos del ranking:** IF `GET /api/ranking` (acción `ranking.read`) llega sin sesión o con PIN temporal, THEN el Sistema deberá responder `unauthenticated` o `forbidden` respectivamente, sin exigir ningún rol a un Miembro activo.
- **E08-REQ-56 – Semana que se enseña:** El Sistema deberá calcular el ranking de martes a domingo sobre los Días del Clan ya terminados de la semana en curso, con `kind` `current` y `finishedDays` de 1 a 6, sin contar nunca hoy (D-E08-62). WHILE es lunes, el Sistema deberá calcularlo sobre la semana que acaba de terminar, entera y con su domingo, con `kind` `previous` y `finishedDays` 7 (D-E08-69). No deberá dar ningún otro histórico ni premios. IF ningún Miembro activo del Clan pudo jugar ningún día de la semana que se enseña, THEN el Sistema deberá responder 200 con `families` vacío, y la web deberá enseñar «Aún no hay días que contar. Mañana verás el ranking.» en lugar de las tarjetas y del pie (D-E08-70).
- **E08-REQ-57 (OKR-1) – Días jugados:** El Sistema deberá contar en `memberDays` los pares distintos de Miembro activo de la Familia y `clan_day` terminado de la semana que se enseña con al menos un `care.performed` o `interaction.*` de ese autor, los mismos hechos (`ACTIVE_TYPES`) con los que `metrics` calcula OKR-1.
- **E08-REQ-58 – Puntuación:** El Sistema deberá calcular `score` como el porcentaje `100 × memberDays / possibleDays` redondeado al múltiplo de 5 más cercano, con las mitades hacia arriba, de 0 a 100, donde `possibleDays` suma, por cada Miembro activo, los días terminados de la semana que se enseña desde el Día del Clan en que se creó, incluido (D-E08-63 y D-E08-67). IF la Familia tiene al menos un día jugado, THEN `score` deberá ser 5 como mínimo (D-E08-64 y D-E08-66); sin ninguno, o sin días posibles, deberá ser 0.
- **E08-REQ-59 – Retirados y Familias vacías:** El Sistema deberá excluir del cálculo a los Miembros retirados y omitir las Familias sin Miembros activos. Una Familia en la que todos han llegado hoy sale con `score` 0, también el lunes (D-E08-67 y D-E08-71), salvo en el caso de D-E08-70.
- **E08-REQ-60 – Posiciones:** El Sistema deberá ordenar `families` por `score` descendente y, a igualdad, por nombre, dando a los empates la misma `position` sin saltar la siguiente (1, 1, 2) y marcando con `own` la Familia del actor.
- **E08-REQ-61 – Segmento Ranking:** La web deberá ofrecer en el Muro el segmento «Ranking», tercero tras «Familia» y «Clan», con el título «Esta semana» o, si `kind` es `previous`, «La semana pasada» (D-E08-69).
- **E08-REQ-62 – Tarjetas de Familia:** La web deberá mostrar una tarjeta por cada Familia con la posición en Atkinson Hyperlegible negrita, el nombre y una barra `forest` sobre `cream` proporcional a `score`, con la propia sobre fondo `sun` y el texto «tu familia». Con `score` 0 la barra deberá verse vacía, sin ninguna marca ni palabra (D-E08-64). WHILE todas las Familias tienen `score` 0, la web no deberá mostrar ninguna posición (D-E08-76).
- **E08-REQ-63 – Ranking amistoso:** La web deberá presentar el ranking sin cifras de puntuación, rojos, flechas de bajada ni último puesto señalado, con «Lo de hoy se cuenta mañana» bajo el título de la semana (D-E08-72 y D-E08-77) y el pie «Da igual ser muchos o pocos: cuenta jugar cada día» (D-E08-68).
- **E08-REQ-64 – Lista para el lector de pantalla:** La web deberá exponer el ranking como una lista ordenada con entradas como «1. Familia Olivo Uno» o, mientras todas las Familias tienen `score` 0, «Familia Olivo Uno», sin decir ningún puesto (D-E08-76).
- **E08-REQ-65 – Cuándo se lee el ranking:** WHEN se abre el segmento «Ranking» o la aplicación recupera el foco con él a la vista, la web deberá leer el ranking (con `X-Refresh: auto` al recuperar el foco) y sustituir la semana entera, sin refresco cada 60 segundos ni mezcla de semanas distintas.
- **E08-REQ-66 – Pruebas del ranking:** Las pruebas de API deberán comprobar un jueves que una Familia de 2 con 5 días jugados (83,3 %) recibe 85, una de 10 con 20 (66,7 %) recibe 65 y una de 1 que jugó los 3 días recibe 100; que lo de hoy no cuenta; que lo del domingo sale el lunes, con la semana pasada entera, y no el martes; que sin nadie que pudiera jugar no hay Familias; que quien llega a mitad de semana cuenta desde ese día; que 1 día jugado de 60 recibe 5; los empates, la exclusión de retirados y que el `GET` no escribe.
- **E08-REQ-67 – Pruebas `@ci` del ranking:** La integración continua deberá ejecutar con la etiqueta `@ci` el caso «el ranking muestra todas las Familias», que pasa cualquier día de la semana.

**Añadidos tras la revisión independiente (historias 8.2 y 8.3)**

- **E08-REQ-68 – Sin marca inicial:** El Sistema no deberá llevar ninguna migración de datos para `activity_seen`: un Miembro sin fila tiene la marca en 0, también quien ya existía (D-E08-23).
- **E08-REQ-69 – Paso de la entrada:** La web deberá tratar «Mientras no estabas» como un paso de la entrada que sale como mucho una vez por entrada o arranque, sin pedir el resumen cuando la entrada restaura pasos anteriores (vuelta a otra pestaña, a una Visita, a «Yo» o a la administración tras una sesión caducada) ni tras «Aquí no se puede pasar», y en el que «Atrás», Esc y el botón atrás llevan a Casa sin marcar desde cualquier pantalla (D-E08-32 y D-E08-40).
- **E08-REQ-70 – Volver a la aplicación:** WHEN alguien vuelve a la aplicación estando en Casa y sin nada en curso y ha llegado `nextDayAt` (el Día del Clan ha cambiado desde la última vez que la web pidió el resumen) o la web no tiene ninguna respuesta de ese Miembro (D-E08-34), la web deberá pedirlo de nuevo y mostrar «Mientras no estabas» si trae novedades.
- **E08-REQ-71 – Prueba de la vuelta:** Las pruebas de navegador deberán comprobar que una aplicación que sigue abierta pide el resumen al volver a ella cuando ha cambiado el Día del Clan y no lo pide el mismo día.
- **E08-REQ-72 – Índice del ranking:** El Sistema deberá crear con la migración `0016_activity_actor_day.sql` (número orientativo) el índice `activity_actor_day` sobre `(actor_member_id, clan_day, type)` de `activity`, sin tablas ni columnas nuevas.
- **E08-REQ-73 – Lectura acotada del ranking:** El Sistema deberá calcular los días jugados recorriendo Miembros activos × días terminados con `EXISTS` sobre `activity_actor_day`, con esos días como `VALUES`, de modo que las filas leídas no crezcan con la historia de `activity`.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | El Muro cuenta lo que pasa en la Familia y en el Clan | E08-REQ-01, E08-REQ-02, E08-REQ-03, E08-REQ-04, E08-REQ-05, E08-REQ-06, E08-REQ-07, E08-REQ-08, E08-REQ-09, E08-REQ-10, E08-REQ-11, E08-REQ-12, E08-REQ-13, E08-REQ-14, E08-REQ-15, E08-REQ-16, E08-REQ-17, E08-REQ-18, E08-REQ-19, E08-REQ-20, E08-REQ-21, E08-REQ-22, E08-REQ-23, E08-REQ-24, E08-REQ-25, E08-REQ-26, E08-REQ-27, E08-REQ-28, E08-REQ-29 | INV-1, INV-4, INV-6, INV-10 | OKR-3 |
| **S2** | Quien vuelve ve lo que pasó mientras no estaba | E08-REQ-30, E08-REQ-31, E08-REQ-32, E08-REQ-33, E08-REQ-34, E08-REQ-35, E08-REQ-36, E08-REQ-37, E08-REQ-38, E08-REQ-39, E08-REQ-40, E08-REQ-41, E08-REQ-42, E08-REQ-43, E08-REQ-44, E08-REQ-45, E08-REQ-46, E08-REQ-47, E08-REQ-48, E08-REQ-49, E08-REQ-50, E08-REQ-51, E08-REQ-52, E08-REQ-53, E08-REQ-68, E08-REQ-69, E08-REQ-70, E08-REQ-71 | INV-1, INV-4, INV-6, INV-10 | OKR-3 |
| **S3** | El ranking amistoso anima a todas las Familias | E08-REQ-54, E08-REQ-55, E08-REQ-56, E08-REQ-57, E08-REQ-58, E08-REQ-59, E08-REQ-60, E08-REQ-61, E08-REQ-62, E08-REQ-63, E08-REQ-64, E08-REQ-65, E08-REQ-66, E08-REQ-67, E08-REQ-72, E08-REQ-73 | INV-1, INV-6, INV-10 | OKR-1 |

## Done when

- Un Miembro que vuelve tras unos días sabe quién visitó a su Carogotchi (comprobación del PRD): lo ve en «Mientras no estabas» antes de Casa y, tras «¡Vale!», no vuelve a salir.
- El Muro del Clan muestra «ha enfermado» aunque nadie haya guardado la transición y desde ahí se abre la Visita (UJ-3).
- El ranking muestra todas las Familias y los tres ejemplos puntúan 85, 65 y 100. Solo cuentan los días terminados, y el lunes sale la semana pasada entera (D-E08-62 y D-E08-69).
- Las pruebas de API demuestran que las cuatro rutas responden `unauthenticated` sin sesión y que ningún `GET` escribe (INV-1).
- Mueve OKR-1 y OKR-3, leídos en las semanas 5 a 8. Banda objetivo: Good; mínimo aceptable: Passable.

## Plan de oleadas

Análisis de la fase 2 de `docs/process/epic-loop.md`, 2026-12-27. El orden y las dependencias mandan en `tickets/tickets.toml`; esta sección añade propiedad de archivos, pistas y pasos de persona.

### Grafo y orden

```mermaid
flowchart LR
  E63["6.3 Regalos y Emotes (E06)"] --> S1["8.1 Muro"]
  S1 --> S2["8.2 Mientras no estabas"]
  S1 --> S3["8.3 Ranking"]
```

Sin ciclos. La 8.1 espera a la 6.3; después la 8.2 y la 8.3 no dependen entre sí. La 8.3 es la última a propósito (R-E08-02 y OQ-1): el responsable de producto puede dejarla fuera del primer lanzamiento sin replanificar. E05 y E07 no eran dependencias, pero ya están construidas y sus hechos existen.

### Historias de contrato

- **8.1** fija `packages/contracts/src/wall.ts`, la ruta del Muro, el cursor, la carpeta `features/wall` de la web y los segmentos que amplían la 8.3.
- **8.2** fija la tabla `activity_seen`, las dos rutas de «Mientras no estabas» y el paso nuevo del flujo de entrada.

### Cómo trabajan las dos pistas

Valen las reglas de «Cómo trabajan las dos pistas» de `epic-entrar-en-el-clan` (paso 0 de contratos, pista de tests, pista de implementación y cruces) y las de E02. Además:

- El paso 0 de 8.1 añade la carpeta `wall` a `apps/api/vitest.config.ts`, que las enumera una a una; 8.2 y 8.3 la reutilizan.
- El módulo `activity` es dueño de `activity_seen` y de las consultas sobre `activity`; el módulo nuevo `wall` compone las respuestas con `care`, `clan`, `grants` y `usage` (D-E08-10). E08 solo lee `activity`.
- Las pruebas siembran los hechos en D1 con la forma real que da el inventario del diseño.

### Oleadas

| Oleada | Historia | Tras | Riesgo |
| --- | --- | --- | --- |
| 1 | 8.1 El Muro cuenta lo que pasa en la Familia y en el Clan | 6.3 | Medio: presupuesto de CPU y unión de transiciones pendientes |
| 2 | 8.2 Quien vuelve ve lo que pasó mientras no estaba | 8.1 | Medio: marca de visto y flujo de entrada |
| 2 | 8.3 El ranking amistoso anima a todas las Familias | 8.1 | Bajo: un índice nuevo y presupuesto de lecturas |

### Archivos y contratos por historia

| Historia | Carpetas y archivos que crea (C) o amplía (A) | Contratos que crea | Contratos que consume |
| --- | --- | --- | --- |
| 8.1 | C: `packages/contracts/src/wall.ts`, `apps/api/src/features/wall`, `apps/api/src/http/wall-routes.ts`, `apps/web/src/features/wall`, `0014_activity_wall_indexes.sql`. A: `features/activity`, `features/care` y `features/clan` (una lectura de nombres cada uno), `http/{policy,app}.ts`, `apps/web/src/features/{entry,visit}` e iconos de `apps/web/src/app` | `wall.read`, `WallEntry`, cursor | `activity`, `listClanCarogotchis`, `listRoster`, `transitionId`, Visita de E06 |
| 8.2 | C: `0015_activity_seen.sql`, pantalla «Mientras no estabas». A: `features/{activity,wall,grants}`, `http`, `contracts/src/{wall,interactions}.ts`, `apps/web/src/features/{entry,wall,home,visit}` | `whileAway.read`, `whileAway.markSeen` | 8.1, hoja de Emotes y ruta de Emote de E06, `activity_owner_seq`, `grants_member`, `friendshipEggKey`, `dailyUsage`, `listClanCarogotchis`, `DateScreen` de E07, `memberActive` |
| 8.3 | C: `0016_activity_actor_day.sql`. A: `features/metrics` (consulta), `http`, `contracts/src/wall.ts`, `apps/web/src/features/wall` | `ranking.read` | `activity_actor_day`, Día del Clan, `listRoster`, segmentos de 8.1 |

Migraciones: `0014_activity_wall_indexes.sql` (8.1), `0015_activity_seen.sql` (8.2) y `0016_activity_actor_day.sql` (8.3); la última aplicada es `0013_friendships.sql`. Los números son orientativos: una prueba existente (`apps/api/test/node/sql-and-migrations.test.ts`) exige numeración sin huecos, así que cada migración toma el siguiente número libre al fusionarse y quien fusiona segundo renumera (AD-19).

### Dónde viven los tests de aceptación

| Historia | Vitest (pista de tests) | Playwright (pista de tests) | Pista de implementación |
| --- | --- | --- | --- |
| 8.1 | `apps/api/test/wall/**` | `e2e/specs/wall.spec.ts` (dos casos `@ci`) | Archivos de la fila 8.1 |
| 8.2 | `apps/api/test/wall/**` | `e2e/specs/while-away.spec.ts` (un caso `@ci`) | Archivos de la fila 8.2 |
| 8.3 | `apps/api/test/wall/**` | `e2e/specs/ranking.spec.ts` (un caso `@ci`) | Archivos de la fila 8.3 |

No hay control de reloj en el navegador: los estados y los hechos se siembran en D1.

### Pasos de persona y verificación local

| Historia | Solo una persona | Un agente construye y verifica en local |
| --- | --- | --- |
| 8.1 | Mirar en `preview` la CPU y las filas leídas y probar un lector de pantalla y Safari (`docs/process/pasos-humanos.md`, «Épica E08») | Todo lo demás, con D1 local, `TestClock` y hechos sembrados |
| 8.2 | Probar en `preview` con dos móviles: uno ayuda y el otro vuelve al día siguiente; además, los pasos de «Épica E08» de `docs/process/pasos-humanos.md` | Todo lo demás |
| 8.3 | Ninguno | Todo |

### Qué puede ir en paralelo y dónde choca

- **Dentro de la épica:** la 8.2 y la 8.3 pueden ir a la vez tras la 8.1.
- **Con otras épicas:** E07 ya está fusionada; E09 no toca estos archivos salvo el arranque de la web.
- **Pull requests:** la 8.1 puede ir sola; la 8.2 y la 8.3 necesitan la 8.1. Recomendación: una con la 8.1 y la 8.2 y otra con la 8.3, que así se puede dejar fuera (OQ-1). El detalle, en «Análisis de dependencias» del diseño.
- **Archivos de choque:** `apps/web/src/app/shell.tsx`, el flujo de entrada (`apps/web/src/features/entry`, para «Mientras no estabas»), `apps/api/src/http/policy.ts`, la tabla de rutas, `packages/contracts` y `e2e/support/labels.ts`.
- **Migraciones:** los números son orientativos; la prueba de numeración sin huecos obliga a renumerar a quien fusiona segundo.

## Boundaries

- Non-goal: crear o cambiar Interacciones, Visitas, Emotes y sus Límites diarios; owner: epic-visitar-y-ayudar.
- Non-goal: Citas, Amistad y concesión de huevos de amistad; owner: epic-amistad-entre-carogotchis.
- Non-goal: descanso de Carogotchis, Carodex y huevos pendientes; owner: epic-coleccion-y-carodex.
- Non-goal: sprites y animación de la escena; owner: epic-escena-pixel-art.
- Non-goal: avisos push; el PRD los deja para después.
- Non-goal: archivo o borrado de Actividad (D-E08-08), histórico y premios del ranking, filtros, búsqueda y contadores de no leídos.
- Touch point: registro `activity`, `advance` y Día del Clan; owner: epic-cuidar-un-carogotchi.
- Touch point: Visita, hoja de Emotes y `listRoster`; owner: epic-visitar-y-ayudar.
- Touch point: `DateScreen` y los hechos de Cita y de huevo de amistad; owner: epic-amistad-entre-carogotchis.
- Touch point: flujo de entrada antes de Casa; owner: epic-entrar-en-el-clan.

## References

- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Epic map, E08
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/muro.html
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-3, AD-8, AD-9, AD-11, AD-16, AD-19, AD-20 y AD-22; contrato wall)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md (AD-110 a AD-117)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/contract.yaml

## Notes

- Decision: 2026-12-26 – guardado del PRD para esta épica: Muro por Familia y Muro del Clan: visitas, eclosiones y evoluciones.
- Decision: 2026-12-26 – guardado del PRD para esta épica: Ranking amistoso entre Familias.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: OQ-10 queda cerrada con la fórmula de D-E08-06.
- Decision: 2026-12-26 – AD-20: el ranking excluye a los retirados; el Muro conserva su Actividad y marca como no visitable lo oculto.
- Assumption: E08 puede empezar al terminar E06; los hechos de E07 se muestran cuando existan (PRD, E08).
- Waits on epic-visitar-y-ayudar because: Actividad de E02, E05 y E06; puede empezar cuando termina E06.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-01, qué sale en el Muro: visita, Ayuda, Regalo, Cita, Emote, eclosión, evolución, huevo nuevo y «ha enfermado» (los nueve de EXPERIENCE.md); no salen los cuidados propios, los Objetos ganados ni «se ha puesto triste».
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-02, ámbitos del Muro: Muro de la Familia con los hechos en los que el autor o el dueño es de mi Familia y Muro del Clan con todos, sin filtros ni búsqueda.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-03, solo el día, nunca la hora: cada entrada dice «Hoy», «Ayer», el día de la semana (hasta 6 días) o «3 ene», y ninguna hora sale del servidor (las respuestas llevan `clanDay` y `today`). Queda un resto: el id determinista de una transición de «ha enfermado» contiene su instante en milisegundos y viaja como identificador de la entrada; no se muestra ni nada lo convierte en hora, pero quien inspeccione la respuesta puede leerlo y se acepta.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-04, «Mientras no estabas»: sale al entrar (tras el PIN o al abrir con sesión) y al volver a la aplicación en Casa si ha cambiado el Día del Clan, cuando hay Interacciones de otros sobre mis Carogotchis o huevos de amistad desde la última vez que pulsé «¡Vale!». Es un paso de la entrada, una vez por entrada o arranque, que se salta al restaurar pasos anteriores y tras «Aquí no se puede pasar»; «Atrás» lleva a Casa sin marcar. La marca es por Miembro y vale en todos sus dispositivos (cierra A-UX-8); sin fila, la marca vale 0, sin migración de datos (D-E08-23). Como mucho 5 personas, las 5 Citas más recientes y «Ver todo en el Muro», que no marca. Cada Cita es la escena de E07 (D-E08-14).
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-05, «Responder»: envía un Emote (cuenta para el Límite diario de E06) al Carogotchi con el que esa persona tuvo la Cita o, si no hubo Cita, a su primer Carogotchi visible en casa; si no tiene ninguno, no hay botón.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-06, fórmula del ranking (cierra OQ-10): puntuación semanal de 0 a 100 por Familia igual al porcentaje de «días jugados» sobre los posibles, redondeado al múltiplo de 5 más cercano con las mitades hacia arriba (83,3 → 85, 66,7 → 65, 100 → 100): se cuenta un día por cada Miembro activo y Día del Clan de la semana en curso en que ese Miembro cuidó o hizo una Interacción y se divide entre Miembros activos × días transcurridos; una Familia de dos que juega a diario empata con una de diez que juega a diario. El ranking se lee al abrir su segmento y al recuperar el foco, no cada 60 segundos, para no agotar las lecturas diarias de D1.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-07, ranking amistoso: se ven todas las Familias con su posición y una barra, la propia resaltada; los empates (también los que crea el redondeo) comparten posición; sin rojos, flechas de bajada ni último puesto señalado; semana en curso de lunes a domingo, sin histórico ni premios; se actualiza al abrirlo y al volver a la aplicación.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-08, archivo de Actividad: no se construye nada en el MVP y nadie borra filas antes del cierre de la semana 8; cuando D1 llegue a 300 MB, quien mantenga el juego exporta y archiva fuera las filas de más de un año, lo que exige cambiar la regla de «solo crece» en dos despliegues: queda como trabajo futuro con ese disparador y sin historia.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: R-E08-01, menores: el Muro del Clan enseña a todo el clan qué hace cada niño; se decide lo conservador: solo hechos ya visibles en el juego, solo el día, sin horas, sin texto, sin contadores por persona ni «última conexión», y nada sale del clan (INV-1). Aun así, (a) cualquiera puede listar los días en que cada niño visitó o interactuó y (c) quien refresca a menudo puede saber aproximadamente cuándo ocurrió algo, aunque la respuesta no lleve horas; ambas cosas se aceptan.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: R-E08-02, comparación entre Familias: un ranking puede hacer sentir mal a una casa que juega poco y (b) con la puntuación y la lista de Miembros se pueden deducir los días jugados de una Familia pequeña (en una de un solo Miembro, la barra equivale a sus días). Se decide lo conservador (D-E08-07), se redondea `score` a múltiplos de 5 para reducir la deducción, se acepta lo que queda y la historia del ranking va la última para que el responsable de producto pueda dejarla fuera del primer lanzamiento (OQ-1) sin replanificar.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: banda objetivo Good y mínimo aceptable Passable para OKR-1 y OKR-3.
- Assumption: la primera página del Muro del Clan (una consulta de 21 filas, los Carogotchis visibles, hasta 120, con `advance` y los nombres por ids) cabe en 10 ms de CPU; es la misma lectura de Carogotchis que `GET /api/clan` ya hace cada 60 s, y se mide en `preview`.
- Assumption: en «{propio} y {nombre} tuvieron una cita», {propio} es el Carogotchi del autor y {nombre} el del dueño; una entrada sin autor muestra el avatar del dueño.
- Assumption: «Ver huevo» pasa al paso siguiente del resumen y el huevo queda entre los pendientes de Casa.
- Assumption: para saber sin zonas horarias en el navegador que ha cambiado el Día del Clan, la respuesta del resumen lleva `nextDayAt` (inicio del siguiente Día del Clan) y la web lo compara con `serverNow` más el tiempo transcurrido.
- Decision: 2026-12-27 – El huevo de amistad de quien propuso la Cita puede volver a salirle en el resumen mientras siga esperando: se acepta. Sustituida el 2026-12-31 por D-E08-21: no vuelve a salirle.
- Decision: 2026-12-31 – Aprobado por el responsable de producto el 2026-12-31: D-E08-09, el Muro reutiliza la lectura del Clan: los enfermos sin guardar salen de `listClanCarogotchis` y, en el Muro de la Familia, de `listRoster`, que ya existen; no se construyen `listPendingSick` ni `mayFallSick`.
- Decision: 2026-12-31 – Aprobado por el responsable de producto el 2026-12-31: D-E08-10, un módulo `wall` que compone: `apps/api/src/features/wall` compone el Muro y el regreso; las consultas sobre `activity` y la tabla `activity_seen` siguen en `activity`, que no importa ningún módulo; el ranking va en `metrics`.
- Decision: 2026-12-31 – Aprobado por el responsable de producto el 2026-12-31: D-E08-11, de quién es la respuesta y quién marca: las tres lecturas llevan `memberId`, el Miembro de la sesión, y `POST /api/while-away/seen` exige el del perfil que enseña la pantalla: si no es el de la sesión, `forbidden` sin guardar.
- Decision: 2026-12-31 – Aprobado por el responsable de producto el 2026-12-31: D-E08-12, los usos de Emote, con su máximo: el resumen lleva `emotes: { used, max }` en lugar de `emotesLeft` con un máximo fijo de 5.
- Decision: 2026-12-31 – Aprobado por el responsable de producto el 2026-12-31: D-E08-13, el huevo de amistad es de su dueño: en el Muro, `actor` va a `null` y se pinta el avatar del dueño; en el Muro de la Familia, un huevo sale solo en la de su dueño.
- Decision: 2026-12-31 – Aprobado por el responsable de producto el 2026-12-31: D-E08-14, la Cita del resumen es la escena de E07: se reutiliza `DateScreen` con «Seguir» y «Saltar» y sin «¡Ya tienen {n} corazones!»; la imagen fija queda solo para el movimiento reducido.
- Decision: 2026-12-31 – Aprobado por el responsable de producto el 2026-12-31: D-E08-15 a D-E08-24, descritas en «Decisiones al empezar a construir» del diseño.
- Decision: 2026-12-31 – Decidido durante la construcción; pendiente de revisión del responsable de producto: D-E08-25, la fila «Ayudas de hoy» de la Visita mide 40 px.
- Decision: 2026-12-31 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-26, la entrada de un regalo no lleva el Objeto.
- Decision: 2026-12-31 – Aprobado por el responsable de producto el 2026-12-31: D-E08-27, el arte de la 8.1: los cinco iconos `wall-*`, como están en el commit `84c7c9b` (UXQ-131).
- Decision: 2026-12-31 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-28 a D-E08-31, descritas en «Decisiones al empezar a construir» del diseño.
- Decision: 2026-12-31 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-32 a D-E08-40, descritas en «Decisiones al empezar a construir» del diseño.
- Decision: 2026-12-31 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-41 a D-E08-47, descritas en «Decisiones al empezar a construir» del diseño.
- Decision: 2026-12-31 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-48 a D-E08-54 y la revisión de D-E08-46 y D-E08-47, en la ronda de arreglos, descritas en el mismo sitio. D-E08-48 y D-E08-49 cambian E08-REQ-08, E08-REQ-09 y E08-REQ-40.
- Decision: 2026-12-31 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-55, el resumen que sigue a un huevo o a una Cita no toma un toque durante 1000 ms, descrita en el mismo sitio. Precisa D-E08-38.
- Decision: 2027-01-01 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-56 a D-E08-61, al fijar los contratos de la 8.3, descritas en «Decisiones al empezar a construir» del diseño. D-E08-60 completa R-E08-02.
- Decision: 2027-01-01 – Decidido por el responsable de producto el 2027-01-01: D-E08-62 a D-E08-64, que solo cuentan los días terminados de la semana, nunca hoy; que quien llega cuenta desde el día en que llega; y que una Familia que ha jugado tiene siempre algo de barra. Sustituyen a D-E08-60 y D-E08-61 y cambian D-E08-06.
- Decision: 2027-01-01 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-65 a D-E08-68, el lunes sale una frase y ninguna Familia; el mínimo de la barra es un `score` de 5, que da la API; el día de llegada cuenta entero al terminar y una Familia sin días posibles sale con la barra vacía; y el pie pasa a ser «Da igual ser muchos o pocos: cuenta jugar cada día».
- Decision: 2027-01-01 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-69 a D-E08-72, el lunes sale entera la semana que acaba de terminar, como «La semana pasada», así que lo que se juega en domingo cuenta; la frase del principio queda solo para cuando nadie pudo jugar ningún día de la semana que se enseña; quien llega y quien se retira cuentan el lunes con las mismas reglas; y bajo el pie se lee «Lo de hoy se cuenta mañana». Cambian D-E08-65 y precisan D-E08-07.
- Decision: 2027-01-01 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-73 y D-E08-74, en la convergencia de la 8.3, descritas en «Decisiones al empezar a construir» del diseño.
- Decision: 2027-01-01 – Decidido por el responsable de producto el 2027-01-01: D-E08-75, en la ronda de arreglos de la 8.3: se acepta lo que el ranking deja deducir de las Familias pequeñas, y los documentos lo dicen entero. Completa R-E08-02.
- Decision: 2027-01-01 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E08-76 y D-E08-77, en la ronda de arreglos de la 8.3, descritas en «Decisiones al empezar a construir» del diseño.
