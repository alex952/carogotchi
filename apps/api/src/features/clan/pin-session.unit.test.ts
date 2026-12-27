import { env } from 'cloudflare:workers';
import type { BootstrapResponse } from '@caromagotchi/contracts/clan';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../../../test/support/app';
import { Browser, newBrowser } from '../../../test/support/browser';
import { TEST_NOW, TestClock } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { rowById, snapshot, update } from '../../../test/support/inspect';
import {
  failPin,
  HOUR,
  MINUTE,
  type Role,
  securityEvents,
  seedEntry,
} from '../../../test/support/pin-session';
import { seedMember } from '../../../test/support/seed';
import { hookedStore } from '../../../test/support/store-hooks';
import {
  BOOTSTRAP,
  bootstrap,
  DAY,
  login,
  OTHER_PIN,
  PIN,
  resetClanAdmin,
  seedWorld,
  THIRD_PIN,
  withPass,
  withSession,
} from '../../../test/support/world';
import { createD1Store } from '../../platform/cloudflare/d1-store';

// The races and the stored state that a test from outside cannot place or see.

beforeEach(resetDatabase);

const errorOf = async (response: Response) =>
  (await response.json<{ error: { code: string; details?: unknown } }>()).error;

/** The details of the failures 1 to 4 in a row. */
const WARNINGS = [undefined, undefined, { attemptsLeft: 2 }, { attemptsLeft: 1 }];

const wait = (retryAfterSeconds: number) => ({
  code: 'pin_locked',
  details: { reason: 'wait', retryAfterSeconds },
});

async function atPinScreen(store = createD1Store(env.DB)) {
  const world = await seedWorld();
  const phone = newBrowser({ store });
  const pass = await withPass(phone, world.familyA.id, world.codeA.id);
  const seed = (role: Role, failedCount: number, lockedUntil?: number) =>
    seedMember(world.familyA.id, { name: 'Dario', role, failedCount, lockedUntil });
  return { world, phone, pass, seed };
}

describe('the ladder', () => {
  it.each([
    ['member', { reason: 'reset', resetBy: 'family' }],
    ['family_admin', { reason: 'reset', resetBy: 'clan' }],
  ] as const)('of a %s ends in a block, which records one event', async (role, details) => {
    const { phone, pass, seed } = await atPinScreen();
    const member = await seed(role, 0);

    const errors = await Promise.all(
      (await failPin(phone, { id: member.id, role }, PIN, 10)).map(errorOf),
    );

    expect(errors.slice(0, 4).map(({ code }) => code)).toEqual(Array(4).fill('pin_incorrect'));
    expect(errors.slice(0, 4).map(({ details }) => details)).toEqual(WARNINGS);
    expect(errors.slice(4)).toMatchObject([
      wait(900),
      ...Array(4).fill(wait(3600)),
      { code: 'pin_locked', details },
    ]);
    const events = await securityEvents();
    expect(events.map(({ type }) => type)).toEqual([
      ...Array(5).fill('pin_wait_started'),
      'pin_blocked',
    ]);
    expect(events.at(-1)).toMatchObject({
      member_id: member.id,
      family_id: member.family_id,
      device_pass_id: pass.id,
      occurred_at: phone.app.clock.now(),
    });

    // Neither the right PIN nor time opens it, and nothing more is counted or recorded.
    phone.app.clock.advance(100 * DAY);
    expect(await errorOf(await login(phone, member.id, PIN))).toMatchObject({ details });
    expect((await rowById('members', member.id))?.pin_failed_count).toBe(10);
    expect(await securityEvents()).toHaveLength(6);
  });

  it('of the clan admin goes on with 24 hours each time', async () => {
    const { world, phone } = await atPinScreen();
    const admin = { id: world.admin.id, role: 'clan_admin' } as const;

    const last = (await failPin(phone, admin, PIN, 12)).slice(9);

    for (const response of last) expect(await errorOf(response)).toMatchObject(wait(86_400));
    phone.app.clock.advance(24 * HOUR - 1);
    expect(await errorOf(await login(phone, admin.id, PIN))).toMatchObject(wait(1));
    phone.app.clock.advance(1);
    expect((await login(phone, admin.id, PIN)).status).toBe(200);
  });
});

