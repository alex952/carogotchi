/** `unauthenticated` says `expired` only to whoever holds a session that ran past a limit (AD-14). */
import { profilesResponseSchema } from '@caromagotchi/contracts/auth';
import { emptySchema, resetClanAdminResponseSchema } from '@caromagotchi/contracts/clan';
import { validationFailedDetailsSchema } from '@caromagotchi/contracts/errors';
import { beforeEach, describe, expect, it } from 'vitest';
import { Browser, DEVICE, newBrowser, SESSION } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import {
  closeSession,
  expectBare,
  expectExpiredReason,
  SESSION_LIMITS,
  sessionPast,
} from '../support/entry-notices';
import { expectEnvelope } from '../support/envelope';
import { exampleBody, exampleQuery } from '../support/examples';
import { snapshot, update } from '../support/inspect';
import { clockOf, MINUTE, seedEntry, visibleAnswer } from '../support/pin-session';
import { registeredRoutes } from '../support/seams';
import {
  DAY,
  expectOk,
  login,
  OTHER_PIN,
  PIN,
  resetClanAdmin,
  seedWorld,
  signedIn,
  withPass,
  withSession,
} from '../support/world';

beforeEach(resetDatabase);

const SESSION_ROUTES = registeredRoutes().filter((route) => route.caller === 'session');

function call(browser: Browser, { method, path }: { method: string; path: string }) {
  const url = path.replace(/:id|\{id\}/, 'x');
  if (method === 'GET') return browser.get(url + exampleQuery(path));
  return browser.post(url, exampleBody(path));
}

const me = (browser: Browser, headers: Record<string, string> = {}) =>
  browser.get('/api/me', headers);

const expectNoReason = async (response: Response, where?: string) =>
  expect(await expectBare(response, 401, 'unauthenticated', where), 'no cookie is touched').toEqual(
    [],
  );

describe('a session past one of its limits (E01-REQ-161)', () => {
  it('E01-REQ-161: the routes that need a session are the ones expected', () => {
    expect(SESSION_ROUTES.map((r) => `${r.method} ${r.path}`)).toEqual(
      expect.arrayContaining(['GET /api/me', 'POST /api/me/pin/choose']),
    );
  });

  it.each(SESSION_LIMITS)(
    'E01-REQ-161: past the limit «%s», every route of session says expired, again and again, and writes nothing',
    async (limit) => {
      const { world, phone } = await sessionPast(limit);
      await update('members', world.kid.id, { pin_temporary: 1 });
      const before = await snapshot();

      for (const route of SESSION_ROUTES) {
        for (let time = 1; time <= 2; time += 1) {
          const response = await call(phone, route);
          await expectExpiredReason(response.clone(), `${route.method} ${route.path}`);
          expect(response.headers.getSetCookie()).toEqual([]);
        }
      }
      await expectExpiredReason(await me(phone, { 'x-refresh': 'auto' }), 'automatic refresh');

      expect(await snapshot()).toEqual(before);
    },
  );

  it.each([
    ['unused', 90 * DAY, false],
    ['age', 365 * DAY, false],
    ['shared', 30 * MINUTE, true],
  ] as const)(
    'E01-REQ-161, E01-REQ-34, 54, 85: the limit «%s» says expired from its very instant and not 1 ms before',
    async (limit, span, shared) => {
      for (const [ago, status] of [
        [span - 1, 200],
        [span, 401],
      ] as const) {
        await resetDatabase();
        const { world, phone, session, pass } = await signedIn();
        const openedAt = limit === 'age' ? TEST_NOW - ago : TEST_NOW - DAY * 100;
        const usedAt = limit === 'age' ? TEST_NOW : TEST_NOW - ago;
        await update('sessions', session.id, {
          created_at: Math.min(openedAt, usedAt),
          last_used_at: usedAt,
        });
        if (shared) {
          await seedEntry(pass.id, world.kid.id, usedAt);
          await seedEntry(pass.id, world.admin.id, usedAt);
        }

        const response = await me(phone);

        if (status === 200) expect(response.status).toBe(200);
        else await expectExpiredReason(response);
      }
    },
  );
});

