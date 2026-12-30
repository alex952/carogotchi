/** `okr4`: the eggs of friendship that have hatched, up to week 8 (E05-REQ-63, CONTRACTS-5.3.md). */
import { species } from '@caromagotchi/content/data';
import { beforeEach, describe, expect, it } from 'vitest';
import { success } from '../support/adoption';
import { hatch, seedReadyEgg } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { update } from '../support/inspect';
import {
  answered,
  clanOf,
  during,
  endOf,
  type FactSeed,
  type MetricsClan,
  phoneAt,
  readMetrics,
  readWeek,
  seedFact,
  startOf,
} from '../support/metrics';
import { clanDay } from '../support/seams';
import { seedRetirement } from '../support/seed';

beforeEach(resetDatabase);

const SECOND = 1000;

async function setUp() {
  const world = await clanOf(2, 1);
  const [, actor, stranger] = world.members;
  if (!actor || !stranger) throw new Error('three Members are needed');
  const hatchedAt = (at: number, seed: Partial<FactSeed> = {}) =>
    seedFact({ type: 'carogotchi.hatched', origin: 'friendship', at, actor, ...seed });
  return { world, actor, stranger, hatchedAt };
}

const eggs = async (world: MetricsClan, week: number, at?: number) =>
  (await readWeek(world, week, at)).okr4.friendshipEggsHatched;

describe('which weeks', () => {
  it('E05-REQ-63: each one has those up to its Sunday, and from week 8 on they stop', async () => {
    const { world, hatchedAt } = await setUp();
    // Before the game opened: there is no lower limit.
    await hatchedAt(startOf(1) - 5 * SECOND);
    await hatchedAt(during(1, 0));
    await hatchedAt(during(3, 4));
    await hatchedAt(during(5, 2));
    await hatchedAt(during(5, 6));
    await hatchedAt(during(8, 1));
    await hatchedAt(during(9, 3));
    await hatchedAt(during(12, 0));
    const read = during(14, 0);

    const found = [];
    for (const week of [1, 2, 3, 4, 5, 7, 8, 9, 10, 13]) {
      found.push([week, await eggs(world, week, read)]);
    }

    expect(found).toEqual([
      [1, 2],
      [2, 2],
      [3, 3],
      [4, 3],
      [5, 5],
      [7, 5],
      [8, 6],
      [9, 6],
      [10, 6],
      [13, 6],
    ]);
  });

  it.each([1, 5, 8])(
    'E05-REQ-63: the last second of the Sunday of week %i is in it',
    async (week) => {
      const { world, hatchedAt } = await setUp();
      await hatchedAt(endOf(week) - SECOND);
      await hatchedAt(endOf(week));

      expect(await eggs(world, week)).toBe(1);
      expect(await eggs(world, week + 1)).toBe(week === 8 ? 1 : 2);
    },
  );

  it('E05-REQ-63: counts the day on which it hatched, and not when that was saved', async () => {
    const { world, hatchedAt } = await setUp();
    await hatchedAt(during(8, 6), { recordedAt: during(9, 1) });

    expect(await eggs(world, 8, during(10, 0))).toBe(1);
  });

  it('E05-REQ-63: without a closed week the answer is as before', async () => {
    const { world, hatchedAt } = await setUp();
    await hatchedAt(during(1, 0));

    const admin = await world.adminAt(during(1, 3));

    expect(await answered(await readMetrics(admin))).toStrictEqual({
      week: null,
      latestClosedWeek: null,
    });
  });
});

describe('which facts', () => {
  it('E05-REQ-63: only hatchings, and only those of friendship', async () => {
    const { world, actor, hatchedAt } = await setUp();
    const at = during(2, 2);
    await hatchedAt(at);
    await hatchedAt(at, { origin: 'normal' });
    await hatchedAt(at, { origin: undefined });
    for (const type of ['egg.granted', 'carogotchi.adopted', 'carogotchi.evolved']) {
      await seedFact({ type, origin: 'friendship', at, actor });
    }

    expect(await eggs(world, 2)).toBe(1);
  });

  it('E05-REQ-63: of everybody: of each Family, and of whoever has been retired', async () => {
    const { world, actor, stranger, hatchedAt } = await setUp();
    await hatchedAt(during(1, 1));
    await hatchedAt(during(1, 1), { actor: stranger });
    await hatchedAt(during(1, 2), { actor: world.admin });
    await seedRetirement(actor.id, during(1, 3));
    await update('members', actor.id, { status: 'retired', pin_salt: null, pin_hmac: null });

    expect(await eggs(world, 1)).toBe(3);
    expect(await eggs(world, 6)).toBe(3);
  });

  it('E05-REQ-63: however many there are', async () => {
    const { world, actor } = await setUp();
    const at = during(1, 1);
    await testEnv.DB.prepare(
      `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 1201)
       INSERT INTO activity (seq, id, type, actor_member_id, actor_family_id, owner_member_id,
         owner_family_id, origin, clan_day, occurred_at, recorded_at, payload)
       SELECT i, 'invented-' || i, 'carogotchi.hatched', ?1, ?2, ?1, ?2, 'friendship', ?3, ?4, ?4,
         '{}' FROM n`,
    )
      .bind(actor.id, actor.family_id, clanDay(at), at)
      .run();

    expect(await eggs(world, 1)).toBe(1201);
  });

  it('E05-REQ-62, E05-REQ-63: those that hatch through the API, and no other figure moves', async () => {
    const { world, actor } = await setUp();
    const before = await readWeek(world, 4);
    const phone = await phoneAt(during(4, 2), actor, world.codeId);
    for (const { id } of species) {
      const egg = await seedReadyEgg(actor.id, { species_id: id });
      await success(await hatch(phone, egg.id));
    }

    const after = await readWeek(world, 4);

    const ofFriendship = species.filter(({ origin }) => origin === 'friendship').length;
    expect(ofFriendship).toBeGreaterThan(0);
    expect(after.okr4).toEqual({ friendshipEggsHatched: ofFriendship });
    expect(after).toEqual({
      ...before,
      okr4: after.okr4,
      counters: {
        ...before.counters,
        okr2LongSick: { ...before.counters.okr2LongSick, carogotchis: species.length },
      },
    });
  });
});
