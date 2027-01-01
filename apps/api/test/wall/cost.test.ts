/** «What it costs» of CONTRACTS-8.1.md (R289, R290). */
import { WALL_FACT_TYPES, type WallScope } from '@caromagotchi/contracts/wall';
import { beforeEach, describe, expect, it } from 'vitest';
import { newBrowser } from '../support/browser';
import { watched } from '../support/carodex';
import { seedBaby } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { MINUTE, seedNeglectedPet } from '../support/metrics';
import { seedClan, seedFamily, seedFamilyCode, seedMember } from '../support/seed';
import { seedSick } from '../support/social';
import { cursorAt, seedWallFact, wallOf } from '../support/wall';
import { withSession } from '../support/world';
import { idsOf, NOW, SCOPES, SECOND, SICK, sickIdOf } from './setup';

beforeEach(resetDatabase);

type Asked = ReturnType<typeof watched>['asked'];

/** A Clan of that size: every Member has one that is sick, saved in half of them, and one that is not. */
async function clanOf(size: { members: number; families: number; facts: number }) {
  const clan = await seedClan();
  const families = [];
  for (let index = 0; index < size.families; index += 1) {
    families.push(await seedFamily(clan.id, `Olivo ${index}`));
  }
  const members = [];
  const pets = [];
  for (let index = 0; index < size.members; index += 1) {
    const family = families[index % families.length] as (typeof families)[number];
    const member = await seedMember(family.id, { name: `Inventado ${index}` });
    members.push(member);
    pets.push(await seedBaby(member.id));
    const at = NOW - (index + 1) * MINUTE;
    if (index % 2) await seedNeglectedPet(member.id, at);
    else await seedWallFact(SICK, { owner: member, pet: await seedSick(member.id), at });
  }
  for (let index = 0; index < size.facts; index += 1) {
    const type = WALL_FACT_TYPES[
      index % WALL_FACT_TYPES.length
    ] as (typeof WALL_FACT_TYPES)[number];
    const place = (index * 7) % members.length;
    await seedWallFact(type, {
      actor: members[(index * 3 + 1) % members.length],
      owner: members[place],
      pet: pets[place],
      ...(type === 'interaction.date' && { other: pets[(index * 3 + 1) % members.length] }),
      at: NOW - index * SECOND,
    });
  }
  const code = await seedFamilyCode(families[0]?.id as string, '1111111111');
  const phone = newBrowser();
  const reader = members[0] as (typeof members)[number];
  await withSession(phone, reader, code.id);
  return { ...watched(phone), reader };
}

const SMALL = { members: 3, families: 2, facts: 10 };
const BIG = { members: 40, families: 5, facts: 500 };

/** Those of the game: the ones of the session are of every request. */
const ofGame = (asked: Asked) =>
  asked.filter(({ sql }) => !/\b(sessions|device_passes)\b/i.test(sql));

/** The queries of the game that one read makes. */
async function askedBy(
  { phone, asked }: Awaited<ReturnType<typeof clanOf>>,
  query: { scope: WallScope; cursor?: string },
) {
  asked.length = 0;
  const read = await wallOf(phone, query, { 'x-refresh': 'auto' });
  return { read, game: ofGame([...asked]) };
}

const AT_MOST = { clan: 5, family: 7 } as const;

