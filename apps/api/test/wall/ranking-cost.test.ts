/** What the ranking costs, and what happens while it is read (CONTRACTS-8.3.md, R398 and R399). */
import { beforeEach, describe, expect, it } from 'vitest';
import { sameBrowser } from '../support/admin';
import { type Browser, newBrowser } from '../support/browser';
import { watched } from '../support/carodex';
import { resetDatabase, TABLES } from '../support/database';
import { testEnv } from '../support/env';
import { rowById, update } from '../support/inspect';
import { seedFamily, seedMember } from '../support/seed';
import { type RankingRead, rankingStore } from '../support/store-hooks';
import { rankingOf, rowsReadBy, seedHistory, seedPlayed } from '../support/wall';
import { DAY } from '../support/world';
import {
  at,
  clanOf,
  dayAfter,
  MON,
  NEXT_MON,
  playedBy,
  SUN,
  THU,
  TUE,
  told,
  WED,
  WEEK,
} from './ranking-setup';

beforeEach(resetDatabase);

const UNO = 'Olivo Uno';
const DOS = 'Olivo Dos';
/** 40 Members in 6 Families. */
const BIG = [7, 7, 7, 7, 6, 6];
/** 20 weeks before that of the examples. */
const LONG_AGO = Array.from({ length: 140 }, (_, index) => dayAfter(MON, -1 - index));

/** The queries about the game: those of the session and of its pass are of every route. */
const aboutTheGame = ({ sql }: { sql: string }) => !/\b(sessions|device_passes)\b/i.test(sql);

/** The answer on that day, and what it asked D1 for. */
async function measuredOn(world: Awaited<ReturnType<typeof clanOf>>, day: string) {
  const { phone, asked } = watched(await world.adminAt(at(day)));
  const read = await rankingOf(phone, { 'x-refresh': 'auto' });
  const game = asked.filter(aboutTheGame);
  let rowsRead = 0;
  for (const query of game) rowsRead += await rowsReadBy(query);
  return { read, game, rowsRead };
}

describe('how many queries (R399)', () => {
  it.each([TUE, SUN, NEXT_MON])(
    'E08-REQ-73: on %s: 2, as many with 3 Members and 10 facts as with 40 and 10 000',
    async (day) => {
      const small = await clanOf(2, 1);
      await seedHistory(small.members, WEEK, 10);
      const few = await measuredOn(small, day);
      await resetDatabase();
      const big = await clanOf(...BIG);
      await seedHistory(big.members, [...WEEK, ...LONG_AGO], 10_000);
      const many = await measuredOn(big, day);

      expect(many.read.families, 'control').toHaveLength(6);
      for (const { game } of [few, many]) {
        expect(game.length, game.map(({ sql }) => sql).join('\n')).toBe(2);
        // D1 takes 100 in each.
        for (const { values } of game) expect(values.length).toBeLessThanOrEqual(12);
      }
    },
  );

  it('E08-REQ-73 (R422): also 2 when nobody can be counted', async () => {
    const world = await clanOf(1, 1);
    for (const { id } of world.members) await update('members', id, { created_at: at(THU) });

    const { read, game } = await measuredOn(world, THU);

    expect(read.families).toEqual([]);
    expect(game).toHaveLength(2);
  });
});

describe('how many rows (R399)', () => {
  it('E08-REQ-73: under 1 000 on a Monday, with 40 Members who have all played every day', async () => {
    const world = await clanOf(...BIG);
    await seedHistory(world.members, WEEK, 280);

    const { read, rowsRead } = await measuredOn(world, NEXT_MON);

    expect(
      read.families.map(({ score }) => score),
      'control',
    ).toEqual(Array(6).fill(100));
    expect(rowsRead).toBeGreaterThan(0);
    expect(rowsRead).toBeLessThan(1000);
  });

  it.each([
    ['nobody has played', SUN, 0],
    ['all have played every day', NEXT_MON, 280],
  ])(
    'E08-REQ-73: when %s, as many after 10 000 older facts as before them',
    async (_, day, count) => {
      const world = await clanOf(...BIG);
      if (count) await seedHistory(world.members, WEEK, count);
      const before = await measuredOn(world, day);

      await seedHistory(world.members, LONG_AGO, 10_000);

      const after = await measuredOn(world, day);
      expect(after.rowsRead).toBe(before.rowsRead);
      expect(after.read.families).toEqual(before.read.families);
      const kept = await testEnv.DB.prepare('SELECT COUNT(*) AS n FROM activity').first<number>(
        'n',
      );
      expect(kept, 'control').toBe(count + 10_000);
    },
  );

  it('E08-REQ-73: nor does it read each deed of a day: one is enough', async () => {
    const world = await clanOf(...BIG);
    await seedHistory(world.members, WEEK, 280);
    const once = await measuredOn(world, NEXT_MON);

    await seedHistory(world.members, WEEK, 2800);

    expect((await measuredOn(world, NEXT_MON)).rowsRead).toBe(once.rowsRead);
  });

  it('E08-REQ-72, E08-REQ-73: each Member and day by `activity_actor_day`, by its three columns', async () => {
    const world = await clanOf(...BIG);
    await seedHistory(world.members, WEEK, 280);
    const { game } = await measuredOn(world, NEXT_MON);
    const ofFacts = game.filter(({ sql }) => /\b(FROM|JOIN)\s+activity\b/i.test(sql));
    expect(ofFacts).toHaveLength(1);
    const [{ sql, values } = { sql: '', values: [] }] = ofFacts;
    expect(sql, 'its columns are named').not.toMatch(/SELECT\s+(\w+\.)?\*/i);

    const { results } = await testEnv.DB.prepare(`EXPLAIN QUERY PLAN ${sql}`)
      .bind(...values)
      .all<{ detail: string }>();

    const steps = results.map(({ detail }) => detail);
    const byIndex = steps.filter((step) => step.includes('activity_actor_day'));
    expect(byIndex, steps.join('\n')).toEqual([
      expect.stringMatching(/^SEARCH .*\(actor_member_id=\? AND clan_day=\? AND type=\?\)/),
    ]);
    expect(steps.filter((step) => /\bactivity\b/.test(step) && !byIndex.includes(step))).toEqual(
      [],
    );
  });
});

