/** Seeds and reads of the API tests of E08: `../CONTRACTS-8.1.md` to `../CONTRACTS-8.3.md`. */
import {
  type ActivityType,
  activityPayloadSchemas,
  type Origin,
} from '@caromagotchi/contracts/activity';
import {
  type RankingResponse,
  rankingResponseSchema,
  SICK_TYPE,
  type WallEntry,
  type WallResponse,
  type WallScope,
  type WhileAwayResponse,
  wallResponseSchema,
  whileAwayResponseSchema,
} from '@caromagotchi/contracts/wall';
import { expect } from 'vitest';
import { success } from './adoption';
import type { Browser } from './browser';
import { SPECIES, seedPendingEgg } from './carogotchis';
import { TEST_NOW } from './clock';
import { testEnv } from './env';
import { rows } from './inspect';
import { clanDay, createPepperedCrypto, startOfClanDay } from './seams';
import { TEST_SECRETS } from './secrets';

export const WALL = '/api/wall';

/** What the API sent, which is also of the contract: the schema would hide a key that is left over. */
export async function wallOf(
  phone: Browser,
  query: { readonly scope: WallScope; readonly cursor?: string },
  headers: Record<string, string> = {},
): Promise<WallResponse> {
  const { body } = await success(
    await phone.get(`${WALL}?${new URLSearchParams({ ...query })}`, headers),
  );
  const read = wallResponseSchema.parse(body);
  expect(body, 'no key is left over').toStrictEqual(read);
  return read;
}

/** The cursor of a page that ended in that entry, as the server gives it (R378). */
export const { sealCursor: cursorAt } = createPepperedCrypto(TEST_SECRETS.AUTH_PEPPER);

/** Every page of a segment, from the first one to that without a `nextCursor`. */
export async function everyPage(phone: Browser, scope: WallScope): Promise<readonly WallEntry[][]> {
  const pages: WallEntry[][] = [];
  let cursor: string | null = null;
  do {
    const read: WallResponse = await wallOf(phone, { scope, ...(cursor !== null && { cursor }) });
    pages.push(read.entries);
    cursor = read.nextCursor;
    expect(pages.length, 'the pages come to an end').toBeLessThan(100);
  } while (cursor !== null);
  return pages;
}

/** A row of `members`. */
interface Person {
  readonly id: string;
  readonly family_id: string;
}

/** A row of `carogotchis`. */
interface Pet {
  readonly id: string;
}

export interface WallFactSeed {
  /** Nobody in a change that time makes. */
  readonly actor?: Person;
  /** Without it, the actor. */
  readonly owner?: Person;
  /** Always of the owner. None in an egg that waits. */
  readonly pet?: Pet;
  /** Only in a date: that of the actor. */
  readonly other?: Pet;
  readonly at?: number;
  /** A random one, unless the test is about which of two goes first. */
  readonly id?: string;
  /** Without it, one as `newFact` saves it. Anything else goes in as it is, valid or not. */
  readonly payload?: unknown;
  /** Without it, that of the type: `normal` in an egg and in a hatching, none in the others. */
  readonly origin?: Origin | null;
}

const PAYLOADS: Readonly<Record<ActivityType, object>> = {
  'visit.made': {},
  'interaction.help': { kind: 'feed' },
  'interaction.gift': { itemId: 'tirita', applied: true },
  'interaction.emote': { emoteId: 'hola' },
  'interaction.date': { points: 2, level: 0 },
  'friendship.level_up': { level: 1 },
  'egg.granted': { speciesId: SPECIES.id, reason: 'streak' },
  'carogotchi.adopted': {},
  'carogotchi.hatched': { speciesId: SPECIES.id },
  'carogotchi.evolved': {},
  'carogotchi.became_sick': {},
  'carogotchi.became_sad': { stats: ['food'] },
  'carogotchi.recovered': { by: 'help' },
  'care.performed': { action: 'feed' },
  'item.granted': { itemId: 'tirita', reason: 'care_day' },
  'item.used': { itemId: 'tirita', action: 'heal' },
};

const WITH_ORIGIN: readonly string[] = ['egg.granted', 'carogotchi.hatched'];

