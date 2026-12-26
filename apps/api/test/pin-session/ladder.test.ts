/** The ladder of waits and blocks of AD-13, walked through real login attempts. */
import { profilesResponseSchema } from '@caromagotchi/contracts/auth';
import { resetClanAdminResponseSchema } from '@caromagotchi/contracts/clan';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Browser, newBrowser, SESSION, setCookies } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { rowById, rows, snapshotExceptPassRenewal, update } from '../support/inspect';
import {
  atPinScreenOf,
  clockOf,
  consequenceOf,
  expectBlocked,
  expectWait,
  expectWrongPin,
  failPin,
  HOUR,
  lockState,
  MINUTE,
  ROLES,
  type Role,
  SECOND,
  visibleAnswer,
} from '../support/pin-session';
import { seedMember } from '../support/seed';
import {
  AN_UNKNOWN_ID,
  DAY,
  expectOk,
  login,
  OTHER_PIN,
  PIN,
  resetClanAdmin,
  signedIn,
  THIRD_PIN,
  withPass,
} from '../support/world';

beforeEach(resetDatabase);
afterEach(() => {
  vi.restoreAllMocks();
});

const resetBy = (role: Role) => (role === 'member' ? 'family' : 'clan');

describe('the ladder, failure by failure', () => {
  it.each(ROLES)(
    'E01-REQ-28, E01-REQ-29, E01-REQ-30, E01-REQ-84, E01-REQ-86, E01-REQ-87: %s from the first failure to the tenth and beyond',
    async (role) => {
      const { phone, target } = await atPinScreenOf(role);
      const last = role === 'clan_admin' ? 13 : 10;

      for (let failures = 1; failures <= last; failures += 1) {
        const response = await login(phone, target.id, OTHER_PIN);
        const consequence = consequenceOf(role, failures);
        const at = clockOf(phone).now();
        const where = `${role}, failure ${failures}`;
        expect(
          setCookies(response).filter((c) => c.name === SESSION),
          where,
        ).toEqual([]);

        if (consequence === null) {
          await expectWrongPin(response, failures, where);
          expect(await lockState(target.id), where).toEqual({ count: failures, lockedUntil: null });
        } else if (consequence === 'block') {
          await expectBlocked(response, resetBy(role));
          expect(await lockState(target.id), where).toEqual({ count: failures, lockedUntil: null });
        } else {
          await expectWait(response, consequence.wait / SECOND);
          expect(await lockState(target.id), where).toEqual({
            count: failures,
            lockedUntil: at + consequence.wait,
          });
          clockOf(phone).advance(consequence.wait);
        }
      }
    },
  );

  it('E01-REQ-28, E01-REQ-84, E01-REQ-30: the durations are 15 minutes, 60 minutes and 24 hours', () => {
    // Guards the table that the other tests walk, so that it cannot drift from AD-13.
    expect([5, 6, 9, 10].map((n) => consequenceOf('clan_admin', n))).toEqual([
      { wait: 15 * MINUTE },
      { wait: 60 * MINUTE },
      { wait: 60 * MINUTE },
      { wait: 24 * HOUR },
    ]);
    expect(consequenceOf('member', 10)).toBe('block');
  });

  it('E01-REQ-28: the count does not go down with time', async () => {
    const { phone, target } = await atPinScreenOf('member');
    await failPin(phone, target, PIN, 4);

    clockOf(phone).advance(100 * DAY);

    await expectWait(await login(phone, target.id, OTHER_PIN), 900);
  });

  it('E01-REQ-28, E01-REQ-32: the count belongs to the profile, whatever the device', async () => {
    const { world, phone, target } = await atPinScreenOf('member');
    await failPin(phone, target, PIN, 4);
    const tablet = new Browser(phone.app);
    await withPass(tablet, world.familyA.id, world.codeA.id);

    await expectWait(await login(tablet, target.id, OTHER_PIN), 900);
    await expectWait(await login(phone, target.id, PIN), 900);
  });

  it('E01-REQ-29: a blocked profile stays blocked however long it waits', async () => {
    const { phone, target } = await atPinScreenOf('member');
    await failPin(phone, target, PIN, 10);

    clockOf(phone).advance(150 * DAY);

    await expectBlocked(await login(phone, target.id, PIN), 'family');
    expect(await rows('sessions')).toEqual([]);
  });
});

