/** What the tests of story 2.5 share. Seeds and calls are in `../support/carogotchis`. */
import { memberCarogotchisSchema } from '@caromagotchi/contracts/carogotchi';
import { temporaryPinResponseSchema } from '@caromagotchi/contracts/clan';
import { expect } from 'vitest';
import { sameBrowser } from '../support/admin';
import { gameRows } from '../support/adoption';
import { type Browser, newBrowser } from '../support/browser';
import { listPetsOf } from '../support/carogotchis';
import { TestClock } from '../support/clock';
import { testEnv } from '../support/env';
import { seedRoles } from '../support/families';
import { rowById, rows } from '../support/inspect';
import { MINUTE } from '../support/pin-session';
import { reactivateMember, retireMember } from '../support/retirement';
import { createD1Store, readCarogotchi } from '../support/seams';
import { hookedStore } from '../support/store-hooks';
import { DAY, expectOk, login, pinOtherThan, withPass, withSession } from '../support/world';

export { DAY, MINUTE };

/** How long the retirements of these tests last, unless one says otherwise: example F. */
export const AWAY = 10 * DAY;

export type Who = 'kid' | 'tutor' | 'admin' | 'other' | 'otherTutor';

/** `seedRoles` and one clock for every phone, so that time passes for all of them. */
export async function setUp() {
  const world = await seedRoles();
  const clock = new TestClock();

  /** A new phone of that person, whose session and PIN are of this very instant. */
  async function phoneOf(who: Who) {
    const member = world[who];
    const code = member.family_id === world.familyA.id ? world.codeA : world.codeB;
    const phone = newBrowser({ clock });
    const now = clock.now();
    await withSession(phone, member, code.id, {
      createdAt: now,
      lastUsedAt: now,
      pinVerifiedAt: now,
    });
    return phone;
  }

  /** The clan admin retires somebody, the kid if nobody is named. */
  async function retire(memberId = world.kid.id) {
    const response = await retireMember(await phoneOf('admin'), memberId);
    expect(response.status, await response.clone().text()).toBe(200);
  }

  /** The clan admin reactivates them. Returns the temporary PIN. */
  async function reactivate(memberId = world.kid.id) {
    const response = await reactivateMember(await phoneOf('admin'), memberId);
    return (await expectOk(response, temporaryPinResponseSchema)).temporaryPin;
  }

  /** Reactivates the kid, who enters with the temporary PIN and chooses theirs. */
  async function comeBack() {
    const temporary = await reactivate();
    const phone = newBrowser({ clock });
    await withPass(phone, world.familyA.id, world.codeA.id);
    const entered = await login(phone, world.kid.id, temporary);
    expect(entered.status, await entered.clone().text()).toBe(200);
    const chosen = await phone.post('/api/me/pin/choose', { newPin: pinOtherThan(temporary) });
    expect(chosen.status, await chosen.clone().text()).toBeLessThan(300);
    return phone;
  }

  /** The Carogotchis of a Member as another one reads them. */
  async function seen(memberId = world.kid.id) {
    const response = await listPetsOf(await phoneOf('other'), memberId);
    return expectOk(response, memberCarogotchisSchema);
  }

  return { world, clock, phoneOf, retire, reactivate, comeBack, seen };
}

export async function stored(id: string) {
  const row = await rowById('carogotchis', id);
  if (!row) throw new Error('the Carogotchi is gone');
  return row;
}

export const reading = (id: string, now: number) =>
  readCarogotchi(createD1Store(testEnv.DB), id, now);

/** The four stats of a row, in the order of the examples. */
export const stats = (food: number, hygiene: number, happiness: number, energy: number) => ({
  food,
  hygiene,
  happiness,
  energy,
});

/** All that a command of the game may write, the security record included. */
export const everything = async () => ({
  ...(await gameRows()),
  events: await rows('security_events'),
});

/**
 * The same phone, whose command finds that `before` has happened after its read. `read` runs after
 * the first one of Carogotchis, which fails if it throws.
 */
export function overtaken(
  phone: Browser,
  before: () => Promise<unknown>,
  once = true,
  read?: () => Promise<unknown>,
) {
  const hooked = hookedStore({ before, once, read });
  const clock = phone.app.clock;
  return { ...hooked, phone: sameBrowser(phone, { store: hooked.store, clock }) };
}
