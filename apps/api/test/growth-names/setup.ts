/** What the tests of story 2.4 share. Seeds and calls are in `../support/carogotchis`. */
import { carogotchiResponseSchema } from '@caromagotchi/contracts/carogotchi';
import { sameBrowser } from '../support/admin';
import { gameRows } from '../support/adoption';
import { type Browser, newBrowser } from '../support/browser';
import { TestClock } from '../support/clock';
import { type seedRoles, signInAs } from '../support/families';
import { rowById, rows } from '../support/inspect';
import { hookedStore } from '../support/store-hooks';
import { expectOk } from '../support/world';

export type Roles = Awaited<ReturnType<typeof seedRoles>>;
export type Who = 'kid' | 'tutor' | 'admin' | 'other' | 'otherTutor';

/** A phone of that person of `seedRoles`, signed in, with the pass that it sends. */
export async function phoneFor(world: Roles, who: Who, pin: 'recent' | 'stale' = 'recent') {
  const member = world[who];
  const code = member.family_id === world.familyA.id ? world.codeA : world.codeB;
  const phone = newBrowser();
  const { pass } = await signInAs(phone, member, code.id, pin);
  return { phone, pass };
}

export const pet = (response: Response) => expectOk(response, carogotchiResponseSchema);

export async function stored(id: string) {
  const row = await rowById('carogotchis', id);
  if (!row) throw new Error('the Carogotchi is gone');
  return row;
}

/** All that a command of the game may write, the security record included. */
export const everything = async () => ({
  ...(await gameRows()),
  events: await rows('security_events'),
});

export const renamedEvents = async () =>
  (await rows('security_events')).filter((row) => row.type === 'carogotchi_renamed');

/** A second device of the same session, whose clock is `ahead` milliseconds later. */
export function other(phone: Browser, ahead = 1000) {
  const clock = new TestClock();
  clock.advance(ahead);
  return sameBrowser(phone, { clock });
}

/** The same phone, whose command finds that `before` has happened after its read. */
export function overtaken(phone: Browser, before: () => Promise<unknown>) {
  const hooked = hookedStore({ before });
  return { ...hooked, phone: sameBrowser(phone, { store: hooked.store }) };
}
