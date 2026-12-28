---
type: epic
title: "Cuidar un Carogotchi"
parent: initiative-caromagotchi
covers: ["CAP-2"]
okrs: [OKR-1, OKR-2]
invariants: [INV-1, INV-4, INV-5, INV-6, INV-7, INV-9, INV-10, INV-11]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md"]
companions: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/contract.yaml"]
after: []
refined: true
risk: high
---

# Cuidar un Carogotchi

## Decisiones del orquestador pendientes de revisión

Estas decisiones cierran OQ-5, UXQ-2 y UXQ-8 para que la épica se pueda construir; el responsable de producto puede cambiarlas.

- **D-E02-01:** Ritmo de decaimiento (cierra OQ-5): escala de 0 a 7200 con 5 segmentos; una cría bien cuidada aguanta un día sin visitas (queda en 2 o 3 segmentos), se pone triste a las 32 h y enferma a las 56 h de abandono total. Alternativas: más rápido (triste en un día) o más lento (triste a los 3 días). Motivo: quien cuida a diario y lo acuesta cuando la Energía baja no ve a su Carogotchi triste; sin dormirlo, la Energía lo entristece al segundo día. OKR-2 pide 3 días por semana. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-02:** Enfermar tras 24 h seguidas triste. Alternativas: 12 h o 48 h. Motivo: da un día de margen y hace posible UJ-3 tras unos días fuera. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-03:** «Curar» es gratis, siempre disponible para el dueño y deja al Carogotchi bien de inmediato (sube a 2 segmentos lo que esté por debajo). Alternativas: que solo quite la enfermedad y haya que dar de comer después, o que requiera medicina. Motivo: A-12 e INV-5 y porque es lo más claro para un niño. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-04:** Una acción solo se acepta si su medidor no está lleno («No tiene hambre»). Alternativas: aceptar siempre. Motivo: da sentido al medidor y acota las escrituras del plan gratuito. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-05:** Dormir lo decide el dueño, el Carogotchi se despierta solo con la Energía llena y dormido no come, no se baña ni juega. Alternativas: sueño automático por la noche. Motivo: no hay relojes ni horarios y es determinista. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-06:** «Jugar» es un toque con animación, sin minijuego (cierra UXQ-8) y gasta Energía. Alternativas: un minijuego. Motivo: el tamaño del MVP. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-07:** El Huevo necesita 5 toques de «Calor» y el primero nace en la primera sesión, sin esperas para Musguín (cierra UXQ-2); E05 puede fijar esperas por Especie. Alternativas: incubación de horas o cuidados variados. Motivo: un niño de 6 años debe ver nacer a su Carogotchi el primer día (UJ-1). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-08:** El primer Huevo es siempre de Musguín hasta que E05 traiga el catálogo. Alternativas: elegir entre las comunes. Motivo: E02 solo posee la primera Especie. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-09:** La cría se hace adulta tras 3 días (72 h) acumulados estando bien; el abandono pausa el crecimiento sin borrarlo. Alternativas: 7 días o contar acciones. Motivo: se ve en la primera semana y sin castigo. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-10:** El nombre se pone al nacer; el dueño lo cambia cuando quiera y los administradores cambian el de los suyos (A-7) con PIN reciente. Alternativas: un nombre fijo. Motivo: permite corregir y moderar sin ayuda técnica. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-11:** «Cómo va el clan» es una pantalla mínima de OKR-1 y OKR-2 para el Administrador del Clan y la fecha de apertura (`openingDay`) se fija con un commit antes de abrir. Alternativas: solo la ruta, sin pantalla. Motivo: los OKR se leen en producción sin consultar la base de datos a mano. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-12:** No hay barra de pestañas hasta que exista una segunda pestaña. Alternativas: pintar la barra con una sola pestaña. Motivo: una pestaña sola no lleva a ningún sitio. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-13:** El paso de triste a bien no sale en la Actividad ni en el Muro; «se ha recuperado» solo se registra al salir de enfermo. Alternativas: registrar también la vuelta desde triste. Motivo: evita un Muro lleno de cambios menores. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-14:** Un Huevo no enferma ni se pone triste. Alternativas: que el Huevo pierda calor con el tiempo. Motivo: nadie castiga a quien aún no ha visto nacer a su Carogotchi. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-15:** Tope diario de comandos de juego: cada Miembro puede guardar como mucho 400 por Día del Clan (adoptar, cuidar, nacer, crecer y renombrar). Alternativas: ningún tope o un límite por minuto. Motivo: el plan gratuito admite 100 000 filas escritas al día y «Dormir»/«Arriba» o renombrar se pueden alternar sin fin. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-16:** Banda objetivo: Good (OKR-1 80 %, OKR-2 50 %); mínimo aceptable: Passable. Alternativas: fijar Passable o Excellent como objetivo. Motivo: pone una meta exigente sin dar por fracaso una banda que ya es útil. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-17:** Con un `now` anterior a `last_updated_at`, o menos de un minuto posterior, `advance` devuelve un estado igual al recibido y sin transiciones; `hatchReady` y `evolveReady` lo siguen describiendo. Alternativas: dar un error. Motivo: un reloj atrasado no debe cambiar ni perder nada. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-18:** Ninguna función de `rules` modifica el estado, la Especie ni las cifras que recibe. Alternativas: modificar el estado recibido. Motivo: mismo instante, mismo resultado (INV-9). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-19:** `growth_minutes` no tiene tope: una cría lista que sigue bien continúa sumando hasta que el dueño confirma. Alternativas: parar en `minutesWellToEvolve`. Motivo: ninguna regla necesita un tope. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-20:** Un Carogotchi enfermo acepta «Comer», «Baño», «Dormir» y «Arriba» y sigue enfermo hasta «Curar», aunque no le quede ninguna estadística baja. Alternativas: rechazarlos hasta curarlo. Motivo: solo «Curar» saca de enfermo (E02-REQ-12) y cuidarlo no debe estar bloqueado. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-21:** `evolve` se acepta con cualquier bienestar, dormido o despierto. Confirmada por el orquestador el 2026-12-27, antes de la historia 2.4: el tiempo de crecimiento solo cuenta estando bien, así que el momento de crecer no necesita otra condición. Alternativas: exigir que esté bien y despierto. Motivo: el crecimiento ya se ha ganado estando bien. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-22:** La espera entre dos toques de «Calor» termina justo al cumplirse el intervalo; con intervalo 0 o sin un toque anterior nunca hay `cooling`. Alternativas: exigir que el intervalo se haya superado. Motivo: es la lectura directa de «pasados `warmIntervalMinutes`». Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-23:** Si una acción deja triste a un Carogotchi, lo está desde `last_updated_at`, con `became_sad` en ese instante. Con el contenido actual no puede ocurrir. Alternativas: fecharlo en el instante de la acción. Motivo: las transiciones caen en minutos ya aplicados. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-24:** Un Huevo siempre está bien, tenga las estadísticas que tenga, y «Calor» no recalcula su bienestar. Alternativas: recalcularlo como en las demás etapas. Motivo: un Huevo no decae (D-E02-14). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-25:** Un estado `well` con una estadística ya baja, que ninguna regla deja, pasa a triste en el primer minuto. Alternativas: rechazar el estado. Motivo: se aplica la regla de un minuto tal como está escrita. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-26:** Los archivos de contenido son estrictos: fallan con una clave desconocida o ausente, con una cifra negativa o fraccionaria y con un `energyGain` de 0. Alternativas: ignorar las claves desconocidas. Motivo: un error de escritura no debe pasar en silencio. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-27:** Nadie evita su retirada cuidando a su Carogotchi: si los dos primeros intentos de `member.retire` chocan, el tercero retira al Miembro sin guardar en ese lote el estado de sus Carogotchis, que se ajusta hasta `retired_at` al reactivarlo. Es la única excepción a E02-REQ-112 y E02-REQ-113. Alternativas: responder `conflict` y que el administrador lo repita. Motivo: la historia 1.3 ya decidió que un Miembro no puede frenar su retirada guardando su perfil. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-28:** Al reactivar, cada Carogotchi avanza primero hasta `retired_at` y después se desplaza por `rebase`, lo haya guardado o no la retirada. Vale también para quien se retiró antes de construirse la historia 2.5 y para un Huevo adoptado a la vez que la retirada, sin migración. Alternativas: una migración que congele a los ya retirados o una guarda nueva que cuente los Carogotchis. Motivo: con el dueño retirado nada cambia, así que el resultado es el mismo se calcule cuando se calcule (INV-9). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-29:** Los diálogos de retirar y reactivar no mencionan a los Carogotchis y la historia 2.5 no añade textos ni pantallas. Alternativas: avisar de que se congelan y vuelven igual. Motivo: EXPERIENCE.md ya fija esos textos y no pide otros. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-30:** Una Familia de un solo Miembro que juega cuenta en el aviso «una sola persona mueve a muchas familias» igual que una Familia grande en la que solo juega uno. Alternativas: excluir a las Familias de un solo Miembro. Motivo: es la lectura literal de la contramétrica del PRD; si el Clan tiene muchas Familias así, el aviso saldrá a menudo. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-31:** En «Cuidan 3 días o más» el total son todos los Miembros activos al acabar la semana, también los que aún tienen el PIN temporal, no han adoptado o entraron el domingo. En «Familias activas» basta con lo que hizo cualquier Miembro de la Familia durante la semana, aunque se retirara antes de acabar, si a la Familia le queda algún Miembro activo. Alternativas: contar solo a quien ya ha adoptado o a quien sigue activo. Motivo: quien no llega a jugar también cuenta para saber si el juego se hace costumbre (OKR-1 y OKR-2). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-32:** Un Carogotchi cuenta como mucho tiempo enfermo en cada semana que toca un mismo tramo de enfermedad de más de 72 h, medido desde que enfermó, aunque fuera en una semana anterior, hasta que se cura o acaba la semana leída. Cuenta también si se curó en esa semana. El tiempo triste no cuenta y el de retirada se descuenta sin partir el tramo. Alternativas: contar solo las horas de esa semana. Motivo: un tramo a caballo entre dos semanas no debe pasar inadvertido. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E02-33:** «Cómo va el clan» no muestra fechas, porcentajes, la banda objetivo ni la media de las semanas 5 a 8, que se calcula a mano; no pide el PIN; cambiar de semana no añade pasos al historial y la pantalla no se refresca sola. Alternativas: enseñar los días de la semana o la media. Motivo: EXPERIENCE.md solo pide la semana, dos cifras y los avisos. Decidido por el orquestador; pendiente de revisión del responsable de producto.

