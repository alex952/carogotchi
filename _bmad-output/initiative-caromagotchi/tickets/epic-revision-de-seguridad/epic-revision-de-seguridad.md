---
type: epic
title: "Revisión de seguridad en profundidad"
parent: initiative-caromagotchi
covers: ["CAP-1", "CAP-8"]
okrs: [OKR-5]
invariants: [INV-1, INV-2, INV-4, INV-6, INV-7, INV-8, INV-10, INV-11]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md"]
companions: ["_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md"]
after: []
refined: false
risk: high
---

# Revisión de seguridad en profundidad

## Decisiones

La petición del responsable de producto, del 2027-01-01: «dado la naturaleza pública de la aplicación, abre un epic nuevo para revisión de seguridad en profundidad, revisando los ejes más habituales de inseguridades».

- **D-E11-01:** El orden es E09, E12, E11, la historia 1.6 y, tras el lanzamiento, E10. E12 (códigos QR para unirse a una Familia y para crear una Familia nueva en el Clan) va antes para que la revisión cubra también sus enlaces de invitación; la 1.6 va después porque abrir `production` es el momento en que el riesgo se vuelve real. **Decidido por el responsable de producto el 2027-01-01.**

Las siguientes las puede cambiar el responsable de producto.

- **D-E11-02:** E11 no es una revisión única: deja una ligera (dependencias, secretos, cabeceras, rutas y cuentas) que se repite tras E10 y de forma periódica, con lo automático como puerta de la CI. Alternativas: repetir la épica entera o nada. Motivo: con la 1.6 cada fusión en `main` publica, y E10 añade un canal nuevo. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E11-03:** Cinco severidades. Crítico y alto se arreglan dentro de la épica, con una prueba que falla antes, y cierran el paso a la 1.6; medio se arregla o lo acepta por escrito el responsable de producto; bajo e informativo se anotan. Alternativas: arreglarlo todo o dejar la decisión al final. Motivo: separa lo que impide abrir de lo que se puede decidir. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E11-04:** El detalle de un hallazgo sin arreglar vive en un registro privado que nunca se confirma en git (PQ-E11-4); lo público solo lleva su id. Alternativas: una rama o una incidencia del repositorio. Motivo: el repositorio, sus ramas, sus pull requests y sus registros de CI son públicos. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E11-05:** La lista de referencia es OWASP Top 10 2021, OWASP API Security Top 10 2023 y OWASP ASVS de nivel 1 y 2. Alternativas: solo el Top 10. Motivo: el Top 10 ordena y ASVS comprueba. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E11-06:** Lo que ataca se ejecuta en local o en `preview`, siempre con datos inventados, sin pruebas de carga contra un entorno desplegado y nunca en `production`. Alternativas: repetir en `production` antes de abrir. Motivo: `preview` tiene la misma forma y ningún dato real. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E11-07:** Catorce historias: el modelo de amenazas, once ejes, la prueba dinámica y el cierre. Alternativas: tres o cuatro historias grandes. Motivo: cada eje se lee, se ejecuta y se revisa de una vez, y diez de ellas no comparten archivos mientras solo leen. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E11-08:** Las historias 11.3, 11.9 y 11.11 esperan a la 1.9. Alternativas: revisar antes y repetir. Motivo: la 1.9 cambia el recuento de intentos, las repeticiones y las escrituras de la sesión. Decidido por el orquestador; pendiente de revisión del responsable de producto.

### Preguntas respondidas por el responsable de producto

Respondidas todas por el responsable de producto el 2027-01-01.

| ID | Pregunta | Afecta a | Respuesta |
| --- | --- | --- | --- |
| PQ-E11-1 | ¿Se quiere además una prueba de intrusión externa, hecha por personas? | El plazo de la 11.14 | No se quiere. La prueba dinámica la hacen agentes, solo contra `preview` |
| PQ-E11-2 | ¿Se pide consejo legal sobre datos de menores? | El cierre de la 11.10 | No. La 11.10 hace su inventario y dice qué no puede juzgar un agente, pero no se encarga ninguna consulta |
| PQ-E11-3 | ¿Nombra `SECURITY.md` un contacto? ¿Cuál? | La 11.12 | El responsable de producto, por los avisos privados de GitHub de este repositorio («Report a vulnerability», en la pestaña Security), que le llegan como dueño. Su correo no se escribe en ningún archivo |
| PQ-E11-4 | ¿Dónde vive el registro privado y quién más puede leerlo? | La 11.1 | En la carpeta local `.security/`, en la raíz del checkout principal, que git ignora por su archivo local de exclusiones y nunca se confirma. La leen solo el responsable de producto y los agentes de esta máquina |
| PQ-E11-5 | ¿Cada cuánto se repite la revisión ligera, además de tras E10? | La 11.14 | «Bianualmente», apuntado como cada seis meses, y tras E10. La guía es `docs/process/revision-de-seguridad-periodica.md` |
| PQ-E11-6 | ¿Qué parte del plan gratuito puede gastar un solo Miembro en su peor día? | La 11.9 | La mitad de la cuota diaria como máximo |
| PQ-E11-7 | ¿Qué se borra cuando una Familia se va o lo pide para un niño? | La 11.10 y la 1.6, que ya lo preguntaba | Nada especial: no hay datos personales más allá del nombre, que puede ser inventado. Basta lo que ya existe; la 11.10 comprueba que es cierto |

## Description

Revisión del sistema entero antes de que entren familias reales: código, configuración, dependencias, historial de git, cuentas y personas. La pidió el responsable de producto y no está en el Epic Map del PRD.

**Por qué ahora.** El repositorio y los registros de CI son públicos, la dirección del juego también lo será, los datos son de menores y la 1.6 abre `production` por primera vez. Cada historia construida tuvo su revisión, pero siempre sobre su propio cambio. Nadie ha mirado todavía el conjunto, la cadena de suministro, la configuración desplegada ni el historial.

**Qué añade.** Un modelo de amenazas, una comprobación por cada eje habitual de inseguridad, los arreglos que salgan, una guía de incidentes y una puerta de seguridad para la 1.6. No añade funciones al juego.

## Outcome

Las familias entran en un juego cuyos riesgos conocidos están cerrados o aceptados por escrito por el responsable de producto, sin ninguno crítico ni alto abierto.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-5 | **Coste de funcionamiento:** coste mensual total de alojamiento y servicios | 0 | ≤ 5 € | ≤ 1 € | 0 € | Factura mensual del proveedor, leída por el Administrador del Clan | S9 |

