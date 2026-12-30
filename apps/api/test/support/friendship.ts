/** Steps and seeds of the API tests of E07: `../CONTRACTS-7.1.md`. */
import { friendship as rules } from '@caromagotchi/content/data';
import { type DateResponse, dateResponseSchema } from '@caromagotchi/contracts/interactions';
import { expect } from 'vitest';
import { success } from './adoption';
import type { Browser } from './browser';
import { memberIn, newCommandId } from './carogotchis';
import { TEST_NOW } from './clock';
import { testEnv } from './env';
import { rows } from './inspect';
import { factsOfType, pagePath } from './social';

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
