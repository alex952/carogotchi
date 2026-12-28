---
type: epic
title: "Colección y Carodex"
parent: initiative-caromagotchi
covers: ["CAP-4"]
okrs: [OKR-2, OKR-4]
invariants: [INV-1, INV-3, INV-5, INV-7, INV-9, INV-10]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md"]
companions: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md", "_bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/contract.yaml"]
after: []
refined: true
risk: high
---

# Colección y Carodex

## Decisiones del orquestador pendientes de revisión

Estas decisiones cierran OQ-7, UXQ-7 y la decisión aplazada «Número máximo de Carogotchis (OQ-7), rachas y rareza» de la columna; el responsable de producto puede cambiarlas.

- **D-E05-01 – Tres en casa, el resto descansa (cierra OQ-7):** un Miembro puede tener todos los Carogotchis que consiga, pero solo 3 «en casa» a la vez (Huevos incluidos). Los de casa decaen y se cuidan; los demás «descansan»: quedan congelados (ni decaen ni crecen), no se cuidan y nadie los visita. El dueño decide quién descansa y quién vuelve, con los límites de D-E05-11. Alternativas: un tope total de 8 con todos decayendo o ningún tope. Motivo: el PRD señala como riesgo que cuidar varios se vuelva una obligación para niños; con 3 la visita diaria es de pocos toques y completar el Carodex (8 Especies) sigue siendo posible. Reutiliza la congelación de AD-20. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E05-02 – De dónde salen los Huevos nuevos:** por racha de cuidados (el de 3 días seguidos, una sola vez por Miembro, cuando su mejor racha era menor que 3 antes de ese cuidado; después, uno cada vez que la racha en curso llega a 7, 14, 21 y siguientes múltiplos de 7) y por hito (cada Carogotchi que se hace adulto concede un Huevo). Los huevos de amistad son de E07. Alternativas: repetir el Huevo de 3 días en cada racha, solo rachas o comprar con Objetos. Motivo: UJ-2 pide un Huevo por racha y OKR-2 mide 3 días por semana; el hito da siempre un siguiente paso. Con el hito de 3 repetible, cortar la racha cada 4 días daba más Huevos (14 en 8 semanas) que cuidar a diario (9), al revés de lo que busca OKR-2; con esta regla, 56 días seguidos dan 9 Huevos y cualquier patrón con cortes antes del día 7 da 1. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E05-03 – Racha sin castigo:** un Día del Clan con al menos un cuidado propio suma; un día sin cuidados la deja en cero en silencio, sin rojo ni aviso. Alternativas: perdonar un día. Motivo: es la regla más simple y respeta INV-5 y la prohibición de «rachas rotas en rojo». Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E05-04 – Qué Especie trae un Huevo:** sorteo con la semilla de la petición entre las Especies de origen normal no retiradas, con pesos por rareza: cada común 24, cada rara 11 y la muy rara 6 (72 %, 22 % y 6 %). Se admiten repetidas. Alternativas: garantizar Especies nuevas. Motivo: es sencillo y la rareza tiene que notarse. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E05-05 – Rareza:** solo cambia la probabilidad, el aspecto y la espera del Huevo; todas las Especies decaen igual. Alternativas: tasas por rareza. Motivo: nadie debe sentir que su Carogotchi «es peor». Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E05-06 – Espera de los Huevos:** 5 toques de «Calor» para todos; entre toque y toque, nada en las comunes, 4 horas en las raras y las de amistad y 8 horas en la muy rara. Alternativas: sin esperas. Motivo: un Huevo raro se hace esperar unos días sin relojes en pantalla. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E05-07 – Los Huevos nuevos esperan a que haya sitio:** toda concesión posterior a la adopción queda «esperando» y el dueño la trae a casa con un toque cuando tiene sitio. No caducan. Alternativas: no se valoró ninguna. Motivo: AD-7: el tope nunca rechaza una concesión. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E05-08 – El primer Huevo, entre las comunes (cambia D-E02-08):** el primer Huevo se sortea entre Musguín, Nubelo y Rocalín en lugar de ser siempre Musguín. Alternativas: dejar Musguín. Motivo: los primos empiezan con mascotas distintas y la vista de Familia del Carodex tiene variedad desde el primer día. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E05-09 – Carodex:** una Especie se descubre al eclosionar; el contador es «n de 8» (con las dos de amistad); la vista de Familia enseña qué Miembros activos de mi Familia tienen cada Especie y no hay vista del Carodex de otra Familia. Alternativas: no se valoró ninguna. Motivo: CAP-4 pide el álbum personal y la vista de Familia, sin ampliar quién ve qué. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E05-10 – La racha se ve en el Carodex:** la cabecera de «Mío» muestra «Días seguidos: 2» y «Huevo nuevo a los 3», nunca en rojo ni con cuenta atrás. Alternativas: no se valoró ninguna. Motivo: enseña el siguiente paso sin presionar. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E05-11 – Descansar no es una pausa gratis:** solo descansan los adultos (ni Huevos ni crías) y siempre queda en casa al menos un Carogotchi que no sea Huevo (un Huevo no decae, así que no vale como el que se queda). Fórmula: se admite `rest` solo si la etapa es `adult` y los Carogotchis del Miembro con `resting = 0` y `stage <> 'egg'` son al menos 2. El tope de casa sigue contando los Huevos: son dos cuentas distintas. Como una cría no descansa, el crecimiento nunca queda congelado por un descanso. Alternativas: que descanse cualquiera o un tiempo mínimo de descanso. Motivo: si todo se pudiera congelar al salir del juego, cuidar dejaría de importar (OKR-2) y no habría rescates (UJ-3); un adulto ya criado sí puede retirarse a la colección. Decidido por el orquestador; pendiente de revisión del responsable de producto.

### Decisiones de riesgo

No hay decisiones de dinero: los Huevos solo se ganan jugando (INV-3).

- **RIESGO – R-E05-01 Carga para niños:** el tope de 3 en casa es la opción conservadora frente a más mascotas activas; si el responsable de producto lo sube, hay que revisar el ritmo de E02. Alternativas: un tope mayor o ningún tope. Motivo: evita que cuidar se vuelva una obligación. Decidido por el orquestador; pendiente de revisión del responsable de producto.

