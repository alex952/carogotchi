---
type: epic
title: "Entrar en el clan"
parent: initiative-caromagotchi
covers: ["CAP-1", "CAP-8"]
okrs: [OKR-1, OKR-5]
invariants: [INV-1, INV-2, INV-4, INV-6, INV-10, INV-11]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md"]
companions: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml"]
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
- **E01-REQ-04 – Previsualización:** WHEN las puertas de una pull request pasan, la integración continua deberá desplegar el entorno `preview` con una base D1 recreada.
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
- **E01-REQ-57 – Otra familia:** WHEN una persona toca «Otra familia», el Sistema deberá borrar la sesión de ese navegador.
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
- **E01-REQ-86 – PIN erróneo sin pistas:** IF el PIN es erróneo sin que empiece una espera ni un bloqueo, THEN el Sistema deberá responder `pin_incorrect` sin `details`, salvo el `attemptsLeft` de E01-REQ-152.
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
- **E01-REQ-109 – Estado ya cambiado:** IF quien puede gestionar a un Miembro retira a uno ya retirado, o se reactiva a uno ya activo, THEN el Sistema deberá responder `state_changed`.
- **E01-REQ-110 – Retirado no encontrado:** IF una acción apunta a un Miembro retirado, salvo la reactivación o una retirada por quien puede gestionarlo, THEN el Sistema deberá responder `not_found`, también a los administradores.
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
- **E01-REQ-132 – Historial de dispositivo compartido:** WHEN se canjea un código en un dispositivo con la cookie de un pase anulado o liberado, el Sistema deberá dar al pase nuevo el historial de dispositivo compartido del anterior.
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
- **E01-REQ-149 – Pase liberado:** WHEN una persona toca «Otra familia», el Sistema deberá marcar como liberado, sin borrarlo, el pase de dispositivo.
- **E01-REQ-150 – Pase liberado sin acceso:** IF una petición presenta un pase liberado, THEN el Sistema deberá tratarla como la de un dispositivo sin pase vigente.
- **E01-REQ-151 – Datos inventados en `preview`:** WHEN el operador ejecuta el comando de siembra tras arrancar el Clan en `preview`, el comando de siembra deberá cargar Familias y Miembros inventados.
- **E01-REQ-152 – Aviso antes de la espera:** WHEN un Miembro falla al entrar un PIN ya contado y faltan 2 intentos o 1 para la espera, el Sistema deberá responder `pin_incorrect` con `details` `{attemptsLeft}` igual a ese número, tomado de la reserva atómica del intento (INV-1, INV-10).
- **E01-REQ-153 – Sin aviso en otro caso:** IF una respuesta no es la de un PIN erróneo ya contado al entrar con 2 intentos o 1 antes de la espera, THEN el Sistema deberá responder sin `attemptsLeft` (INV-1, INV-6).
- **E01-REQ-154 – Texto del aviso:** WHEN `/api` responde `pin_incorrect` con `attemptsLeft`, la web deberá mostrar «Prueba otra vez. Te quedan 2 intentos» o, si vale 1, «Prueba otra vez. Te queda 1 intento», y desplazar la pantalla sin transición hasta el mensaje.
- **E01-REQ-155 – Sesión caducada explicada:** WHEN la web devuelve a una persona a la pantalla de PIN tras un `unauthenticated` con `details` `{reason: "expired"}`, la web deberá mostrar encima del teclado «Ha pasado mucho tiempo. Escribe tu PIN otra vez» (INV-1).
- **E01-REQ-156 – Pista de PIN fácil:** WHILE la web pide elegir un PIN nuevo, también en «Cambiar PIN» de «Yo», la web deberá mostrar «No vale 1234, 1111 ni un año».
- **E01-REQ-157 – PIN débil a la primera:** WHEN una persona escribe por primera vez un PIN nuevo débil, la web deberá mostrar «Muy fácil. Elige otro.» sin pedir repetirlo ni enviarlo al Sistema (INV-6).
- **E01-REQ-158 – Una sola regla de PIN débil:** El Sistema deberá decidir si un PIN es débil con una única función pura de `packages/contracts`, usada por la web y por el servidor, con la autoridad en el servidor (INV-1, INV-10).
- **E01-REQ-159 – Banda sin conexión con icono:** IF no hay conexión, THEN la web deberá mostrar la banda «No hay conexión» con un icono de señal tachada que se entienda sin leer (INV-10).
- **E01-REQ-160 – Sin conexión sin atenuar:** WHILE no hay conexión, la web deberá mostrar las acciones desactivadas con el estilo desactivado de `DESIGN.md`, sin atenuar la pantalla (INV-10).
- **E01-REQ-161 – Sesión caducada distinguida:** IF una acción que exige sesión recibe una sesión que existe pero ha superado uno de sus límites de vida, THEN el Sistema deberá responder `unauthenticated` con `details` `{reason: "expired"}`, y sin `details` en cualquier otro `unauthenticated` (INV-1, INV-6).
- **E01-REQ-162 – Nombre del Clan al arrancar:** WHEN el operador arranca el Clan con un `clanName` válido, el Sistema deberá guardarlo como nombre del Clan, normalizado como los demás nombres visibles.
- **E01-REQ-163 – Arranque sin nombre de Clan:** IF el arranque llega sin `clanName` o con uno que no cumple la regla de E01-REQ-166, THEN el Sistema deberá responder `validation_failed` sin crear datos.
- **E01-REQ-164 – Nombre del Clan en la web:** WHEN la web nombra al Clan, la web deberá mostrar el nombre guardado, recibido en `clanName` de `Me`, y nunca uno propio de la aplicación (INV-10).
- **E01-REQ-165 – Sin nombres fijos:** El repositorio deberá carecer de nombres de Clan o de Familia integrados en el código y usar solo nombres inventados en la siembra, las pruebas y los ejemplos.
- **E01-REQ-166 – Longitud de nombres de Clan y de Familia:** El Sistema deberá admitir en los nombres de Clan y de Familia de 1 a 24 caracteres, con los mismos caracteres y la misma normalización que los nombres visibles, mantener en 12 los de Miembro y de Carogotchi y rechazar los demás con `validation_failed`.
- **E01-REQ-167 – Nombres largos en pantalla:** WHEN una pantalla muestra un nombre de Clan o de Familia que no cabe en una línea, la web deberá pasarlo a una segunda línea sin recortarlo.
- **E01-REQ-168 – Cambiar el nombre del Clan:** WHEN el Administrador del Clan cambia el nombre del Clan en Clan (administración), el Sistema deberá guardarlo según E01-REQ-166 y anotar el cambio en el registro de seguridad solo con ids, tipo e instante.
- **E01-REQ-169 – Cambio de PIN repetido:** WHEN llega otra vez la petición de «Cambiar PIN» que ya cambió el PIN de la sesión, el Sistema deberá responder como el cambio correcto sin contar un fallo ni escribir otro PIN (INV-10).
- **E01-REQ-170 – Marca del cambio:** IF una petición de «Cambiar PIN» no coincide en sesión, id de intento, PIN actual y PIN nuevo con la marca guardada en el lote del último cambio correcto, THEN el Sistema deberá tratarla como una petición nueva, sin responder éxito solo porque el PIN nuevo coincida con el guardado (INV-1).
- **E01-REQ-171 – «Soy nuevo» repetido:** IF «Soy nuevo» recibe `name_taken` y ese nombre no estaba en la lista de perfiles que la web mostró antes del alta, THEN la web deberá mostrar «Puede que ya estés. Busca tu nombre.» con «Elegir perfil».
- **E01-REQ-172 – Id por PIN escrito:** WHEN la web envía un PIN para entrar, verificarlo o cambiarlo, la web deberá acompañarlo de un id aleatorio nuevo por cada PIN escrito, que repite solo si repite esa misma petición.
- **E01-REQ-173 – PIN erróneo repetido:** IF llega otra vez un PIN erróneo con el mismo id, THEN el Sistema deberá responder sin contar otro fallo, comparando y contando en la misma sentencia `UPDATE ... RETURNING` un HMAC con pepper de un prefijo propio, el Miembro o la sesión, la credencial vigente (su sal), el id y el PIN (INV-1, INV-6).
- **E01-REQ-174 – El id no abre nada:** El Sistema deberá comprobar primero la espera y el bloqueo y no deberá dar por repetido un intento solo por su id (INV-1).
- **E01-REQ-175 – Id opcional:** WHILE puedan quedar abiertas páginas anteriores, el Sistema deberá aceptar peticiones de PIN sin el id y contarlas como hasta ahora.
- **E01-REQ-176 (OKR-5) – Renovación acotada:** El Sistema deberá escribir la renovación de una sesión como mucho una vez por minuto y sesión, para que un Miembro que repite peticiones rechazadas no agote las escrituras diarias del Clan.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | La plataforma portable despliega en preview | E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-05, E01-REQ-06, E01-REQ-12, E01-REQ-13, E01-REQ-17, E01-REQ-18, E01-REQ-38, E01-REQ-40, E01-REQ-116, E01-REQ-117, E01-REQ-118, E01-REQ-119, E01-REQ-120, E01-REQ-121, E01-REQ-122, E01-REQ-123, E01-REQ-124, E01-REQ-125, E01-REQ-126, E01-REQ-127, E01-REQ-128, E01-REQ-143, E01-REQ-148 | INV-6, INV-10 | OKR-5 |
| **S5** | El Administrador del Clan abre el juego y entra con su PIN | E01-REQ-07, E01-REQ-08, E01-REQ-09, E01-REQ-10, E01-REQ-11, E01-REQ-14, E01-REQ-16, E01-REQ-19, E01-REQ-20, E01-REQ-21, E01-REQ-22, E01-REQ-23, E01-REQ-24, E01-REQ-26, E01-REQ-27, E01-REQ-35, E01-REQ-39, E01-REQ-41, E01-REQ-83, E01-REQ-88, E01-REQ-89, E01-REQ-90, E01-REQ-91, E01-REQ-93, E01-REQ-94, E01-REQ-95, E01-REQ-96, E01-REQ-98, E01-REQ-99, E01-REQ-139, E01-REQ-142, E01-REQ-144, E01-REQ-145, E01-REQ-151 | INV-1, INV-6, INV-10 |  |
| **S4** | El PIN y la sesión resisten a quien no es su dueño | E01-REQ-25, E01-REQ-28, E01-REQ-29, E01-REQ-30, E01-REQ-31, E01-REQ-32, E01-REQ-33, E01-REQ-34, E01-REQ-36, E01-REQ-54, E01-REQ-55, E01-REQ-62, E01-REQ-75, E01-REQ-84, E01-REQ-85, E01-REQ-86, E01-REQ-87, E01-REQ-92, E01-REQ-97, E01-REQ-100, E01-REQ-129, E01-REQ-130 | INV-1, INV-6, INV-10 |  |
| **S7** | Los avisos de entrada se entienden a la primera | E01-REQ-152, E01-REQ-153, E01-REQ-154, E01-REQ-155, E01-REQ-156, E01-REQ-157, E01-REQ-158, E01-REQ-159, E01-REQ-160, E01-REQ-161 | INV-1, INV-6, INV-10 |  |
| **S8** | El Clan tiene el nombre que le pone quien lo instala | E01-REQ-162, E01-REQ-163, E01-REQ-164, E01-REQ-165, E01-REQ-166, E01-REQ-167 | INV-1, INV-10 |  |
| **S2** | Cada Familia entra desde su móvil | E01-REQ-15, E01-REQ-37, E01-REQ-42, E01-REQ-43, E01-REQ-44, E01-REQ-45, E01-REQ-46, E01-REQ-47, E01-REQ-48, E01-REQ-49, E01-REQ-50, E01-REQ-51, E01-REQ-52, E01-REQ-53, E01-REQ-56, E01-REQ-57, E01-REQ-58, E01-REQ-59, E01-REQ-60, E01-REQ-61, E01-REQ-101, E01-REQ-102, E01-REQ-103, E01-REQ-104, E01-REQ-131, E01-REQ-132, E01-REQ-133, E01-REQ-146, E01-REQ-149, E01-REQ-150, E01-REQ-168 | INV-1, INV-2, INV-4, INV-6, INV-10 | OKR-1 |
| **S3** | El Administrador de Familia gestiona a los suyos | E01-REQ-63, E01-REQ-64, E01-REQ-65, E01-REQ-66, E01-REQ-67, E01-REQ-68, E01-REQ-69, E01-REQ-70, E01-REQ-71, E01-REQ-72, E01-REQ-73, E01-REQ-74, E01-REQ-82, E01-REQ-105, E01-REQ-106, E01-REQ-107, E01-REQ-108, E01-REQ-109, E01-REQ-110, E01-REQ-111, E01-REQ-112, E01-REQ-113, E01-REQ-114, E01-REQ-134, E01-REQ-135, E01-REQ-136, E01-REQ-137, E01-REQ-138, E01-REQ-140, E01-REQ-141, E01-REQ-147 | INV-1, INV-4, INV-6, INV-11 | OKR-1 |
| **S9** | Las peticiones repetidas no cuentan dos veces | E01-REQ-169, E01-REQ-170, E01-REQ-171, E01-REQ-172, E01-REQ-173, E01-REQ-174, E01-REQ-175, E01-REQ-176 | INV-1, INV-6, INV-10 | OKR-5 |
| **S6** | El juego abre en producción con copias y vigilancia | E01-REQ-76, E01-REQ-77, E01-REQ-78, E01-REQ-79, E01-REQ-80, E01-REQ-81, E01-REQ-115 | INV-6 | OKR-5 |

