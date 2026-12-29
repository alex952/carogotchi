/**
 * What the tests of stories 5.1 and 5.2 share. Seeds and calls are in `../support/carogotchis`, and the
 * people, their phones and one clock for all of them in `../care-retirement/setup`.
 */
import { clan, species } from '@caromagotchi/content/data';
import { carogotchiResponseSchema } from '@caromagotchi/contracts/carogotchi';
import { nextSeed, pick } from '@caromagotchi/rules/pick';
import { expect } from 'vitest';
import { sameBrowser } from '../support/admin';
import { answer, everything } from '../support/adoption';
import type { Browser } from '../support/browser';
import {
  bringHome,
  facts,
  forgetStreak,
  seedAdult,
  seedItemGrants,
  seedResting,
  seedStreak,
  sendToRest,
} from '../support/carogotchis';
import { TEST_NOW, TestClock } from '../support/clock';
import { testEnv } from '../support/env';
import { rowById, rows, update } from '../support/inspect';
import { forgetItemGrants } from '../support/items';
import { clanDay, createD1Store, type Store } from '../support/seams';
import { expectOk } from '../support/world';

export { DAY, MINUTE, overtaken, reading, setUp, stats, type Who } from '../care-retirement/setup';

import { DAY, setUp } from '../care-retirement/setup';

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

/** What the game holds and the row of each Member, whose `version` the commands of home increase. */
export const kept = async () => ({
  ...(await everything()),
  members: await rows('members'),
  streaks: await rows('streaks'),
});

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
  const { clock, seed } = phone.app;
  return { phone: sameBrowser(phone, { store, clock, seed }), batches };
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

/** The streak of a Member, or nothing before their first care. */
export const streakOf = async (memberId: string) =>
  (await rows('streaks')).find((row) => row.member_id === memberId);

/** The grants of eggs of a Member that were won, without those that the seeds leave as given. */
export const eggsOf = async (memberId: string) =>
  (await rows('grants'))
    .filter(
      (row) => row.member_id === memberId && row.kind === 'egg' && row.content_id !== 'invented',
    )
    .sort((one, other) => Number(one.created_at) - Number(other.created_at));

export const eggKeys = async (memberId: string) =>
  (await eggsOf(memberId)).map((row) => String(row.grant_key));

export const eggFacts = async () =>
  (await facts()).filter((fact) => (fact as { type?: unknown }).type === 'egg.granted');

/** The Species that a request with that seed gives, once it has drawn so many items (E05-REQ-80). */
export function eggSpecies(seed: number, itemsBefore = 0): string {
  let left = seed;
  for (let drawn = 0; drawn < itemsBefore; drawn += 1) left = nextSeed(left);
  return pick(
    species.flatMap((one) =>
      one.origin === 'normal' && !one.retired ? [{ value: one.id, weight: one.drawWeight }] : [],
    ),
    left,
  );
}

/** Room in every stat, none of them low: an adult that accepts «Comer», «Limpiar» and «Jugar». */
const WITH_ROOM = { food: 2000, hygiene: 2000, happiness: 2000, energy: 3000 } as const;

/**
 * The kid with an adult, on a clock that `goTo` takes to any instant after `TEST_NOW`. Every day it
 * is as on the first one, and nobody has cared for it yet.
 */
export async function carer({ itemsWon = true }: { itemsWon?: boolean } = {}) {
  const context = await setUp();
  const { clock, world, phoneOf } = context;
  const { kid } = world;
  const pet = await seedAdult(kid.id, WITH_ROOM);
  await forgetStreak(kid.id);
  if (!itemsWon) await forgetItemGrants(kid.id);
  const refresh = async (id = pet.id) => {
    await update('carogotchis', id, {
      ...WITH_ROOM,
      wellbeing: 'well',
      sad_since: null,
      last_updated_at: clock.now(),
    });
    if (itemsWon) await seedItemGrants(kid.id, id, clock.now());
  };
  return {
    ...context,
    kid,
    pet,
    refresh,
    /** Moves the clock and gives a phone whose session is of that instant. */
    async goTo(instant: number) {
      clock.advance(instant - clock.now());
      await refresh();
      return phoneOf('kid');
    },
  };
}

/** As if the Member had cared for `days` days in a row, up to the day before `now`. */
export const seedDaysInARow = (memberId: string, days: number, now: number, best = days) =>
  seedStreak(memberId, { current: days, best, last_day: clanDay(now - DAY) });