## Description

Épica E05 del PRD, fase MVP. Cada Miembro consigue Huevos nuevos por constancia y por hitos, reúne varios Carogotchis, elige cuáles están en casa y completa su Carodex, que también ve reunido el de su Familia (UJ-2). Construye sobre E02; no depende de E03 ni de E04. Las decisiones de diseño están en el arch-epic (AD-70 a AD-78) y en DESIGN.md y EXPERIENCE.md.

## Outcome

Cada Miembro consigue Huevos nuevos, reúne varios Carogotchis y completa su Carodex.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-2 | **Constancia de cuidado:** % de Miembros que cuidan un Carogotchi al menos 3 días por semana | 0 | 30 % | 50 % | 70 % | Consulta semanal: Días del Clan distintos con cuidado, por Miembro | S2 |
| OKR-4 | **Huevos de amistad:** Huevos de amistad eclosionados en total hasta el final de la semana 8 | 0 | 3 | 8 | 15 | Recuento de eclosiones con origen «amistad» en el registro de Actividad | S3 |

E05 mueve OKR-2 con la racha y sus Huevos e instrumenta OKR-4 con el `origin` de la eclosión y su recuento en las métricas, que vale 0 hasta que E07 conceda huevos de amistad. Banda objetivo: Good; mínimo aceptable: Passable, leída en las semanas 5 a 8 tras la apertura.

## Invariants

- **INV-1 – Acceso solo del clan:** SI una petición no pertenece a la sesión de un Miembro, ENTONCES el Sistema deberá denegar el acceso a los datos del Clan. Única excepción: tras presentar un Código de Familia válido, se ven los nombres y avatares de esa Familia para elegir perfil (A-6).
- **INV-3 – Sin dinero real:** El Sistema deberá conceder Objetos, Huevos y ventajas solo por jugar, nunca a cambio de dinero real.
- **INV-5 – Sin muerte permanente:** El Sistema deberá mantener recuperable mediante cuidados a todo Carogotchi desatendido, sin importar el tiempo transcurrido.
- **INV-7 – Cada uno cuida lo suyo:** SI un Miembro intenta modificar un Carogotchi ajeno por una vía distinta de una Interacción, ENTONCES el Sistema deberá rechazar el cambio.
- **INV-9 – Decaimiento determinista:** El Sistema deberá calcular las estadísticas de un Carogotchi solo a partir del último estado guardado, las marcas de tiempo y las reglas de su Especie. Dos consultas para el mismo instante dan el mismo resultado.
- **INV-10 – Estado compartido único:** El Sistema deberá resolver toda acción contra el estado compartido del Clan, nunca contra una copia guardada en un dispositivo. Esta regla deja abierto el camino al tiempo real (A-8).

## Requirements

**Historia 5.1 – Cada Miembro reúne varios Carogotchis y elige cuáles están en casa**

