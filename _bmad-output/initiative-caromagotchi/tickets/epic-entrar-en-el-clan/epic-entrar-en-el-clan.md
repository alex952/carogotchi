---
type: epic
title: "Entrar en el clan"
parent: initiative-caromagotchi
covers: ["CAP-1", "CAP-8"]
okrs: [OKR-1, OKR-5]
invariants: [INV-1, INV-2, INV-4, INV-6, INV-10, INV-11]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md"]
companions: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md"]
after: []
refined: true
risk: high
---

# Entrar en el clan

## Description

Épica E01 del PRD, fase MVP. Cada familia entra desde su móvil con Código de Familia, perfil y PIN, y su administrador la gestiona. Incluye la base de plataforma que la arquitectura le asigna: repositorio, un único Worker para web y `/api`, migraciones D1, CI, despliegue, y las costuras `commitBatch` y `authorise`. Las decisiones sobre Miembro retirado y códigos son finales (ver Notes).

## Outcome

Cada Familia del clan entra desde su móvil sin correo ni inicio de sesión social, y un Administrador de Familia da de alta a un niño y le restablece el PIN sin ayuda técnica, con un coste mensual de 0 € (OKR-5).

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | **Familias activas:** % de Familias con al menos un Miembro que cuida o interactúa en la semana | 0 | 60 % | 80 % | 100 % | Consulta semanal del registro de Actividad por Familia | S2, S3 |
| OKR-5 | **Coste de funcionamiento:** coste mensual total de alojamiento y servicios | 0 | ≤ 5 € | ≤ 1 € | 0 € | Factura mensual del proveedor, leída por el Administrador del Clan | S1, S6 |

E01 no calcula OKR-1: deja los datos (Familia, alta, retirada) que E02 consulta. Banda objetivo de OKR-5: Excellent (0 €).

## Invariants

- **INV-1 – Acceso solo del clan:** SI una petición no pertenece a la sesión de un Miembro, ENTONCES el Sistema deberá denegar el acceso a los datos del Clan. Única excepción: tras presentar un Código de Familia válido, se ven los nombres y avatares de esa Familia para elegir perfil (A-6).
- **INV-2 – Sin registro público:** SI una persona intenta crear un perfil sin un Código de Familia válido, ENTONCES el Sistema deberá rechazar la creación.
- **INV-4 – Sin texto libre entre Miembros:** El Sistema deberá limitar la comunicación entre Miembros a Emotes predefinidos. Los nombres de Miembro y de Carogotchi son etiquetas, no mensajes (A-7).
- **INV-6 – Datos personales mínimos:** El Sistema deberá guardar como únicos datos personales de un Miembro su nombre visible y su avatar. El PIN es una credencial y nunca se muestra.
- **INV-10 – Estado compartido único:** El Sistema deberá resolver toda acción contra el estado compartido del Clan, nunca contra una copia guardada en un dispositivo. Esta regla deja abierto el camino al tiempo real (A-8).
- **INV-11 – Administración acotada:** SI un Administrador de Familia intenta gestionar a un Miembro de otra Familia, ENTONCES el Sistema deberá rechazar la operación.

## Requirements

