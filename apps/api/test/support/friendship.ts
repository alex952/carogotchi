/** Steps and seeds of the API tests of E07: `../CONTRACTS-7.1.md`. */
import { friendship as rules } from '@caromagotchi/content/data';
import { type DateResponse, dateResponseSchema } from '@caromagotchi/contracts/interactions';
import { expect } from 'vitest';
import { kept, setUp } from '../collection/setup';
import { success } from './adoption';
import type { Browser } from './browser';
import { type CarogotchiSeed, memberIn, newCommandId, seedBaby } from './carogotchis';
import { TEST_NOW } from './clock';
import { testEnv } from './env';
import { rows } from './inspect';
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

/** That pair has had dates before. `cross_family` is 1 unless the test says otherwise. */
export async function seedFriendship(
  one: { id: string },
  other: { id: string },
  points: number,
  changes: Readonly<Record<string, string | number>> = {},
) {
  const row = {
    id: crypto.randomUUID(),
    ...pairOf(one, other),
    cross_family: 1,
    points,
    level: Math.min(rules.maxLevel, Math.floor(points / rules.pointsPerLevel)),
    milestones_granted: 0,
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
