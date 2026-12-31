/** Steps and seeds of the API tests of E07: `../CONTRACTS-7.1.md` and `../CONTRACTS-7.2.md`. */
import { friendship as rules, species } from '@caromagotchi/content/data';
import { type DateResponse, dateResponseSchema } from '@caromagotchi/contracts/interactions';
import { milestonesReached } from '@caromagotchi/rules/friendship';
import { nextSeed, pick } from '@caromagotchi/rules/pick';
import { expect } from 'vitest';
import { kept, setUp } from '../collection/setup';
import { success } from './adoption';
import type { Browser } from './browser';
import { type CarogotchiSeed, memberIn, newCommandId, seedBaby } from './carogotchis';
import { TEST_NOW } from './clock';
import { testEnv } from './env';
import { rows } from './inspect';
import { clanDay } from './seams';
import { factsOfType, pagePath, told } from './social';

export const FRIENDSHIP = rules;

/** As `sendHelp`. `id` is the one that is visited and `withId`, what the test says that goes. */
export const sendDate = async (
  phone: Browser,
  id: string,
  withId: unknown,
  { commandId = newCommandId(), memberId }: { commandId?: string; memberId?: string } = {},
) =>
  phone.post(`${pagePath(id)}/date`, {
    commandId,
    memberId: memberId ?? (await memberIn(phone)),
    withCarogotchiId: withId,
  });

/** What an accepted date answered, as it was sent: no key is left over. */
export async function dated(response: Response): Promise<DateResponse> {
  const { body } = await success(response);
  const read = dateResponseSchema.parse(body);
  expect(body, 'no key is left over').toStrictEqual(read);
  return read;
}

export const dateFacts = () => factsOfType('interaction.date');
export const levelUpFacts = () => factsOfType('friendship.level_up');
export const friendships = () => rows('friendships');

/** As the database keeps a pair, whoever visits whom. */
export const pairOf = (one: { id: string }, other: { id: string }) => {
  const [a, b] = [one.id, other.id].sort();
  return { carogotchi_a_id: a, carogotchi_b_id: b };
};

/**
 * That pair has had dates before, and the eggs of those points were given with them: the next date gives
 * one only if it reaches another. `cross_family` is 1 unless the test says otherwise.
 */
export async function seedFriendship(
  one: { id: string },
  other: { id: string },
  points: number,
  changes: Readonly<Record<string, string | number>> = {},
) {
  const isWithin = changes.cross_family === 0;
  const row = {
    id: crypto.randomUUID(),
    ...pairOf(one, other),
    cross_family: 1,
    points,
    level: Math.min(rules.maxLevel, Math.floor(points / rules.pointsPerLevel)),
    milestones_granted: isWithin ? 0 : milestonesReached(points, rules),
    created_at: TEST_NOW,
    last_date_at: TEST_NOW,
    version: 1,
    ...changes,
  };
  const columns = Object.keys(row);
  await testEnv.DB.prepare(
    `INSERT INTO friendships (${columns}) VALUES (${columns.map(() => '?')})`,
  )
    .bind(...Object.values(row))
    .run();
  return row;
}

/** The grants of the eggs of friendship of a Member. */
export const friendshipEggsOf = async (memberId: string) =>
  (await friendshipEggs()).filter((row) => row.member_id === memberId);

/** The Species of friendship of the content, in the order of the catalogue. No test names one. */
export const FRIENDSHIP_SPECIES = species.flatMap(({ id, origin, retired }) =>
  origin === 'friendship' && !retired ? [id] : [],
);

/** The one that a seed gives to somebody who has those already (R208, R209). */
export function friendshipSpecies(seed: number, held: readonly string[] = []): string {
  const missing = FRIENDSHIP_SPECIES.filter((id) => !held.includes(id));
  const drawn = missing.length ? missing : FRIENDSHIP_SPECIES;
  return pick(
    drawn.map((value) => ({ value, weight: 1 })),
    seed,
  );
}

/** One of the two owners of a pair, with theirs. */
export interface Side {
  readonly member: { id: string; family_id: string };
  readonly pet: { id: string };
}