- **E01-REQ-01 – Un solo Worker:** El Sistema deberá servir la web y `/api/*` desde un único Worker en el mismo origen.
- **E01-REQ-02 (OKR-5) – Coste cero:** El Sistema deberá usar D1 como único almacén, sin más servicios de pago que el plan Workers Free.
- **E01-REQ-03 – Puertas de pull request:** WHEN alguien abre o actualiza una pull request, la integración continua deberá ejecutar lint, comprobación de tipos, pruebas de API contra D1 local y el recorrido de humo en tamaño móvil.
- **E01-REQ-04 – Previsualización:** WHEN las puertas de una pull request pasan, la integración continua deberá desplegar el entorno `preview` con una base D1 recreada con datos inventados.
- **E01-REQ-05 – Puerta fallida:** IF una puerta de integración continua falla, THEN la integración continua deberá detener el despliegue.
- **E01-REQ-06 – Migraciones que solo añaden:** WHEN la integración continua despliega, la integración continua deberá aplicar antes las migraciones SQL numeradas, que solo añaden tablas, columnas o índices.
- **E01-REQ-07 – Arranque del Clan:** WHEN el operador llama a `POST /api/operator/bootstrap` con `OPERATOR_TOKEN` válido y no existe un Clan, el Sistema deberá crear el Clan, la primera Familia, su Código de Familia y el Administrador del Clan con PIN temporal.
- **E01-REQ-08 – Arranque repetido:** IF ya existe un Clan, THEN el Sistema deberá rechazar el arranque sin cambiar datos.
- **E01-REQ-09 – Operador sin secreto:** IF `OPERATOR_TOKEN` no está configurado, THEN el Sistema deberá responder 404 en toda ruta de operador.
- **E01-REQ-10 – Secreto erróneo:** IF una ruta de operador recibe un secreto distinto de `OPERATOR_TOKEN`, THEN el Sistema deberá denegar la operación sin cambiar datos.
- **E01-REQ-11 – Rescate del Administrador del Clan:** WHEN el operador llama a `POST /api/operator/reset-clan-admin` con un secreto válido, el Sistema deberá dar un PIN temporal nuevo al Administrador del Clan cerrando sus sesiones.
- **E01-REQ-12 – Autorización única:** El Sistema deberá decidir todo permiso en una única función `authorise(actor, action, resource)` que deniega por defecto, con el actor tomado de la sesión.
- **E01-REQ-13 – Ruta sin política:** IF una ruta se registra sin `action`, THEN el Worker deberá negarse a arrancar.
- **E01-REQ-14 – Petición sin sesión:** IF una petición sin sesión pide datos del Clan fuera de la lista de perfiles con pase vigente, THEN el Sistema deberá responder `unauthenticated`.
- **E01-REQ-15 – Permiso insuficiente:** IF el actor no tiene permiso para una acción, THEN el Sistema deberá responder `forbidden` sin cambiar datos.
- **E01-REQ-16 – Origen ajeno:** IF un `POST` llega sin `Origin` o con un `Origin` distinto de `PUBLIC_ORIGIN`, THEN el Sistema deberá rechazarlo sin usar la cabecera `Host`.
- **E01-REQ-17 – Lote atómico:** El Sistema deberá confirmar cada cambio de estado en un único lote de `commitBatch` con guardas de versión.
- **E01-REQ-18 – Guarda fallida:** IF una guarda o una clave única falla, THEN el Sistema deberá repetir el comando desde la lectura, con 3 intentos como máximo antes de responder `conflict`.
- **E01-REQ-19 – Canje del código:** WHEN una persona presenta un Código de Familia vigente, sin importar mayúsculas, espacios ni guion, el Sistema deberá conceder un pase de dispositivo que caduca a los 180 días sin uso.
- **E01-REQ-20 – Lista de perfiles:** WHILE un dispositivo tiene un pase vigente, el Sistema deberá mostrar solo id, nombre visible y avatar de los Miembros activos de esa Familia a quien no tenga sesión.
- **E01-REQ-21 – Código no válido:** IF el código no existe o está anulado, THEN el Sistema deberá responder en ambos casos el mismo error `family_code_invalid`.
- **E01-REQ-22 – Código protegido:** El Sistema deberá guardar de cada Código de Familia (10 caracteres Base32 de Crockford) solo su HMAC.
- **E01-REQ-23 – PIN correcto:** WHEN un Miembro escribe su PIN correcto de 4 dígitos, el Sistema deberá abrir su sesión.
- **E01-REQ-24 – PIN temporal:** WHEN un Miembro entra con un PIN temporal, el Sistema deberá permitir solo elegir un PIN nuevo, escrito dos veces.
- **E01-REQ-25 – PIN débil:** IF un PIN elegido es una repetición, una secuencia, un año de 1900 a 2099 o un PIN de la lista de comunes, THEN el Sistema deberá responder `pin_too_weak` sin contar un fallo.
- **E01-REQ-26 – PIN no coincide:** IF las dos escrituras de un PIN nuevo difieren, THEN la web deberá mostrar «No son iguales» sin guardar el PIN.
- **E01-REQ-27 – PIN protegido:** El Sistema deberá guardar de cada PIN solo su HMAC con pepper y sal propia del Miembro.
- **E01-REQ-28 – Espera progresiva:** IF un perfil acumula 5 fallos seguidos, THEN el Sistema deberá imponer 15 minutos de espera.
- **E01-REQ-29 – Bloqueo de perfil:** IF un perfil que no es del Administrador del Clan acumula 10 fallos seguidos, THEN el Sistema deberá bloquearlo hasta que un administrador restablezca su PIN.
- **E01-REQ-30 – Espera del Administrador del Clan:** IF el Administrador del Clan acumula 10 fallos seguidos o más, THEN el Sistema deberá imponerle 24 horas de espera tras cada uno, sin bloqueo definitivo.
- **E01-REQ-31 – Intento durante la espera:** IF llega un intento con espera o bloqueo activo, THEN el Sistema deberá responder `pin_locked` sin evaluar el PIN ni sumar un fallo.
- **E01-REQ-32 – Intentos simultáneos:** El Sistema deberá contar cada intento de PIN de forma atómica antes de comprobarlo.
- **E01-REQ-33 – Límite por IP:** IF una IP supera 60 peticiones por minuto en canje de código o inicio de sesión, THEN el Sistema deberá responder `rate_limited` con `details` `{retryAfterSeconds: 60}` antes de mirar ningún perfil, sin guardar la IP.
- **E01-REQ-34 – Sesión personal:** El Sistema deberá caducar la sesión de un dispositivo personal a los 90 días sin uso.
- **E01-REQ-35 – Salir:** WHEN un Miembro toca «Salir», el Sistema deberá borrar la sesión y conservar el pase de dispositivo.
- **E01-REQ-36 – Sesión caducada:** IF la sesión ha caducado, THEN la web deberá pedir el PIN del mismo perfil y volver después a la pantalla de origen.
- **E01-REQ-37 – Cambio sensible:** WHEN cambia el rol de un Miembro, el Sistema deberá borrar todas sus sesiones en el mismo lote.
- **E01-REQ-38 – Registros sin datos personales:** El Sistema deberá registrar de cada petición solo id de petición, ruta sin parámetros, estado, duración y código de error.
- **E01-REQ-39 – Base de la web:** La web deberá presentar las pantallas de entrada en español, pensadas para móvil en vertical.
- **E01-REQ-40 – Seguridad de la web:** El Sistema deberá servir la web con CSP `default-src 'self'`, sin scripts ni fuentes de terceros.
- **E01-REQ-41 – Sin conexión:** IF no hay conexión, THEN la web deberá mostrar «No hay conexión» con las acciones desactivadas, sin fingir el éxito.
- **E01-REQ-42 – Crear Familia:** WHEN el Administrador del Clan crea una Familia, el Sistema deberá emitir su Código de Familia y mostrarlo completo una sola vez con la acción «Copiar».
- **E01-REQ-43 – Código de sustitución:** WHEN el Administrador del Clan emite otro código para una Familia, el Sistema deberá sustituir el vigente, mostrarlo una sola vez y conservar los pases ya concedidos.
- **E01-REQ-44 – Anular código:** WHEN el Administrador del Clan anula un código, el Sistema deberá invalidar el código y marcar como anulados, sin borrarlos, todos los pases de dispositivo de esa Familia.
- **E01-REQ-45 – Códigos solo del Administrador del Clan:** IF alguien que no es el Administrador del Clan intenta emitir, sustituir o anular un Código de Familia, THEN el Sistema deberá responder `forbidden`.
- **E01-REQ-46 – Cerrar sesiones de una Familia:** WHEN el Administrador del Clan cierra las sesiones de una Familia, el Sistema deberá borrar todas las sesiones de sus Miembros.
- **E01-REQ-47 – Perfil nuevo:** WHEN una persona con pase vigente toca «Soy nuevo» e indica nombre, avatar y un PIN válido dos veces, el Sistema deberá crear un Miembro con rol `member` en esa Familia y abrir su sesión.
- **E01-REQ-48 – Sin pase no hay perfil:** IF una petición de perfil llega sin un pase de dispositivo vigente, THEN el Sistema deberá rechazarla.
- **E01-REQ-49 – Nombre no válido:** IF un nombre visible no tiene de 1 a 12 letras, números, espacios, guiones o apóstrofos, THEN el Sistema deberá rechazarlo.
- **E01-REQ-50 – Nombre repetido:** IF el nombre visible ya lo usa un Miembro activo de la Familia, THEN el Sistema deberá responder `name_taken` sin guardar cambios.
- **E01-REQ-51 – Familia llena:** IF la Familia ya tiene 12 Miembros activos, THEN el Sistema deberá responder `family_full` sin crear el alta.
- **E01-REQ-52 (OKR-1) – Alta medible:** WHEN se crea un Miembro, el Sistema deberá guardar su Familia y el instante de alta para calcular las Familias activas.
- **E01-REQ-53 – Designar administradores:** WHEN el Administrador del Clan designa o retira a un Administrador de Familia, el Sistema deberá cambiar su rol.
- **E01-REQ-54 – Dispositivo compartido:** WHILE 2 o más Miembros han entrado con el mismo pase en los últimos 30 días, el Sistema deberá caducar a los 30 minutos sin uso las sesiones de ese dispositivo, incluidas las ya abiertas.
- **E01-REQ-55 – Refresco automático:** IF una petición lleva `X-Refresh: auto`, THEN el Sistema deberá dejar sin renovar la sesión.
- **E01-REQ-56 – Un perfil por navegador:** WHEN alguien entra con otro perfil en el mismo navegador, el Sistema deberá cerrar la sesión anterior.
- **E01-REQ-57 – Otra familia:** WHEN una persona toca «Otra familia», el Sistema deberá borrar la sesión y el pase de dispositivo.
- **E01-REQ-58 – Mis datos:** WHEN un Miembro cambia en «Yo» su nombre visible o su avatar, el Sistema deberá guardar el cambio y mostrarlo en la lista de perfiles.
- **E01-REQ-59 – Cambiar mi PIN:** WHEN un Miembro cambia su PIN tras escribir el actual, el Sistema deberá conservar solo la sesión en curso.
- **E01-REQ-60 – PIN dentro de la sesión:** IF un Miembro falla 5 veces seguidas el PIN pedido dentro de una sesión, THEN el Sistema deberá cerrar esa sesión.
- **E01-REQ-61 – Menos movimiento:** WHEN un Miembro activa «Menos movimiento», la web deberá guardar la preferencia solo en el dispositivo.
- **E01-REQ-62 – PIN reciente para administrar:** IF una acción de administración llega sin un PIN escrito en los últimos 10 minutos, THEN el Sistema deberá responder `pin_required`.
- **E01-REQ-63 – Alta por administrador:** WHEN un Administrador de Familia añade un Miembro a su Familia, el Sistema deberá crearlo con un PIN temporal que se muestra una sola vez.
- **E01-REQ-64 – Renombrar:** WHEN un administrador renombra a un Miembro que puede gestionar, el Sistema deberá guardar el nombre nuevo.
- **E01-REQ-65 – Restablecer PIN:** WHEN un administrador restablece el PIN de un Miembro que puede gestionar, el Sistema deberá mostrar una sola vez un PIN temporal y levantar su bloqueo.
- **E01-REQ-66 – Alcance del administrador:** IF un Administrador de Familia intenta gestionar a un Miembro de otra Familia o con cargo, THEN el Sistema deberá responder `forbidden`.
- **E01-REQ-67 – Alcance del Administrador del Clan:** El Sistema deberá permitir al Administrador del Clan dar de alta, renombrar, restablecer el PIN o retirar a cualquier otro Miembro activo.
- **E01-REQ-68 – Acción destructiva:** WHEN un administrador pide retirar a un Miembro o restablecer un PIN, la web deberá mostrar un diálogo con la consecuencia en una frase y el botón seguro enfocado.
- **E01-REQ-69 – Retirar Miembro:** WHEN un administrador llama a `POST /api/members/{id}/retire`, el Sistema deberá abrir en un único lote un periodo en `member_retirements`, marcarlo como retirado y conservar su fila, su nombre, su avatar, su historial y los pases de dispositivo.
- **E01-REQ-70 – Aviso de código conocido:** WHEN el Administrador del Clan retira a un Miembro, la web deberá preguntar «¿Cambiar también el código?» con «Anular y emitir otro» y «Ahora no».
- **E01-REQ-71 – Reactivar:** WHEN el Administrador del Clan llama a `POST /api/members/{id}/reactivate`, el Sistema deberá cerrar en un único lote su periodo y devolverlo a activo en la misma Familia con el mismo rol.
- **E01-REQ-72 – Reactivación no permitida:** IF alguien que no es el Administrador del Clan intenta listar o reactivar Miembros retirados, THEN el Sistema deberá responder `forbidden`.
- **E01-REQ-73 – Reactivación sin sitio:** IF la Familia ya tiene 12 Miembros activos al reactivar, THEN el Sistema deberá responder `family_full` sin guardar nada.
- **E01-REQ-74 (OKR-1) – Retirada medible:** WHEN se retira o se reactiva a un Miembro, el Sistema deberá guardar el instante en `member_retirements`, un periodo por retirada, para calcular los Miembros activos de cada semana.
- **E01-REQ-75 – Registro de seguridad:** WHEN ocurre un bloqueo de PIN o un rescate del operador, el Sistema deberá anotarlo en el registro de seguridad solo con ids, tipo e instante.
- **E01-REQ-76 – Producción:** WHEN un cambio se fusiona en `main`, la integración continua deberá migrar, desplegar `production` (D1 en jurisdicción `eu`) y comprobar `GET /api/health`.
- **E01-REQ-77 – Errores de la web:** WHEN la web captura un error con sesión abierta, la web deberá enviar a `POST /api/client-errors` solo código, versión y ruta.
- **E01-REQ-78 (OKR-5) – Vigilancia diaria:** IF la consulta diaria de `GET /api/health` falla, THEN el flujo de GitHub deberá avisar por correo a quien mantiene el juego.
- **E01-REQ-79 – Copia semanal:** WHEN llega la ejecución semanal de madrugada, el flujo de copia deberá exportar D1, cifrarla con `age` y conservarla 90 días.
- **E01-REQ-80 – Limpieza:** WHEN se ejecuta el flujo semanal, el flujo deberá borrar las sesiones y los pases de dispositivo caducados.
- **E01-REQ-81 (OKR-5) – CPU dentro del plan:** WHEN el Clan usa las rutas de entrada en `production`, el Worker deberá mantener el percentil 95 de CPU en 5 ms o menos.
- **E01-REQ-82 – Retirado sin acceso:** IF un Miembro retirado intenta entrar, THEN el Sistema deberá rechazarlo sin abrir sesión.
- **E01-REQ-83 – Fallos a cero:** WHEN un Miembro acierta su PIN, el Sistema deberá poner a cero su contador de fallos.
- **E01-REQ-84 – Espera larga:** IF un perfil acumula del sexto al noveno fallo seguido, THEN el Sistema deberá imponer 60 minutos de espera tras cada uno.
- **E01-REQ-85 – Sesión máxima:** El Sistema deberá caducar la sesión de un dispositivo personal a los 365 días de crearla.
- **E01-REQ-86 – PIN erróneo sin pistas:** IF el PIN es erróneo sin que empiece una espera ni un bloqueo, THEN el Sistema deberá responder `pin_incorrect` sin `details`.
- **E01-REQ-87 – Detalle del bloqueo:** IF un intento inicia o encuentra una espera o un bloqueo, THEN el Sistema deberá responder `pin_locked` con `details` `{reason: "wait", retryAfterSeconds}` o `{reason: "reset", resetBy}`, con `resetBy` `clan` para un administrador y `family` para los demás.
- **E01-REQ-88 – Cookies:** El Sistema deberá entregar la sesión y el pase de dispositivo en cookies `__Host-` con `HttpOnly`, `Secure` y `SameSite=Strict`.
- **E01-REQ-89 – Token protegido:** El Sistema deberá guardar de cada token de sesión solo su SHA-256.
- **E01-REQ-90 – Sin tokens en la web:** La web deberá funcionar sin guardar tokens en `localStorage`.
- **E01-REQ-91 – Rol y estado vigentes:** WHEN llega una petición con sesión, el Sistema deberá leer de D1 el rol y el estado del Miembro.
- **E01-REQ-92 – Entrada de Miembro activo:** WHEN se abre una sesión, el Sistema deberá exigir en el mismo lote que el Miembro esté activo.
- **E01-REQ-93 – Prueba de todas las rutas:** WHEN se ejecutan las pruebas de API, una prueba deberá recorrer todas las rutas registradas sin sesión, con otro Miembro y con otra Familia.
- **E01-REQ-94 – Teclado de PIN:** La web deberá ofrecer un teclado propio de 4 dígitos que envía al cuarto, con «Borrar» visible y admisión del teclado físico.
- **E01-REQ-95 – Tokens visuales:** La web deberá usar los colores, tipografías y componentes de `DESIGN.md`.
- **E01-REQ-96 – Accesibilidad:** La web deberá cumplir el suelo de accesibilidad de `EXPERIENCE.md` (WCAG 2.2 AA).
- **E01-REQ-97 – Textos del PIN:** WHEN una entrada o una elección de PIN falla, la web deberá mostrar el texto de `EXPERIENCE.md` (State Patterns) que corresponde al `code` y a `details`.
- **E01-REQ-98 – Carga lenta:** IF la carga de una pantalla pasa de 10 segundos, THEN la web deberá ofrecer «Reintentar» junto a «Un momento…».
- **E01-REQ-99 – Error al actuar:** IF una acción falla en el servidor, THEN la web deberá mostrar «No ha podido ser» con «Reintentar».
- **E01-REQ-100 – Perfil ajeno o inexistente:** IF el perfil pedido no existe, está retirado o es de otra Familia que la del pase, THEN el Sistema deberá responder `not_found` sin contar un intento.
- **E01-REQ-101 – Confirmar anulación:** WHEN el Administrador del Clan pide anular un código, la web deberá mostrar un diálogo con la consecuencia en una frase y el botón seguro enfocado.
- **E01-REQ-102 – Pedir el PIN:** WHEN el servidor responde `pin_required`, la web deberá pedir «Escribe tu PIN para seguir» y continuar la acción al acertar.
- **E01-REQ-103 – Sin permiso en la web:** IF una persona abre una ruta sin permiso, THEN la web deberá mostrar «Aquí no se puede pasar» con un botón a Casa.
- **E01-REQ-104 – Movimiento reducido:** WHILE está activo «Menos movimiento» o `prefers-reduced-motion`, la web deberá mostrar las pantallas sin bucles ni transiciones.
- **E01-REQ-105 – PIN borrado al retirar:** WHEN un administrador retira a un Miembro, el Sistema deberá borrar su PIN en el mismo lote.
- **E01-REQ-106 – PIN temporal al reactivar:** WHEN el Administrador del Clan reactiva a un Miembro, el Sistema deberá mostrar una sola vez un PIN temporal nuevo con el contador a cero.
- **E01-REQ-107 – Un solo periodo abierto:** El Sistema deberá impedir con una clave única que un Miembro tenga dos periodos de retirada abiertos.
- **E01-REQ-108 – Nombre ocupado al reactivar:** IF el nombre del Miembro reactivado ya está en uso, THEN el Sistema deberá responder `name_taken` admitiendo un `displayName` opcional.
- **E01-REQ-109 – Estado ya cambiado:** IF se retira a un Miembro ya retirado o se reactiva a uno ya activo, THEN el Sistema deberá responder `state_changed`.
- **E01-REQ-110 – Retirado no encontrado:** IF una acción apunta a un Miembro retirado, salvo la reactivación, THEN el Sistema deberá responder `not_found`, también a los administradores.
- **E01-REQ-111 – Oculto en las consultas:** WHILE un Miembro está retirado, las consultas públicas del módulo `clan` deberán excluirlo.
- **E01-REQ-112 – Guarda de actor activo:** WHEN un comando se confirma, el Sistema deberá comprobar con una guarda que el Miembro que actúa sigue activo.
- **E01-REQ-113 – Lista de retirados:** WHEN el Administrador del Clan abre la lista de retirados, el Sistema deberá mostrar de cada uno avatar, nombre, Familia, fecha y «Código sin cambiar» cuando `codeAnnulledSince` indica que no se ha anulado.
- **E01-REQ-114 – Aviso del Administrador de Familia:** WHEN un Administrador de Familia retira a un Miembro, la web deberá mostrar «Avisa a quien lleva el clan».
- **E01-REQ-115 – Restauración ensayada:** WHEN se prepara la apertura del juego, quien lo mantiene deberá restaurar una copia en D1 local comparando las filas por tabla.
- **E01-REQ-116 – Adaptadores de plataforma:** El repositorio deberá importar API o tipos de Cloudflare solo en `apps/api/src/platform/cloudflare/`, en la configuración de compilación y en las pruebas.
- **E01-REQ-117 – Regla de importación en CI:** IF una importación de Cloudflare aparece fuera de esos lugares, THEN una regla de Biome deberá hacer fallar la integración continua.
- **E01-REQ-118 – Sin tipos de plataforma:** Los módulos `packages/*`, `http`, `features` y `store` deberán usar solo tipos propios y API web estándar.
- **E01-REQ-119 – Contrato de almacén:** Los módulos `features` deberán acceder a los datos solo con `query(sql, params)` y `commitBatch({ guards, statements })`.
- **E01-REQ-120 – Guardas con nombre:** Cada guarda de `commitBatch` deberá declararse con nombre y datos, sin SQL libre.
- **E01-REQ-121 – Error reintentable único:** WHEN falla una guarda, una clave única o la serialización, el adaptador de almacén deberá devolver un único error reintentable.
- **E01-REQ-122 – AppConfig:** El módulo `platform` deberá construir una sola vez un `AppConfig` validado con Zod, con los secretos y `PUBLIC_ORIGIN`.
- **E01-REQ-123 – Entorno solo en platform:** Ningún módulo fuera de `platform` deberá leer `env` ni `process.env`.
- **E01-REQ-124 – Interfaz RateLimiter:** El módulo `http` deberá limitar por IP solo a través de la interfaz `RateLimiter`.
- **E01-REQ-125 – Cliente de API único:** La web deberá enviar todo `POST` con el cliente de API compartido.
- **E01-REQ-126 – SQL portable:** El Sistema deberá usar solo el subconjunto de SQL portable de la tabla de «AD-22 – Portabilidad entre plataformas».
- **E01-REQ-127 – Migraciones separadas:** Cada migración deberá contener solo estructura o solo datos.
- **E01-REQ-128 – Registros automáticos apagados:** El Worker deberá desactivar los registros automáticos de invocación.
- **E01-REQ-129 – Sin consulta de bloqueo:** La web deberá mostrar la espera a partir de la respuesta de un intento, sin consultar el estado de bloqueo.
- **E01-REQ-130 – 429 del borde:** IF `/api` responde 403 o 429 sin el envoltorio de error, THEN la web deberá tratarlo como `rate_limited`.
- **E01-REQ-131 – Fila ancla de la Familia:** WHEN un lote ocupa una plaza de una Familia, el Sistema deberá incrementar en ese lote la `version` de la fila de la Familia junto a la guarda de 12 activos.
- **E01-REQ-132 – Pase anulado y dispositivo compartido:** WHEN se canjea un código nuevo en un dispositivo con la cookie de un pase anulado, el Sistema deberá heredar su historial de dispositivo compartido.
- **E01-REQ-133 – Código visible una vez:** WHILE una Familia tiene un código vigente, la web deberá mostrar al Administrador del Clan «Código activo» sin el código.
- **E01-REQ-134 – Sesiones al cambiar credencial:** WHEN se restablece el PIN, se retira o se reactiva a un Miembro, el Sistema deberá borrar todas sus sesiones en el mismo lote.
- **E01-REQ-135 – Plaza al reactivar:** WHEN se reactiva a un Miembro, el Sistema deberá comprobar en el mismo lote, anclado en la fila de la Familia, que está retirado, que hay plaza y que el nombre está libre.
- **E01-REQ-136 – Pruebas de carreras:** WHEN se ejecutan las pruebas de API, deberán cubrir una retirada a la vez que una entrada y dos reactivaciones simultáneas con una sola plaza.
- **E01-REQ-137 – Retirado en su dispositivo:** IF el dispositivo de un Miembro retirado hace una petición, THEN la web deberá volver a «Elegir perfil».
- **E01-REQ-138 – Cargo sin acciones:** WHEN un Administrador de Familia abre la ficha de otro administrador, la web deberá mostrar «Lo restablece quien lleva el clan» sin acciones.
- **E01-REQ-139 – Texto de código no válido:** IF `/api` responde `family_code_invalid`, THEN la web deberá mostrar «Ese código no vale. Pide otro.».
- **E01-REQ-140 – Confirmar reactivación:** WHEN el Administrador del Clan toca «Reactivar», la web deberá pedir confirmación antes de enviar el comando.
- **E01-REQ-141 – Textos de membresía:** IF reactivar responde `family_full` o `name_taken`, THEN la web deberá mostrar el texto de `EXPERIENCE.md` (Miembros retirados) para ese código.
- **E01-REQ-142 – Entrada solo con pase:** IF llega un inicio de sesión sin un pase de dispositivo vigente, THEN el Sistema deberá rechazarlo y la web deberá volver a «Código de Familia».
- **E01-REQ-143 – Envoltorio de error:** El Sistema deberá responder todo error como `{ error: { code, requestId, details? } }` con los códigos y estados de «Consistency conventions».
- **E01-REQ-144 – Pepper fuera de los datos:** El Sistema deberá guardar `AUTH_PEPPER` solo en los secretos del Worker y en el gestor de contraseñas de quien mantiene el juego.
- **E01-REQ-145 – Comparación constante:** El Sistema deberá comparar el HMAC del PIN en tiempo constante.
- **E01-REQ-146 – Registro de administración de Familias:** WHEN se crea una Familia, se emite o anula un código, se cierran sus sesiones o se designa un administrador, el Sistema deberá anotarlo en el registro de seguridad solo con ids, tipo e instante.
- **E01-REQ-147 – Registro de administración de Miembros:** WHEN se da de alta, renombra, restablece, retira o reactiva a un Miembro, el Sistema deberá anotarlo en el registro de seguridad solo con ids, tipo e instante.
- **E01-REQ-148 – Salud:** WHEN se llama a `GET /api/health`, el Sistema deberá responder tras leer D1.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | La plataforma portable despliega en preview | E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-05, E01-REQ-06, E01-REQ-12, E01-REQ-13, E01-REQ-17, E01-REQ-18, E01-REQ-38, E01-REQ-40, E01-REQ-116, E01-REQ-117, E01-REQ-118, E01-REQ-119, E01-REQ-120, E01-REQ-121, E01-REQ-122, E01-REQ-123, E01-REQ-124, E01-REQ-125, E01-REQ-126, E01-REQ-127, E01-REQ-128, E01-REQ-143, E01-REQ-148 | INV-6, INV-10 | OKR-5 |
| **S5** | El Administrador del Clan abre el juego y entra con su PIN | E01-REQ-07, E01-REQ-08, E01-REQ-09, E01-REQ-10, E01-REQ-11, E01-REQ-14, E01-REQ-16, E01-REQ-19, E01-REQ-20, E01-REQ-21, E01-REQ-22, E01-REQ-23, E01-REQ-24, E01-REQ-26, E01-REQ-27, E01-REQ-35, E01-REQ-39, E01-REQ-41, E01-REQ-83, E01-REQ-88, E01-REQ-89, E01-REQ-90, E01-REQ-91, E01-REQ-93, E01-REQ-94, E01-REQ-95, E01-REQ-96, E01-REQ-98, E01-REQ-99, E01-REQ-139, E01-REQ-142, E01-REQ-144, E01-REQ-145 | INV-1, INV-6, INV-10 |  |
| **S4** | El PIN y la sesión resisten a quien no es su dueño | E01-REQ-25, E01-REQ-28, E01-REQ-29, E01-REQ-30, E01-REQ-31, E01-REQ-32, E01-REQ-33, E01-REQ-34, E01-REQ-36, E01-REQ-54, E01-REQ-55, E01-REQ-62, E01-REQ-75, E01-REQ-84, E01-REQ-85, E01-REQ-86, E01-REQ-87, E01-REQ-92, E01-REQ-97, E01-REQ-100, E01-REQ-129, E01-REQ-130 | INV-1, INV-6, INV-10 |  |
| **S2** | Cada Familia entra desde su móvil | E01-REQ-15, E01-REQ-37, E01-REQ-42, E01-REQ-43, E01-REQ-44, E01-REQ-45, E01-REQ-46, E01-REQ-47, E01-REQ-48, E01-REQ-49, E01-REQ-50, E01-REQ-51, E01-REQ-52, E01-REQ-53, E01-REQ-56, E01-REQ-57, E01-REQ-58, E01-REQ-59, E01-REQ-60, E01-REQ-61, E01-REQ-101, E01-REQ-102, E01-REQ-103, E01-REQ-104, E01-REQ-131, E01-REQ-132, E01-REQ-133, E01-REQ-146 | INV-1, INV-2, INV-4, INV-6, INV-10 | OKR-1 |
| **S3** | El Administrador de Familia gestiona a los suyos | E01-REQ-63, E01-REQ-64, E01-REQ-65, E01-REQ-66, E01-REQ-67, E01-REQ-68, E01-REQ-69, E01-REQ-70, E01-REQ-71, E01-REQ-72, E01-REQ-73, E01-REQ-74, E01-REQ-82, E01-REQ-105, E01-REQ-106, E01-REQ-107, E01-REQ-108, E01-REQ-109, E01-REQ-110, E01-REQ-111, E01-REQ-112, E01-REQ-113, E01-REQ-114, E01-REQ-134, E01-REQ-135, E01-REQ-136, E01-REQ-137, E01-REQ-138, E01-REQ-140, E01-REQ-141, E01-REQ-147 | INV-1, INV-4, INV-6, INV-11 | OKR-1 |
| **S6** | El juego abre en producción con copias y vigilancia | E01-REQ-76, E01-REQ-77, E01-REQ-78, E01-REQ-79, E01-REQ-80, E01-REQ-81, E01-REQ-115 | INV-6 | OKR-5 |

