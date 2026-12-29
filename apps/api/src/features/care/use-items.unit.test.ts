import { drops, items } from '@caromagotchi/content/data';
import { beforeEach, describe, expect, it } from 'vitest';
import { type AppOptions, buildApp } from '../../../test/support/app';
import { Browser } from '../../../test/support/browser';
import {
  DAILY_MAX,
  facts,
  newCommandId,
  seedCarogotchi,
  seedUsage,
  takeCare,
} from '../../../test/support/carogotchis';
import { resetDatabase } from '../../../test/support/database';
import { testEnv } from '../../../test/support/env';
import { rows, snapshotExceptRenewal } from '../../../test/support/inspect';
import { forgetItemGrants, seedStack, stacksOf, takeCareWith } from '../../../test/support/items';
import { retiredByAdmin } from '../../../test/support/retirement';
import { hookedStore } from '../../../test/support/store-hooks';
import { signedIn } from '../../../test/support/world';

// The order of the refusals and the races of a use. The acceptance tests are in `test/items`.

beforeEach(resetDatabase);

const firstOf = (kind: (typeof items)[number]['kind']): string => {
  const found = items.find((item) => item.kind === kind);
  if (!found) throw new Error(`No ${kind} in the content`);
  return found.id;
};
const FOOD = firstOf('food');
const TOY = firstOf('toy');
const MEDICINE = firstOf('medicine');

const phoneOn = (phone: Browser, options: AppOptions) =>
  new Browser(buildApp(options), Object.fromEntries(phone.jar));
/** The same phone, with something in between the read of its command and its batch. */
const interrupted = (phone: Browser, before: () => Promise<unknown>, once = true) =>
  phoneOn(phone, { store: hookedStore({ before, once }).store });

const answerOf = async (response: Response) => ({
  status: response.status,
  body: await response.json<{ granted?: unknown; error?: { code: string; details?: unknown } }>(),
});
const errorOf = async (response: Response) => {
  const { code, details } = (await answerOf(response)).body.error ?? {};
  return { status: response.status, code, details };
};
const invalid = (field: string) => ({
  status: 422,
  code: 'validation_failed',
  details: { fields: [field] },
});
const changed = (reason: string) => ({ status: 409, code: 'state_changed', details: { reason } });

const quantities = async (memberId: string) =>
  (await stacksOf(memberId)).map(({ quantity, version }) => ({ quantity, version }));
const typesOf = async () => (await facts()).map((fact) => (fact as { type?: unknown }).type);
const uses = async () => (await typesOf()).filter((type) => type === 'item.used');
const usage = async () => (await rows('daily_usage')).map(({ count }) => count);

/** A Member with two hungry babies, who has already won what the day gives, and some food. */
async function withFood(quantity: number) {
  const { world, phone } = await signedIn();
  const kid = world.kid.id;
  const pet = await seedCarogotchi(kid, { stage: 'baby', food: 2000 });
  const other = await seedCarogotchi(kid, { stage: 'baby', food: 2000 });
  await seedStack(kid, FOOD, quantity);
  return { world, phone, kid, pet, other };
}

it('spends one unit, once in the day, and says so after what the care leaves', async () => {
  const { phone, kid, pet } = await withFood(2);
  await forgetItemGrants(kid);

  expect((await takeCareWith(phone, pet.id, 'feed', FOOD)).status).toBe(200);

  expect(await facts()).toMatchObject([
    { type: 'care.performed', payload: { action: 'feed', itemId: FOOD } },
    { type: 'item.used', payload: { itemId: FOOD, action: 'feed' }, actor_member_id: kid },
    { type: 'item.granted' },
  ]);
  expect(await usage()).toEqual([1]);
});

it('without an item, the fact of the care has no `itemId`', async () => {
  const { phone, kid, pet } = await withFood(1);
  await takeCare(phone, pet.id, 'feed');
  expect(await facts()).toMatchObject([{ type: 'care.performed' }]);
  expect((await facts())[0]).toHaveProperty('payload', { action: 'feed' });
  expect(await quantities(kid)).toEqual([{ quantity: 1, version: 1 }]);
});

it('can win the same item that it spends, but not without having one before', async () => {
  const { phone, kid, pet, other } = await withFood(0);
  await forgetItemGrants(kid);
  // The seed of the tests is 0, which gives the first of the table.
  const won = drops.careDay[0]?.itemId as string;
  const kind = items.find(({ id }) => id === won)?.kind;
  expect(kind).toBe('food');
  await testEnv.DB.prepare('DELETE FROM item_stacks').run();

  expect(await errorOf(await takeCareWith(phone, pet.id, 'feed', won))).toEqual(changed('no_item'));
  await seedStack(kid, won, 1);
  expect((await answerOf(await takeCareWith(phone, other.id, 'feed', won))).body.granted).toEqual([
    { kind: 'item', itemId: won },
  ]);

  expect(await quantities(kid)).toEqual([{ quantity: 1, version: 3 }]);
});

