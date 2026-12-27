---
id: 1
type: spike
title: "Medir los avisos en directo en el plan gratuito"
parent: epic-juntos-en-directo
covers: ["E10-REQ-01", "E10-REQ-02", "E10-REQ-03", "E10-REQ-04", "E10-REQ-05", "E10-REQ-06", "E10-REQ-53", "E10-REQ-54", "E10-REQ-55", "E10-REQ-56", "E10-REQ-57", "E10-REQ-58", "E10-REQ-59", "E10-REQ-60", "E10-REQ-61", "E10-REQ-62"]
okrs: []
invariants: [INV-6, INV-10]
context: ["_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/arch-epic-juntos-en-directo.md", "_bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis.md"]
after: ["7.2", "8.2"]
assignee: ""
refined: true
hitl: true
risk: high
---

# Medir los avisos en directo en el plan gratuito

## Description

¿Caben la presencia, los avisos y las Citas en directo en el plan gratuito de Cloudflare con un solo Durable Object? Cuántas peticiones factura cada conexión y mensaje, si la sala hiberna y qué conserva, cuánta CPU y cuántas filas cuesta publicar y releer y cuánto tarda un aviso no se pueden conocer sin desplegar. La historia 10.2 espera esta respuesta, y con ella la 10.3 y la 10.4.

**Riesgo alto:** pieza de plataforma nueva, tiempo real y posible coste (R-E10-02, OKR-5).

## Precondición (paso de persona)

No se empieza hasta que se cumplan las tres cosas. Quien mantiene el juego lo anota en «Resultado».

1. La condición de inicio del PRD: OKR-3 en Good y el clan pide coincidir en línea.
2. La historia 7.2 está construida.
3. La historia 8.2 está construida.

## Approach

1. Crear una rama desechable del Worker del producto y añadirle lo mínimo: el Durable Object, `GET /api/live`, la publicación de avisos y un guion de carga. La rama no se fusiona.
2. Desplegarla como un Worker aparte, `caromagotchi-live-spike`, con su propia D1 de datos inventados (las dos Familias «Olivo Uno» y «Olivo Dos» y hechos suficientes para un Muro lleno), sus propios secretos y un secreto de acceso sin el cual no responde. Nunca en `preview` ni en `production`: la CI vacía y redespliega `preview`.
3. Antes de la carga, anotar el uso de producción de los siete días anteriores (el día más alto de cada recurso) y las cuotas vigentes leídas en la documentación, también la de duración del Durable Object.
4. Lanzar la primera pasada desde la máquina de quien ejecuta, empezando a las 00:00 UTC para que caiga en un solo día de cuota. La segunda pasada, otro día.
5. Durante la carga, leer el panel de uso al menos cada hora en la punta. El guion cuenta sus propias peticiones y se corta solo al llegar al 50 % de una cuota de peticiones.
6. Usar el prototipo una hora con dos móviles reales en red móvil.
7. Responder la lista de supuestos de plataforma.
8. Rellenar «Resultado», dictaminar, corregir el arch-epic y limpiar.

Caja de tiempo: una semana de trabajo.

### Carga

| Elemento | Valor por pasada de 24 h | Total |
|---|---|---|
| Conexiones abiertas | 30 | 30 |
| Renovación de cada conexión | Cada 30 min | 1 440 reconexiones |
| Avisos en la punta | 1 000 en 3 h (uno cada 10,8 s) | 1 000 |
| Avisos fuera de la punta | 1 000 en 21 h (uno cada 75,6 s) | 1 000 |
| Latido, primera pasada | Cada 30 s por conexión | 86 400 latidos |
| Latido, segunda pasada | Ninguno | 0 |
| Cambios de `visible` | 1 por conexión y hora | 720 |
| Relecturas del Muro por HTTP | 10 conexiones tras cada aviso, sin agrupar | 20 000 |

La carga relee sin la agrupación de E10-REQ-70: es el peor caso.

