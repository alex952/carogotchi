/**
 * What the tests of story 5.1 share. Seeds and calls are in `../support/carogotchis`, and the
 * people, their phones and one clock for all of them in `../care-retirement/setup`.
 */
import { clan } from '@caromagotchi/content/data';
import { carogotchiResponseSchema } from '@caromagotchi/contracts/carogotchi';
import { expect } from 'vitest';
import { sameBrowser } from '../support/admin';
import { answer, everything } from '../support/adoption';
import type { Browser } from '../support/browser';
import { bringHome, seedAdult, seedResting, sendToRest } from '../support/carogotchis';
import { TEST_NOW, TestClock } from '../support/clock';
import { testEnv } from '../support/env';
import { rowById, rows } from '../support/inspect';
import { createD1Store, type Store } from '../support/seams';
import { expectOk } from '../support/world';

export { DAY, MINUTE, overtaken, reading, setUp, stats, type Who } from '../care-retirement/setup';

/** How many can be at home, eggs included. The tests seed three: see the first of `come-home`. */
export const HOME_MAX = clan.homeMax;

/** What the seven actions answer about one that rests. */
export const ALL_RESTING = {
  warm: 'resting',
  feed: 'resting',
  clean: 'resting',
  play: 'resting',
  sleep: 'resting',
  wake: 'resting',
  heal: 'resting',
} as const;

/** The adult of the examples of the design, with 5000 in all four. */
export const FIVE_THOUSAND = { food: 5000, hygiene: 5000, happiness: 5000, energy: 5000 } as const;

export const petOf = async (response: Response) =>
  (await expectOk(response, carogotchiResponseSchema)).carogotchi;

export async function member(id: string) {
  const row = await rowById('members', id);
  if (!row) throw new Error('the Member is gone');
  return row;
}

/** What the game holds and the row of each Member, whose `version` both commands increase. */
export const kept = async () => ({ ...(await everything()), members: await rows('members') });

/** The answer is a refusal with that reason, and nothing at all has been saved. */
export async function expectRefusal(send: () => Promise<Response>, reason: string) {
  const before = await kept();
  const found = await answer(await send());
  expect(found.status, JSON.stringify(found.body)).toBe(409);
  expect(found.body.error).toMatchObject({ code: 'state_changed', details: { reason } });
  expect(await kept()).toEqual(before);
}

/** Each of the two commands, on one that it accepts, for what both have in common. */
export const COMMANDS = [
  {
    name: 'rest',
    action: 'carogotchi.rest',
    send: sendToRest,
    /** One that rests afterwards, while another adult stays at home. */
    async ready(memberId: string) {
      await seedAdult(memberId);
      return seedAdult(memberId);
    },
    after: { resting: 1 },
  },
  {
    name: 'come-home',
    action: 'carogotchi.comeHome',
    send: bringHome,
    async ready(memberId: string) {
      await seedAdult(memberId);
      return seedResting(memberId);
    },
    after: { resting: 0 },
  },
] as const;

type Batch = Parameters<Store['commitBatch']>[0];

/** The same phone, and the batches with guards that its commands send from now on. */
export function recorded(phone: Browser) {
  const real = createD1Store(testEnv.DB);
  const batches: Batch[] = [];
  const store: Store = {
    ping: () => real.ping(),
    query: ((...args: Parameters<Store['query']>) => real.query(...args)) as Store['query'],
    commitBatch: (batch) => {
      if (batch.guards.length > 0) batches.push(batch);
      return real.commitBatch(batch);
    },
  };
  return { phone: sameBrowser(phone, { store, clock: phone.app.clock }), batches };
}

/** The table that a statement writes. */
export const tableOf = ({ sql }: { sql: string }) =>
  /^\s*(?:INSERT INTO|UPDATE)\s+(\w+)/i.exec(sql)?.[1];

/** The same phone with a clock of its own, `ahead` milliseconds after `TEST_NOW`. */
export function clockOf(phone: Browser, ahead: number) {
  const clock = new TestClock();
  clock.advance(ahead);
  return sameBrowser(phone, { clock });
}

export const NOW = TEST_NOW;