E11 protege OKR-5 y su contramétrica (el juego no está parado más de un día completo en un mes); no añade instrumentación. Banda objetivo: Excellent.

## Invariants

- **INV-1 – Acceso solo del clan:** SI una petición no pertenece a la sesión de un Miembro, ENTONCES el Sistema deberá denegar el acceso a los datos del Clan. Única excepción: tras presentar un Código de Familia válido, se ven los nombres y avatares de esa Familia para elegir perfil (A-6).
- **INV-2 – Sin registro público:** SI una persona intenta crear un perfil sin un Código de Familia válido, ENTONCES el Sistema deberá rechazar la creación.
- **INV-4 – Sin texto libre entre Miembros:** El Sistema deberá limitar la comunicación entre Miembros a Emotes predefinidos. Los nombres de Miembro y de Carogotchi son etiquetas, no mensajes (A-7).
- **INV-6 – Datos personales mínimos:** El Sistema deberá guardar como únicos datos personales de un Miembro su nombre visible y su avatar. El PIN es una credencial y nunca se muestra.
- **INV-7 – Cada uno cuida lo suyo:** SI un Miembro intenta modificar un Carogotchi ajeno por una vía distinta de una Interacción, ENTONCES el Sistema deberá rechazar el cambio.
- **INV-8 – Interacciones con límite:** SI un Miembro supera el Límite diario de un tipo de Interacción, ENTONCES el Sistema deberá rechazar esa Interacción.
- **INV-10 – Estado compartido único:** El Sistema deberá resolver toda acción contra el estado compartido del Clan, nunca contra una copia guardada en un dispositivo. Esta regla deja abierto el camino al tiempo real (A-8).
- **INV-11 – Administración acotada:** SI un Administrador de Familia intenta gestionar a un Miembro de otra Familia, ENTONCES el Sistema deberá rechazar la operación.

## Alcance por ejes

| Historia | Eje | Estándares |
| --- | --- | --- |
| 11.1 | Modelo de amenazas | Top 10 2021: A04. API 2023: API9. ASVS 5.0: V15 y el reparto de todos los capítulos |
| 11.2 | Control de acceso | Top 10 2021: A01 y A04. API 2023: API1, API3, API5 y API9. ASVS 5.0: V8 y V4 |
| 11.3 | Autenticación y sesión | Top 10 2021: A07. API 2023: API2 y API6. ASVS 5.0: V6 y V7 |
| 11.4 | Inyección y entradas | Top 10 2021: A03 y A10. API 2023: API7, API8 y API10. ASVS 5.0: V1, V2 y V5 |
| 11.5 | Seguridad en el navegador | Top 10 2021: A05 y A08. API 2023: API8. ASVS 5.0: V3 y V14 |
| 11.6 | Criptografía y secretos | Top 10 2021: A02. API 2023: API2 y API8. ASVS 5.0: V11, V13 y V14 |
| 11.7 | Configuración y despliegue | Top 10 2021: A05. API 2023: API8 y API9. ASVS 5.0: V12, V13 y V16 |
| 11.8 | Cadena de suministro y CI/CD | Top 10 2021: A06 y A08. API 2023: API10. ASVS 5.0: V13 y V15 |
| 11.9 | Abuso, disponibilidad y coste | Top 10 2021: A04. API 2023: API4 y API6. ASVS 5.0: V2 y V4 |
| 11.10 | Privacidad y protección de datos | Top 10 2021: A01, A02 y A04. API 2023: API3. ASVS 5.0: V14 y V16. RGPD como guía proporcionada, no como dictamen |
| 11.11 | Abuso de las reglas | Top 10 2021: A04. API 2023: API6. ASVS 5.0: V2 y V15 |
| 11.12 | Vigilancia y respuesta | Top 10 2021: A09. API 2023: API8 y API9. ASVS 5.0: V16 |
| 11.13 | Prueba dinámica | Todo lo anterior, comprobado desde fuera. API 2023: API1 a API9. ASVS 5.0: verificación de nivel 2 en lo que se puede probar sin código |
| 11.14 | Cierre y puerta de seguridad | Todos los puntos de `docs/security/cobertura.md` |

Los enlaces de invitación y los códigos QR de E12 se revisan en el modelo de amenazas (11.1), el acceso (11.2), la autenticación (11.3), los secretos en la URL (11.5 y 11.6), el abuso (11.9) y la prueba dinámica (11.13).

**Lo que queda fuera:** ver Boundaries.

## Cómo se tratan los hallazgos

| Severidad | Qué es aquí | Qué se hace | Quién lo cierra |
| --- | --- | --- | --- |
| Crítico | Una persona ajena lee o cambia datos del clan, entra como otro o publica código | Se para la historia en curso y se arregla ya | Agente independiente, con la prueba |
| Alto | Lo mismo, pero hace falta ser del clan, tener un pase o que se den condiciones; o parar el juego a todos con poco esfuerzo | Se arregla dentro de E11 | Agente independiente, con la prueba |
| Medio | Daño limitado a una persona, reversible o difícil de aprovechar | Se arregla o se acepta por escrito | Responsable de producto |
| Bajo | Falta una capa de defensa sin un camino de ataque conocido | Se anota; se arregla si cuesta poco | Orquestador |
| Informativo | Observación o mejora | Se anota | Orquestador |

1. **Ficha.** Todo hallazgo tiene id `H-11.n-NN`, severidad, `archivo:línea`, escenario, evidencia que otra persona pueda repetir, estándar y estado. La severidad la propone quien lo encuentra y la confirma un segundo agente que lo reproduce.
2. **Registro privado.** Las fichas, las salidas de las herramientas y las pruebas de ataque viven en `.security/`, en la raíz del checkout principal. Git la ignora por el archivo local de exclusiones, no por `.gitignore`, y nunca se confirma. La variable de terminal `CARO_SECURITY_DIR` lleva su ruta completa, que no se escribe en ningún archivo.
3. **Nada abierto en público.** Hasta que su arreglo esté fusionado, un hallazgo no se describe en un commit, el nombre de una rama, una pull request, una incidencia, un registro de CI, un archivo de resultado ni un ticket. Se nombra por su id.
4. **Arreglo.** Primero una prueba que falla, enseñada en local. La prueba y el arreglo se suben juntos, con todas las puertas en verde, y la pull request se fusiona sin esperar al resto de la historia. Si no cabe en la historia, entra como `bug` de esta épica con un título neutro.
5. **Después de abrir `production`.** Un arreglo crítico o alto se prepara en un aviso privado de GitHub con su copia privada, no en una rama pública.
6. **Qué se publica.** Con el arreglo fusionado, el archivo de resultado de la historia cuenta qué se encontró y cómo se cerró. Al final, `docs/security/informe-e11.md` resume método, alcance y arreglos. Lo aceptado sin arreglar se publica solo como número por severidad; su detalle sigue en el registro privado.