Las D-E02-17 a D-E02-26 se tomaron al construir la historia 2.1 sobre comportamientos que el diseño no escribe. Las pruebas de `rules` las afirman (`packages/rules/test/CONTRACTS-2.1.md`, «Pinned»). Las D-E02-27 a D-E02-29 se tomaron al fijar los contratos de la historia 2.5 (`apps/api/test/CONTRACTS-2.5.md`). Las D-E02-30 a D-E02-33, al fijar los de la historia 2.6 (`apps/api/test/CONTRACTS-2.6.md`).

### Puntos abiertos de la historia 2.1

Sin respuesta, pendientes de revisión del responsable de producto. Ninguna prueba de aceptación los afirma.

- Qué hace `startOfClanDay` con un texto que no es un día real y cualquier función con un instante que no es entero.
- Si un estado sin cambios es el mismo objeto.
- Si el contenido puede tener un `warmthToHatch` de 0 o una Especie con el nombre vacío. Hoy los esquemas rechazan ambos.
- Si el esquema debe atar entre sí las cifras de `care.json`. Acepta un `floor` de «Curar» igual o menor que `low` o mayor que `statMax`; lo primero solo se comprueba en el archivo actual.

### Decisiones de riesgo

- **RIESGO – R-E02-01 Datos de menores:** el nombre de un Carogotchi lo escribe un niño y lo ve todo el Clan. Se decide lo conservador: las mismas reglas que los nombres visibles (12 caracteres, sin símbolos), nunca en registros ni en Actividad y moderación por administradores. Alternativas: nombres de una lista cerrada o nombres visibles solo para la Familia. Motivo: A-7 ya trata el nombre como etiqueta y no como mensaje. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **RIESGO – R-E02-02 Irreversible:** `activity` no se puede borrar ni corregir por sus disparadores, así que un hecho erróneo queda para siempre. Se acepta porque lo fija AD-8 y nadie borra filas antes de la semana 8. Alternativas: permitir correcciones por el operador. Motivo: los OKR necesitan un registro que solo crece. No hay decisiones de dinero. Decidido por el orquestador; pendiente de revisión del responsable de producto.

## Description

Épica E02 del PRD, fase MVP. Cada Miembro adopta su primer Huevo, lo cuida y lo ve crecer; un Carogotchi desatendido enferma y se recupera. Incluye las reglas puras y el contenido (`packages/rules` y `packages/content`), la Actividad que mide los OKR de uso, los recibos de comandos, la Casa del juego y la lectura de OKR-1 y OKR-2. Las decisiones de diseño están en el arch-epic (AD-40 a AD-49) y en DESIGN.md y EXPERIENCE.md.

## Outcome

Cada Miembro adopta su primer Huevo, lo cuida y lo ve crecer; un Carogotchi desatendido enferma y se recupera.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | **Familias activas:** % de Familias con al menos un Miembro que cuida o interactúa en la semana | 0 | 60 % | 80 % | 100 % | Consulta semanal del registro de Actividad por Familia | S2, S3, S6 |
| OKR-2 | **Constancia de cuidado:** % de Miembros que cuidan un Carogotchi al menos 3 días por semana | 0 | 30 % | 50 % | 70 % | Consulta semanal: Días del Clan distintos con cuidado, por Miembro | S2, S3, S6 |

E02 instrumenta OKR-1 y OKR-2: registra `care.performed` y entrega las dos cifras y sus contramétricas. La banda se lee en las semanas 5 a 8 tras la apertura, como media de esas cuatro semanas. Banda objetivo: Good (OKR-1 80 %, OKR-2 50 %); mínimo aceptable: Passable (60 % y 30 %) (D-E02-16).

## Invariants

- **INV-1 – Acceso solo del clan:** SI una petición no pertenece a la sesión de un Miembro, ENTONCES el Sistema deberá denegar el acceso a los datos del Clan. Única excepción: tras presentar un Código de Familia válido, se ven los nombres y avatares de esa Familia para elegir perfil (A-6).
- **INV-4 – Sin texto libre entre Miembros:** El Sistema deberá limitar la comunicación entre Miembros a Emotes predefinidos. Los nombres de Miembro y de Carogotchi son etiquetas, no mensajes (A-7).
- **INV-5 – Sin muerte permanente:** El Sistema deberá mantener recuperable mediante cuidados a todo Carogotchi desatendido, sin importar el tiempo transcurrido.
- **INV-6 – Datos personales mínimos:** El Sistema deberá guardar como únicos datos personales de un Miembro su nombre visible y su avatar. El PIN es una credencial y nunca se muestra.
- **INV-7 – Cada uno cuida lo suyo:** SI un Miembro intenta modificar un Carogotchi ajeno por una vía distinta de una Interacción, ENTONCES el Sistema deberá rechazar el cambio.
- **INV-9 – Decaimiento determinista:** El Sistema deberá calcular las estadísticas de un Carogotchi solo a partir del último estado guardado, las marcas de tiempo y las reglas de su Especie. Dos consultas para el mismo instante dan el mismo resultado.
- **INV-10 – Estado compartido único:** El Sistema deberá resolver toda acción contra el estado compartido del Clan, nunca contra una copia guardada en un dispositivo. Esta regla deja abierto el camino al tiempo real (A-8).
- **INV-11 – Administración acotada:** SI un Administrador de Familia intenta gestionar a un Miembro de otra Familia, ENTONCES el Sistema deberá rechazar la operación.

## Requirements

**Historia 2.1 – Las reglas del cuidado dan siempre el mismo resultado**

