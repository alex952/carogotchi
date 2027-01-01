---
type: initiative
title: "Caromagotchi"
okrs: [OKR-1, OKR-2, OKR-3, OKR-4, OKR-5]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/ux-system-caromagotchi.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md"]
companions: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/ux-system-caromagotchi.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md"]
after: []
risk: high
---

# Caromagotchi

## Description

Caromagotchi es un juego web privado de mascotas virtuales para un clan familiar, con criaturas, nombres y arte originales. Al completarse, cada Miembro adopta, cuida y colecciona Carogotchis, y los de familias distintas se visitan, se ayudan y se hacen amigos. El porqué, los usuarios y los recorridos están en el PRD (ver References).

## Outcome

Las familias del clan, de 20 a 40 personas, tienen un motivo pequeño y frecuente para relacionarse entre casas, medido en las semanas 5–8 tras abrir el juego: al menos 60 % de Familias activas (OKR-1) con un coste mensual de 5 € como máximo (OKR-5).

## OKRs

Ventana de lectura: semanas 5–8 tras abrir el juego a todas las familias; los niveles semanales son la media de esas cuatro semanas (A-3). OKR-5 se comprueba antes de abrir el juego. SI OKR-1, OKR-2, OKR-3 u OKR-4 queda por debajo de Passable, ENTONCES no se empieza ninguna épica posterior al MVP hasta revisar el bucle de juego (A-4).

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Children |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | **Familias activas:** % de Familias con al menos un Miembro que cuida o interactúa en la semana | 0 | 60 % | 80 % | 100 % | Consulta semanal del registro de Actividad por Familia | E01, E02, E08, E12 |
| OKR-2 | **Constancia de cuidado:** % de Miembros que cuidan un Carogotchi al menos 3 días por semana | 0 | 30 % | 50 % | 70 % | Consulta semanal: Días del Clan distintos con cuidado, por Miembro | E02, E03, E04, E05, E09 |
| OKR-3 | **Interacciones entre familias:** Ayudas, Regalos y Citas entre Familias distintas, por Miembro y semana | 0 | 0,5 (15 en total con 30 Miembros) | 1 (30) | 2 (60) | Consulta semanal de Interacciones cuyo autor y dueño son de Familias distintas. Los Emotes no cuentan | E04, E06, E07, E08, E10 |
| OKR-4 | **Huevos de amistad:** Huevos de amistad eclosionados en total hasta el final de la semana 8 | 0 | 3 | 8 | 15 | Recuento de eclosiones con origen «amistad» en el registro de Actividad | E05, E07 |
| OKR-5 | **Coste de funcionamiento:** coste mensual total de alojamiento y servicios | 0 | ≤ 5 € | ≤ 1 € | 0 € | Factura mensual del proveedor, leída por el Administrador del Clan | E01, E11 |

Instrumentación: OKR-1 a OKR-4 son consultas con nombre del módulo `metrics` sobre Actividad (AD-8), que crea E02 y amplían E05, E06 y E07. OKR-5 es la factura del proveedor.

Contramétricas:

| Vigila a | Señal de alarma |
| --- | --- |
| Familias activas | Más de la mitad de las Familias activas lo son por un único Miembro |
| Constancia de cuidado | Más del 20 % de los Carogotchis pasan más de 3 días seguidos enfermos |
| Interacciones entre familias | Un solo Miembro genera más del 40 % de las Interacciones |
| Huevos de amistad | Más de la mitad de los huevos proceden de la misma pareja de Familias |
| Coste de funcionamiento | El juego no está disponible más de un día completo en un mes |

## Capabilities