### Qué se mide

Todo filtrado por `caromagotchi-live-spike`.

| Medida | Cómo se expresa |
|---|---|
| Peticiones al Worker | Por día |
| Peticiones y duración del Durable Object | Por día |
| Filas leídas y escritas de D1 | Por día |
| CPU por petición | Percentil 95 y máximo |
| Latencia del aviso (de la publicación a su llegada) | Percentil 50 y 95 |
| Reconexiones fallidas | Número y porcentaje |

### Dictamen

| Dictamen | Cuándo |
|---|---|
| **Seguir** | Cada recurso, sumado el uso de producción, en el 50 % o menos de su cuota gratuita diaria (100 000 peticiones al Worker por cuenta, 100 000 al Durable Object, 5 millones de filas leídas y las demás); CPU con percentil 95 de 5 ms o menos y ningún máximo que llegue a 10 ms; latencia con percentil 95 de 2 s o menos |
| **Ajustar** | Algo queda entre el 50 % y el 100 % de su límite o la latencia pasa de 2 s. Se escribe el cambio de diseño |
| **Parar** | Algo no cabe sin pagar ni recortando. Decide el responsable de producto (R-E10-02) |

**Techo de aborto:** si cualquier cuota de la cuenta pasa del 50 %, se corta la prueba. Con una pasada cortada se proyecta a 24 h en proporción al tiempo medido y el dictamen no puede ser «seguir».

## Requirements

- **E10-REQ-01 – Prototipo aparte:** WHEN empieza la medición, el spike deberá desplegar una rama desechable del Worker del producto como un Worker aparte con nombre `caromagotchi-live-spike`, con su propia D1 de datos inventados y un secreto de acceso.
- **E10-REQ-02 – Qué se mide:** WHILE la carga está en marcha, el spike deberá medir, filtrando por ese Worker, las peticiones al Worker, las peticiones y la duración del Durable Object, las filas leídas y escritas de D1, la CPU por petición (percentil 95 y máximo), la latencia del aviso (percentil 50 y 95) y las reconexiones fallidas.
- **E10-REQ-03 – Seguir:** WHEN tiene las medidas, el spike deberá dictaminar «seguir» solo si cada recurso, sumado el uso estimado de producción, queda en el 50 % o menos de su cuota gratuita diaria (entre ellas 100 000 peticiones al Worker por cuenta, 100 000 al Durable Object y 5 millones de filas leídas), la CPU tiene un percentil 95 de 5 ms o menos sin ningún máximo que llegue a 10 ms y la latencia del aviso tiene un percentil 95 de 2 s o menos.
- **E10-REQ-04 – Resultado escrito:** WHEN termina la medición, el spike deberá rellenar las tablas de «Resultado» de su archivo con las medidas, el dictamen y la confirmación o corrección de AD-120 a AD-129 y de los valores de trabajo, trasladando cada corrección al arch-epic de E10.
- **E10-REQ-05 – Ajustar:** IF algo queda entre el 50 % y el 100 % de su límite o la latencia supera su umbral, THEN el spike deberá dictaminar «ajustar» y escribir, antes de que se construya la historia 10.2, el cambio de diseño que lo devuelve a los umbrales (por ejemplo, avisos solo de presencia y de Citas).
- **E10-REQ-06 – Parar y decidir:** IF algo no cabe sin pagar ni con un recorte del diseño, THEN el spike deberá dictaminar «parar» y llevar la decisión al responsable de producto, que la escribe comparando con Workers Paid (5 USD al mes, AD-21) y con OKR-5 (R-E10-02).
- **E10-REQ-53 – Cuándo se puede medir:** IF no se cumple la condición de inicio del PRD o no están construidas las historias 7.2 y 8.2, THEN una persona, quien mantiene el juego, deberá dejar el spike sin empezar.
- **E10-REQ-54 – Ni `preview` ni `production`:** El spike deberá dejar `preview` y `production` sin ningún despliegue, dato ni migración de clase suyos.
- **E10-REQ-55 – Conexiones de la carga:** WHEN se lanza la carga desde la máquina de quien ejecuta el spike, el spike deberá mantener 30 conexiones durante 24 horas, cada una renovada cada 30 minutos (1 440 reconexiones al día en total) y con un cambio de `visible` por hora.
- **E10-REQ-56 – Avisos de la carga:** WHILE las 30 conexiones están abiertas, el spike deberá publicar 2 000 avisos en las 24 horas, la mitad de ellos en un tramo de 3 horas.
- **E10-REQ-57 – Relecturas de la carga:** WHEN llega un aviso, el spike deberá hacer que 10 de las 30 conexiones vuelvan a leer el Muro por HTTP.
- **E10-REQ-58 – Con y sin latido:** El spike deberá ejecutar la carga en dos pasadas, la primera con un latido cada 30 s y la segunda sin latido.
- **E10-REQ-59 – Techo de aborto:** IF cualquier cuota de la cuenta pasa del 50 % durante la carga, THEN el spike deberá cortar la prueba.
- **E10-REQ-60 – Supuestos de plataforma:** El spike deberá responder sí o no, con su prueba, a cada supuesto de plataforma A-E10-19 a A-E10-29 del arch-epic.
- **E10-REQ-61 – Una hora con dos móviles:** Una persona deberá usar el prototipo durante una hora con dos móviles reales en red móvil y anotar caídas, reconexiones y lo que pasa con la pantalla apagada.
- **E10-REQ-62 – Limpieza:** WHEN el resultado está escrito, el spike deberá borrar el Worker `caromagotchi-live-spike`, su D1, sus secretos y su migración de clase.

