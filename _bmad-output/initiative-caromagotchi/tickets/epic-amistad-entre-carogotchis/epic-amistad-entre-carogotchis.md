---
type: epic
title: "Amistad entre Carogotchis"
parent: initiative-caromagotchi
covers: ["CAP-5", "CAP-4"]
okrs: [OKR-3, OKR-4]
invariants: [INV-1, INV-3, INV-4, INV-7, INV-8, INV-10]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md"]
companions: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis.md", "_bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/contract.yaml"]
after: []
refined: true
risk: high
---

# Amistad entre Carogotchis

## Decisiones del orquestador pendientes de revisión

D-E07-01 a D-E07-10 se tomaron al refinar la épica y D-E07-11 a D-E07-16, el 2026-12-30, al fijar los contratos de la 7.1. D-E07-17 a D-E07-19 se tomaron el 2026-12-30, al unir las pistas de la 7.1. D-E07-20 es del responsable de producto, el 2026-12-31. D-E07-21 a D-E07-23 se tomaron el 2026-12-31, al fijar los contratos de la 7.2. D-E07-24 a D-E07-26 se tomaron el 2026-12-31, al unir las pistas de la 7.2. D-E07-27 y D-E07-28 son del responsable de producto, el 2026-12-31. D-E07-29 y las siguientes se tomaron el 2026-12-31, tras la revisión independiente y el QA en navegador. Estas decisiones cierran OQ-9 para que la épica se pueda construir; el responsable de producto puede cambiarlas.

> **RIESGO PRINCIPAL – R-E07-01, el ritmo de la Amistad es la apuesta menos segura del producto.** Los puntos por Cita, los 4 puntos por corazón, los hitos 20 y 30 y el límite de 1 Cita al día deciden OKR-4.
>
> Simulación de 8 semanas de un Clan de 30 Miembros con hábitos supuestos (no medidos). Es una simulación, no datos:
>
> | Participación | Citas | Huevos de amistad nacidos | Día mediano del primer huevo |
> | --- | --- | --- | --- |
> | Baja | 103 | unos 0 | ninguno |
> | Media | 429 | unos 13 | día 21 |
> | Alta | 1 044 | unos 71 | día 11 |
>
> Las bandas de OKR-4 son 3, 8 y 15. Lo que más pesa es repetir la Cita con la misma pareja. Los números no se cambian sin datos reales, y hay dos puntos de revisión: los puntos por pareja en la semana 2 tras abrir y los huevos nacidos en la semana 4. Palancas en el contenido: bajar `firstEggAt` a 10 o 12 ayuda a un Clan tranquilo; subir `eggEvery` contiene a uno muy activo (un tope por pareja también, pero pide código nuevo).