describe('what refuses a use, in its order, saves nothing', () => {
  it('the item, then having none, then the rule, then the limit', async () => {
    const { world, phone } = await signedIn();
    const kid = world.kid.id;
    const egg = await seedCarogotchi(kid);
    const baby = await seedCarogotchi(kid, { stage: 'baby', food: 2000 });
    const theirs = await seedCarogotchi(world.other.id, { stage: 'baby', food: 2000 });
    await seedStack(kid, FOOD, 1);
    await seedStack(world.other.id, TOY, 1);
    await seedUsage(kid, DAILY_MAX);
    const before = await snapshotExceptRenewal();

    const refusals: [petId: string, action: string, itemId: string, expected: object][] = [
      [theirs.id, 'feed', 'not-in-the-content', { status: 403, code: 'forbidden' }],
      [egg.id, 'feed', 'not-in-the-content', invalid('itemId')],
      [egg.id, 'warm', FOOD, invalid('itemId')],
      [baby.id, 'wake', FOOD, invalid('itemId')],
      // Without any, what is wrong with it still goes first.
      [baby.id, 'feed', MEDICINE, invalid('itemId')],
      // Only another Member has it, and the egg could not play either.
      [egg.id, 'play', TOY, changed('no_item')],
      [baby.id, 'heal', MEDICINE, changed('no_item')],
      [egg.id, 'feed', FOOD, changed('egg')],
      [baby.id, 'feed', FOOD, { status: 409, code: 'daily_limit_reached' }],
    ];
    for (const [petId, action, itemId, expected] of refusals) {
      expect(await errorOf(await takeCareWith(phone, petId, action, itemId))).toMatchObject(
        expected,
      );
    }
    expect(await snapshotExceptRenewal()).toEqual(before);
  });
});

describe('something between the read of a use and its batch', () => {
  it.each(['pet', 'other'] as const)(
    'the last unit goes on %s: no_item, before the reason of the rule',
    async (where) => {
      const world = await withFood(1);
      const { phone, kid, pet } = world;
      const late = interrupted(phone, () => takeCareWith(phone, world[where].id, 'feed', FOOD));

      expect(await errorOf(await takeCareWith(late, pet.id, 'feed', FOOD))).toEqual(
        changed('no_item'),
      );

      expect(await quantities(kid)).toEqual([{ quantity: 0, version: 2 }]);
      expect([await uses(), await usage()]).toEqual([['item.used'], [1]]);
    },
  );

  it('one of two units is spent: both are applied', async () => {
    const { phone, kid, pet, other } = await withFood(2);
    const late = interrupted(phone, () => takeCareWith(phone, other.id, 'feed', FOOD));

    expect((await takeCareWith(late, pet.id, 'feed', FOOD)).status).toBe(200);

    expect(await quantities(kid)).toEqual([{ quantity: 0, version: 3 }]);
    expect([(await uses()).length, await usage()]).toEqual([2, [2]]);
  });

  it('another care wins the same item: both are applied and it wins nothing', async () => {
    const { phone, kid, pet, other } = await withFood(0);
    const won = drops.careDay[0]?.itemId as string;
    await testEnv.DB.prepare('DELETE FROM item_stacks').run();
    await seedStack(kid, won, 1);
    await forgetItemGrants(kid);
    const late = interrupted(phone, () => takeCare(phone, other.id, 'feed'));

    expect(await answerOf(await takeCareWith(late, pet.id, 'feed', won))).toMatchObject({
      status: 200,
      body: { granted: [] },
    });
    expect(await quantities(kid)).toEqual([{ quantity: 1, version: 3 }]);
  });

  it('another care fills the meter: the rule refuses and the unit is kept', async () => {
    const { phone, kid } = await withFood(1);
    const pet = await seedCarogotchi(kid, { stage: 'baby', food: 5000 });
    const late = interrupted(phone, () => takeCare(phone, pet.id, 'feed'));

    expect(await errorOf(await takeCareWith(late, pet.id, 'feed', FOOD))).toEqual(
      changed('not_needed'),
    );
    expect(await quantities(kid)).toEqual([{ quantity: 1, version: 1 }]);
  });

  it('the owner is retired: nothing is spent', async () => {
    const { world, phone, kid, pet } = await withFood(1);
    const late = interrupted(phone, () => retiredByAdmin(world, kid));

    expect((await takeCareWith(late, pet.id, 'feed', FOOD)).status).toBe(401);

    expect(await quantities(kid)).toEqual([{ quantity: 1, version: 1 }]);
    expect(await uses()).toEqual([]);
  });

  it('the owner is retired and the pet is left alone: only the guard on the owner sees it', async () => {
    const { phone, kid, pet } = await withFood(1);
    const pets = await rows('carogotchis');
    const late = interrupted(phone, () =>
      testEnv.DB.prepare(
        "UPDATE members SET status = 'retired', pin_hmac = NULL, pin_salt = NULL WHERE id = ?",
      )
        .bind(kid)
        .run(),
    );

    expect((await takeCareWith(late, pet.id, 'feed', FOOD)).status).toBe(401);

    expect(await quantities(kid)).toEqual([{ quantity: 1, version: 1 }]);
    expect([await rows('carogotchis'), await facts()]).toEqual([pets, []]);
  });

  it('the last command of the day is used: nothing is spent', async () => {
    const { phone, kid, pet, other } = await withFood(1);
    await seedUsage(kid, DAILY_MAX - 1);
    const late = interrupted(phone, () => takeCare(phone, other.id, 'feed'));

    expect(await errorOf(await takeCareWith(late, pet.id, 'feed', FOOD))).toMatchObject({
      code: 'daily_limit_reached',
    });
    expect(await quantities(kid)).toEqual([{ quantity: 1, version: 1 }]);
    expect([await usage(), await uses()]).toEqual([[DAILY_MAX], []]);
  });

  it('there is none in each of three batches, and one in each read: conflict', async () => {
    const { kid, phone, pet } = await withFood(1);
    const set = (quantity: number) =>
      testEnv.DB.prepare('UPDATE item_stacks SET quantity = ?').bind(quantity).run();
    const { store, guardedBatches } = hookedStore({
      before: () => set(0),
      after: () => set(1),
      once: false,
    });

    const late = await takeCareWith(phoneOn(phone, { store }), pet.id, 'feed', FOOD);

    expect(await errorOf(late)).toMatchObject({ status: 409, code: 'conflict' });
    expect(guardedBatches()).toBe(3);
    expect(await quantities(kid)).toEqual([{ quantity: 1, version: 1 }]);
    expect([await uses(), await usage()]).toEqual([[], []]);
  });
});

