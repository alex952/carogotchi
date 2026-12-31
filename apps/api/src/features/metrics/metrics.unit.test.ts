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
import { okr3CrossFamily } from './queries';
import { weekOf } from './weeks';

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

it('E02-REQ-131: reads a week with 7 queries, each with its index', async () => {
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

  expect(asked).toHaveLength(7);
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
    // The deeds of the week, what was done for other Families and the eggs of friendship, granted and hatched.
    ['activity_day_type', 4],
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

it('R231, R232: counts the eggs granted by a friendship up to the week, or week 8, by pair of Families', async () => {
  const { kid, other, retired } = await seedRoles();
  const granted = (at: number, actor = kid, owner = other, origin?: 'normal') =>
    seedFact({ type: 'egg.granted', origin: origin ?? 'friendship', at, actor, owner });
  await granted(startOf(1) - 1);
  await granted(endOf(2) - 1, other, kid);
  await granted(endOf(2), retired, kid);
  await granted(during(5, 0), kid, retired);
  await granted(endOf(8) - 1);
  await granted(during(8, 0), other, kid);
  await granted(endOf(8));
  await granted(during(1, 0), kid, other, 'normal');
  const hatched = { type: 'carogotchi.hatched', origin: 'friendship' } as const;
  await seedFact({ ...hatched, at: during(1, 0), actor: kid, owner: other });

  const found = [];
  for (const week of [1, 2, 3, 5, 8, 12]) {
    const answer = await readMetrics({ store: real, now: endOf(12) }, week);
    found.push(answer.week === null ? null : answer.counters.okr4TopFamilyPair);
  }

  expect(found).toEqual([
    { topCount: 1, total: 1, alarm: false },
    { topCount: 2, total: 2, alarm: false },
    { topCount: 3, total: 3, alarm: false },
    { topCount: 4, total: 4, alarm: false },
    { topCount: 6, total: 6, alarm: true },
    { topCount: 6, total: 6, alarm: true },
  ]);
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

it('E06-REQ-50, 51, E07-REQ-20: counts the helps, gifts and dates between Families of the week, by author', async () => {
  const { kid, tutor, other, retired } = await seedRoles();
  const done = (type: string, at: number, actor: typeof kid, owner: typeof kid) =>
    seedFact({ type, at, actor, owner });
  const monday = startOf(2);
  await done('interaction.help', monday, kid, other);
  await done('interaction.gift', during(2, 3), kid, other);
  await done('interaction.date', endOf(2) - 1, kid, other);
  await done('interaction.help', during(2, 1), other, kid);
  // Whoever is retired by now also did it.
  await done('interaction.help', during(2, 1), retired, kid);
  for (const type of ['interaction.emote', 'visit.made', 'care.performed', 'friendship.level_up']) {
    await done(type, during(2, 2), kid, other);
  }
  await done('interaction.help', during(2, 2), kid, tutor);
  await done('interaction.date', during(2, 2), kid, tutor);
  await done('interaction.help', monday - 1, kid, other);
  await done('interaction.help', endOf(2), kid, other);

  const found = await okr3CrossFamily(real, weekOf(2));
  const answer = await readMetrics({ store: real, now: endOf(2) }, 2);

  expect(new Map(found.map(({ memberId, interactions }) => [memberId, interactions]))).toEqual(
    new Map([
      [kid.id, 3],
      [other.id, 1],
      [retired.id, 1],
    ]),
  );
  expect(answer).toMatchObject({
    okr3: { crossFamilyInteractions: 5 },
    counters: { okr3TopMember: { topCount: 3, total: 5, alarm: true } },
  });
  if (answer.week === null) throw new Error('no closed week');
  expect(answer.okr3.members).toBe(answer.okr2.members);
});