## Resultado

Se rellena al ejecutar. Vacío significa sin medir.

**Precondición comprobada:** fecha, rol y valor de OKR-3:

### Recursos

| Recurso | Cuota diaria | Producción | Pasada con latido | Pasada sin latido | Peor total | % de la cuota |
|---|---|---|---|---|---|---|
| Peticiones al Worker (por cuenta) | 100 000 | | | | | |
| Peticiones al Durable Object | 100 000 | | | | | |
| Duración del Durable Object | | | | | | |
| Filas leídas de D1 | 5 000 000 | | | | | |
| Filas escritas de D1 | 100 000 | | | | | |

### CPU, latencia y reconexiones

| Medida | Umbral | Pasada con latido | Pasada sin latido |
|---|---|---|---|
| CPU, percentil 95 | 5 ms o menos | | |
| CPU, máximo | Menos de 10 ms | | |
| Latencia, percentil 50 | – | | |
| Latencia, percentil 95 | 2 s o menos | | |
| Reconexiones fallidas | – | | |

### Supuestos de plataforma

| Id | Pregunta | Sí o no | Prueba |
|---|---|---|---|
| A-E10-19 | ¿Sobreviven sockets y adjuntos a la hibernación, y la memoria al menos 60 s? | | |
| A-E10-20 | ¿Llega intacta la respuesta 101 y sus cabeceras a través de la tubería? | | |
| A-E10-21 | ¿Se puede usar `waitUntil` sin pasar el contexto a `createApp`? | | |
| A-E10-22 | ¿Funcionan las alarmas o temporizadores para cortar a los 30 minutos con la sala hibernada? | | |
| A-E10-23 | ¿Permite el plugin de Vitest abrir sockets contra la clase y disparar su alarma? | | |
| A-E10-24 | ¿Se despliega la clase con una migración de clase y reenvía WebSockets el servidor de desarrollo? | | |
| A-E10-25 | ¿Permite la CSP actual `wss` al mismo origen en Safari? | | |
| A-E10-26 | ¿Deja la plataforma de registrar mensajes y adjuntos por su cuenta? | | |
| A-E10-27 | ¿Se puede saber dónde se ejecuta la sala y fijarla en la jurisdicción `eu`? | | |
| A-E10-28 | ¿Se detecta una conexión muerta con latido de 30 s y cierre a los dos perdidos? | | |
| A-E10-29 | Ante un error de la sala como el de una cuota agotada (simulado), ¿puede la web volver al sondeo? | | |