- **E05-REQ-01 – Columnas de descanso:** La integración continua deberá crear con la migración `0009_carogotchi_rest.sql` las columnas `resting` (`INTEGER NOT NULL DEFAULT 0`, 0 o 1) y `rested_at` de `carogotchis`, con `CHECK ((resting = 1) = (rested_at IS NOT NULL))` y el índice `carogotchis_member_home (member_id, resting, created_at, id)`.
- **E05-REQ-02 – Tres en casa:** El Sistema deberá permitir a cada Miembro tener como mucho `homeMax` (3 en `clan.json`) Carogotchis con `resting = 0`, Huevos incluidos, sin limitar cuántos descansan.
- **E05-REQ-03 – Descansar:** WHEN el dueño de un adulto llama a `POST /api/carogotchis/{id}/rest` con `commandId` y queda en casa otro Carogotchi que no es Huevo, el Sistema deberá confirmar en un solo lote el estado avanzado hasta `now` con sus transiciones, `resting = 1`, `rested_at = now`, la subida de `members.version` y el recibo, sin ningún hecho de Actividad propio del descanso, y responder 200.
- **E05-REQ-04 – Descanso no admitido:** IF llega `rest` sobre un Huevo o una cría, sobre un Carogotchi que ya descansa o sobre el último de casa que no es Huevo, THEN el Sistema deberá responder `state_changed` con el primer `reason` que aplique, en este orden: `not_adult`, `resting` y `last_at_home`.
- **E05-REQ-05 – Congelado mientras descansa:** WHILE un Carogotchi descansa, el Sistema deberá usar `rested_at` como su instante efectivo en toda lectura, métricas incluidas, sin aplicar `advance` más allá.
- **E05-REQ-06 – Sin cuidados ni cambios de etapa:** IF llega un cuidado, `hatch` o `evolve` sobre un Carogotchi que descansa, THEN el Sistema deberá responder `state_changed` con `reason` `resting` sin guardar nada, y en un cuidado con Objeto lo hará después de validar el Objeto y sus unidades y antes del tope diario.
- **E05-REQ-07 – Oculto para los demás:** IF otro Miembro consulta o intenta usar un Carogotchi que descansa, THEN el Sistema deberá tratarlo como inexistente, con `not_found` al pedirlo por su id, igual que uno de un Miembro retirado, y dejarlo fuera de `GET /api/members/{id}/carogotchis`, que trae como mucho 200.
- **E05-REQ-08 – Volver a casa:** WHEN el dueño llama a `POST /api/carogotchis/{id}/come-home` con `commandId` y tiene menos de 3 en casa, el Sistema deberá confirmar en un solo lote `rebase` con `Δ = now − rested_at`, `resting = 0`, `rested_at = NULL`, la subida de `members.version` y el recibo, y responder 200.
- **E05-REQ-09 – Vuelta no admitida:** IF llega `come-home` sobre un Carogotchi que no descansa o con 3 ya en casa, THEN el Sistema deberá responder `state_changed` con `reason` `not_resting` o `home_full` según el caso.
- **E05-REQ-10 – Como si no hubiera pasado:** El Sistema deberá dar a un adulto que descansó con Comida 3800 y vuelve a casa 10 días después una Comida de 3680 una hora más tarde, igual que si los 10 días no existieran.
- **E05-REQ-11 – Retirada y descanso:** WHEN se confirma `member.reactivate`, el Sistema deberá sumar el tiempo retirado también a `rested_at` de cada Carogotchi que descansa, de modo que al volver a casa el desplazamiento total sea el tiempo congelado.
- **E05-REQ-12 – Permisos de descanso:** IF llega `carogotchi.rest` o `carogotchi.comeHome` sin sesión, con PIN temporal, sobre un Carogotchi visible ajeno o sobre uno que descansa o es de un retirado y no es propio, THEN el Sistema deberá responder `unauthenticated`, `forbidden`, `forbidden` o `not_found` respectivamente, también a los administradores (INV-7).
- **E05-REQ-13 – Tope con peticiones simultáneas:** IF llegan 10 peticiones a la vez para volver a casa con una sola plaza libre, THEN el Sistema deberá aceptar exactamente 1 y responder `home_full` a las demás, con la guarda `carogotchisAtHomeBelow` y la subida de `members.version`.
- **E05-REQ-14 – Carreras del descanso:** IF `rest` coincide con un cuidado del mismo Carogotchi o con la retirada de su dueño, THEN el Sistema deberá resolverlo con las guardas `versionIs` y `memberActive`, de modo que un cuidado repetido tras el descanso reciba `resting`.
- **E05-REQ-15 – Vista y orden:** WHEN un Miembro llama a `GET /api/carogotchis`, el Sistema deberá devolver hasta 200 Carogotchis propios, primero los de casa (orden `created_at`, `id`) y después los que descansan, cortando por los más nuevos que descansan, cada uno con `resting`, además de `homeMax`.
- **E05-REQ-16 – Tira de Mis Carogotchis:** WHEN Casa se abre, la web deberá mostrar la tira «Mis Carogotchis» con los de casa en orden estable (miniatura ×2, insignia de estado y la elegida con borde doble) y el acceso «Todos».
- **E05-REQ-17 – Elegir el de Casa:** WHEN el Miembro toca una miniatura, la web deberá mostrar ese Carogotchi en Casa y conservar la elección en memoria al cambiar de pestaña, con el primero de casa por defecto.
- **E05-REQ-18 – Sheet Todos:** WHEN el Miembro toca «Todos», la web deberá abrir un `sheet` con el grupo de los de casa (con dos, «En casa (2 de 3)») y el grupo «Descansando», con la insignia «Z» en los que descansan y las acciones «A descansar» y «A casa».
- **E05-REQ-19 – Confirmar el descanso:** WHEN el Miembro toca «A descansar», la web deberá pedir confirmación con «¿{nombre} se va a descansar? No habrá que cuidarlo. Nadie podrá visitarlo.» y los botones «A descansar» y «No».
- **E05-REQ-20 – Estados y casa llena:** IF un Carogotchi descansa o una orden de descanso o de vuelta se rechaza, THEN la web deberá mostrar «Está descansando» (con las teclas desactivadas que lo explican), «Solo descansan los adultos» para `not_adult`, «Tiene que quedar uno en casa» para `last_at_home`, «Ya está en casa» para `not_resting` o «No caben más en casa» para `home_full`.
- **E05-REQ-21 – Pruebas de reglas del descanso:** WHEN se ejecutan las pruebas de `rules`, las pruebas de `rules` deberán cubrir `rest` con un adulto y con `not_adult`, `rebase` con `restedAt` y el ejemplo del descanso con y sin una retirada intermedia.
- **E05-REQ-22 – Pruebas de API del descanso:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán cubrir la política de `rest` y `come-home`, sus rutas en la lista `CALLS` de `all-routes.test.ts`, los motivos de `rest`, el tope con 10 peticiones simultáneas, el `not_found` para otros Miembros y las carreras del descanso, la de dos descansos a la vez incluida.
- **E05-REQ-23 – Descanso de extremo a extremo:** La integración continua deberá ejecutar con la etiqueta `@ci` la prueba «mandar a descansar y traer a casa».
- **E05-REQ-24 – Ejemplo de la retirada intermedia:** El Sistema deberá dar en el ejemplo del descanso la misma Comida de 3680 cuando el Miembro estuvo retirado 3 días entre el descanso y la vuelta.
- **E05-REQ-77 – Uno se queda en casa:** IF dos `rest` simultáneos dejarían la casa de un Miembro sin ningún Carogotchi que no sea Huevo, THEN el Sistema deberá confirmar solo uno y responder `last_at_home` al otro, con la guarda `nonEggAtHomeAtLeast { memberId, min: 2 }` y la subida de `members.version`.
- **E05-REQ-78 – «A descansar» desactivado:** WHILE el `sheet` «Todos» muestra un Huevo o una cría, la web deberá mostrar «A descansar» desactivado y explicar «Solo descansan los adultos» al tocarlo.
- **E05-REQ-79 – Renombrar a quien descansa:** WHEN el dueño renombra un Carogotchi que descansa, el Sistema deberá guardar el nombre sin avanzar su estado.

**Historia 5.2 – Las rachas y los hitos conceden Huevos nuevos**