- **D-E07-01:** La Amistad solo crece con Citas. Las Ayudas, los Regalos y los Emotes no la suben. El mockup de Visita sugería que ayudar subía la Amistad; manda esta decisión. Alternativas: que toda Interacción sume a la Amistad con «mi Carogotchi elegido». Motivo: las Ayudas, Regalos y Emotes van de un Miembro hacia un Carogotchi y no definen una pareja de Carogotchis; la regla única se explica a un niño: «si quedan, se hacen amigos». Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-02:** En una Cita el Miembro que visita elige uno de sus Carogotchis y los dos pasan un rato juntos; se resuelve al momento contra el estado actual del otro. Los dos ganan 1 segmento de Alegría. Los puntos de Amistad son 2 si el visitado está bien y 1 si está triste o enfermo, nunca 0. Alternativas: no se valoró ninguna. Motivo: la resolución al momento la fija el PRD y con al menos 1 punto no se castiga a nadie. Decidido por el orquestador; pendiente de revisión del responsable de producto. **Revisada el 2026-12-30 por D-E07-11 y D-E07-12:** la Alegría de los dos sube como mucho hasta 5760 (4 segmentos).
- **D-E07-03:** Límite de 1 Cita por Miembro y Día del Clan (INV-8, A-13). Alternativas: 2 Citas al día. Motivo: con 1, una pareja de dueños activos suma hasta 4 puntos al día. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-04:** Niveles y huevo (cierra OQ-9): 5 corazones de 4 puntos cada uno; con 20 puntos la Amistad está completa y, si los dueños son de Familias distintas, cada uno recibe un huevo de amistad (A-11). Con una Cita diaria de cada dueño son 5 días; si solo juega uno, 10. Alternativas: umbral de 10 o de 40 puntos. Motivo: OKR-4 pide entre 3 y 15 huevos eclosionados en 8 semanas con unos 30 Miembros; con 20 puntos caben varios por pareja activa sin regalarlos. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-05:** Repetición (cierra OQ-9): la misma pareja vuelve a recibir huevos cada 30 puntos más (a los 50, 80, 110…). Alternativas: un solo huevo por pareja o repetir cada 20 puntos. Motivo: hay dos Especies de amistad y hacen falta al menos dos huevos para completar el Carodex; el paso de 30 frena a la pareja que acapara (contramétrica de OKR-4). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-06:** La Especie del huevo se sortea con la semilla entre las Especies de amistad que ese dueño todavía no tiene en ninguna forma (ni un Carogotchi nacido, ni un Huevo sin nacer, ni una concesión `pending`); si las tiene todas, entre todas. Cada dueño tiene su propio sorteo: primero el de quien hace la Cita y después el del otro, con la semilla siguiente, así que si ninguno tiene ninguna les salen Especies distintas. Alternativas: excluir solo las Especies ya nacidas. Motivo: la comprobación del PRD es conseguir «una Especie que no se obtiene de otra forma» y el segundo hito no debe repetir la del huevo que aún no ha nacido. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-07:** En una pareja de la misma Familia la Amistad sube y se ven los corazones, pero no hay huevo; el medidor no termina en huevo y la Visita lo dice. Alternativas: no se valoró ninguna. Motivo: el PRD reserva los huevos de amistad a las Familias distintas. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-08:** La Amistad no baja nunca y no tiene plazos: se conservan los puntos y los huevos concedidos. Los corazones se calculan al leer, así que quien cambie el contenido no sube `pointsPerLevel` con el juego abierto, porque quitaría corazones a la vista. Alternativas: no se valoró ninguna. Motivo: AD-20 ya lo supone. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-09:** El huevo de amistad queda esperando como los de E05 y cada dueño lo trae a casa cuando tiene sitio; el del dueño ausente le espera sin caducar. Alternativas: no se valoró ninguna. Motivo: que el tope de casa de un dueño no haga fallar la Cita del otro (AD-7). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-10:** Cada Cita concede como mucho un hito y los hitos atrasados se recuperan de uno en uno: si `milestonesReached(puntos nuevos) > milestones_granted`, la Cita concede el hito `milestones_granted + 1` y suma 1 a `milestones_granted`. Alternativas: conceder de golpe todos los atrasados o darlos por perdidos. Motivo: si los umbrales bajan, o una pareja acumuló puntos antes de que hubiera huevos, nadie pierde un hito (R-E07-02) ni recibe varios huevos a la vez. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-11 – Una Cita nunca llena la Alegría del visitado:** sube como mucho hasta el último valor en el que el cuidado de su dueño aún se acepta (5760, 4 segmentos), el mismo tope de D-E06-93, sea de la misma Familia o de otra. Si ya está ahí o por encima, no sube ni baja y la Cita se acepta igual, con los mismos puntos. Revisa D-E07-02. Alternativas: rechazar la Cita con `not_needed`, o dejarla sin tope. Motivo: sin tope, un familiar podría dejar al dueño sin un cuidado que se acepte y hacerle perder la racha del día; rechazarla impediría quedar justo con los que mejor se cuidan. Decidido por el orquestador; pendiente de revisión del responsable de producto. **Revisada el mismo día por D-E07-12:** el propio tiene el mismo tope.
- **D-E07-12 – La Alegría de los dos para en el tope de un familiar:** en una Cita los dos Carogotchis, el propio y el visitado, ganan 1 segmento de Alegría como mucho hasta el último valor en el que el cuidado de su dueño aún se acepta (5760, 4 segmentos), nunca hasta 7200. El tope se deduce de la regla del medidor lleno, como en D-E06-93, y no es una cifra nueva. Una Cita no se rechaza porque un medidor esté en el tope o por encima: da menos Alegría o ninguna y nada baja; los puntos, el uso del día, los hechos y los huevos no cambian. Revisa D-E07-02 y D-E07-11, que daban al propio un tope de 7200. Alternativas: dejar que la Cita llene la Alegría del propio. Motivo: una Cita no cuenta como cuidado, así que un medidor lleno por ella quitaría a su dueño un cuidado que se acepte y podría costarle la racha; y una sola regla para los dos se explica mejor. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-13 – La tarjeta «Amistad», debajo de los botones de enviar:** en la Visita, la tarjeta va debajo de la fila de «Regalo», «Cita» y «Emote», no entre la carcasa y «Ayudar». Así los botones de enviar siguen enteros al abrir la Visita a 360×740 (D-E06-94). Alternativas: ponerla encima de «Ayudar» y encoger más la escena. Motivo: a esa altura al cielo solo le quedan 44 px que ceder; la tarjeta se mira y los botones se tocan. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-14 – Doble toque en «¡Vale!» de la escena:** «¡Vale!» no admite toques ni teclas durante los primeros 400 ms, sin cambiar de aspecto, como los botones del premio (D-E05-31, `useSettled` con `settling`). Esc y «Atrás» funcionan desde el principio y, al cerrarse la escena, la barra y los botones de la Visita no admiten toques durante otros 400 ms. Alternativas: admitirlo desde el principio, como decía `EXPERIENCE.md`. Motivo: sale donde un niño ya estaba tocando y el segundo toque cerraría la escena sin verla. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-15 – «Cita» entra en «una Interacción cada vez»:** mientras una Ayuda, un Regalo, una Cita o un Emote espera su respuesta, ninguno de los seis botones envía, abre una hoja ni dice nada. Hay un solo «Reintentar» para los seis, que repite el mismo `commandId`. Amplía D-E06-72. Alternativas: un «Reintentar» propio para la Cita. Motivo: dos «Reintentar» a la vez no se distinguen, y repetir el `commandId` nunca gasta dos Citas. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-16 – La escena no habla de la Alegría:** la escena «¡Cita!» no dice nada de la Alegría, tampoco cuando el visitado no gana ninguna. Se ve y se lee igual. Alternativas: decir que ya estaba contento. Motivo: lo que se celebra es la Amistad, y avisar de que no ha ganado nada parecería un fallo. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-17 – Los corazones de la escena, en triángulo y sin tapar el sol:** los tres corazones de `date-hearts` van encima de los dos Carogotchis y entre ellos: uno arriba y dos debajo. En ningún fotograma tapan el sol ni la luna. Siguen saliendo de uno en uno y el último fotograma se queda. Alternativas: quitar el sol de la escena, o dejar los corazones donde los dibuja `DESIGN.md`. Motivo: el de la izquierda tapaba la parte baja del sol; en fila no caben los tres centrados a la derecha del sol. Posición decidida por el orquestador el 2026-12-30 y aprobada por el responsable de producto el 2026-12-31 (D-E07-28).
- **D-E07-18 – Sin conexión con la pregunta abierta:** si se va la conexión con «¿Quién va a la cita?» o con la pregunta abiertas, no se cierra nada ni se envía nada; «No» y «Cerrar» siguen funcionando. Alternativas: cerrar las dos al perder la conexión. Motivo: es lo que ya hacen el Regalo y las demás hojas, y nadie se queda encerrado. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-19 – El visitado se va con la escena abierta:** si el visitado deja de estar en casa, o su dueño se retira, mientras se ve «¡Cita!», la escena sigue igual y al cerrarla se va a Clan con «Ya no está». Alternativas: cortar la escena. Motivo: la Cita ya ha ocurrido y es lo que se celebra. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-20 – Icono de «Cita»: dos corazones solapados, aprobado por el responsable de producto:** el icono `date` de 16×16 son dos corazones, uno azul y otro rosa delante, en lugar de las dos caras con un corazón encima de `DESIGN.md`. Alternativas: las dos caras de `DESIGN.md`, que el responsable de producto rechazó, y otras cinco propuestas. Decidido por el responsable de producto el 2026-12-31.
- **D-E07-21 – «Por una amistad» en «Huevos esperando»:** en «Huevos esperando», la fila de un huevo de amistad dice «Por una amistad», donde las demás dicen «Por tu racha» o «Por crecer». La pantalla «¡Huevo de amistad!» sigue sin línea de motivo. Alternativas: no decir ningún motivo. Motivo: cada fila dice por qué se ganó su huevo y la línea solo falta si la web no conoce el motivo, que ahora sí conoce; además, sin E08 es lo único que explica su huevo al dueño que no estaba. El texto es nuevo. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-22 – El huevo se enseña aunque el visitado se haya ido:** si el visitado deja de estar en casa, o su dueño se retira, con la escena «¡Cita!» o el premio abiertos, al cerrar la escena sale igual «¡Huevo de amistad!»; después, «Luego» y «Atrás» llevan a Clan con «Ya no está», y «Ver huevo» y «Mis Carogotchis», a Casa. Completa D-E07-19. Alternativas: ir a Clan al cerrar la escena y dejar el huevo esperando sin enseñarlo. Motivo: el huevo ya es de quien hizo la Cita y no depende de que el otro siga en casa. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-23 – El icono de huevo y su línea, solo en la tarjeta:** el icono `friendship-egg`, «Faltan citas para el huevo» y «Los huevos de amistad nacen entre familias distintas» están solo en la tarjeta «Amistad» de la Visita. Ni la escena «¡Cita!» ni la hoja «¿Quién va a la cita?» los llevan, y la escena no avisa de que viene un huevo. Alternativas: terminar también en huevo los corazones de la escena. Motivo: es lo que piden E07-REQ-48 y E07-REQ-49; la escena celebra la Cita y el huevo tiene su propia pantalla justo después. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-24 – El visitado se va mientras la Cita espera su respuesta:** si el visitado deja de estar en casa, o su dueño se retira, antes de que llegue la respuesta de la Cita, se va directamente a Clan con «Ya no está», como en la 7.1, sin escena ni premio, aunque la respuesta traiga un huevo. El huevo espera en «Huevos esperando». Alternativas: enseñar la escena y el premio al llegar la respuesta. Motivo: todavía no se ha enseñado nada de la Cita, y el huevo no se pierde. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-25 – Recargar con el premio abierto:** al recargar la página con «¡Huevo de amistad!» abierto, la app empieza como siempre, sin el premio, y el huevo espera en «Huevos esperando». Alternativas: volver a abrir el premio. Motivo: es lo que hace el premio de la 5.2, y «Todos» ya avisa del huevo. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-26 – El premio en pantallas muy bajas:** a 320×480, «¡Huevo de amistad!» se puede desplazar, como el premio de la 5.2. Se abre por arriba, con su título a la vista, y se llega a los dos botones. Alternativas: encoger el dibujo hasta que quepa todo. Motivo: es el mismo premio con un título más largo, y en los móviles de hoy cabe entero. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-27 – La línea de la tarjeta dice cuántas Citas faltan:** entre Familias distintas, la tarjeta «Amistad» dice «Faltan N citas para el huevo» y, con una, «Falta 1 cita para el huevo», también para un lector de pantalla. N son las Citas que hacen falta en el peor de los casos: los puntos que faltan hasta `nextEggAt` divididos entre los menos que puede dar una Cita según `friendship.json`, redondeado hacia arriba. Así, hasta el huevo, N nunca sube y baja al menos 1 con cada Cita de esa pareja. Es la pareja cuyos corazones se ven; sin ninguna, la de una pareja sin puntos. Al llegar al huevo empieza la cuenta del siguiente. Sustituye a la línea sin cifra de E07-REQ-48 y de D-E07-23; la de la misma Familia no cambia. Alternativas: la línea sin cifra. Decidido por el responsable de producto el 2026-12-31. **Revisada el mismo día por D-E07-29:** N se calcula con dos Carogotchis que están bien, no en el peor de los casos.
- **D-E07-28 – Arte de la E07, aprobado:** el responsable de producto aprobó el 2026-12-31 los iconos de corazón lleno y vacío, el icono «Cita» de dos corazones (D-E07-20), la posición de los corazones de `date-hearts` (D-E07-17) y el icono `friendship-egg`. Decidido por el responsable de producto el 2026-12-31.
- **D-E07-29 – El número de la tarjeta, con dos Carogotchis bien:** N son las Citas que faltan si cada una da los puntos de dos Carogotchis que están bien: los puntos que faltan hasta `nextEggAt` divididos entre los más que puede dar una Cita según `friendship.json`, redondeado hacia arriba. Es exacto si los dos se cuidan y, si no, un mínimo: tras una Cita con uno triste o enfermo puede quedarse igual, pero hasta el huevo nunca sube para la misma pareja. Una pareja nueva lee 10 y no 20, y con 20 puntos lee 15 y no 30. Los textos, el singular y lo que oye un lector de pantalla no cambian. Revisa el primer cálculo de D-E07-27: el número lo pidió el responsable de producto y sigue, pero se calculaba en el peor de los casos. Alternativas: dejar el peor de los casos, o enseñar los dos números. Motivo: con Carogotchis bien cuidados decía el doble de lo que hacía falta y bajaba de dos en dos, y un niño lee el número como exacto (QA 2 de la E07). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-30 – Un segundo de espera en el premio que sale de la escena:** cuando «¡Huevo de amistad!» se abre al cerrar «¡Cita!», sus botones no admiten toques ni teclas durante el primer segundo (1000 ms, `AFTER_SCENE_MS`), sin cambiar de aspecto y con `aria-disabled`; tampoco si en ese segundo la lista dice que la casa está llena. Esc y «Atrás» funcionan desde el principio y, tras «Luego», la barra y los seis botones siguen esperando 400 ms. Los premios que se abren desde otro sitio (E05) esperan 400 ms, como hasta ahora. Alternativas: dejar los 400 ms, o poner «Ver huevo» donde estaba «¡Vale!». Motivo: «Luego» sale justo donde estaba «¡Vale!» y, con un toque cada medio segundo, un niño cerraba el premio sin verlo y acababa en Clan (QA 1 de la E07). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E07-31 – Los botones de enviar, enteros también con una cabecera alta:** a 360×740, al abrir la Visita, «Regalo», «Cita» y «Emote» se ven enteros sobre la barra aunque el nombre del Carogotchi y la línea de su dueño y su Familia ocupen dos líneas cada uno. El cielo de la mascota cede lo que la cabecera pasa de 80 px (un nombre de una línea y un dueño de dos), sin bajar de los 200 px de la escena: con dos y dos líneas mide 212 px y no 244. Con una línea, o con dos en total del dueño, nada cambia. La web mide la cabecera, porque el CSS no sabe cuántas líneas ocupa. Con una cabecera de más de 124 px el cielo ya no cede más y se llega a los botones desplazando. Completa D-E06-94. Alternativas: cortar los nombres, o encoger el cielo de todas las Visitas. Motivo: con nombres largos la barra tapaba el final de los tres botones y sus usos (QA 3 de la E07). Decidido por el orquestador; pendiente de revisión del responsable de producto.

