/** Which Species of friendship each of the two owners gets (R208 to R210 of CONTRACTS-7.2.md). */
import { species } from '@caromagotchi/content/data';
import { nextSeed } from '@caromagotchi/rules/pick';
import { beforeEach, describe, expect, it } from 'vitest';
import { NOW, overtaken } from '../collection/setup';
import { sameBrowser } from '../support/admin';
import type { Browser } from '../support/browser';
import {
  type CarogotchiSeed,
  claimEgg,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedPendingEgg,
  seedResting,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import {
  dated,
  FRIENDSHIP_SPECIES,
  friendshipEggsOf,
  friendshipSpecies,
  neighbours,
  seedFriendship,
  sendDate,
} from '../support/friendship';
import { rows, update } from '../support/inspect';

beforeEach(resetDatabase);

const SEEDS = [0, 1, 2, 7, 4_294_967_295];
const NORMAL = species.filter(({ origin }) => origin === 'normal').map(({ id }) => id);

/** Of each owner, with that seed: the one that they would get if they had none. */
const seedFor = { actor: (seed: number) => seed, other: nextSeed } as const;
const OWNERS = ['actor', 'other'] as const;
type Owner = (typeof OWNERS)[number];

async function atMilestone(own: CarogotchiSeed = {}, visited: CarogotchiSeed = {}) {
  const context = await neighbours(own, visited);
  await seedFriendship(context.mine, context.pet, 19);
  const { kid, other } = context.world;
  return { ...context, ids: { actor: kid.id, other: other.id } };
}

/** The Species of the new egg of each of them. */
async function drawn(
  { mine, pet, ids }: Awaited<ReturnType<typeof atMilestone>>,
  phone: Browser,
  seed: number,
) {
  phone.app.seed.value = seed;
  const { granted } = await dated(await sendDate(phone, pet.id, mine.id));
  const speciesOf = async (owner: Owner) =>
    (await friendshipEggsOf(ids[owner])).map((row) => row.content_id);
  const found = { actor: await speciesOf('actor'), other: await speciesOf('other') };
  expect(granted.map((one) => (one as { speciesId?: string }).speciesId)).toEqual(found.actor);
  expect([found.actor.length, found.other.length]).toEqual([1, 1]);
  return { actor: found.actor[0], other: found.other[0] };
}

it('control: there are two of friendship, so that one can be told from the other', () => {
  expect(FRIENDSHIP_SPECIES).toHaveLength(2);
});

it.each(SEEDS)(
  'E07-REQ-40 (R209, R210): the seed %i for whoever has the date and the next one for the other',
  async (seed) => {
    const context = await atMilestone();

    const found = await drawn(context, context.phone, seed);

    expect(found).toEqual({
      actor: friendshipSpecies(seed),
      other: friendshipSpecies(nextSeed(seed)),
    });
    expect(found.actor).not.toBe(found.other);
  },
);

/** Every way of having one (R208). */
const WAYS: readonly [string, (memberId: string, speciesId: string) => Promise<unknown>][] = [
  ['an adult at home', (id, species_id) => seedAdult(id, { species_id })],
  ['a baby that has just hatched', (id, species_id) => seedBaby(id, { species_id })],
  ['a baby that is sick', (id, species_id) => seedBaby(id, { species_id, wellbeing: 'sick' })],
  ['one that rests', (id, species_id) => seedResting(id, NOW, { species_id })],
  ['an egg at home', (id, species_id) => seedCarogotchi(id, { species_id })],
  ...['friendship', 'streak', 'evolve'].map(
    (reason) =>
      [
        `an egg that waits, won by \`${reason}\``,
        (id: string, content_id: string) => seedPendingEgg(id, { content_id, reason }),
      ] as [string, (memberId: string, speciesId: string) => Promise<unknown>],
  ),
];

describe('a Species that they have already does not come again while another is left', () => {
  it.each(OWNERS.flatMap((owner) => WAYS.map(([what, give]) => [owner, what, give] as const)))(
    'E07-REQ-39 (R208): the %s has %s',
    async (owner, _, give) => {
      for (const seed of [0, 1]) {
        await resetDatabase();
        const context = await atMilestone();
        // The one that the seed would give.
        const has = friendshipSpecies(seedFor[owner](seed));
        await give(context.ids[owner], has);

        const found = await drawn(context, context.phone, seed);

        const held = (one: Owner) => (one === owner ? [has] : []);
        expect(found, `seed ${seed}`).toEqual({
          actor: friendshipSpecies(seed, held('actor')),
          other: friendshipSpecies(nextSeed(seed), held('other')),
        });
        expect(found[owner]).not.toBe(has);
      }
    },
  );

  it('E07-REQ-39 (R208): the two that are on the date count too', async () => {
    for (const seed of [0, 1]) {
      await resetDatabase();
      const [first, second] = [friendshipSpecies(seed), friendshipSpecies(nextSeed(seed))];
      const context = await atMilestone({ species_id: first }, { species_id: second });

      expect(await drawn(context, context.phone, seed)).toEqual({ actor: second, other: first });
    }
  });

  it('E07-REQ-39 (R210): with one left it is that one, whatever the seed', async () => {
    for (const seed of SEEDS) {
      for (const has of FRIENDSHIP_SPECIES) {
        await resetDatabase();
        const context = await atMilestone();
        for (const id of Object.values(context.ids)) await seedAdult(id, { species_id: has });

        const left = FRIENDSHIP_SPECIES.find((id) => id !== has);
        const found = await drawn(context, context.phone, seed);
        expect(found, `seed ${seed}`).toEqual({ actor: left, other: left });
      }
    }
  });
});

describe('with all of them, any of them', () => {
  it.each(SEEDS)(
    'E07-REQ-39 (R208): both have both, in different ways: as with none (seed %i)',
    async (seed) => {
      const context = await atMilestone();
      const [one, two] = FRIENDSHIP_SPECIES as [string, string];
      await seedResting(context.ids.actor, NOW, { species_id: one });
      await seedPendingEgg(context.ids.actor, { content_id: two });
      await seedCarogotchi(context.ids.other, { species_id: one });
      await seedAdult(context.ids.other, { species_id: two });

      expect(await drawn(context, context.phone, seed)).toEqual({
        actor: friendshipSpecies(seed),
        other: friendshipSpecies(nextSeed(seed)),
      });
    },
  );

  it('E07-REQ-39 (R208): one of them has both and the other none: each by themselves', async () => {
    for (const owner of OWNERS) {
      await resetDatabase();
      const context = await atMilestone();
      for (const species_id of FRIENDSHIP_SPECIES) {
        await seedAdult(context.ids[owner], { species_id });
      }
      const found = await drawn(context, context.phone, 7);
      expect(found, owner).toEqual({
        actor: friendshipSpecies(7),
        other: friendshipSpecies(nextSeed(7)),
      });
    }
  });
});

describe('what does not count', () => {
  /** Only one of the two: if both of them counted, it would be as with none (R208). */
  const EACH = [0, 1].flatMap((seed) => FRIENDSHIP_SPECIES.map((one) => [one, seed] as const));

  it.each(EACH)(
    'E07-REQ-39 (R208): a `%s` of others, of either Family (seed %i)',
    async (speciesId, seed) => {
      const context = await atMilestone();
      const { world } = context;
      for (const { id } of [world.tutor, world.admin, world.otherTutor]) {
        await seedAdult(id, { species_id: speciesId });
        await seedPendingEgg(id, { content_id: speciesId });
      }

      expect(await drawn(context, context.phone, seed)).toEqual({
        actor: friendshipSpecies(seed),
        other: friendshipSpecies(nextSeed(seed)),
      });
    },
  );

  it('E07-REQ-39 (R208): what each other has: the one that the other is about to get', async () => {
    for (const seed of [0, 1]) {
      await resetDatabase();
      const context = await atMilestone();
      const [first, second] = [friendshipSpecies(seed), friendshipSpecies(nextSeed(seed))];
      await seedAdult(context.ids.actor, { species_id: second });
      await seedPendingEgg(context.ids.other, { content_id: first });

      expect(await drawn(context, context.phone, seed)).toEqual({ actor: first, other: second });
    }
  });

  it.each(EACH)(
    'E07-REQ-39 (R208): a grant of `%s` that was delivered, by itself, nor any of another origin (seed %i)',
    async (speciesId, seed) => {
      const context = await atMilestone();
      for (const id of Object.values(context.ids)) {
        const grant = await seedPendingEgg(id, { content_id: speciesId });
        await update('grants', grant.id, { status: 'delivered', delivered_at: NOW, version: 2 });
        for (const species_id of NORMAL) await seedResting(id, NOW, { species_id });
      }

      expect(await drawn(context, context.phone, seed)).toEqual({
        actor: friendshipSpecies(seed),
        other: friendshipSpecies(nextSeed(seed)),
      });
    },
  );
});

it('E07-REQ-40 (R209): the seed of the request is taken once, and is the same in the three attempts', async () => {
  const context = await atMilestone();
  const { mine, pet, phone, ids } = context;
  let taken = 0;
  let version = 1;
  const slow = overtaken(
    phone,
    async () => {
      if (version === 3) return;
      version += 1;
      await update('carogotchis', pet.id, { version });
    },
    false,
  );
  // Another one each time that it is asked for: 1, 2, 3.
  const seed = Object.assign(Object.create(Object.getPrototypeOf(phone.app.seed)), {
    value: 0,
    next: () => {
      taken += 1;
      return taken;
    },
  }) as typeof phone.app.seed;
  const { clock } = phone.app;

  await dated(
    await sendDate(sameBrowser(phone, { store: slow.store, clock, seed }), pet.id, mine.id),
  );

  expect(slow.guardedBatches()).toBe(3);
  expect(taken).toBe(1);
  expect(await friendshipEggsOf(ids.actor)).toMatchObject([{ content_id: friendshipSpecies(1) }]);
  expect(await friendshipEggsOf(ids.other)).toMatchObject([
    { content_id: friendshipSpecies(nextSeed(1)) },
  ]);
});

it('E07-REQ-39 (R210): it is fixed as it is granted, and never drawn again', async () => {
  const context = await atMilestone();
  const { phone, ids } = context;
  const { actor } = await drawn(context, phone, 0);
  // Now they have it already: what waits is still that one.
  await seedAdult(ids.actor, { species_id: String(actor) });
  phone.app.seed.value = 1;
  const [egg] = await friendshipEggsOf(ids.actor);

  const { carogotchi } = (await (await claimEgg(phone, String(egg?.id))).json()) as {
    carogotchi: { speciesId: string };
  };

  expect(carogotchi.speciesId).toBe(actor);
  expect((await rows('grants')).find(({ id }) => id === egg?.id)?.content_id).toBe(actor);
  expect(await testEnv.DB.prepare('SELECT COUNT(*) AS n FROM friendships').first('n')).toBe(1);
});