- **E05-REQ-25 – Catálogo de ocho Especies:** El paquete `content` deberá definir `musguin`, `nubelo` y `rocalin` (comunes), `chispin` y `caracola` (raras), `lunilla` (muy rara) y `trenzo` y `farolete` (de amistad), con los nombres Musguín, Nubelo, Rocalín, Chispín, Caracola, Lunilla, Trenzo y Farolete y las mismas `hatch` y `stages` que Musguín.
- **E05-REQ-26 – Rareza y peso:** La integración continua deberá rechazar con `species-schema.ts` una Especie de origen `normal` sin `rarity` (`common`, `rare` o `very_rare`) o sin `drawWeight` entero, o una de origen `friendship` que los lleve.
- **E05-REQ-27 – Pesos del sorteo:** La integración continua deberá comprobar que las 8 Especies son válidas y que los pesos suman 100: 24 cada común, 11 cada rara y 6 la muy rara.
- **E05-REQ-28 – Función de sorteo:** El paquete `rules` deberá exponer en `pick.ts` una sola `pick` genérica, con `r = seed mod suma` y la primera entrada cuyo peso acumulado supera `r` en el orden dado (las semillas 0, 23, 24, 71, 72, 82, 83, 93, 94 y 99 dan `musguin`, `musguin`, `nubelo`, `rocalin`, `chispin`, `chispin`, `caracola`, `caracola`, `lunilla` y `lunilla`), junto a `nextSeed(seed) = (seed × 1664525 + 1013904223) mod 2^32`.
- **E05-REQ-29 – Sorteo del Huevo:** WHEN el Sistema concede un Huevo por racha o por hito, el Sistema deberá elegir su Especie con `pick` y la semilla que le toque en la petición entre las Especies de origen `normal` no retiradas, admitiendo repetidas.
- **E05-REQ-30 – Primer Huevo entre comunes:** WHEN un Miembro adopta su primer Huevo, el Sistema deberá elegir su Especie de `adoptionSpeciesIds` (`musguin`, `nubelo` y `rocalin`) con `seed mod 3`.
- **E05-REQ-31 – Espera de los Huevos:** IF el dueño da «Calor» antes de que pasen `warmIntervalMinutes` desde el anterior (0 en las comunes, 240 en las raras y de amistad y 480 en la muy rara), THEN el Sistema deberá responder `state_changed` con `reason` `cooling`, con 5 toques para nacer en todas.
- **E05-REQ-32 – La rareza no cambia el cuidado:** El Sistema deberá aplicar las mismas tasas de decaimiento y los mismos umbrales a las 8 Especies.
- **E05-REQ-33 – Tabla de racha:** La integración continua deberá crear con la migración `0010_streaks.sql` la tabla `STRICT` `streaks`.
- **E05-REQ-34 (OKR-2) – Racha de cuidados:** WHEN un comando registra `care.performed` en un Día del Clan posterior a `streaks.last_day` o sin fila todavía, el Sistema deberá guardar en el mismo lote `current + 1` si `last_day` es el día anterior o 1 en otro caso, `last_day` con el día de la petición y `best = max(best, current)`.
- **E05-REQ-35 – Mismo día o anterior:** IF un comando registra `care.performed` con un Día del Clan igual o anterior a `streaks.last_day`, THEN el Sistema deberá dejar la racha sin cambios.
- **E05-REQ-36 – Día anterior en código:** El paquete `rules` deberá calcular el día anterior a partir de la cadena `YYYY-MM-DD` sin zona horaria, también en cambios de mes, de año y en `2027-03-28` y `2027-10-31`.
- **E05-REQ-37 (OKR-2) – Huevo por racha:** WHEN la racha nueva llega a 3 con `best` menor que 3 antes de ese cuidado, o llega a 7, 14, 21 o el siguiente múltiplo de 7, el Sistema deberá insertar en el lote del cuidado la concesión `streak:{memberId}:{clanDay}`.
- **E05-REQ-38 – Huevo por hito:** WHEN un Carogotchi evoluciona a adulto, el Sistema deberá insertar en el lote de `evolve` la concesión `evolve-egg:{carogotchiId}`.
- **E05-REQ-39 – Huevo pendiente:** WHEN el Sistema concede un Huevo posterior a la adopción, el Sistema deberá guardarlo con `kind` `egg`, `status` `pending`, la Especie sorteada en `content_id` y el hecho `egg.granted` (`{ speciesId, reason: "streak" | "evolve" }`, `origin` `normal`), sin que el tope de casa lo rechace ni caduque.
- **E05-REQ-40 – Huevo en la respuesta:** WHEN un comando concede un Huevo, el Sistema deberá responder con `granted`, una lista sin tope donde la web ignora un `kind` que no conoce y toma la ausencia como vacía, con `{ kind: "egg", grantId, speciesId }` después de los Objetos si los hay.
- **E05-REQ-41 – Huevos esperando:** WHEN un Miembro llama a `GET /api/carogotchis`, el Sistema deberá devolver `pendingEggs` con `{ grantId, speciesId, reason }` de cada concesión suya pendiente, con `reason` como texto abierto en el esquema.
- **E05-REQ-42 – Traer a casa:** WHEN el dueño de una concesión pendiente llama a `POST /api/eggs/{id}/claim` con `commandId` y tiene sitio, el Sistema deberá confirmar en un solo lote el Huevo en etapa `egg`, la concesión `delivered` con `carogotchi_id` y `delivered_at`, `members.version + 1`, `carogotchi.adopted` y el recibo, y responder 201.
- **E05-REQ-43 – Entrega no admitida:** IF llega `claim` sobre una concesión ya entregada o con 3 en casa, THEN el Sistema deberá responder `state_changed` con `reason` `already_claimed` o `home_full` según el caso.
- **E05-REQ-44 – Permisos de la entrega:** IF llega `egg.claim` sin sesión, con PIN temporal o sobre una concesión ajena, inexistente, que no es de Huevo o de un dueño retirado, THEN el Sistema deberá responder `unauthenticated`, `forbidden` o `not_found` respectivamente, también a los administradores.
- **E05-REQ-45 – Carreras de concesión y entrega:** IF dos peticiones compiten por la última plaza, por el mismo Huevo, por el primer cuidado del día (también el que crea la primera fila de `streaks`) o por la misma evolución, THEN el Sistema deberá confirmar un solo resultado mediante `carogotchisAtHomeBelow`, `statusIs` sobre `grants`, `versionIs` o la clave primaria de `streaks`, `versionIs` del Carogotchi y la clave única de la concesión.
- **E05-REQ-46 – Racha al reactivar:** WHEN se confirma `member.reactivate`, el Sistema deberá desplazar `streaks.last_day` en el mismo lote los Días del Clan que duró la retirada, con `versionIs` de `streaks`, sin romper ni hacer crecer la racha.
- **E05-REQ-47 – Pantalla de premio:** WHEN un comando concede un Huevo, la web deberá mostrar a pantalla completa «¡Huevo nuevo!» con el huevo, debajo «Por tu racha» o «Por crecer» según el `reason` de su Huevo pendiente sea `streak` o `evolve` (ninguna línea si no lo conoce), «Ver huevo», que lo trae a casa y lo enseña en Casa, y «Luego», que la cierra y deja el Huevo esperando.
- **E05-REQ-48 – Premio con la casa llena:** IF hay 3 en casa al mostrar el premio, THEN la web deberá mostrar, con el botón «Mis Carogotchis» en lugar de «Ver huevo», «No caben más en casa. Manda uno a descansar.» solo si se puede mandar a alguno a descansar (hay un adulto en casa y al menos dos Carogotchis en casa que no son Huevo) o, si no, «No caben más en casa. Espera a que crezcan.».
- **E05-REQ-49 – Huevos en el sheet:** WHILE hay Huevos pendientes, la web deberá listarlos en el `sheet` «Todos» bajo «Huevos esperando» con «Traer a casa», mostrando «Ya lo has traído» para `already_claimed` y el aviso de casa llena de E05-REQ-48 para `home_full`.
- **E05-REQ-50 – Pruebas de reglas y contenido:** WHEN se ejecutan las pruebas de `rules`, las pruebas de `rules` deberán cubrir los ejemplos de `pick` y `nextSeed`, los hitos de racha y el día anterior en cambios de mes, de año y de hora.
- **E05-REQ-51 – Pruebas de API de rachas:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán cubrir con `TestClock` la racha y sus Huevos en los días 3, 7 y 14, un corte sin segundo Huevo de 3 días, la reactivación, las carreras de concesión y entrega y la ruta `claim` en `all-routes.test.ts`, calculando la Especie esperada con `pick` y `nextSeed`.
- **E05-REQ-52 – Acceso al Huevo de otro:** La integración continua deberá ejecutar con la etiqueta `@ci` la prueba «traer a casa el Huevo de otro Miembro por la API responde `not_found`».
- **E05-REQ-53 – Racha sin castigo:** IF pasa un Día del Clan sin cuidados propios, THEN el Sistema deberá reiniciar la racha en el siguiente cuidado sin aviso, hecho de Actividad ni señal en rojo.
- **E05-REQ-54 – Comprobación de tres días:** WHEN la historia está desplegada en `preview`, una persona deberá comprobar que tras cuidar tres días seguidos llega un Huevo.
- **E05-REQ-80 – Orden de los sorteos:** WHEN una petición hace varios sorteos, el Sistema deberá usar la semilla y avanzarla con `nextSeed` en el orden Objeto de `careDay`, Objeto de `playDay`, Objeto de hito (`hatch` o `evolve`) y Huevo, sin avanzarla por un sorteo que no ocurre.
- **E05-REQ-81 – Sin retroactividad:** El Sistema deberá empezar las rachas en 0 al desplegar la historia, sin conceder Huevo por los adultos ni por los días de cuidado anteriores.