export interface MilestoneOf {
  readonly friendshipId: unknown;
  readonly number: number;
  /** Who has the date. */
  readonly actor: Side;
  readonly other: Side;
  /** That of the request. */
  readonly seed?: number;
  /** The Species of friendship that each of them has already. */
  readonly held?: { readonly actor?: readonly string[]; readonly other?: readonly string[] };
  /** That of the request, and that of the other facts of the date. */
  readonly now?: number;
  readonly occurredAt?: number;
}

const A_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/**
 * Both rows of `grants` and both facts of a milestone, whole, that of whoever has the date first (R211,
 * R214): of each fact, its author is the other owner.
 */
export function milestoneOf({
  friendshipId,
  number,
  actor,
  other,
  seed = 0,
  held = {},
  now = TEST_NOW,
  occurredAt = now,
}: MilestoneOf) {
  const eggs = [
    { to: actor, from: other, speciesId: friendshipSpecies(seed, held.actor) },
    { to: other, from: actor, speciesId: friendshipSpecies(nextSeed(seed), held.other) },
  ];
  return {
    grants: eggs.map(({ to, speciesId }) => ({
      id: expect.stringMatching(A_UUID),
      grant_key: `friendship:${friendshipId}:${number}:${to.member.id}`,
      member_id: to.member.id,
      kind: 'egg',
      content_id: speciesId,
      reason: 'friendship',
      status: 'pending',
      carogotchi_id: null,
      clan_day: clanDay(now),
      created_at: now,
      delivered_at: null,
      version: 1,
    })),
    facts: eggs.map(({ to, from, speciesId }) => ({
      seq: expect.any(Number),
      id: expect.stringMatching(A_UUID),
      type: 'egg.granted',
      actor_member_id: from.member.id,
      actor_family_id: from.member.family_id,
      carogotchi_id: null,
      other_carogotchi_id: null,
      owner_member_id: to.member.id,
      owner_family_id: to.member.family_id,
      origin: 'friendship',
      clan_day: clanDay(occurredAt),
      occurred_at: occurredAt,
      recorded_at: now,
      payload: {
        speciesId,
        reason: 'friendship',
        friendshipId,
        milestone: number,
        ownCarogotchiId: to.pet.id,
        otherCarogotchiId: from.pet.id,
      },
    })),
  };
}

/** Every egg of friendship that has been granted, whoever has it. */
export const friendshipEggs = async () =>
  (await rows('grants')).filter((row) => String(row.grant_key).startsWith('friendship:'));

/** What a date may write, and what it may not: `kept` with the pairs and the visits. */
export const everythingKept = async () => ({
  ...(await kept()),
  friendships: await friendships(),
  visits: await rows('visits'),
});

export const invalid = (...fields: string[]) => ({
  status: 422,
  code: 'validation_failed',
  details: { fields },
});
export const stateChanged = (reason: string) => ({
  status: 409,
  code: 'state_changed',
  details: { reason },
});
/** Whole: `details` does not come with it (R151). */
export const SPENT = { status: 409, code: 'daily_limit_reached' };
export const FORBIDDEN = { status: 403, code: 'forbidden' };
export const NOT_FOUND = { status: 404, code: 'not_found' };

/** The answer is exactly that refusal, and nothing at all has been saved (R152). */
export async function expectRefusedAs(send: () => Promise<Response>, refusal: object, why = '') {
  const before = await everythingKept();
  expect(await told(await send()), why).toEqual(refusal);
  expect(await everythingKept(), why).toEqual(before);
}

/** Room in the four stats, and none of them low. */
export const ROOMY = { food: 3000, hygiene: 3000, happiness: 2000, energy: 5000 } as const;

/**
 * The kid with one that can go, and somebody of the other Family with one that can be visited. Both are
 * babies, awake and well.
 */
export async function neighbours(own: CarogotchiSeed = {}, visited: CarogotchiSeed = {}) {
  const context = await setUp();
  const { kid, other } = context.world;
  return {
    ...context,
    mine: await seedBaby(kid.id, { ...ROOMY, name: 'Musgo', ...own }),
    pet: await seedBaby(other.id, { ...ROOMY, name: 'Brisa', ...visited }),
    phone: await context.phoneOf('kid'),
  };
}

/** Two ids of which the first one is the lower, as texts. */
export const LOWER_ID = '11111111-1111-4111-8111-111111111111';
export const HIGHER_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