- **E02-REQ-01 – Escala y medidor:** El Sistema deberá representar `food`, `hygiene`, `happiness` y `energy` como enteros de 0 a 7200, donde más es mejor, con un medidor `meter = ceil(valor / 1440)` de 0 a 5 segmentos.
- **E02-REQ-02 – Estadística baja:** El Sistema deberá considerar baja toda estadística con valor de 1440 o menos.
- **E02-REQ-03 – Minutos completos:** WHEN `advance` recibe `now`, el Sistema deberá aplicar `m = floor((now - last_updated_at) / 60000)` minutos y sumar `m * 60000` a `last_updated_at`, de modo que los segundos sobrantes cuenten para la vez siguiente.
- **E02-REQ-04 – Instante anterior:** IF `now` es anterior a `last_updated_at`, THEN el Sistema deberá devolver el estado sin cambios.
- **E02-REQ-05 – Tasas despierto:** WHILE una cría o un adulto está despierto, el Sistema deberá restar cada minuto las tasas `awake` de su Especie y etapa (Musguín: 3, 2, 3 y 2 en la cría; 2, 2, 2 y 2 en el adulto, para Comida, Limpieza, Alegría y Energía).
- **E02-REQ-06 – Tasas dormido:** WHILE una cría o un adulto está dormido, el Sistema deberá restar cada minuto las tasas `asleep` de su Especie y sumar `energyGain` a la Energía (Musguín: 1 de Comida, 1 de Limpieza, 0 de Alegría y 10 de Energía ganada).
- **E02-REQ-07 – Recorte:** WHEN el Sistema aplica un minuto o una acción, el Sistema deberá recortar cada estadística al intervalo de 0 a 7200.
- **E02-REQ-08 – Despertar solo:** WHEN un Carogotchi dormido alcanza 7200 de Energía, el Sistema deberá despertarlo, de modo que el minuto siguiente use las tasas de despierto.
- **E02-REQ-09 – Paso a triste:** WHEN en un minuto `t_k` un Carogotchi `well` queda con alguna estadística baja, el Sistema deberá pasarlo a `sad` con `sad_since = t_k` y emitir `carogotchi.became_sad` en `t_k` con `payload.stats` igual a las estadísticas bajas en el orden `food`, `hygiene`, `happiness`, `energy`.
- **E02-REQ-10 – Paso a enfermo:** WHEN un Carogotchi `sad` conserva alguna estadística baja y han pasado 1440 minutos desde `sad_since`, el Sistema deberá pasarlo a `sick` con `sad_since = null` y emitir `carogotchi.became_sick` en ese minuto.
- **E02-REQ-11 – Vuelta a bien sin hecho:** WHEN un Carogotchi `sad` queda sin ninguna estadística baja, el Sistema deberá pasarlo a `well` con `sad_since = null` sin emitir ningún hecho de Actividad.
- **E02-REQ-12 – Enfermo persistente:** WHILE un Carogotchi está `sick`, el Sistema deberá mantenerlo `sick` hasta que una acción «Curar» lo saque.
- **E02-REQ-13 – Crecimiento solo estando bien:** WHILE una cría queda `well` tras aplicar un minuto, el Sistema deberá sumar 1 a `growth_minutes`, sin borrar lo acumulado cuando está `sad` o `sick`.
- **E02-REQ-14 – El Huevo no decae:** WHILE un Carogotchi está en etapa `egg`, el Sistema deberá avanzar solo `last_updated_at`, sin cambiar sus estadísticas ni su bienestar `well`.
- **E02-REQ-15 – Etapa lista sin cambio:** WHEN `advance` termina, el Sistema deberá informar `hatchReady` (Huevo con `warmth` igual o mayor que `warmthToHatch`) y `evolveReady` (cría con `growth_minutes` igual o mayor que `minutesWellToEvolve`) sin cambiar la etapa.
- **E02-REQ-16 – Id determinista:** El paquete `rules` deberá exportar `transitionId(carogotchiId, transition)`, que devuelve `{type}:{carogotchiId}:{occurredAt}` para cada transición de bienestar.
- **E02-REQ-17 – Mismo instante, mismo resultado:** El Sistema deberá dar el mismo estado y las mismas transiciones para el mismo estado guardado, instante y reglas de Especie, tanto si avanza de una vez como en varios cortes (INV-9).
- **E02-REQ-18 – Coste acotado:** El paquete `rules` deberá calcular `advance` por tramos entre umbrales, como mucho unos 12, con un coste que no dependa de los días transcurridos.
- **E02-REQ-19 – Ningún estado irrecuperable:** El Sistema deberá permitir llevar a `well` con cuidados a un Carogotchi desde cualquier estado, también desde las cuatro estadísticas a 0 y `sick` (INV-5).
- **E02-REQ-20 – Reglas puras:** El paquete `rules` deberá exponer `advance`, `applyCare`, `availableActions`, `hatch`, `evolve`, `rebase`, `metersOf` y `transitionId` sin E/S, reloj, azar, `Intl` ni dependencias de ejecución.
- **E02-REQ-21 – Rebase:** WHEN se llama a `rebase` con `deltaMs`, el Sistema deberá sumar `deltaMs` a `last_updated_at`, `sad_since` y `last_warmed_at` sin cambiar nada más.
- **E02-REQ-22 – Contenido validado:** La integración continua deberá validar con Zod los archivos JSON de `packages/content` (`care.json`, `clan.json` y `species/musguin.json`) y fallar si alguno no cumple su esquema.
- **E02-REQ-23 – Ids de contenido estables:** El paquete `content` deberá mantener estables los ids de contenido, retirándolos con `retired: true` sin borrarlos ni reutilizarlos.
- **E02-REQ-24 – Sin ids de Especie en el código:** El Sistema deberá decidir tasas, umbrales y adopción solo a partir de los datos de contenido, sin comparar con un id concreto de Especie, de modo que un cambio de tasas se aplique al tiempo aún no guardado.
- **E02-REQ-25 – Un solo Día del Clan:** El Sistema deberá calcular el Día del Clan (`YYYY-MM-DD`) con la única función `clanDay(now)` y la zona `Europe/Madrid` de `clan.json`, de modo que `2027-03-27T23:00:00Z` sea `2027-03-28`, `2027-03-28T22:00:00Z` sea `2027-03-29`, `2027-10-30T22:00:00Z` sea `2027-10-31` y `2027-10-31T23:00:00Z` sea `2027-11-01`.
- **E02-REQ-26 – Inicio del Día del Clan:** WHEN se llama a `startOfClanDay(day)`, el Sistema deberá devolver el instante UTC en que empieza ese día local en la zona del Clan.
- **E02-REQ-27 – Puertas y pruebas de las reglas:** La integración continua deberá ejecutar dentro de `pnpm test` las pruebas de `rules` (ejemplos A a F, componibilidad con cortes de semilla fija, recuperación desde cualquier estado, `now` anterior, `rebase` y decaimiento igual a través de un cambio de hora) y la validación de `content`.

**Historia 2.2 – Cada Miembro adopta su primer Huevo y lo ve nacer**

- **E02-REQ-28 – Tablas de cuidado:** La integración continua deberá crear con las migraciones `0005_carogotchis.sql` y `0006_activity_grants_receipts.sql` las tablas `STRICT` `carogotchis`, `activity`, `grants`, `command_receipts` y `daily_usage` con SQL portable.
- **E02-REQ-29 – Actividad solo crece:** IF una sentencia intenta `UPDATE` o `DELETE` sobre `activity`, THEN el Sistema deberá rechazarla con los disparadores del archivo aparte `0007_activity_append_only_sqlite.sql`, marcado en su primera línea como específico de SQLite.
- **E02-REQ-30 – Hechos por el almacén:** WHEN un módulo confirma un lote con `facts` construidos con `newFact`, que valida el `payload` de cada tipo, `commitBatch` deberá insertarlos en el mismo lote y devolver cada hecho con el `seq` creciente que solo asigna el adaptador.
- **E02-REQ-31 – Columnas de un hecho:** El Sistema deberá guardar de cada hecho tipo, autor y su Familia, Carogotchis, dueño y su Familia, `origin`, `clan_day` de `occurred_at`, `occurred_at` (`max(now, last_updated_at)` en los hechos de un comando y el minuto exacto en las transiciones por falta de cuidados), `recorded_at` y `payload`, con ids y nunca nombres.
- **E02-REQ-32 – Recibo en el lote:** WHEN un comando con `commandId` confirma, el Sistema deberá guardar en el mismo lote un recibo `(memberId, commandId)` con el hash SHA-256 de la petición, el estado y el cuerpo, sin guardar recibo de los rechazos.
- **E02-REQ-33 – Respuesta guardada:** WHEN llega un `commandId` ya recibido con el mismo hash, el Sistema deberá devolver el estado y el cuerpo guardados, con el `serverNow` original, sin ejecutar nada.
- **E02-REQ-34 – Mismo id con otro cuerpo:** IF un `commandId` ya usado llega con otro hash, THEN el Sistema deberá responder `validation_failed` con `details.fields: ["commandId"]`.
- **E02-REQ-35 – Limpieza de recibos:** El Sistema deberá declarar la sentencia que borra los recibos de más de 7 días en el archivo SQL de limpieza semanal o, si la historia 1.6 de E01 aún no lo ha creado, en el arch-epic de E02.
- **E02-REQ-36 – Listar mis Carogotchis:** WHEN un Miembro llama a `GET /api/carogotchis`, el Sistema deberá responder 200 `{ serverNow, canAdopt, carogotchis }`, con la `version` de cada Carogotchi y `advance` aplicado solo en memoria.
- **E02-REQ-37 – Adoptar:** WHEN un Miembro sin concesión `adoption:{memberId}` llama a `POST /api/carogotchis/adopt`, el Sistema deberá responder 201 tras confirmar en un solo lote la concesión entregada, el Huevo (`warmth = 0`, sin nombre), la subida de `members.version` y los hechos `egg.granted` y `carogotchi.adopted`.
- **E02-REQ-38 – Ya adoptó:** IF el Miembro ya tiene la concesión de adopción, también si la adopción llega a la vez desde otro dispositivo, THEN el Sistema deberá responder 409 `state_changed` con `details.reason` `already_adopted`.
- **E02-REQ-39 – Especie de adopción:** WHEN el Sistema crea el Huevo de adopción, el Sistema deberá elegir su Especie entre `adoptionSpeciesIds` de `clan.json` (hoy solo `musguin`) con la semilla de la petición.
- **E02-REQ-40 – Calor:** WHEN el dueño envía `warm` a su Huevo con `warmth` menor que `warmthToHatch` (5 en Musguín, sin espera), el Sistema deberá sumar 1 a `warmth` y guardar `last_warmed_at`.
- **E02-REQ-41 – Calor lleno:** IF el dueño envía `warm` a un Huevo con `warmth` igual a `warmthToHatch`, THEN el Sistema deberá responder `state_changed` con `reason` `not_needed`, manteniendo `hatchReady`.
- **E02-REQ-42 – Eclosión:** WHEN el dueño llama a `POST /api/carogotchis/{id}/hatch` con un `name` válido y `hatchReady`, el Sistema deberá pasarlo a `baby` despierto y `well` con 4320, 5760, 5760 y 7200, `growth_minutes = 0`, `hatched_at` y el hecho `carogotchi.hatched` con `origin` `normal` y `payload.speciesId`.
- **E02-REQ-43 – Nombre no válido al nacer:** IF el `name` de la eclosión no tiene de 1 a 12 caracteres según `displayNameSchema`, THEN el Sistema deberá responder `validation_failed` sin cambiar nada.
- **E02-REQ-44 – Eclosión sin estar listo:** IF llega `hatch` sobre un Huevo sin `hatchReady` o sobre algo que no es un Huevo, THEN el Sistema deberá responder `state_changed` con `reason` `not_ready` o `not_egg` según el caso.
- **E02-REQ-45 (OKR-1) (OKR-2) – Calor cuenta como cuidado:** WHEN se acepta un `warm` del dueño, el Sistema deberá registrar en el mismo lote `care.performed` con `payload` `{ "action": "warm" }`.
- **E02-REQ-46 – Solo el dueño:** IF un Miembro envía `care` o `hatch` sobre un Carogotchi ajeno, THEN el Sistema deberá responder `forbidden` sin cambiar datos (INV-7).
- **E02-REQ-47 – Sesión y PIN temporal:** IF una ruta de Carogotchis llega sin sesión o con PIN temporal, THEN el Sistema deberá responder `unauthenticated` o `forbidden` respectivamente (INV-1).
- **E02-REQ-48 – Carogotchi no encontrado:** IF el id de un Carogotchi no existe o está mal formado, THEN el Sistema deberá responder `not_found`.
- **E02-REQ-49 – Respuestas tolerantes:** El paquete `contracts` deberá declarar las respuestas nuevas desde E02 con objetos que ignoran claves desconocidas, sin añadir campos a `Me`.
- **E02-REQ-50 – Registros sin nombres:** El Sistema deberá registrar de cada petición de Carogotchi solo id de petición, ruta sin parámetros, estado, duración y código, sin nombres, cuerpos ni `commandId`.
- **E02-REQ-51 – Prueba de todas las rutas:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán recorrer cada ruta nueva sin sesión, con otro Miembro, con otra Familia y con PIN temporal.
- **E02-REQ-52 – Pruebas de repetición:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán cubrir el reintento y la doble entrega del mismo `commandId` y la adopción desde dos dispositivos con un solo Huevo como resultado.
- **E02-REQ-53 – Casa sin Carogotchi:** WHILE `canAdopt` es verdadero, la web deberá mostrar en Casa el nido con el botón «Adoptar mi huevo».
- **E02-REQ-54 – Casa con Huevo:** WHILE el Carogotchi es un Huevo sin `hatchReady`, la web deberá mostrar el medidor «Calor» de 5 segmentos y una sola tecla «Calor».
- **E02-REQ-55 – Nacimiento:** WHEN el medidor de calor está lleno, la web deberá mostrar «¡Va a nacer!» como botón principal que abre a pantalla completa «Ponle nombre» con el campo «Nombre» y «Listo».
- **E02-REQ-56 – Acción en curso y fallo:** IF un comando de adopción, calor o eclosión falla o no responde, THEN la web deberá mostrar «No ha podido ser» con «Reintentar» usando el mismo `commandId`, sin mostrar éxito antes de la respuesta.
- **E02-REQ-57 – Huevo accesible:** La web deberá dar al Huevo un texto alternativo y anunciar al lector de pantalla cada cambio del medidor de calor.
- **E02-REQ-58 – Eclosión sin movimiento:** WHILE está activo «Menos movimiento» o `prefers-reduced-motion`, la web deberá mostrar la eclosión sin transiciones ni bucles.
- **E02-REQ-59 – Armazón y colores:** La web deberá pintar Casa dentro de `shell.tsx`, sin barra de pestañas mientras haya una sola registrada, con las 16 variables de color en `styles.css`.
- **E02-REQ-60 – Recorrido de humo:** La integración continua deberá ejecutar en `adoption.spec.ts`, etiquetado `@ci`, el recorrido de humo en tamaño móvil de adoptar, dar calor y nacer con nombre, que completa UJ-1.

