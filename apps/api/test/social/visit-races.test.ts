/** The table of races of «POST /api/carogotchis/{id}/visit» of CONTRACTS-6.1.md. */
import { beforeEach, describe, expect, it } from 'vitest';
import { DAY, kept, MINUTE, NOW, overtaken, setUp } from '../collection/setup';
import { answerOf } from '../support/admin';
import { success } from '../support/adoption';
import {
  renamePet,
  seedAdult,
  seedBaby,
  seedMany,
  seedReadyEgg,
  seedUsage,
  sendToRest,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { rowById, update } from '../support/inspect';
import { retireMember } from '../support/retirement';
import { LIMITS, usesOf, visit, visited, visitFacts, visitRow, visits } from '../support/social';

beforeEach(resetDatabase);

async function neighbours() {
  const context = await setUp();
  const pet = await seedBaby(context.world.other.id);
  return { ...context, pet, phone: await context.phoneOf('kid') };
}

/** All that a visit may write. */
const written = async () => ({ ...(await kept()), visits: await visits() });

describe('the same visit twice', () => {
  it('E06-REQ-15: overtaken by its twin: 200, one row, one use and one fact', async () => {
    const { world, pet, phone } = await neighbours();
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await visited(phone, pet.id);
      before = await written();
    });

    await visited(slow.phone, pet.id);

    expect(before).toBeDefined();
    expect(await written()).toEqual(before);
    expect(await visits()).toEqual([visitRow(world.kid, pet)]);
    expect(await usesOf(world.kid.id)).toEqual({ visit: 1 });
    expect(await visitFacts()).toHaveLength(1);
  });

  it('E06-REQ-15: ten at once', async () => {
    const { world, pet, phone } = await neighbours();

    const answers = await Promise.all(Array.from({ length: 10 }, () => visit(phone, pet.id)));

    expect(answers.map(({ status }) => status)).toEqual(Array(10).fill(200));
    expect(await visits()).toHaveLength(1);
    expect(await usesOf(world.kid.id)).toEqual({ visit: 1 });
    expect(await visitFacts()).toHaveLength(1);
  });
});

describe('the last place of the day', () => {
  it('E06-REQ-89: visits 20 and 21 at once: 200 and 200, and only one is written down', async () => {
    const { world, pet, phone } = await neighbours();
    const other = await seedBaby(world.otherTutor.id);
    await seedUsage(world.kid.id, LIMITS.visit - 1, NOW, 'visit');

    const answers = await Promise.all([visit(phone, pet.id), visit(phone, other.id)]);

    for (const response of answers) expect((await success(response)).body).toStrictEqual({});
    expect(await usesOf(world.kid.id)).toEqual({ visit: LIMITS.visit });
    expect(await visits()).toHaveLength(1);
    expect(await visitFacts()).toHaveLength(1);
  });

  it('E06-REQ-89: the 21st, overtaken by the 20th, saves nothing', async () => {
    const { world, pet, phone } = await neighbours();
    const other = await seedBaby(world.otherTutor.id);
    await seedUsage(world.kid.id, LIMITS.visit - 1, NOW, 'visit');
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await visited(phone, other.id);
      before = await written();
    });

    await visited(slow.phone, pet.id);

    expect(before).toBeDefined();
    expect(await written()).toEqual(before);
    expect(await visits()).toEqual([visitRow(world.kid, other)]);
    expect(await usesOf(world.kid.id)).toEqual({ visit: LIMITS.visit });
  });

  it('E06-REQ-89: 25 at once from none: 20 exactly', async () => {
    const { world, phoneOf } = await setUp();
    const ids = await seedMany(world.other.id, 25, NOW - DAY, { stage: 'baby' });
    const phone = await phoneOf('kid');

    const answers = await Promise.all(ids.map((id) => visit(phone, id)));

    expect(answers.map(({ status }) => status)).toEqual(Array(25).fill(200));
    expect(await visits()).toHaveLength(LIMITS.visit);
    expect(await usesOf(world.kid.id)).toEqual({ visit: LIMITS.visit });
    expect(await visitFacts()).toHaveLength(LIMITS.visit);
  });
});

describe('with a retirement', () => {
  it('E06-REQ-13: of the owner, before the batch: not_found and nothing saved', async () => {
    const { world, pet, phone, retire } = await neighbours();
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await retire(world.other.id);
      before = await written();
    });

    expect(await answerOf(await visit(slow.phone, pet.id))).toBe('404 not_found');

    expect(before).toBeDefined();
    expect(await written()).toEqual(before);
    expect(await visits()).toEqual([]);
  });

  it('E06-REQ-13: also one that wins in its last attempt, and leaves the Carogotchi alone', async () => {
    const { world, pet, phone, phoneOf } = await neighbours();
    const spare = await seedReadyEgg(world.other.id, { warmth: 0 });
    const own = await phoneOf('other');
    let before: unknown;
    const slow = overtaken(phone, async () => {
      let cares = 0;
      const retiring = overtaken(
        await phoneOf('admin'),
        async () => {
          if (cares === 2) return;
          cares += 1;
          await success(await takeCare(own, spare.id, 'warm'));
        },
        false,
      );
      await success(await retireMember(retiring.phone, world.other.id));
      expect(retiring.guardedBatches()).toBe(3);
      before = await written();
    });

    expect(await answerOf(await visit(slow.phone, pet.id))).toBe('404 not_found');

    expect(before).toBeDefined();
    expect(await written()).toEqual(before);
    expect(await rowById('carogotchis', pet.id)).toEqual(pet);
  });

  it('E06-REQ-11: of the visitor, before the batch: unauthenticated and nothing saved', async () => {
    const { world, pet, phone, retire } = await neighbours();
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await retire(world.kid.id);
      before = await written();
    });

    expect(await answerOf(await visit(slow.phone, pet.id))).toBe('401 unauthenticated');

    expect(before).toBeDefined();
    expect(await written()).toEqual(before);
  });

  it('E06-REQ-13: of the owner, at once: one of the two orders', async () => {
    const { world, pet, phone, phoneOf } = await neighbours();
    const admin = await phoneOf('admin');

    const [visiting, retiring] = await Promise.all([
      visit(phone, pet.id),
      retireMember(admin, world.other.id),
    ]);

    expect(retiring.status).toBe(200);
    expect([200, 404]).toContain(visiting.status);
    expect(await visits()).toHaveLength(visiting.status === 200 ? 1 : 0);
    expect(await visitFacts()).toHaveLength(visiting.status === 200 ? 1 : 0);
  });
});

