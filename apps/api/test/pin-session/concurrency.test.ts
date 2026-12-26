/** Many attempts at once: the reservation counts each one before the PIN is checked (AD-23). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Browser } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { rows, update } from '../support/inspect';
import {
  atPinScreenOf,
  expectBlocked,
  expectWait,
  HOUR,
  lockState,
  MINUTE,
  outcome,
  type Role,
  securityEvents,
} from '../support/pin-session';
import { login, OTHER_PIN, PIN, withPass } from '../support/world';

beforeEach(resetDatabase);
afterEach(() => {
  vi.restoreAllMocks();
});

/** A profile with `failures` already counted and no wait, and `count` devices at its PIN screen. */
async function devices(role: Role, failures: number, count: number) {
  const context = await atPinScreenOf(role);
  await update('members', context.target.id, { pin_failed_count: failures });
  const browsers = [context.phone];
  while (browsers.length < count) {
    const browser = new Browser(context.phone.app);
    await withPass(browser, context.world.familyA.id, context.world.codeA.id);
    browsers.push(browser);
  }
  return { ...context, browsers };
}

const attempt = (browsers: Browser[], memberId: string, pin: (index: number) => string) =>
  Promise.all(browsers.map((browser, i) => login(browser, memberId, pin(i))));

const tally = async (responses: Response[]) => {
  const counts: Record<string, number> = {};
  for (const response of responses) {
    const key = await outcome(response);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
};

describe('simultaneous wrong attempts (E01-REQ-32)', () => {
  it('E01-REQ-32, E01-REQ-28: twelve at once from zero stop exactly at the fifth', async () => {
    const { browsers, target } = await devices('member', 0, 12);
    const verify = vi.spyOn(crypto.subtle, 'verify');

    const responses = await attempt(browsers, target.id, () => OTHER_PIN);

    expect(await tally(responses)).toEqual({ pin_incorrect: 4, pin_locked: 8 });
    expect(await lockState(target.id)).toEqual({ count: 5, lockedUntil: TEST_NOW + 15 * MINUTE });
    expect(verify, 'only the five counted attempts are evaluated').toHaveBeenCalledTimes(5);
    expect((await securityEvents()).map((e) => e.type)).toEqual(['pin_wait_started']);
    for (const response of responses.filter((r) => r.status === 423)) {
      await expectWait(response, 900);
    }
  });

  it.each([
    ['member', 5, HOUR],
    ['member', 8, HOUR],
    ['clan_admin', 9, 24 * HOUR],
    ['clan_admin', 10, 24 * HOUR],
  ] as const)(
    'E01-REQ-32, E01-REQ-84, E01-REQ-30: eight at once for a %s with %i failures count one',
    async (role, failures, wait) => {
      const { browsers, target } = await devices(role, failures, 8);
      const verify = vi.spyOn(crypto.subtle, 'verify');

      const responses = await attempt(browsers, target.id, () => OTHER_PIN);

      for (const response of responses) await expectWait(response, wait / 1000);
      expect(await lockState(target.id)).toEqual({
        count: failures + 1,
        lockedUntil: TEST_NOW + wait,
      });
      expect(verify).toHaveBeenCalledTimes(1);
      expect((await securityEvents()).map((e) => e.type)).toEqual(['pin_wait_started']);
    },
  );

  it('E01-REQ-32, E01-REQ-29: eight at once on the tenth failure block once', async () => {
    const { browsers, target } = await devices('member', 9, 8);

    const responses = await attempt(browsers, target.id, () => OTHER_PIN);

    for (const response of responses) await expectBlocked(response, 'family');
    expect(await lockState(target.id)).toEqual({ count: 10, lockedUntil: null });
    expect((await securityEvents()).map((e) => e.type)).toEqual(['pin_blocked']);
  });
});

describe('simultaneous attempts at the moment a wait starts', () => {
  it('E01-REQ-32, E01-REQ-31: right PINs that arrive after the fifth wrong one do not enter', async () => {
    const { browsers, target, phone } = await devices('member', 4, 1);
    await login(phone, target.id, OTHER_PIN);

    const responses = await attempt([...browsers, ...browsers], target.id, () => PIN);

    for (const response of responses) await expectWait(response, 900);
    expect(await rows('sessions')).toEqual([]);
    expect((await lockState(target.id)).count).toBe(5);
  });

  it('E01-REQ-32, E01-REQ-31: of right and wrong attempts on the fifth, the one that takes the place decides', async () => {
    const { browsers, target } = await devices('member', 4, 8);
    const verify = vi.spyOn(crypto.subtle, 'verify');

    const responses = await attempt(browsers, target.id, (i) => (i === 3 ? PIN : OTHER_PIN));

    const counts = await tally(responses);
    const state = await lockState(target.id);
    if (counts.ok) {
      // The right one took the place. Whoever reads after it has unlocked the profile may reserve
      // again ("Entrada con PIN"), so only the single success and the lack of a wait are fixed.
      expect(counts.ok).toBe(1);
      expect((counts.pin_locked ?? 0) + (counts.pin_incorrect ?? 0)).toBe(7);
      expect(state.lockedUntil).toBeNull();
    } else {
      expect(counts).toEqual({ pin_locked: 8 });
      expect(state).toEqual({ count: 5, lockedUntil: TEST_NOW + 15 * MINUTE });
      expect(verify).toHaveBeenCalledTimes(1);
    }
  });
});

describe('a right and a wrong attempt racing', () => {
  it.each([0, 3])(
    'E01-REQ-32, E01-REQ-83: with %i failures the right one enters and the wrong one is refused',
    async (failures) => {
      const { browsers, target } = await devices('member', failures, 2);

      const [right, wrong] = await attempt(browsers, target.id, (i) => (i === 0 ? PIN : OTHER_PIN));

      expect(right?.status).toBe(200);
      // With three failures the wrong one may be the fourth or the fifth.
      expect(['pin_incorrect', 'pin_locked']).toContain(await outcome(wrong as Response));
      const state = await lockState(target.id);
      expect([0, 1]).toContain(state.count);
      expect(state.lockedUntil).toBeNull();
      expect(await rows('sessions')).toHaveLength(1);
    },
  );
});