**Historia 2.3 – El Carogotchi se cuida, enferma y se recupera**

- **E02-REQ-61 – Comer:** WHEN el dueño envía `feed` a un Carogotchi despierto con medidor de Comida menor que 5, el Sistema deberá sumar 2880 a `food` con tope 7200.
- **E02-REQ-62 – Baño:** WHEN el dueño envía `clean` a un Carogotchi despierto con medidor de Limpieza menor que 5, el Sistema deberá sumar 4320 a `hygiene` con tope 7200.
- **E02-REQ-63 – Jugar:** WHEN el dueño envía `play` a un Carogotchi despierto, no `sick`, con medidor de Alegría menor que 5 y `energy` de 2161 o más, el Sistema deberá sumar 2880 a `happiness` con tope 7200 y restar 720 a `energy`.
- **E02-REQ-64 – Dormir y despertar:** WHEN el dueño envía `sleep` (despierto, medidor de Energía menor que 5) o `wake` (dormido), el Sistema deberá guardar `asleep` a verdadero o a falso respectivamente.
- **E02-REQ-65 – Curar:** WHEN el dueño envía `heal` a un Carogotchi `sick`, dormido o despierto, el Sistema deberá subir a 2880 cada estadística que esté por debajo y dejarlo `well` sin despertarlo.
- **E02-REQ-66 – Acción fuera de estado:** IF una acción no encaja con la etapa, el sueño o la salud del Carogotchi, THEN el Sistema deberá responder `state_changed` con `reason` `egg`, `asleep`, `awake`, `sick` o `not_sick` según corresponda.
- **E02-REQ-67 – Medidor lleno:** IF llega `feed`, `clean`, `play` o `sleep` con su medidor en 5, THEN el Sistema deberá responder `state_changed` con `reason` `not_needed` sin cambiar nada.
- **E02-REQ-68 – Demasiado cansado:** IF llega `play` con `energy` de 2160 o menos, THEN el Sistema deberá responder `state_changed` con `reason` `too_tired`.
- **E02-REQ-69 – Orden de motivos:** WHEN una acción tiene varios motivos de rechazo, el Sistema deberá devolver el primero en el orden `egg`/`not_egg`, `asleep`/`awake`, `sick`/`not_sick`, `not_needed`, `too_tired`, `cooling`.
- **E02-REQ-70 – Bienestar tras la acción:** WHEN el Sistema acepta una acción sobre un Carogotchi no `sick`, el Sistema deberá recalcular al instante su bienestar (`sad` si queda alguna estadística baja, `well` si no queda ninguna).
- **E02-REQ-71 – Recuperación registrada:** WHEN «Curar» saca a un Carogotchi de `sick`, el Sistema deberá registrar `carogotchi.recovered` con `payload` `{ "by": "owner" }` en el mismo lote.
- **E02-REQ-72 – Cuidar es gratis:** El Sistema deberá permitir las siete acciones de cuidado sin Objetos ni coste (A-12), sin más límite diario que el tope de comandos de juego.
- **E02-REQ-73 (OKR-1) (OKR-2) – Cuidado medible:** WHEN se acepta una acción del dueño distinta de `wake`, el Sistema deberá registrar `care.performed` con `payload.action`, solo cuando el autor es el dueño.
- **E02-REQ-74 – Transiciones guardadas:** WHEN un comando guarda el estado avanzado, el Sistema deberá guardar en el mismo lote cada transición pendiente sin autor, con su instante exacto y su id determinista.
- **E02-REQ-75 – Lectura con pendientes:** WHEN `listCarogotchisOf(memberId, now)` o `readCarogotchi(id, now)` del módulo `care` devuelven un Carogotchi, el Sistema deberá devolver sin escribir `{ carogotchi, pendingTransitions }`, de modo que unir por `transitionId` las pendientes con los hechos guardados no deje duplicados.
- **E02-REQ-76 – Dos cuidados a la vez:** WHEN dos comandos `care` concurren sobre el mismo Carogotchi, el Sistema deberá repetir el que pierde la guarda `versionIs` sobre el estado nuevo y responderle con éxito o con `state_changed`.
- **E02-REQ-77 – Solo intención:** El Sistema deberá aceptar en `POST /api/carogotchis/{id}/care` solo `commandId` y `action`, sin estadísticas, cantidades ni resultados del cliente.
- **E02-REQ-78 – Reintentos agotados:** IF un comando de cuidado pierde la guarda en sus 3 intentos, THEN el Sistema deberá responder `conflict` para que la web ofrezca repetirlo con el mismo `commandId`.
- **E02-REQ-79 – Un día sin visitas:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán comprobar que una cría que parte de 7200 en las cuatro muestra tras 1440 minutos 2880, 4320, 2880 y 4320 (medidores 2, 3, 2 y 3) y sigue `well`.
- **E02-REQ-80 – Pruebas de carreras de cuidado:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán cubrir dos cuidados simultáneos, una fila de `activity` sembrada con el id de una transición pendiente (que acaba en `conflict` tras 3 intentos) y un reloj anterior a `last_updated_at`, que nunca retrocede.
- **E02-REQ-81 – Pruebas `@ci` del cuidado:** La integración continua deberá ejecutar con la etiqueta `@ci` un cuidado que sube un medidor y el rechazo `forbidden` por la API de cuidar el Carogotchi de otro.
- **E02-REQ-82 – Cuatro medidores:** WHILE el Carogotchi es cría o adulto, la web deberá mostrar cuatro medidores de 5 segmentos con los nombres Comida, Limpieza, Alegría y Energía, expuestos como `meter`, en `brick` con «!» cuando la estadística está baja.
- **E02-REQ-83 – Cinco teclas:** La web deberá mostrar siempre en el mismo orden las teclas Comer, Baño, Jugar, Dormir y Curar, con las no disponibles en `aria-disabled` pero tocables.
- **E02-REQ-84 – Tecla hasta la respuesta:** WHEN alguien toca una tecla disponible, la web deberá mantenerla hundida hasta la respuesta y animar el efecto solo si el servidor lo confirma.
- **E02-REQ-85 – Tecla que explica:** WHEN alguien toca una tecla no disponible, la web deberá mostrar en un `toast` «No tiene hambre», «Ya está limpio», «No quiere jugar más», «No tiene sueño», «Está dormido», «Está cansado», «Está malito. ¡Cúralo!» o «Está sano» según la tecla y el `reason`.
- **E02-REQ-86 – Dormir y noche:** WHILE el Carogotchi duerme, la web deberá mostrar la escena de noche con la tecla «Arriba» en lugar de «Dormir».
- **E02-REQ-87 – Prioridad de la escena:** La web deberá representar un solo estado con la prioridad dormido, enfermo, triste y bien, con insignia y escenario.
- **E02-REQ-88 – Tecla que hace falta:** WHILE el Carogotchi está `sad` o `sick`, la web deberá marcar la tecla que hace falta (con «Curar» resaltada si está enfermo y «Dormir» marcada si solo la Alegría está baja y «Jugar» se rechaza por `too_tired`).
- **E02-REQ-89 – Texto alternativo vivo:** La web deberá actualizar el texto alternativo del Carogotchi con su estado y anunciar cada cambio de medidor al lector de pantalla.
- **E02-REQ-90 – Refresco sin renovar:** WHEN la pantalla recupera el foco o pasan 60 segundos con la pestaña visible, la web deberá volver a leer `GET /api/carogotchis` con `X-Refresh: auto`.
- **E02-REQ-91 – Respuesta más antigua:** IF llega una respuesta con `version` menor que la mostrada, o con la misma `version` y `serverNow` menor, THEN la web deberá descartarla.
- **E02-REQ-92 – Fallo y sin conexión:** IF no hay conexión o el servidor falla, THEN la web deberá mostrar «No hay conexión» o el `toast` «No ha podido ser» sin predecir el resultado.
- **E02-REQ-93 – Sin prisa ni culpa:** La web deberá presentar el cuidado sin cuentas atrás, temporizadores ni textos que culpen a quien no ha venido.

