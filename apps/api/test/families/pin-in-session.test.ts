/** The PIN written inside a session and «Cambiar PIN» (E01-REQ-59 and 60). */
import { emptySchema } from '@caromagotchi/contracts/clan';
import { isWeakPin } from '@caromagotchi/contracts/pin';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../support/app';
import { Browser, newBrowser, setCookies } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import {
  changePin,
  expectCode,
  expectInvalid,
  expectStoredPin,
  signedInAs,
  verifyPin,
} from '../support/entry-and-me';
import { expectEvents, sessionsOf, signInAs } from '../support/families';
import { rowById, rows, snapshotExceptRenewal, update } from '../support/inspect';
import { lockState, MINUTE, outcome } from '../support/pin-session';
import type { Route } from '../support/seams';
import { seedSession } from '../support/seed';
import { hookedStore } from '../support/store-hooks';
import { expectOk, login, OTHER_PIN, PIN, THIRD_PIN, withPass } from '../support/world';

beforeEach(async () => {
  vi.restoreAllMocks();
  await resetDatabase();
});

const WRONG = OTHER_PIN;

/** The two routes that ask for the current PIN, both with a wrong one. */
const WRONG_ATTEMPTS = [
  ['me.verifyPin', (phone: Browser) => verifyPin(phone, WRONG)],
  ['me.changePin', (phone: Browser) => changePin(phone, WRONG, THIRD_PIN)],
] as const;

const failures = async (sessionId: string) =>
  (await rowById('sessions', sessionId))?.pin_failed_count;

describe('POST /api/me/pin/verify', () => {
  it('E01-REQ-60: the right PIN answers {} and refreshes the recent PIN of this session only', async () => {
    const { phone, member, session } = await signedInAs('kid', 'stale');
    await update('sessions', session.id, { pin_failed_count: 3 });

    const response = await verifyPin(phone, PIN);

    expect(setCookies(response)).toEqual([]);
    expect(await expectOk(response, emptySchema)).toEqual({});
    expect(await rowById('sessions', session.id)).toMatchObject({
      pin_failed_count: 0,
      pin_verified_at: TEST_NOW,
    });
    await expectStoredPin(member.id, PIN);
    await expectEvents();
  });

  it('E01-REQ-60: opens the 10 minutes in which an administration action runs', async () => {
    const handler = vi.fn(() => ({ body: { ok: true } }));
    const route: Route = {
      method: 'GET',
      path: '/api/test/admin',
      action: 'families.create',
      handler,
    };
    const { world } = await signedInAs('admin');
    const phone = new Browser(buildApp({ routes: [route] }));
    await signInAs(phone, world.admin, world.codeA.id, 'stale');
    await expectCode(await phone.get('/api/test/admin'), 403, 'pin_required');

    await verifyPin(phone, PIN);
    phone.app.clock.advance(10 * MINUTE);
    expect((await phone.get('/api/test/admin')).status).toBe(200);
    phone.app.clock.advance(1);
    await expectCode(await phone.get('/api/test/admin'), 403, 'pin_required');
  });

  it('E01-REQ-60: a PIN that changes elsewhere while it is being checked opens nothing', async () => {
    const { world, member, phone } = await signedInAs('kid', 'stale');
    const tablet = new Browser(phone.app);
    await signInAs(tablet, member, world.codeA.id);
    const { store, guardedBatches } = hookedStore({
      before: () => changePin(tablet, PIN, THIRD_PIN),
    });
    const slow = newBrowser({ store });
    for (const [name, value] of phone.jar) slow.jar.set(name, value);

    // The other device closed this session with its change.
    await expectCode(await verifyPin(slow, PIN), 401, 'unauthenticated');

    expect(guardedBatches()).toBeGreaterThan(0);
    await expectStoredPin(member.id, THIRD_PIN);
  });

  it.each([
    ['three digits', '407'],
    ['letters', '40a1'],
    ['a number', 4071],
    ['nothing', undefined],
  ])('E01-REQ-60: rejects %s without counting an attempt', async (_name, pin) => {
    const { phone, session } = await signedInAs('kid');

    await expectInvalid(await verifyPin(phone, pin), ['pin']);

    expect(await failures(session.id)).toBe(0);
  });
});

