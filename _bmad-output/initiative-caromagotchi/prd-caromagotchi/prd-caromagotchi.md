---
title: "Caromagotchi"
template: prd
version: 1.7.12
status: final
created: "2026-12-26"
updated: "2027-01-01"
sources:
  - "Brief del product owner, entregado en la sesión del 2026-12-26 (no existe como archivo)"
---

# Caromagotchi

## Table of Contents

- [Problem and users](#problem-and-users) – qué es, para quién y por qué
- [OKRs](#okrs) – cómo se mide el éxito, con tres niveles
- [Scope and non-goals](#scope-and-non-goals) – MVP, posterior y nunca
- [Invariants](#invariants) – reglas que ninguna épica puede romper
- [Shared nouns and seams](#shared-nouns-and-seams) – vocabulario común y contactos con el exterior
- [Journeys](#journeys) – tres recorridos de principio a fin
- [Capabilities Matrix](#capabilities-matrix) – capacidades, épicas y OKR
- [Epic map](#epic-map) – diez épicas, orden y primera elegida
- [Deferred decisions and risks](#deferred-decisions-and-risks) – preguntas abiertas y riesgos
- [Assumptions](#assumptions) – lo que el brief no decía

## Problem and users

**Lectores y fuentes.** Este documento es para el product owner, quien diseñe la experiencia, quien defina la arquitectura y los agentes que construyan cada épica. Se basa en el brief del product owner. Las marcas (A-N) remiten a [Assumptions](#assumptions).

**Aprobación del 2026-12-31.** Las decisiones D-E06 y D-E07 que este documento marca como «pendiente de revisión del responsable de producto» las aprobó el responsable de producto el 2026-12-31. Las marcas se conservan como registro de quién tomó cada decisión.

**Problema.** Un clan familiar está repartido en varias familias y no tiene un juego propio que dé a niños y adultos un motivo pequeño y frecuente para relacionarse entre casas. Quien más lo nota es quien vive lejos del resto: sin un motivo cotidiano, el contacto queda para las ocasiones especiales (A-1).

**Producto.** Caromagotchi es un juego web privado de mascotas virtuales, con criaturas, nombres y arte originales. Cada Miembro adopta, cuida y colecciona Carogotchis. Lo que lo distingue es que los Carogotchis de familias distintas se visitan, se ayudan y se hacen amigos, y que algunas especies solo nacen de esa amistad.

Cada instalación sirve a un solo clan familiar extenso y privado. El nombre del clan se da al poner el juego en marcha y el juego no está atado a ninguna familia concreta.

| Quién | Qué quiere conseguir |
|---|---|
| Niños y niñas del clan | Cuidar una mascota propia, completar su álbum y jugar con la de sus primos sin riesgo |
| Adultos y mayores | Participar en ratos cortos desde el móvil y saber qué hace el resto del clan |
| Administrador de Familia (un adulto) | Dar acceso a los suyos y resolver un PIN olvidado sin ayuda técnica |
| Administrador del Clan | Abrir el juego a cada familia con mínimo mantenimiento |

**No es para** personas ajenas al clan. La escala es de decenas de personas, con 20–40 como referencia.

## OKRs

El product owner evalúa la entrega. Los valores son propuestas para 20–40 Miembros (A-2). Todos parten de cero porque el producto es nuevo.

**Ventana de lectura.** Las semanas 5–8 tras abrir el juego a todas las familias, para no medir solo la novedad. Los niveles semanales son la media de esas cuatro semanas (A-3).

**Objetivo 1. Cuidar un Carogotchi se convierte en costumbre del clan.**

| ID | Medida | Passable | Good | Excellent | Cómo se mide en producción | Épicas |
|---|---|---|---|---|---|---|
| **OKR-1 – Familias activas** | % de Familias con al menos un Miembro que cuida o interactúa en la semana | 60 % | 80 % | 100 % | Consulta semanal del registro de Actividad por Familia | E01, E02, E08 |
| **OKR-2 – Constancia de cuidado** | % de Miembros que cuidan un Carogotchi al menos 3 días por semana | 30 % | 50 % | 70 % | Consulta semanal: Días del Clan distintos con cuidado, por Miembro | E02, E03, E04, E05, E09 |

**Objetivo 2. El juego acerca a las familias entre sí.**

| ID | Medida | Passable | Good | Excellent | Cómo se mide en producción | Épicas |
|---|---|---|---|---|---|---|
| **OKR-3 – Interacciones entre familias** | Ayudas, Regalos y Citas entre Familias distintas, por Miembro y semana | 0,5 (15 en total con 30 Miembros) | 1 (30) | 2 (60) | Consulta semanal de Interacciones cuyo autor y dueño son de Familias distintas. Los Emotes no cuentan | E04, E06, E07, E08, E10 |
| **OKR-4 – Huevos de amistad** | Huevos de amistad eclosionados en total hasta el final de la semana 8 | 3 | 8 | 15 | Recuento de eclosiones con origen «amistad» en el registro de Actividad | E05, E07 |

**Objetivo 3. Mantener el juego no pesa a nadie.**

| ID | Medida | Passable | Good | Excellent | Cómo se mide en producción | Épicas |
|---|---|---|---|---|---|---|
| **OKR-5 – Coste de funcionamiento** | Coste mensual total de alojamiento y servicios | ≤ 5 € | ≤ 1 € | 0 € | Factura mensual del proveedor, leída por el Administrador del Clan | E01 |

OKR-5 se comprueba antes de abrir el juego. OKR-1 a OKR-4 solo se conocen con uso real: si alguno queda por debajo de Passable, no se empieza ninguna épica posterior al MVP hasta revisar el bucle de juego (A-4).

**Contramétricas**

| Vigila a | Señal de alarma |
|---|---|
| Familias activas (OKR-1) | Más de la mitad de las Familias activas lo son por un único Miembro |
| Constancia de cuidado (OKR-2) | Más del 20 % de los Carogotchis pasan más de 3 días seguidos enfermos |
| Interacciones entre familias (OKR-3) | Un solo Miembro genera más del 40 % de las Interacciones |
| Huevos de amistad (OKR-4) | Más de la mitad de los huevos proceden de la misma pareja de Familias |
| Coste de funcionamiento (OKR-5) | El juego no está disponible más de un día completo en un mes |

## Scope and non-goals

**Dentro del MVP**

- Acceso con Código de Familia, perfil y PIN, con tres roles.
- Cuidado, estadísticas, enfermedad, recuperación y etapas de vida.
- Escena pixel art con animaciones sencillas.
- Objetos ganados jugando.
- Varias especies con rareza, huevos nuevos, Carodex personal y vista de Familia.
- Visitas, Ayudas, Regalos, Citas y Emotes, todos asíncronos.
- Amistad entre Carogotchis y huevos de amistad.
- Muro de la Familia y del Clan, con ranking amistoso entre Familias.
- Web en español, pensada primero para móvil y jugable en tableta y ordenador.

**Más adelante**

| Qué | Qué lo traería |
|---|---|
| Instalación como PWA (E09) | El MVP está en uso y se quiere el icono en la pantalla de inicio (A-5) |
| Presencia y Citas en directo (E10) | OKR-3 alcanza Good y el clan pide coincidir en línea |
| Notificaciones push | El Muro no basta para que la gente vuelva; requiere E09 |

**Nunca**

- Dinero real, publicidad o cualquier monetización.
- Registro público o acceso de personas ajenas al clan.
- Chat o mensajes de texto libre.
- Mercado de intercambio. Un Regalo es unidireccional y no se negocia.
- Aplicaciones nativas para tiendas.
- Recreación de criaturas, nombres o arte de un producto existente.

**Tamaño del MVP.** Ocho épicas son muchas para un proyecto familiar. El alcance se mantiene como lo fijó el brief; las candidatas a esperar están en OQ-1.

## Invariants

Las reglas usan la sintaxis EARS en español: «deberá» equivale a *shall* y «SI … ENTONCES» a *IF … THEN*. «El Sistema» es Caromagotchi.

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

## Shared nouns and seams

Caromagotchi guarda el registro de todos estos nombres. La última columna indica la épica que define cada uno.

| Nombre | Qué es | Estados principales | Lo define |
|---|---|---|---|
| **Clan** | La única instancia privada de una instalación; agrupa a todas las Familias. Su nombre se da al poner el juego en marcha y el Administrador del Clan puede cambiarlo | – | E01 |
| **Familia** | Una casa o rama del Clan | – | E01 |
| **Código de Familia** | Invitación que emite el Administrador del Clan para una Familia | vigente, anulado | E01 |
| **Miembro** | Persona con perfil, PIN y rol en una sola Familia | activo, retirado (reversible por el Administrador del Clan) | E01 |
| **Día del Clan** | Día natural en una única zona horaria; rige rachas y límites (A-9) | – | E02 |
| **Carogotchi** | Mascota de un solo Miembro, con hambre, higiene, felicidad y energía | etapa y bienestar (diagrama) | E02 |
| **Actividad** | Registro de un hecho con autor, Carogotchis y momento; alimenta el Muro y los OKR | – | E02 |
| **Objeto** | Comida, juguete o medicina que pertenece a un Miembro | disponible, usado, regalado | E04 |
| **Especie** | Tipo de Carogotchi con rareza, arte y origen (normal o amistad) | – | E05 |
| **Carodex** | Álbum de Especies descubiertas por un Miembro; la Familia ve el conjunto | por descubrir, descubierta | E05 |
| **Interacción** | Ayuda, Regalo, Cita o Emote de un Miembro hacia un Carogotchi ajeno | – | E06 |
| **Límite diario** | Máximo de Interacciones de un tipo por Miembro y Día del Clan | – | E06 |
| **Amistad** | Nivel compartido por una pareja de Carogotchis; crece solo con sus Citas: las Ayudas, los Regalos y los Emotes no la suben (D-E07-01 de [E07](../tickets/epic-amistad-entre-carogotchis/epic-amistad-entre-carogotchis.md); decidido por el orquestador; pendiente de revisión del responsable de producto) | nivel | E07 |

Un **Huevo** es un Carogotchi en su primera etapa, no un nombre aparte. Un **huevo de amistad** es un Huevo de una Especie con origen «amistad».

```mermaid
erDiagram
    CLAN ||--|{ FAMILIA : agrupa
    FAMILIA ||--|{ CODIGO_DE_FAMILIA : invita_con
    FAMILIA ||--o{ MIEMBRO : incluye
    MIEMBRO ||--o{ CAROGOTCHI : posee
    MIEMBRO ||--o{ OBJETO : guarda
    MIEMBRO ||--|| CARODEX : completa
    CARODEX }o--o{ ESPECIE : descubre
    ESPECIE ||--o{ CAROGOTCHI : define
    MIEMBRO ||--o{ INTERACCION : realiza
    CAROGOTCHI ||--o{ INTERACCION : recibe
    CAROGOTCHI }|--o{ AMISTAD : comparte
    MIEMBRO ||--o{ ACTIVIDAD : genera
```

*Relaciones entre los nombres compartidos.*

```mermaid
stateDiagram-v2
    state "Etapa de vida" as Etapa {
        state "Cría" as Cria
        [*] --> Huevo
        Huevo --> Cria : eclosiona
        Cria --> Adulto : evoluciona con cuidados
    }
    state "Bienestar" as Bienestar {
        [*] --> Bien
        Bien --> Triste : falta de cuidados
        Triste --> Enfermo : falta de cuidados prolongada
        Triste --> Bien : cuidados
        Enfermo --> Bien : cuidados propios o de un familiar
    }
```

*Un Carogotchi tiene a la vez una etapa y un bienestar. Ningún estado es final por abandono (INV-5).*

**Contactos con el exterior.** El juego no se integra con ningún sistema de terceros para funcionar.

| Contacto | Qué cruza | Quién responde del otro lado |
|---|---|---|
| Mensajería habitual de la familia | El Código de Familia, compartido a mano fuera del juego | Administrador del Clan y Administrador de Familia |
| Proveedor de alojamiento | La aplicación, sus datos y la factura (OKR-5) | Lo elige la arquitectura |
| Navegador del Miembro | La sesión iniciada; la instalación cuando llegue E09 | Cada Miembro |

## Journeys

Los personajes son ilustrativos (A-10).

**UJ-1 – Una familia entra en el juego.** Marta, adulta, recibe el Código de su Familia. Al final, su hijo Leo, de 8 años, tiene su primer Carogotchi.

1. Marta entra con el código y crea su perfil; el Administrador del Clan la designa Administradora de su Familia (A-14) y ella la administra (E01).
2. Leo entra con el mismo código, elige avatar y fija su PIN (E01).
3. Leo adopta su primer Huevo y lo cuida hasta que eclosiona (E02).
4. Leo ve a su cría animada en la escena (E03).

**UJ-2 – Un día cualquiera con premio.** Leo abre el juego después del colegio. Al final, tiene un Huevo nuevo.

1. Las estadísticas reflejan las horas transcurridas y Leo alimenta y baña a su Carogotchi (E02).
2. Leo gana un juguete por jugar y lo guarda (E04).
3. Su racha de cuidados le concede un Huevo (E05).
4. Al eclosionar, la Especie aparece en su Carodex y en la vista de Familia (E05).

**UJ-3 – Un rescate que acaba en amistad.** Leo se va de campamento y su Carogotchi enferma. Su prima Sara, de otra Familia, acude. Al final, ambos tienen un huevo de amistad (A-11).

```mermaid
flowchart TD
    A[El Carogotchi de Leo enferma] --> B[Sara lo ve en el Muro del Clan - E08]
    B --> C[Sara visita y ayuda - E06]
    C --> D{¿Queda Límite diario?}
    D -- Sí --> E[Sara envía un Regalo - E04 y E06]
    D -- No --> F[Sara vuelve otro Día del Clan]
    F --> C
    E --> G[El Carogotchi se recupera - E02]
    G --> H[Cita entre los dos Carogotchis - E07]
    H --> I[La Amistad sube de nivel - E07]
    I --> J[Sara y Leo reciben un huevo de amistad - E07]
    J --> K[Leo ve al volver quién le ayudó - E08]
```

*Leo no necesita estar conectado en ningún paso hasta el último.*

## Capabilities Matrix

| ID | Capability | Owning Epics | OKRs Moved |
|---|---|---|---|
| CAP-1 | **Acceso y roles** – Clan, Familias, Miembros, códigos y PIN | E01 | OKR-1 |
| CAP-2 | **Cuidado y ciclo de vida** – estadísticas, acciones, etapas y recuperación | E02 | OKR-1, OKR-2 |
| CAP-3 | **Escena pixel art** – sprites, estados y animaciones | E03 | OKR-2 |
| CAP-4 | **Colección y huevos** – Especies, rareza, Carodex y origen de los Huevos | E05, E07 | OKR-2, OKR-4 |
| CAP-5 | **Interacción social y amistad** – Visitas, Ayudas, Regalos, Citas, Emotes y Amistad | E06, E07 | OKR-3, OKR-4 |
| CAP-6 | **Vida del clan** – Muro y ranking | E08 | OKR-1, OKR-3 |
| CAP-7 | **Objetos y economía** – ganar, guardar y usar Objetos | E04 | OKR-2, OKR-3 |
| CAP-8 | **Plataforma web** – base web para móvil (MVP) e instalación (posterior) | E01, E09 | OKR-2, OKR-5 |
| CAP-9 | **Tiempo real** – presencia y Citas en directo (posterior) | E10 | OKR-3 |

## Epic map

E01–E08 forman el MVP. E09 y E10 son posteriores.

```mermaid
flowchart LR
    E01[E01 Entrar en el clan] --> E02[E02 Cuidar]
    E02 --> E03[E03 Escena pixel art]
    E02 --> E04[E04 Objetos]
    E02 --> E05[E05 Colección]
    E04 --> E06[E06 Visitar y ayudar]
    E05 --> E07[E07 Amistad]
    E06 --> E07
    E06 --> E08[E08 Vida del clan]
    E01 -.-> E09[E09 Instalable]
    E07 -.-> E10[E10 En directo]
```

*Dependencias entre épicas. Las líneas discontinuas llevan a épicas posteriores al MVP.*

**Primera épica: E01.** Todo lo demás necesita saber quién juega y a qué Familia pertenece. E01 también demuestra pronto que el juego funciona en los móviles de la familia con un coste casi nulo. **La menos segura: E07**, porque el ritmo de la Amistad decide si el incentivo entre Familias funciona.

### E01: Entrar en el clan

- **Fase y capacidades:** MVP. CAP-1 y CAP-8 (base web).
- **Entrega:** cada Familia entra desde su móvil con código, perfil y PIN, y su administrador la gestiona.
- **Comprobación:** un Administrador de Familia da de alta a un niño y le restablece el PIN sin ayuda técnica.
- **Mueve:** OKR-1 y OKR-5.
- **Necesita:** nada de otra épica.

Saved for this epic:
- El Administrador del Clan crea Familias y emite sus códigos.
- El nombre del Clan lo da el operador al arrancarlo; ningún nombre de Clan ni de Familia va fijado en el juego.
- El Administrador de Familia es un adulto, gestiona a sus Miembros y restablece PIN.
- Sin correo electrónico ni inicio de sesión social.

### E02: Cuidar un Carogotchi

- **Fase y capacidades:** MVP. CAP-2.
- **Entrega:** cada Miembro adopta su primer Huevo, lo cuida y lo ve crecer; un Carogotchi desatendido enferma y se recupera.
- **Comprobación:** tras un día sin visitas, las estadísticas reflejan el tiempo exacto transcurrido y los cuidados las recuperan.
- **Mueve:** OKR-1 y OKR-2. Empieza el registro de Actividad que mide todos los OKR de uso.
- **Necesita:** Miembros de E01.

Saved for this epic:
- Acciones: dar de comer, limpiar o bañar, jugar, dormir y curar.
- El decaimiento se calcula cuando alguien mira, sin proceso de fondo.
- La evolución depende de los cuidados a lo largo del tiempo.

### E03: Escena pixel art

- **Fase y capacidades:** MVP. CAP-3.
- **Entrega:** cada Carogotchi se ve vivo en una escena con aire de consola portátil retro.
- **Comprobación:** un niño reconoce sin leer si su Carogotchi está bien, triste, enfermo o dormido.
- **Mueve:** OKR-2.
- **Necesita:** etapas y bienestar de E02, que hasta entonces usa arte provisional.

Saved for this epic:
- Sprites pequeños, paleta limitada y animaciones sencillas por fotogramas.
- Criaturas y arte originales.

### E04: Objetos y mochila

- **Fase y capacidades:** MVP. CAP-7.
- **Entrega:** cada Miembro gana comida, juguetes y medicinas al jugar y los usa con sus Carogotchis.
- **Comprobación:** un Miembro gana un Objeto, lo usa y ve su efecto.
- **Mueve:** OKR-2 y OKR-3.
- **Necesita:** acciones de cuidado de E02.

Saved for this epic:
- Los Objetos se ganan jugando y cuidando.
- Los cuidados básicos siempre son posibles sin Objetos; los Objetos los mejoran (A-12).

### E05: Colección y Carodex

- **Fase y capacidades:** MVP. CAP-4.
- **Entrega:** cada Miembro consigue Huevos nuevos, reúne varios Carogotchis y completa su Carodex.
- **Comprobación:** una racha concede un Huevo y su Especie aparece en el Carodex y en la vista de Familia al eclosionar.
- **Mueve:** OKR-2 y OKR-4.
- **Necesita:** ciclo de vida de E02.

Saved for this epic:
- Varias Especies con niveles de rareza.
- Los Huevos llegan por rachas e hitos de cuidado y por la interacción social.
- Un Miembro puede tener varios Carogotchis.

### E06: Visitar y ayudar

- **Fase y capacidades:** MVP. CAP-5.
- **Entrega:** cada Miembro visita Carogotchis de su Familia o de otra, los ayuda, les envía Regalos y deja Emotes.
- **Comprobación:** un familiar ayuda a recuperarse a un Carogotchi enfermo de otra Familia sin que su dueño esté conectado.
- **Mueve:** OKR-3.
- **Necesita:** cuidado de E02 y Objetos de E04.

Saved for this epic:
- Ayudar es alimentar, limpiar o animar.
- Los Regalos son comida u otros Objetos.
- La Ayuda tiene Límite diario.

### E07: Amistad entre Carogotchis

- **Fase y capacidades:** MVP. CAP-5 y CAP-4 (huevos de amistad).
- **Entrega:** dos Carogotchis tienen Citas, suben su Amistad y desbloquean huevos de amistad.
- **Comprobación:** dos Miembros de Familias distintas consiguen una Especie que no se obtiene de otra forma.
- **Mueve:** OKR-3 y OKR-4.
- **Necesita:** Interacciones de E06 y Huevos de E05.

Saved for this epic:
- La Cita se resuelve al momento contra el estado actual del otro Carogotchi; el otro jugador ve el resultado después.
- Solo la Amistad entre Familias distintas da huevos de amistad.

### E08: Vida del clan

- **Fase y capacidades:** MVP. CAP-6.
- **Entrega:** cada Miembro ve en un solo lugar qué pasa en su Familia y en el Clan, incluida la posición amistosa de cada Familia.
- **Comprobación:** un Miembro que vuelve tras unos días sabe quién visitó a su Carogotchi.
- **Mueve:** OKR-1 y OKR-3.
- **Necesita:** Actividad de E02, E05, E06 y E07; puede empezar cuando termina E06.

Saved for this epic:
- Muro por Familia y Muro del Clan: visitas, eclosiones y evoluciones.
- Ranking amistoso entre Familias.

### E09: Caromagotchi instalable

- **Fase y capacidades:** posterior. CAP-8 (instalación).
- **Entrega:** cada Miembro abre el juego desde un icono en su pantalla de inicio.
- **Comprobación:** un Miembro instala el juego en Android y en iOS y conserva su sesión al abrirlo. En iOS se admite entrar una vez más tras instalar, porque la aplicación instalada guarda sus datos aparte del navegador.
- **Mueve:** OKR-2.
- **Necesita:** base web de E01.

Saved for this epic:
- PWA instalable, deseable según el brief.

### E10: Juntos en directo

- **Fase y capacidades:** posterior. CAP-9.
- **Entrega:** los Miembros ven quién está conectado y comparten Citas en directo.
- **Comprobación:** dos Miembros en casas distintas ven la misma Cita a la vez.
- **Mueve:** OKR-3.
- **Necesita:** Citas de E07 y estado compartido (INV-10).

Saved for this epic:
- Presencia y Citas en directo.

## Deferred decisions and risks

OQ-3, OQ-4, OQ-11 y OQ-12 están cerradas: no queda ninguna pregunta pendiente para construir E01. Las demás esperan a su épica o a la fecha indicada.

| ID | Decisión o pregunta | Quién la cierra | Cuándo |
|---|---|---|---|
| OQ-1 | **Tamaño del primer lanzamiento:** ¿puede abrirse el juego antes de terminar las ocho épicas? Candidatas a esperar: el ranking de E08, los niveles de rareza de E05 y parte de las animaciones de E03. **Decidida al refinar; decidido por el orquestador; pendiente de revisión del responsable de producto:** el alcance no se recorta, pero lo que podría esperar queda en historias propias y últimas de su épica (las Especies que no son Musguín en E03 y el ranking en E08), para poder dejarlas fuera sin replanificar | Product owner | Decidida, pendiente de revisión |
| OQ-2 | **Autoría del arte:** quién crea los sprites y cuántas Especies hay al lanzar. **Decidida al refinar E03; decidido por el orquestador; pendiente de revisión del responsable de producto:** el arte se escribe en el repositorio como mapas de píxeles en texto y lo dibujan los agentes; una persona aprueba el aspecto y la originalidad; 8 Especies al lanzar ([decisiones de E03](../tickets/epic-escena-pixel-art/epic-escena-pixel-art.md#decisiones-del-orquestador-pendientes-de-revisión)) | Product owner | Decidida, pendiente de revisión |
| OQ-3 | **Miembro retirado:** qué ocurre con sus Carogotchis, Amistades y Actividad. **Cerrada:** sus Carogotchis se ocultan a todos y quedan congelados (sin decaimiento ni interacciones); se conservan sus Amistades y su Actividad pasada; solo el Administrador del Clan puede reactivar al Miembro, con lo que recupera sus Carogotchis, sus Amistades, su rol y su Familia tal como estaban al retirarlo, pero vuelve con un PIN temporal y no con el anterior ([AD-20](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-20--retirada-reversible-y-congelación)) | Product owner | Cerrada |
| OQ-4 | **Protección del PIN.** **Cerrada:** 4 dígitos, bloqueo progresivo y sesión de 90 días sin uso en un dispositivo personal o de 30 minutos en uno compartido ([AD-13](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-13--pin-de-4-dígitos-con-bloqueo-progresivo) y [AD-14](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-14--sesiones-opacas-y-dispositivo-compartido)) | Arquitectura | Cerrada |
| OQ-5 | **Ritmo de juego:** velocidad del decaimiento, tiempo por etapa y cuidados que necesita un Huevo. **Decidida al refinar E02; decidido por el orquestador; pendiente de revisión del responsable de producto:** una cría aguanta un día sin visitas, se pone triste a las 32 h y enferma a las 56 h de abandono; el Huevo nace con 5 toques de «Calor»; la cría se hace adulta tras 3 días estando bien ([decisiones D-E02-01 a D-E02-16](../tickets/epic-cuidar-un-carogotchi/epic-cuidar-un-carogotchi.md#decisiones-del-orquestador-pendientes-de-revisión)) | E02 | Decidida, pendiente de revisión |
| OQ-6 | **Recuperación con ayuda ajena:** cuánta Ayuda hace falta y si un familiar puede usar «curar» o solo regalar medicina. **Decidida al refinar E06; decidido por el orquestador; pendiente de revisión del responsable de producto:** un familiar no usa «Curar»; un enfermo se recupera con 3 Ayudas recibidas estando enfermo (de una o de varias personas) o con una medicina regalada, que se aplica al momento ([decisiones de E06](../tickets/epic-visitar-y-ayudar/epic-visitar-y-ayudar.md#decisiones-del-orquestador-pendientes-de-revisión)) | E06, sobre las reglas de E02 | Decidida, pendiente de revisión |
| OQ-7 | **Número de Carogotchis por Miembro:** si hay máximo y si todos decaen a la vez. **Decidida al refinar E05; decidido por el orquestador; pendiente de revisión del responsable de producto:** sin máximo total; como mucho 3 «en casa», que son los que decaen y se cuidan; los adultos que no caben descansan congelados y nadie los visita ([decisiones de E05](../tickets/epic-coleccion-y-carodex/epic-coleccion-y-carodex.md#decisiones-del-orquestador-pendientes-de-revisión)) | E05 | Decidida, pendiente de revisión |
| OQ-8 | **Valores de los Límites diarios** por tipo de Interacción. **Decidida al refinar E06 y E07; decidido por el orquestador; pendiente de revisión del responsable de producto:** Ayuda 3, Regalo 1, Emote 5 y Cita 1, por Miembro y Día del Clan | E06 | Decidida, pendiente de revisión |
| OQ-9 | **Umbral de Amistad** que concede un huevo de amistad y cada cuánto se repite. **Decidida al refinar E07; decidido por el orquestador; pendiente de revisión del responsable de producto, con el aviso de que es la apuesta menos segura (R-E07-01):** 20 puntos (5 corazones) para el primer huevo y otro cada 30 puntos más; una Cita da 2 puntos, o 1 si el visitado no está bien ([decisiones de E07](../tickets/epic-amistad-entre-carogotchis/epic-amistad-entre-carogotchis.md#decisiones-del-orquestador-pendientes-de-revisión)) | E07 | Decidida, pendiente de revisión |
| OQ-10 | **Fórmula del ranking** para que una Familia pequeña pueda ganar. **Decidida al refinar E08; decidido por el orquestador; pendiente de revisión del responsable de producto:** porcentaje semanal de «días jugados» por Miembro activo (un día por cada Miembro y Día del Clan en que cuidó o interactuó, entre los días que cada uno pudo jugar), de modo que el tamaño de la Familia da igual. **Decidido por el responsable de producto el 2027-01-01** (D-E08-62 a D-E08-64): solo cuentan los días terminados de la semana, nunca hoy; quien llega cuenta desde el día en que llega; y una Familia que ha jugado tiene siempre algo de barra. El lunes se enseña entera la semana que acaba de terminar (D-E08-69, pendiente de revisión) ([decisiones de E08](../tickets/epic-vida-del-clan/epic-vida-del-clan.md#decisiones-del-orquestador-pendientes-de-revisión)) | E08 | Decidida, pendiente de revisión |
| OQ-11 | **Alojamiento y tecnología.** **Cerrada:** un Worker de Cloudflare con D1 en el plan gratuito ([AD-1](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-1--un-worker-de-cloudflare-con-d1)) | Arquitectura | Cerrada |
| OQ-12 | **Códigos de Familia:** quién puede emitirlos, sustituirlos y anularlos. **Cerrada:** solo el Administrador del Clan emite, sustituye y anula los Códigos de Familia ([AD-12](../arch-spine-caromagotchi/arch-spine-caromagotchi.md#ad-12--código-de-familia-y-pase-de-dispositivo)) | Product owner | Cerrada |

**Riesgos del conjunto**

| Riesgo | Qué se hace |
|---|---|
| El interés cae tras la novedad | OKR-1 y OKR-2 se leen en las semanas 5–8 y las épicas posteriores esperan al resultado |
| Producir el arte cuesta más que programar el juego | E02 avanza con arte provisional; OQ-2 fija un catálogo que se pueda terminar |
| Cuidar varios Carogotchis se vuelve una obligación, sobre todo para niños | Sin muerte permanente (INV-5); OQ-5 y OQ-7 ajustan ritmo y número |
| Las Familias grandes acaparan el Muro y el ranking | Contramétrica de OKR-3 y OQ-10 |
| El nombre recuerda a una marca conocida del género | El juego es privado y su contenido es original; el nombre se revisa si alguna vez deja de ser privado |

## Assumptions

El brief no decía lo siguiente. Cada punto es la opción más sencilla compatible con él y espera la confirmación del product owner.

- **A-1 – Problema:** el brief describe el producto, no el problema. La falta de un motivo cotidiano de contacto entre casas es una inferencia. Afecta a Problem and users.
- **A-2 – Valores de los OKR:** los niveles, el mínimo de 3 días y los umbrales de las contramétricas son propuestas. OKR-5 se añade para medir el coste casi nulo que pide el brief. Afecta a OKR-1 a OKR-5.
- **A-3 – Ventana de lectura:** semanas 5–8 tras la apertura. Afecta a OKR-1 a OKR-4.
- **A-4 – Resultado bajo Passable:** se frenan las épicas posteriores, no se retira el juego. Afecta a OKRs.
- **A-5 – PWA posterior:** el brief la llama deseable, así que queda fuera del MVP. Afecta a E09.
- **A-6 – Elegir perfil:** en un dispositivo nuevo se presenta el Código de Familia, se elige perfil y se escribe el PIN. Afecta a INV-1 y E01.
- **A-7 – Nombres:** los Miembros escriben el nombre visible y el de sus Carogotchis. Son cortos y el Administrador de Familia puede cambiarlos. Afecta a INV-4, E01 y E02.
- **A-8 – Estado compartido:** INV-10 concreta la petición de no bloquear el tiempo real. Implica que cuidar requiere conexión.
- **A-9 – Zona horaria única:** todo el Clan comparte el mismo día para rachas y límites. Afecta a E02, E05 y E06.
- **A-10 – Personajes:** Marta, Leo y Sara, y los detalles de sus recorridos, son inventados. Afecta a Journeys.
- **A-11 – Reparto del huevo de amistad:** cada uno de los dos dueños recibe uno. Afecta a E07.
- **A-12 – Cuidados sin Objetos:** nadie se queda sin poder cuidar por falta de Objetos. Afecta a E02, E04 y E06.
- **A-13 – Límites en toda Interacción:** el brief limita la Ayuda y habla de acciones sociales limitadas; INV-8 lo aplica también a Regalos, Citas y Emotes. Afecta a E06 y E07.
- **A-14 – Primeros administradores:** el Administrador del Clan se crea al poner en marcha el juego y designa al primer Administrador de cada Familia. Afecta a E01.
