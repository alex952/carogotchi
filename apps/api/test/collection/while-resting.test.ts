/** Nothing happens to one that rests: neither time, nor a care, nor a change of stage. */
import { items } from '@caromagotchi/content/data';
import { memberCarogotchisSchema } from '@caromagotchi/contracts/carogotchi';
import { beforeEach, describe, expect, it } from 'vitest';
import { listed, stored, success } from '../support/adoption';
import {
  DAILY_MAX,
  evolve,
  facts,
  hatch,
  listPetsOf,
  renamePet,
  seedAdult,
  seedResting,
  seedUsage,
  sendToRest,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { expectInvalid } from '../support/entry-and-me';
import { testEnv } from '../support/env';
import { forgetItemGrants, seedStack, takeCareWith } from '../support/items';
import { clanOf, endOf, LONG_SICKNESS, readWeek, seedNeglectedPet } from '../support/metrics';
import { createD1Store, listCarogotchisForMetrics } from '../support/seams';
import { expectOk } from '../support/world';
import {
  ALL_RESTING,
  DAY,
  expectRefusal,
  FIVE_THOUSAND,
  kept,
  NOW as L,
  MINUTE,
  setUp,
  stats,
} from './setup';

beforeEach(resetDatabase);

const ACTIONS = ['warm', 'feed', 'clean', 'play', 'sleep', 'wake', 'heal'] as const;
const ITEM = { feed: 'food', play: 'toy', heal: 'medicine' } as const;
const itemFor = (action: keyof typeof ITEM) =>
  String(items.find(({ kind }) => kind === ITEM[action])?.id);

/** One that could do with everything, if it did not rest. */
const NEEDY = { food: 0, hygiene: 1000, happiness: 1000, energy: 3000, wellbeing: 'sick' } as const;

/** The kid, with an adult at home and another that has rested for a day. */
async function resting(seed: Parameters<typeof seedResting>[2] = {}) {
  const context = await setUp();
  const { kid } = context.world;
  await seedAdult(kid.id, { created_at: L - 1000 });
  const pet = await seedResting(kid.id, L, seed);
  context.clock.advance(DAY);
  return { ...context, kid, pet, phone: await context.phoneOf('kid') };
}

describe('its owner cannot do anything with it', () => {
  it.each(ACTIONS)(
    'E05-REQ-06: «%s» is refused with `resting`, and nothing is saved',
    async (action) => {
      const { phone, pet, kid } = await resting(NEEDY);
      await forgetItemGrants(kid.id);

      await expectRefusal(() => takeCare(phone, pet.id, action), 'resting');
    },
  );

  it('E05-REQ-06: «wake» of one that rests asleep, too', async () => {
    const { phone, pet } = await resting({ asleep: 1 });

    await expectRefusal(() => takeCare(phone, pet.id, 'wake'), 'resting');
  });

  it.each([
    ['hatch', hatch],
    ['evolve', evolve],
  ] as const)('E05-REQ-06: «%s» is refused with `resting`, before what it is', async (_, send) => {
    const { phone, pet, kid } = await resting();
    await seedUsage(kid.id, DAILY_MAX, L + DAY);

    await expectRefusal(() => send(phone, pet.id), 'resting');
  });

  it('E05-REQ-06 (D-E05-14): `resting` goes before the limit of the day', async () => {
    const { phone, pet, kid } = await resting(NEEDY);
    await seedUsage(kid.id, DAILY_MAX, L + DAY);

    await expectRefusal(() => takeCare(phone, pet.id, 'feed'), 'resting');
  });
});

describe('an item with it (D-E05-14)', () => {
  it.each(['feed', 'play', 'heal'] as const)(
    'E05-REQ-06: «%s» with a unit is refused with `resting`, and spends none',
    async (action) => {
      const { phone, pet, kid } = await resting(NEEDY);
      await seedStack(kid.id, itemFor(action), 1);
      await seedUsage(kid.id, DAILY_MAX, L + DAY);

      await expectRefusal(() => takeCareWith(phone, pet.id, action, itemFor(action)), 'resting');
    },
  );

  it('E05-REQ-06: an item that is not valid goes first, and then having none of it', async () => {
    const { phone, pet, kid } = await resting(NEEDY);
    await seedStack(kid.id, itemFor('play'), 1);
    const before = await kept();

    for (const itemId of ['nada', itemFor('play')]) {
      await expectInvalid(await takeCareWith(phone, pet.id, 'feed', itemId), ['itemId']);
    }
    await expectRefusal(() => takeCareWith(phone, pet.id, 'feed', itemFor('feed')), 'no_item');

    expect(await kept()).toEqual(before);
  });
});

describe('time does not pass for it', () => {
  it.each([
    ['well', FIVE_THOUSAND, 'well'],
    ['about to be sad', { food: 1442 }, 'well'],
    ['sad for almost a day', { food: 1000, wellbeing: 'sad', sad_since: L - 1439 * MINUTE }, 'sad'],
    ['asleep', { energy: 100, wellbeing: 'sad', sad_since: L, asleep: 1 }, 'sad'],
  ] as const)(
    'E05-REQ-05: one that is %s is read the same days later',
    async (_, seed, wellbeing) => {
      const { clock, phone, kid, pet } = await resting(seed);
      const mine = async () => (await listed(phone)).carogotchis.find(({ id }) => id === pet.id);
      const first = await mine();
      expect(first).toMatchObject({
        stats: stats(pet.food, pet.hygiene, pet.happiness, pet.energy),
        wellbeing,
        asleep: pet.asleep === 1,
        resting: true,
        actions: ALL_RESTING,
      });
      clock.advance(30 * DAY);
      const before = await kept();

      const list = await listed(phone);

      expect(list.serverNow, 'the real one').toBe(L + 31 * DAY);
      expect(list.carogotchis.find(({ id }) => id === pet.id)).toEqual(first);
      const own = await expectOk(await listPetsOf(phone, kid.id), memberCarogotchisSchema);
      const { actions: _actions, ...view } = first as NonNullable<typeof first>;
      expect(own.carogotchis.find(({ id }) => id === pet.id)).toEqual(view);
      expect(await stored(pet.id)).toEqual(pet);
      expect(await kept(), 'reading saves nothing').toEqual(before);
    },
  );

  it('E05-REQ-05: the metrics are given nothing that would have happened to it', async () => {
    const { kid, pet } = await resting(FIVE_THOUSAND);

    const found = await listCarogotchisForMetrics(
      createD1Store(testEnv.DB),
      [kid.id],
      L + 100 * DAY,
    );

    expect(found.find(({ id }) => id === pet.id)?.pendingTransitions).toEqual([]);
    expect(found.find(({ id }) => id !== pet.id)?.pendingTransitions).toHaveLength(2);
  });

  it('E05-REQ-05: nobody counts as sick for long because of the days that it rested', async () => {
    const world = await clanOf(2);
    const owner = world.members[1];
    if (!owner) throw new Error('a Member is needed');
    const week = 2;
    const count = async () => (await readWeek(world, week)).counters.okr2LongSick.count;
    const pet = await seedNeglectedPet(owner.id, endOf(week) - LONG_SICKNESS - DAY);
    expect(await count(), 'control: at home it does').toBe(1);

    await testEnv.DB.prepare(
      "UPDATE carogotchis SET stage = 'adult', resting = 1, rested_at = last_updated_at WHERE id = ?",
    )
      .bind(pet.id)
      .run();

    expect(await count()).toBe(0);
  });
});

describe('renaming it (E05-REQ-79)', () => {
  it('E05-REQ-79: its owner can, and only the name and `version` change', async () => {
    const { phone, pet } = await resting(FIVE_THOUSAND);

    const { body } = await success(await renamePet(phone, pet.id, 'Musgo'));

    expect(body.carogotchi).toMatchObject({
      name: 'Musgo',
      resting: true,
      stats: stats(5000, 5000, 5000, 5000),
      version: 2,
    });
    expect(await stored(pet.id)).toEqual({ ...pet, name: 'Musgo', version: 2 });
    expect(await facts()).toEqual([]);
  });

  it('E05-REQ-79: after `rest`, days later, its instants are those of the rest', async () => {
    const { world, clock, phoneOf } = await setUp();
    await seedAdult(world.kid.id);
    const pet = await seedAdult(world.kid.id, FIVE_THOUSAND);
    clock.advance(600 * MINUTE + 30_000);
    const phone = await phoneOf('kid');
    await success(await sendToRest(phone, pet.id));
    const rested = await stored(pet.id);
    clock.advance(4 * DAY);

    await success(await renamePet(phone, pet.id, 'Musgo'));

    expect(await stored(pet.id)).toEqual({ ...rested, name: 'Musgo', version: 3 });
  });
});