describe('every other unauthenticated has no details (E01-REQ-161)', () => {
  it('E01-REQ-161: without a session cookie, with and without a pass', async () => {
    const world = await seedWorld();
    const stranger = newBrowser();
    const known = new Browser(stranger.app);
    await withPass(known, world.familyA.id, world.codeA.id);

    for (const browser of [stranger, known]) {
      for (const route of SESSION_ROUTES) await expectNoReason(await call(browser, route));
    }
  });

  it.each(['A'.repeat(43), 'corto', ''])(
    'E01-REQ-161: with the unknown token «%s», even where sessions of others have expired',
    async (token) => {
      const { phone } = await sessionPast('unused');
      phone.jar.set(SESSION, token);

      for (const route of SESSION_ROUTES) await expectNoReason(await call(phone, route));
    },
  );

  it.each(SESSION_LIMITS)(
    'E01-REQ-161: the session of a retired Member, past the limit «%s», gets no reason',
    async (limit) => {
      const { world, phone } = await sessionPast(limit);
      await update('members', world.kid.id, {
        status: 'retired',
        pin_hmac: null,
        pin_salt: null,
      });

      for (const route of SESSION_ROUTES) await expectNoReason(await call(phone, route));
    },
  );

  it('E01-REQ-161, E01-REQ-100: nor the live session of a retired Member', async () => {
    const { world, phone } = await signedIn();
    await update('members', world.kid.id, { status: 'retired', pin_hmac: null, pin_salt: null });

    await expectNoReason(await me(phone));
  });

  /** The closed session, at once and after the time at which it would have expired. */
  async function expectClosed(phone: Browser, token: string, where: string) {
    phone.jar.set(SESSION, token);
    for (const route of SESSION_ROUTES) await expectNoReason(await call(phone, route), where);
    clockOf(phone).advance(400 * DAY);
    phone.jar.set(SESSION, token);
    await expectNoReason(await me(phone), `${where}, a year later`);
  }

  it('E01-REQ-161: closed by signing out', async () => {
    const { phone, session } = await signedIn();
    expect((await phone.post('/api/session/logout')).status).toBe(200);

    await expectClosed(phone, session.token, 'sign-out');
  });

  it('E01-REQ-161: closed by a later login in the same browser', async () => {
    const { world, phone, session } = await signedIn();
    expect((await login(phone, world.kid.id, PIN)).status).toBe(200);

    await expectClosed(phone, session.token, 'later login');
  });

  it('E01-REQ-161: closed by the operator rescue', async () => {
    const world = await seedWorld();
    const phone = newBrowser();
    const { session } = await withSession(phone, world.admin, world.codeA.id);
    await expectOk(await resetClanAdmin(new Browser(phone.app)), resetClanAdminResponseSchema);

    await expectClosed(phone, session.token, 'rescue');
  });

  it('E01-REQ-161: closed by choosing a PIN on another device', async () => {
    const { world, phone, session } = await signedIn();
    await update('members', world.kid.id, { pin_temporary: 1 });
    const tablet = new Browser(phone.app);
    await withSession(tablet, world.kid, world.codeA.id);
    await expectOk(await tablet.post('/api/me/pin/choose', { newPin: OTHER_PIN }), emptySchema);

    await expectClosed(phone, session.token, 'PIN chosen elsewhere');
  });

  it('E01-REQ-161: closed by whatever deletes it: change of role, the Family, a reset or the fifth failure', async () => {
    const { phone, session } = await signedIn();
    await closeSession(session.id);

    await expectClosed(phone, session.token, 'row deleted');
  });

  it.each(SESSION_LIMITS)(
    'E01-REQ-161: expired past the limit «%s» and then deleted is like closed',
    async (limit) => {
      const { phone, session } = await sessionPast(limit);
      await expectExpiredReason(await me(phone));
      await closeSession(session.id);

      await expectNoReason(await me(phone));
    },
  );
});

describe('routes that need only a pass or nothing (E01-REQ-161)', () => {
  it.each(SESSION_LIMITS)(
    'E01-REQ-161: without a valid pass, an expired session («%s») adds nothing to their unauthenticated',
    async (limit) => {
      const { world, phone } = await sessionPast(limit);
      for (const pass of [undefined, 'B'.repeat(43)]) {
        if (pass) phone.jar.set(DEVICE, pass);
        else phone.jar.delete(DEVICE);

        await expectBare(await phone.get('/api/profiles'), 401, 'unauthenticated');
        await expectBare(await login(phone, world.kid.id, PIN), 401, 'unauthenticated');
      }
    },
  );

  it('E01-REQ-161: with a valid pass, they answer an expired session as always', async () => {
    const { world, phone } = await sessionPast('shared');

    await expectOk(await phone.get('/api/profiles'), profilesResponseSchema);
    await expectBare(await login(phone, world.kid.id, OTHER_PIN), 401, 'pin_incorrect');
    expect((await login(phone, world.kid.id, PIN)).status).toBe(200);
    expect((await me(phone)).status).toBe(200);
  });

  it.each(['/api/session/logout', '/api/device-pass/redeem'])(
    'E01-REQ-161: %s answers an expired session as it answers no session',
    async (path) => {
      const { phone } = await sessionPast('unused');
      const nobody = new Browser(phone.app);
      nobody.jar.set(DEVICE, phone.jar.get(DEVICE) as string);
      const body = path.endsWith('redeem') ? { code: 'ZZZZZZZZZZ' } : {};

      const expired = await visibleAnswer(await phone.post(path, body));
      const none = await visibleAnswer(await nobody.post(path, body));

      expect([expired.status, expired.body]).toEqual([none.status, none.body]);
      expect(expired.body).not.toContain('expired');
    },
  );
});

describe('what comes before, and what never carries the reason (E01-REQ-161)', () => {
  it('E01-REQ-161, E01-REQ-93: a wrong Origin is forbidden, without reason', async () => {
    const { phone } = await sessionPast('unused');

    await expectBare(
      await phone.post(
        '/api/me/pin/choose',
        { newPin: OTHER_PIN },
        { origin: 'https://otro.example' },
      ),
      403,
      'forbidden',
    );
  });

  it('E01-REQ-161: a malformed body is validation_failed, with its fields only', async () => {
    const { phone } = await sessionPast('unused');

    const response = await phone.post('/api/me/pin/choose', { newPin: '12' });

    const { error } = await expectEnvelope(response, 422, 'validation_failed');
    expect(validationFailedDetailsSchema.parse(error.details).fields).toEqual(['newPin']);
  });
});