## Done when

- En producción, un Administrador de Familia da de alta a un niño desde su móvil y le restablece el PIN sin ayuda técnica (INV-11).
- La prueba que recorre todas las rutas sin sesión, con otro Miembro y con otra Familia pasa (INV-1, INV-2, INV-11).
- La factura del proveedor es 0 € y el percentil 95 de CPU es de 5 ms o menos (OKR-5).
- Cada Miembro tiene Familia e instantes de alta y retirada consultables para OKR-1.
- Una copia semanal se ha restaurado en local antes de abrir el juego (INV-6).

## Plan de oleadas

Análisis de la fase 2 de `docs/process/epic-loop.md`, 2026-12-26. El orden y las dependencias mandan en `tickets/tickets.toml`; esta sección añade propiedad de archivos, pistas y pasos de persona.

### Grafo y orden

```mermaid
flowchart LR
  S1["1.1 Plataforma"] --> S5["1.5 Arranque y entrada"] --> S4["1.4 PIN y sesión"] --> S7["1.7 Avisos de entrada"] --> S8["1.8 Nombre del Clan"] --> S2["1.2 Familias"] --> S3["1.3 Gestión de Miembros"] --> S9["1.9 Peticiones repetidas"] --> S6["1.6 Producción"]
  E11["11.14 Cierre de la revisión de seguridad (E11)"] --> S6
```

