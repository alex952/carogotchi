/** When `pin_incorrect` says how many attempts are left before the first wait, and when it does not. */
import { meSchema, pinIncorrectDetailsSchema } from '@caromagotchi/contracts/auth';
import { resetClanAdminResponseSchema } from '@caromagotchi/contracts/clan';
import { errorEnvelopeSchema } from '@caromagotchi/contracts/errors';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Browser, newBrowser } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectBare } from '../support/entry-notices';
import {
  expectedPinHmac,
  rowById,
  rows,
  snapshotExceptPassRenewal,
  update,
} from '../support/inspect';
import {
  atPinScreenOf,
  clockOf,
  consequenceOf,
  expectBlocked,
  expectWait,
  expectWarned,
  failPin,
  HOUR,
  lockState,
  MINUTE,
  outcome,
  ROLES,
  SECOND,
  visibleAnswer,
} from '../support/pin-session';
import { seedMember } from '../support/seed';
import { hookedStore } from '../support/store-hooks';
import {
  AN_UNKNOWN_ID,
  expectOk,
  login,
  OTHER_PIN,
  PIN,
  resetClanAdmin,
  seedWorld,
  THIRD_PIN,
  withPass,
} from '../support/world';

beforeEach(resetDatabase);
afterEach(() => {
  vi.restoreAllMocks();
});

const expectPlain = (response: Response, where?: string) =>
  expectBare(response, 401, 'pin_incorrect', where);

/** Another phone of the same app, with a pass of the first Family. */
async function anotherPhone(
  phone: Browser,
  world: { familyA: { id: string }; codeA: { id: string } },
) {
  const browser = new Browser(phone.app);
  await withPass(browser, world.familyA.id, world.codeA.id);
  return browser;
}

/** `said` is what each answer of a run of wrong PINs from zero announces. */
async function expectSequence(browser: Browser, memberId: string) {
  for (const [index, left] of [null, null, 2, 1].entries()) {
    const response = await login(browser, memberId, OTHER_PIN);
    if (left === null) await expectPlain(response, `failure ${index + 1}`);
    else await expectWarned(response, left as 1 | 2, `failure ${index + 1}`);
  }
}