## Requirements

**Historia 11.1 – Se sabe qué proteger, de quién y en qué orden**

- **E11-REQ-01 – Modelo del sistema:** WHEN termina la historia, la revisión deberá dejar en `docs/security/modelo-de-amenazas.md` los activos, los actores, las fronteras de confianza con un diagrama y, por cada frontera, las seis categorías STRIDE con su defensa o «no aplica» con el motivo.
- **E11-REQ-02 – Actores mínimos:** La revisión deberá incluir como actores a un niño curioso, un hermano en una tableta compartida, un familiar que ya no es del clan, una persona ajena con el repositorio público, un Miembro malicioso, quien encuentra un enlace de invitación que no era para él, un administrador que abusa de su cargo y quien consiga una cuenta de GitHub o de Cloudflare.
- **E11-REQ-03 – Orden de la revisión:** WHEN el modelo está completo, la revisión deberá dar a cada amenaza una probabilidad, un impacto y la historia de E11 que la comprueba, y ajustar con ello el orden de las entradas que aún no han empezado.
- **E11-REQ-04 – Registro privado:** WHILE un hallazgo no tiene su arreglo fusionado, la revisión deberá guardar su detalle solo en el registro privado, que git ignora y nunca se confirma, y nombrarlo en lo público solo por su id.
- **E11-REQ-05 – Ficha de hallazgo:** WHEN se confirma un hallazgo, la revisión deberá anotarlo en el registro privado con id `H-11.n-NN`, severidad, `archivo:línea`, escenario, evidencia que otra persona pueda repetir, estándar y estado.
- **E11-REQ-06 – Cobertura de estándares:** La revisión deberá mantener en `docs/security/cobertura.md` una fila por cada punto de OWASP Top 10 2021, de OWASP API Security Top 10 2023 y de ASVS de nivel 1 y 2, con la historia que lo comprueba o «no aplica» con el motivo.

**Historia 11.2 – Nadie ve ni cambia lo que no le toca**

- **E11-REQ-07 – Ruta con política:** El Sistema deberá tener una acción de la tabla de política por cada ruta registrada y ninguna ruta que se sirva sin pasar por ella.
- **E11-REQ-08 – Matriz por papel:** WHEN se prueba cada ruta sin cookies, con pase, con PIN temporal, como Miembro, como Administrador de Familia, como Administrador del Clan, con la sesión de un retirado y como operador, el Sistema deberá responder en cada caso lo que dice la política.
- **E11-REQ-09 – Objeto ajeno:** IF una petición nombra el id de un Miembro, una Familia, un Carogotchi, un Huevo o un Objeto que no le corresponde, THEN el Sistema deberá responder según la política sin cambiar nada ni confirmar más de lo que la arquitectura acepta (INV-7, INV-11).
- **E11-REQ-10 – Campos de más:** IF una petición lleva campos que su contrato no declara, THEN el Sistema deberá rechazarla o ignorarlos sin ningún efecto.
- **E11-REQ-11 – Campos de la respuesta:** El Sistema deberá devolver a cada papel solo los campos de su contrato, y cada campo que hable de otra persona deberá tener su motivo escrito (INV-1, INV-6).
- **E11-REQ-12 – Ruta de operador:** IF una ruta de operador se llama sin el secreto configurado o con un token erróneo, THEN el Sistema deberá responder igual que a una ruta que no existe (AD-15).
- **E11-REQ-13 – Invitación con alcance:** WHEN se usa un enlace de invitación o un código QR de E12, el Sistema deberá permitir solo lo que esa invitación concede, en la Familia o el Clan para el que se creó, y solo a quien la política deje crearla o anularla (INV-1, INV-2, INV-11).

**Historia 11.3 – El código, el PIN y la sesión resisten a quien insiste**

- **E11-REQ-14 – Coste de adivinar:** WHEN termina la historia, la revisión deberá tener calculado y medido en local cuántos intentos por hora y por día admite cada vía contra un código y contra un PIN, también repartidos entre direcciones, dispositivos y sesiones.
- **E11-REQ-15 – Sin enumerar:** IF un código, un perfil o un PIN no es válido, THEN el Sistema deberá responder sin dar por el cuerpo, el estado o el tiempo más información que la que aceptan AD-12 y AD-13.
- **E11-REQ-16 – Bloqueo como arma:** WHEN alguien bloquea a propósito el perfil de otro, el Sistema deberá permitir recuperarlo por una vía probada, y la revisión deberá anotar cuánto cuesta el bloqueo, cuánto dura y quién lo deshace.
- **E11-REQ-17 – Fin de la sesión:** WHEN ocurre cualquiera de los sucesos que cierran sesiones según AD-14, el Sistema deberá rechazar desde ese momento la cookie anterior, y nunca deberá aceptar un token que no haya creado él.
- **E11-REQ-18 – Cookies:** El Sistema deberá enviar las cookies de sesión y de pase con los atributos y la duración de AD-12 y AD-14, también al borrarlas.
- **E11-REQ-19 – Dispositivo compartido y recuperación:** WHEN se recorren de principio a fin la tableta compartida, el PIN temporal, la reactivación y el rescate del operador, el Sistema deberá dejar entrar solo al dueño del perfil y con la duración de sesión que le toca.
- **E11-REQ-20 – Invitaciones que resisten:** IF un enlace o un código QR de E12 está adivinado a ciegas, caducado, anulado o ya usado según su diseño, THEN el Sistema deberá no abrir nada ni decir si existió, con un coste de adivinar no menor que el de un Código de Familia.

**Historia 11.4 – Ningún texto que entra se convierte en código**

