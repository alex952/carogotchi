import { env } from 'cloudflare:workers';
import { drops, items } from '@caromagotchi/content/data';
import type { ItemGrantReason } from '@caromagotchi/contracts/items';
import { nextSeed } from '@caromagotchi/rules/pick';
import { beforeEach, describe, expect, it } from 'vitest';
import { type AppOptions, buildApp } from '../../../test/support/app';
import { Browser } from '../../../test/support/browser';
import {
  DAILY_MAX,
  facts,
  hatch,
  newCommandId,
  seedCarogotchi,
  seedReadyEgg,
  seedUsage,
  takeCare,
} from '../../../test/support/carogotchis';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { snapshotExceptRenewal } from '../../../test/support/inspect';
import {
  forgetItemGrants,
  itemGrantsOf,
  listItems,
  seedStack,
  stacksOf,
} from '../../../test/support/items';
import { retiredByAdmin } from '../../../test/support/retirement';
import { hookedStore } from '../../../test/support/store-hooks';
import { signedIn } from '../../../test/support/world';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { Store } from '../../store/store';
import { dueItemGrants } from './items';

// What the draw leaves out and the races. The acceptance tests are in `test/items`.

beforeEach(resetDatabase);

const DAY = '2026-01-15';
/** What each table gives with the seed 0, which is that of the tests. */
const FIRST = { careDay: drops.careDay[0]?.itemId, playDay: drops.playDay[0]?.itemId };

const phoneOn = (phone: Browser, options: AppOptions) =>
  new Browser(buildApp(options), Object.fromEntries(phone.jar));

const answerOf = async (response: Response) => ({
  status: response.status,
  body: await response.json<{ granted?: { itemId: string }[] }>(),
});
const wonIn = async (response: Response) =>
  (await answerOf(response)).body.granted?.map(({ itemId }) => itemId);

/** A Member with two babies who has won nothing today. */
async function readyToWin() {
  const { world, phone } = await signedIn();
  const pet = await seedCarogotchi(world.kid.id, { stage: 'baby', food: 3000, happiness: 3000 });
  const other = await seedCarogotchi(world.kid.id, { stage: 'baby', food: 3000, happiness: 3000 });
  await forgetItemGrants(world.kid.id);
  return { world, phone, pet, other, kid: world.kid.id };
}

const grantFacts = async () =>
  (await facts()).filter((fact) => (fact as { type?: unknown }).type === 'item.granted');
const keysOf = async (memberId: string) =>
  (await itemGrantsOf(memberId)).map(({ grant_key: key }) => key).sort();

describe('dueItemGrants', () => {
  const store = createD1Store(env.DB);
  const input = (memberId: string, familyId: string, reasons: ItemGrantReason[]) => ({
    memberId,
    familyId,
    carogotchiId: crypto.randomUUID(),
    reasons,
    seed: 0,
    now: TEST_NOW,
    occurredAt: TEST_NOW,
  });

  it('asks nothing without reasons, and leaves the seed as it was', async () => {
    const silent = {
      query: () => Promise.reject(new Error('Nothing to ask')),
    } as unknown as Store;
    const { world } = await signedIn();

    expect(await dueItemGrants(silent, input(world.kid.id, world.kid.family_id, []))).toEqual({
      statements: [],
      facts: [],
      granted: [],
      seed: 0,
    });
  });

  it('advances the seed once for each draw', async () => {
    const { world } = await signedIn();
    const { id, family_id: familyId } = world.kid;

    const one = await dueItemGrants(store, input(id, familyId, ['care_day']));
    const two = await dueItemGrants(store, input(id, familyId, ['care_day', 'play_day']));

    expect([one.seed, one.granted.length]).toEqual([1013904223, 1]);
    expect(two.seed).toBe(nextSeed(one.seed));
    expect(two.granted).toEqual([
      { kind: 'item', itemId: FIRST.careDay },
      { kind: 'item', itemId: FIRST.playDay },
    ]);
  });
});