## Done when

- En producción, un Administrador de Familia da de alta a un niño desde su móvil y le restablece el PIN sin ayuda técnica (INV-11).
- La prueba que recorre todas las rutas sin sesión, con otro Miembro y con otra Familia pasa (INV-1, INV-2, INV-11).
- La factura del proveedor es 0 € y el percentil 95 de CPU es de 5 ms o menos (OKR-5).
- Cada Miembro tiene Familia e instantes de alta y retirada consultables para OKR-1.
- Una copia semanal se ha restaurado en local antes de abrir el juego (INV-6).

## Boundaries

- Non-goal: correo electrónico, inicio de sesión social o registro público.
- Non-goal: Carogotchis, adopción, Actividad, `metrics`, `rules`, `content`, recibos `commandId` y Día del Clan; owner: epic-cuidar-un-carogotchi.
- Non-goal: «Mientras no estabas», Muro y pestañas de juego; owner: sus épicas.
- Non-goal: PWA y service worker; owner: epic-caromagotchi-instalable.
- Non-goal: crear la reserva en AWS (AD-21); E01 solo deja la portabilidad de AD-22.
- Touch point: mensajería de la familia – entrega manual del código; owner: epic-entrar-en-el-clan.

## References

- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Epic map, E01
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-1, AD-4, AD-5, AD-11 a AD-20, AD-22; AD-21 sin construir)
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html
- decision – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md