describe('an attempt during a wait or a block (E01-REQ-31)', () => {
  const locked = [
    ['a member in the wait of 15 minutes', 'member', 5],
    ['a member in the wait of 60 minutes', 'member', 7],
    ['a blocked member', 'member', 10],
    ['a blocked family admin', 'family_admin', 10],
    ['the clan admin in the wait of 24 hours', 'clan_admin', 10],
  ] as const;

  it.each(locked)(
    'E01-REQ-31, E01-REQ-87: %s gets the same answer for the right PIN and for a wrong one, and nothing is counted',
    async (_name, role, failures) => {
      const { phone, target } = await atPinScreenOf(role);
      await failPin(phone, target, PIN, failures);
      const before = await snapshotExceptPassRenewal();
      const verify = vi.spyOn(crypto.subtle, 'verify');

      const right = await visibleAnswer(await login(phone, target.id, PIN));
      const wrong = await visibleAnswer(await login(phone, target.id, OTHER_PIN));
      const another = await visibleAnswer(await login(phone, target.id, THIRD_PIN));

      expect(right.status).toBe(423);
      expect(wrong).toEqual(right);
      expect(another).toEqual(right);
      expect(verify, 'the PIN is not evaluated').not.toHaveBeenCalled();
      expect(await snapshotExceptPassRenewal()).toEqual(before);
    },
  );

  it('E01-REQ-31, E01-REQ-87: retryAfterSeconds is the time left, rounded up', async () => {
    const { phone, target } = await atPinScreenOf('member');
    await failPin(phone, target, PIN, 5);

    for (const [elapsed, left] of [
      [1, 900],
      [999, 899],
      [1, 899],
      [10 * MINUTE, 299],
    ] as const) {
      clockOf(phone).advance(elapsed);
      await expectWait(await login(phone, target.id, PIN), left);
    }
  });

  it.each([
    ['15 minutes', 'member', 5, 15 * MINUTE],
    ['60 minutes', 'member', 6, 60 * MINUTE],
    ['24 hours', 'clan_admin', 10, 24 * HOUR],
  ] as const)(
    'E01-REQ-31, E01-REQ-28, E01-REQ-84, E01-REQ-30: the wait of %s ends exactly at its boundary',
    async (_name, role, failures, wait) => {
      const { phone, target } = await atPinScreenOf(role);
      await failPin(phone, target, PIN, failures);
      const until = clockOf(phone).now() + wait;

      clockOf(phone).advance(wait - SECOND);
      await expectWait(await login(phone, target.id, PIN), 1);
      clockOf(phone).advance(SECOND - 1);
      await expectWait(await login(phone, target.id, PIN), 1);
      expect(await lockState(target.id)).toEqual({ count: failures, lockedUntil: until });

      clockOf(phone).advance(1);
      expect((await login(phone, target.id, PIN)).status).toBe(200);
    },
  );

  it('E01-REQ-31: one second after the boundary the PIN is evaluated again', async () => {
    const { phone, target } = await atPinScreenOf('member');
    await failPin(phone, target, PIN, 5);

    clockOf(phone).advance(15 * MINUTE + SECOND);

    expect((await login(phone, target.id, PIN)).status).toBe(200);
  });
});