**Historia 2.4 – El Carogotchi crece y lleva su nombre**

- **E02-REQ-94 – Evolución lista:** WHEN una cría acumula 4320 minutos en `well`, el Sistema deberá devolver `evolveReady` verdadero en su vista sin cambiar la etapa.
- **E02-REQ-95 – Evolucionar:** WHEN el dueño llama a `POST /api/carogotchis/{id}/evolve` con `evolveReady`, el Sistema deberá pasarlo a `adult` con `evolved_at` y el hecho `carogotchi.evolved`, sin cambiar estadísticas ni sueño.
- **E02-REQ-96 – Evolución no lista:** IF llega `evolve` sobre una cría sin `evolveReady` o sobre algo que no es una cría, THEN el Sistema deberá responder `state_changed` con `reason` `not_ready` o `not_baby` según el caso.
- **E02-REQ-97 – Renombrar lo propio:** WHEN el dueño llama a `POST /api/carogotchis/{id}/rename` con un nombre válido, el Sistema deberá responder 200 con ese nombre guardado, sumando 1 a `version` solo si cambia, sin ejecutar `advance` ni tocar estadísticas.
- **E02-REQ-98 – El Huevo no se renombra:** IF llega `rename` sobre un Huevo, THEN el Sistema deberá responder `state_changed` con `reason` `egg`.
- **E02-REQ-99 – Nombre no válido:** IF el nombre nuevo no cumple `displayNameSchema` (1 a 12 caracteres), THEN el Sistema deberá responder `validation_failed` sin cambios.
- **E02-REQ-100 – Administrador de Familia:** WHEN un Administrador de Familia renombra el Carogotchi de cualquier Miembro de su Familia, administradores incluidos, con PIN escrito en los últimos 10 minutos, el Sistema deberá guardar el nombre, respondiendo `pin_required` si el PIN no es reciente.
- **E02-REQ-101 – Fuera de alcance:** IF un Miembro intenta renombrar un Carogotchi ajeno, o un Administrador de Familia uno de otra Familia, THEN el Sistema deberá responder `forbidden` (INV-7).
- **E02-REQ-102 – Administrador del Clan:** WHEN el Administrador del Clan renombra cualquier Carogotchi de un Miembro activo con PIN reciente, el Sistema deberá guardar el nombre nuevo.
- **E02-REQ-103 – Suceso de seguridad:** WHEN un administrador renombra un Carogotchi ajeno, el Sistema deberá anotar en el mismo lote el suceso `carogotchi_renamed` con los ids del dueño, de su Familia y del pase de dispositivo de la petición, el tipo y el instante, sin nombres.
- **E02-REQ-104 – Lista de Carogotchis de un Miembro:** WHEN una sesión llama a `GET /api/members/{id}/carogotchis`, el Sistema deberá responder 200 con hasta 50 Carogotchis sin `actions`, o `not_found` si el Miembro no existe o está retirado.
- **E02-REQ-105 – Tasas de adulto:** WHILE un Carogotchi es adulto, el Sistema deberá aplicarle las tasas `adult` de su Especie (Musguín: 2 por minuto en las cuatro despierto).
- **E02-REQ-106 – Crecer en la web:** WHEN la vista llega con `evolveReady`, la web deberá mostrar «¡Está creciendo!», que abre «¡{nombre} ha crecido!» con «¡Vale!» tras confirmar el servidor.
- **E02-REQ-107 – Cambiar nombre en la web:** WHEN el dueño toca el nombre en Casa, la web deberá abrir el `sheet` «Cambiar nombre» con el campo, «Guardar», el aviso «Guardado» y el error «Ese nombre no vale».
- **E02-REQ-108 – Sus Carogotchis:** WHEN un administrador abre la ficha de un Miembro en «Mi Familia» o lo despliega en Clan (administración), la web deberá listar «Sus Carogotchis» con «Cambiar nombre».
- **E02-REQ-109 – Carreras de crecimiento y nombre:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán cubrir dos eclosiones, dos evoluciones, un renombrado a la vez que un cuidado y un renombrado mientras quitan el cargo al administrador, que recibe `unauthenticated`.
- **E02-REQ-110 – Acceso al renombrar:** La integración continua deberá ejecutar con la etiqueta `@ci` el rechazo del renombrado de un Administrador de Familia a un Carogotchi de otra Familia.
- **E02-REQ-111 – Evolución de extremo a extremo:** La integración continua deberá ejecutar con la etiqueta `@ci` el camino feliz de una evolución sembrada en D1.

**Historia 2.5 – Retirar y reactivar congela y restaura a los Carogotchis**

- **E02-REQ-112 – Retirar avanza y guarda:** WHEN se confirma `member.retire`, el Sistema deberá aplicar `advance` hasta `retired_at` a cada Carogotchi del Miembro y guardar su estado y sus transiciones como hechos en el mismo lote. **Excepción (D-E02-27):** el tercer intento, o un Carogotchi que no se puede leer o avanzar, retira al Miembro sin guardar ninguno; se ajustan al reactivarlo (D-E02-28). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **E02-REQ-113 – Guarda de versión en ambos lotes:** WHEN se confirma `member.retire` o `member.reactivate`, el Sistema deberá exigir `versionIs` de cada Carogotchi afectado. **Excepción (D-E02-27):** un lote de retirada que no guarda Carogotchis no exige su versión. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **E02-REQ-114 – Congelado mientras retirado:** WHILE un Miembro está retirado, el Sistema deberá mantener sus Carogotchis sin leer ni avanzar, con el estado guardado en `retired_at`.
- **E02-REQ-115 – Ocultos en las consultas:** WHILE un Miembro está retirado, las consultas públicas del módulo `care` deberán excluir sus Carogotchis, salvo `listCarogotchisForMetrics(store, memberIds, until)`, de solo lectura, sin filtro y solo para `metrics`.
- **E02-REQ-116 – No encontrados:** IF una lectura o un comando apunta a un Carogotchi de un Miembro retirado, THEN el Sistema deberá responder `not_found` a todos, también a los administradores.
- **E02-REQ-117 – Dueño activo en cada comando:** WHEN se confirma un comando de juego, el Sistema deberá exigir con `memberActive` que siguen activos el Miembro que actúa y el dueño del Carogotchi afectado.
- **E02-REQ-118 – Reactivar desplaza el tiempo:** WHEN se confirma `member.reactivate`, el Sistema deberá aplicar `rebase` con `Δ = reactivated_at - retired_at`, mínimo 0, a cada Carogotchi, sumando 1 a su `version` en el mismo lote.
- **E02-REQ-119 – Como si no existiera el intervalo:** El Sistema deberá dejar a un Carogotchi retirado y reactivado en el mismo estado que si el intervalo no existiera, sin transiciones fechadas dentro de la retirada.
- **E02-REQ-120 – Lo listo sigue listo:** WHEN se reactiva a un Miembro cuyo Carogotchi tenía la eclosión o la evolución lista, el Sistema deberá devolverlo con `hatchReady` o `evolveReady` verdadero.
- **E02-REQ-121 – Cuidar a la vez que retiran:** WHEN un cuidado concurre con la retirada de su dueño, el Sistema deberá aplicar solo un orden (si gana el cuidado, la retirada se repite con el estado nuevo; si gana la retirada, el cuidado acaba en `unauthenticated`). **Excepción (D-E02-27):** si el cuidado gana en los dos primeros intentos, el tercero retira sin guardar el Carogotchi, que queda como lo dejó el cuidado. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **E02-REQ-122 – Pruebas de retirada:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán cubrir por las rutas el ejemplo F (retirada a `L + 90 s`, reactivación 10 días después y 1 minuto aplicado 30 s más tarde) y la carrera con un cuidado.