| ID | Capability / Workstream | Owning Children | OKRs Moved |
| --- | --- | --- | --- |
| CAP-1 | **Acceso y roles:** Clan, Familias, Miembros, códigos y PIN | E01, E11, E12 | OKR-1 |
| CAP-2 | **Cuidado y ciclo de vida:** estadísticas, acciones, etapas y recuperación | E02 | OKR-1, OKR-2 |
| CAP-3 | **Escena pixel art:** sprites, estados y animaciones | E03 | OKR-2 |
| CAP-4 | **Colección y huevos:** Especies, rareza, Carodex y origen de los Huevos | E05, E07 | OKR-2, OKR-4 |
| CAP-5 | **Interacción social y amistad:** Visitas, Ayudas, Regalos, Citas, Emotes y Amistad | E06, E07 | OKR-3, OKR-4 |
| CAP-6 | **Vida del clan:** Muro y ranking | E08 | OKR-1, OKR-3 |
| CAP-7 | **Objetos y economía:** ganar, guardar y usar Objetos | E04 | OKR-2, OKR-3 |
| CAP-8 | **Plataforma web:** base web para móvil (MVP) e instalación (posterior) | E01, E09, E11 | OKR-2, OKR-5 |
| CAP-9 | **Tiempo real:** presencia y Citas en directo (posterior) | E10 | OKR-3 |

## Invariants

- **INV-1 – Acceso solo del clan:** SI una petición no pertenece a la sesión de un Miembro, ENTONCES el Sistema deberá denegar el acceso a los datos del Clan. Única excepción: tras presentar un Código de Familia válido, se ven los nombres y avatares de esa Familia para elegir perfil (A-6).
- **INV-2 – Sin registro público:** SI una persona intenta crear un perfil sin un Código de Familia válido, ENTONCES el Sistema deberá rechazar la creación.
- **INV-3 – Sin dinero real:** El Sistema deberá conceder Objetos, Huevos y ventajas solo por jugar, nunca a cambio de dinero real.
- **INV-4 – Sin texto libre entre Miembros:** El Sistema deberá limitar la comunicación entre Miembros a Emotes predefinidos. Los nombres de Miembro y de Carogotchi son etiquetas, no mensajes (A-7).
- **INV-5 – Sin muerte permanente:** El Sistema deberá mantener recuperable mediante cuidados a todo Carogotchi desatendido, sin importar el tiempo transcurrido.
- **INV-6 – Datos personales mínimos:** El Sistema deberá guardar como únicos datos personales de un Miembro su nombre visible y su avatar. El PIN es una credencial y nunca se muestra.
- **INV-7 – Cada uno cuida lo suyo:** SI un Miembro intenta modificar un Carogotchi ajeno por una vía distinta de una Interacción, ENTONCES el Sistema deberá rechazar el cambio.
- **INV-8 – Interacciones con límite:** SI un Miembro supera el Límite diario de un tipo de Interacción, ENTONCES el Sistema deberá rechazar esa Interacción.
- **INV-9 – Decaimiento determinista:** El Sistema deberá calcular las estadísticas de un Carogotchi solo a partir del último estado guardado, las marcas de tiempo y las reglas de su Especie. Dos consultas para el mismo instante dan el mismo resultado.
- **INV-10 – Estado compartido único:** El Sistema deberá resolver toda acción contra el estado compartido del Clan, nunca contra una copia guardada en un dispositivo. Esta regla deja abierto el camino al tiempo real (A-8).
- **INV-11 – Administración acotada:** SI un Administrador de Familia intenta gestionar a un Miembro de otra Familia, ENTONCES el Sistema deberá rechazar la operación.

## Done when

- E01 a E08 están en producción y cumplen su comprobación del Epic Map del PRD.
- E11 está cerrada antes de abrir `production`: ningún hallazgo de seguridad crítico ni alto abierto y lo demás arreglado o aceptado por escrito.
- OKR-5 alcanza al menos Passable antes de abrir el juego a todas las familias, leído en la factura del proveedor.
- OKR-1 y OKR-2, leídos en las semanas 5–8 desde `metrics`, alcanzan al menos Passable.
- OKR-3 y OKR-4, leídos en las semanas 5–8, alcanzan al menos Passable.
- Las pruebas de API demuestran INV-1, INV-2, INV-7, INV-8 e INV-11; las pruebas de `rules` demuestran INV-5 e INV-9.

## Boundaries