describe('the warning before the first wait', () => {
  it.each(ROLES)(
    'E01-REQ-152, E01-REQ-153, E01-REQ-86: a %s is told 2 and 1 after the third and fourth failure and at no other',
    async (role) => {
      const { phone, target } = await atPinScreenOf(role);
      const last = role === 'clan_admin' ? 12 : 10;
      const said: Array<number | string> = [];

      for (let failures = 1; failures <= last; failures += 1) {
        const response = await login(phone, target.id, OTHER_PIN);
        const body = errorEnvelopeSchema.parse(await response.clone().json());
        const { code, details } = body.error;
        if (code === 'pin_incorrect') {
          said.push(details ? pinIncorrectDetailsSchema.parse(details).attemptsLeft : 'nothing');
        } else {
          expect(details, `failure ${failures}`).not.toHaveProperty('attemptsLeft');
          said.push(code);
        }
        const consequence = consequenceOf(role, failures);
        if (consequence !== null && consequence !== 'block') {
          clockOf(phone).advance(consequence.wait);
        }
      }

      expect(said).toEqual(['nothing', 'nothing', 2, 1, ...Array(last - 4).fill('pin_locked')]);
    },
  );

  it.each([
    [0, null],
    [1, null],
    [2, 2],
    [3, 1],
  ] as const)(
    'E01-REQ-152, E01-REQ-153: with %i failures already counted, the next one announces %s',
    async (failedCount, left) => {
      const { world, phone } = await atPinScreenOf();
      const member = await seedMember(world.familyA.id, { name: 'Contada', failedCount });

      const response = await login(phone, member.id, OTHER_PIN);

      if (left === null) await expectPlain(response);
      else await expectWarned(response, left);
      expect((await lockState(member.id)).count).toBe(failedCount + 1);
    },
  );

  it('E01-REQ-152, E01-REQ-153: the warning is the only thing that tells the answers apart', async () => {
    const { phone, target } = await atPinScreenOf();
    const answers: Awaited<ReturnType<typeof visibleAnswer>>[] = [];
    for (let failures = 1; failures <= 4; failures += 1) {
      answers.push(await visibleAnswer(await login(phone, target.id, OTHER_PIN)));
    }
    const rest = ({ body: _body, headers, ...answer }: (typeof answers)[number]) => ({
      ...answer,
      headers: headers.filter(([name]) => name !== 'content-length'),
    });

    expect(answers.map(rest)).toEqual(answers.map(() => rest(answers[0] as never)));
    expect(answers[1]?.body).toBe(answers[0]?.body);
    expect(answers[2]?.body).toBe(
      '{"error":{"code":"pin_incorrect","requestId":"-","details":{"attemptsLeft":2}}}',
    );
    expect(answers[3]?.body).toBe(
      '{"error":{"code":"pin_incorrect","requestId":"-","details":{"attemptsLeft":1}}}',
    );
  });

  it('E01-REQ-152: the answers that warn write only what the others do: the count of the profile', async () => {
    const { phone, target } = await atPinScreenOf();
    const withoutCount = async () => {
      const all = await snapshotExceptPassRenewal();
      const members = (all.members ?? []).map(
        ({ version: _version, pin_failed_count: _count, ...rest }) => rest,
      );
      return { ...all, members };
    };
    const versionOf = async () => Number((await rowById('members', target.id))?.version);
    const before = await withoutCount();

    for (let failures = 1; failures <= 4; failures += 1) {
      const version = await versionOf();
      await login(phone, target.id, OTHER_PIN);
      expect((await lockState(target.id)).count).toBe(failures);
      expect(await versionOf(), `writes of failure ${failures}`).toBe(version + 1);
      expect(await withoutCount(), `failure ${failures}`).toEqual(before);
    }
  });

  it('E01-REQ-152: the count and so the warning belong to the profile, not to the device', async () => {
    const { world, phone, target } = await atPinScreenOf();
    const tablet = await anotherPhone(phone, world);
    await failPin(phone, target, PIN, 2);

    await expectWarned(await login(tablet, target.id, OTHER_PIN), 2);
    await expectWarned(await login(phone, target.id, OTHER_PIN), 1);
  });

  it.each(ROLES)(
    'E01-REQ-152, E01-REQ-153: after the right PIN of a %s the count starts again',
    async (role) => {
      const { phone, target } = await atPinScreenOf(role);
      await failPin(phone, target, PIN, 3);
      const right = await login(phone, target.id, PIN);
      expect(await right.clone().text()).not.toContain('attemptsLeft');
      await expectOk(right, meSchema);

      await expectSequence(phone, target.id);
    },
  );

  it('E01-REQ-152, E01-REQ-153: after a wait and the right PIN the count starts again', async () => {
    const { phone, target } = await atPinScreenOf();
    await failPin(phone, target, PIN, 6);
    clockOf(phone).advance(HOUR);
    await expectOk(await login(phone, target.id, PIN), meSchema);

    await expectSequence(phone, target.id);
  });

  it('E01-REQ-152, E01-REQ-153: after the operator rescue the count starts again', async () => {
    const { phone, target } = await atPinScreenOf('clan_admin');
    await failPin(phone, target, PIN, 4);
    await expectOk(await resetClanAdmin(new Browser(phone.app)), resetClanAdminResponseSchema);

    // The rescue issued a random PIN: one that is surely wrong is found by not being it.
    const { pin_salt: salt, pin_hmac: stored } = (await rows('members')).find(
      (row) => row.id === target.id,
    ) as { pin_salt: string; pin_hmac: string };
    const isRight = (await expectedPinHmac(target.id, salt, OTHER_PIN)) === stored;
    const wrong = isRight ? THIRD_PIN : OTHER_PIN;

    await expectPlain(await login(phone, target.id, wrong));
    await expectPlain(await login(phone, target.id, wrong));
    await expectWarned(await login(phone, target.id, wrong), 2);
  });
});