### Decisiones de riesgo

- **RIESGO – R-E07-01:** Ritmo de la Amistad (ver el aviso de arriba, con la simulación): todos los números (puntos por Cita, 4 por corazón, 20 y 30, límite de 1) son la apuesta menos segura del producto; viven en `packages/content` para cambiarlos sin migración y deben revisarse con datos reales: puntos por pareja en la semana 2 tras abrir y huevos en la semana 4. No hay decisiones de dinero ni datos nuevos de menores. Alternativas: fijar los números en el código o en la base de datos. Motivo: el ritmo de la Amistad decide si el incentivo entre Familias funciona (OKR-4). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **RIESGO – R-E07-02:** Irreversible: un huevo concedido no se retira; si se bajan los umbrales después, nadie pierde nada y, si se suben los de los huevos, las parejas conservan sus puntos. Subir `pointsPerLevel` sí quitaría corazones a la vista y no se hace. Alternativas: retirar huevos pendientes al cambiar los números. Motivo: quitar un premio ya anunciado a un niño es peor que haberlo dado pronto. Decidido por el orquestador; pendiente de revisión del responsable de producto.

## Description

Épica E07 del PRD, fase MVP. Un Miembro que visita un Carogotchi ajeno puede llevar a uno suyo a una Cita: se resuelve al momento, los dos ganan Alegría y la Amistad de la pareja sube en corazones. Entre Familias distintas, la Amistad completa da a cada dueño un huevo de amistad de una Especie que no se obtiene de otra forma, y se repite cada 30 puntos. Construye sobre la Visita y los límites de E06, los varios Carogotchis, los Huevos pendientes y el Carodex de E05 y las reglas de E02. La Cita en directo es de E10 y el dueño ausente la verá en «Mientras no estabas» con E08. Las decisiones de diseño están en el arch-epic (AD-100 a AD-106) y en DESIGN.md y EXPERIENCE.md.

## Outcome

Dos Carogotchis tienen Citas, suben su Amistad y desbloquean huevos de amistad.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-3 | **Interacciones entre familias:** Ayudas, Regalos y Citas entre Familias distintas, por Miembro y semana | 0 | 0,5 (15 en total con 30 Miembros) | 1 (30) | 2 (60) | Consulta semanal de Interacciones cuyo autor y dueño son de Familias distintas. Los Emotes no cuentan | S1 |
| OKR-4 | **Huevos de amistad:** Huevos de amistad eclosionados en total hasta el final de la semana 8 | 0 | 3 | 8 | 15 | Recuento de eclosiones con origen «amistad» en el registro de Actividad | S2 |

E07 suma las Citas a OKR-3 y produce los huevos de amistad que mide OKR-4, con su contramétrica de parejas de Familias. Banda objetivo: Good; mínimo aceptable: Passable, leída en las semanas 5 a 8 tras la apertura (OKR-4 es el total acumulado hasta el final de la semana 8).

## Invariants

- **INV-1 – Acceso solo del clan:** SI una petición no pertenece a la sesión de un Miembro, ENTONCES el Sistema deberá denegar el acceso a los datos del Clan. Única excepción: tras presentar un Código de Familia válido, se ven los nombres y avatares de esa Familia para elegir perfil (A-6).
- **INV-3 – Sin dinero real:** El Sistema deberá conceder Objetos, Huevos y ventajas solo por jugar, nunca a cambio de dinero real.
- **INV-4 – Sin texto libre entre Miembros:** El Sistema deberá limitar la comunicación entre Miembros a Emotes predefinidos. Los nombres de Miembro y de Carogotchi son etiquetas, no mensajes (A-7).
- **INV-7 – Cada uno cuida lo suyo:** SI un Miembro intenta modificar un Carogotchi ajeno por una vía distinta de una Interacción, ENTONCES el Sistema deberá rechazar el cambio.
- **INV-8 – Interacciones con límite:** SI un Miembro supera el Límite diario de un tipo de Interacción, ENTONCES el Sistema deberá rechazar esa Interacción.
- **INV-10 – Estado compartido único:** El Sistema deberá resolver toda acción contra el estado compartido del Clan, nunca contra una copia guardada en un dispositivo. Esta regla deja abierto el camino al tiempo real (A-8).

## Requirements

**Historia 7.1 – Dos Carogotchis tienen una Cita y su Amistad sube**