describe('with a change of the Carogotchi', () => {
  it('E06-REQ-14: it goes to rest before the batch: the visit is written down', async () => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.other.id);
    const pet = await seedAdult(world.other.id);
    const [own, phone] = [await phoneOf('other'), await phoneOf('kid')];
    const slow = overtaken(phone, async () => success(await sendToRest(own, pet.id)));

    await visited(slow.phone, pet.id);

    expect(await visits()).toEqual([visitRow(world.kid, pet)]);
    expect(await rowById('carogotchis', pet.id)).toMatchObject({ resting: 1, version: 2 });
  });

  it('E06-REQ-14: a care or a new name before the batch are both kept, with no other attempt', async () => {
    const { world, pet, phone, phoneOf } = await neighbours();
    const own = await phoneOf('other');
    const slow = overtaken(phone, async () => success(await renamePet(own, pet.id, 'Musgo')));

    await visited(slow.phone, pet.id);

    expect(slow.guardedBatches()).toBe(1);
    expect(await visits()).toEqual([visitRow(world.kid, pet)]);
    expect(await rowById('carogotchis', pet.id)).toMatchObject({ name: 'Musgo', version: 2 });
  });

  it('E06-REQ-14 (PINNED): it changes after the permission: another attempt, with what it is now', async () => {
    const { world, pet, phone } = await neighbours();
    const later = NOW + 3 * MINUTE;
    const slow = overtaken(
      phone,
      async () => undefined,
      true,
      () => update('carogotchis', pet.id, { last_updated_at: later, version: 2 }),
    );

    await visited(slow.phone, pet.id);

    expect(await visits()).toEqual([visitRow(world.kid, pet)]);
    expect(await visitFacts()).toMatchObject([{ occurred_at: later, recorded_at: NOW }]);
    expect(await usesOf(world.kid.id)).toEqual({ visit: 1 });
  });

  it('E06-REQ-13: it goes to rest after the permission: not_found', async () => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.other.id);
    const pet = await seedAdult(world.other.id);
    const [own, phone] = [await phoneOf('other'), await phoneOf('kid')];
    const slow = overtaken(
      phone,
      async () => undefined,
      true,
      async () => success(await sendToRest(own, pet.id)),
    );

    expect(await answerOf(await visit(slow.phone, pet.id))).toBe('404 not_found');

    expect(await visits()).toEqual([]);
    expect(await usesOf(world.kid.id)).toEqual({});
  });
});

it('E06-REQ-15: the Clan day changes meanwhile: it is of the day of the request', async () => {
  const { world, pet, phone, clock } = await neighbours();
  // One millisecond before midnight in Madrid.
  clock.advance(11 * 60 * MINUTE - 1);
  const slow = overtaken(phone, async () => clock.advance(1));

  await visited(slow.phone, pet.id);
  await visited(phone, pet.id);

  expect(await visits()).toEqual([
    visitRow(world.kid, pet, NOW + 11 * 60 * MINUTE - 1),
    visitRow(world.kid, pet, NOW + 11 * 60 * MINUTE),
  ]);
});

it('E06-REQ-15: two Members visit the same one at once', async () => {
  const { world, pet, phone, phoneOf } = await neighbours();
  const tutor = await phoneOf('tutor');

  await Promise.all([visited(phone, pet.id), visited(tutor, pet.id)]);

  expect(await visits()).toHaveLength(2);
  expect(await usesOf(world.kid.id)).toEqual({ visit: 1 });
  expect(await usesOf(world.tutor.id)).toEqual({ visit: 1 });
});

it('E06-REQ-14: if any part of the batch cannot be saved, nothing is', async () => {
  const { pet, phone } = await neighbours();
  const before = await written();
  await testEnv.DB.prepare(
    "CREATE TRIGGER refuse_visits BEFORE INSERT ON activity BEGIN SELECT RAISE(ABORT, 'refused by the test'); END",
  ).run();
  try {
    expect((await visit(phone, pet.id)).status).toBeGreaterThanOrEqual(400);
  } finally {
    await testEnv.DB.prepare('DROP TRIGGER refuse_visits').run();
  }
  expect(await written()).toEqual(before);
});