describe('answers that never carry attemptsLeft (E01-REQ-153)', () => {
  it('E01-REQ-153, E01-REQ-87: every attempt during a wait or a block, right or wrong', async () => {
    for (const failures of [5, 7, 10]) {
      await resetDatabase();
      const { phone, target } = await atPinScreenOf();
      await failPin(phone, target, PIN, failures);

      for (const pin of [PIN, OTHER_PIN]) {
        const response = await login(phone, target.id, pin);
        expect(await response.clone().text()).not.toContain('attemptsLeft');
        if (failures === 10) await expectBlocked(response, 'family');
        else
          await expectWait(
            response,
            (consequenceOf('member', failures) as { wait: number }).wait / SECOND,
          );
      }
    }
  });

  it.each([0, 2, 3])(
    'E01-REQ-153: an unknown, retired or other-Family profile with %i failures answers the same not_found',
    async (failedCount) => {
      const { world, phone } = await atPinScreenOf();
      const retired = await seedMember(world.familyA.id, {
        name: 'Retirada',
        retired: true,
        failedCount,
      });
      const stranger = await seedMember(world.familyB.id, { name: 'Ajena', failedCount });
      const before = await snapshotExceptPassRenewal();

      for (const id of [AN_UNKNOWN_ID, retired.id, stranger.id]) {
        for (const pin of [PIN, OTHER_PIN]) {
          await expectBare(await login(phone, id, pin), 404, 'not_found');
        }
      }
      expect(await snapshotExceptPassRenewal()).toEqual(before);
    },
  );

  it('E01-REQ-153: without a valid pass it is unauthenticated, whatever the count', async () => {
    const { world, phone } = await atPinScreenOf();
    const member = await seedMember(world.familyA.id, { name: 'Contada', failedCount: 2 });

    await expectBare(
      await login(new Browser(phone.app), member.id, OTHER_PIN),
      401,
      'unauthenticated',
    );
    expect((await lockState(member.id)).count).toBe(2);
  });

  it('E01-REQ-153: over the limit per IP address nothing about the attempts is said', async () => {
    const { world, phone } = await atPinScreenOf();
    const member = await seedMember(world.familyA.id, { name: 'Contada', failedCount: 2 });
    phone.app.limiter.allow = false;

    const response = await login(phone, member.id, OTHER_PIN);

    expect(response.status).toBe(429);
    expect((await visibleAnswer(response)).body).toBe(
      '{"error":{"code":"rate_limited","requestId":"-","details":{"retryAfterSeconds":60}}}',
    );
    expect((await lockState(member.id)).count).toBe(2);
  });

  it('E01-REQ-153: a wrong Origin and a malformed body answer as before and count nothing', async () => {
    const { world, phone } = await atPinScreenOf();
    const member = await seedMember(world.familyA.id, { name: 'Contada', failedCount: 2 });
    const body = { memberId: member.id, pin: OTHER_PIN };

    await expectBare(
      await phone.post('/api/session/login', body, { origin: 'https://otro.example' }),
      403,
      'forbidden',
    );
    const malformed = await phone.post('/api/session/login', { ...body, pin: '12' });
    expect(malformed.status).toBe(422);
    expect(await malformed.text()).not.toContain('attemptsLeft');
    expect((await lockState(member.id)).count).toBe(2);
  });

  it.each([0, 1, 2, 3])(
    'E01-REQ-153, E01-REQ-86: a PIN changed while the session is opened, with %i failures before, says nothing',
    async (failedCount) => {
      const world = await seedWorld();
      await update('members', world.kid.id, { pin_failed_count: failedCount });
      const { store, guardedBatches } = hookedStore({
        before: async () =>
          update('members', world.kid.id, {
            pin_hmac: await expectedPinHmac(world.kid.id, String(world.kid.pin_salt), OTHER_PIN),
          }),
      });
      const phone = newBrowser({ store });
      await withPass(phone, world.familyA.id, world.codeA.id);

      const response = await login(phone, world.kid.id, PIN);

      expect(guardedBatches()).toBeGreaterThan(0);
      await expectPlain(response);
      expect(await rows('sessions')).toEqual([]);
    },
  );

  it.each([0, 1, 2, 3])(
    'E01-REQ-153, E01-REQ-92: a Member retired while the session is opened, with %i failures before, answers a bare not_found',
    async (failedCount) => {
      const world = await seedWorld();
      await update('members', world.kid.id, { pin_failed_count: failedCount });
      const { store, guardedBatches } = hookedStore({
        before: () =>
          update('members', world.kid.id, { status: 'retired', pin_hmac: null, pin_salt: null }),
      });
      const phone = newBrowser({ store });
      await withPass(phone, world.familyA.id, world.codeA.id);

      const response = await login(phone, world.kid.id, PIN);

      expect(guardedBatches()).toBeGreaterThan(0);
      await expectBare(response, 404, 'not_found');
    },
  );

  it('E01-REQ-153: a weak PIN chosen inside a session says nothing about attempts', async () => {
    const { world, phone } = await atPinScreenOf();
    await update('members', world.kid.id, { pin_temporary: 1, pin_failed_count: 2 });
    await login(phone, world.kid.id, PIN);
    await update('members', world.kid.id, { pin_failed_count: 2 });

    await expectBare(
      await phone.post('/api/me/pin/choose', { newPin: '1234' }),
      422,
      'pin_too_weak',
    );
  });
});