## Notes

- Decision: 2026-12-26 – product owner: OQ-3 cerrada; un Miembro retirado y sus Carogotchis quedan ocultos y congelados, se conservan Amistades y Actividad y solo el Administrador del Clan lo reactiva, porque la retirada debe ser reversible. E01 cubre el Miembro; E02 y E04 a E08 cubren sus efectos.
- Decision: 2026-12-26 – product owner: solo el Administrador del Clan emite, sustituye y anula Códigos de Familia, como AD-11 y AD-12 (OQ-12 cerrada).
- Decision: 2026-12-26 – retirada y reactivación como «AD-20 – Retirada reversible y congelación», porque es el contrato que E02 y E05 amplían; al reactivar el PIN anterior no vuelve y se emite uno temporal.
- Decision: 2026-12-26 – PIN, bloqueo y sesión como «AD-13 – PIN de 4 dígitos con bloqueo progresivo» y «AD-14 – Sesiones opacas y dispositivo compartido», porque cierran OQ-4.
- Decision: 2026-12-26 – product owner: un pase anulado se marca y no se borra, para que un dispositivo compartido siga reconocido como tal (AD-14).
- Decision: 2026-12-26 – se omiten las ofertas de prd-epic (John), ux-epic (Sally) y arch-epic (Winston) porque el product owner dio por resueltas las preguntas de E01.
- Decision: 2026-12-26 – product owner: un código inexistente o anulado responde `family_code_invalid` en ambos casos, para no revelar cuál es («Consistency conventions»).
- Decision: 2026-12-26 – product owner: el pase nuevo hereda el historial de dispositivo compartido leyendo la cookie del pase anulado al escribir el código nuevo, porque así no se pierde al anular («AD-12 – Código de Familia y pase de dispositivo»).
- Decision: 2026-12-26 – product owner: el registro de seguridad guarda solo ids, tipo e instante, por datos mínimos («Design paradigm and boundaries»).
- Decision: 2026-12-26 – product owner: la espera de bloqueo se muestra desde la respuesta a un intento, porque no hay consulta de estado («State Patterns» de EXPERIENCE.md).
- Decision: 2026-12-26 – product owner: cada Miembro cambia su PIN desde «Yo», porque AD-11 lo permite («Information Architecture» de EXPERIENCE.md).
- Decision: 2026-12-26 – product owner: lectura de OQ-3 en E01, según AD-20: la reactivación restaura mascotas, Amistades y rol, pero emite un PIN temporal.
- Decision: 2026-12-26 – seis historias en una sola vía, orden 1, 5, 4, 2, 3, 6, porque las dos más grandes no cabían en una revisión; `preview` va en la historia 1 y producción en la 6.
- Assumption: un código de sustitución no expulsa a un Miembro retirado que conserve su pase; solo anular y emitir otro lo impide (AD-12).
- Assumption: el Clan se llama «Caro»; los nombres de Familia siguen la regla de 1 a 12 caracteres de los nombres visibles.
- Assumption: un secreto de operador erróneo se deniega sin cambiar datos; el código de respuesta lo elige quien construye.
- Assumption: el Administrador del Clan puede quitar el cargo a un Administrador de Familia, además de designarlo.
- Assumption: las acciones de Carodex, cuidado y Carogotchi de la tabla de AD-11 las registra cada épica dueña.