- **E07-REQ-01 – Contenido de la Amistad:** El paquete `content` deberá declarar en `friendship.json` `{ "pointsWell": 2, "pointsUnwell": 1, "pointsPerLevel": 4, "maxLevel": 5, "firstEggAt": 20, "eggEvery": 30, "dateHappiness": 1440 }` y en `limits.json` el límite diario `"date": 1`, validados contra sus esquemas.
- **E07-REQ-02 – Puntos de la Cita:** WHEN el paquete `rules` recibe en `datePoints` el bienestar del visitado, el Sistema deberá devolver 2 si es `well` y 1 si es `sad` o `sick`.
- **E07-REQ-03 – Nivel de Amistad:** El paquete `rules` deberá calcular `levelOf(points)` como `min(5, floor(points / 4))`, de modo que 0, 3, 4, 19, 20 y 57 den 0, 0, 1, 4, 5 y 5.
- **E07-REQ-04 – Hitos alcanzados:** El paquete `rules` deberá calcular `milestonesReached(points)` como 0 si `points` es menor que 20 y como `1 + floor((points − 20) / 30)` en otro caso, de modo que 19, 20, 21, 49, 50, 79 y 80 den 0, 1, 1, 1, 2, 2 y 3.
- **E07-REQ-05 – Siguiente huevo:** El paquete `rules` deberá calcular `nextEggAt(points)` como 20 si `points` es menor que 20 y como `20 + 30 × milestonesReached(points)` en otro caso, de modo que 0, 20 y 50 den 20, 50 y 80.
- **E07-REQ-06 – Efecto de la Cita:** WHEN se aplica `applyDate` sobre los dos Carogotchis avanzados hasta `now`, el Sistema deberá calcular los puntos con el bienestar del visitado en ese momento y, después, sumar 1440 a la Alegría de ambos, con tope 5760 en los dos (D-E07-12: por encima de 5760 no sube ni baja y la Cita se acepta igual), y recalcular su bienestar como en cualquier cuidado (puede sacar de `sad`, nunca de `sick`), sin contarlo como Ayuda a un enfermo.
- **E07-REQ-07 – Pruebas de las reglas de la Cita:** Las pruebas de `rules` deberán cubrir `datePoints`, `levelOf`, `milestonesReached`, `nextEggAt` y `applyDate` con los ejemplos de estos requisitos.
- **E07-REQ-08 – Tabla de Amistades:** La integración continua deberá crear con la migración `0013_friendships.sql` (número orientativo) la tabla `STRICT` `friendships` con `carogotchi_a_id`, `carogotchi_b_id`, `cross_family`, `points`, `level`, `milestones_granted`, `created_at`, `last_date_at` y `version`, con `CHECK (carogotchi_a_id < carogotchi_b_id)`, clave única de la pareja y el índice `friendships_b`.
- **E07-REQ-09 – Una fila por pareja:** WHEN dos Carogotchis tienen su primera Cita, el Sistema deberá crear una sola fila de Amistad con los dos ids en orden ascendente y `cross_family` fijado según las Familias de los dos dueños en ese momento.
- **E07-REQ-10 – Ruta de la Cita:** WHEN un Miembro envía `POST /api/carogotchis/{id}/date` con `commandId`, `memberId` (el perfil que enseña la pantalla, D-E06-12) y `withCarogotchiId`, el Sistema deberá resolverla al momento contra el estado actual de los dos y responder 200 `{ serverNow, carogotchi, own, friendship: { level, points, crossFamily, nextEggAt, leveledUp }, granted, interactions }`, con `own` con sus `actions` y `nextEggAt` a `null` en la misma Familia.
- **E07-REQ-11 – Quién puede tener una Cita:** IF la petición de Cita llega sin sesión, con PIN temporal, sobre un Carogotchi propio, con un `memberId` que no es el de la sesión o con un `withCarogotchiId` visible de otro Miembro, THEN el Sistema deberá responder `unauthenticated`, `forbidden`, `forbidden`, `forbidden` o `forbidden` respectivamente sin cambiar nada, con cualquier rol.
- **E07-REQ-12 – Visitado que no se ve:** IF el Carogotchi visitado no existe, es de un Miembro retirado o descansa, THEN el Sistema deberá responder `not_found`, también a los administradores.
- **E07-REQ-13 – Carogotchi elegido no válido:** IF `withCarogotchiId` falta, no es un id válido, no corresponde a ningún Carogotchi o es de otro Miembro retirado o que descansa, THEN el Sistema deberá responder `validation_failed` con `details.fields: ["withCarogotchiId"]`.
- **E07-REQ-14 – Carogotchi propio no disponible:** IF el Carogotchi elegido descansa, es un Huevo, está dormido o está enfermo, THEN el Sistema deberá responder `state_changed` con `reason` `own_unavailable` sin cambiar nada.
- **E07-REQ-15 – Visitado no disponible:** IF el Carogotchi visitado es un Huevo o está dormido, THEN el Sistema deberá responder `state_changed` con `reason` `egg` o `asleep` respectivamente sin cambiar nada.
- **E07-REQ-16 – Límite de Citas:** IF una Cita sin otro motivo de rechazo llega cuando el Miembro ya ha tenido 1 Cita en el Día del Clan, THEN el Sistema deberá responder `daily_limit_reached` sin guardar nada, como última comprobación (después del contenido no válido, `forbidden`, `own_unavailable`, `egg` y `asleep`), contando las Citas en `daily_usage` con `usage_type` `date`, fuera del tope de 400 comandos de juego.
- **E07-REQ-17 – Lote de la Cita:** WHEN se acepta una Cita, el Sistema deberá guardar en un solo lote, con las guardas `memberActive` de los dos dueños, `versionIs` de los dos Carogotchis, `usageBelow` (`date`, 1) y `versionIs` de la Amistad si ya existe, los dos estados con `version + 1`, la Amistad con sus puntos, nivel y `last_date_at`, el uso, las transiciones pendientes de ambos, los hechos y el recibo.
- **E07-REQ-18 (OKR-3) – Hecho de la Cita:** WHEN se acepta una Cita, el Sistema deberá registrar `interaction.date`, y ningún `visit.made`, con el autor y su Familia, `carogotchi_id` del visitado, `other_carogotchi_id` del propio, el dueño del visitado y su Familia y `payload` `{ "points", "level" }`.
- **E07-REQ-19 – Hecho de subida de corazón:** WHEN una Cita sube el nivel de la Amistad, el Sistema deberá registrar en el mismo lote `friendship.level_up` con las mismas columnas que `interaction.date` y `payload` `{ "level" }`.
- **E07-REQ-20 (OKR-3) – La Cita cuenta en OKR-3:** WHEN se calcula `okr3CrossFamily`, el módulo `metrics` deberá sumar cada `interaction.date` con `actor_family_id` distinta de `owner_family_id`.
- **E07-REQ-21 – Reintento de la Cita:** WHEN llega dos veces la misma Cita con el mismo `commandId`, el Sistema deberá devolver la respuesta guardada en el recibo, con un solo uso gastado y un solo efecto.
- **E07-REQ-22 – Cambios a la vez:** IF mientras se confirma una Cita cambia uno de los dos Carogotchis o se retira a uno de los dueños, THEN el Sistema deberá repetirla sobre el estado nuevo y responder según ese estado (`own_unavailable` si el propio descansa o se duerme, `not_found` si retiran al dueño del visitado y `unauthenticated` si retiran al actor).
- **E07-REQ-23 – Primera Cita desde los dos lados:** IF los dos dueños envían a la vez la primera Cita de la pareja, THEN el Sistema deberá repetir la que choca con la clave única de la pareja y actualizar la fila ya creada.
- **E07-REQ-24 – Amistad en la Visita:** WHEN un Miembro pide `GET /api/carogotchis/{id}` de otro, el Sistema deberá añadir a la respuesta `interactions.date: { used, max }`, `crossFamily` y `friendships: [{ myCarogotchiId, level, points, nextEggAt }]` con una entrada por cada Carogotchi propio en casa que no sea Huevo (lista vacía y sin consultar Amistades si no hay ninguno), con nivel 0 si aún no hay fila y sin guardar nada.
- **E07-REQ-25 – Tarjeta de Amistad:** La web deberá mostrar en la Visita, debajo de la fila de «Regalo», «Cita» y «Emote» (D-E07-13), la tarjeta «Amistad» con 5 corazones `blush` (los llenos con relleno y los vacíos solo con contorno) con la mejor Amistad entre el visitado y mis Carogotchis.
- **E07-REQ-26 – Botón Cita:** La web deberá mostrar en la Visita el botón «Cita» con su cuadrito de límite y, con el límite agotado, mantenerlo visible con una luna y «Mañana», dentro de «una Interacción cada vez» y con un solo «Reintentar» para los seis botones, que repite el `commandId` (D-E07-15).
- **E07-REQ-27 – Quién va a la cita:** WHEN el Miembro toca «Cita», la web deberá abrir el `sheet` «¿Quién va a la cita?» con sus Carogotchis de casa, los corazones de cada uno con el visitado y desactivados con su motivo («Es un huevo», «Está dormido» o «Está malito») los no disponibles.
- **E07-REQ-28 – Confirmar la Cita:** WHEN el Miembro elige un Carogotchi en el `sheet`, la web deberá preguntar «¿{mío} queda con {visitado}?» con los botones «¡A la cita!» y «No».
- **E07-REQ-29 – Escena de Cita:** WHEN el servidor confirma la Cita, la web deberá mostrar a pantalla completa la escena «¡Cita!» con los dos Carogotchis `happy`, los corazones subiendo uno a uno (con movimiento reducido, imagen fija y el número de corazones), el texto «{mío} y {visitado} son más amigos», «¡Ya tienen {n} corazones!» («¡Ya tienen 1 corazón!» con uno) si `leveledUp` es verdadero y el botón «¡Vale!», que no admite toques ni teclas durante los primeros 400 ms (D-E07-14), sin decir nada de la Alegría (D-E07-16).
- **E07-REQ-30 – Rechazos de la Cita:** IF la Cita se rechaza con `asleep`, `egg`, `daily_limit_reached` u `own_unavailable`, THEN la web deberá mostrar «Está dormido», «Es un huevo», «Vuelve mañana» o «Elige otro» respectivamente.
- **E07-REQ-31 – Lector de pantalla:** La web deberá exponer al lector de pantalla la tarjeta como «Amistad, 2 de 5» y el botón como «Cita, queda 1 hoy» con las cifras de cada momento, usando los iconos de 16×16 `heart-full`, `heart-empty` y `date` como adorno.
- **E07-REQ-32 – Pruebas de API de la Cita:** Las pruebas de API deberán cubrir en `apps/api/test/friendship/` la política (propio, retirado, que descansa y `withCarogotchiId` ajeno), el límite exacto, la primera Cita simultánea con el `Store` que intercala y la suma en `okr3` de la Cita entre Familias, y añadir la ruta a la prueba que recorre todas las rutas y a la lista blanca de INV-7 de E06.
- **E07-REQ-33 – Pruebas `@ci` de la Cita:** La integración continua deberá ejecutar en `e2e/specs/friendship.spec.ts` con la etiqueta `@ci` «la segunda Cita del día responde `daily_limit_reached`» y «una Cita con el Carogotchi de otro como propio se rechaza».
- **E07-REQ-34 – Cita en dos móviles:** Una persona deberá comprobar en `preview`, con dos móviles de Familias distintas, que una Cita sube los corazones y que el otro dueño la ve en su Visita.

