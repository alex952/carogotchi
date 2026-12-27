---
id: 3
type: story
title: "Lo que pasa en el clan se ve al momento"
parent: epic-juntos-en-directo
covers: ["E10-REQ-27", "E10-REQ-28", "E10-REQ-29", "E10-REQ-30", "E10-REQ-31", "E10-REQ-32", "E10-REQ-33", "E10-REQ-34", "E10-REQ-35", "E10-REQ-36", "E10-REQ-37", "E10-REQ-38", "E10-REQ-69", "E10-REQ-70"]
okrs: []
invariants: [INV-1, INV-4, INV-6, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/arch-epic-juntos-en-directo.md", "_bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md"]
after: [2]
refined: false
hitl: false
risk: high
---

# Lo que pasa en el clan se ve al momento

## Description

Con el canal abierto, lo que confirma el servidor llega como un aviso con ids a quien puede ver conectado a su autor, además del autor y del dueño, y la web vuelve a leer por HTTP solo lo que el aviso indica. El canal nunca cambia el juego ni da permisos.

**Riesgo alto:** toca el único punto de confirmación de todos los comandos y difunde a todo el clan.

**Sin confirmar (`refined: false`):** la historia está escrita completa, pero no se construye hasta que el resultado del spike 10.1 y lo construido en E07 y E08 la confirmen.

## Requirements

- **E10-REQ-27 – Publicar los hechos confirmados:** WHEN `commitBatch` confirma un lote con hechos, el Sistema deberá entregar al puerto `LivePublisher.publish` un aviso por cada hecho confirmado, y ninguno si el lote falla.
- **E10-REQ-28 – Un fallo al publicar no rompe el comando:** IF publicar un aviso falla, THEN el Sistema deberá responder al comando ya confirmado igual que si no hubiera fallado, publicando con `waitUntil` del adaptador.
- **E10-REQ-29 – Qué viaja en un aviso:** El Sistema deberá enviar cada aviso entero, como `notice { v: 1, kind, seq, type, carogotchiIds, ownerId, actorId }`, solo con ids, sin nombres, estadísticas ni resultados, con `actorId` nulo únicamente en un hecho sin autor.
- **E10-REQ-30 – Quién puede recibir un aviso:** WHEN se publica un aviso, el Sistema deberá ofrecer a todos los conectados los de hechos que el Muro del Clan mostraría y los demás solo al autor y al dueño del Carogotchi afectado, que reciben siempre los suyos.
- **E10-REQ-31 – Carogotchis ocultos:** IF un hecho es sobre un Carogotchi oculto (su dueño está retirado o el Carogotchi descansa), THEN el Sistema deberá omitir su difusión.
- **E10-REQ-32 – Un aviso no da permiso:** WHEN la web lee datos tras un aviso, el Sistema deberá aplicar a esa lectura la política de siempre.
- **E10-REQ-33 – Avisos y refresco lento:** WHILE el canal está abierto, la web deberá sustituir el refresco de cada 60 s por la relectura de lo que cada aviso indica más un refresco cada 5 minutos y al recuperar el foco.
- **E10-REQ-34 – Refresco de reserva:** WHILE el canal está caído o el navegador no lo admite, la web deberá refrescar como en E02, al recuperar el foco y cada 60 s con la pestaña visible.
- **E10-REQ-35 – Ponerse al día:** WHEN el canal vuelve a conectar, la web deberá volver a leer la pantalla actual.
- **E10-REQ-36 – Versión más antigua:** IF una lectura provocada por un aviso trae una `version` menor que la mostrada, THEN la web deberá descartarla.
- **E10-REQ-37 – Pruebas de API de los avisos:** Las pruebas de API deberán comprobar, con una implementación de `LivePublisher` que guarda en una lista y con la sala en workerd, un aviso por hecho confirmado, ninguno si el lote falla, el fallo al publicar, que ningún aviso lleva nombres ni estadísticas y que quien no ve conectado al autor no lo recibe.
- **E10-REQ-38 – El juego sin directo:** La integración continua deberá ejecutar en `e2e/specs/live-notices.spec.ts` que, con `LIVE_ENABLED` apagado, el juego muestra con el refresco los cambios hechos desde otro dispositivo.
- **E10-REQ-69 – Un aviso no delata a nadie:** IF quien hizo el hecho no se ve como conectado para un receptor (su Familia tiene la presencia apagada o no tiene ninguna conexión visible), THEN el Sistema deberá no enviarle ningún aviso de ese hecho, salvo que sea el propio autor o el dueño del Carogotchi afectado.
- **E10-REQ-70 – Relecturas agrupadas:** WHEN los avisos piden releer, la web deberá agrupar las lecturas en una por pantalla cada 5 s como mucho, con un retardo aleatorio de 0 a 2 s.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-4` (Sin texto libre entre Miembros), `INV-6` (Datos personales mínimos), `INV-10` (Estado compartido único)
- Must not change: Las reglas, los comandos y sus respuestas; el aviso solo se publica después de confirmar.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E10-REQ-27, 28 | Un comando confirmado, un lote que falla y un `LivePublisher` que lanza un error | Un aviso por hecho, ninguno y la misma respuesta del comando | Pruebas de API |
| E10-REQ-29, 30, 31 | Un hecho visible en el Muro, uno privado y uno sobre un Carogotchi oculto | `notice` entero y solo con ids; el primero ofrecido a todos, el segundo a autor y dueño y el tercero a nadie | Pruebas de API y en workerd |
| E10-REQ-69 | Autor de una Familia sin presencia, autor oculto y autor visible; receptores: autor, dueño y un tercero | El tercero solo recibe el del autor visible; autor y dueño reciben los tres | Pruebas en workerd |
| E10-REQ-32 | Leer tras un aviso un recurso que la política niega | La misma respuesta de error que sin aviso | Pruebas de API |
| E10-REQ-33, 35 | Canal abierto 6 minutos sin avisos, recuperar el foco, caída y reconexión | Un refresco a los 5 minutos y otro al recuperar el foco, ninguno a los 60 s; al reconectar se vuelve a leer la pantalla | Playwright |
| E10-REQ-70 | Tres avisos de la misma pantalla en 4 s | Una sola lectura, entre 0 y 2 s después | Playwright |
| E10-REQ-34 | Canal caído o navegador sin WebSocket | Refresco al recuperar el foco y cada 60 s | Playwright |
| E10-REQ-36 | Aviso que llega antes que la respuesta HTTP del propio comando y lectura con `version` menor | La pantalla conserva la versión mayor | Playwright |
| E10-REQ-37, 38 | Suite de API y juego con `LIVE_ENABLED` apagado desde dos contextos | Pruebas en verde y el cambio visible con el refresco | CI |

**Verify:** Con dos contextos de navegador abiertos y la presencia encendida en la Familia de quien actúa, un cuidado confirmado en uno se ve en el otro sin esperar 60 s; con `LIVE_ENABLED` apagado se ve con el refresco.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/epic-juntos-en-directo.md, section Requirements
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-8, AD-18, AD-20 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/arch-epic-juntos-en-directo.md (AD-122, AD-123 y AD-124)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/contract.yaml

## Notes

- Orden de construcción: tercera entrada, tras la 10.2. No va en paralelo con ninguna otra entrada de E10.
- Choca en `store/commit-batch.ts` (punto de publicación), `http/platform-ports.ts`, la Visita, Casa, el Muro y `e2e/support/labels.ts`.
- Sin pasos de persona propios; los de la 10.2 cubren la red móvil.
- Qué pantallas vuelven a leer con cada `type` se detalla al volver a refinar, hasta que E07 y E08 estén construidas.
- El puerto `LivePublisher` llega construido de la 10.2.
- Quien no puede ver conectado al autor se entera con el refresco de 5 minutos o al entrar.