**Historia 2.6 – El Administrador del Clan lee cómo va el clan**

- **E02-REQ-123 (OKR-1) (OKR-2) – Semana n:** WHEN el Sistema calcula la semana `n`, el Sistema deberá tomar los 7 Días del Clan desde el lunes de la semana que contiene `openingDay` más `7 × (n - 1)` días.
- **E02-REQ-124 – Solo semanas cerradas:** IF `week` es menor que 1, está mal formada o no está cerrada (`clanDay(now)` no posterior a su último día), THEN el Sistema deberá responder `validation_failed` con `details.fields: ["week"]`.
- **E02-REQ-125 (OKR-1) (OKR-2) – Miembro activo en la semana:** El Sistema deberá contar activo en una semana al Miembro creado hasta su último día sin ningún periodo de retirada que contenga ese final, calculado en código sin funciones de fecha de SQL.
- **E02-REQ-126 (OKR-1) – Familias activas:** WHEN se pide una semana, el Sistema deberá contar en `okr1` las Familias con algún `care.performed` o `interaction.*` de un Miembro suyo, por `actor_family_id`, entre las Familias con algún Miembro activo.
- **E02-REQ-127 (OKR-2) – Constancia de cuidado:** WHEN se pide una semana, el Sistema deberá contar en `okr2` los Miembros activos con `care.performed` en 3 o más `clan_day` distintos, entre todos los Miembros activos.
- **E02-REQ-128 (OKR-1) – Familias de un solo Miembro:** WHEN más de la mitad de las Familias activas lo son por un único Miembro, el Sistema deberá devolver `okr1SingleMemberFamilies.alarm` verdadero junto a `count` y `activeFamilies`.
- **E02-REQ-129 (OKR-2) – Carogotchis mucho tiempo enfermos:** WHEN más del 20 % de los Carogotchis no Huevo de los Miembros activos en la semana, también de los retirados después (leídos con `listCarogotchisForMetrics`), suman más de 4320 minutos seguidos `sick` con parte del tramo en la semana (hechos, transiciones pendientes y retirada descontada), el Sistema deberá devolver `okr2LongSick.alarm` verdadero con `count` y `carogotchis`.
- **E02-REQ-130 – Acceso a las métricas:** IF alguien que no es el Administrador del Clan llama a `GET /api/admin/metrics`, THEN el Sistema deberá responder `forbidden`, o `unauthenticated` sin sesión, sin exigir PIN reciente al Administrador del Clan.
- **E02-REQ-131 – Una semana por petición:** WHEN el Administrador del Clan pide las métricas de una semana cerrada, el Sistema deberá responder `{ week, latestClosedWeek, firstDay, lastDay, okr1, okr2, counters }` con numeradores y denominadores enteros, leyendo una sola semana con índices y `LIMIT` en 10 ms de CPU.
- **E02-REQ-132 – Cómo va el clan:** WHEN el Administrador del Clan abre «Cómo va el clan» en Clan (administración), la web deberá mostrar la semana cerrada más reciente («Semana 3», «Familias activas: 3 de 4», «Cuidan 3 días o más: 12 de 30») con «Anterior» y «Siguiente».
- **E02-REQ-133 – Vacío y avisos:** IF la respuesta trae `week` nulo o una contramétrica en alarma, THEN la web deberá mostrar «Aún no hay semanas cerradas», «Ojo: una sola persona mueve a muchas familias» u «Ojo: muchos llevan días malitos» según el caso.
- **E02-REQ-134 – Fecha de apertura:** El Sistema deberá tomar la semana 1 de `openingDay` de `clan.json` (provisional `2027-01-04`, un lunes), que una persona fija con un commit antes de abrir el juego.
- **E02-REQ-135 – Pruebas `@ci` de las métricas:** La integración continua deberá ejecutar con la etiqueta `@ci` el camino feliz de las métricas del Administrador del Clan y su rechazo a un Miembro.

**Historia 2.2 – Tope diario**

- **E02-REQ-136 – Uso del día en el lote:** WHEN se confirma un comando de juego aceptado (`adopt`, `care`, `hatch`, `evolve` o `rename` que guarde algo), el Sistema deberá sumar 1 en el mismo lote al uso `command` de `daily_usage` del Miembro que actúa en su Día del Clan, bajo la guarda `usageBelow`.
- **E02-REQ-137 – Tope del día:** IF llega `adopt`, `warm` o `hatch` de un Miembro que ya suma en el Día del Clan `dailyCommandMax` (400 en `care.json`) comandos aceptados, THEN el Sistema deberá responder 409 `daily_limit_reached` sin guardar nada, sin contar los rechazos ni las repeticiones idempotentes.

**Historia 2.3 – Tope diario**

- **E02-REQ-138 – Tope en el resto de cuidados:** IF llega `feed`, `clean`, `play`, `sleep`, `wake` o `heal` con el tope del día alcanzado, THEN el Sistema deberá responder `daily_limit_reached` sin cambiar nada.
- **E02-REQ-139 – Aviso del tope:** IF un comando responde `daily_limit_reached`, THEN la web deberá mostrar el `toast` «Por hoy ya está. Vuelve mañana», dejando las teclas como están.

**Historia 2.4 – Tope diario**

- **E02-REQ-140 – Tope al crecer y renombrar:** IF llega `evolve` o `rename` (también el de un administrador, que cuenta para quien actúa) con el tope del día alcanzado, THEN el Sistema deberá responder `daily_limit_reached` sin guardar nada.

**Historia 2.6 – Semana por omisión**

- **E02-REQ-141 – Sin semana pedida:** WHEN el Administrador del Clan llama a `GET /api/admin/metrics` sin `week` y hay alguna semana cerrada, el Sistema deberá responder con la última cerrada, con su número en `week` y en `latestClosedWeek`.
- **E02-REQ-142 – Sin semanas cerradas:** IF no hay ninguna semana cerrada y la petición no trae `week`, THEN el Sistema deberá responder 200 `{ "week": null, "latestClosedWeek": null }` sin ningún otro campo.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Las reglas del cuidado dan siempre el mismo resultado | E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05, E02-REQ-06, E02-REQ-07, E02-REQ-08, E02-REQ-09, E02-REQ-10, E02-REQ-11, E02-REQ-12, E02-REQ-13, E02-REQ-14, E02-REQ-15, E02-REQ-16, E02-REQ-17, E02-REQ-18, E02-REQ-19, E02-REQ-20, E02-REQ-21, E02-REQ-22, E02-REQ-23, E02-REQ-24, E02-REQ-25, E02-REQ-26, E02-REQ-27 | INV-5, INV-9 |  |
| **S2** | Cada Miembro adopta su primer Huevo y lo ve nacer | E02-REQ-28, E02-REQ-29, E02-REQ-30, E02-REQ-31, E02-REQ-32, E02-REQ-33, E02-REQ-34, E02-REQ-35, E02-REQ-36, E02-REQ-37, E02-REQ-38, E02-REQ-39, E02-REQ-40, E02-REQ-41, E02-REQ-42, E02-REQ-43, E02-REQ-44, E02-REQ-45, E02-REQ-46, E02-REQ-47, E02-REQ-48, E02-REQ-49, E02-REQ-50, E02-REQ-51, E02-REQ-52, E02-REQ-53, E02-REQ-54, E02-REQ-55, E02-REQ-56, E02-REQ-57, E02-REQ-58, E02-REQ-59, E02-REQ-60, E02-REQ-136, E02-REQ-137 | INV-1, INV-4, INV-6, INV-7, INV-9, INV-10 | OKR-1, OKR-2 |
| **S3** | El Carogotchi se cuida, enferma y se recupera | E02-REQ-61, E02-REQ-62, E02-REQ-63, E02-REQ-64, E02-REQ-65, E02-REQ-66, E02-REQ-67, E02-REQ-68, E02-REQ-69, E02-REQ-70, E02-REQ-71, E02-REQ-72, E02-REQ-73, E02-REQ-74, E02-REQ-75, E02-REQ-76, E02-REQ-77, E02-REQ-78, E02-REQ-79, E02-REQ-80, E02-REQ-81, E02-REQ-82, E02-REQ-83, E02-REQ-84, E02-REQ-85, E02-REQ-86, E02-REQ-87, E02-REQ-88, E02-REQ-89, E02-REQ-90, E02-REQ-91, E02-REQ-92, E02-REQ-93, E02-REQ-138, E02-REQ-139 | INV-5, INV-7, INV-9, INV-10 | OKR-1, OKR-2 |
| **S4** | El Carogotchi crece y lleva su nombre | E02-REQ-94, E02-REQ-95, E02-REQ-96, E02-REQ-97, E02-REQ-98, E02-REQ-99, E02-REQ-100, E02-REQ-101, E02-REQ-102, E02-REQ-103, E02-REQ-104, E02-REQ-105, E02-REQ-106, E02-REQ-107, E02-REQ-108, E02-REQ-109, E02-REQ-110, E02-REQ-111, E02-REQ-140 | INV-1, INV-4, INV-6, INV-7, INV-10, INV-11 |  |
| **S5** | Retirar y reactivar congela y restaura a los Carogotchis | E02-REQ-112, E02-REQ-113, E02-REQ-114, E02-REQ-115, E02-REQ-116, E02-REQ-117, E02-REQ-118, E02-REQ-119, E02-REQ-120, E02-REQ-121, E02-REQ-122 | INV-1, INV-5, INV-9, INV-10 |  |
| **S6** | El Administrador del Clan lee cómo va el clan | E02-REQ-123, E02-REQ-124, E02-REQ-125, E02-REQ-126, E02-REQ-127, E02-REQ-128, E02-REQ-129, E02-REQ-130, E02-REQ-131, E02-REQ-132, E02-REQ-133, E02-REQ-134, E02-REQ-135, E02-REQ-141, E02-REQ-142 | INV-1, INV-6 | OKR-1, OKR-2 |