**Historia 5.3 – El Carodex enseña lo descubierto por mí y por mi Familia**

- **E05-REQ-55 – Especie descubierta:** El Sistema deberá considerar descubierta una Especie por un Miembro solo si tiene algún Carogotchi de ella con `hatched_at` no nulo, con `discoveredAt` igual al menor `hatched_at`, derivándolo de `carogotchis` sin tabla propia.
- **E05-REQ-56 – Aviso de Especie nueva:** WHEN el Sistema responde a `hatch`, el Sistema deberá incluir `newSpecies`, cierto si al leer no había otro Carogotchi ya nacido de esa Especie del mismo Miembro, admitiendo que sea `true` en dos eclosiones simultáneas.
- **E05-REQ-57 – Consultas del Carodex:** El Sistema deberá resolver los dos Carodex con consultas de agregados explícitos sobre `carogotchis`, buscando por `member_id` con su índice, unidas en el de Familia a los Miembros activos de la Familia del actor.
- **E05-REQ-58 – Descanso y contramétrica:** WHEN se calcula la contramétrica de enfermedad de OKR-2, el Sistema deberá excluir del denominador a los Carogotchis que descansan durante toda la semana.
- **E05-REQ-59 – Mi Carodex:** WHEN un Miembro llama a `GET /api/carodex`, el Sistema deberá responder `{ total: 8, discovered: [{ speciesId, discoveredAt, owned }], streak: { current, nextEggAt } }`, con `owned` contando los Carogotchis ya nacidos de la Especie, `current` 0 si `last_day` es anterior a ayer y `nextEggAt` 3 si `best` es menor que 3 o, si no, el siguiente múltiplo de 7 mayor que `current`.
- **E05-REQ-60 – Carodex de mi Familia:** WHEN un Miembro llama a `GET /api/carodex/family`, el Sistema deberá responder `{ total: 8, species: [{ speciesId, members: [{ id, displayName, avatarId }] }] }` con solo los Miembros activos de su Familia, ordenados por nombre y sin las Especies que nadie tiene.
- **E05-REQ-61 – Permisos del Carodex:** IF llega `carodex.readMine` o `carodex.readFamily` sin sesión o con PIN temporal, THEN el Sistema deberá responder `unauthenticated` o `forbidden` respectivamente, sin ofrecer ninguna ruta al Carodex de otra Familia.
- **E05-REQ-62 (OKR-4) – Origen de la eclosión:** WHEN un Carogotchi eclosiona, el Sistema deberá registrar `carogotchi.hatched` con el `origin` de su Especie en el catálogo.
- **E05-REQ-63 (OKR-4) – Huevos de amistad en métricas:** WHEN se llama a `GET /api/admin/metrics`, el Sistema deberá devolver `okr4.friendshipEggsHatched` con las eclosiones de `origin` `friendship` hasta el final de la semana pedida o de la semana 8, lo que ocurra antes.
- **E05-REQ-64 – Pestaña Carodex:** WHEN el Miembro abre la pestaña Carodex, la web deberá mostrar los segmentos «Mío» y «Familia» con 8 fichas en el orden del contenido.
- **E05-REQ-65 – Cabecera de Mío:** WHILE se ve «Mío», la web deberá mostrar «{n} de 8», «Días seguidos: {n}» y «Huevo nuevo a los {n}», sin rojo ni cuenta atrás.
- **E05-REQ-66 – Ficha descubierta:** WHILE una Especie está descubierta, la web deberá mostrar su ficha con el sprite ×3, el nombre y la rareza en estrellas o corazones con la palabra «Común», «Rara», «Muy rara» o «De amistad».
- **E05-REQ-67 – Ficha por descubrir:** WHILE una Especie está por descubrir, la web deberá mostrar la silueta `ink`, «?» y la rareza, con «Nace de una amistad» en las de amistad.
- **E05-REQ-68 – Vista de Familia:** WHILE se ve «Familia», la web deberá mostrar las 8 fichas con los avatares de quienes tienen cada Especie y el contador de la Familia.
- **E05-REQ-69 – Ficha de Especie:** WHEN el Miembro toca una ficha descubierta, la web deberá mostrar el sprite del huevo, la cría y el adulto, el nombre, la rareza, «Tienes {n}» (en «Familia», si el Miembro no la tiene, «Aún no la has descubierto» en su lugar) y, en «Familia», quién la tiene.
- **E05-REQ-70 – Tocar una por descubrir:** WHEN el Miembro toca en «Mío» una ficha por descubrir, la web deberá mostrar «Aún no la has descubierto».
- **E05-REQ-71 – Nueva especie:** WHEN el Miembro pone nombre tras una eclosión con `newSpecies`, la web deberá mostrar «¡Nueva especie!» con «Ver en el Carodex» y «¡Vale!».
- **E05-REQ-72 – Accesibilidad del Carodex:** La web deberá ofrecer cada ficha como un botón con nombre como «Musguín, común, descubierta» o «Por descubrir, rara», los segmentos como pestañas con flechas y los contadores en Atkinson Hyperlegible negrita.
- **E05-REQ-73 – Arte mientras falta E03:** IF una Especie no tiene todavía su hoja de sprites, THEN la web deberá pintarla con la hoja de reserva o el arte provisional.
- **E05-REQ-74 – Retirados fuera de la Familia:** WHILE un Miembro está retirado, el Sistema deberá excluirlo de `GET /api/carodex/family` sin borrar sus Carogotchis, de modo que al reactivarse vuelva a aparecer.
- **E05-REQ-75 – Pruebas de API del Carodex:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán cubrir la política de las dos rutas y su entrada en `all-routes.test.ts`, `discoveredAt` y `owned`, la exclusión de retirados, `okr4` y la contramétrica con descansos.
- **E05-REQ-76 – Recorrido de la racha al Carodex:** La integración continua deberá ejecutar con la etiqueta `@ci` la prueba «una racha concede un Huevo, eclosiona y su Especie aparece en el Carodex y en la vista de Familia».

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Cada Miembro reúne varios Carogotchis y elige cuáles están en casa | E05-REQ-01, E05-REQ-02, E05-REQ-03, E05-REQ-04, E05-REQ-05, E05-REQ-06, E05-REQ-07, E05-REQ-08, E05-REQ-09, E05-REQ-10, E05-REQ-11, E05-REQ-12, E05-REQ-13, E05-REQ-14, E05-REQ-15, E05-REQ-16, E05-REQ-17, E05-REQ-18, E05-REQ-19, E05-REQ-20, E05-REQ-21, E05-REQ-22, E05-REQ-23, E05-REQ-24, E05-REQ-77, E05-REQ-78, E05-REQ-79 | INV-1, INV-5, INV-7, INV-9, INV-10 |  |
| **S2** | Las rachas y los hitos conceden Huevos nuevos | E05-REQ-25, E05-REQ-26, E05-REQ-27, E05-REQ-28, E05-REQ-29, E05-REQ-30, E05-REQ-31, E05-REQ-32, E05-REQ-33, E05-REQ-34, E05-REQ-35, E05-REQ-36, E05-REQ-37, E05-REQ-38, E05-REQ-39, E05-REQ-40, E05-REQ-41, E05-REQ-42, E05-REQ-43, E05-REQ-44, E05-REQ-45, E05-REQ-46, E05-REQ-47, E05-REQ-48, E05-REQ-49, E05-REQ-50, E05-REQ-51, E05-REQ-52, E05-REQ-53, E05-REQ-54, E05-REQ-80, E05-REQ-81 | INV-1, INV-3, INV-5, INV-7, INV-10 | OKR-2 |
| **S3** | El Carodex enseña lo descubierto por mí y por mi Familia | E05-REQ-55, E05-REQ-56, E05-REQ-57, E05-REQ-58, E05-REQ-59, E05-REQ-60, E05-REQ-61, E05-REQ-62, E05-REQ-63, E05-REQ-64, E05-REQ-65, E05-REQ-66, E05-REQ-67, E05-REQ-68, E05-REQ-69, E05-REQ-70, E05-REQ-71, E05-REQ-72, E05-REQ-73, E05-REQ-74, E05-REQ-75, E05-REQ-76 | INV-1, INV-7, INV-10 | OKR-4 |