- Non-goal: dinero real, publicidad o cualquier monetización.
- Non-goal: registro público o acceso de personas ajenas al clan.
- Non-goal: chat o mensajes de texto libre.
- Non-goal: mercado de intercambio; un Regalo es unidireccional y no se negocia.
- Non-goal: aplicaciones nativas para tiendas.
- Non-goal: recreación de criaturas, nombres o arte de un producto existente.
- Non-goal: notificaciones push en el MVP ni en E09 o E10 (posteriores a E09 si el product owner las pide).
- Touch point: mensajería habitual de la familia – el Código de Familia se comparte a mano fuera del juego; owner: E01.
- Touch point: Cloudflare Workers y D1 (plan Free) – alojamiento, datos y factura; owner: E01.
- Non-goal: construir la reserva en AWS mientras Cloudflare cumpla (AD-21).
- Touch point: GitHub Actions – CI, despliegue y copias; owner: E01.
- Touch point: navegador del Miembro – sesión iniciada; owner: E01, instalación: E09.

## References

- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, secciones OKRs, Invariants, Capabilities Matrix y Epic map
- ux – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/ux-system-caromagotchi.md
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-1 a AD-22, Contract index, Capability map)
- decision – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md

## Notes

- Decision: 2026-12-26 – se adopta el Epic Map del PRD tal cual (E01–E10, mismos títulos, fases y dependencias). E01–E08 son el MVP; E09 y E10 son posteriores.
- Decision: 2026-12-26 – OQ-11 queda cerrada por AD-1 y OQ-4 por AD-13 y AD-14.
- Decision: 2026-12-26 – AWS es la reserva designada (AD-21) y no se construye; todas las épicas cumplen la portabilidad de AD-22 desde E01.
- Parked: el product owner decide antes de abrir el juego si compra un dominio propio; su cuota cuenta para OKR-5.
- Decision: 2026-12-26 – OQ-3 y OQ-12 cerradas: el Miembro retirado queda oculto y congelado (AD-20) y solo el Administrador del Clan emite, sustituye y anula Códigos de Familia; el detalle está en epic-entrar-en-el-clan.
- Decision: 2026-12-26 – la primera épica es E01 (todo lo demás necesita saber quién juega); la menos segura es E07 (el ritmo de la Amistad).
- Parked: OQ-1, OQ-2, OQ-5 a OQ-10 se cierran al refinar su épica (ver Deferred decisions del PRD y la arquitectura).
- Parked: el recorrido UJ-1 termina con la primera adopción, que se comprueba al cerrar E02; E01 llega hasta el PIN (AD, Puertas antes de producción).
- Decision: 2026-12-26 – product owner: el clan es configurable; cada instalación sirve a un solo clan familiar, cuyo nombre da el operador al arrancarlo, y ningún documento, código, prueba ni ejemplo nombra a una familia real, porque la instalación no debe quedar atada a una familia concreta y el repositorio es público. Caromagotchi, Carogotchi y Carodex son marcas del producto y no cambian (E01-REQ-162 a E01-REQ-165). El Administrador del Clan puede cambiar ese nombre después, y los nombres de Clan y de Familia admiten hasta 24 caracteres (E01-REQ-166 a E01-REQ-168).
- Decision: 2026-12-27 – a petición del responsable de producto, que estará ausente durante la construcción, las épicas E02 a E10 se refinan sin lote de preguntas: cada pregunta de producto abierta se decide con la opción más simple coherente con el PRD y queda anotada como «Decidido por el orquestador; pendiente de revisión del responsable de producto» en la lista que abre cada épica. Es una excepción, para este refinamiento, a la regla de `docs/process/epic-loop.md` de no fijar respuestas provisionales.
- Decision: 2026-12-27 – OQ-5 decidida en epic-cuidar-un-carogotchi (D-E02-01 a D-E02-16). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- Decision: 2026-12-27 – OQ-1 y OQ-2 decididas en epic-escena-pixel-art (D-E03-01 a D-E03-10): arte como texto dibujado por agentes, 8 Especies y alcance troceado para poder aplazar lo último. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- Decision: 2026-12-27 – efecto y frecuencia de los Objetos decididos en epic-objetos-y-mochila (D-E04-01 a D-E04-10; cierra A-UX-11). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- Decision: 2026-12-27 – OQ-7 decidida en epic-coleccion-y-carodex (D-E05-01 a D-E05-11): tres en casa, el resto descansa; Huevos por racha y por crecer; Carodex como vista derivada. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- Decision: 2026-12-27 – instalación, caché y actualización decididas en epic-caromagotchi-instalable (D-E09-01 a D-E09-08 y R-E09-01 a R-E09-03); la épica sigue siendo posterior al MVP. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- Decision: 2026-12-27 – OQ-6 y OQ-8 decididas en epic-visitar-y-ayudar (D-E06-01 a D-E06-11): Ayuda 3, Regalo 1 y Emote 5 al día; un enfermo se recupera con 3 Ayudas o con una medicina regalada. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- Decision: 2026-12-27 – OQ-9 decidida en epic-amistad-entre-carogotchis (D-E07-01 a D-E07-10, con el riesgo R-E07-01 sobre el ritmo). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- Decision: 2026-12-27 – OQ-10 decidida en epic-vida-del-clan (D-E08-01 a D-E08-08, con los riesgos R-E08-01 y R-E08-02 sobre lo que el Muro y el ranking dejan ver de los menores). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- Decision: 2026-12-27 – epic-juntos-en-directo queda refinada solo a nivel de decisión (D-E10-01 a D-E10-07, R-E10-01 a R-E10-03): la entrada 10.1 es un spike de medición y las historias 10.2 a 10.4 siguen con `refined: false` hasta su resultado y hasta que E07 y E08 estén construidas. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- Decision: 2026-12-31 – el responsable de producto aprobó, tal como está construido, las decisiones D-E06 y D-E07 que estaban pendientes de su revisión, también las que citan las líneas anteriores.
- Decision: 2027-01-01 – orden de lo que queda, acordado por el responsable de producto el 2026-12-30: E09, la historia 1.6 y E10. La 9.1 no espera a la 1.6 (D-E09-09); el disparador de E09 en el PRD (A-5) está por confirmar (UXQ-164, que D-E09-23 responde de forma provisional).
- Decision: 2027-01-01 – decidido por el responsable de producto: se abre E11, la revisión de seguridad en profundidad (epic-revision-de-seguridad), y el orden de lo que queda pasa a ser E09, E12, E11, la historia 1.6 y, tras el lanzamiento, E10. Sustituye al orden de la línea anterior. La 1.6 espera a la historia 11.14.
- Decision: 2027-01-01 – decidido por el responsable de producto: se abre E12 (epic-invitar-con-qr), códigos QR para unirse a una Familia, que genera quien la administra, y para crear una Familia nueva en el Clan, que genera el Administrador del Clan (D-E12-01 a D-E12-05). Va antes de E11 para que la revisión cubra sus enlaces de invitación.
- Decision: 2027-01-01 – diseño de las invitaciones a nivel de decisión en epic-invitar-con-qr (D-E12-06 a D-E12-22, con las preguntas PQ-E12-1 a PQ-E12-8). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- Decision: 2027-01-01 – decidido por el responsable de producto: las respuestas a PQ-E12-1 a PQ-E12-8 (un Administrador de Familia invita a la suya; 7 días y 20 dispositivos para unirse; 3 días y un uso para crear una Familia; llegada a la lista de perfiles; el nombre lo pone quien llega; 20 Familias; sin aviso en el Muro; una Familia creada por error no se borra) y una sola pull request para la épica.
- Decision: 2027-01-01 – E12 queda refinada, con su diseño técnico, su contrato y su diseño de pantallas (D-E12-23 a D-E12-39). Decidido por el orquestador; pendiente de revisión del responsable de producto. Quedan abiertas PQ-E12-9 y PQ-E12-10.
- Decision: 2027-01-01 – método, severidades y trato de los hallazgos de E11 en epic-revision-de-seguridad (D-E11-02 a D-E11-08). Decidido por el orquestador; pendiente de revisión del responsable de producto. Las preguntas PQ-E11-1 a PQ-E11-7 las respondió el responsable de producto el 2027-01-01.
- Source conflict: el Epic Map, la Capabilities Matrix y OKR-5 del PRD no recogen E11 ni E12, y OQ-12, INV-1 e INV-2 no prevén las invitaciones de E12. Las tablas de este archivo sí nombran las dos épicas; el PRD lo cambia el responsable de producto.
