/** `newSpecies` in the answer of `hatch`, and the origin that its fact keeps (CONTRACTS-5.3.md). */
import { species } from '@caromagotchi/content/data';
import { beforeEach, describe, expect, it } from 'vitest';
import { success } from '../support/adoption';
import type { Browser } from '../support/browser';
import { speciesAt } from '../support/carodex';
import {
  claimEgg,
  evolve,
  facts,
  hatch,
  newCommandId,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
  seedPendingEgg,
  seedReadyEgg,
  seedResting,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { NOW, overtaken, recorded, setUp, tableOf } from './setup';

beforeEach(resetDatabase);

/** What the batch of `hatch` had before this story, with its items already won. */
const GUARDS = ['memberActive', 'versionIs', 'usageBelow'];
const STATEMENTS = ['carogotchis', 'daily_usage', 'command_receipts'];

/** The kid with an egg about to hatch, of the first Species. */
async function ready() {
  const context = await setUp();
  const { kid } = context.world;
  const egg = await seedReadyEgg(kid.id);
  return { ...context, kid, egg, phone: await context.phoneOf('kid') };
}

const born = async (phone: Browser, id: string, commandId = newCommandId(), name = 'Brote') =>
  (await success(await hatch(phone, id, name, commandId))).body;

describe('it is new', () => {
  it('E05-REQ-56: the first Carogotchi of a Member', async () => {
    const { phone, egg } = await ready();

    const body = await born(phone, egg.id);

    expect(body.newSpecies).toBe(true);
    expect(Object.keys(body).sort()).toEqual(['carogotchi', 'granted', 'newSpecies', 'serverNow']);
  });

  it('E05-REQ-56: with another egg of it at home, and one that waits', async () => {
    const { phone, kid, egg } = await ready();
    await seedCarogotchi(kid.id);
    await seedPendingEgg(kid.id);

    expect((await born(phone, egg.id)).newSpecies).toBe(true);
  });

  it('E05-REQ-56: with others of other Species', async () => {
    const { phone, kid, egg } = await ready();
    await seedAdult(kid.id, { species_id: speciesAt(1) });
    await seedResting(kid.id, NOW, { species_id: speciesAt(2) });

    expect((await born(phone, egg.id)).newSpecies).toBe(true);
  });

  it('E05-REQ-56: though others have it, of the same Family too', async () => {
    const { phone, world, egg } = await ready();
    for (const { id } of [world.tutor, world.admin, world.other]) await seedAdult(id);

    expect((await born(phone, egg.id)).newSpecies).toBe(true);
  });
});

describe('it is not', () => {
  it.each([
    ['a baby', seedBaby],
    ['an adult', seedAdult],
    ['one that rests', (id: string) => seedResting(id)],
  ])('E05-REQ-56: with %s of it', async (_, seed) => {
    const { phone, kid, egg } = await ready();
    await seed(kid.id);

    expect((await born(phone, egg.id)).newSpecies).toBe(false);
  });

  it('E05-REQ-56: the second of two, one after the other', async () => {
    const { phone, kid, egg } = await ready();
    const second = await seedReadyEgg(kid.id);

    expect((await born(phone, egg.id)).newSpecies).toBe(true);
    expect((await born(phone, second.id)).newSpecies).toBe(false);
  });
});

describe('two at once', () => {
  it('E05-REQ-56: both hatch, and one at least is new', async () => {
    const { phone, kid, egg } = await ready();
    const second = await seedReadyEgg(kid.id);

    const found = await Promise.all([born(phone, egg.id), born(phone, second.id)]);

    for (const { newSpecies } of found) expect(typeof newSpecies).toBe('boolean');
    expect(found.map(({ newSpecies }) => newSpecies)).toContain(true);
    expect(found.map(({ carogotchi }) => carogotchi)).toMatchObject([
      { stage: 'baby' },
      { stage: 'baby' },
    ]);
  });

  it('E05-REQ-56: what counts is what there was when it was read', async () => {
    const { phone, kid, egg } = await ready();
    const quick = await seedReadyEgg(kid.id);
    let first: unknown;
    const slow = overtaken(phone, async () => {
      first = (await born(phone, quick.id)).newSpecies;
    });

    expect((await born(slow.phone, egg.id)).newSpecies).toBe(true);
    expect(first).toBe(true);
    expect(slow.guardedBatches(), 'it is not tried again').toBe(1);
  });
});

describe('the same commandId', () => {
  it('E05-REQ-56: has the answer saved, also once another has hatched', async () => {
    const { phone, kid, egg } = await ready();
    const [commandId, another] = [newCommandId(), newCommandId()];
    const first = await born(phone, egg.id, commandId);
    const second = await seedReadyEgg(kid.id);
    const later = await born(phone, second.id, another);
    expect([first.newSpecies, later.newSpecies]).toEqual([true, false]);

    expect(await born(phone, egg.id, commandId)).toEqual(first);
    expect(await born(phone, second.id, another)).toEqual(later);
  });

  it('E05-REQ-56: with a receipt older than this story, says nothing of it', async () => {
    const { phone, egg } = await ready();
    const commandId = newCommandId();
    const { newSpecies: _, ...older } = await born(phone, egg.id, commandId);
    await testEnv.DB.prepare('UPDATE command_receipts SET response = ? WHERE command_id = ?')
      .bind(JSON.stringify(older), commandId)
      .run();

    expect(await born(phone, egg.id, commandId)).toStrictEqual(older);
  });
});

it('E05-REQ-56: no other command says it', async () => {
  const { phone, kid } = await ready();
  const waits = await seedPendingEgg(kid.id);
  const [baby, grown] = [
    await seedBaby(kid.id, { food: 2000, species_id: speciesAt(1) }),
    await seedGrownBaby(kid.id, { species_id: speciesAt(2), resting: 0 }),
  ];
  for (const response of [await takeCare(phone, baby.id, 'feed'), await evolve(phone, grown.id)]) {
    expect((await success(response)).body).not.toHaveProperty('newSpecies');
  }
  await testEnv.DB.prepare('UPDATE carogotchis SET resting = 1, rested_at = ? WHERE id = ?')
    .bind(NOW, grown.id)
    .run();
  expect((await success(await claimEgg(phone, waits.id), 201)).body).not.toHaveProperty(
    'newSpecies',
  );
});

describe('the batch', () => {
  it('E05-REQ-56: is the one of before, whether it is new or not', async () => {
    const { phone, kid, egg } = await ready();
    const second = await seedReadyEgg(kid.id);
    const seen = recorded(phone);

    await born(seen.phone, egg.id);
    await born(seen.phone, second.id);

    expect(seen.batches).toHaveLength(2);
    for (const { guards, statements } of seen.batches) {
      expect(guards.map(({ name }) => name)).toEqual(GUARDS);
      expect(statements.map(tableOf)).toEqual(STATEMENTS);
    }
    expect((await facts()).map((fact) => (fact as { type?: unknown }).type)).toEqual([
      'carogotchi.hatched',
      'carogotchi.hatched',
    ]);
  });
});

it.each(species.map(({ id, origin }) => [id, origin]))(
  'E05-REQ-62: the fact of `%s` has the origin «%s» of its Species',
  async (speciesId, origin) => {
    const { world, phoneOf } = await setUp();
    const egg = await seedReadyEgg(world.kid.id, { species_id: speciesId });

    await born(await phoneOf('kid'), egg.id);

    expect(await facts()).toMatchObject([
      { type: 'carogotchi.hatched', carogotchi_id: egg.id, origin, payload: { speciesId } },
    ]);
  },
);

/** Both origins are in the content: without one of friendship the test above would not say enough. */
it('E05-REQ-62: control: there are Species of both origins', () => {
  expect(new Set(species.map(({ origin }) => origin))).toEqual(new Set(['normal', 'friendship']));
});