## Done when

- Una racha concede un Huevo y su Especie aparece en el Carodex y en la vista de Familia al eclosionar (comprobación del PRD), en la prueba `@ci` del recorrido completo.
- Con 10 peticiones a la vez y una sola plaza, exactamente 1 Carogotchi vuelve a casa y el que descansó 10 días conserva el estado que tenía (INV-9).
- Ni dos descansos a la vez dejan la casa de un Miembro sin un Carogotchi que no sea Huevo.
- Las pruebas de API demuestran que nadie trae a casa el Huevo de otro Miembro ni ve a un Carogotchi ajeno que descansa (INV-1, INV-7).
- El Carodex de Familia excluye a los Miembros retirados y `okr4.friendshipEggsHatched` aparece en las métricas del Administrador del Clan.
- Una persona ha comprobado en `preview` que tres días seguidos de cuidados traen un Huevo.
- Mueve OKR-2 y OKR-4; la banda se lee en las semanas 5 a 8. Banda objetivo: Good; mínimo aceptable: Passable.

## Plan de oleadas

Análisis de la fase 2 de `docs/process/epic-loop.md`, 2026-12-27. El orden y las dependencias mandan en `tickets/tickets.toml`; esta sección añade propiedad de archivos, pistas y pasos de persona.

### Grafo y orden

```mermaid
flowchart LR
  E24["2.4 Crecer y nombre (E02)"] --> S1["5.1 Casa y descanso"]
  E25["2.5 Retirada (E02)"] --> S1
  S1 --> S2["5.2 Rachas y Huevos"] --> S3["5.3 Carodex"]
  E26["2.6 Métricas (E02)"] --> S3
```