describe('how many queries (R289)', () => {
  it.each(SCOPES)(
    'E08-REQ-15 (AD-116): %s: as many with 40 Members and 500 facts as with 3 and 10',
    async (scope) => {
      const counts = [];
      for (const size of [SMALL, BIG]) {
        await resetDatabase();
        const clan = await clanOf(size);
        const { read, game } = await askedBy(clan, { scope });
        expect(read.entries.length).toBeGreaterThan(5);
        expect(game.length, game.map(({ sql }) => sql).join('\n')).toBeLessThanOrEqual(
          AT_MOST[scope],
        );
        counts.push(game.length);
      }
      expect(counts[1]).toBe(counts[0]);
    },
  );

  it.each(SCOPES)(
    'E08-REQ-15: %s: one more with the cursor of a fact, and none with that of a sickness',
    async (scope) => {
      const clan = await clanOf(BIG);
      const first = await askedBy(clan, { scope });
      const last = first.read.entries.findLast(({ type }) => type !== SICK)?.id as string;
      const cursor = await cursorAt(last);

      const next = await askedBy(clan, { scope, cursor });
      expect(next.read.entries).toHaveLength(20);
      expect(next.game.length).toBeLessThanOrEqual(AT_MOST[scope] + 1);

      const after = await askedBy(clan, {
        scope,
        cursor: await cursorAt(sickIdOf(clan.reader, NOW - 30 * SECOND)),
      });
      expect(after.read.entries).toHaveLength(20);
      expect(after.game.length).toBeLessThanOrEqual(AT_MOST[scope]);
    },
  );

  it('E08-REQ-15 (R290): no query has more than 100 parameters, nor grows with the Clan', async () => {
    const sizes: number[][] = [];
    for (const size of [{ ...SMALL, facts: 60 }, BIG]) {
      await resetDatabase();
      const clan = await clanOf(size);
      const own = [];
      for (const scope of SCOPES) {
        const { game } = await askedBy(clan, { scope });
        for (const { values } of game) expect(values.length).toBeLessThanOrEqual(100);
        own.push(
          ...game.filter(({ sql }) => /\bactivity\b/i.test(sql)).map((q) => q.values.length),
        );
      }
      sizes.push(own.sort((one, other) => one - other));
    }
    expect(sizes[1]).toEqual(sizes[0]);
  });
});

async function planOf({ sql, values }: Asked[number]): Promise<string[]> {
  const { results } = await testEnv.DB.prepare(`EXPLAIN QUERY PLAN ${sql}`)
    .bind(...values)
    .all<{ detail: string }>();
  return results.map(({ detail }) => detail);
}

describe('how it goes into `activity` (R290)', () => {
  const INDEXES = {
    clan: ['activity_occurred'],
    family: ['activity_owner_family', 'activity_actor_family'],
  } as const;

  it.each(
    SCOPES.flatMap((scope) => [
      [scope, 'the first page'] as const,
      [scope, 'the next one'] as const,
    ]),
  )('E08-REQ-15: %s, %s: each by its index, bounded and without sorting', async (scope, page) => {
    const clan = await clanOf(BIG);
    const first = await askedBy(clan, { scope });
    const last = first.read.entries.findLast(({ type }) => type !== SICK)?.id as string;
    const cursor = await cursorAt(last);
    const { game } = page === 'the first page' ? first : await askedBy(clan, { scope, cursor });

    const plans: string[] = [];
    for (const query of game.filter(({ sql }) => /\bactivity\b/i.test(sql))) {
      const steps = await planOf(query);
      const text = steps.join('\n');
      expect(query.sql, 'its columns are named').not.toMatch(/SELECT\s+(\w+\.)?\*/i);
      expect(text, query.sql).not.toMatch(/TEMP B-TREE|SCAN/);
      expect(text, query.sql).toMatch(/^SEARCH .*USING (COVERING )?INDEX/);
      plans.push(text);
    }
    const by = (index: string) => plans.filter((plan) => plan.includes(`INDEX ${index} `));
    for (const index of INDEXES[scope]) {
      const [plan, ...more] = by(index);
      expect(more, index).toEqual([]);
      expect(plan, index).toMatch(/occurred_at>\?/);
    }
    // One of the sicknesses, bounded by the same days.
    expect(by('activity_day_type')).toHaveLength(1);
    expect(by('activity_day_type')[0]).toContain('clan_day=? AND type=?');
    expect(
      by('sqlite_autoindex_activity_2').length + by('sqlite_autoindex_activity_1').length,
    ).toBe(page === 'the first page' ? 0 : 1);
    expect(plans).toHaveLength(INDEXES[scope].length + 1 + (page === 'the first page' ? 0 : 1));
  });
});

it('E08-REQ-07: a page is cut in the big Clan as in any other', async () => {
  const { phone } = await clanOf(BIG);
  for (const scope of SCOPES) {
    const first = await wallOf(phone, { scope });
    const second = await wallOf(phone, { scope, cursor: first.nextCursor as string });
    expect(new Set([...idsOf(first.entries), ...idsOf(second.entries)]).size).toBe(40);
  }
});
