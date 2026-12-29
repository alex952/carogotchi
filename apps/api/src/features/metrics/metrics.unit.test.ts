import { env } from 'cloudflare:workers';
import { beforeEach, expect, it } from 'vitest';
import { EMPTY, seedBaby } from '../../../test/support/carogotchis';
import { resetDatabase } from '../../../test/support/database';
import { seedRoles } from '../../../test/support/families';
import { snapshot } from '../../../test/support/inspect';
import { endOf, seedCareOn, seedFact, startOf } from '../../../test/support/metrics';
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

it('E02-REQ-131: reads a week with 4 queries, each with its index', async () => {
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

  expect(asked).toHaveLength(4);
  const plans = await Promise.all(
    asked.map(async ({ sql, params }) => {
      const { results } = await env.DB.prepare(`EXPLAIN QUERY PLAN ${sql}`)
        .bind(...params)
        .all<{ detail: string }>();
      return results.map(({ detail }) => detail).join('\n');
    }),
  );
  for (const index of [
    'member_retirements_member',
    'activity_day_type',
    'carogotchis_member_home',
    'activity_carogotchi_type',
  ]) {
    expect(plans.filter((plan) => plan.includes(`USING INDEX ${index} (`))).toHaveLength(1);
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
