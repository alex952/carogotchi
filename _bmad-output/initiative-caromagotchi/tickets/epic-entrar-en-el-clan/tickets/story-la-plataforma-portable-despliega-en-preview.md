---
id: 1
type: story
title: "La plataforma portable despliega en preview"
parent: epic-entrar-en-el-clan
covers: ["E01-REQ-01", "E01-REQ-02", "E01-REQ-03", "E01-REQ-04", "E01-REQ-05", "E01-REQ-06", "E01-REQ-12", "E01-REQ-13", "E01-REQ-17", "E01-REQ-18", "E01-REQ-38", "E01-REQ-40", "E01-REQ-116", "E01-REQ-117", "E01-REQ-118", "E01-REQ-119", "E01-REQ-120", "E01-REQ-121", "E01-REQ-122", "E01-REQ-123", "E01-REQ-124", "E01-REQ-125", "E01-REQ-126", "E01-REQ-127", "E01-REQ-128", "E01-REQ-143", "E01-REQ-148"]
okrs: [OKR-5]
invariants: [INV-6, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md"]
after: []
refined: true
hitl: true
risk: high
---

# La plataforma portable despliega en preview

## Description

Un único Worker sirve en `preview` una página provisional y `/api/health` sobre D1, con la CI, las migraciones, las reglas de portabilidad y las costuras `authorise` y `commitBatch`. Una persona crea la cuenta de Cloudflare, la base D1 y el token.

**Riesgo alto:** es acceso, sesión y permisos sobre datos de menores del clan.

## Requirements

- **E01-REQ-01 – Un solo Worker:** El Sistema deberá servir la web y `/api/*` desde un único Worker en el mismo origen.
- **E01-REQ-02 (OKR-5) – Coste cero:** El Sistema deberá usar D1 como único almacén, sin más servicios de pago que el plan Workers Free.
- **E01-REQ-03 – Puertas de pull request:** WHEN alguien abre o actualiza una pull request, la integración continua deberá ejecutar lint, comprobación de tipos, pruebas de API contra D1 local y el recorrido de humo en tamaño móvil.
- **E01-REQ-04 – Previsualización:** WHEN las puertas de una pull request pasan, la integración continua deberá desplegar el entorno `preview` con una base D1 recreada.
- **E01-REQ-05 – Puerta fallida:** IF una puerta de integración continua falla, THEN la integración continua deberá detener el despliegue.
- **E01-REQ-06 – Migraciones que solo añaden:** WHEN la integración continua despliega, la integración continua deberá aplicar antes las migraciones SQL numeradas, que solo añaden tablas, columnas o índices.
- **E01-REQ-12 – Autorización única:** El Sistema deberá decidir todo permiso en una única función `authorise(actor, action, resource)` que deniega por defecto, con el actor tomado de la sesión.
- **E01-REQ-13 – Ruta sin política:** IF una ruta se registra sin `action`, THEN el Worker deberá negarse a arrancar.
- **E01-REQ-17 – Lote atómico:** El Sistema deberá confirmar cada cambio de estado en un único lote de `commitBatch` con guardas de versión.
- **E01-REQ-18 – Guarda fallida:** IF una guarda o una clave única falla, THEN el Sistema deberá repetir el comando desde la lectura, con 3 intentos como máximo antes de responder `conflict`.
- **E01-REQ-38 – Registros sin datos personales:** El Sistema deberá registrar de cada petición solo id de petición, ruta sin parámetros, estado, duración y código de error.
- **E01-REQ-40 – Seguridad de la web:** El Sistema deberá servir la web con CSP `default-src 'self'`, sin scripts ni fuentes de terceros.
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
- **E01-REQ-143 – Envoltorio de error:** El Sistema deberá responder todo error como `{ error: { code, requestId, details? } }` con los códigos y estados de «Consistency conventions».
- **E01-REQ-148 – Salud:** WHEN se llama a `GET /api/health`, el Sistema deberá responder tras leer D1.

## Invariants & Boundaries

- Binding invariants: `INV-6` (Datos personales mínimos), `INV-10` (Estado compartido único)
- Must not change: Los nombres de rutas, códigos de error y contratos del Contract index que consumirán las historias siguientes.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-01, 02, 148 | Desplegar `preview`, abrir la página provisional y llamar a `/api/health` | Un solo Worker sirve página y `/api`; salud en verde tras leer D1; plan Free | Navegador e inspección de `wrangler.jsonc` |
| E01-REQ-03, 04, 05, 06, 127 | Pull request correcta y otra con una prueba rota | La primera migra y despliega `preview`; la segunda no despliega | Ejecución de CI y revisión de migraciones |
| E01-REQ-116, 117, 118, 119, 120, 123, 124, 125, 126 | Añadir una importación de Cloudflare en `features`; revisar tipos, consultas y llamadas de la web | CI falla; sin tipos de plataforma ni SQL fuera del subconjunto; un solo cliente para los `POST` | CI, comprobación de tipos y revisión |
| E01-REQ-121, 122 | Arrancar sin `PUBLIC_ORIGIN`; forzar una clave única repetida | No arranca; un único error reintentable | Prueba de API |
| E01-REQ-17, 18 | Dos comandos simultáneos sobre la misma fila | Un estado coherente; tras 3 choques, `conflict` | Prueba de API contra D1 local |
| E01-REQ-12, 13 | Pedir una acción no concedida; registrar una ruta sin `action` | Se deniega por defecto; el Worker no arranca | Prueba de API |
| E01-REQ-143 | Provocar un error de cada código común | Envoltorio con `code` y `requestId` y el estado HTTP de la tabla | Prueba de contrato de API |
| E01-REQ-128, 38, 40 | Abrir la página y leer cabeceras y registros | CSP sin terceros; registros sin datos personales ni invocaciones automáticas | Inspección |

Verify: La página provisional y `/api/health` responden en `preview` tras aplicar una migración; CI falla con una importación de Cloudflare fuera de `platform/cloudflare/`.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/epic-entrar-en-el-clan.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#colors
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#typography
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (secciones «AD-1 – Un Worker de Cloudflare con D1», «AD-5 – Lote atómico con guardas de versión», «AD-22 – Portabilidad entre plataformas», Design paradigm and boundaries, Stack, Structural seed and operations, Consistency conventions; AD-4, AD-11, AD-16, AD-19, AD-21)

## Notes

- Comprobación adicional (riesgo alto): revisión de las reglas de importación y de las guardas antes de fusionar.
- Pasos de persona (`hitl`): cuenta de Cloudflare en plan Free con segundo factor y acceso del product owner, D1 de `preview` y token de CI limitado a Workers y D1.
- El sembrado de datos inventados en `preview` queda para la historia 1.5 (E01-REQ-151), porque en esta historia no existen tablas de dominio.
