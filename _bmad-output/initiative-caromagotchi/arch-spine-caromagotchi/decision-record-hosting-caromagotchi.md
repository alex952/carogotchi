---
title: "Alojamiento de Caromagotchi: Cloudflare principal y AWS de reserva"
template: decision-record
version: 1.0.0
category: decisions
status: accepted
created: "2026-12-26"
updated: "2026-12-26"
---

# Alojamiento de Caromagotchi: Cloudflare principal y AWS de reserva

## Status

**accepted.** El product owner designó AWS como reserva el 2026-12-26. La arquitectura eligió los servicios concretos; se confirman con una prueba antes de activarlos.

## Context

- Caromagotchi es un juego privado para 20–40 Miembros, mantenido por una persona en ratos libres.
- OKR-5 fija el coste: Passable ≤ 5 € al mes, Good ≤ 1 €, Excellent 0 €.
- INV-8, INV-9 e INV-10 exigen límites exactos y un único estado compartido. [AD-5](./arch-spine-caromagotchi.md#ad-5--lote-atómico-con-guardas-de-versión) lo resuelve con lotes atómicos y guardas.
- INV-6 pide datos personales mínimos; la arquitectura los guarda en la Unión Europea.
- Un plan gratuito puede cambiar o una cuenta puede fallar. El product owner ya tiene cuentas de AWS.

## Decision drivers

1. Coste estable, sin depender de ofertas de 12 meses.
2. Poco código que cambiar: SQL, transacciones y Hono.
3. Sin servidores que mantener.
4. Camino hacia el tiempo real de E10.

## Options considered

**Alojamiento principal.** La comparación de Cloudflare y Supabase está en [AD-1](./arch-spine-caromagotchi.md#ad-1--un-worker-de-cloudflare-con-d1). No designar reserva era posible, pero dejaría la portabilidad sin reglas.

**Reserva en AWS**

| Criterio | (a) Lambda + Aurora DSQL (elegida) | (b) Lambda + DynamoDB | (c) Lightsail + SQLite | (d) Lambda + SQLite en EFS |
|---|---|---|---|---|
| Coste mensual | 0 USD estimado | 0 USD estimado | Desde 5 USD con IPv4, más copias | No calculado |
| Cambio en SQL | Medio: dialecto PostgreSQL | Total: no hay SQL; se rediseñan tablas, Muro y métricas | Casi nulo | Casi nulo |
| Transacción de AD-5 | Interactiva; conflicto al confirmar (`40001`) | `TransactWriteItems`: condiciones por elemento, 100 acciones, un elemento solo una vez | La de SQLite | SQLite desaconseja los sistemas de archivos en red |
| Mantenimiento | Ninguno de servidores | Ninguno de servidores | Sistema, parches, TLS y copias a mano | Red privada y montaje |
| Copias | Hasta 35 días, de pago | De pago | Instantáneas de pago | Aparte |

- **(b)** encaja muy bien con las guardas y su cuota es siempre gratuita. Pierde porque reescribe todo el acceso a datos.
- **(c)** es la más fiel a D1. Pierde porque añade un servidor que mantener y parte del tope de Passable. El paquete de 3,50 USD solo tiene IPv6.
- **(d)** arriesga la integridad de los datos.
- **API Gateway delante de Lambda:** descartado para HTTP. Su cuota gratuita dura 12 meses y Function URL no tiene un cargo propio publicado. API Gateway solo entraría en E10.
- **Una Function URL sin CloudFront:** más simple, pero sin dominio propio, WAF ni límite por IP.

## Decision

Caromagotchi se alojará en Cloudflare (Workers y D1) y tendrá como reserva designada CloudFront, S3, Lambda y Aurora DSQL en `eu-central-1`. Supabase queda rechazada. La reserva gana porque conserva SQL y transacciones, no tiene servidores y cabe en OKR-5.

**Coste mensual estimado de la reserva**, con la carga de la columna de arquitectura (240 000 peticiones y 48 000 acciones al mes, 30 días):

| Pieza | Uso estimado | Gratis cada mes | Coste |
|---|---|---|---|
| Lambda, 256 MB y 200 ms | 240 000 peticiones; 12 000 GB-s | 1 millón; 400 000 GB-s, siempre | 0 USD |
| Aurora DSQL, actividad | Unas 45 000 DPU | 100 000 DPU | 0 USD |
| Aurora DSQL, datos | Menos de 1 GB | 1 GB | 0 USD |
| CloudFront Free, con WAF, DNS y certificado | Menos de 1 millón de peticiones | 1 millón y 100 GB, sin cargos por exceso | 0 USD |
| Parameter Store estándar | 2 secretos | Sin cargo adicional | 0 USD |
| Recuperación a un instante de DSQL | Menos de 1 GB | Nada | Unos 0,14 USD por GB |
| **Total** | | | **Menos de 1 USD**, sin impuestos |

- **Cálculo de DPU:** 0,39 por acción (4,6 KB escritos, 60 KB leídos y 50 ms de proceso) y 0,14 por lectura (60 KB y 30 ms). Aplica las fórmulas oficiales a tamaños supuestos.
- **Margen:** cada millón de DPU de más cuesta 9,50 USD en Fráncfort. Con 10 veces la actividad estimada saldrían unos 3,40 USD.
- **E10:** 1,14 USD por millón de mensajes y 0,285 USD por millón de minutos de conexión, sin contar la cuota de 12 meses.

## Consequences

- **Más fácil:** cambiar de proveedor toca `platform/`, las migraciones y el despliegue, no las reglas ni las pantallas.
- **Más difícil:** todas las épicas escriben SQL portable y guardas con nombre desde E01 ([AD-22](./arch-spine-caromagotchi.md#ad-22--portabilidad-entre-plataformas)).
- **Se acepta:** la reserva no está construida ni probada; activarla exige trabajo y un corte. En AWS no hay tope duro de gasto, solo avisos y concurrencia limitada.
- **Se acepta:** sin dominio propio, toda la familia entra de nuevo tras el cambio.
- **Trabajo que crea:** E01 monta los adaptadores. El product owner decide sobre el dominio y confirma el tipo de sus cuentas de AWS.

## Confirmation

- CI rechaza una importación de Cloudflare fuera de `platform/cloudflare/`.
- El coste y los límites de Cloudflare se leen cada mes con OKR-5.
- Antes de activar la reserva, las pruebas de API pasan contra DSQL y se mide el gasto real en DPU.

**Verificado en fuentes oficiales el 2026-12-26**

- Precios y cuotas de Lambda, DSQL, API Gateway, CloudFront Free, DynamoDB, Lightsail y Parameter Store.
- DSQL en Fráncfort, conflictos `40001`, `CHECK`, índices parciales, `ON CONFLICT`, disparadores, claves externas y límite de 3 000 filas por transacción.
- Cabecera `x-amz-content-sha256` obligatoria en `POST`; límite por IP y WebSockets en CloudFront Free.

**Sin verificar**

- DPU, memoria y duración reales. Nada se ha ejecutado en AWS.
- `RETURNING` en DSQL, que usa el contador de PIN de AD-13: no aparece en la lista leída, que se declara incompleta.
- Si la cuota de DSQL y la de CloudWatch Logs (5 GB) son permanentes. La página de DSQL dice «cada mes», sin fecha de fin.
- Coste de KMS al leer los secretos y de las peticiones a S3; se suponen céntimos.
- Tipo de las cuentas de AWS del product owner, impuestos y cambio de USD a EUR.
- Cookies de sesión en los WebSockets de API Gateway; lo resuelve E10.

## Links

- Reglas y operación: [AD-1](./arch-spine-caromagotchi.md#ad-1--un-worker-de-cloudflare-con-d1), [AD-21](./arch-spine-caromagotchi.md#ad-21--aws-como-alojamiento-de-reserva), [AD-22](./arch-spine-caromagotchi.md#ad-22--portabilidad-entre-plataformas) y [Structural seed and operations](./arch-spine-caromagotchi.md#structural-seed-and-operations).
- Lambda: [precio](https://aws.amazon.com/lambda/pricing/), [cuota siempre gratuita](https://aws.amazon.com/pm/lambda/) y [Function URL](https://docs.aws.amazon.com/lambda/latest/dg/urls-configuration.html). Adaptador: [Hono en Lambda](https://hono.dev/docs/getting-started/aws-lambda).
- Aurora DSQL: [precio](https://aws.amazon.com/rds/aurora/dsql/pricing/), [tarifas de Fráncfort](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AuroraDSQL/current/eu-central-1/index.json), [cálculo de DPU](https://docs.aws.amazon.com/aurora-dsql/latest/userguide/billing-metering.html), [concurrencia](https://docs.aws.amazon.com/aurora-dsql/latest/userguide/working-with-concurrency-control.html), [diferencias con PostgreSQL](https://docs.aws.amazon.com/aurora-dsql/latest/userguide/working-with-postgresql-compatibility-migration-guide.html), [SQL admitido](https://docs.aws.amazon.com/aurora-dsql/latest/userguide/working-with-postgresql-compatibility-supported-sql-features.html), [índices](https://docs.aws.amazon.com/aurora-dsql/latest/userguide/create-index-syntax-support.html), [disparadores](https://docs.aws.amazon.com/aurora-dsql/latest/userguide/working-with-triggers.html), [límites](https://docs.aws.amazon.com/aurora-dsql/latest/userguide/CHAP_quotas.html) y [copias](https://docs.aws.amazon.com/aurora-dsql/latest/userguide/backup-aurora-dsql.html).
- CloudFront: [plan Free](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html) y [acceso a Lambda](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-lambda.html).
- Otras opciones: [DynamoDB, cuota](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Introduction.html) y [transacciones](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html), [Lightsail](https://aws.amazon.com/lightsail/pricing/), [SQLite en red](https://www.sqlite.org/useovernet.html).
- Resto: [API Gateway](https://aws.amazon.com/api-gateway/pricing/), [Parameter Store](https://aws.amazon.com/systems-manager/pricing/), [AWS Budgets](https://aws.amazon.com/aws-cost-management/aws-budgets/pricing/), [cuentas gratuitas](https://aws.amazon.com/free/) y [CloudWatch](https://aws.amazon.com/cloudwatch/pricing/).