Sin ciclos: `tickets.py status` da una sola cadena, `1.1 → 1.5 → 1.4 → 1.7 → 1.8 → 1.2 → 1.3 → 1.9 → 1.6`, sin prerrequisitos sin declarar. Desde el 2027-01-01 la 1.6 espera además a la 11.14, de una épica posterior, y `order_conflict` lo señala a propósito (D-E11-01).

**E01 es una cadena.** Hay nueve oleadas de una historia y ninguna pareja de historias se ejecuta en paralelo. Las historias 1.5 a 1.3 escriben además en `packages/contracts`, `apps/api/src/features/clan`, `apps/api/migrations` y `apps/web`. El paralelismo está dentro de cada historia.

### Historias de contrato

No hay una sola:

- **1.1** crea las costuras de plataforma: envoltorio de error, `authorise`, contrato de almacén, `commitBatch`, guardas, `AppConfig`, `RateLimiter` y cliente de API.
- **1.5** crea los contratos y tablas de dominio que amplían 1.4, 1.2 y 1.3: `auth.ts`, `clan.ts` y las primeras tablas de `clan`. La 1.8 amplía `clan.ts` con el nombre del Clan y `GroupName`, que la 1.2 consume.

### Cómo trabajan las dos pistas

- **Paso 0 de cada historia (pista de implementación, se confirma antes de abrir las dos pistas).** Fija migraciones, esquemas de `packages/contracts`, rutas registradas con su `action` (sin lógica), puertos y forma de controlar el reloj y sembrar datos. La columna de arquitectura deja columnas, índices y esquemas de petición a cada épica y `arch-epic-entrar-en-el-clan` los fija para E01; el paso 0 los lleva a código. Sin este paso, la pista de tests no puede sembrar D1 ni llamar a las rutas. En 1.1 el paso 0 crea también el esqueleto del repositorio, todas las dependencias (incluidas las de test) y los scripts.
- **Pista de tests.** Posee `apps/api/test/**`, `e2e/**`, `apps/api/vitest.config.ts` y `e2e/playwright.config.ts`. Escribe desde las cláusulas EARS. Playwright localiza por rol accesible y texto de `EXPERIENCE.md`.
- **Pista de implementación.** Posee `apps/*/src/**`, `apps/api/migrations/**`, `apps/web/public/**`, `packages/**`, `.github/**` y el resto de la configuración compartida: `package.json` (raíz y paquetes), `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `tsconfig*.json`, `biome.json`, `wrangler.jsonc` y `vite.config.ts`. Sus pruebas unitarias, si las hay, van junto al código como `*.unit.test.ts`.
- **Cruces.** La pista de tests no toca `package.json` ni `src/`; si necesita una dependencia, un script o un puerto de prueba, lo pide. La pista de implementación no edita los tests de aceptación.
- Tras el paso 0, la implementación puede dividirse en API (`apps/api`) y web (`apps/web`).

`packages/rules` y `packages/content` no se crean en E01 (ver Boundaries); sus puertas de CI llegan con E02.

### Oleadas

| Oleada | Historia | Tras | Riesgo |
| --- | --- | --- | --- |
| 1 | 1.1 La plataforma portable despliega en preview | – | Alto: fija las costuras de autorización, atomicidad y portabilidad de todas las épicas |
| 2 | 1.5 El Administrador del Clan abre el juego y entra con su PIN | 1.1 | Alto: secretos, operador, sesiones y primeras migraciones de datos de menores |
| 3 | 1.4 El PIN y la sesión resisten a quien no es su dueño | 1.5 | Alto: bloqueo, intentos simultáneos y caducidad de sesión |
| 4 | 1.7 Los avisos de entrada se entienden a la primera | 1.4 | Alto: cambia las respuestas de entrada y de sesión ya construidas y la regla de PIN débil |
| 5 | 1.8 El Clan tiene el nombre que le pone quien lo instala | 1.7 | Medio: cambia el arranque del operador, la respuesta `Me` y la regla de nombres ya construidos, sin tocar permisos, sesiones ni migraciones |
| 6 | 1.2 Cada Familia entra desde su móvil | 1.8 | Alto: permisos, alta, códigos, pases, guarda de actor activo y carreras por la última plaza |
| 7 | 1.3 El Administrador de Familia gestiona a los suyos | 1.2 | Alto: alcance entre Familias, retirada, reactivación y comprobación de la guarda de actor activo en todos los comandos |
| 8 | 1.9 Las peticiones repetidas no cuentan dos veces | 1.3 | Alto: cambia el recuento de intentos de PIN y la renovación de sesión |
| 9 | 1.6 El juego abre en producción con copias y vigilancia | 1.9 y 11.14 | Alto: datos reales, copias, borrado de caducados y migración de producción |

Todas menos la 1.8 son de riesgo alto: implementación en Opus (fase 3 del loop) y revisión de seguridad del diff donde la historia la pide.

### Archivos y contratos por historia

| Historia | Carpetas y archivos que crea (C) o amplía (A) | Contratos que crea | Contratos que consume |
| --- | --- | --- | --- |
| 1.1 | C: raíz del monorepo; `apps/api/src/{http,store,platform/cloudflare}`, `apps/api/migrations`, `apps/api/wrangler.jsonc`; `apps/web` (página provisional y `src/app`); `packages/contracts`; `.github/workflows/ci.yml` con `preview` | `contracts/src/errors.ts`, `http/policy.ts`, `http/platform-ports.ts`, `store/store.ts`, `store/commit-batch.ts`, `batch_guard` | Ninguno |
| 1.5 | C: `apps/api/src/features/clan`, rutas de operador y acceso en `http`, `apps/web/src/features/entry`, teclado de PIN y avatares en `apps/web`. A: `migrations`, `platform/cloudflare`, `src/app`, comando de siembra de datos inventados para `preview` | `contracts/src/auth.ts`, `contracts/src/clan.ts`; tablas de Clan, Familia, código, Miembro, sesión y pase | Los de 1.1 |
| 1.4 | A: `features/clan`, `http` (sesión, límite), `platform/cloudflare` (limitador), `wrangler.jsonc`, `migrations`, `apps/web/src/{app,features/entry}` | Respuestas de bloqueo en `auth.ts`, contador y caducidad, tabla y función del registro de seguridad | `auth.ts`, `RateLimiter`, `commitBatch`, `policy.ts` |
| 1.7 | C: `packages/contracts/src/pin.ts`. A: `packages/contracts/src/{auth,errors}.ts`, `apps/api/src/{http,features/clan}`, `apps/web/src/{app,features/entry}` (incluido el icono de sin conexión). Sin migración ni rutas nuevas | `details` de `pin_incorrect` y de `unauthenticated`, y regla compartida de PIN débil | `auth.ts`, `errors.ts`, sesión y bloqueo de 1.4 |
| 1.8 | A: `packages/contracts/src/{clan,auth}.ts` y `apps/api/src/features/clan`. Sin migración, rutas nuevas ni cambios en `apps/web` | `clanName` en el arranque y en `Me`, y `GroupName` | `clan.ts`, `auth.ts`, operador y sesión de 1.5 |
| 1.2 | C: `apps/web/src/features/{me,admin-clan}`. A: `features/clan`, `http`, `store` (guarda `memberActive`), `migrations`, `contracts`, `apps/web/src/{app,features/entry}` | Familias, cambio del nombre del Clan, códigos, perfil nuevo, «Yo», PIN en sesión (`pin_required` en la web), pase liberado | `auth.ts`, `clan.ts`, `GroupName` y `clanName` de 1.8, sesión y registro de seguridad de 1.4 |
| 1.3 | C: `apps/web/src/features/admin-family`. A: `features/clan`, `http`, `migrations`, `contracts/src/clan.ts`, `apps/web/src/features/admin-clan` | Alta, renombrado, restablecimiento, `member_retirements`, retirada, reactivación y lista de retirados | Los anteriores; diálogos y pantallas de 1.2 |
| 1.9 | A: `features/clan`, `http`, `migrations`, `contracts/src/auth.ts`, `apps/web/src/{app,features/entry,features/me}`. Sin rutas nuevas | Id opcional por PIN escrito, marca del cambio de PIN y HMAC del intento | Reserva de intentos, sesión y «Soy nuevo» |
| 1.6 | C: `.github/workflows/{deploy,backup,health}.yml`, captura y envío de errores en `apps/web/src/app`, `POST /api/client-errors`. A: `wrangler.jsonc` (`production`), `contracts` | Esquema de errores de la web, flujos de despliegue, copia, limpieza y vigilancia | `AppConfig`, `/api/health`, sesión, tablas de sesión y pase |

Las migraciones toman el siguiente número libre al escribirlas (AD-19); al ser una cadena no hay colisiones.

Datos que una historia usa antes de que exista la historia que los cambia en pantalla:

- El paso 0 de 1.5 incluye en la tabla de Miembro el estado (`active`, `retired`) y el contador de fallos de PIN. Así 1.5 cubre E01-REQ-83 y 1.4 cubre E01-REQ-92 y E01-REQ-100 sembrando datos; el comando de retirada llega en 1.3.
- El rescate del operador nace en 1.5 sin anotación; 1.4 crea el registro de seguridad y la añade (E01-REQ-75).
- El bloqueo de 1.4 solo se levanta desde la pantalla a partir de 1.3 (E01-REQ-65).

### Dónde viven los tests de aceptación

| Historia | Vitest (pista de tests) | Playwright (pista de tests) | Pista de implementación |
| --- | --- | --- | --- |
| 1.1 | `apps/api/test/platform/**`; `apps/api/test/node/**` (regla de Biome y configuración, en Node) | `e2e/specs/platform-smoke.spec.ts` | Archivos de la fila 1.1 |
| 1.5 | `apps/api/test/entry/**` (incluye el recorrido de todas las rutas) | `e2e/specs/entry.spec.ts` | Archivos de la fila 1.5 |
| 1.4 | `apps/api/test/pin-session/**` | `e2e/specs/pin-session.spec.ts` | Archivos de la fila 1.4 |
| 1.7 | `apps/api/test/entry-notices/**`; actualiza `apps/api/test/support/{pin-session,seams}.ts`, `apps/api/test/pin-session/{ladder,session-lifetime}.test.ts` y `apps/api/test/CONTRACTS-1.4.md` | `e2e/specs/entry-notices.spec.ts`; actualiza `e2e/specs/{pin-session,entry}.spec.ts` y `e2e/support/labels.ts` | Archivos de la fila 1.7 |
| 1.8 | `apps/api/test/clan-name/**` y `apps/api/test/node/no-built-in-names.test.ts`; actualiza `apps/api/test/support/**`, `apps/api/test/entry/*.test.ts`, `apps/api/test/node/seed-invented.test.ts` y `apps/api/test/platform/{config-and-ports,request-logs}.test.ts` | Ningún spec nuevo, porque ninguna pantalla nombra aún al Clan; actualiza `e2e/support/{clan,invented-names}.ts` | Archivos de la fila 1.8 y sus `*.unit.test.ts` |
| 1.2 | `apps/api/test/families/**` | `e2e/specs/families.spec.ts` | Archivos de la fila 1.2 |
| 1.3 | `apps/api/test/members/**` (incluye las carreras) | `e2e/specs/members.spec.ts` | Archivos de la fila 1.3 |
| 1.9 | `apps/api/test/repeats/**` | `e2e/specs/repeats.spec.ts` | Archivos de la fila 1.9 |
| 1.6 | `apps/api/test/operations/**` | `e2e/specs/operations.spec.ts` | Archivos de la fila 1.6 |

Los ayudantes compartidos (`apps/api/test/support/**`, `e2e/support/**`) son de la pista de tests. Las tablas o rutas que solo existen para probar (dos comandos sobre la misma fila en 1.1, acción de administración en 1.4) viven en `apps/api/test`, no en `migrations` ni en `src`.

### Pasos de persona y verificación local

| Historia | Solo una persona | Un agente construye y verifica en local |
| --- | --- | --- |
| 1.1 | Cuenta de Cloudflare Free con segundo factor y acceso del product owner, D1 de `preview`, token de CI (Workers y D1) como secreto del repositorio; autorizar `push` y pull request; comprobar `preview` y el limitador por IP en el plan | Worker, web, `/api/health` sobre D1 local, costuras, regla de Biome, CSP y registros. CI y despliegue solo se comprueban de verdad en GitHub |
| 1.5 | `AUTH_PEPPER` en `preview` antes de abrir la pull request (y en el gestor de contraseñas), `OPERATOR_TOKEN` solo durante el arranque del Clan, comando de siembra, prueba en un móvil y en Safari sobre `preview` | Operador, entrada, sesión y pantallas con secretos de prueba y D1 local |
| 1.4 | Tras el push: comprobar que las versiones antiguas ya no responden, arrancar de nuevo el Clan y probar el limitador y un móvil en `preview` ([pasos humanos](../../../../docs/process/pasos-humanos.md)) | Todo, con reloj controlado y limitador falso. El limitador real de Cloudflare solo se comprueba desplegado |
| 1.7 | Prueba en un móvil sobre `preview` | Todo lo demás, con reloj controlado y datos inventados |
| 1.8 | Arrancar `preview` con un nombre de Clan y comprobar la entrada en un móvil | Todo lo demás, con datos inventados |
| 1.2 | Prueba con dos móviles y un dispositivo compartido | Todo lo demás, con varios contextos de navegador |
| 1.3 | Ninguno obligatorio | Todo |
| 1.9 | Ninguno obligatorio | Todo, con reloj controlado y peticiones repetidas |
| 1.6 | D1 `production` en `eu`, secretos, clave `age`, fusión en `main`, arranque, borrado de `OPERATOR_TOKEN`, correo de aviso, restauración de una copia, p95 de CPU y factura | Flujos, ruta de errores, limpieza y ensayo de exportar y restaurar con datos inventados y una clave de prueba |

La CI vacía y recrea la D1 de `preview` en cada pull request: tras cada despliegue hay que repetir a mano el arranque del Clan y la siembra antes de probar.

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
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md (AD-23 a AD-31)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml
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
- Assumption: «Clan» como etiqueta de pestaña o segmento y frases como «quien lleva el clan» son palabras comunes y no se sustituyen por el nombre del Clan; antes de abrir sesión ninguna pantalla lo nombra (INV-1).
- Assumption: un secreto de operador erróneo se deniega sin cambiar datos; el código de respuesta lo elige quien construye.
- Assumption: el Administrador del Clan puede quitar el cargo a un Administrador de Familia, además de designarlo.
- Assumption: las acciones de Carodex, cuidado y Carogotchi de la tabla de AD-11 las registra cada épica dueña.
- Decision: 2026-12-26 – product owner: aprueba las seis historias de E01 (`refined: true`) y pide empezar la construcción.
- Decision: 2026-12-26 – product owner: «Otra familia» no borra el pase de dispositivo; cierra la sesión y marca el pase como liberado, y el siguiente pase canjeado en ese dispositivo hereda su historial de dispositivo compartido, como con los anulados, porque si no una tableta compartida perdería esa condición y tendría la sesión larga de un dispositivo personal («AD-14 – Sesiones opacas y dispositivo compartido»).
- Source conflict: A-UX-7 de EXPERIENCE.md dice que el pase se borra al tocar «Otra familia»; manda la Decision anterior y AD-14. Corregido en A-UX-7.
- Decision: 2026-12-26 – product owner: retirar a un Miembro ya retirado responde `state_changed` a quien puede gestionarlo y `not_found` a los demás, porque quien lo gestiona necesita saber que ya está hecho y nadie más debe saber que existe (ajusta E01-REQ-109 y E01-REQ-110).
- Decision: 2026-12-26 – product owner (confirmada): el rescate `reset-clan-admin` puede emitir un Código de Familia (`issueFamilyCode`) como excepción de emergencia a que solo el Administrador del Clan maneja códigos, porque sin pase vigente ni código no podría volver a entrar (A-E01-12).
- Decision: 2026-12-26 – product owner: la reserva del intento de PIN es la única escritura fuera de `commitBatch`, como excepción declarada a E01-REQ-17, porque una sola sentencia atómica devuelve la fila y un lote no (AD-23).
- Decision: 2026-12-26 – product owner: el límite por IP y el 404 de las rutas de operador van antes de validar el esquema, como excepción al orden de AD-4, porque AD-13 y AD-15 exigen que se comprueben primero.
- Decision: 2026-12-26 – product owner: la guarda `memberActive` llega en la historia 1.2 y no en la 1.3, porque el cambio de rol ya compite con comandos en vuelo (AD-25); la 1.3 comprueba que todos la llevan (E01-REQ-112).
- Decision: 2026-12-26 – product owner: `@cloudflare/vite-plugin` se queda en la línea 1.x, porque Wrangler no puede desplegar la salida de la 2.x y el diseño de despliegue depende de ello.
- Decision: 2026-12-26 – el sembrado de datos inventados de `preview` pasa de E01-REQ-04 (historia 1.1) a E01-REQ-151 (historia 1.5), porque la 1.1 no tiene tablas de dominio.
- Decision: 2026-12-26 – product owner: la CI no arranca el Clan en `preview` ni tiene el token de operador; solo despliega y migra la D1 recreada. El Clan se arranca a mano por el endpoint de operador (el operador pone `OPERATOR_TOKEN` en `preview` para la operación y lo borra después) y las Familias y los Miembros inventados de E01-REQ-151 los inserta un comando de siembra que el operador ejecuta tras ese arranque. Ningún resumen de job de la CI recibe credenciales.
- Decision: 2026-12-26 – product owner: WebKit descarta las cookies `__Host-` sobre `http://localhost` sin TLS y se acepta; el desarrollo local y las pruebas automáticas en navegador usan Chromium o Firefox y Safari se comprueba en `preview`.
- Decision: 2026-12-26 – un Miembro sin cargo que intenta una acción de administración recibe `forbidden`, porque no tiene la acción en la matriz de permisos; el `not_found` uniforme es para quien tiene la acción y apunta a un Miembro que no puede ver (inexistente o retirado), y fuera de su alcance sigue recibiendo `forbidden` (E01-REQ-66), porque manda la matriz de permisos de `arch-epic-entrar-en-el-clan`.
- Decision: 2026-12-26 – product owner: el rechazo de PIN débiles es «moderado» y concreta E01-REQ-25: el mismo dígito cuatro veces; cuatro dígitos que suben o bajan de uno en uno, donde 9→0 y 0→9 son pasos; 1900 a 2099; y 1212, 1122, 2580, 0852, 1313, 6969 y 1004. Un PIN temporal nunca es débil («AD-13»).
- Decision: 2026-12-26 – product owner: la espera se muestra sin cuenta atrás, redondeada hacia arriba («menos de un minuto» por debajo de 60 s, minutos hasta 60 incluidos, horas enteras por encima); el teclado se activa solo al pasar, y un bloqueo añade quién lo restablece («State Patterns» de EXPERIENCE.md).
- Decision: 2026-12-26 – product owner: una entrada con PIN nunca se reenvía; si falla o no contesta en 10 s, «No ha podido ser» con el teclado vacío y sin «Reintentar», porque cada entrada cuenta como intento antes de comprobarse. Es una excepción a E01-REQ-99; elegir PIN y canjear el código conservan «Reintentar».
- Decision: 2026-12-26 – al construir 1.4: los mensajes que detienen el teclado y los de fallo se desplazan a la vista; con cuatro dígitos y un fallo solo funciona «Borrar»; la banda sin conexión no mueve el teclado.
- Decision: 2026-12-26 – una sesión caducada vuelve al PIN del mismo perfil, recordado solo en memoria (tras recargar, «Elegir perfil»), y se detecta al volver a verse la página o volver la conexión, sin renovar la sesión (concreta E01-REQ-36).
- Decision: 2026-12-26 – el límite por IP cuenta por IPv4 completa o prefijo IPv6 /64, con un solo contador de 60 peticiones cada 60 s para canje y entrada que falla cerrado con 500 (concreta E01-REQ-33).
- Decision: 2026-12-26 – el reloj de una petición se lee una vez, después de leer su cuerpo («AD-30»).
- Decision: 2026-12-26 – cada entorno desactiva las URL por versión (`preview_urls: false`, `workers_dev: true`), porque una versión antigua seguiría accesible contra la misma base de datos.
- Decision: 2026-12-26 – product owner: desde el tercer PIN erróneo seguido el mensaje dice cuántos intentos quedan antes de la espera, porque una espera sin aviso sorprende a niños y mayores y quien tiene el dispositivo ya puede contar sus fallos (E01-REQ-152 a E01-REQ-154; ajusta E01-REQ-86; «AD-13»).
- Decision: 2026-12-26 – product owner: la vuelta al PIN por sesión caducada se explica con una línea encima del teclado, porque sin motivo la persona no sabe por qué se le pide otra vez (E01-REQ-155).
- Decision: 2026-12-26 – product owner: al elegir PIN hay una pista y un PIN débil se rechaza al escribirlo la primera vez, para no hacer repetir un PIN que no vale; la regla es una sola función en `packages/contracts` y decide el servidor (E01-REQ-156 a E01-REQ-158; «AD-27»).
- Decision: 2026-12-26 – product owner: sin conexión se ve la banda con icono y las acciones desactivadas, sin atenuar la pantalla, porque se entiende sin leer y `DESIGN.md` no admite transparencias parciales (E01-REQ-159 y E01-REQ-160).
- Decision: 2026-12-26 – product owner: el servidor distingue la sesión caducada de la cerrada; `unauthenticated` lleva `details` `{reason: "expired"}` solo si la sesión presentada existe y ha superado un límite de vida, para no decir «Ha pasado mucho tiempo» cuando se cerró. Solo quien tiene la cookie de esa sesión puede recibirlo (E01-REQ-161; «AD-14»).
- Decision: 2026-12-26 – product owner: el PIN escrito dentro de una sesión no avisa de los intentos que quedan (E01-REQ-153).
- Decision: 2026-12-26 – product owner: «No vale 1234, 1111 ni un año» es una excepción aceptada a la regla de 6 palabras («Voice and Tone»).
- Decision: 2026-12-26 – product owner: el aviso de PIN erróneo con intentos se desplaza a la vista como los mensajes que detienen el teclado; lo demás de UXQ-19 sigue abierto (E01-REQ-154).
- Decision: 2026-12-26 – product owner: el icono de sin conexión es una señal tachada en píxel, arte provisional como los demás iconos (E01-REQ-159).
- Decision: 2026-12-26 – product owner: E01-REQ-152 a E01-REQ-161 forman la historia 1.7 «Los avisos de entrada se entienden a la primera», que se construye antes de la 1.2, porque con ellos la 1.2 pasaba de 30 a 39 requisitos; la aprueba para construir (`refined: true`). E01-REQ-156 y E01-REQ-157 quedan enteros en la 1.7 y la 1.2 reutiliza la pantalla de elegir PIN en «Soy nuevo» y en «Cambiar PIN».
- Decision: 2026-12-26 – product owner: el clan es configurable. El operador da el nombre del Clan al arrancarlo (`clanName`, obligatorio) y es el que muestra el juego; ningún código, dato de siembra, prueba ni ejemplo lleva el nombre de un clan o de una familia real (los ejemplos usan el Clan «Los Olivos» y las Familias «Olivo Uno» y «Olivo Dos»), porque la instalación no debe quedar atada a una familia concreta y el repositorio es público. Caromagotchi, Carogotchi y Carodex son marcas del producto y no cambian. Entra en la historia 1.2 (E01-REQ-162 a E01-REQ-165). No hace falta migrar datos porque todavía no existe una base de producción.
- Decision: 2026-12-26 – product owner: E01-REQ-162 a E01-REQ-165 salen de la historia 1.2 a la nueva historia 1.8 «El Clan tiene el nombre que le pone quien lo instala», que se construye entre la 1.7 y la 1.2, porque con ellos la 1.2 pasaba de 30 a 34 requisitos; la aprueba para construir (`refined: true`).
- Decision: 2026-12-26 – product owner: los nombres de Clan y de Familia admiten hasta 24 caracteres y los de Miembro y de Carogotchi siguen en 12; los demás límites de caracteres no cambian y las pantallas pasan un nombre largo a dos líneas sin recortarlo (E01-REQ-166 y E01-REQ-167, historia 1.8). Cambia la regla de 12 que la historia 1.5 construyó para el nombre de Familia.
- Decision: 2026-12-26 – product owner: el Administrador del Clan puede cambiar el nombre del Clan desde Clan (administración), con PIN reciente como el resto de la administración (E01-REQ-168, historia 1.2, que queda en 31 requisitos).
- Decision: 2026-12-27 – decisión de producto durante la historia 1.7: «Prueba otra vez», «Muy fácil. Elige otro.» y «No son iguales» también se desplazan a la vista, como los demás mensajes de PIN, y ningún mensaje queda tapado por la banda sin conexión; cierra UXQ-19 y sustituye la parte de UXQ-19 que la decisión sobre E01-REQ-154 dejaba abierta («State Patterns» de EXPERIENCE.md).
- Decision: 2026-12-27 – al revisar la historia 1.7: los cuadrados y el teclado de PIN van fijos abajo y las teclas miden 64 px de alto, porque con el texto al 200 % un mensaje que desaparecía hacía que las teclas se movieran bajo el dedo; en una ventana de menos de 480 px de alto el teclado se desplaza con la página («Component Patterns» de EXPERIENCE.md).
- Decision: 2026-12-27 – al construir la historia 1.7: cada paso de la entrada se abre arriba del todo; la línea de sesión caducada solo se ve si la web sabe que la sesión caducada es la del perfil al que devuelve, y no la muestra si otra pestaña ha podido cambiar la sesión («State Patterns» de EXPERIENCE.md).
- Open (provisional decision): 2026-12-27 – provisional, tomada con el product owner ausente; pendiente de su reconocimiento: el orquestador recomienda aceptar lo que revela `attemptsLeft` (si un perfil acumula exactamente tres o cuatro fallos seguidos de todos los dispositivos y personas y, comparando respuestas, si alguien entró bien entre medias; ni rol, ni quién ni cuándo), porque su valor práctico es pequeño. Precisa la razón de la decisión sobre E01-REQ-152 a E01-REQ-154, que solo consideraba los fallos propios («Invariants and decisions» de `arch-epic-entrar-en-el-clan`).
- Open: 2026-12-27 – pregunta para el product owner, anotada en la revisión de la historia 1.8: los nombres de Familia que se parecen se guardan como distintos (el apóstrofo `'` U+0027 y el `ʼ` U+02BC, o letras latinas y cirílicas de igual forma). ¿Deben tratarse como repetidos? Si la respuesta es sí, habría que enmendar «AD-28».
- Decision: 2026-12-27 – decidido por el orquestador; pendiente de revisión del responsable de producto: las peticiones repetidas forman la historia 1.9 «Las peticiones repetidas no cuentan dos veces» (E01-REQ-169 a E01-REQ-176), que se construye entre la 1.3 y la 1.6, porque el navegador puede reenviar un `POST` por su cuenta («Amenazas» de `arch-epic-entrar-en-el-clan`). Los comandos de administración cuyas respuestas llevan un secreto siguen sin recibos (AD-6): se recupera restableciendo el PIN o emitiendo otro código.