Sin ciclos. La cadena es 5.1 → 5.2 → 5.3: la 5.2 necesita el tope y el `sheet` «Todos» y la 5.3 el catálogo y la racha. La 2.4 aporta `evolve` y el `sheet`; la 2.5, los lotes de reactivación que amplían 5.1 y 5.2; la 2.6, las métricas que amplía 5.3.

### Historias de contrato

- **5.1** fija `resting`, `homeMax`, los motivos `not_adult`, `resting`, `last_at_home`, `not_resting` y `home_full`, `CareState.restedAt` y las guardas `carogotchisAtHomeBelow` y `nonEggAtHomeAtLeast`.
- **5.2** fija el esquema de Especie con `rarity` y `drawWeight`, `pick` y `nextSeed`, `packages/contracts/src/collection.ts`, `pendingEggs`, `granted` de huevo y `already_claimed`.

### Cómo trabajan las dos pistas

Valen las reglas de «Cómo trabajan las dos pistas» de `epic-entrar-en-el-clan` y lo que añade `epic-cuidar-un-carogotchi` sobre `rules` y `content`. Además:

- El paso 0 de 5.1 añade la carpeta `collection` a `apps/api/vitest.config.ts` y fija la migración de descanso, los esquemas y las dos rutas con su `action`, que añade también a la lista `CALLS` de `all-routes.test.ts` (igual que los pasos 0 de 5.2 y 5.3).
- El paso 0 de 5.2 fija el esquema de contenido, la migración de racha y la ruta `egg.claim`; el de 5.3, las dos rutas de `carodex`, `newSpecies` y `okr4`.

### Oleadas

| Oleada | Historia | Tras | Riesgo |
| --- | --- | --- | --- |
| 1 | 5.1 Cada Miembro reúne varios Carogotchis y elige cuáles están en casa | 2.4, 2.5 | Alto: congelación y tope con concurrencia |
| 2 | 5.2 Las rachas y los hitos conceden Huevos nuevos | 5.1 | Medio |
| 3 | 5.3 El Carodex enseña lo descubierto por mí y por mi Familia | 5.2, 2.6 | Medio |

La 5.1 se implementa en Opus (fase 3 del loop) con revisión del diff del tope, de las dos guardas, de `rebase` y de la visibilidad.

### Archivos y contratos por historia

| Historia | Carpetas y archivos que crea (C) o amplía (A) | Contratos que crea | Contratos que consume |
| --- | --- | --- | --- |
| 5.1 | C: `apps/api/test/collection`. A: `migrations` (0009), `features/care`, `features/clan` (lote de reactivación), `store` (guardas), `http`, `packages/rules/src/care.ts`, `packages/content/src/clan.json` (`homeMax`), `contracts/src/carogotchi.ts`, `apps/web/src/features/home`, `shell.tsx` | Rutas `carogotchi.rest` y `carogotchi.comeHome`, `resting`, `homeMax`, `restedAt`, `carogotchisAtHomeBelow`, `nonEggAtHomeAtLeast` | `advance`, `rebase`, `memberActive`, `versionIs`, el `sheet` de 2.4 y los lotes de 2.5 |
| 5.2 | C: `apps/api/src/features/collection`, `contracts/src/collection.ts`, `packages/content/src/species/` (7 Especies nuevas), pantalla de premio, `pick.ts` si aún no existe. A: `migrations` (0010), `species-schema.ts`, `clan.json`, `features/{care,grants,clan}`, `store` (`statusIs` sobre `grants`), `features/home` | Ruta `egg.claim`, `pick`, `nextSeed`, `pendingEggs`, `granted` de huevo, `streakEggDays` | 5.1, `grants`, `newFact`, `clanDay` |
| 5.3 | C: `apps/web/src/features/carodex`. A: `features/{collection,care,metrics}`, `contracts/src/{collection,carogotchi,metrics}.ts`, `policy.ts`, `http`, `shell.tsx`, `styles.css` | Rutas `carodex.readMine` y `carodex.readFamily`, `newSpecies`, `okr4` | 5.2, `metrics.read` de 2.6, visibilidad de `clan` |

Migraciones: `0009_carogotchi_rest.sql` (5.1), `0010_streaks.sql` (5.2); la 5.3 no añade ninguna. Los números son orientativos: una prueba existente (`apps/api/test/node/sql-and-migrations.test.ts`) exige numeración sin huecos, así que cada migración toma el siguiente número libre al fusionarse y quien fusiona segundo renumera (AD-19).

### Dónde viven los tests de aceptación

| Historia | Vitest (pista de tests) | Playwright (pista de tests) | Pista de implementación |
| --- | --- | --- | --- |
| 5.1 | `apps/api/test/collection/**` y `packages/rules/test/**` | `e2e/specs/collection.spec.ts` | Archivos de la fila 5.1 y sus `*.unit.test.ts` |
| 5.2 | `apps/api/test/collection/**` y `packages/rules/test/**` | `e2e/specs/collection.spec.ts` | Archivos de la fila 5.2 y sus `*.unit.test.ts` |
| 5.3 | `apps/api/test/collection/**` | `e2e/specs/carodex.spec.ts` | Archivos de la fila 5.3 |

No hay control de reloj en el navegador: los estados se siembran en D1. `@ci` marca tres pruebas: el recorrido de la racha al Carodex y a la vista de Familia (5.3), mandar a descansar y traer a casa (5.1) y el `not_found` al traer el Huevo de otro Miembro (5.2).

### Pasos de persona y verificación local

| Historia | Solo una persona | Un agente construye y verifica en local |
| --- | --- | --- |
| 5.1 | Ninguno | Todo, con D1 local y `TestClock` |
| 5.2 | Cuidar tres días seguidos en `preview` y ver llegar el Huevo | Todo lo demás, con rachas sembradas |
| 5.3 | Ninguno | Todo, con datos sembrados |

### Qué puede ir en paralelo y dónde choca