- **E11-REQ-21 – SQL con valores enlazados:** El Sistema deberá pasar a D1 todo valor de fuera como parámetro enlazado, y todo fragmento de SQL compuesto deberá salir de constantes del código.
- **E11-REQ-22 – Validar en la frontera:** WHEN llega una petición, el Sistema deberá validar con un esquema o un análisis cerrado el cuerpo, los parámetros, la consulta, las cookies y las cabeceras que usa, antes de usarlos.
- **E11-REQ-23 – Nombres hostiles:** WHEN un nombre de Miembro, Carogotchi, Familia o Clan contiene marcas, entidades, caracteres de dirección, invisibles o combinados, el Sistema deberá rechazarlo o pintarlo como texto en todas las pantallas, también en los textos `aria` y en los títulos.
- **E11-REQ-24 – Entradas costosas:** IF un cuerpo es mayor o más profundo de lo previsto, o un texto busca el peor caso de una expresión regular, THEN el Sistema deberá rechazarlo dentro del presupuesto de CPU de la petición.
- **E11-REQ-25 – Sin salidas ni ejecución:** El Sistema deberá no hacer peticiones a direcciones que vengan de fuera, no evaluar texto como código, no formar cabeceras ni rutas de archivo con texto de una persona y no mezclar claves ajenas en objetos propios.

**Historia 11.5 – El navegador solo ejecuta y guarda lo que es del juego**

- **E11-REQ-26 – CSP probada:** WHEN la página intenta cargar o ejecutar algo que la CSP no permite, el navegador deberá bloquearlo, y cada directiva deberá tener su motivo escrito.
- **E11-REQ-27 – Cabeceras decididas:** El Sistema deberá enviar en la página, los archivos y la API las cabeceras de seguridad que fije la revisión, y cada cabecera habitual que no se envíe deberá tener su motivo escrito.
- **E11-REQ-28 – Petición de otro sitio:** IF un `POST` llega desde otro origen, sin `Origin`, desde un formulario o con otro tipo de contenido, THEN el Sistema deberá rechazarlo, y ninguna respuesta deberá autorizar la lectura desde otro origen ni su carga en un marco.
- **E11-REQ-29 – Qué queda en el dispositivo:** El Sistema deberá dejar en el dispositivo solo las cookies, las preferencias y el armazón descritos en la arquitectura, sin tokens legibles por la web, nombres ni datos del juego (INV-6, INV-10).
- **E11-REQ-30 – Service worker acotado:** IF una petición es de `/api`, de otro origen o una respuesta no es del armazón, THEN el service worker deberá no guardarla ni servirla, y el apagado deberá retirarlo del dispositivo.
- **E11-REQ-31 – Solo recursos y destinos propios:** El Sistema deberá cargar fuentes, imágenes, estilos y guiones solo de su origen y no deberá llevar a una dirección externa por un parámetro de la URL.
- **E11-REQ-32 – Secretos en la URL:** WHEN se abre un enlace de invitación de E12, el Sistema deberá no dejar su secreto en la barra de direcciones después de leerlo ni enviarlo en `Referer`, a una caché, a un registro o a otro origen.

**Historia 11.6 – Los secretos no están a la vista y se pueden cambiar**

- **E11-REQ-33 – Inventario criptográfico:** WHEN termina la historia, la revisión deberá tener una fila por cada hash, firma y token, incluidos los de las invitaciones de E12, con su algoritmo, su clave, su prefijo de separación, lo que protege y lo que ocurre si se filtra.
- **E11-REQ-34 – Azar y comparación:** El Sistema deberá generar todo token, código, sal y PIN temporal con el generador criptográfico de la plataforma y sin sesgo, y comparar en tiempo constante todo valor secreto o justificar por qué no hace falta.
- **E11-REQ-35 – Cambio de `AUTH_PEPPER`:** WHEN hay que cambiar `AUTH_PEPPER`, quien mantiene el juego deberá poder seguir un procedimiento escrito y ensayado que diga qué deja de valer, cómo vuelve a entrar cada Familia y cuánto se tarda.
- **E11-REQ-36 – Historial sin secretos:** La revisión deberá analizar todos los commits que se alcanzan desde cualquier referencia del repositorio remoto, incluidas las de pull requests cerradas, sin dejar ningún secreto válido ni dato personal sin resolver.
- **E11-REQ-37 – Registros públicos sin secretos:** La revisión deberá analizar los registros y artefactos de CI que GitHub conserva y la salida de despliegue sin dejar ningún secreto válido, dato personal ni dirección real sin resolver.
- **E11-REQ-38 – Revocar primero:** IF aparece un secreto real publicado, THEN una persona deberá revocarlo y sustituirlo antes de intentar borrarlo del historial.

**Historia 11.7 – Cada entorno enseña solo lo que debe**

- **E11-REQ-39 – Configuración con motivo:** La revisión deberá dejar una tabla con cada clave de `wrangler.jsonc` por entorno, su valor efectivo y su motivo, y la configuración que la historia 1.6 debe dar a `production`.
- **E11-REQ-40 – Direcciones esperadas:** El Sistema deberá responder solo en las direcciones públicas previstas para cada entorno, sin direcciones por versión.
- **E11-REQ-41 – Cuenta de Cloudflare:** WHEN se prepara la apertura, una persona deberá confirmar el segundo factor de cada acceso, quién es miembro de la cuenta, el alcance y la caducidad de cada token y quién puede desplegar, leer D1 y leer registros.
- **E11-REQ-42 – Errores sin detalles:** IF una petición falla, THEN el Sistema deberá responder con el envoltorio de error, sin pila, SQL, rutas de archivo ni versiones.
- **E11-REQ-43 – Métodos y caché:** IF una ruta recibe un método que no admite, THEN el Sistema deberá rechazarlo sin efectos, y toda respuesta de la API deberá impedir que se guarde en una caché compartida.
- **E11-REQ-44 – `preview` aislado:** El Sistema deberá tener en `preview` una base, unos secretos y un limitador propios, de modo que tomar `preview` no dé acceso a `production`.

**Historia 11.8 – Lo que se publica es lo que se ha revisado**