/** What each answer of a group says: the number announced, or else its code. */
async function said(responses: Response[]) {
  const counts: Record<string, number> = {};
  for (const response of responses) {
    const { error } = errorEnvelopeSchema.parse(await response.clone().json());
    const key =
      error.code === 'pin_incorrect' && error.details
        ? `left ${pinIncorrectDetailsSchema.parse(error.details).attemptsLeft}`
        : await outcome(response);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

describe('attempts at once (E01-REQ-152, INV-10)', () => {
  it.each([
    [0, 9, { pin_incorrect: 2, 'left 2': 1, 'left 1': 1, pin_locked: 5 }],
    [2, 2, { 'left 2': 1, 'left 1': 1 }],
    [2, 4, { 'left 2': 1, 'left 1': 1, pin_locked: 2 }],
    [3, 2, { 'left 1': 1, pin_locked: 1 }],
  ] as const)(
    'E01-REQ-152, E01-REQ-153, E01-REQ-32: with %i failures, %i wrong ones at once each say their own number',
    async (failedCount, howMany, expected) => {
      const { world, phone, target } = await atPinScreenOf();
      await update('members', target.id, { pin_failed_count: failedCount });
      const browsers = [phone];
      while (browsers.length < howMany) browsers.push(await anotherPhone(phone, world));

      const responses = await Promise.all(
        browsers.map((browser) => login(browser, target.id, OTHER_PIN)),
      );

      expect(await said(responses)).toEqual(expected);
    },
  );

  /** Runs `between` after the first attempt has reserved its number and before it is answered. */
  function whileTheFirstPinIsChecked(between: () => Promise<void>) {
    const verify = crypto.subtle.verify.bind(crypto.subtle);
    let first = true;
    vi.spyOn(crypto.subtle, 'verify').mockImplementation(async (...args) => {
      if (first) {
        first = false;
        await between();
      }
      return verify(...args);
    });
  }

  it.each([
    [0, null],
    [2, 2],
    [3, 1],
  ] as const)(
    'E01-REQ-152: with %i failures, a wrong PIN overtaken by a right one still announces %s, its own number',
    async (failedCount, left) => {
      const { world, phone, target } = await atPinScreenOf();
      await update('members', target.id, { pin_failed_count: failedCount });
      const tablet = await anotherPhone(phone, world);
      let right: Response | undefined;
      whileTheFirstPinIsChecked(async () => {
        right = await login(tablet, target.id, PIN);
      });

      const wrong = await login(phone, target.id, OTHER_PIN);

      expect(right?.status).toBe(200);
      expect(await lockState(target.id)).toEqual({ count: 0, lockedUntil: null });
      if (left === null) await expectPlain(wrong);
      else await expectWarned(wrong, left);
    },
  );

  it('E01-REQ-152, E01-REQ-153: a wrong PIN that overtakes a right one announces its own number', async () => {
    const { world, phone, target } = await atPinScreenOf();
    await update('members', target.id, { pin_failed_count: 2 });
    const tablet = await anotherPhone(phone, world);
    let wrong: Response | undefined;
    whileTheFirstPinIsChecked(async () => {
      wrong = await login(tablet, target.id, OTHER_PIN);
    });

    const right = await login(phone, target.id, PIN);

    expect(await right.clone().text()).not.toContain('attemptsLeft');
    await expectOk(right, meSchema);
    await expectWarned(wrong as Response, 1);
    expect(await lockState(target.id)).toEqual({ count: 0, lockedUntil: null });
  });

  it('E01-REQ-153: the third and fourth failure that arrive after a wait has passed say nothing', async () => {
    const { phone, target } = await atPinScreenOf();
    await failPin(phone, target, PIN, 5);
    clockOf(phone).advance(15 * MINUTE);

    await expectWait(await login(phone, target.id, OTHER_PIN), 3600);
    expect(await lockState(target.id)).toEqual({
      count: 6,
      lockedUntil: TEST_NOW + 75 * MINUTE,
    });
  });
});