**Historia 7.2 – La Amistad entre familias distintas concede huevos de amistad**

- **E07-REQ-35 – Cuándo hay huevos:** WHEN una Cita deja `milestonesReached` de los puntos nuevos por encima de `milestones_granted` en una pareja con `cross_family` 1, el Sistema deberá conceder en el mismo lote de la Cita los huevos del hito `milestones_granted + 1`, uno solo por Cita, de modo que los hitos atrasados se recuperan de uno en uno.
- **E07-REQ-36 – Dos concesiones pendientes:** WHEN se concede un hito, el Sistema deberá insertar en `grants` dos concesiones `egg` `pending` con las claves `friendship:{friendshipId}:{milestone}:{memberId}`, una por dueño, y sumar 1 a `milestones_granted`.
- **E07-REQ-37 – Misma Familia sin huevo:** WHILE una Amistad tiene `cross_family` 0, el Sistema deberá subir puntos y nivel sin conceder ningún huevo.
- **E07-REQ-38 – Puntos y huevos no se pierden:** El Sistema deberá conservar los puntos y los huevos ya concedidos de cada pareja, sin plazos y sin retirarlos aunque cambien los números de `friendship.json`.
- **E07-REQ-39 – Especie que no se tiene:** WHEN se concede un huevo de amistad, el Sistema deberá sortear su Especie para cada dueño entre las Especies de amistad no retiradas que ese dueño no tiene en ninguna forma (ni un Carogotchi nacido, ni un Huevo sin nacer, ni una concesión `pending`) y, si las tiene todas, entre todas.
- **E07-REQ-40 – Orden de las semillas:** WHEN una Cita sortea los dos huevos, el Sistema deberá usar dos semillas sucesivas de la petición, la primera para el huevo del actor y la segunda para el del otro dueño, avanzando la semilla con cada sorteo de la petición en el orden fijo Objeto del día de cuidado, Objeto del día de juego, Objeto de hito y huevo.
- **E07-REQ-41 – Casa llena no bloquea:** IF uno de los dos dueños ya tiene 3 Carogotchis en casa, THEN el Sistema deberá aceptar la Cita y dejar su huevo `pending`, sin comprobar el tope de casa.
- **E07-REQ-42 – Traer el huevo a casa:** WHEN un dueño llama a `POST /api/eggs/{id}/claim` con el `grantId` de su huevo de amistad, el Sistema deberá entregarlo como los de E05, listado hasta entonces en sus Huevos pendientes sin caducar y con `reason` `friendship`, que en «Huevos esperando» se lee «Por una amistad» (D-E07-21).
- **E07-REQ-43 – Huevo en la respuesta:** WHEN una Cita concede huevos, el Sistema deberá devolver en `granted` solo el del actor como `{ kind: "egg", grantId, speciesId, reason: "friendship" }`.
- **E07-REQ-44 (OKR-4) – Hecho del huevo de amistad:** WHEN se concede un huevo de amistad, el Sistema deberá registrar por cada dueño `egg.granted` con `origin` `friendship`, dueño quien lo recibe, autor el otro dueño, las dos Familias y `payload` `{ "speciesId", "reason": "friendship", "friendshipId", "milestone", "ownCarogotchiId", "otherCarogotchiId" }`, con `ownCarogotchiId` el Carogotchi de quien lo recibe y `otherCarogotchiId` el de su amigo.
- **E07-REQ-45 (OKR-4) – Eclosión de amistad medida:** WHEN nace un Carogotchi de un huevo de amistad, el Sistema deberá registrar `carogotchi.hatched` con `origin` `friendship`, que `okr4FriendshipEggs` cuenta en `okr4.friendshipEggsHatched`.
- **E07-REQ-46 – Contramétrica de parejas:** WHEN se llama a `GET /api/admin/metrics`, el Sistema deberá entregar `counters.okr4TopFamilyPair` como `{ topCount, total, alarm }` sobre los `egg.granted` de `origin` `friendship` agrupados por el par no ordenado `actor_family_id` y `owner_family_id`, con `alarm` verdadero solo si `total` es 6 o más y una pareja de Familias supera la mitad.
- **E07-REQ-47 – Hito cruzado a la vez:** IF los dos dueños quedan a la vez y cruzan el mismo hito, THEN el Sistema deberá repetir la Cita que pierde `versionIs` de la Amistad, que ve `milestones_granted` ya subido y no concede otra vez, con la clave única de `grants` como última defensa.
- **E07-REQ-48 – Huevo en la Visita:** WHILE los dos dueños son de Familias distintas, la web deberá terminar los corazones de la tarjeta «Amistad» con el icono de 16×16 `friendship-egg` y mostrar debajo «Faltan N citas para el huevo», o «Falta 1 cita para el huevo», con las Citas que faltan si cada una da los puntos de dos Carogotchis que están bien (D-E07-27 y D-E07-29), solo en esa tarjeta (D-E07-23).
- **E07-REQ-49 – Aviso en la misma Familia:** WHILE los dos dueños son de la misma Familia, la web deberá mostrar la tarjeta «Amistad» sin huevo y con «Los huevos de amistad nacen entre familias distintas».
- **E07-REQ-50 – Pantalla del huevo:** WHEN la respuesta de la Cita trae en `granted` un huevo y el actor tiene menos de 3 Carogotchis en casa, la web deberá mostrar la pantalla de premio de E05 con el título «¡Huevo de amistad!», «Ver huevo», que lo trae a casa y lo enseña en Casa, y «Luego», que la cierra y deja el huevo esperando; se abre al cerrar la escena, también si el visitado ya no está (D-E07-22).
- **E07-REQ-51 – Huevo con la casa llena:** IF hay huevo de amistad y el actor tiene 3 Carogotchis en casa, THEN la web deberá mostrar en esa pantalla, con «Mis Carogotchis» en lugar de «Ver huevo», «No caben más en casa. Manda uno a descansar.» solo si se puede mandar a alguno a descansar (hay un adulto en casa y al menos dos Carogotchis en casa que no son Huevo) o, si no, «No caben más en casa. Espera a que crezcan.».
- **E07-REQ-52 – Ficha del Carodex:** WHEN nace un Carogotchi de una Especie de amistad, la web deberá mostrar su ficha del Carodex como descubierta en lugar de «Nace de una amistad».
- **E07-REQ-53 – Pruebas del ejemplo completo:** Las pruebas de `rules` deberán cubrir que una pareja entre Familias con 18 puntos y `milestones_granted` 0 pasa a 19 (nivel 4, sin huevo) con el visitado triste y a 21 (nivel 5, hito 1) con el visitado bien, que de 48 con el hito 1 pasa a 50 (hito 2) y que con el contenido actual una Cita nunca cruza dos hitos.
- **E07-REQ-54 – Pruebas de API de los huevos:** Las pruebas de API deberán cubrir el hito cruzado a la vez con el `Store` que intercala, la misma Familia sin huevo, la Especie que el dueño no tiene primero, los huevos `pending` con la casa llena, la contramétrica de parejas y el atraso (con `firstEggAt` y `eggEvery` en 10, desde 48 puntos con el hito 1 concedido, seis Citas con el visitado bien conceden los hitos 2 a 6, como mucho uno por Cita).
- **E07-REQ-55 – Recorrido `@ci` del huevo:** La integración continua deberá ejecutar con la etiqueta `@ci`, con la Amistad sembrada a un punto del hito, «dos Miembros de Familias distintas llegan al hito y cada uno recibe y hace nacer un huevo de amistad que aparece en su Carodex».
- **E07-REQ-56 – Revisión del ritmo:** Una persona, el responsable de producto, deberá revisar con datos reales los puntos por pareja en la semana 2 tras abrir y los huevos de amistad nacidos en la semana 4 y decidir si los números de `friendship.json` o de `limits.json` cambian (R-E07-01).