## Done when

- Tras un día sin visitas (1440 minutos), una cría que partía de 7200 en las cuatro muestra 2880, 4320, 2880 y 4320 (medidores 2, 3, 2 y 3), sigue bien y «Comer» y «Baño» suben sus medidores (INV-9).
- El recorrido de humo de UJ-1 completo (código, perfil, PIN, adoptar, dar calor y nacer con nombre) pasa en la integración continua en tamaño móvil.
- Las pruebas de `rules` demuestran la componibilidad, el mismo resultado para el mismo instante y la recuperación desde 0/0/0/0 enfermo (INV-5, INV-9).
- Las pruebas de API demuestran que nadie modifica un Carogotchi ajeno salvo el renombrado permitido a administradores (INV-7).
- El Administrador del Clan lee OKR-1 y OKR-2 de una semana cerrada con `GET /api/admin/metrics` y en «Cómo va el clan»; la banda se lee en las semanas 5 a 8. Banda objetivo: Good (OKR-1 80 %, OKR-2 50 %); mínimo aceptable: Passable.

## Plan de oleadas

Análisis de la fase 2 de `docs/process/epic-loop.md`, 2026-12-27. El orden y las dependencias mandan en `tickets/tickets.toml`; esta sección añade propiedad de archivos, pistas y pasos de persona.

### Grafo y orden

```mermaid
flowchart LR
  S1["2.1 Reglas"] --> S2["2.2 Adopción"] --> S3["2.3 Cuidado"]
  S3 --> S4["2.4 Crecer y nombre"]
  S3 --> S5["2.5 Retirada"]
  S3 --> S6["2.6 Cómo va el clan"]
  S4 --> S5
  E13["1.3 Gestión de Miembros (E01)"] --> S2
  E13 --> S4
  E13 --> S5
  E13 --> S6
```

Sin ciclos. Dentro de la épica el orden es `2.1 → 2.2 → 2.3 → 2.4 → 2.5`, porque la 2.5 se verifica con `rename` y `GET /api/members/{id}/carogotchis`, que entrega la 2.4; la 2.6 va tras la 2.3 y puede ir en paralelo con la 2.4 o la 2.5. La 2.2 necesita las bases de E01 (Miembros, sesión, política y `commitBatch`) y la historia 1.3: con ella llega `0004_member_retirements.sql` y los números de migración no admiten huecos; la 2.1 puede empezar ya. La 2.6 lee `member_retirements` (1.3) y usa la pantalla Clan (administración) de la 1.2.

### Historias de contrato

- **2.1** fija las firmas de `packages/rules/src/care.ts` y los esquemas de `packages/content` que consumen todas las demás y E03, E04 y E05.
- **2.2** crea los contratos y tablas que amplían 2.3 a 2.6: `carogotchi.ts`, `activity.ts`, las tablas de `care`, `activity`, `grants` y los recibos, los hechos en `commitBatch` y las rutas idempotentes.

### Cómo trabajan las dos pistas

Valen las reglas de «Cómo trabajan las dos pistas» de `epic-entrar-en-el-clan` (paso 0 de contratos, pista de tests, pista de implementación y cruces). Además:

- `packages/rules` y `packages/content` son de la pista de implementación, con sus `*.unit.test.ts` junto al código.
- Las pruebas de aceptación de `packages/rules/test/` son de la pista de tests.
- El paso 0 de 2.1 fija las firmas de `care.ts` y los esquemas de contenido; el de 2.2 fija migraciones, `carogotchi.ts`, `activity.ts` y las rutas registradas con su `action`.
- El paso 0 de cada historia con pruebas de API añade su carpeta a `apps/api/vitest.config.ts`, que las enumera una a una: `clan-day` (2.1), `adoption` (2.2), `care` (2.3), `growth-names` (2.4), `care-retirement` (2.5) y `metrics` (2.6).

### Oleadas

| Oleada | Historia | Tras | Riesgo |
| --- | --- | --- | --- |
| 1 | 2.1 Las reglas del cuidado dan siempre el mismo resultado | – | Alto: determinismo del que dependen todas las épicas |
| 2 | 2.2 Cada Miembro adopta su primer Huevo y lo ve nacer | 2.1, 1.3 | Alto: migraciones, idempotencia y estado compartido |
| 3 | 2.3 El Carogotchi se cuida, enferma y se recupera | 2.2 | Alto: concurrencia y reglas |
| 4 | 2.4 El Carogotchi crece y lleva su nombre | 2.3, 1.3 | Alto: permisos sobre datos de otros |
| 4 | 2.6 El Administrador del Clan lee cómo va el clan | 2.3, 1.3 | Medio |
| 5 | 2.5 Retirar y reactivar congela y restaura a los Carogotchis | 2.3, 2.4, 1.3 | Alto: lote compartido con `clan` |

Las historias de riesgo alto se implementan en Opus (fase 3 del loop) con revisión de seguridad del diff donde la historia la pide.

### Archivos y contratos por historia

| Historia | Carpetas y archivos que crea (C) o amplía (A) | Contratos que crea | Contratos que consume |
| --- | --- | --- | --- |
| 2.1 | C: `packages/rules` (con `src/care.ts`), `packages/content` (`care.json`, `clan.json`, `species/musguin.json`, `species-schema.ts`), `apps/api/src/features/activity/clan-day.ts`. A: `pnpm-workspace.yaml`, `package.json`, `.github/workflows` | Firmas de `care.ts`, `CareState`, esquemas de contenido, `clanDay` y `startOfClanDay` | Ninguno |
| 2.2 | C: `apps/api/src/features/{care,grants,usage}`, `apps/api/src/store/receipts.ts`, `apps/web/src/features/home`, `apps/web/src/app/shell.tsx`, componente `ProvisionalPet`. A: `migrations` (0005 a 0007), `features/activity`, `store`, `platform/cloudflare`, `http`, `styles.css`, `contracts` | `contracts/src/{carogotchi,activity}.ts`, `newFact`, `Batch.facts`, `receiptStatement`, rutas `listMine`, `adopt`, `care` (camino genérico) y `hatch`, guarda `usageBelow` | 2.1, `errors.ts`, `policy.ts`, `commitBatch`, `memberActive` |
| 2.3 | A: `features/care`, `http`, `contracts/src/carogotchi.ts`, `apps/web/src/features/home`, `app` | Acciones `feed` a `heal` y `state_changed` con `details.reason` | 2.1 y 2.2 |
| 2.4 | C: componente `sheet` en `apps/web/src/app`. A: `features/care`, `features/clan` (suceso de seguridad), `policy.ts`, `apps/web/src/features/{home,admin-family,admin-clan}` | Rutas `evolve`, `rename` y `memberCarogotchis.list` | 2.3 y la pantalla y la política de la 1.3 |
| 2.5 | A: `features/care` (`retirementStatements`, `reactivationStatements`), `features/clan` (lotes de retirada y reactivación) | Las dos funciones de `care` | `rebase`, `versionIs` y los lotes de la 1.3 |
| 2.6 | C: `apps/api/src/features/metrics`, `contracts/src/metrics.ts`, pantalla «Cómo va el clan». A: `migrations` (0008), `policy.ts`, `http` (validación de la consulta de `GET`), `features/care` (`listCarogotchisForMetrics`), `apps/web/src/features/admin-clan` | Ruta `metrics.read` | `activity`, `clanDay`, `startOfClanDay`, `member_retirements`, `advance` |

Migraciones: `0005_carogotchis.sql`, `0006_activity_grants_receipts.sql` y `0007_activity_append_only_sqlite.sql` en 2.2, tras `0004_member_retirements` de la 1.3, y `0008_activity_carogotchi_type.sql` (un índice) en 2.6 (Decidido por el orquestador; pendiente de revisión del responsable de producto). Si otra épica fusiona antes un número, la segunda renumera (AD-19). Una prueba existente (`apps/api/test/node/sql-and-migrations.test.ts`) exige números sin huecos.