it('E08-REQ-72 (R400): there is the index, and nothing where an answer could be kept', async () => {
  const { results } = await testEnv.DB.prepare(
    `SELECT type, name FROM sqlite_master WHERE type IN ('table', 'index', 'view')`,
  ).all<{ type: string; name: string }>();
  expect(results).toContainEqual({ type: 'index', name: 'activity_actor_day' });

  // Every table of the domain is one of those that the tests empty, and `batch_guard`.
  const tables = results.flatMap(({ type, name }) =>
    type !== 'index' && !/^(_cf|sqlite_|d1_)/.test(name) ? [name] : [],
  );
  expect(tables.sort()).toEqual([...TABLES, 'batch_guard'].sort());
});

/* ---------- At the same time as something else (R398) ---------- */

interface Change {
  readonly apply: () => Promise<unknown>;
  readonly undo: () => Promise<unknown>;
}

/** That phone, with those hooks on the two reads of its ranking. */
function hooked(phone: Browser, hooks: Parameters<typeof rankingStore>[0]) {
  const { store, steps } = rankingStore(hooks);
  const { clock, seed } = phone.app;
  return { reader: sameBrowser(phone, { store, clock, seed }), steps };
}

/**
 * Only that read sees the change, whichever of the two is made first: as if the other one had been before
 * it, or after it was undone.
 */
function seenBy(phone: Browser, which: RankingRead, { apply, undo }: Change) {
  let times = 0;
  const { reader } = hooked(phone, {
    around: async (read, ask) => {
      if (read !== which) return ask();
      times += 1;
      await apply();
      try {
        return await ask();
      } finally {
        await undo();
      }
    },
  });
  return { reader, times: () => times };
}

/** The hook has run, and between the two reads: one of each. */
function expectBetween(steps: readonly string[]) {
  expect(steps).toHaveLength(3);
  expect(steps[1], 'after the first read and before the second').toBe('between');
  expect([steps[0], steps[2]].sort()).toEqual(['the played days', 'the roster']);
}

const BOTH = ['the played days', 'the roster'] as const satisfies readonly RankingRead[];