describe('attempts at once', () => {
  it('only four wrong ones are told so; the fifth starts one wait for the rest', async () => {
    const { world, phone } = await atPinScreen();

    const errors = await Promise.all(
      (
        await Promise.all(Array.from({ length: 9 }, () => login(phone, world.kid.id, OTHER_PIN)))
      ).map(errorOf),
    );

    const told = errors.filter(({ code }) => code === 'pin_incorrect');
    expect(told).toHaveLength(4);
    // Each one reports the count of its own reservation, in whatever order they answer.
    const texts = (all: unknown[]) => all.map((details) => JSON.stringify(details) ?? '').sort();
    expect(texts(told.map(({ details }) => details))).toEqual(texts(WARNINGS));
    expect(errors.filter(({ code }) => code === 'pin_locked')).toHaveLength(5);
    expect(await rowById('members', world.kid.id)).toMatchObject({
      pin_failed_count: 5,
      pin_locked_until: TEST_NOW + 15 * MINUTE,
    });
    expect(await securityEvents()).toHaveLength(1);
  });

  it('starts again when the profile is unlocked between the refusal and its reading', async () => {
    const real = createD1Store(env.DB);
    let unlocks = 1;
    const { phone, seed } = await atPinScreen({
      ...real,
      query: async <Row>(...args: Parameters<typeof real.query>) => {
        const found = await real.query<Row>(...args);
        if (args[0].startsWith('UPDATE members') && found.length === 0 && unlocks-- > 0) {
          await env.DB.exec('UPDATE members SET pin_failed_count = 0, pin_locked_until = NULL');
        }
        return found;
      },
    });
    const member = await seed('member', 5, TEST_NOW + MINUTE);

    expect((await login(phone, member.id, PIN)).status).toBe(200);
  });

  it('a PIN changed during the login is pin_incorrect, and the wait stands', async () => {
    let memberId = '';
    const { store } = hookedStore({
      before: () => update('members', memberId, { pin_hmac: 'f'.repeat(64) }),
    });
    const { phone, seed } = await atPinScreen(store);
    memberId = (await seed('member', 4)).id;

    expect(await errorOf(await login(phone, memberId, PIN))).toEqual({
      code: 'pin_incorrect',
      requestId: expect.any(String),
    });

    expect((await rowById('members', memberId))?.pin_locked_until).toBe(TEST_NOW + 15 * MINUTE);
    expect((await securityEvents()).map(({ type }) => type)).toEqual(['pin_wait_started']);
  });

  it.each([2, 3])(
    'a PIN changed during the login does not warn, with %i failures before it',
    async (failedCount) => {
      let memberId = '';
      const { store } = hookedStore({
        before: () => update('members', memberId, { pin_hmac: 'f'.repeat(64) }),
      });
      const { phone, seed } = await atPinScreen(store);
      memberId = (await seed('member', failedCount)).id;

      expect(await errorOf(await login(phone, memberId, PIN))).toEqual({
        code: 'pin_incorrect',
        requestId: expect.any(String),
      });
      expect((await rowById('members', memberId))?.pin_failed_count).toBe(failedCount + 1);
    },
  );

  it('opens no session for a Member retired between the check and the batch', async () => {
    let memberId = '';
    const { store } = hookedStore({
      before: () =>
        update('members', memberId, { status: 'retired', pin_hmac: null, pin_salt: null }),
    });
    const { phone, seed } = await atPinScreen(store);
    memberId = (await seed('member', 0)).id;

    expect(await errorOf(await login(phone, memberId, PIN))).toMatchObject({ code: 'not_found' });

    const { sessions, device_pass_members } = await snapshot();
    expect([sessions, device_pass_members]).toEqual([[], []]);
  });
});

describe('a shared device', () => {
  it('closes after 30 minutes the session of the second Member who enters', async () => {
    const { world, phone } = await atPinScreen();
    await login(phone, world.admin.id, PIN);
    phone.app.clock.advance(29 * DAY);
    await login(phone, world.kid.id, PIN);

    phone.app.clock.advance(30 * MINUTE - 1);
    expect((await phone.get('/api/me')).status).toBe(200);
    phone.app.clock.advance(30 * MINUTE);
    expect(await errorOf(await phone.get('/api/me'))).toMatchObject({ code: 'unauthenticated' });
    // An old entry leaves the window of today, not the one of this session (AD-24).
    phone.app.clock.advance(31 * DAY);
    expect((await phone.get('/api/me')).status).toBe(401);
  });

  it('counts an entry of exactly 30 days before the last use, and not an older one', async () => {
    const { world, phone, pass } = await atPinScreen();
    await login(phone, world.kid.id, PIN);
    await seedEntry(pass.id, world.admin.id, TEST_NOW - 30 * DAY);
    phone.app.clock.advance(31 * MINUTE);
    expect((await phone.get('/api/me')).status).toBe(401);

    await env.DB.exec(
      `UPDATE device_pass_members SET last_entered_at = ${TEST_NOW - 30 * DAY - 1} WHERE member_id = '${world.admin.id}'`,
    );
    expect((await phone.get('/api/me')).status).toBe(200);
  });

  it('remembers one entry for each Member, the last one', async () => {
    const { world, phone, pass } = await atPinScreen();
    await login(phone, world.kid.id, PIN);
    phone.app.clock.advance(5);
    await login(phone, world.kid.id, PIN);

    expect((await snapshot()).device_pass_members).toEqual([
      { device_pass_id: pass.id, member_id: world.kid.id, last_entered_at: TEST_NOW + 5 },
    ]);
  });
});