- **Dentro de la épica:** nada; la cadena es 5.1 → 5.2 → 5.3.
- **Con E03 y E04:** E05 puede ir a la vez. Sin E03, las Especies usan la hoja de reserva o el arte provisional; con E04, sus Objetos y los Huevos conviven en el mismo lote y en `granted`.
- **Con E04 y E06:** chocan los manejadores de `carogotchi.care`, `hatch` y `evolve` y `packages/contracts/src/carogotchi.ts`.
- **Archivos de choque:** `packages/rules/src/care.ts` (`CareState`, `rebase`), el lote de reactivación de `features/clan`, las guardas del `store`, `shell.tsx`, Casa (`apps/web/src/features/home`), `packages/content/src/clan.json` y `species/`.
- **Migraciones:** 0009 y 0010 son números orientativos; quien fusiona segundo renumera.

## Boundaries

- Non-goal: concesión de huevos de amistad (Trenzo y Farolete); owner: epic-amistad-entre-carogotchis.
- Non-goal: sprites, animación e iconos de pestaña definitivos; owner: epic-escena-pixel-art.
- Non-goal: Objetos y Mochila; owner: epic-objetos-y-mochila.
- Non-goal: visitas, Ayuda y «Necesitan ayuda»; owner: epic-visitar-y-ayudar.
- Non-goal: Muro, «Mientras no estabas» y ranking; owner: epic-vida-del-clan.
- Non-goal: comprar Huevos, Carodex de otra Familia, tasas por rareza y perdonar días de racha.
- Touch point: `advance`, `rebase`, `grants`, `activity`, eclosión, evolución, `metrics` y los lotes de retirada y reactivación; owner: epic-cuidar-un-carogotchi.
- Touch point: política y lotes de Miembros; owner: epic-entrar-en-el-clan.

## References

- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Epic map, E05
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/carodex.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-2, AD-3, AD-5, AD-7, AD-9, AD-10, AD-20 y AD-22; módulos `care`, `collection`, `grants`, `metrics` y `rules`)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md (AD-70 a AD-78)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/contract.yaml

## Notes

- Decision: 2026-12-26 – guardado del PRD para esta épica: Varias Especies con niveles de rareza.
- Decision: 2026-12-26 – guardado del PRD para esta épica: Los Huevos llegan por rachas e hitos de cuidado y por la interacción social.
- Decision: 2026-12-26 – guardado del PRD para esta épica: Un Miembro puede tener varios Carogotchis.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: OQ-7 queda cerrada con D-E05-01 (3 en casa y el resto descansa), que cierra también UXQ-7.
- Decision: 2026-12-26 – AD-20: E05 añade el desplazamiento de la racha al lote de reactivación y excluye a los retirados del Carodex de Familia; los Huevos pendientes esperan.
- Waits on epic-cuidar-un-carogotchi because: ciclo de vida de E02.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E05-01, tres en casa, el resto descansa (cierra OQ-7): un Miembro puede tener todos los Carogotchis que consiga, pero solo 3 «en casa» a la vez (Huevos incluidos). Los de casa decaen y se cuidan; los demás «descansan»: quedan congelados (ni decaen ni crecen), no se cuidan y nadie los visita. El dueño decide quién descansa y quién vuelve, con los límites de D-E05-11.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E05-02, de dónde salen los Huevos nuevos: el de 3 días seguidos una sola vez por Miembro, después uno cada vez que la racha llega a 7, 14, 21 y siguientes y uno por cada Carogotchi que se hace adulto. Los huevos de amistad son de E07.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E05-03, racha sin castigo: un Día del Clan con al menos un cuidado propio suma; un día sin cuidados la deja en cero en silencio, sin rojo ni aviso.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E05-04, qué Especie trae un Huevo: sorteo con la semilla de la petición entre las Especies de origen normal no retiradas, con pesos por rareza: cada común 24, cada rara 11 y la muy rara 6 (72 %, 22 % y 6 %). Se admiten repetidas.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E05-05, rareza: solo cambia la probabilidad, el aspecto y la espera del Huevo; todas las Especies decaen igual.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E05-06, espera de los Huevos: 5 toques de «Calor» para todos; entre toque y toque, nada en las comunes, 4 horas en las raras y las de amistad y 8 horas en la muy rara.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E05-07, los Huevos nuevos esperan a que haya sitio: toda concesión posterior a la adopción queda «esperando» y el dueño la trae a casa con un toque cuando tiene sitio. No caducan.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E05-08, el primer Huevo, entre las comunes (cambia D-E02-08): el primer Huevo se sortea entre Musguín, Nubelo y Rocalín en lugar de ser siempre Musguín.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E05-09, Carodex: una Especie se descubre al eclosionar; el contador es «n de 8» (con las dos de amistad); la vista de Familia enseña qué Miembros activos de mi Familia tienen cada Especie y no hay vista del Carodex de otra Familia.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E05-10, la racha se ve en el Carodex: la cabecera de «Mío» muestra «Días seguidos: 2» y «Huevo nuevo a los 3», nunca en rojo ni con cuenta atrás.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: R-E05-01, carga para niños: el tope de 3 en casa es la opción conservadora frente a más mascotas activas; si el responsable de producto lo sube, hay que revisar el ritmo de E02.
- Decision: 2026-12-27 – Decidido por el orquestador; pendiente de revisión del responsable de producto: D-E05-11, descansar no es una pausa gratis: solo descansan los adultos y siempre queda en casa al menos un Carogotchi que no sea Huevo.
- Assumption: los Carogotchis que ya eran adultos antes de desplegar la 5.2 no conceden el Huevo por hito y la racha empieza en 0.
- Assumption: el dueño puede cambiar el nombre de un Carogotchi que descansa; para los demás, administradores incluidos, no se ve.
- Assumption: el estado y el cuerpo de éxito de las rutas nuevas los fija `contract.yaml`.
- Decision: 2026-12-28 – Decidido por el orquestador; pendiente de revisión del responsable de producto: todo comando de juego nuevo debe exigir en su lote `memberActive` del dueño de cada Carogotchi que escribe: `versionIs` del Carogotchi solo no basta, porque una retirada en el tercer intento no los toca (D-E02-27, AD-47 de E02). El lote de retirada y reactivación crece con el número de Carogotchis (como mucho 7 + 4N y 9 + 4N sentencias): se estima un límite seguro de 200 por Miembro, sin medir en un D1 desplegado, y un lote demasiado grande haría imposible retirar a un Miembro. Una Especie que el contenido no conozca hace que Casa, «Sus Carogotchis» y las métricas respondan `internal`.