describe('the same use, twice', () => {
  it.each(['looked', 'before'] as const)(
    'saved at «%s» of the first: the same answer and one unit, the last one',
    async (moment) => {
      const { phone, kid, pet } = await withFood(1);
      await forgetItemGrants(kid);
      const commandId = newCommandId();
      const send = async (browser: Browser) =>
        answerOf(await takeCareWith(browser, pet.id, 'feed', FOOD, commandId));
      let first: unknown;
      const { store } = hookedStore({
        [moment]: async () => {
          first = await send(phone);
        },
      });

      const second = await send(phoneOn(phone, { store }));

      expect(second.status).toBe(200);
      expect([second, await send(phone)]).toEqual([first, first]);
      expect([(await uses()).length, await usage()]).toEqual([1, [1]]);
    },
  );

  it('with another item, or without it, its commandId is refused', async () => {
    const { phone, pet } = await withFood(2);
    const commandId = newCommandId();
    await takeCareWith(phone, pet.id, 'feed', FOOD, commandId);
    const before = await snapshotExceptRenewal();

    for (const again of [
      await takeCareWith(phone, pet.id, 'feed', 'not-in-the-content', commandId),
      await takeCare(phone, pet.id, 'feed', commandId),
    ]) {
      expect(await errorOf(again)).toEqual(invalid('commandId'));
    }
    expect(await snapshotExceptRenewal()).toEqual(before);
  });
});

it('five uses at once of three units never spend more than there are', async () => {
  const { world, phone } = await signedIn();
  const kid = world.kid.id;
  const pets = await Promise.all(
    Array.from({ length: 5 }, () => seedCarogotchi(kid, { stage: 'baby', food: 2000 })),
  );
  await seedStack(kid, FOOD, 3);

  const answers = await Promise.all(pets.map(({ id }) => takeCareWith(phone, id, 'feed', FOOD)));

  const accepted = answers.filter(({ status }) => status === 200).length;
  expect(accepted).toBeGreaterThan(0);
  expect(accepted).toBeLessThanOrEqual(3);
  expect(await stacksOf(kid)).toMatchObject([{ quantity: 3 - accepted }]);
  expect([(await uses()).length, await usage()]).toEqual([accepted, [accepted]]);
});