describe('five failures inside a session (E01-REQ-60)', () => {
  it.each(WRONG_ATTEMPTS)(
    'E01-REQ-60: %s answers pin_incorrect without details four times, and the fifth closes the session',
    async (_action, attempt) => {
      const { phone, member, session, world } = await signedInAs('kid');

      for (let failure = 1; failure <= 4; failure += 1) {
        await expectCode(await attempt(phone), 401, 'pin_incorrect', `failure ${failure}`);
        expect(await failures(session.id)).toBe(failure);
      }
      const fifth = await attempt(phone);

      expect(setCookies(fifth)).toEqual([]);
      await expectCode(fifth, 401, 'unauthenticated', 'fifth');
      expect(await rowById('sessions', session.id)).toBeUndefined();
      await expectCode(await phone.get('/api/me'), 401, 'unauthenticated', 'no expired reason');
      // The profile is not touched: no count, no wait, and the right PIN enters at once.
      expect(await lockState(member.id)).toEqual({ count: 0, lockedUntil: null });
      await expectStoredPin(member.id, PIN);
      expect((await login(phone, world.kid.id, PIN)).status).toBe(200);
      await expectEvents();
    },
  );

  it.each(WRONG_ATTEMPTS)(
    'E01-REQ-60: a wrong PIN in %s changes nothing but the count, and opens no time to administer',
    async (_action, attempt) => {
      const { phone, session } = await signedInAs('admin', 'stale');
      const before = await snapshotExceptRenewal();

      await expectCode(await attempt(phone), 401, 'pin_incorrect');

      const [counted] = before.sessions ?? [];
      expect(await snapshotExceptRenewal()).toEqual({
        ...before,
        sessions: [{ ...counted, id: session.id, pin_failed_count: 1 }],
      });
      await expectCode(
        await phone.post('/api/families', { name: 'Olivo Tres' }),
        403,
        'pin_required',
      );
    },
  );

  it('E01-REQ-60: failures of verify and of change add up', async () => {
    const { phone, session } = await signedInAs('kid');

    await verifyPin(phone, WRONG);
    await changePin(phone, WRONG, THIRD_PIN);
    await verifyPin(phone, WRONG);
    await changePin(phone, WRONG, THIRD_PIN);
    await expectCode(await verifyPin(phone, WRONG), 401, 'unauthenticated');

    expect(await rowById('sessions', session.id)).toBeUndefined();
  });

  it('E01-REQ-60: the right PIN after four failures goes on and starts the count again', async () => {
    const { phone, session } = await signedInAs('kid');
    for (let i = 0; i < 4; i += 1) await verifyPin(phone, WRONG);

    expect((await verifyPin(phone, PIN)).status).toBe(200);

    for (let i = 0; i < 4; i += 1) {
      await expectCode(await verifyPin(phone, WRONG), 401, 'pin_incorrect');
    }
    expect(await failures(session.id)).toBe(4);
  });

  it('E01-REQ-60: a session that already counts five is closed, whatever the PIN', async () => {
    const { phone, session } = await signedInAs('kid');
    await update('sessions', session.id, { pin_failed_count: 5 });

    await expectCode(await verifyPin(phone, PIN), 401, 'unauthenticated');

    expect(await rowById('sessions', session.id)).toBeUndefined();
  });

  it('E01-REQ-60: closes only that session, not the others of the Member', async () => {
    const { phone, member, world } = await signedInAs('kid');
    const tablet = await withPass(newBrowser(), world.familyA.id, world.codeA.id);
    const other = await seedSession(member.id, tablet.id);

    for (let i = 0; i < 5; i += 1) await verifyPin(phone, WRONG);

    expect(await rowById('sessions', other.id)).toMatchObject({ pin_failed_count: 0 });
  });

  it('E01-REQ-60: neither reads nor changes the count or the block of the profile', async () => {
    const { phone, member } = await signedInAs('kid');
    await update('members', member.id, { pin_failed_count: 10, pin_locked_until: null });

    await expectCode(await verifyPin(phone, WRONG), 401, 'pin_incorrect');
    expect((await verifyPin(phone, PIN)).status).toBe(200);
    expect((await changePin(phone, PIN, THIRD_PIN)).status).toBe(200);

    expect(await lockState(member.id)).toEqual({ count: 10, lockedUntil: null });
  });

  it('E01-REQ-60: of nine wrong PINs at once, four are pin_incorrect and the rest find no session', async () => {
    const { phone, session, member } = await signedInAs('kid');

    const answers = await Promise.all(Array.from({ length: 9 }, () => verifyPin(phone, WRONG)));

    const outcomes = await Promise.all(answers.map(outcome));
    expect(outcomes.filter((o) => o === 'pin_incorrect')).toHaveLength(4);
    expect(outcomes.filter((o) => o === 'unauthenticated')).toHaveLength(5);
    expect(await rowById('sessions', session.id)).toBeUndefined();
    expect(await lockState(member.id)).toEqual({ count: 0, lockedUntil: null });
  });

  it('E01-REQ-60: is not held back by the limit per IP address', async () => {
    const { phone } = await signedInAs('kid');
    phone.app.limiter.allow = false;

    expect((await verifyPin(phone, PIN)).status).toBe(200);
    expect((await changePin(phone, PIN, THIRD_PIN)).status).toBe(200);
    expect(phone.app.limiter.keys).toEqual([]);
  });
});