/** That of an egg of friendship says of which pair it is. None of it may go out (R267). */
const friendshipPayload = () => ({
  speciesId: SPECIES.id,
  reason: 'friendship',
  friendshipId: crypto.randomUUID(),
  milestone: 1,
  ownCarogotchiId: crypto.randomUUID(),
  otherCarogotchiId: crypto.randomUUID(),
});

/** A fact as the store saves it, numbered in the order in which they are seeded. */
export async function seedWallFact(type: ActivityType, seed: WallFactSeed) {
  const { actor, owner = actor, pet, other, at = TEST_NOW } = seed;
  const { origin = WITH_ORIGIN.includes(type) ? 'normal' : null } = seed;
  const isOfFriendship = type === 'egg.granted' && origin === 'friendship';
  const usual = isOfFriendship ? friendshipPayload() : PAYLOADS[type];
  const id =
    seed.id ?? (type === SICK_TYPE && pet ? `${type}:${pet.id}:${at}` : crypto.randomUUID());
  const payload = 'payload' in seed ? seed.payload : activityPayloadSchemas[type].parse(usual);
  const saved = await testEnv.DB.prepare(
    `INSERT INTO activity (seq, id, type, actor_member_id, actor_family_id, carogotchi_id,
       other_carogotchi_id, owner_member_id, owner_family_id, origin, clan_day, occurred_at,
       recorded_at, payload)
     SELECT COALESCE(MAX(seq), 0) + 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? FROM activity
     WHERE true
     RETURNING seq`,
  )
    .bind(
      id,
      type,
      actor?.id ?? null,
      actor?.family_id ?? null,
      pet?.id ?? null,
      other?.id ?? null,
      owner?.id ?? null,
      owner?.family_id ?? null,
      origin,
      clanDay(at),
      at,
      at,
      JSON.stringify(payload),
    )
    .first<{ seq: number }>();
  return { id, type, clanDay: clanDay(at), at, seq: Number(saved?.seq) };
}

/**
 * A date with the milestone of its pair: three facts of one instant (R270). The author of the egg of
 * each owner is the other one, as `milestoneEggs` saves it.
 */
export async function seedDateWithEggs({
  actor,
  owner,
  own,
  visited,
  at = TEST_NOW,
}: {
  readonly actor: Person;
  readonly owner: Person;
  readonly own: Pet;
  readonly visited: Pet;
  readonly at?: number;
}) {
  const origin = 'friendship';
  return [
    await seedWallFact('interaction.date', { actor, owner, pet: visited, other: own, at }),
    await seedWallFact('egg.granted', { actor: owner, owner: actor, origin, at }),
    await seedWallFact('egg.granted', { actor, owner, origin, at }),
  ] as const;
}

/* ---------- «Mientras no estabas» (story 8.2) ---------- */

export const WHILE_AWAY = '/api/while-away';
export const SEEN = '/api/while-away/seen';

/** What the API sent, which is also of the contract, as in `wallOf`. */
export async function whileAwayOf(
  phone: Browser,
  headers: Record<string, string> = {},
): Promise<WhileAwayResponse> {
  const { body } = await success(await phone.get(WHILE_AWAY, headers));
  const read = whileAwayResponseSchema.parse(body);
  expect(body, 'no key is left over').toStrictEqual(read);
  return read;
}

/** `changes` go over the body, valid or not. */
export const sendSeen = (phone: Browser, memberId: string, upToSeq: number, changes: object = {}) =>
  phone.post(SEEN, { memberId, upToSeq, ...changes });

/** Every row of `activity_seen`. */
export const marks = () => rows('activity_seen');

/** That Member has seen up to there, in place of what they had. */
export async function seedMark(memberId: string, lastSeenSeq: number) {
  await testEnv.DB.prepare(
    `INSERT INTO activity_seen (member_id, last_seen_seq) VALUES (?, ?)
     ON CONFLICT (member_id) DO UPDATE SET last_seen_seq = excluded.last_seen_seq`,
  )
    .bind(memberId, lastSeenSeq)
    .run();
}

/**
 * An egg of friendship of `owner`: its grant, which waits unless `isAtHome`, and its fact, whose actor
 * is the `friend`. Its date is seeded apart, before it and with the same `at`; it is in the summary only
 * if `owner` was the one visited (R336).
 */