describe('what ends the count', () => {
  it.each(ROLES)(
    'E01-REQ-83, E01-REQ-28: after a wait, the right PIN of a %s resets count and wait, and the ladder starts again',
    async (role) => {
      const { phone, target } = await atPinScreenOf(role);
      await failPin(phone, target, PIN, 7);
      clockOf(phone).advance(HOUR);

      expect((await login(phone, target.id, PIN)).status).toBe(200);
      expect(await lockState(target.id)).toEqual({ count: 0, lockedUntil: null });

      const again = await failPin(phone, target, PIN, 5);
      for (const [index, response] of again.slice(0, 4).entries()) {
        await expectWrongPin(response, index + 1);
      }
      await expectWait(again[4] as Response, 900);
    },
  );

  it('E01-REQ-30, E01-REQ-11: the operator rescue lifts the 24 hour wait of the clan admin', async () => {
    const { phone, target } = await atPinScreenOf('clan_admin');
    await failPin(phone, target, PIN, 11);
    const operator = new Browser(phone.app);

    const { temporaryPin } = await expectOk(
      await resetClanAdmin(operator),
      resetClanAdminResponseSchema,
    );

    expect(await lockState(target.id)).toEqual({ count: 0, lockedUntil: null });
    expect((await login(phone, target.id, temporaryPin)).status).toBe(200);
  });

  // «Lotes de cada comando»: `me.choosePin` stores the «PIN nuevo con sal nueva y
  // `pin_temporary = 0`, sin desbloquear el perfil». AD-13: «Un acierto pone el contador a cero».
  it.each([
    ['four failures', 4, null],
    ['a wait', 5, TEST_NOW + 15 * MINUTE],
    ['a block', 10, null],
  ])(
    'E01-REQ-28, E01-REQ-29, AD-13: choosing a PIN «sin desbloquear el perfil» leaves %s as it was',
    async (_name, count, lockedUntil) => {
      const { world, phone } = await signedIn();
      await update('members', world.kid.id, {
        pin_temporary: 1,
        pin_failed_count: count,
        pin_locked_until: lockedUntil,
      });

      expect((await phone.post('/api/me/pin/choose', { newPin: OTHER_PIN })).status).toBe(200);

      expect((await rowById('members', world.kid.id))?.pin_temporary, 'it is stored').toBe(0);
      expect(await lockState(world.kid.id)).toEqual({ count, lockedUntil });
      const attempt = await login(phone, world.kid.id, THIRD_PIN);
      if (count === 10) await expectBlocked(attempt, 'family');
      else await expectWait(attempt, 900);
    },
  );

  it('E01-REQ-29: a seeded blocked state (ten failures, no wait) is blocked, and one reset to zero is not', async () => {
    // The reset of a member arrives with story 1.3: only the state it leaves is checked here.
    const { world, phone } = await atPinScreenOf('member');
    const blocked = await seedMember(world.familyA.id, { name: 'Diez', failedCount: 10 });
    const reset = await seedMember(world.familyA.id, { name: 'Cero', failedCount: 0 });

    await expectBlocked(await login(phone, blocked.id, PIN), 'family');
    expect((await login(phone, reset.id, PIN)).status).toBe(200);
  });
});

describe('profiles that do not belong to this device (E01-REQ-100)', () => {
  it('E01-REQ-100: unknown, retired and other-Family profiles answer one not_found, never a locked answer, and nothing is counted', async () => {
    const { world, phone } = await atPinScreenOf('member');
    const retired = await seedMember(world.familyA.id, {
      name: 'Retirada',
      retired: true,
      failedCount: 10,
      lockedUntil: TEST_NOW + HOUR,
    });
    const waiting = await seedMember(world.familyB.id, {
      name: 'Espera',
      failedCount: 5,
      lockedUntil: TEST_NOW + HOUR,
    });
    const blocked = await seedMember(world.familyB.id, { name: 'Bloqueo', failedCount: 10 });
    const almost = await seedMember(world.familyB.id, { name: 'Casi', failedCount: 4 });
    const before = await snapshotExceptPassRenewal();

    const answers: Awaited<ReturnType<typeof visibleAnswer>>[] = [];
    for (const id of [
      AN_UNKNOWN_ID,
      retired.id,
      world.other.id,
      waiting.id,
      blocked.id,
      almost.id,
    ]) {
      for (const pin of [PIN, OTHER_PIN]) {
        const response = await login(phone, id, pin);
        await expectEnvelope(response.clone(), 404, 'not_found');
        answers.push(await visibleAnswer(response));
      }
    }

    expect(answers).toEqual(answers.map(() => answers[0]));
    expect(await snapshotExceptPassRenewal()).toEqual(before);
  });

  it('E01-REQ-129, E01-REQ-20: the profile list says nothing about waits or blocks', async () => {
    const { world, phone } = await atPinScreenOf('member');
    await seedMember(world.familyA.id, { name: 'Bloqueo', failedCount: 10 });
    await seedMember(world.familyA.id, {
      name: 'Espera',
      failedCount: 5,
      lockedUntil: TEST_NOW + HOUR,
    });

    // The strict schema rejects any other field.
    const body = await expectOk(await phone.get('/api/profiles'), profilesResponseSchema);

    expect(body.profiles.map((p) => Object.keys(p).sort())).toEqual(
      body.profiles.map(() => ['avatarId', 'displayName', 'id']),
    );
  });

  it('E01-REQ-31: a locked profile without a pass is unauthenticated, not locked', async () => {
    const { phone, target } = await atPinScreenOf('member');
    await failPin(phone, target, PIN, 5);

    const stranger = newBrowser();

    await expectEnvelope(await login(stranger, target.id, PIN), 401, 'unauthenticated');
  });
});