### Dónde viven los tests de aceptación

| Historia | Vitest (pista de tests) | Playwright (pista de tests) | Pista de implementación |
| --- | --- | --- | --- |
| 2.1 | `packages/rules/test/**` y `apps/api/test/clan-day/**` | Ninguno | Archivos de la fila 2.1 y sus `*.unit.test.ts` |
| 2.2 | `apps/api/test/adoption/**` | `e2e/specs/adoption.spec.ts` | Archivos de la fila 2.2 |
| 2.3 | `apps/api/test/care/**` | `e2e/specs/care.spec.ts` | Archivos de la fila 2.3 |
| 2.4 | `apps/api/test/growth-names/**` | `e2e/specs/growth-names.spec.ts` | Archivos de la fila 2.4 |
| 2.5 | `apps/api/test/care-retirement/**` | `e2e/specs/care-retirement.spec.ts` | Archivos de la fila 2.5 |
| 2.6 | `apps/api/test/metrics/**` | `e2e/specs/metrics.spec.ts` | Archivos de la fila 2.6 |

No hay control de reloj en el navegador: los estados se siembran en D1. `@ci` marca adoptar y nacer (UJ-1), un cuidado que sube un medidor, el `forbidden` al cuidar lo ajeno, el renombrado rechazado entre Familias, las métricas rechazadas a un Miembro, la evolución y las métricas del Administrador del Clan. Lo demás va sin etiqueta.

### Pasos de persona y verificación local

| Historia | Solo una persona | Un agente construye y verifica en local |
| --- | --- | --- |
| 2.1 | Ninguno | Todo |
| 2.2 | Comprobar en un móvil sobre `preview` | Todo lo demás, con D1 local |
| 2.3 | Dejar una cría 24 h en `preview` y comparar las bajadas con el ejemplo A | Todo lo demás, con `TestClock` y estados sembrados |
| 2.4 | Ninguno obligatorio | Todo |
| 2.5 | Ninguno obligatorio | Todo |
| 2.6 | Fijar `openingDay` con un commit antes de abrir el juego | Todo lo demás, con hechos sembrados |

### Qué puede ir en paralelo y dónde choca

- **Dentro de la épica:** el orden es 2.1 → 2.2 → 2.3 → 2.4 → 2.5. La 2.6 (carpetas nuevas `features/metrics`, `contracts/src/metrics.ts`, una pantalla nueva y una sola consulta en `features/care`) puede ir en paralelo con la 2.4 o con la 2.5.
- **Con E01:** 2.1 puede construirse mientras terminan las historias 1.3 y 1.6 y solo choca con ellas en `pnpm-workspace.yaml`, `package.json` y la CI. 2.2, 2.4, 2.5 y 2.6 necesitan la 1.3. La 1.6 añade el flujo semanal donde E02 pone el borrado de recibos.
- **Con E03, E04 y E05:** pueden empezar cuando 2.3 esté `built`, porque necesitan la vista, las acciones y los hechos; 2.4 a 2.6 no las bloquean, salvo que E05 necesita 2.5 para su paso de racha en la reactivación.
- **Archivos de choque en cualquier paralelo:** el número de migración, `apps/api/src/http/policy.ts` (objeto `rules`), la tabla de rutas, `packages/contracts/src/carogotchi.ts`, `apps/web/src/app/shell.tsx`, `styles.css` y `e2e/support/labels.ts`.

## Boundaries

- Non-goal: sprites y animación; owner: epic-escena-pixel-art. Hasta entonces E02 usa arte provisional.
- Non-goal: Objetos; owner: epic-objetos-y-mochila.
- Non-goal: más de un Carogotchi por Miembro, rachas, rareza y Huevos pendientes; owner: epic-coleccion-y-carodex.
- Non-goal: Ayuda, visitas y «Necesitan ayuda»; owner: epic-visitar-y-ayudar.
- Non-goal: Muro y «Mientras no estabas»; owner: epic-vida-del-clan.
- Non-goal: minijuego, sonido y predicción en el cliente.
- Touch point: lotes de `member.retire` y `member.reactivate` de la historia 1.3 de E01, que la 2.5 amplía; owner: epic-entrar-en-el-clan.
- Touch point: flujo semanal de limpieza de la historia 1.6 de E01, donde va el borrado de recibos de más de 7 días; owner: epic-entrar-en-el-clan.
- Touch point: `Me` no cambia; owner: epic-entrar-en-el-clan.

## References

- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Epic map, E02
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-2 a AD-11, AD-16, AD-18 a AD-20 y AD-22; módulos `care`, `grants`, `activity`, `metrics` y `rules`)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md (AD-40 a AD-49)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/contract.yaml

## Notes

- Decision: 2026-12-26 – guardado del PRD para esta épica: Acciones: dar de comer, limpiar o bañar, jugar, dormir y curar.
- Decision: 2026-12-26 – guardado del PRD para esta épica: El decaimiento se calcula cuando alguien mira, sin proceso de fondo.
- Decision: 2026-12-26 – guardado del PRD para esta épica: La evolución depende de los cuidados a lo largo del tiempo.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: OQ-5 (ritmo de juego) queda cerrada con las cifras de D-E02-01, D-E02-02, D-E02-07 y D-E02-09.
- Decision: 2026-12-26 – decisión del product owner (OQ-3): los Carogotchis de un Miembro retirado se ocultan y se congelan (sin decaimiento ni Interacciones) y se restauran al reactivarlo; E02 añade a los lotes de retirada y reactivación de E01 el `advance` y el `rebase` de AD-20.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: la ruta `POST /api/carogotchis/{id}/rename` la crea E02 (historia 2.4) para el dueño y para los Administradores de Familia y del Clan (AD-11).
- Waits on epic-entrar-en-el-clan because: Miembros, sesión, política y commitBatch de E01.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E02-01, ritmo de decaimiento (cierra OQ-5): escala de 0 a 7200 con 5 segmentos; una cría bien cuidada aguanta un día sin visitas (queda en 2 o 3 segmentos), se pone triste a las 32 h y enferma a las 56 h de abandono total.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E02-02, enfermar tras 24 h seguidas triste.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E02-03, «Curar» es gratis, siempre disponible para el dueño y deja al Carogotchi bien de inmediato (sube a 2 segmentos lo que esté por debajo).
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E02-04, una acción solo se acepta si su medidor no está lleno («No tiene hambre»).
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E02-05, dormir lo decide el dueño, el Carogotchi se despierta solo con la Energía llena y dormido no come, no se baña ni juega.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E02-06, «Jugar» es un toque con animación, sin minijuego (cierra UXQ-8) y gasta Energía.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E02-07, el Huevo necesita 5 toques de «Calor» y el primero nace en la primera sesión, sin esperas para Musguín (cierra UXQ-2); E05 puede fijar esperas por Especie.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E02-08, el primer Huevo es siempre de Musguín hasta que E05 traiga el catálogo.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E02-09, la cría se hace adulta tras 3 días (72 h) acumulados estando bien; el abandono pausa el crecimiento sin borrarlo.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E02-10, el nombre se pone al nacer; el dueño lo cambia cuando quiera y los administradores cambian el de los suyos (A-7) con PIN reciente.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E02-11, «Cómo va el clan» es una pantalla mínima de OKR-1 y OKR-2 para el Administrador del Clan y la fecha de apertura (`openingDay`) se fija con un commit antes de abrir.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E02-12, no hay barra de pestañas hasta que exista una segunda pestaña.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E02-13, el paso de triste a bien no sale en la Actividad ni en el Muro; «se ha recuperado» solo se registra al salir de enfermo.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E02-14, un Huevo no enferma ni se pone triste.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: R-E02-01, el nombre de un Carogotchi sigue las reglas de los nombres visibles, no sale en registros ni en Actividad y lo moderan los administradores.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: R-E02-02, `activity` no admite borrado ni corrección (AD-8).
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E02-17 a D-E02-26, comportamiento fijado al construir la historia 2.1 (descrito en «Decisiones del orquestador pendientes de revisión»).
- Assumption: `openingDay` `2027-01-04` es provisional hasta que una persona lo fije antes de abrir el juego.
- Assumption: el uso normal es de unas decenas de acciones útiles por Carogotchi y día, muy por debajo del tope de 400 comandos por Miembro (D-E02-15).
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E02-15, tope de 400 comandos de juego aceptados por Miembro y Día del Clan.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E02-16, banda objetivo Good (OKR-1 80 %, OKR-2 50 %) y mínimo aceptable Passable.
- Assumption: un Administrador de Familia renombra los Carogotchis de cualquier Miembro de su Familia, administradores incluidos (AD-11 al pie de la letra); INV-11 le impide hacerlo en otra Familia.
- Assumption: una semana de métricas cabe en 10 ms de CPU; si no, la contramétrica de enfermedad pasa a otra ruta.
- Assumption: los motivos `not_ready`, `not_egg`, `not_baby`, `already_adopted`, `egg` y `awake` solo aparecen en carreras; la web vuelve a leer el estado y muestra la frase que les da «State Patterns» de EXPERIENCE.md.
- Assumption: hasta la historia 1.6 de E01 no hay archivo SQL de limpieza; el juego es correcto sin limpieza.