export async function seedFriendshipEgg({
  owner,
  friend,
  own,
  other,
  at = TEST_NOW,
  friendshipId = crypto.randomUUID(),
  milestone = 1,
  isAtHome = false,
}: {
  readonly owner: Person;
  readonly friend: Person;
  readonly own: Pet;
  readonly other: Pet;
  readonly at?: number;
  readonly friendshipId?: string;
  readonly milestone?: number;
  readonly isAtHome?: boolean;
}) {
  const reason = 'friendship';
  const grant = await seedPendingEgg(owner.id, {
    grant_key: `${reason}:${friendshipId}:${milestone}:${owner.id}`,
    reason,
    created_at: at,
    ...(isAtHome && { status: 'delivered', delivered_at: at }),
  });
  const fact = await seedWallFact('egg.granted', {
    actor: friend,
    owner,
    origin: reason,
    at,
    payload: {
      speciesId: SPECIES.id,
      reason,
      friendshipId,
      milestone,
      ownCarogotchiId: own.id,
      otherCarogotchiId: other.id,
    },
  });
  return { grant, fact };
}

/* ---------- The ranking (story 8.3) ---------- */

export const RANKING = '/api/ranking';

/** What the API sent, which is also of the contract, as in `wallOf`. */
export async function rankingOf(
  phone: Browser,
  headers: Record<string, string> = {},
): Promise<RankingResponse> {
  const { body } = await success(await phone.get(RANKING, headers));
  const read = rankingResponseSchema.parse(body);
  expect(body, 'no key is left over').toStrictEqual(read);
  return read;
}

/** 12 hours after that Clan day starts. */
export const noonOf = (day: string): number => startOfClanDay(day) + 12 * 3_600_000;

/** That Member did it once on each of those Clan days, at `noonOf` each. */
export async function seedPlayed(
  member: Person,
  clanDays: readonly string[],
  type: ActivityType = 'care.performed',
) {
  for (const day of clanDays) {
    await seedWallFact(type, { actor: member, at: noonOf(day) });
  }
}

/** That Member was created at that instant; the seeds leave them long before. */
export const seedCreatedAt = (memberId: string, instant: number) =>
  testEnv.DB.prepare('UPDATE members SET created_at = ?1 WHERE id = ?2')
    .bind(instant, memberId)
    .run();

/** That Member was created on that Clan day, at `noonOf` it. */
export const seedJoined = (member: Person, day: string) => seedCreatedAt(member.id, noonOf(day));

/**
 * So many cares, shared out among those Members and those Clan days, with one statement: a long history,
 * to see that what a read costs does not grow with it.
 */
export async function seedHistory(
  members: readonly Person[],
  clanDays: readonly string[],
  count: number,
) {
  await testEnv.DB.prepare(
    `WITH RECURSIVE
       numbers (n) AS (SELECT 0 UNION ALL SELECT n + 1 FROM numbers WHERE n + 1 < ?1),
       people AS (SELECT key AS place, value AS id FROM json_each(?2)),
       days AS (SELECT key AS place, value ->> 0 AS day, value ->> 1 AS start FROM json_each(?3))
     INSERT INTO activity (seq, id, type, actor_member_id, actor_family_id, owner_member_id,
       owner_family_id, clan_day, occurred_at, recorded_at, payload)
     SELECT (SELECT COALESCE(MAX(seq), 0) FROM activity) + 1 + n, 'history-' || hex(randomblob(16)),
       'care.performed', members.id, members.family_id, members.id, members.family_id, days.day,
       days.start + n, days.start + n, '{"action":"feed"}'
     FROM numbers
     JOIN people ON people.place = n % json_array_length(?2)
     JOIN days ON days.place = (n / json_array_length(?2)) % json_array_length(?3)
     JOIN members ON members.id = people.id`,
  )
    .bind(
      count,
      JSON.stringify(members.map(({ id }) => id)),
      JSON.stringify(clanDays.map((day) => [day, startOfClanDay(day)])),
    )
    .run();
}

/** How many rows D1 reads for that query, one of those of `watched`. */
export async function rowsReadBy({ sql, values }: { sql: string; values: readonly unknown[] }) {
  const { meta } = await testEnv.DB.prepare(sql)
    .bind(...values)
    .run();
  return meta.rows_read;
}