- **E11-REQ-45 – Dependencias sin avisos:** La revisión deberá contrastar todo el archivo de bloqueo con las bases públicas de avisos, y cada aviso alto o crítico deberá acabar actualizado o con la prueba de que no afecta.
- **E11-REQ-46 – Origen e instalación:** El Sistema deberá instalar solo versiones fijadas con su huella desde el registro previsto, y cada paquete con permiso para ejecutar guiones al instalarse deberá tener su motivo escrito.
- **E11-REQ-47 – Acciones de terceros:** La revisión deberá dejar por cada acción de GitHub su origen, la forma en que se fija su versión, los permisos que recibe y el motivo, según la guía de seguridad de GitHub Actions.
- **E11-REQ-48 – Pull request de un fork:** IF una pull request viene de un fork, THEN la integración continua deberá ejecutarla sin secretos, sin permiso de escritura, sin desplegar y sin dejar cachés que use después un flujo con permisos.
- **E11-REQ-49 – Permisos mínimos:** La integración continua deberá dar a cada trabajo solo los permisos y secretos que usa, sin ejecutar como orden ningún texto que venga de una pull request.
- **E11-REQ-50 – Ajustes del repositorio:** WHEN se prepara la apertura, una persona deberá confirmar la protección de `main`, quién puede aprobar, fusionar y lanzar flujos a mano, y la política de aprobación de flujos de forks.
- **E11-REQ-51 – Salida repetible:** WHEN se compila dos veces el mismo commit en limpio, la compilación deberá producir los mismos archivos o la revisión deberá explicar cada diferencia.

**Historia 11.9 – El juego aguanta a quien quiere pararlo**

- **E11-REQ-52 – Límite por ruta:** La revisión deberá dejar una tabla con cada ruta, su límite por cliente, por Miembro o por Día del Clan y, si no tiene, el motivo.
- **E11-REQ-53 – Coste sin sesión:** WHEN se llama a una ruta sin sesión, el Sistema deberá gastar como mucho las filas y la CPU que la revisión fije como aceptables, medidas en local por petición.
- **E11-REQ-54 (OKR-5) – Peor día:** WHEN un solo Miembro repite durante un día las peticiones más caras que su sesión permite, el Sistema deberá quedarse en la mitad de la cuota diaria del plan gratuito como máximo, con coste 0 € (PQ-E11-6).
- **E11-REQ-55 – Crecimiento acotado:** La revisión deberá dejar por cada tabla quién puede hacerla crecer, cuánto al día y qué la limpia, contra los 500 MB de D1.
- **E11-REQ-56 – Plan agotado:** IF se agota una cuota diaria, THEN el Sistema deberá volver solo cuando se renueve, sin lotes a medias ni datos incoherentes.
- **E11-REQ-57 – Altas y extracción:** La revisión deberá medir cuántos perfiles se pueden crear con un código válido y cuánto del clan puede extraer un Miembro de forma automática, con el resultado aceptado o limitado.
- **E11-REQ-58 – Invitaciones en masa:** La revisión deberá medir cuántas Familias, perfiles e invitaciones se pueden crear con una invitación de E12 reenviada fuera del clan, con el resultado aceptado o limitado.

**Historia 11.10 – Los datos de los niños son pocos, tienen plazo y se pueden borrar**

- **E11-REQ-59 – Inventario de datos:** WHEN termina la historia, la revisión deberá tener una fila por cada columna, registro, copia y dato del dispositivo que hable de una persona, con su motivo, quién lo lee, su plazo y cómo se borra.
- **E11-REQ-60 – Solo lo necesario:** IF un dato personal no tiene un motivo que el juego use hoy, THEN el Sistema deberá dejar de guardarlo o el responsable de producto deberá aceptarlo por escrito.
- **E11-REQ-61 – Solo el nombre:** La revisión deberá comprobar en la base y en los registros que el nombre, que puede ser inventado, es el único dato personal, mirando también los avatares de la lista fija, los nombres de Carogotchi y la Actividad, informar de todo lo que lo contradiga y describir qué hace hoy retirar a un Miembro, sin añadir un proceso de borrado (PQ-E11-7).
- **E11-REQ-62 – Lo que se deduce de otro:** La revisión deberá anotar qué puede saber o deducir un Miembro sobre otro, de su Familia o de otra, sumando todas las pantallas y respuestas, y el responsable de producto deberá aceptar o cambiar cada punto.
- **E11-REQ-63 – Registros sin personas:** El Sistema deberá escribir en sus registros solo los campos de AD-16, comprobado sobre la salida real tras recorrer todas las rutas, también las que fallan.
- **E11-REQ-64 – Copias:** La revisión deberá fijar para la historia 1.6 quién puede leer una copia, con qué clave, dónde vive y cuándo se borra.
- **E11-REQ-65 – Lo que no juzga un agente:** La revisión deberá entregar una lista corta de lo que un agente no puede juzgar, como el consentimiento de los menores o si se aplica la excepción doméstica del RGPD, dicho con claridad y sin encargar una consulta legal (PQ-E11-2).

**Historia 11.11 – Las reglas del juego aguantan a quien hace trampas**

- **E11-REQ-66 – Premios y límites:** WHEN se combinan Ayudas, Regalos, Citas, Huevos, rachas, Objetos y ranking de cualquier forma válida, el Sistema deberá dar como mucho lo que permiten las reglas y los Límites diarios (INV-8).
- **E11-REQ-67 – Carreras:** IF llegan a la vez comandos que compiten por el mismo límite, premio, Objeto o plaza, THEN el Sistema deberá confirmar solo los que caben, sin perder ni duplicar nada.
- **E11-REQ-68 – Repeticiones:** IF un comando se repite con el mismo id, desde otra sesión o con otro contenido, THEN el Sistema deberá aplicarlo como mucho una vez y nunca devolver la respuesta guardada de otra persona.
- **E11-REQ-69 – Tiempo:** El Sistema deberá usar solo su propio reloj y la zona horaria del Clan, también en el cambio de día, en el cambio de hora y al retirar y reactivar a un Miembro.
- **E11-REQ-70 – Fastidiar a otro:** La revisión deberá anotar qué puede hacer un Miembro para perjudicar a otro dentro de las reglas, quién lo nota y cómo se deshace, y el responsable de producto deberá aceptar o cambiar cada punto.

**Historia 11.12 – Un ataque se nota y se sabe qué apagar**