describe('two commands at once', () => {
  it('the first care of the day on two Carogotchis gives one item', async () => {
    const { phone, pet, other, kid } = await readyToWin();
    const { store, guardedBatches } = hookedStore({
      before: () => takeCare(phone, other.id, 'feed'),
    });

    const late = await answerOf(await takeCare(phoneOn(phone, { store }), pet.id, 'feed'));

    expect(late).toMatchObject({ status: 200, body: { granted: [] } });
    expect(guardedBatches()).toBe(2);
    expect(await keysOf(kid)).toEqual([`care-day:${kid}:${DAY}`]);
    expect(await stacksOf(kid)).toMatchObject([{ item_id: FIRST.careDay, quantity: 1 }]);
    expect(await grantFacts()).toHaveLength(1);
  });

  it('a play that another care gets ahead of gives only the toy, with the seed not advanced', async () => {
    const { phone, pet, other, kid } = await readyToWin();
    const { store } = hookedStore({ before: () => takeCare(phone, other.id, 'feed') });

    const late = await wonIn(await takeCare(phoneOn(phone, { store }), pet.id, 'play'));

    expect(late).toEqual([FIRST.playDay]);
    expect(await keysOf(kid)).toEqual([`care-day:${kid}:${DAY}`, `play-day:${kid}:${DAY}`]);
  });

  it('the same command twice answers what it won, once', async () => {
    const { phone, pet, kid } = await readyToWin();
    const commandId = newCommandId();
    let first: unknown;
    const { store } = hookedStore({
      before: async () => {
        first = await answerOf(await takeCare(phone, pet.id, 'play', commandId));
      },
    });

    const second = await answerOf(
      await takeCare(phoneOn(phone, { store }), pet.id, 'play', commandId),
    );
    const later = await answerOf(await takeCare(phone, pet.id, 'play', commandId));

    expect(second.body.granted).toHaveLength(2);
    expect([second, later]).toEqual([first, first]);
    expect(await itemGrantsOf(kid)).toHaveLength(2);
    expect(await grantFacts()).toHaveLength(2);
  });

  it('five first cares at once give one item', async () => {
    const { world, phone } = await signedIn();
    const kid = world.kid.id;
    const pets = await Promise.all(
      Array.from({ length: 5 }, () => seedCarogotchi(kid, { stage: 'baby', food: 3000 })),
    );
    await forgetItemGrants(kid);

    const answers = await Promise.all(pets.map(({ id }) => takeCare(phone, id, 'feed')));

    expect(answers.map(({ status }) => status)).toEqual([200, 200, 200, 200, 200]);
    expect((await Promise.all(answers.map(wonIn))).flat()).toEqual([FIRST.careDay]);
    expect(await stacksOf(kid)).toMatchObject([{ quantity: 1, version: 1 }]);
  });
});

describe('what saves nothing', () => {
  it('a care at the limit of the day, and the same one without the last use', async () => {
    const { phone, pet, other, kid } = await readyToWin();
    await seedUsage(kid, DAILY_MAX - 1);
    // Waking up wins nothing, so that only the guard of the use sees the collision.
    const asleep = await seedCarogotchi(kid, { stage: 'baby', asleep: 1, energy: 3000 });
    await forgetItemGrants(kid);
    const { store } = hookedStore({ before: () => takeCare(phone, asleep.id, 'wake') });

    expect((await takeCare(phoneOn(phone, { store }), pet.id, 'feed')).status).toBe(409);
    const before = await snapshotExceptRenewal();
    expect((await takeCare(phone, other.id, 'feed')).status).toBe(409);

    expect(await snapshotExceptRenewal()).toEqual(before);
    expect([await itemGrantsOf(kid), await stacksOf(kid), await facts()]).toEqual([[], [], []]);
  });

  it('a birth of a Member retired in between', async () => {
    const { world, phone } = await signedIn();
    const kid = world.kid.id;
    const egg = await seedReadyEgg(kid);
    await forgetItemGrants(kid);
    const { store } = hookedStore({ before: () => retiredByAdmin(world, kid) });

    expect((await hatch(phoneOn(phone, { store }), egg.id)).status).toBe(401);
    expect([await itemGrantsOf(kid), await stacksOf(kid), await facts()]).toEqual([[], [], []]);
  });
});

it('the list says whose it is, in the order of the content and without what is used up', async () => {
  const { world, phone } = await signedIn();
  const [one, two, three] = items.map(({ id }) => id) as [string, string, string];
  await seedStack(world.kid.id, three, 2);
  await seedStack(world.kid.id, two, 0);
  await seedStack(world.kid.id, one, 1);
  await seedStack(world.kid.id, 'not-in-the-content', 1);

  expect(await (await listItems(phone)).json()).toEqual({
    serverNow: TEST_NOW,
    memberId: world.kid.id,
    items: [
      { itemId: one, quantity: 1 },
      { itemId: three, quantity: 2 },
    ],
  });
});
