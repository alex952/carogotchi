---
id: 1
type: story
title: "Cada Miembro ve el Clan y visita a los Carogotchis de otros"
parent: epic-visitar-y-ayudar
covers: ["E06-REQ-01", "E06-REQ-02", "E06-REQ-03", "E06-REQ-04", "E06-REQ-05", "E06-REQ-06", "E06-REQ-07", "E06-REQ-08", "E06-REQ-09", "E06-REQ-10", "E06-REQ-11", "E06-REQ-12", "E06-REQ-13", "E06-REQ-14", "E06-REQ-15", "E06-REQ-16", "E06-REQ-17", "E06-REQ-18", "E06-REQ-19", "E06-REQ-20", "E06-REQ-21", "E06-REQ-22", "E06-REQ-23", "E06-REQ-24", "E06-REQ-25", "E06-REQ-26", "E06-REQ-89", "E06-REQ-90"]
okrs: []
invariants: [INV-1, INV-4, INV-7, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/visita.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md", "_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md"]
after: ["2.5", "4.1"]
refined: true
hitl: false
risk: high
---

# Cada Miembro ve el Clan y visita a los Carogotchis de otros

## Description

Cada Miembro abre la pestaña Clan, ve quién está enfermo o triste, recorre las Familias y visita el Carogotchi de otro en solo lectura, con sus usos de Interacciones de hoy. La visita queda anotada una vez al día.

**Riesgo alto:** es la primera lectura de todas las Familias, lleva la migración de la épica y anota visitas con un tope que tiene que ser exacto.

## Requirements

- **E06-REQ-01 – Leer el Clan:** WHEN un Miembro con sesión pide `GET /api/clan`, el Sistema deberá responder 200 con `serverNow`, `memberId` (el de la sesión), `needHelp` y `families`, sin guardar nada.
- **E06-REQ-02 – Familias y Miembros:** El Sistema deberá devolver en `families` la Familia propia primero (`own` verdadero) y las demás por nombre, también las que no tienen Carogotchis, cada una con `id`, `name` y sus Miembros activos por nombre (`id`, `displayName`, `avatarId`, `carogotchis`).
- **E06-REQ-03 – Carogotchis en la lista:** El Sistema deberá devolver de cada Carogotchi de casa un `Mini` con solo `id`, `speciesId`, `stage`, `name`, `wellbeing`, `asleep` y `version`, en un orden estable entre lecturas y con un máximo de 500 Carogotchis por respuesta.
- **E06-REQ-04 – Quién necesita ayuda:** El Sistema deberá incluir en `needHelp` los Carogotchis visibles de otros Miembros que estén `sick` o `sad` tras `advance`, cada uno como `{ carogotchi, owner: { id, displayName, avatarId, familyId } }`, con los enfermos primero, dentro de cada grupo por nombre del Carogotchi y 20 como mucho.
- **E06-REQ-05 – Transiciones aún sin guardar:** WHEN un Carogotchi ha pasado a `sad` o `sick` por el tiempo sin que nadie haya guardado esa transición, el Sistema deberá mostrarlo con ese estado aplicando `advance` en memoria, sin escribir nada.
- **E06-REQ-06 – Retirados y descansando:** El Sistema deberá excluir de `GET /api/clan` a los Miembros retirados, sus Carogotchis y los Carogotchis que descansan, con una consulta que parte de los Miembros activos, une solo sus Carogotchis de casa y no lee los que descansan.
- **E06-REQ-07 – Ver un Carogotchi ajeno:** WHEN un Miembro pide `GET /api/carogotchis/{id}` de otro, el Sistema deberá responder `serverNow`, `memberId` (el de la sesión), `carogotchi` (la vista sin `actions`), `owner` (`id`, `displayName`, `avatarId`, `family` con `id` y `name`) e `interactions`, sin guardar nada.
- **E06-REQ-08 – Usos de hoy:** El Sistema deberá devolver en `interactions` los `used` y `max` de `help`, `gift` y `emote` del Miembro que mira en el Día del Clan del `now` de la petición y en `help.kinds` el valor `ok` o el motivo de rechazo de `feed`, `clean` y `cheer` que dé `availableHelps` de `rules`.
- **E06-REQ-09 – Límites como contenido:** El paquete `content` deberá declarar en `limits.json` los Límites diarios `help` 3, `gift` 1 y `emote` 5 y el tope `visit` 20, que no se expone en `interactions`, validados contra su esquema.
- **E06-REQ-10 – Mirar uno propio:** WHEN un Miembro pide `GET /api/carogotchis/{id}` de un Carogotchi propio, el Sistema deberá responder 200 con `interactions` a `null`.
- **E06-REQ-11 – Acceso a la lectura y a la visita:** IF `GET /api/clan`, `GET /api/carogotchis/{id}` o `POST /api/carogotchis/{id}/visit` llega sin sesión, THEN el Sistema deberá responder `unauthenticated`.
- **E06-REQ-12 – PIN temporal:** IF un Miembro con PIN temporal pide cualquiera de las tres rutas de lectura o visita, THEN el Sistema deberá responder `forbidden`.
- **E06-REQ-13 – Carogotchi que no se ve:** IF el Carogotchi pedido o visitado no existe, es de un Miembro retirado o es ajeno y descansa, THEN el Sistema deberá responder `not_found`, también a los administradores.
- **E06-REQ-14 – Anotar la visita:** WHEN un Miembro envía `POST /api/carogotchis/{id}/visit` con `{}` sobre un Carogotchi ajeno visible por primera vez en el Día del Clan y por debajo del tope de visitas, el Sistema deberá responder 200 `{}` y guardar en un mismo lote la fila de `visits` (con `visited_at`), el uso `visit` y el hecho `visit.made` con `payload` `{}`, autor, dueño, sus dos Familias y el Carogotchi.
- **E06-REQ-15 – Una visita al día:** WHEN se repite la visita del mismo Miembro al mismo Carogotchi en el mismo Día del Clan, también con dos peticiones a la vez, el Sistema deberá responder 200 sin añadir otro `visit.made` ni otro uso, sin recibo y sin contar para los Límites de Interacción.
- **E06-REQ-16 – Visitarse a uno mismo:** IF un Miembro envía la visita sobre un Carogotchi propio, THEN el Sistema deberá responder `forbidden`, con cualquier rol.
- **E06-REQ-17 – Tabla de visitas:** El Sistema deberá crear con la migración `0012_social.sql` la tabla `visits` con clave primaria `(visitor_member_id, carogotchi_id, clan_day)` y `visited_at INTEGER NOT NULL` y la columna `carogotchis.sick_help_count`, un entero de 0 o más con 0 por defecto, sin alterar las filas existentes.
- **E06-REQ-18 – Pestaña Clan:** La web deberá mostrar «Clan» como tercera pestaña, con la franja «Necesitan ayuda» (miniatura al doble con insignia, nombre del Carogotchi y «de {dueño}») y debajo las Familias.
- **E06-REQ-19 – Todos bien:** IF `needHelp` llega vacío, THEN la web deberá mostrar «¡Todos están bien!» en la franja.
- **E06-REQ-20 – Desplegar Familias:** La web deberá mostrar la Familia propia primero y desplegada, desplegar cada Familia a sus Miembros y cada Miembro a sus Carogotchis y enseñar en una Familia sin mascotas sus avatares con «Aún sin Carogotchi».
- **E06-REQ-21 – Abrir una mascota:** WHEN alguien toca un Carogotchi, la web deberá abrir la Visita si es ajeno, enviando la visita, o ir a Casa si es propio.
- **E06-REQ-22 – Pantalla de Visita:** La web deberá mostrar en la Visita «Atrás», el avatar del dueño, el nombre del Carogotchi (o «Huevo» si no lo tiene), «de {dueño} – {Familia}», la pantalla de la mascota en la carcasa y ninguna tecla de cuidado.
- **E06-REQ-23 – Cuadritos de la Visita:** La web deberá mostrar en la Visita la sección «Ayudar» con «Ayudas de hoy» y las filas «Regalo» y «Emote», cada una con sus cuadritos, tantos llenos como usos quedan (en un Huevo solo la fila «Emote»).
- **E06-REQ-24 – Visita para el lector de pantalla:** La web deberá describir la pantalla de la mascota con su nombre, etapa, dueño y estado, por ejemplo «{nombre}, cría de {dueño}, está malito».
- **E06-REQ-25 – Refresco de Clan y Visita:** WHEN Clan o Visita recuperan el foco o pasan 60 segundos con la pestaña visible, la web deberá volver a leer con `X-Refresh: auto`.
- **E06-REQ-26 – Mascota que ya no está:** IF la Visita recibe `not_found`, THEN la web deberá volver a la pestaña Clan, leerla de nuevo y mostrar «Ya no está».
- **E06-REQ-89 – Tope de visitas:** IF el Miembro ya tiene 20 visitas anotadas en el Día del Clan (`daily_usage` con `usage_type` `visit`, comprobado en el lote con la guarda `usageBelow`), THEN el Sistema deberá responder 200 `{}` a una visita nueva sin guardar nada ni avisar de ello.
- **E06-REQ-90 – Limpieza de visitas:** El Sistema deberá declarar en el archivo SQL de limpieza semanal o, si la historia 1.6 de E01 aún no lo ha creado, en el arch-epic de E06 la sentencia `DELETE FROM visits WHERE visited_at <= :now - 604800000;`, en la que el flujo solo sustituye `:now`.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-4` (Sin texto libre entre Miembros), `INV-7` (Cada uno cuida lo suyo), `INV-10` (Estado compartido único)
- Must not change: El estado de los Carogotchis (todo es lectura salvo `visits` y `visit.made`), las teclas de Casa y `Me`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E06-REQ-01, 02, 03, 06 | Clan con dos Familias, un retirado y un Carogotchi que descansa | Familia propia primero, `Mini` de siete campos (con `version`), sin el retirado ni el que descansa y D1 sin cambios | Pruebas de API |
| E06-REQ-04, 05 | 21 Carogotchis ajenos tristes o enfermos, uno cuya transición nadie ha guardado. Además, uno propio enfermo | 20 como mucho, enfermos primero, incluye el pendiente, sin el propio y sin hechos nuevos | Pruebas de API con `TestClock` |
| E06-REQ-07, 08, 09, 10 | Visitar uno ajeno sin usos gastados y pedir uno propio | Vista sin `actions`, `0/3`, `0/1` y `0/5` con los tres `kinds`; en el propio `interactions` `null` | Pruebas de API y prueba del esquema de contenido |
| E06-REQ-11, 12, 13, 16 | Las tres rutas sin sesión, con PIN temporal, sobre un retirado, uno que descansa y la visita sobre uno propio con cualquier rol | `unauthenticated`, `forbidden`, `not_found`, `not_found` y `forbidden` | Pruebas de API |
| E06-REQ-14, 15, 17 | Dos visitas seguidas y dos a la vez el mismo día y otra al día siguiente | 200 `{}` siempre, un `visit.made` y un uso `visit` por día, ningún recibo y la tabla `visits` con su clave y `visited_at` | Pruebas de API y prueba de migraciones |
| E06-REQ-18, 19, 20, 21 | Pestaña Clan con y sin necesitados y una Familia sin mascotas | Franja o «¡Todos están bien!», «Aún sin Carogotchi», tocar ajeno abre la Visita y propio va a Casa | Playwright (`e2e/specs/clan.spec.ts`), sin `@ci` |
| E06-REQ-22, 23, 24 | Visita de una cría enferma y de un Huevo | Cabecera completa, «Huevo» sin nombre, 3, 1 y 5 cuadritos llenos, ninguna tecla de cuidado y «…, cría de …, está malito» | Playwright y revisión |
| E06-REQ-25, 26 | Volver a la pestaña, esperar 60 s y retirar al dueño con la Visita abierta | Relee con `X-Refresh: auto` y vuelve a Clan | Playwright |
| E06-REQ-89, 90 | Con 19 visitas anotadas, dos a la vez a Carogotchis distintos; la sentencia de limpieza con filas de 6 y 8 días | 200 las dos, 20 usos y una sola fila nueva; solo se borra la de 8 días | Pruebas de API con el `Store` que intercala |

Verify: En local, un Miembro abre Clan, ve en «Necesitan ayuda» un enfermo de otra Familia, lo visita y en D1 queda una fila en `visits` y un solo `visit.made` aunque vuelva a entrar.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/epic-visitar-y-ayudar.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/visita.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-3 a AD-6, AD-8, AD-9, AD-11, AD-20 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md (AD-90 a AD-99)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/contract.yaml
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md (AD-41 y AD-42)

## Notes

- Orden de construcción: primera historia; bloquea a la 6.2. Espera a la 2.5 de E02 y a la 4.1.
- Dentro de la épica no va en paralelo con nada.
- El paso 0 añade la carpeta `social` a `apps/api/vitest.config.ts`, fija la migración, `clan-view.ts`, `interactions.ts` y las rutas con su `action`.
- Para E08: `listClanCarogotchis` (D-E06-18) devuelve `{ ownerId, mini, pendingTransitions }` y `social` exporta `needHelp({ store, now }, reader)`.
- La migración `0012_social.sql` lleva `visits` (con `visited_at`) y `sick_help_count` (que usa la 6.2) y `availableHelps` nace aquí en `packages/rules/src/care.ts`. Una prueba exige numeración sin huecos y quien fusiona segundo renumera (AD-19).
- Choca con otras épicas en `apps/api/src/http/policy.ts`, la tabla de rutas, `apps/web/src/features/entry/entry.tsx`, `styles.css` y `e2e/support/labels.ts`.
- Pasos de persona: ninguno.
- Comprobación adicional (riesgo alto): revisar las carreras 10, 17 y 19 del arch-epic y quién ve a quién antes de fusionar.
- Decisiones de la construcción: D-E06-12 a D-E06-52 y D-E06-95, en la épica.
