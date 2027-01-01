/** How long a session lasts, on a personal device and on a shared one (AD-14, AD-24). */
import { unauthenticatedDetailsSchema } from '@caromagotchi/contracts/auth';
import { beforeEach, describe, expect, it } from 'vitest';
import { Browser, DEVICE, newBrowser, SESSION, setCookies } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { exampleBody, exampleQuery } from '../support/examples';
import { onlyRow, rowById, rows, snapshot, update } from '../support/inspect';
import {
  atPinScreenOf,
  clockOf,
  devicePassMembers,
  MINUTE,
  SECOND,
  seedEntry,
  visibleAnswer,
} from '../support/pin-session';
import { registeredRoutes } from '../support/seams';
import { seedSession } from '../support/seed';
import { DAY, login, OTHER_PIN, PIN, seedWorld, signedIn, withPass } from '../support/world';

beforeEach(resetDatabase);

const me = (browser: Browser, headers: Record<string, string> = {}) =>
  browser.get('/api/me', headers);

const expectAlive = async (browser: Browser, where: string) =>
  expect((await me(browser)).status, where).toBe(200);

async function expectExpired(response: Response) {
  const { error } = await expectEnvelope(response, 401, 'unauthenticated');
  expect(unauthenticatedDetailsSchema.parse(error.details)).toEqual({ reason: 'expired' });
}

/** A phone with a session of the kid whose timestamps the test chooses. */
async function aged(times: { createdAt?: number; lastUsedAt?: number }) {
  const world = await seedWorld();
  const phone = newBrowser();
  const pass = await withPass(phone, world.familyA.id, world.codeA.id);
  const session = await seedSession(world.kid.id, pass.id, times);
  phone.jar.set(SESSION, session.token);
  return { world, phone, pass, session };
}

/** As `signedIn`, on a device where another Member entered `ago` before the session was last used. */
async function shared(ago = DAY) {
  const context = await signedIn();
  await seedEntry(context.pass.id, context.world.kid.id, TEST_NOW);
  await seedEntry(context.pass.id, context.world.admin.id, TEST_NOW - ago);
  return context;
}

describe('a personal device', () => {
  it.each([
    ['90 days minus 1 ms', 200, 90 * DAY - 1],
    ['exactly 90 days', 401, 90 * DAY],
    ['91 days', 401, 91 * DAY],
  ])('E01-REQ-34: unused for %s answers %i', async (_name, status, idle) => {
    const { phone } = await signedIn();

    clockOf(phone).advance(idle);

    expect((await me(phone)).status).toBe(status);
  });

  it('E01-REQ-34: every use starts the 90 days again', async () => {
    const { phone } = await signedIn();

    for (let use = 1; use <= 4; use += 1) {
      clockOf(phone).advance(89 * DAY);
      await expectAlive(phone, `use ${use}`);
    }
    expect((await onlyRow('sessions')).last_used_at).toBe(TEST_NOW + 4 * 89 * DAY);
    clockOf(phone).advance(90 * DAY);
    await expectExpired(await me(phone));
  });

  it.each([
    ['365 days minus 1 ms', 200, 365 * DAY - 1],
    ['exactly 365 days', 401, 365 * DAY],
    ['366 days', 401, 366 * DAY],
  ])('E01-REQ-85: created %s ago and used just now answers %i', async (_name, status, age) => {
    const { phone } = await aged({ createdAt: TEST_NOW - age });

    expect((await me(phone)).status).toBe(status);
  });

  it('E01-REQ-85: daily use does not stretch a session past 365 days', async () => {
    const { phone } = await signedIn();

    for (let use = 1; use <= 4; use += 1) {
      clockOf(phone).advance(80 * DAY);
      await expectAlive(phone, `use ${use}`);
    }
    clockOf(phone).advance(45 * DAY - 1);
    await expectAlive(phone, 'one millisecond before the year');
    clockOf(phone).advance(1);
    await expectExpired(await me(phone));
  });

  it('E01-REQ-54: the same Member entering twice does not make the device shared', async () => {
    const { world, phone } = await atPinScreenOf();
    await login(phone, world.kid.id, PIN);
    await login(phone, world.kid.id, PIN);

    clockOf(phone).advance(31 * MINUTE);

    await expectAlive(phone, 'still personal');
  });

  it('E01-REQ-54: another Member on another device, or one who failed the PIN here, does not count', async () => {
    const { world, phone } = await atPinScreenOf();
    const tablet = new Browser(phone.app);
    await withPass(tablet, world.familyA.id, world.codeA.id);
    await login(tablet, world.admin.id, PIN);
    await login(phone, world.admin.id, OTHER_PIN);
    await login(phone, world.kid.id, PIN);

    clockOf(phone).advance(31 * MINUTE);

    await expectAlive(phone, 'still personal');
  });
});