describe('at the same time as something else (R398)', () => {
  /** On a Thursday: «Olivo Uno», of one who has played on two days, and «Olivo Dos», of two. */
  async function reading() {
    const world = await clanOf(1, 2);
    await playedBy(world.families[0], [[MON, TUE]]);
    await playedBy(world.families[1], [[MON, TUE, WED], [MON]]);
    const [, first, second] = world.members;
    if (!first || !second) throw new Error('there are not three Members');
    return { world, first, second, phone: await world.adminAt(at(THU)) };
  }

  const retirementOf = async (id: string): Promise<Change> => {
    const before = await rowById('members', id);
    if (!before) throw new Error('the Member is gone');
    return {
      apply: () => update('members', id, { status: 'retired', pin_salt: null, pin_hmac: null }),
      undo: () =>
        update('members', id, {
          status: 'active',
          pin_salt: before.pin_salt ?? null,
          pin_hmac: before.pin_hmac ?? null,
        }),
    };
  };
  const opposite = ({ apply, undo }: Change): Change => ({ apply: undo, undo: apply });

  it.each(BOTH)(
    'E08-REQ-59: a Member is retired, and only %s know it: it is as after',
    async (which) => {
      const { second, phone } = await reading();
      const { reader, times } = seenBy(phone, which, await retirementOf(second.id));

      expect(told(await rankingOf(reader))).toEqual([
        [DOS, 100, 1],
        [UNO, 65, 2],
      ]);
      expect(times(), 'control').toBe(1);
      // The control: with them, 4 of 6.
      expect(told(await rankingOf(phone))).toEqual([
        [DOS, 65, 1],
        [UNO, 65, 1],
      ]);
    },
  );

  it.each(BOTH)(
    'E08-REQ-59: a Member comes back, and only %s know it: it is as before',
    async (which) => {
      const { second, phone } = await reading();
      const retirement = await retirementOf(second.id);
      await retirement.apply();
      const { reader, times } = seenBy(phone, which, opposite(retirement));

      expect(told(await rankingOf(reader))).toEqual([
        [DOS, 100, 1],
        [UNO, 65, 2],
      ]);
      expect(times(), 'control').toBe(1);
    },
  );

  it.each(BOTH)(
    'E08-REQ-59: the only one of a Family is retired, and only %s know it: it is not there',
    async (which) => {
      const { first, second, phone } = await reading();
      await (await retirementOf(second.id)).apply();
      const { reader } = seenBy(phone, which, await retirementOf(first.id));

      expect(told(await rankingOf(reader))).toEqual([[UNO, 65, 1]]);
    },
  );

  it.each(BOTH)(
    'E08-REQ-59: a Member arrives, and only %s know it: it is as before',
    async (which) => {
      const { world, phone } = await reading();
      const usual = await rankingOf(phone);
      let arrived = '';
      const { reader, times } = seenBy(phone, which, {
        // Of before the week, so that it would show.
        apply: async () => {
          arrived = (await seedMember(world.families[0]?.id as string, { name: 'Nueva' })).id;
        },
        undo: () => testEnv.DB.prepare('DELETE FROM members WHERE id = ?').bind(arrived).run(),
      });

      expect((await rankingOf(reader)).families).toEqual(usual.families);
      expect(times(), 'control').toBe(1);
    },
  );

  it.each(['is retired', 'plays', 'arrives', 'comes back'] as const)(
    'E08-REQ-59: between the two reads somebody %s: it is as before or as after',
    async (what) => {
      const { world, second, phone } = await reading();
      const retirement = await retirementOf(second.id);
      if (what === 'comes back') await retirement.apply();
      const before = told(await rankingOf(phone));
      const { reader, steps } = hooked(phone, {
        between: () =>
          ({
            'is retired': retirement.apply,
            'comes back': retirement.undo,
            plays: () => seedPlayed(second, [TUE, WED]),
            arrives: () => seedMember(world.families[1]?.id as string, { name: 'Nueva' }),
          })[what](),
      });

      const during = told(await rankingOf(reader));

      expectBetween(steps());
      const after = told(await rankingOf(phone));
      expect(after, 'control: it changes the ranking').not.toEqual(before);
      expect([before, after]).toContainEqual(during);
    },
  );

  it('E08-REQ-58, E08-REQ-59 (R428): between the two reads somebody is created that same day, also with a Family of their own: nothing changes until it is read again', async () => {
    const { world, phone } = await reading();
    const usual = await rankingOf(phone);
    const clan = await rowById('families', world.admin.family_id);
    let hers = '';
    const { reader, steps } = hooked(phone, {
      between: async () => {
        hers = (await seedFamily(clan?.clan_id as string, 'Olivo Tres')).id;
        await seedMember(hers, { name: 'Nueva', createdAt: at(THU) });
        await seedMember(world.families[0]?.id as string, { name: 'Nuevo', createdAt: at(THU) });
      },
    });

    expect((await rankingOf(reader)).families).toEqual(usual.families);

    expectBetween(steps());
    // Whoever arrives today adds nothing, and their Family is there with its bar empty (R395, R420).
    const after = await rankingOf(phone);
    expect(after.families.slice(0, 2)).toEqual(usual.families);
    expect(after.families.slice(2)).toEqual([
      { id: hers, name: 'Olivo Tres', own: false, score: 0, position: 2 },
    ]);
  });

  it('E08-REQ-55, E08-REQ-59 (R427): who reads is retired between the two reads: one last answer, without their Family if they were alone in it', async () => {
    const { world, phone } = await reading();
    const { reader, steps } = hooked(phone, {
      between: (await retirementOf(world.admin.id)).apply,
    });

    const last = await rankingOf(reader);

    expectBetween(steps());
    expect(last.memberId).toBe(world.admin.id);
    expect(told(last)).toEqual([[DOS, 65, 1]]);
    expect(last.families.some(({ own }) => own)).toBe(false);
    expect((await phone.get('/api/ranking')).status).toBe(401);
  });

  it('E08-REQ-54, E08-REQ-56: it is all of one `serverNow`, also if midnight comes meanwhile', async () => {
    const { world } = await reading();
    const now = at(THU, 24) - 1;
    const usual = await rankingOf(await world.adminAt(now));
    const late = await world.adminAt(now);
    const { reader, steps } = hooked(late, {
      between: async () => late.app.clock.advance(DAY),
    });

    expect(await rankingOf(reader)).toStrictEqual(usual);
    expectBetween(steps());
    expect(usual.week.finishedDays, 'control').toBe(3);
  });

  it('E08-REQ-55: a phone without a session asks nothing about the game', async () => {
    await reading();
    const { phone, asked } = watched(newBrowser());

    expect((await phone.get('/api/ranking')).status).toBe(401);
    expect(asked.filter(aboutTheGame)).toEqual([]);
  });
});
