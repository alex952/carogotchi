import {
  loginRequestSchema,
  meSchema,
  rateLimitedDetailsSchema,
} from '@caromagotchi/contracts/auth';
import { resetClanAdminResponseSchema } from '@caromagotchi/contracts/clan';
import { validationFailedDetailsSchema } from '@caromagotchi/contracts/errors';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Browser,
  cookie,
  cookieAttributes,
  DEVICE,
  DEVICE_MAX_AGE,
  newBrowser,
  SESSION,
  SESSION_MAX_AGE,
  setCookies,
} from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import {
  rowById,
  rows,
  sha256,
  snapshot,
  snapshotExceptPassRenewal,
  update,
} from '../support/inspect';
import { INVENTED_FAMILY_NAMES } from '../support/invented-names';
import { seedMember } from '../support/seed';
import { hookedStore } from '../support/store-hooks';
import {
  AN_UNKNOWN_ID,
  DAY,
  expectOk,
  login,
  OTHER_PIN,
  PIN,
  resetClanAdmin,
  seedWorld,
  withPass,
} from '../support/world';

beforeEach(resetDatabase);
afterEach(() => {
  vi.restoreAllMocks();
});

async function atPinScreen() {
  const world = await seedWorld();
  const phone = newBrowser();
  const pass = await withPass(phone, world.familyA.id, world.codeA.id);
  return { world, phone, pass };
}

const failures = async (memberId: string) => (await rowById('members', memberId))?.pin_failed_count;