**Historia 7.1 – Añadido**

- **E07-REQ-57 – La Cita en «Mientras no estabas»:** WHEN la historia 8.2 de E08 ya está construida, la web deberá reproducir en «Mientras no estabas» la escena de Cita de E07 en lugar de la imagen fija y usar el icono de Cita en las entradas del Muro.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Dos Carogotchis tienen una Cita y su Amistad sube | E07-REQ-01, E07-REQ-02, E07-REQ-03, E07-REQ-04, E07-REQ-05, E07-REQ-06, E07-REQ-07, E07-REQ-08, E07-REQ-09, E07-REQ-10, E07-REQ-11, E07-REQ-12, E07-REQ-13, E07-REQ-14, E07-REQ-15, E07-REQ-16, E07-REQ-17, E07-REQ-18, E07-REQ-19, E07-REQ-20, E07-REQ-21, E07-REQ-22, E07-REQ-23, E07-REQ-24, E07-REQ-25, E07-REQ-26, E07-REQ-27, E07-REQ-28, E07-REQ-29, E07-REQ-30, E07-REQ-31, E07-REQ-32, E07-REQ-33, E07-REQ-34, E07-REQ-57 | INV-1, INV-4, INV-7, INV-8, INV-10 | OKR-3 |
| **S2** | La Amistad entre familias distintas concede huevos de amistad | E07-REQ-35, E07-REQ-36, E07-REQ-37, E07-REQ-38, E07-REQ-39, E07-REQ-40, E07-REQ-41, E07-REQ-42, E07-REQ-43, E07-REQ-44, E07-REQ-45, E07-REQ-46, E07-REQ-47, E07-REQ-48, E07-REQ-49, E07-REQ-50, E07-REQ-51, E07-REQ-52, E07-REQ-53, E07-REQ-54, E07-REQ-55, E07-REQ-56 | INV-1, INV-3, INV-10 | OKR-4 |

## Done when

- Dos Miembros de Familias distintas consiguen una Especie que no se obtiene de otra forma (comprobación del PRD): el recorrido `@ci` llega al hito, los dos traen y hacen nacer su huevo de amistad y lo ven en su Carodex.
- Una Cita entre dos Carogotchis sube su Amistad una sola vez, la segunda del mismo Miembro en el día responde `daily_limit_reached` (INV-8) y nadie puede quedar usando el Carogotchi de otro como propio (INV-7).
- Las pruebas de API demuestran que un hito cruzado a la vez concede dos huevos y no cuatro y que una pareja de la misma Familia no recibe ninguno.
- El Administrador del Clan lee las Citas en `okr3`, `okr4.friendshipEggsHatched` y `counters.okr4TopFamilyPair` con `GET /api/admin/metrics`; la banda se lee en las semanas 5 a 8. Banda objetivo: Good; mínimo aceptable: Passable.
- El responsable de producto ha revisado con datos reales los puntos por pareja en la semana 2 tras abrir y los huevos en la semana 4 (R-E07-01).

## Plan de oleadas

Análisis de la fase 2 de `docs/process/epic-loop.md`, 2026-12-27. El orden y las dependencias mandan en `tickets/tickets.toml`; esta sección añade propiedad de archivos, pistas y pasos de persona.

### Grafo y orden

```mermaid
flowchart LR
  E63["6.3 Regalos y Emotes (E06)"] --> S1["7.1 Cita y Amistad"]
  E51["5.1 Varios Carogotchis (E05)"] --> S1
  S1 --> S2["7.2 Huevos de amistad"]
  E53["5.3 Carodex (E05)"] --> S2
```

Sin ciclos. Dentro de la épica el orden es `7.1 → 7.2`. La 7.1 espera a la 6.3 y a la 5.1; la 7.2, a la 7.1 y a la 5.3, que arrastra la concesión y entrega de Huevos de la 5.2.

### Historias de contrato

- **7.1** fija `packages/rules/src/friendship.ts`, `friendship.json`, el límite `date`, la migración, el módulo `friendship`, la ruta `carogotchi.date`, la forma ampliada de la Visita en `interactions.ts` y los hechos `interaction.date` y `friendship.level_up`.
- **7.2** amplía esos contratos con `granted`, el `reason` `friendship` de `egg.granted` y de los Huevos pendientes y `counters.okr4TopFamilyPair`.

### Cómo trabajan las dos pistas

Valen las reglas de «Cómo trabajan las dos pistas» de `epic-entrar-en-el-clan` (paso 0 de contratos, pista de tests, pista de implementación y cruces) con las adiciones de `epic-cuidar-un-carogotchi` (`packages/rules` y `packages/content` son de la pista de implementación y el paso 0 añade las carpetas de pruebas a `apps/api/vitest.config.ts`). Además:

