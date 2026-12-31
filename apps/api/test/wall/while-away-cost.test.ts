/** «What it costs» of CONTRACTS-8.2.md (R342). */
import { beforeEach, describe, expect, it } from 'vitest';
import { sameBrowser } from '../support/admin';
import { type Browser, newBrowser } from '../support/browser';
import { seedBaby, seedUsage } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { createD1Store, type Store } from '../support/seams';
import { seedClan, seedFamily, seedFamilyCode, seedMember } from '../support/seed';
import { seedFriendshipEgg, seedMark, seedWallFact, whileAwayOf } from '../support/wall';
import { withSession } from '../support/world';
import { NOW } from './while-away-setup';

beforeEach(resetDatabase);

const SMALL = { members: 3, facts: 10 };
const BIG = { members: 40, facts: 500 };
const TYPES = ['visit.made', 'interaction.help', 'interaction.gift', 'interaction.emote'] as const;

interface Asked {
  readonly sql: string;
  readonly values: readonly unknown[];
  readonly found: number;
}

/** The same phone, and the queries of its requests, with how many rows each one gave. */
function measured(phone: Browser) {
  const real = createD1Store(testEnv.DB);
  const asked: Asked[] = [];
  const store: Store = {
    ping: () => real.ping(),
    commitBatch: (batch) => real.commitBatch(batch),
    query: (async (...args: Parameters<Store['query']>) => {
      const found = await real.query(...args);
      asked.push({ sql: args[0], values: args[1] ?? [], found: found.length });
      return found;
    }) as Store['query'],
  };
  const { clock, seed } = phone.app;
  return { phone: sameBrowser(phone, { store, clock, seed }), asked };
}

/**
 * The reader has a mark, one at home, an egg that waits with its date and something of everybody else.
 * Of the facts, half are of others about others.
 */
async function askedIn({ members: size, facts }: { members: number; facts: number }) {
  await resetDatabase();
  const clan = await seedClan();
  const family = await seedFamily(clan.id);
  const [members, pets] = [[], []] as [
    Awaited<ReturnType<typeof seedMember>>[],
    Awaited<ReturnType<typeof seedBaby>>[],
  ];
  for (let index = 0; index < size; index += 1) {
    const member = await seedMember(family.id, { name: `Inventado ${index}` });
    members.push(member);
    pets.push(await seedBaby(member.id));
  }
  const [reader, friend] = members as [(typeof members)[number], (typeof members)[number]];
  const [own, other] = pets as [(typeof pets)[number], (typeof pets)[number]];
  const { seq } = await seedWallFact('visit.made', { actor: friend, owner: reader, pet: own });
  await seedMark(reader.id, seq);
  await seedUsage(reader.id, 2, NOW, 'emote');
  await seedWallFact('interaction.date', { actor: friend, owner: reader, pet: own, other });
  await seedFriendshipEgg({ owner: reader, friend, own, other });
  for (let index = 0; index < facts; index += 1) {
    const place = index % 2 ? 0 : 1 + (index % (size - 1));
    const actor = members[1 + ((index + 1) % (size - 1))];
    await seedWallFact(TYPES[index % TYPES.length] as (typeof TYPES)[number], {
      actor,
      owner: members[place],
      pet: pets[place],
    });
  }
  const code = await seedFamilyCode(family.id, '1111111111');
  const phone = newBrowser();
  await withSession(phone, reader, code.id);
  const { asked, phone: watched } = measured(phone);
  const read = await whileAwayOf(watched, { 'x-refresh': 'auto' });
  return { read, game: asked.filter(({ sql }) => !/\b(sessions|device_passes)\b/i.test(sql)) };
}

const isAbout = (table: string) => (one: Asked) =>
  new RegExp(`\\b(FROM|JOIN)\\s+${table}\\b`, 'i').test(one.sql);

describe('how many queries (R342)', () => {
  it('E08-REQ-34 (AD-116): 6 at most, as many with 40 Members and 500 facts as with 3 and 10', async () => {
    const [small, big] = [await askedIn(SMALL), await askedIn(BIG)];
    for (const { read, game } of [small, big]) {
      expect(read.eggs, 'control').toHaveLength(1);
      expect(read.dates, 'control').toHaveLength(1);
      expect(read.emotes.used, 'control').toBe(2);
      expect(game.length, game.map(({ sql }) => sql).join('\n')).toBeLessThanOrEqual(6);
      for (const { values } of game) expect(values.length).toBeLessThanOrEqual(100);
    }
    expect(big.read.people, 'control').toHaveLength(5);
    expect(big.game.length).toBe(small.game.length);
  });

  it('E08-REQ-34: of the Activity it takes 200 facts and no more', async () => {
    const { game } = await askedIn(BIG);
    const ofFacts = game.filter(isAbout('activity'));
    expect(ofFacts).toHaveLength(1);
    expect(ofFacts[0]?.found).toBe(200);
  });
});

it('E08-REQ-34 (R342): each by its index, and nothing is sorted apart', async () => {
  const { game } = await askedIn(BIG);
  const planOf = async (table: string) => {
    const [query, ...more] = game.filter(isAbout(table));
    expect(more, table).toEqual([]);
    const { sql, values } = query as Asked;
    expect(sql, 'its columns are named').not.toMatch(/SELECT\s+(\w+\.)?\*/i);
    const { results } = await testEnv.DB.prepare(`EXPLAIN QUERY PLAN ${sql}`)
      .bind(...values)
      .all<{ detail: string }>();
    return results.map(({ detail }) => detail);
  };

  const [facts, grants, mark] = [
    await planOf('activity'),
    await planOf('grants'),
    await planOf('activity_seen'),
  ];
  expect(facts).toEqual([
    expect.stringMatching(/^SEARCH a .*INDEX activity_owner_seq /),
    // The date of an egg (R377), by its instant and not among all that is after the mark.
    expect.stringMatching(/SUBQUERY/),
    expect.stringMatching(/^SEARCH d .*INDEX activity_occurred \(occurred_at=\?\)/),
  ]);
  expect(facts[0]).toContain('(owner_member_id=? AND seq>?)');
  expect(grants).toEqual([expect.stringMatching(/^SEARCH .*INDEX grants_member \(member_id=\?/)]);
  expect(mark).toEqual([
    expect.stringMatching(/^SEARCH .*INDEX sqlite_autoindex_activity_seen_1 \(member_id=\?\)/),
  ]);
});