- **E11-REQ-71 – Señal por amenaza:** La revisión deberá anotar por cada amenaza alta del modelo qué señal deja, dónde se lee, cuánto se conserva y qué no se vería.
- **E11-REQ-72 – Aviso:** WHEN ocurre una de las señales que la revisión marque como urgentes, quien mantiene el juego deberá recibir un aviso sin mirar el panel, o la revisión deberá dejar escrito que se acepta no tenerlo.
- **E11-REQ-73 – Interruptores ensayados:** WHEN hay un incidente, quien mantiene el juego deberá poder cerrar todas las sesiones, anular códigos, cambiar `AUTH_PEPPER`, retirar el service worker, volver a una versión anterior y dejar de servir un entorno, cada uno con una orden exacta ya ensayada en `preview`.
- **E11-REQ-74 – Guía de incidentes:** La revisión deberá dejar en `docs/security/guia-de-incidentes.md` una guía de dos páginas como mucho: detectar, contener, arreglar, avisar a las familias y anotar.
- **E11-REQ-75 – Avisar en privado:** El repositorio deberá tener un `SECURITY.md` que nombre como contacto al responsable de producto a través de los avisos privados de GitHub («Report a vulnerability», en la pestaña Security) y diga qué se puede probar, qué no y en cuánto se responde, sin su correo ni direcciones reales del despliegue (PQ-E11-3).
- **E11-REQ-76 – Simulacro:** WHEN la guía está escrita, una persona que no la escribió deberá seguirla en un simulacro en `preview`, y la revisión deberá corregir lo que no se entienda.

**Historia 11.13 – El juego se ataca en `preview` antes de que lo haga otro**

- **E11-REQ-77 – Autorización:** WHEN va a empezar la prueba, una persona deberá autorizar por escrito la ventana, el objetivo y el volumen tras leer la política vigente de Cloudflare sobre pruebas en recursos propios.
- **E11-REQ-78 – Solo `preview`:** IF el objetivo no es la API local o la dirección de `preview` dada para la ventana, THEN los guiones de la prueba deberán negarse a empezar.
- **E11-REQ-79 – Escaneo:** WHEN se escanea `preview` sin sesión y con una sesión de cada papel, la revisión deberá clasificar cada alerta como hallazgo con ficha o falso positivo con motivo.
- **E11-REQ-80 – Entradas aleatorias:** WHEN cada ruta recibe entradas aleatorias generadas desde su esquema, válidas e inválidas, el Sistema deberá responder siempre con una respuesta de su contrato y nunca con un error interno.
- **E11-REQ-81 – Intrusión a mano:** La revisión deberá intentar cada recorrido de ataque que el modelo marque como alto, también los que empiezan en un enlace o un código QR de invitación de E12, encadenando lo encontrado en las historias anteriores, y anotar hasta dónde llegó.
- **E11-REQ-82 – Limpieza:** WHEN termina la ventana, una persona deberá borrar el secreto de operador y vaciar `preview`, y la revisión deberá confirmar que no queda nada de la prueba.

**Historia 11.14 – El juego abre con los riesgos cerrados o aceptados**

- **E11-REQ-83 – Arreglos demostrados:** WHEN un hallazgo crítico o alto se da por cerrado, la revisión deberá tener una prueba que falla sin el arreglo y pasa con él, repetida por un agente que no lo escribió.
- **E11-REQ-84 – Medios decididos:** WHEN se cierra la épica, cada hallazgo medio deberá estar arreglado o aceptado por escrito por el responsable de producto, con fecha y motivo.
- **E11-REQ-85 – Riesgo residual:** La revisión deberá entregar al responsable de producto una sola lista con todo lo aceptado, lo bajo y lo informativo, y registrar su respuesta.
- **E11-REQ-86 – Puerta cerrada:** IF queda un hallazgo crítico o alto sin cerrar, THEN la historia 1.6 no deberá abrir `production`.
- **E11-REQ-87 – Puerta de la 1.6:** La revisión deberá añadir a la historia 1.6 una lista de comprobación con la configuración, la cuenta, los ajustes del repositorio, las copias, las cabeceras y la revisión del propio cambio de la 1.6.
- **E11-REQ-88 – Informe público:** WHEN los arreglos están fusionados, la revisión deberá publicar en `docs/security/informe-e11.md` qué se revisó, con qué método y qué se arregló, sin detalles de nada que siga abierto.
- **E11-REQ-89 – Revisión que se repite:** La revisión deberá poner al día `docs/process/revision-de-seguridad-periodica.md`, la revisión ligera de dependencias, secretos, cabeceras, rutas y cuentas, con la parte automática en la CI, para repetirla cada seis meses y tras E10 (PQ-E11-5).
- **E11-REQ-90 – Cobertura completa:** WHEN se cierra la épica, `docs/security/cobertura.md` no deberá tener ninguna fila sin comprobar.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Se sabe qué proteger, de quién y en qué orden | E11-REQ-01, E11-REQ-02, E11-REQ-03, E11-REQ-04, E11-REQ-05, E11-REQ-06 | INV-1, INV-6 |  |
| **S2** | Nadie ve ni cambia lo que no le toca | E11-REQ-07, E11-REQ-08, E11-REQ-09, E11-REQ-10, E11-REQ-11, E11-REQ-12, E11-REQ-13 | INV-1, INV-2, INV-6, INV-7, INV-11 |  |
| **S3** | El código, el PIN y la sesión resisten a quien insiste | E11-REQ-14, E11-REQ-15, E11-REQ-16, E11-REQ-17, E11-REQ-18, E11-REQ-19, E11-REQ-20 | INV-1, INV-2, INV-6 |  |
| **S4** | Ningún texto que entra se convierte en código | E11-REQ-21, E11-REQ-22, E11-REQ-23, E11-REQ-24, E11-REQ-25 | INV-4, INV-6 |  |
| **S5** | El navegador solo ejecuta y guarda lo que es del juego | E11-REQ-26, E11-REQ-27, E11-REQ-28, E11-REQ-29, E11-REQ-30, E11-REQ-31, E11-REQ-32 | INV-1, INV-6, INV-10 |  |
| **S6** | Los secretos no están a la vista y se pueden cambiar | E11-REQ-33, E11-REQ-34, E11-REQ-35, E11-REQ-36, E11-REQ-37, E11-REQ-38 | INV-1, INV-6 |  |
| **S7** | Cada entorno enseña solo lo que debe | E11-REQ-39, E11-REQ-40, E11-REQ-41, E11-REQ-42, E11-REQ-43, E11-REQ-44 | INV-1, INV-6 |  |
| **S8** | Lo que se publica es lo que se ha revisado | E11-REQ-45, E11-REQ-46, E11-REQ-47, E11-REQ-48, E11-REQ-49, E11-REQ-50, E11-REQ-51 | INV-1 |  |
| **S9** | El juego aguanta a quien quiere pararlo | E11-REQ-52, E11-REQ-53, E11-REQ-54, E11-REQ-55, E11-REQ-56, E11-REQ-57, E11-REQ-58 | INV-1, INV-2, INV-8 | OKR-5 |
| **S10** | Los datos de los niños son pocos, tienen plazo y se pueden borrar | E11-REQ-59, E11-REQ-60, E11-REQ-61, E11-REQ-62, E11-REQ-63, E11-REQ-64, E11-REQ-65 | INV-1, INV-6 |  |
| **S11** | Las reglas del juego aguantan a quien hace trampas | E11-REQ-66, E11-REQ-67, E11-REQ-68, E11-REQ-69, E11-REQ-70 | INV-7, INV-8, INV-10, INV-11 |  |
| **S12** | Un ataque se nota y se sabe qué apagar | E11-REQ-71, E11-REQ-72, E11-REQ-73, E11-REQ-74, E11-REQ-75, E11-REQ-76 | INV-6 |  |
| **S13** | El juego se ataca en `preview` antes de que lo haga otro | E11-REQ-77, E11-REQ-78, E11-REQ-79, E11-REQ-80, E11-REQ-81, E11-REQ-82 | INV-1, INV-2, INV-6, INV-7, INV-8, INV-11 |  |
| **S14** | El juego abre con los riesgos cerrados o aceptados | E11-REQ-83, E11-REQ-84, E11-REQ-85, E11-REQ-86, E11-REQ-87, E11-REQ-88, E11-REQ-89, E11-REQ-90 | INV-1, INV-6 |  |