- El módulo `friendship` es dueño de la tabla `friendships`; pide a `care` las sentencias de los dos Carogotchis, a `social` el uso diario y la composición de `interactions`, a `collection` las Especies que tiene cada dueño, a `grants` las concesiones y a `activity` los hechos. `versionIs` admite la tabla `friendships`.
- La pista de tests siembra la Amistad a un punto del hito en D1, porque el navegador no controla reloj ni semilla.

### Oleadas

| Oleada | Historia | Tras | Riesgo |
| --- | --- | --- | --- |
| 1 | 7.1 Dos Carogotchis tienen una Cita y su Amistad sube | 6.3, 5.1 | Alto: lote sobre dos Carogotchis y la Amistad |
| 2 | 7.2 La Amistad entre familias distintas concede huevos de amistad | 7.1, 5.3 | Alto: concesión doble y ritmo |

Las dos historias se implementan en Opus (fase 3 del loop) con revisión de seguridad del diff.

### Archivos y contratos por historia

| Historia | Carpetas y archivos que crea (C) o amplía (A) | Contratos que crea | Contratos que consume |
| --- | --- | --- | --- |
| 7.1 | C: `apps/api/src/features/friendship`, `packages/rules/src/friendship.ts`, `packages/content/src/friendship.json`, `0013_friendships.sql`. A: `limits.json`, `features/{social,care,activity,metrics}`, `store` y `platform/cloudflare` (`versionIs`), `policy.ts`, tabla de rutas, `contracts/src/interactions.ts`, `apps/web/src/features/visit`, iconos de `apps/web/src/app` | `carogotchi.date`, `datePoints`, `levelOf`, `milestonesReached`, `nextEggAt`, `applyDate`, `interaction.date`, `friendship.level_up` | `usageBelow`, `daily_usage`, `interactions` y Visita de E06; `advance` de E02; `resting` de E05 |
| 7.2 | A: `features/friendship`, `features/grants`, `features/activity`, `features/metrics`, `features/collection`, `contracts/src/{interactions,metrics}.ts`, `apps/web/src/features/{visit,carodex,home}` | `granted` de la Cita, `reason` `friendship`, `okr4TopFamilyPair` | `grants`, `egg.claim`, `pick`, Especies de amistad y Carodex de E05; `okr4` |

Migración: `0013_friendships.sql`, en 7.1. El número es orientativo: una prueba existente (`apps/api/test/node/sql-and-migrations.test.ts`) exige numeración sin huecos, así que toma el siguiente número libre al fusionarse y quien fusiona segundo renumera (AD-19).

### Dónde viven los tests de aceptación

| Historia | Vitest (pista de tests) | Playwright (pista de tests) | Pista de implementación |
| --- | --- | --- | --- |
| 7.1 | `packages/rules/test/**` y `apps/api/test/friendship/**` | `e2e/specs/friendship.spec.ts` | Archivos de la fila 7.1 y sus `*.unit.test.ts` |
| 7.2 | `packages/rules/test/**` y `apps/api/test/friendship/**` | `e2e/specs/friendship.spec.ts` | Archivos de la fila 7.2 y sus `*.unit.test.ts` |

`@ci` marca la segunda Cita del día (`daily_limit_reached`), la Cita con el Carogotchi de otro como propio y el recorrido completo del huevo de amistad. Lo demás va sin etiqueta.

### Pasos de persona y verificación local

| Historia | Solo una persona | Un agente construye y verifica en local |
| --- | --- | --- |
| 7.1 | Probar la Cita con dos móviles de Familias distintas en `preview` | Todo lo demás, con D1 local y `TestClock` |
| 7.2 | El responsable de producto revisa el ritmo con datos reales en las semanas 2 y 4 (R-E07-01) | Todo lo demás, con la Amistad y el `warmth` sembrados |

### Qué puede ir en paralelo y dónde choca

- **Dentro de la épica:** nada; la 7.2 va después de la 7.1.
- **Con otras épicas:** E07 espera a E05 y E06. E07 y E08 pueden ir en cualquier orden: si la 8.2 se construye antes, enseña cada Cita recibida como una imagen fija de reserva y la 7.1 conecta la escena animada (`apps/web/src/features/wall/` y la pantalla de resumen de E08); quien se construya segundo hace la conexión.
- **Archivos de choque:** `features/social`, la Visita (`features/visit`), `packages/contracts/src/interactions.ts`, `features/metrics`, `limits.json`, `apps/api/src/http/policy.ts`, la tabla de rutas y `store` (tabla nueva en `versionIs`).
- **Migraciones:** `0013` es orientativo; quien fusiona segundo renumera.

## Boundaries

- Non-goal: Ayuda, Regalo, Emote, Visita y sus límites; owner: epic-visitar-y-ayudar.
- Non-goal: varios Carogotchis, descanso, catálogo de Especies, entrega de Huevos y Carodex; owner: epic-coleccion-y-carodex.
- Non-goal: «Mientras no estabas», Muro y ranking, salvo conectar la escena y el icono de Cita (E07-REQ-57); owner: epic-vida-del-clan.
- Non-goal: Cita en directo y presencia; owner: epic-juntos-en-directo.
- Non-goal: sprites y animación definitiva de la escena de Cita; owner: epic-escena-pixel-art.
- Touch point: `daily_usage`, `usageBelow`, `interactions` y `okr3CrossFamily`; owner: epic-visitar-y-ayudar.
- Touch point: `grants`, `egg.claim`, `pick` y `okr4`; owner: epic-coleccion-y-carodex.
- Touch point: `advance`, `versionIs`, `memberActive`, recibos y `GET /api/admin/metrics`; owner: epic-cuidar-un-carogotchi.

## References

- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Epic map, E07
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/visita.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-4 a AD-8, AD-18, AD-20 y AD-22; módulo `friendship`)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis.md (AD-100 a AD-106)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/contract.yaml
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md

## Notes

