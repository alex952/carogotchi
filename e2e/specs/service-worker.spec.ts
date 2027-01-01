/**
 * Story 9.2: the installed game opens by itself, updates and says that there is no connection. Rules R482
 * to R526 and the list of tests are in `apps/api/test/CONTRACTS-9.2.md`; the steps, in
 * `support/service-worker.ts`. Only the built output has a service worker:
 *
 *   E2E_TARGET=preview pnpm --filter @caromagotchi/e2e exec playwright test specs/service-worker.spec.ts
 */
import { builtOutput } from '../support/local-server.ts';
import { test } from '../support/test';

// The only file in which a service worker is allowed.
test.use({ serviceWorkers: 'allow' });

test.describe('in the built output', () => {
  test.skip(!builtOutput, 'only the built output has a service worker');

  // The test track writes both, with these very names (E09-REQ-38, E09-REQ-39).
  test.fixme('el service worker no guarda ni sirve respuestas de `/api`', {
    tag: '@ci',
  }, async () => {});
  test.fixme('la aplicación abre sin red y muestra la banda', { tag: '@ci' }, async () => {});
});

test.describe('in the dev server', () => {
  test.skip(builtOutput, 'the built output has one');

  test.fixme('E09-REQ-22 (R485): nothing is registered', async () => {});
});
