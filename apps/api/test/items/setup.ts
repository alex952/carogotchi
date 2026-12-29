/** What the tests of stories 4.1 and 4.2 share. Seeds and calls are in `../support/carogotchis` and `items`. */
import { expect } from 'vitest';
import { sameBrowser } from '../support/admin';
import { success } from '../support/adoption';
import type { Browser } from '../support/browser';
import { kidWithBaby } from '../support/care';
import { type CarogotchiSeed, facts, newCommandId } from '../support/carogotchis';
import { TEST_NOW, TestClock } from '../support/clock';
import { testEnv } from '../support/env';
import {
  forgetItemGrants,
  itemGrantsOf,
  seedStack,
  stacksOf,
  takeCareWith,
} from '../support/items';
import { clanDay } from '../support/seams';
import { hookedStore } from '../support/store-hooks';

/** Room in every stat, none of them low: each action but «Arriba» and «Curar» is accepted. */
export const HUNGRY = { food: 2000, hygiene: 2000, happiness: 2000, energy: 3000 } as const;

/** The kid of a new world, with a baby that can be cared for, who has not won anything yet. */
export async function winner(seed: CarogotchiSeed = {}) {
  const context = await kidWithBaby({ ...HUNGRY, ...seed });
  await forgetItemGrants(context.kid.id);
  return {
    ...context,
    /** What the port `Seed` gives from now on. */
    draw: (value: number) => {
      context.phone.app.seed.value = value;
    },
  };
}

/** The kid, with a baby that can be cared for and those items, who has already won those of today. */
export async function holder(quantities: Record<string, number>, seed: CarogotchiSeed = {}) {
  const context = await kidWithBaby({ ...HUNGRY, ...seed });
  await giveStacks(context.kid.id, quantities);
  return {
    ...context,
    use: (action: string, itemId: unknown, commandId = newCommandId()) =>
      takeCareWith(context.phone, context.pet.id, action, itemId, commandId),
  };
}

export async function giveStacks(memberId: string, quantities: Record<string, number>) {
  for (const [itemId, quantity] of Object.entries(quantities)) {
    await seedStack(memberId, itemId, quantity);
  }
}

/** How many a Member has of that item and how many times it has changed. */
export async function stackOf(memberId: string, itemId: string) {
  const row = (await stacksOf(memberId)).find((one) => one.item_id === itemId);
  return row && { quantity: row.quantity, version: row.version };
}

/** What `granted` has for an item. */
export const won = (...itemIds: string[]) => itemIds.map((itemId) => ({ kind: 'item', itemId }));

/** `granted` as the API sent it: the schema would leave out what it does not know. */
export const grantedIn = async (response: Response) => (await success(response)).body.granted;

/** The facts about items, whole. */
export const itemFacts = async () =>
  (await facts()).filter((fact) => String((fact as { type?: unknown }).type).startsWith('item.'));

/** The keys of the grants of items of a Member, sorted. */
export const keysOf = async (memberId: string) =>
  (await itemGrantsOf(memberId)).map((row) => String(row.grant_key)).sort();

/** How many of each item a Member has. */
export const quantitiesOf = async (memberId: string) =>
  Object.fromEntries((await stacksOf(memberId)).map((row) => [row.item_id, row.quantity]));

export const careKey = (memberId: string, at = TEST_NOW) => `care-day:${memberId}:${clanDay(at)}`;
export const playKey = (memberId: string, at = TEST_NOW) => `play-day:${memberId}:${clanDay(at)}`;

/** A Member has won those items and nothing else: a grant, a unit and a fact of each one. */
export async function expectWon(memberId: string, itemIds: readonly string[]) {
  const quantities: Record<string, number> = {};
  for (const itemId of itemIds) quantities[itemId] = (quantities[itemId] ?? 0) + 1;
  expect(await quantitiesOf(memberId)).toEqual(quantities);
  const sorted = [...itemIds].sort();
  expect((await itemGrantsOf(memberId)).map((row) => row.content_id).sort()).toEqual(sorted);
  const told = (await itemFacts())
    .filter((fact) => (fact as { owner_member_id?: unknown }).owner_member_id === memberId)
    .map((fact) => (fact.payload as { itemId: string }).itemId);
  expect(told.sort()).toEqual(sorted);
}

/** A second device of the same session, whose clock is `ahead` ms after that of the first one. */
export function another(phone: Browser, ahead = 0) {
  const clock = new TestClock();
  clock.advance(phone.app.clock.now() - TEST_NOW + ahead);
  return sameBrowser(phone, { clock, seed: phone.app.seed });
}

/** The same phone, whose command finds that `before` has happened after its read. */
export function overtaken(phone: Browser, before: () => Promise<unknown>) {
  const hooked = hookedStore({ before });
  const { clock, seed } = phone.app;
  return { ...hooked, phone: sameBrowser(phone, { store: hooked.store, clock, seed }) };
}

/** While `run` runs, nothing can be inserted in that table, or changed in it. */
export async function refusing(
  table: string,
  run: () => Promise<void>,
  event: 'INSERT' | 'UPDATE' = 'INSERT',
) {
  await testEnv.DB.prepare(
    `CREATE TRIGGER refuse_rows BEFORE ${event} ON ${table} BEGIN SELECT RAISE(ABORT, 'refused by the test'); END`,
  ).run();
  try {
    await run();
  } finally {
    await testEnv.DB.prepare('DROP TRIGGER refuse_rows').run();
  }
}