describe('POST /api/me/pin/change', () => {
  /** The kid signed in on the phone and on a tablet, and somebody else signed in too. */
  async function twoDevices() {
    const context = await signedInAs('kid', 'stale');
    const { world, member, phone } = context;
    const tablet = new Browser(phone.app);
    const other = await signInAs(tablet, member, world.codeA.id);
    const somebody = await signInAs(new Browser(phone.app), world.admin, world.codeA.id);
    return { ...context, tablet, other: other.session, somebody: somebody.session };
  }

  it('E01-REQ-59: saves the new PIN with a new salt and keeps only the session in course', async () => {
    const { phone, tablet, member, session, other, somebody, world } = await twoDevices();
    await update('sessions', session.id, { pin_failed_count: 2 });
    const before = await rowById('members', member.id);

    const response = await changePin(phone, PIN, THIRD_PIN);

    expect(setCookies(response)).toEqual([]);
    expect(await expectOk(response, emptySchema)).toEqual({});
    await expectStoredPin(member.id, THIRD_PIN);
    const after = await rowById('members', member.id);
    expect(after?.pin_salt).not.toBe(before?.pin_salt);
    expect(after?.pin_temporary).toBe(0);
    expect((await sessionsOf(member.id)).map((s) => s.id)).toEqual([session.id]);
    expect(await rowById('sessions', session.id)).toMatchObject({
      pin_failed_count: 0,
      pin_verified_at: TEST_NOW,
    });
    expect(await rowById('sessions', other.id)).toBeUndefined();
    expect(await rowById('sessions', somebody.id)).toBeDefined();
    expect((await phone.get('/api/me')).status).toBe(200);
    await expectCode(await tablet.get('/api/me'), 401, 'unauthenticated');
    await expectEvents();

    const next = new Browser(phone.app);
    await withPass(next, world.familyA.id, world.codeA.id);
    await expectCode(await login(next, member.id, PIN), 401, 'pin_incorrect');
    expect((await login(next, member.id, THIRD_PIN)).status).toBe(200);
  });

  it('E01-REQ-59: changing to the PIN that one already has is accepted, and closes the other sessions', async () => {
    const { phone, member, session } = await twoDevices();

    expect((await changePin(phone, PIN, PIN)).status).toBe(200);

    await expectStoredPin(member.id, PIN);
    expect((await sessionsOf(member.id)).map((s) => s.id)).toEqual([session.id]);
  });

  it('E01-REQ-59: a wrong current PIN changes neither the PIN nor any session', async () => {
    const { phone, member, session } = await twoDevices();

    await expectCode(await changePin(phone, WRONG, THIRD_PIN), 401, 'pin_incorrect');

    await expectStoredPin(member.id, PIN);
    expect(await sessionsOf(member.id)).toHaveLength(2);
    expect(await failures(session.id)).toBe(1);
  });

  it('E01-REQ-59: repeating a change that succeeded answers pin_incorrect', async () => {
    const { phone } = await signedInAs('kid');
    await changePin(phone, PIN, THIRD_PIN);

    await expectCode(await changePin(phone, PIN, THIRD_PIN), 401, 'pin_incorrect');
  });

  it.each(['1111', '1234', '4321', '8901', '1987', '2580'])(
    'E01-REQ-59: the weak new PIN %s answers pin_too_weak before the current one counts',
    async (weak) => {
      const { phone, session } = await signedInAs('kid');
      expect(isWeakPin(weak)).toBe(true);
      await update('sessions', session.id, { pin_failed_count: 4 });
      const before = await snapshotExceptRenewal();

      for (const current of [PIN, WRONG]) {
        await expectCode(await changePin(phone, current, weak), 422, 'pin_too_weak');
      }

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );

  it.each([
    ['a current PIN of three digits', { currentPin: '407', newPin: THIRD_PIN }, ['currentPin']],
    ['a new PIN with letters', { currentPin: PIN, newPin: '83a5' }, ['newPin']],
    ['no new PIN', { currentPin: PIN }, ['newPin']],
    ['no current PIN', { newPin: THIRD_PIN }, ['currentPin']],
  ])('E01-REQ-59: rejects %s without counting an attempt', async (_name, body, fields) => {
    const { phone, session } = await signedInAs('kid');

    await expectInvalid(await phone.post('/api/me/pin/change', body), fields);

    expect(await failures(session.id)).toBe(0);
  });

  it('E01-REQ-59: of two changes from two devices, the one that commits first wins', async () => {
    const { world, member, phone } = await signedInAs('kid');
    const tablet = new Browser(phone.app);
    await signInAs(tablet, member, world.codeA.id);
    const { store } = hookedStore({ before: () => changePin(tablet, PIN, OTHER_PIN) });
    const slow = newBrowser({ store });
    for (const [name, value] of phone.jar) slow.jar.set(name, value);

    const response = await changePin(slow, PIN, THIRD_PIN);

    expect(response.status).toBe(401);
    await expectStoredPin(member.id, OTHER_PIN);
    expect(await rows('sessions')).toHaveLength(1);
  });
});

describe('what the console receives (AD-16)', () => {
  it('E01-REQ-59, E01-REQ-60: no PIN and no name, whatever the answer', async () => {
    const output = captureConsole();
    const { phone } = await signedInAs('kid');

    expect((await verifyPin(phone, PIN)).status).toBe(200);
    await expectCode(await changePin(phone, PIN, '1234'), 422, 'pin_too_weak');
    expect((await changePin(phone, PIN, THIRD_PIN)).status).toBe(200);
    for (let i = 0; i < 5; i += 1) await verifyPin(phone, WRONG);

    for (const secret of [PIN, THIRD_PIN, WRONG, '1234', 'Bruno']) {
      expect(output.text()).not.toMatch(new RegExp(`(?<![0-9a-f-])${secret}(?![0-9a-f-])`));
    }
  });
});