describe('a shared device', () => {
  it('E01-REQ-54: after two Members entered, the session lasts 30 minutes unused', async () => {
    const { world, phone } = await atPinScreenOf();
    await login(phone, world.admin.id, PIN);
    await login(phone, world.kid.id, PIN);

    clockOf(phone).advance(30 * MINUTE - 1);
    await expectAlive(phone, '30 minutes minus 1 ms');
    clockOf(phone).advance(30 * MINUTE);
    await expectExpired(await me(phone));
  });

  it('E01-REQ-54: applies to a session that was already open', async () => {
    const { world, phone, pass } = await signedIn();
    await seedEntry(pass.id, world.kid.id, TEST_NOW);
    clockOf(phone).advance(2 * 60 * MINUTE);
    await expectAlive(phone, 'personal so far');

    await seedEntry(pass.id, world.admin.id, clockOf(phone).now());
    clockOf(phone).advance(30 * MINUTE);

    await expectExpired(await me(phone));
  });

  it.each([
    ['exactly 30 days', 401, 30 * DAY],
    ['30 days and 1 ms', 200, 30 * DAY + 1],
  ])(
    'E01-REQ-54: another Member who entered %s before the last use answers %i after 30 minutes',
    async (_name, status, ago) => {
      const { phone } = await shared(ago);

      clockOf(phone).advance(30 * MINUTE);

      expect((await me(phone)).status).toBe(status);
    },
  );

  it('E01-REQ-54: the 30 days count from the last use, so an expired session never comes back (AD-24)', async () => {
    const { phone } = await shared(29 * DAY);

    // Counted from now, the other entry would have left the window.
    clockOf(phone).advance(31 * DAY);

    await expectExpired(await me(phone));
  });

  it('E01-REQ-54: renews on use, 30 minutes at a time', async () => {
    const { phone } = await shared();

    for (let use = 1; use <= 4; use += 1) {
      clockOf(phone).advance(29 * MINUTE);
      await expectAlive(phone, `use ${use}`);
    }
    clockOf(phone).advance(30 * MINUTE);
    await expectExpired(await me(phone));
  });

  it('E01-REQ-85: the 365 days apply to it as well', async () => {
    const { world, phone, pass } = await aged({ createdAt: TEST_NOW - 365 * DAY });
    await seedEntry(pass.id, world.kid.id, TEST_NOW);
    await seedEntry(pass.id, world.admin.id, TEST_NOW);

    await expectExpired(await me(phone));
  });
});

describe('X-Refresh (E01-REQ-55)', () => {
  const lastUsed = async (sessionId: string, passId: string) => [
    (await rowById('sessions', sessionId))?.last_used_at,
    (await rowById('device_passes', passId))?.last_used_at,
  ];

  it('E01-REQ-55: auto renews neither the session nor the pass', async () => {
    const { phone, session, pass } = await signedIn();
    clockOf(phone).advance(10 * MINUTE);

    expect((await me(phone, { 'x-refresh': 'auto' })).status).toBe(200);

    expect(await lastUsed(session.id, pass.id)).toEqual([TEST_NOW, TEST_NOW]);
  });

  it.each(['manual', 'AUTO', 'Auto', 'true', '1', ''])(
    'E01-REQ-55: the value "%s" renews both, only the exact value auto counts',
    async (value) => {
      const { phone, session, pass } = await signedIn();
      clockOf(phone).advance(10 * MINUTE);

      expect((await me(phone, { 'x-refresh': value })).status).toBe(200);

      const now = TEST_NOW + 10 * MINUTE;
      expect(await lastUsed(session.id, pass.id)).toEqual([now, now]);
    },
  );

  it('E01-REQ-55, E01-REQ-54: automatic refreshes do not keep a shared device open', async () => {
    const { phone } = await shared();

    for (let i = 0; i < 2; i += 1) {
      clockOf(phone).advance(14 * MINUTE);
      expect((await me(phone, { 'x-refresh': 'auto' })).status).toBe(200);
    }
    clockOf(phone).advance(2 * MINUTE);

    await expectExpired(await me(phone, { 'x-refresh': 'auto' }));
    await expectExpired(await me(phone));
  });

  it('E01-REQ-55, E01-REQ-34: nor a personal one past 90 days', async () => {
    const { phone } = await signedIn();
    clockOf(phone).advance(89 * DAY);
    await me(phone, { 'x-refresh': 'auto' });

    clockOf(phone).advance(DAY);

    await expectExpired(await me(phone));
  });
});