### Una hora con dos móviles en red móvil

| Móvil y navegador | Caídas | Reconexiones fallidas | Con la pantalla apagada | Al cambiar de red |
|---|---|---|---|---|
| | | | | |
| | | | | |

### Decisiones de diseño y valores de trabajo

| Qué | Confirmado o corregido | Nota |
|---|---|---|
| AD-120 | | |
| AD-121 | | |
| AD-122 | | |
| AD-123 | | |
| AD-124 | | |
| AD-125 | | |
| AD-126 | | |
| AD-127 | | |
| AD-128 | | |
| AD-129 | | |
| Esperas de reconexión (1, 2, 5, 15 y 60 s) | | |
| 1 KiB y 10 mensajes en 10 s | | |
| Cierre a los 30 minutos | | |
| Latido de 30 s y cierre a los dos perdidos | | |
| 3 conexiones por Miembro | | |

### Dictamen

- Dictamen («seguir», «ajustar» o «parar»):
- Cambio de diseño, si es «ajustar»:
- Decisión del responsable de producto, si hay que pagar:
- Fecha y rol de quien firma:

### Limpieza

| Elemento | Borrado (fecha) |
|---|---|
| Worker `caromagotchi-live-spike` | |
| Su D1 | |
| Sus secretos | |
| Su migración de clase | |

## Acceptance Criteria

1. **Candidate comparison:** «Resultado» compara las dos pasadas, con y sin latido, contra cada cuota y, si es «ajustar», el diseño recortado.
   Verify: tablas «Recursos» y «CPU, latencia y reconexiones» de este archivo.
2. **Working prototype:** El prototipo aguanta la carga y la hora con dos móviles sin tocar `preview` ni `production`.
   Verify: tablas rellenas de este archivo; el código del prototipo no se fusiona en `main`.
3. **Recorded decision:** Quedan escritos el dictamen y AD-120 a AD-129 confirmados o corregidos.
   Verify: «Dictamen» de este archivo, el arch-epic de E10 y una línea `Decision:` en las Notes de `_bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/epic-juntos-en-directo.md`.
4. **Owner sign-off:** El responsable de producto confirma el dictamen y, si hay que pagar, la decisión de seguir o no.
   Verify: rol, fecha y decisión en «Dictamen».

**Verify:** Este archivo tiene rellenas las tablas de «Resultado», con dictamen, sí o no en cada supuesto, AD-120 a AD-129 confirmados o corregidos y la limpieza fechada.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/epic-juntos-en-directo.md, section Requirements
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-1, AD-18, AD-21 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/arch-epic-juntos-en-directo.md (AD-120 a AD-129)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/contract.yaml

## Notes

- Orden de construcción: primera entrada; espera a 7.2, a 8.2 y a la condición de inicio del PRD. No va en paralelo con ninguna otra entrada de E10.
- El prototipo vive en una rama desechable: no choca con `wrangler.jsonc` de `main`.
- Pasos de persona: la precondición, desplegar, lanzar la carga, leer el panel de uso, la hora con dos móviles, firmar el dictamen y limpiar.
- Assumption: las cuotas citadas son las de la columna; el spike las contrasta con la documentación vigente y lee allí las que faltan.
- Assumption: la carga de 30 conexiones y 2 000 avisos al día representa un clan de unos 30 Miembros.
- Assumption: la estimación de producción de la columna (40 Miembros) ya gasta 2,4 millones de filas leídas, un 48 % de la cuota. Se usa el uso medido en producción; si se pareciera a la estimación, casi cualquier relectura llevaría a «ajustar».