## Done when

- El modelo de amenazas cubre el sistema construido, E12 incluida, y `docs/security/cobertura.md` no tiene ninguna fila sin comprobar.
- No queda ningún hallazgo crítico ni alto abierto, y cada uno tiene una prueba que falla sin su arreglo.
- Cada hallazgo medio está arreglado o aceptado por escrito, con fecha, por el responsable de producto.
- El historial completo, los registros de CI y las dependencias están analizados, sin ningún secreto válido ni aviso alto sin resolver.
- Una persona ha seguido la guía de incidentes en un simulacro y `SECURITY.md` dice cómo avisar en privado.
- La historia 1.6 lleva su puerta de seguridad y el peor día de un Miembro cabe en el plan gratuito (OKR-5).

## Plan de oleadas

Propuesta al abrir la épica; la fase 2 de `docs/process/epic-loop.md` la confirma tras la 11.1. El orden y las dependencias mandan en `tickets/tickets.toml`.

### Grafo y orden

```mermaid
flowchart LR
  E9["9.2 (E09)"] --> S1["11.1 Amenazas"]
  E12["12.3 (E12)"] --> S1
  S1 --> EJES["11.2 a 11.11, los diez ejes"]
  E19["1.9 (E01)"] --> EJES
  EJES --> S12["11.12 Vigilancia y respuesta"]
  EJES --> S13["11.13 Prueba dinámica"]
  S12 --> S14["11.14 Cierre y puerta"]
  S13 --> S14
  EJES --> S14
  S14 --> E16["1.6 Producción (E01)"]
```

*Las dependencias exactas de cada historia están en la tabla.*

### Oleadas

| Oleada | Historia | Tras | Riesgo | Persona |
| --- | --- | --- | --- | --- |
| 1 | 11.1 Se sabe qué proteger, de quién y en qué orden | 9.2, 12.3 | Alto | Sí |
| 2 | 11.2 Nadie ve ni cambia lo que no le toca | 11.1 | Alto | No |
| 2 | 11.3 El código, el PIN y la sesión resisten a quien insiste | 11.1, 1.9 | Alto | No |
| 2 | 11.4 Ningún texto que entra se convierte en código | 11.1 | Medio | No |
| 2 | 11.5 El navegador solo ejecuta y guarda lo que es del juego | 11.1 | Medio | No |
| 2 | 11.6 Los secretos no están a la vista y se pueden cambiar | 11.1 | Alto | Sí |
| 2 | 11.7 Cada entorno enseña solo lo que debe | 11.1 | Alto | Sí |
| 2 | 11.8 Lo que se publica es lo que se ha revisado | 11.1 | Alto | Sí |
| 2 | 11.9 El juego aguanta a quien quiere pararlo | 11.1, 1.9 | Alto | Sí |
| 2 | 11.10 Los datos de los niños son pocos, tienen plazo y se pueden borrar | 11.1 | Alto | Sí |
| 2 | 11.11 Las reglas del juego aguantan a quien hace trampas | 11.1, 1.9 | Medio | Sí |
| 3 | 11.12 Un ataque se nota y se sabe qué apagar | 11.6, 11.7 | Medio | Sí |
| 3 | 11.13 El juego se ataca en `preview` antes de que lo haga otro | 11.2, 11.3, 11.4, 11.5, 11.7, 11.9, 11.11 | Alto | Sí |
| 4 | 11.14 El juego abre con los riesgos cerrados o aceptados | 11.2 a 11.13 | Alto | Sí |

**En paralelo.** Dentro de la oleada 2, dos o tres revisiones a la vez mientras solo leen. Los arreglos van en serie: los de 11.2, 11.3 y 11.9 comparten `apps/api/src/http/` y los de 11.5 y 11.7, las cabeceras.

### Cómo se adapta el loop

- **Fase 3.** Una historia de revisión no tiene commit de contratos ni dos pistas. Un agente revisa y otro distinto reproduce cada hallazgo. El loop completo, con sus pistas, se usa solo si un arreglo cambia un contrato.
- **Fase 4.** La suite de navegador se ejecuta cuando un arreglo toca la web o una respuesta de la API.
- **Fase 5.** La revisión de código se hace sobre los arreglos. Las pruebas que se quedan en el repositorio describen la regla que se cumple, no el ataque.
- **Herramientas de análisis.** Se ejecutan con versión fijada y fuera del repositorio; no se añaden como dependencia salvo las que la 11.8 y la 11.14 dejen en la CI.

### Niveles de agente y pasos de persona