describe('an expired session (E01-REQ-36)', () => {
  it('E01-REQ-36, E01-REQ-161: differs from one that does not exist only in the reason, without touching cookies or rows', async () => {
    const { phone } = await shared();
    const nobody = new Browser(phone.app, {
      [SESSION]: 'A'.repeat(43),
      [DEVICE]: phone.jar.get(DEVICE) as string,
    });
    clockOf(phone).advance(31 * MINUTE);
    const before = await snapshot();

    const expired = await me(phone);
    await expectExpired(expired.clone());
    expect(setCookies(expired)).toEqual([]);
    const told = await visibleAnswer(expired);
    const unknown = await visibleAnswer(await me(nobody));
    expect(unknown.body).toBe('{"error":{"code":"unauthenticated","requestId":"-"}}');
    expect(JSON.parse(told.body)).toEqual({
      error: { code: 'unauthenticated', requestId: '-', details: { reason: 'expired' } },
    });
    // Apart from the body and its length, nothing tells them apart.
    const rest = ({ body: _body, headers, ...answer }: typeof told) => ({
      ...answer,
      headers: headers.filter(([name]) => name !== 'content-length'),
    });
    expect(rest(told)).toEqual(rest(unknown));
    expect(await snapshot()).toEqual(before);
  });

  it('E01-REQ-36, E01-REQ-54: is refused by every route that needs a session', async () => {
    const { world, phone } = await shared();
    await update('members', world.kid.id, { pin_temporary: 1 });
    const routes = registeredRoutes().filter((route) => route.caller === 'session');
    // A later story that adds a session route is covered without changes here.
    expect(routes.length).toBeGreaterThanOrEqual(2);
    clockOf(phone).advance(30 * MINUTE + SECOND);
    const before = await snapshot();

    for (const { method, path } of routes) {
      const url = path.replace(/[:{]id\}?/, world.kid.id);
      const response =
        method === 'GET'
          ? await phone.get(url + exampleQuery(path))
          : await phone.post(url, exampleBody(path));
      expect(response.status, `${method} ${path}`).toBe(401);
    }
    expect(await snapshot()).toEqual(before);
  });

  it('E01-REQ-36: the pass survives, and the PIN of the same profile opens a new session', async () => {
    const { world, phone } = await shared();
    clockOf(phone).advance(31 * MINUTE);
    await expectExpired(await me(phone));

    expect((await phone.get('/api/profiles')).status).toBe(200);
    expect((await login(phone, world.kid.id, PIN)).status).toBe(200);
    await expectAlive(phone, 'the new session');
  });
});

describe('who entered with which pass (E01-REQ-54)', () => {
  it('E01-REQ-54: each login writes the row of its Member and pass, or updates it', async () => {
    const { world, phone, pass } = await atPinScreenOf();

    await login(phone, world.kid.id, PIN);
    expect(await devicePassMembers()).toEqual([
      { device_pass_id: pass.id, member_id: world.kid.id, last_entered_at: TEST_NOW },
    ]);

    clockOf(phone).advance(DAY);
    await login(phone, world.kid.id, PIN);
    await login(phone, world.admin.id, PIN);

    const found = await devicePassMembers();
    expect(found).toHaveLength(2);
    expect(found).toEqual(
      expect.arrayContaining(
        [world.kid.id, world.admin.id].map((id) => ({
          device_pass_id: pass.id,
          member_id: id,
          last_entered_at: TEST_NOW + DAY,
        })),
      ),
    );
  });

  it('E01-REQ-54: a temporary PIN enters too, and using the session does not count as entering', async () => {
    const { world, phone } = await atPinScreenOf();
    await update('members', world.kid.id, { pin_temporary: 1 });
    await login(phone, world.kid.id, PIN);
    clockOf(phone).advance(DAY);
    await me(phone);

    expect((await rows('device_pass_members')).map((r) => r.last_entered_at)).toEqual([TEST_NOW]);
  });

  it('E01-REQ-54: a refused login writes no row', async () => {
    const { world, phone } = await atPinScreenOf();

    await login(phone, world.kid.id, OTHER_PIN);
    await login(phone, world.other.id, PIN);

    expect(await devicePassMembers()).toEqual([]);
  });
});