- Decision: 2026-12-26 – guardado del PRD para esta épica: La Cita se resuelve al momento contra el estado actual del otro Carogotchi; el otro jugador ve el resultado después.
- Decision: 2026-12-26 – guardado del PRD para esta épica: Solo la Amistad entre Familias distintas da huevos de amistad.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: OQ-9 (umbral de Amistad y repetición) queda cerrada con D-E07-04 y D-E07-05.
- Decision: 2026-12-26 – AD-20: la Amistad con un retirado conserva nivel e hitos, no avanza y queda oculta.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-01, la Amistad solo crece con Citas. Las Ayudas, los Regalos y los Emotes no la suben. El mockup de Visita sugería que ayudar subía la Amistad; manda esta decisión.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-02, en una Cita el Miembro que visita elige uno de sus Carogotchis y los dos pasan un rato juntos; se resuelve al momento contra el estado actual del otro. Los dos ganan 1 segmento de Alegría. Los puntos de Amistad son 2 si el visitado está bien y 1 si está triste o enfermo, nunca 0.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-03, límite de 1 Cita por Miembro y Día del Clan (INV-8, A-13).
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-04, niveles y huevo (cierra OQ-9): 5 corazones de 4 puntos cada uno; con 20 puntos la Amistad está completa y, si los dueños son de Familias distintas, cada uno recibe un huevo de amistad (A-11). Con una Cita diaria de cada dueño son 5 días; si solo juega uno, 10.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-05, repetición (cierra OQ-9): la misma pareja vuelve a recibir huevos cada 30 puntos más (a los 50, 80, 110…).
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-06, la Especie del huevo se sortea con la semilla entre las Especies de amistad que ese dueño no tiene en ninguna forma; si las tiene todas, entre todas. Cada dueño tiene su propio sorteo, primero el de quien hace la Cita.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-07, en una pareja de la misma Familia la Amistad sube y se ven los corazones, pero no hay huevo; el medidor no termina en huevo y la Visita lo dice.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-08, la Amistad no baja nunca y no tiene plazos; no se sube `pointsPerLevel` con el juego abierto.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-09, el huevo de amistad queda esperando como los de E05 y cada dueño lo trae a casa cuando tiene sitio; el del dueño ausente le espera sin caducar.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: R-E07-01, ritmo de la Amistad: todos los números (puntos por Cita, 4 por corazón, 20 y 30, límite de 1) son la apuesta menos segura del producto; viven en `packages/content` para cambiarlos sin migración y se revisan con datos reales (puntos por pareja en la semana 2 y huevos en la semana 4). No hay decisiones de dinero ni datos nuevos de menores.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: R-E07-02, irreversible: un huevo concedido no se retira; si se bajan los umbrales después, nadie pierde nada y, si se suben los de los huevos, las parejas conservan sus puntos.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-10, un hito por Cita (`milestones_granted + 1` mientras `milestonesReached(puntos nuevos) > milestones_granted`); los atrasados se recuperan de uno en uno.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: un dueño con dos parejas a una Cita del hito y las dos visitas a la vez puede recibir dos huevos de la misma Especie; se acepta.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: el huevo de quien hace la Cita puede volver a salirle en «Mientras no estabas» mientras siga `pending`; se acepta.
- Assumption: `withCarogotchiId` inexistente u oculto responde `validation_failed`, como el mal formado.
- Assumption: el orden de las negativas es contenido no válido, permiso, motivo de juego (el propio antes que el visitado) y Límite diario.
- Assumption: `counters.okr4TopFamilyPair` cuenta el mismo periodo que `okr4` (hasta el menor entre el final de la semana pedida y el de la semana 8), con `alarm` falso si `total` es menor que 6 (cada hito da dos huevos a la misma pareja de Familias).
- Decision: 2026-12-27 – E07 y E08 pueden ir en cualquier orden; quien se construya segundo conecta la escena animada de Cita con «Mientras no estabas» y su icono con el Muro (E07-REQ-57).
- Waits on epic-coleccion-y-carodex because: Huevos de E05.
- Waits on epic-visitar-y-ayudar because: Interacciones de E06.
- Decision: 2026-12-30 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-11, una Cita nunca llena la Alegría del visitado: sube como mucho hasta el último valor en el que el cuidado de su dueño aún se acepta (5760, 4 segmentos), el mismo tope de D-E06-93, sea de la misma Familia o de otra. Si ya está ahí o por encima, no sube ni baja y la Cita se acepta igual, con los mismos puntos. Revisa D-E07-02.
- Decision: 2026-12-30 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-12, en una Cita los dos Carogotchis, el propio y el visitado, ganan 1 segmento de Alegría como mucho hasta el último valor en el que el cuidado de su dueño aún se acepta (5760, 4 segmentos), nunca hasta 7200. El tope se deduce de la regla del medidor lleno, como en D-E06-93, y no es una cifra nueva. Una Cita no se rechaza porque un medidor esté en el tope o por encima: da menos Alegría o ninguna y nada baja; los puntos, el uso del día, los hechos y los huevos no cambian. Revisa D-E07-02 y D-E07-11, que daban al propio un tope de 7200.
- Decision: 2026-12-30 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-13, en la Visita, la tarjeta va debajo de la fila de «Regalo», «Cita» y «Emote», no entre la carcasa y «Ayudar». Así los botones de enviar siguen enteros al abrir la Visita a 360×740 (D-E06-94).
- Decision: 2026-12-30 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-14, «¡Vale!» no admite toques ni teclas durante los primeros 400 ms, sin cambiar de aspecto, como los botones del premio (D-E05-31, `useSettled` con `settling`). Esc y «Atrás» funcionan desde el principio y, al cerrarse la escena, la barra y los botones de la Visita no admiten toques durante otros 400 ms.
- Decision: 2026-12-30 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-15, mientras una Ayuda, un Regalo, una Cita o un Emote espera su respuesta, ninguno de los seis botones envía, abre una hoja ni dice nada. Hay un solo «Reintentar» para los seis, que repite el mismo `commandId`. Amplía D-E06-72.
- Decision: 2026-12-30 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-16, la escena «¡Cita!» no dice nada de la Alegría, tampoco cuando el visitado no gana ninguna. Se ve y se lee igual.
- Decision: 2026-12-30 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-17, los tres corazones de `date-hearts` van encima de los dos Carogotchis y entre ellos: uno arriba y dos debajo. En ningún fotograma tapan el sol ni la luna. Siguen saliendo de uno en uno y el último fotograma se queda.
- Decision: 2026-12-30 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-18, si se va la conexión con «¿Quién va a la cita?» o con la pregunta abiertas, no se cierra nada ni se envía nada; «No» y «Cerrar» siguen funcionando.
- Decision: 2026-12-30 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-19, si el visitado deja de estar en casa, o su dueño se retira, mientras se ve «¡Cita!», la escena sigue igual y al cerrarla se va a Clan con «Ya no está».
- Decision: 2026-12-31 – Decidido por el responsable de producto: D-E07-20, icono de «Cita»: dos corazones solapados, aprobado por el responsable de producto. Sustituye a las dos caras con un corazón de `DESIGN.md`.
- Decision: 2026-12-31 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-21, en «Huevos esperando», la fila de un huevo de amistad dice «Por una amistad», donde las demás dicen «Por tu racha» o «Por crecer». La pantalla «¡Huevo de amistad!» sigue sin línea de motivo.
- Decision: 2026-12-31 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-22, si el visitado deja de estar en casa, o su dueño se retira, con la escena «¡Cita!» o el premio abiertos, al cerrar la escena sale igual «¡Huevo de amistad!»; después, «Luego» y «Atrás» llevan a Clan con «Ya no está», y «Ver huevo» y «Mis Carogotchis», a Casa. Completa D-E07-19.
- Decision: 2026-12-31 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-23, el icono `friendship-egg`, «Faltan citas para el huevo» y «Los huevos de amistad nacen entre familias distintas» están solo en la tarjeta «Amistad» de la Visita. Ni la escena «¡Cita!» ni la hoja «¿Quién va a la cita?» los llevan, y la escena no avisa de que viene un huevo.
- Decision: 2026-12-31 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-24, si el visitado deja de estar en casa, o su dueño se retira, mientras la Cita espera su respuesta, se va directamente a Clan con «Ya no está», sin escena ni premio, y el huevo espera en «Huevos esperando».
- Decision: 2026-12-31 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-25, al recargar con «¡Huevo de amistad!» abierto, la app empieza como siempre, sin el premio, y el huevo espera en «Huevos esperando».
- Decision: 2026-12-31 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-26, a 320×480, «¡Huevo de amistad!» se puede desplazar, como el premio de la 5.2; se abre por arriba y se llega a los dos botones.
- Decision: 2026-12-31 – Decidido por el responsable de producto: D-E07-27, la tarjeta «Amistad» dice cuántas Citas faltan para el huevo en el peor de los casos, «Faltan N citas para el huevo» o «Falta 1 cita para el huevo». Cambia E07-REQ-48.
- Decision: 2026-12-31 – Decidido por el responsable de producto: D-E07-28, aprobado todo el arte de la E07: los dos corazones, «Cita», la posición de `date-hearts` (D-E07-17) y `friendship-egg`.
- Decision: 2026-12-31 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-29, el número de la tarjeta «Amistad» son las Citas que faltan si cada una da los puntos de dos Carogotchis que están bien, redondeado hacia arriba. Revisa el cálculo de D-E07-27. Cambia E07-REQ-48.
- Decision: 2026-12-31 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-30, cuando «¡Huevo de amistad!» se abre al cerrar «¡Cita!», sus botones no admiten toques ni teclas durante 1000 ms, en lugar de 400. Los premios de E05 no cambian.
- Decision: 2026-12-31 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E07-31, a 360×740 los tres botones de enviar se ven enteros al abrir la Visita también con dos líneas de nombre y dos de dueño y Familia: el cielo cede lo que la cabecera pasa de 80 px, sin bajar de la escena. Completa D-E06-94.
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: todo comando de juego nuevo debe exigir en su lote `memberActive` del dueño de cada Carogotchi que escribe: `versionIs` del Carogotchi solo no basta, porque una retirada en el tercer intento no los toca (D-E02-27, AD-47 de E02). En la Cita, de los dos dueños.