| Historia | Nivel de agente | Solo una persona |
| --- | --- | --- |
| 11.1 | Opus para el modelo; Haiku para los inventarios. | Confirmar las prioridades. Las preguntas de la épica ya están respondidas. |
| 11.2 | Opus para la revisión; Haiku para la matriz; Sonnet para las pruebas y los arreglos acotados. | Nada. |
| 11.3 | Opus para la revisión y los arreglos de riesgo; Haiku para lanzar las medidas. | Nada. Si un hallazgo pide cambiar umbrales, lo decide el responsable de producto. |
| 11.4 | Opus para seguir los datos; Haiku para las búsquedas; Sonnet para las pruebas. | Nada. |
| 11.5 | Opus para el service worker y la CSP; Sonnet para las pruebas; Haiku para los inventarios. | Nada. |
| 11.6 | Opus para la criptografía y el procedimiento; Haiku para lanzar los análisis. | Activar y leer las alertas de secretos de GitHub, revocar lo que aparezca y decidir si se pide al soporte de GitHub purgar referencias antiguas. |
| 11.7 | Opus para el juicio; Haiku para las comprobaciones. | Recorrer la lista de la cuenta en el panel de Cloudflare: un agente no entra en ella. |
| 11.8 | Opus para los flujos; Haiku para la auditoría; Sonnet para los arreglos. | Revisar los ajustes de GitHub y abrir la pull request de prueba desde un fork. |
| 11.9 | Opus para el peor caso; Haiku para medir; Sonnet para los límites que falten. | Nada: el tope del peor día ya está fijado (PQ-E11-6). Si no se cumple, lo decide el responsable de producto. |
| 11.10 | Opus para la revisión; Haiku para el inventario. | Aceptar lo que se deduce de otros y decidir sobre lo que contradiga PQ-E11-7. Un agente no da dictamen legal. |
| 11.11 | Opus para diseñar las trampas; Sonnet para las pruebas. | El responsable de producto acepta o cambia lo que un Miembro puede hacerle a otro. |
| 11.12 | Opus para la guía; Sonnet para los guiones; Haiku para leer registros. | Activar los avisos privados de GitHub y hacer el simulacro. |
| 11.13 | Opus para la intrusión; Sonnet para el generador; Haiku para clasificar alertas repetidas. | Autorizar la ventana, arrancar el Clan inventado de `preview`, no subir nada al repositorio mientras dura y limpiar al acabar. |
| 11.14 | Opus para la verificación y el informe; Haiku para repetir las puertas. | Aceptar por escrito el riesgo residual y aprobar el cierre de la épica. |

Los pasos de persona, con su orden exacta, están en `docs/process/pasos-humanos.md`, «Épica E11».

## Riesgos

- **R-E11-01 – Retrasar la apertura:** los arreglos pueden alargar la épica. Se ordena por el modelo de amenazas y solo lo crítico y lo alto cierran el paso.
- **R-E11-02 – Contar un fallo antes de arreglarlo:** el repositorio es público y los agentes escriben mucho. Lo cubren las reglas de «Cómo se tratan los hallazgos» y una lectura independiente antes de cada push.
- **R-E11-03 – Revisarse a uno mismo:** los agentes que revisan se parecen a los que construyeron. Lo reducen la segunda reproducción y las herramientas ajenas. No habrá prueba externa (PQ-E11-1).
- **R-E11-04 – Lo que llega después:** la 1.6 crea `production`, las copias y flujos nuevos cuando E11 ya ha terminado. La puerta de la 11.14 obliga a revisar ese cambio antes de abrir.
- **R-E11-05 – Falsa tranquilidad:** una revisión no demuestra que no haya fallos. El informe dice qué no se miró.

## Boundaries

- Non-goal: funciones nuevas del juego o cambios de reglas; un arreglo que los necesite se escala.
- Non-goal: un dictamen o una consulta legal (PQ-E11-2); la 11.10 dice qué no puede juzgar un agente.
- Non-goal: un proceso especial para borrar datos personales (PQ-E11-7).
- Non-goal: una prueba de intrusión externa, hecha por personas; decidido por el responsable de producto el 2027-01-01 (PQ-E11-1).
- Non-goal: atacar Cloudflare, GitHub o cualquier recurso que no sea del proyecto, hacer pruebas de carga contra un entorno desplegado o usar ingeniería social con la familia.
- Non-goal: la reserva de AWS (AD-21), que no está construida.
- Non-goal: diseñar o construir las invitaciones por código QR; owner: epic-invitar-con-qr. Aquí solo se revisan.
- Non-goal: el canal en directo; owner: epic-juntos-en-directo. Lo mira la revisión ligera tras E10.
- Touch point: `production`, copias, limpieza y vigilancia; owner: epic-entrar-en-el-clan, historia 1.6.
- Touch point: recuento de intentos y renovación de sesión; owner: epic-entrar-en-el-clan, historia 1.9.
- Touch point: service worker y su apagado; owner: epic-caromagotchi-instalable.

## References

- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Invariants
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-1, AD-4 a AD-6, AD-11 a AD-16, AD-18 a AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md, section Amenazas
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/arch-epic-vida-del-clan.md (AD-111 y AD-116)
- decision – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md
- process – docs/process/epic-loop.md
- process – docs/process/revision-de-seguridad-periodica.md
- standard – https://owasp.org/Top10/
- standard – https://owasp.org/API-Security/editions/2023/en/0x11-t10/
- standard – https://owasp.org/www-project-application-security-verification-standard/

## Notes

- Waits on epic-caromagotchi-instalable because: el service worker de la 9.2 forma parte de lo que se revisa.
- Waits on epic-entrar-en-el-clan because: la historia 1.9 cambia lo que miran la 11.3, la 11.9 y la 11.11.
- Waits on E12 because: sus enlaces de invitación entran en la revisión (D-E11-01). La épica es epic-invitar-con-qr y la 11.1 espera a su última historia, la 12.3.
- Source conflict: el Epic Map del PRD acaba en E10 y no recoge E11. El PRD no se ha tocado: lo cambia el responsable de producto.
- Source conflict: la lista `order_conflict` de `tickets.py` señala que E01 espera a una épica posterior. Es a propósito: la 1.6 pertenece a E01, pero se construye tras E11.
- Decision: 2027-01-01 – Decidido por el orquestador; pendiente de revisión del responsable de producto: E11 se abre sin diseño de épica ni `contract.yaml`, como se abrieron E09 y E10. La fase 1 decide si hace falta; se espera que no, porque la épica no añade contratos.
- Assumption: `docs/security/` es la carpeta de los documentos públicos de seguridad.