describe('X-Refresh', () => {
  it.each([
    ['auto', false],
    ['AUTO', true],
    ['', true],
  ])('«%s» renews the session and the pass: %s', async (value, renews) => {
    const world = await seedWorld();
    const phone = newBrowser();
    const { session, pass } = await withSession(phone, world.kid, world.codeA.id);
    phone.app.clock.advance(7);

    expect((await phone.get('/api/me', { 'x-refresh': value })).status).toBe(200);

    const used = TEST_NOW + (renews ? 7 : 0);
    expect((await rowById('sessions', session.id))?.last_used_at).toBe(used);
    expect((await rowById('device_passes', pass.id))?.last_used_at).toBe(used);
  });
});

describe('to administer', () => {
  it.each([
    ['clan_admin', 10 * MINUTE, false, 200, undefined],
    ['clan_admin', 10 * MINUTE + 1, false, 403, 'pin_required'],
    ['clan_admin', 0, true, 403, 'forbidden'],
    ['family_admin', 10 * MINUTE + 1, false, 403, 'forbidden'],
    ['member', 0, false, 403, 'forbidden'],
  ] as const)('a %s %i ms after the PIN (temporary: %s) receives %i %s', async (...row) => {
    const [role, elapsed, temporaryPin, status, code] = row;
    const handler = vi.fn(() => ({ body: {} }));
    const clock = new TestClock();
    const app = buildApp({
      clock,
      routes: [{ method: 'POST', path: '/api/test', action: 'families.create', handler }],
    });
    const { familyA, codeA, admin } = await seedWorld();
    const member =
      role === 'clan_admin' ? admin : await seedMember(familyA.id, { name: 'Dario', role });
    await update('members', member.id, { pin_temporary: temporaryPin ? 1 : 0 });
    const phone = new Browser(app);
    await withSession(phone, member, codeA.id);
    clock.advance(elapsed);

    const response = await phone.post('/api/test');

    expect(response.status).toBe(status);
    if (code) expect((await errorOf(response)).code).toBe(code);
    expect(handler).toHaveBeenCalledTimes(code ? 0 : 1);
  });
});

it('the operator leaves one event for each command, also when it issues a code', async () => {
  const operator = newBrowser();
  const body = { ...BOOTSTRAP, clanName: 'Los Olivos', familyName: 'Olivo Uno' };
  const clan = await (await bootstrap(operator, body)).json<BootstrapResponse>();
  operator.app.clock.advance(1);
  expect((await resetClanAdmin(operator, { issueFamilyCode: true })).status).toBe(200);
  expect((await bootstrap(operator, body)).status).toBe(409);

  const ids = { member_id: clan.memberId, family_id: clan.familyId, device_pass_id: null };
  const id = expect.any(String);
  expect(await securityEvents()).toEqual([
    { id, type: 'clan_bootstrapped', ...ids, occurred_at: TEST_NOW },
    { id, type: 'clan_admin_pin_reset', ...ids, occurred_at: TEST_NOW + 1 },
  ]);
});

it('a weak PIN is refused without changing anything', async () => {
  const world = await seedWorld();
  await update('members', world.kid.id, { pin_temporary: 1 });
  const phone = newBrowser();
  await withSession(phone, world.kid, world.codeA.id);
  const before = (await snapshot()).members;

  const response = await phone.post('/api/me/pin/choose', { newPin: '7890' });

  expect(response.status).toBe(422);
  expect(await errorOf(response)).toEqual({
    code: 'pin_too_weak',
    requestId: expect.any(String),
  });
  expect((await snapshot()).members).toEqual(before);
  expect((await phone.post('/api/me/pin/choose', { newPin: THIRD_PIN })).status).toBe(200);
});
