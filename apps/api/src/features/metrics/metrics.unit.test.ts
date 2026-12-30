import { env } from 'cloudflare:workers';
import { beforeEach, expect, it } from 'vitest';
import { EMPTY, seedBaby, seedResting } from '../../../test/support/carogotchis';
import { resetDatabase } from '../../../test/support/database';
import { seedRoles } from '../../../test/support/families';
import { snapshot } from '../../../test/support/inspect';
import {
  during,
  endOf,
  LONG_SICKNESS,
  seedCareOn,
  seedFact,
  seedSickness,
  startOf,
} from '../../../test/support/metrics';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { SqlValue, Store } from '../../store/store';
import { listCarogotchisForMetrics } from '../care/queries';
import { readMetrics } from './metrics';

beforeEach(resetDatabase);

const real = createD1Store(env.DB);

/** The store, with what it was asked and something to do before a query. */
function watched(before: (sql: string) => Promise<unknown> = async () => {}) {
  const asked: { sql: string; params: readonly SqlValue[] }[] = [];
  const store: Store = {
    ...real,
    query: async <Row>(sql: string, params: readonly SqlValue[] = []) => {
      await before(sql);
      asked.push({ sql, params });
      return real.query<Row>(sql, params);
    },
  };
  return { store, asked };
}

it('E02-REQ-131: reads a week with 5 queries, each with its index', async () => {
  const { other } = await seedRoles();
  await seedBaby(other.id, { hatched_at: startOf(1), last_updated_at: startOf(1) });
  await seedCareOn(other, 1, [0, 1, 2]);
  const { store, asked } = watched();
  const before = await snapshot();

  expect(await readMetrics({ store, now: endOf(1) })).toMatchObject({
    week: 1,
    latestClosedWeek: 1,
    okr2: { constantMembers: 1 },
  });

  expect(asked).toHaveLength(5);
  const plans = await Promise.all(
    asked.map(async ({ sql, params }) => {
      const { results } = await env.DB.prepare(`EXPLAIN QUERY PLAN ${sql}`)
        .bind(...params)
        .all<{ detail: string }>();
      return results.map(({ detail }) => detail).join('\n');
    }),
  );
  for (const [index, times] of [
    ['member_retirements_member', 1],
    // The deeds of the week, and the eggs of friendship.
    ['activity_day_type', 2],
    ['carogotchis_member_home', 1],
    ['activity_carogotchi_type', 1],
  ] as const) {
    expect(plans.filter((plan) => plan.includes(`USING INDEX ${index} (`))).toHaveLength(times);
  }
  // By type too: without it, each late week would walk the whole history of every Carogotchi.
  expect(plans.at(-1)).toContain('(carogotchi_id=? AND type=? AND occurred_at<?)');
  expect(await snapshot()).toEqual(before);
});

it('E02-REQ-129: a sickness that is saved while the week is read is seen, and only once', async () => {
  const { other } = await seedRoles();
  const { id } = await seedBaby(other.id, {
    ...EMPTY,
    hatched_at: startOf(1),
    last_updated_at: startOf(1),
  });
  const now = endOf(1);
  const [pet] = await listCarogotchisForMetrics(real, [other.id], now);
  const sickness = pet?.pendingTransitions.find(({ type }) => type === 'carogotchi.became_sick');
  const before = await readMetrics({ store: real, now });
  expect(before).toMatchObject({ counters: { okr2LongSick: { count: 1, carogotchis: 1 } } });

  // Its owner heals it after the Carogotchis are read and before the facts are.
  const { store } = watched(async (sql) => {
    if (!sql.includes('carogotchi_id IN')) return;
    await env.DB.prepare(
      "UPDATE carogotchis SET wellbeing = 'well', food = 7200, last_updated_at = ? WHERE id = ?",
    )
      .bind(now, id)
      .run();
    const at = sickness?.occurredAt as number;
    await seedFact({ type: 'carogotchi.became_sick', at, owner: other, carogotchiId: id });
    await seedFact({ type: 'carogotchi.recovered', at: now, actor: other, carogotchiId: id });
  });

  expect(await readMetrics({ store, now })).toEqual(before);
  expect(await readMetrics({ store: real, now })).toEqual(before);
});

it('E05-REQ-63: counts the eggs of friendship up to the Sunday of the week, or of week 8', async () => {
  const { other, retired } = await seedRoles();
  const hatched = (at: number, origin: 'normal' | 'friendship' = 'friendship', actor = other) =>
    seedFact({ type: 'carogotchi.hatched', origin, at, actor });
  await hatched(startOf(1));
  await hatched(endOf(5) - 1, 'friendship', retired);
  await hatched(endOf(5));
  await hatched(endOf(8) - 1);
  await hatched(endOf(8));
  await hatched(during(2, 0), 'normal');
  await seedFact({ type: 'egg.granted', origin: 'friendship', at: during(2, 0), actor: other });

  const counts = [];
  for (const week of [1, 5, 6, 8, 9, 12]) {
    const answer = await readMetrics({ store: real, now: endOf(12) }, week);
    counts.push(answer.week === null ? null : answer.okr4.friendshipEggsHatched);
  }

  expect(counts).toEqual([1, 2, 3, 4, 4, 4]);
});

it('E05-REQ-58: the sickness of one that rests ends there, and one at rest all week is left out', async () => {
  const { other } = await seedRoles();
  const [start, end] = [startOf(2), endOf(2)];
  const from = start - LONG_SICKNESS;
  const seedSick = async (restedAt: number) => {
    const pet = await seedResting(other.id, restedAt, { hatched_at: from, wellbeing: 'sick' });
    await seedSickness(pet.id, other, from);
    return pet;
  };
  const counter = async () => {
    const answer = await readMetrics({ store: real, now: end }, 2);
    return answer.week === null ? null : answer.counters.okr2LongSick;
  };

  const first = await seedSick(start);
  expect(await counter()).toEqual({ count: 0, carogotchis: 0, alarm: false });
  await seedSick(start + 1);
  expect(await counter()).toEqual({ count: 1, carogotchis: 1, alarm: true });

  // A closed week can change when one comes home (D-E05-63).
  await env.DB.prepare(
    'UPDATE carogotchis SET resting = 0, rested_at = NULL, last_updated_at = ? WHERE id = ?',
  )
    .bind(end, first.id)
    .run();
  expect(await counter()).toEqual({ count: 2, carogotchis: 2, alarm: true });
});