describe('POST /api/session/login', () => {
  it('E01-REQ-23: opens a session for the right PIN and answers who it is', async () => {
    const { world, phone, pass } = await atPinScreen();
    expect(loginRequestSchema.parse({ memberId: world.kid.id, pin: PIN })).toBeTruthy();

    const me = await expectOk(await login(phone, world.kid.id, PIN), meSchema);

    expect(me).toEqual({
      id: world.kid.id,
      displayName: 'Bruno',
      avatarId: 'avatar-1',
      role: 'member',
      family: { id: world.familyA.id, name: INVENTED_FAMILY_NAMES[0] },
      clanName: world.clan.name,
      mustChoosePin: false,
    });
    const sessions = await rows('sessions');
    expect(sessions).toHaveLength(1);
    expect(sessions[0]).toMatchObject({
      member_id: world.kid.id,
      device_pass_id: pass.id,
      created_at: TEST_NOW,
      last_used_at: TEST_NOW,
      pin_verified_at: TEST_NOW,
    });
    expect((await phone.get('/api/me')).status).toBe(200);
  });

  it('E01-REQ-88: sends a new __Host-session and renews __Host-device', async () => {
    const { world, phone, pass } = await atPinScreen();

    const response = await login(phone, world.kid.id, PIN);

    const session = cookie(response, SESSION);
    expect(session.attributes).toEqual(cookieAttributes(SESSION_MAX_AGE));
    expect(session.value).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const device = cookie(response, DEVICE);
    expect(device.attributes).toEqual(cookieAttributes(DEVICE_MAX_AGE));
    expect(device.value).toBe(pass.token);
  });

  it('E01-REQ-89: stores the session token only as its SHA-256 and never answers it in the body', async () => {
    const { world, phone } = await atPinScreen();

    const response = await login(phone, world.kid.id, PIN);

    const { value } = cookie(response, SESSION);
    const [session] = await rows('sessions');
    expect(session?.token_hash).toBe(await sha256(value));
    expect(Object.values(session ?? {})).not.toContain(value);
    expect(await response.text()).not.toContain(value);
  });

  it('E01-REQ-19: entering renews the pass', async () => {
    const { world, phone, pass } = await atPinScreen();
    phone.app.clock.advance(100 * DAY);

    expect((await login(phone, world.kid.id, PIN)).status).toBe(200);

    expect((await rowById('device_passes', pass.id))?.last_used_at).toBe(TEST_NOW + 100 * DAY);
  });

  it('E01-REQ-23: a wrong PIN answers pin_incorrect without details and opens nothing', async () => {
    const { world, phone } = await atPinScreen();

    const response = await login(phone, world.kid.id, OTHER_PIN);

    expect(setCookies(response).filter((c) => c.name === SESSION && c.value !== '')).toEqual([]);
    const { error } = await expectEnvelope(response, 401, 'pin_incorrect');
    expect(error.details).toBeUndefined();
    expect(await rows('sessions')).toEqual([]);
    expect(await failures(world.kid.id)).toBe(1);
    expect(await failures(world.admin.id)).toBe(0);
  });

  it('E01-REQ-83: the right PIN puts the failure counter back to zero', async () => {
    const { world, phone } = await atPinScreen();
    // A wait that is already over.
    await update('members', world.kid.id, { pin_failed_count: 4, pin_locked_until: TEST_NOW - 1 });

    expect((await login(phone, world.kid.id, PIN)).status).toBe(200);

    expect(await rowById('members', world.kid.id)).toMatchObject({
      pin_failed_count: 0,
      pin_locked_until: null,
    });
  });

  it('E01-REQ-83: failures accumulate until the right PIN', async () => {
    const { world, phone } = await atPinScreen();
    await login(phone, world.kid.id, OTHER_PIN);
    await login(phone, world.kid.id, OTHER_PIN);
    expect(await failures(world.kid.id)).toBe(2);

    await login(phone, world.kid.id, PIN);

    expect(await failures(world.kid.id)).toBe(0);
  });

  it('E01-REQ-145: checks the PIN with crypto.subtle.verify (AD-27)', async () => {
    const { world, phone } = await atPinScreen();
    const verify = vi.spyOn(crypto.subtle, 'verify');

    expect((await login(phone, world.kid.id, PIN)).status).toBe(200);

    const algorithms = verify.mock.calls.map(([algorithm]) =>
      typeof algorithm === 'string' ? algorithm : algorithm.name,
    );
    expect(algorithms).toContain('HMAC');
  });

  it('E01-REQ-145: the attempt is already counted when the PIN is checked (AD-23)', async () => {
    const { world, phone } = await atPinScreen();
    const real = crypto.subtle.verify.bind(crypto.subtle);
    const countedAtCheck: unknown[] = [];
    vi.spyOn(crypto.subtle, 'verify').mockImplementation(async (...args) => {
      countedAtCheck.push(await failures(world.kid.id));
      return real(...args);
    });

    await expectEnvelope(await login(phone, world.kid.id, OTHER_PIN), 401, 'pin_incorrect');
    expect((await login(phone, world.kid.id, PIN)).status).toBe(200);

    expect(countedAtCheck).toEqual([1, 2]);
    expect(await failures(world.kid.id)).toBe(0);
  });

  it('E01-REQ-24: a temporary PIN opens a session that must choose a PIN, until it does', async () => {
    const { world, phone } = await atPinScreen();
    await update('members', world.kid.id, { pin_temporary: 1 });

    const first = await expectOk(await login(phone, world.kid.id, PIN), meSchema);
    const again = await expectOk(await login(phone, world.kid.id, PIN), meSchema);

    expect([first.mustChoosePin, again.mustChoosePin]).toEqual([true, true]);
  });

  it.each([
    ['no pass', async () => {}],
    ['an annulled pass', async (id: string) => ({ id, status: 'annulled' })],
    ['a released pass', async (id: string) => ({ id, status: 'released' })],
  ])('E01-REQ-142: rejects a login with %s, without counting an attempt', async (name, end) => {
    const { world, phone, pass } = await atPinScreen();
    const ended = await end(pass.id);
    if (ended) await update('device_passes', pass.id, { status: ended.status, ended_at: TEST_NOW });
    if (name === 'no pass') phone.jar.delete(DEVICE);
    const before = await snapshot();

    for (const pin of [PIN, OTHER_PIN]) {
      await expectEnvelope(await login(phone, world.kid.id, pin), 401, 'unauthenticated');
    }
    expect(await snapshot()).toEqual(before);
  });

  it('E01-REQ-19, E01-REQ-142: rejects a login with a pass unused for 181 days', async () => {
    const { world, phone } = await atPinScreen();
    phone.app.clock.advance(181 * DAY);

    await expectEnvelope(await login(phone, world.kid.id, PIN), 401, 'unauthenticated');
    expect(await rows('sessions')).toEqual([]);
  });

  it('E01-REQ-93, E01-REQ-20: unknown, retired and other-Family profiles answer the same not_found', async () => {
    const { world, phone } = await atPinScreen();
    const retired = await seedMember(world.familyA.id, { name: 'Retirada', retired: true });
    const before = await snapshotExceptPassRenewal();

    const answers = [];
    for (const memberId of [AN_UNKNOWN_ID, retired.id, world.other.id]) {
      for (const pin of [PIN, OTHER_PIN]) {
        const { error } = await expectEnvelope(await login(phone, memberId, pin), 404, 'not_found');
        const { requestId: _unique, ...rest } = error;
        answers.push(rest);
      }
    }

    expect(answers).toEqual(answers.map(() => ({ code: 'not_found' })));
    expect(await snapshotExceptPassRenewal()).toEqual(before);
  });

  it.each([
    ['an empty object', {}, ['memberId', 'pin']],
    ['a PIN of 3 digits', { memberId: AN_UNKNOWN_ID, pin: '407' }, ['pin']],
    ['a PIN of 5 digits', { memberId: AN_UNKNOWN_ID, pin: '40715' }, ['pin']],
    ['a PIN with a letter', { memberId: AN_UNKNOWN_ID, pin: '40a1' }, ['pin']],
    ['a numeric PIN', { memberId: AN_UNKNOWN_ID, pin: 4071 }, ['pin']],
    ['a malformed member id', { memberId: 'x', pin: PIN }, ['memberId']],
    ['an unknown field', { memberId: AN_UNKNOWN_ID, pin: PIN, familyId: 'x' }, ['familyId']],
  ])('E01-REQ-23: rejects %s with validation_failed', async (_name, body, fields) => {
    const { phone } = await atPinScreen();

    const response = await phone.post('/api/session/login', body);

    const envelope = await expectEnvelope(response, 422, 'validation_failed');
    const details = validationFailedDetailsSchema.parse(envelope.error.details);
    expect([...details.fields].sort()).toEqual(fields);
  });

  // The limit is completed by story 1.4; the contract already lists the answer of this route.
  it('E01-REQ-33: answers rate_limited before looking at any profile', async () => {
    const { world, phone } = await atPinScreen();
    phone.app.limiter.allow = false;
    const before = await snapshot();

    const response = await login(phone, world.kid.id, OTHER_PIN);

    const envelope = await expectEnvelope(response, 429, 'rate_limited');
    expect(rateLimitedDetailsSchema.parse(envelope.error.details).retryAfterSeconds).toBe(60);
    expect(await snapshot()).toEqual(before);
  });

  it('E01-REQ-33: the limit comes before the body and the pass («Orden de una petición»)', async () => {
    const stranger = newBrowser();
    stranger.app.limiter.allow = false;

    for (const body of [{}, { memberId: AN_UNKNOWN_ID, pin: PIN }]) {
      const response = await stranger.post('/api/session/login', body);
      await expectEnvelope(response, 429, 'rate_limited');
    }
  });

  it('E01-REQ-23: entering again replaces the session of the browser', async () => {
    const { world, phone } = await atPinScreen();
    await login(phone, world.kid.id, PIN);
    const first = phone.jar.get(SESSION) as string;

    await login(phone, world.kid.id, PIN);

    expect(phone.jar.get(SESSION)).not.toBe(first);
    expect(await rows('sessions')).toHaveLength(1);
    const stale = new Browser(phone.app, { [SESSION]: first });
    await expectEnvelope(await stale.get('/api/me'), 401, 'unauthenticated');
  });

  it('E01-REQ-23: entering with another profile closes the previous session of the browser', async () => {
    const { world, phone } = await atPinScreen();
    await login(phone, world.kid.id, PIN);

    await login(phone, world.admin.id, PIN);

    expect((await rows('sessions')).map((s) => s.member_id)).toEqual([world.admin.id]);
  });

  it.each([
    ['without a session', false],
    ['with the same old session', true],
  ])(
    'E01-REQ-23: two logins at once in one browser, %s, leave one session (AD-14)',
    async (_name, signedIn) => {
      const { world, phone } = await atPinScreen();
      if (signedIn) await login(phone, world.kid.id, PIN);
      const cookies = Object.fromEntries(phone.jar);
      const tabs = [new Browser(phone.app, cookies), new Browser(phone.app, cookies)] as const;

      const responses = await Promise.all([
        login(tabs[0], world.kid.id, PIN),
        login(tabs[1], world.admin.id, PIN),
      ]);

      expect(responses.map((r) => r.status)).toEqual([200, 200]);
      expect(await rows('sessions')).toHaveLength(1);
      const reads = await Promise.all(tabs.map((tab) => tab.get('/api/me')));
      expect(reads.map((r) => r.status).sort()).toEqual([200, 401]);
    },
  );

  it('E01-REQ-23: never adopts a session token sent by the client', async () => {
    const { world, phone } = await atPinScreen();
    const planted = 'B'.repeat(43);
    phone.jar.set(SESSION, planted);

    await login(phone, world.kid.id, PIN);

    expect(phone.jar.get(SESSION)).not.toBe(planted);
    const attacker = new Browser(phone.app, { [SESSION]: planted });
    await expectEnvelope(await attacker.get('/api/me'), 401, 'unauthenticated');
  });

  it('E01-REQ-23: simultaneous wrong attempts are each counted', async () => {
    const { world, phone } = await atPinScreen();

    const responses = await Promise.all(
      Array.from({ length: 4 }, () => login(phone, world.kid.id, OTHER_PIN)),
    );

    for (const response of responses) await expectEnvelope(response, 401, 'pin_incorrect');
    expect(await failures(world.kid.id)).toBe(4);
    expect(await rows('sessions')).toEqual([]);
  });

  it('E01-REQ-23, E01-REQ-83: a right PIN among simultaneous wrong ones still enters', async () => {
    const { world, phone } = await atPinScreen();
    const browsers = Array.from(
      { length: 4 },
      () => new Browser(phone.app, Object.fromEntries(phone.jar)),
    );

    const responses = await Promise.all(
      browsers.map((b, i) => login(b, world.kid.id, i === 1 ? PIN : OTHER_PIN)),
    );

    expect(responses.map((r) => r.status)).toEqual([401, 200, 401, 401]);
    expect(await rows('sessions')).toHaveLength(1);
  });

  it('E01-REQ-23: simultaneous right attempts from two devices both enter', async () => {
    const { world, phone } = await atPinScreen();
    const tablet = new Browser(phone.app);
    await withPass(tablet, world.familyA.id, world.codeA.id);

    const responses = await Promise.all([
      login(phone, world.kid.id, PIN),
      login(tablet, world.kid.id, PIN),
    ]);

    expect(responses.map((r) => r.status)).toEqual([200, 200]);
    expect(await rows('sessions')).toHaveLength(2);
    expect(await failures(world.kid.id)).toBe(0);
  });

  it('E01-REQ-11, E01-REQ-23: a PIN reset between the check and the commit answers pin_incorrect', async () => {
    const world = await seedWorld();
    const operator = newBrowser();
    let temporary = '';
    const { store, guardedBatches } = hookedStore({
      before: async () => {
        // The draw is uniform: take another if it happens to be the old PIN.
        do {
          const response = await resetClanAdmin(operator);
          temporary = (await expectOk(response, resetClanAdminResponseSchema)).temporaryPin;
        } while (temporary === PIN);
      },
    });
    const phone = newBrowser({ store });
    await withPass(phone, world.familyA.id, world.codeA.id);

    const response = await login(phone, world.admin.id, PIN);

    expect(guardedBatches(), 'the login commits with a guard').toBeGreaterThan(0);
    await expectEnvelope(response, 401, 'pin_incorrect');
    expect(await rows('sessions')).toEqual([]);
  });

  it('E01-REQ-142: a pass annulled between the check and the commit answers unauthenticated', async () => {
    const world = await seedWorld();
    let passId = '';
    const { store, guardedBatches } = hookedStore({
      before: () => update('device_passes', passId, { status: 'annulled', ended_at: TEST_NOW }),
    });
    const phone = newBrowser({ store });
    passId = (await withPass(phone, world.familyA.id, world.codeA.id)).id;

    const response = await login(phone, world.kid.id, PIN);

    expect(guardedBatches(), 'the login commits with a guard').toBeGreaterThan(0);
    await expectEnvelope(response, 401, 'unauthenticated');
    expect(await rows('sessions')).toEqual([]);
  });

  it('E01-REQ-23: answers conflict after three attempts to commit, counting one attempt', async () => {
    const world = await seedWorld();
    let passId = '';
    const { store, guardedBatches } = hookedStore({
      once: false,
      before: () => update('device_passes', passId, { status: 'released', ended_at: TEST_NOW }),
      after: () => update('device_passes', passId, { status: 'active', ended_at: null }),
    });
    const phone = newBrowser({ store });
    passId = (await withPass(phone, world.familyA.id, world.codeA.id)).id;

    await expectEnvelope(await login(phone, world.kid.id, PIN), 409, 'conflict');

    expect(guardedBatches()).toBe(3);
    expect(await rows('sessions')).toEqual([]);
    expect(await failures(world.kid.id)).toBe(1);
  });
});
