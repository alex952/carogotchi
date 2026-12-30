/** Steps and checks of the API tests of E06. The contracts of story 6.1 are in `../CONTRACTS-6.1.md`. */
import { limits } from '@caromagotchi/content/data';
import {
  type CarogotchiPage,
  type ClanView,
  carogotchiPageSchema,
  clanViewSchema,
} from '@caromagotchi/contracts/clan-view';
import { expect } from 'vitest';
import { success } from './adoption';
import type { Browser } from './browser';
import { facts, type seedCarogotchi } from './carogotchis';
import { TEST_NOW } from './clock';
import { testEnv } from './env';
import { type Row, rows } from './inspect';
import { clanDay } from './seams';

export const CLAN = '/api/clan';
export const pagePath = (id: string) => `/api/carogotchis/${id}`;

export const LIMITS = limits;

/** What the API sent, which is also of the contract: the schema would hide a key that is left over. */
export async function clanOf(phone: Browser, query = ''): Promise<ClanView> {
  const { body } = await success(await phone.get(`${CLAN}${query}`));
  const read = clanViewSchema.parse(body);
  expect(body, 'no key is left over').toStrictEqual(read);
  return read;
}

export async function pageOf(phone: Browser, id: string, query = ''): Promise<CarogotchiPage> {
  const { body } = await success(await phone.get(`${pagePath(id)}${query}`));
  const read = carogotchiPageSchema.parse(body);
  expect(body, 'no key is left over').toStrictEqual(read);
  return read;
}

export const visit = (phone: Browser, id: string, body: unknown = {}) =>
  phone.post(`${pagePath(id)}/visit`, body);

/** The visit answers the same, whether or not it has saved anything. */
export async function visited(phone: Browser, id: string) {
  expect((await success(await visit(phone, id))).body).toStrictEqual({});
}

type Pet = Awaited<ReturnType<typeof seedCarogotchi>>;

/** How a list shows a Carogotchi that has not changed since it was seeded. */
export const miniOf = (pet: Pet, changes: object = {}) => ({
  id: pet.id,
  speciesId: pet.species_id,
  stage: pet.stage,
  name: pet.name,
  wellbeing: pet.wellbeing,
  asleep: pet.asleep === 1,
  version: pet.version,
  ...changes,
});

export const personOf = (member: { id: string; display_name: string; avatar_id: string }) => ({
  id: member.id,
  displayName: member.display_name,
  avatarId: member.avatar_id,
});

/** The ids of every Carogotchi in the Families of the answer. */
export const petsIn = ({ families }: ClanView) =>
  families.flatMap(({ members }) => members.flatMap(({ carogotchis }) => carogotchis)).map(byId);
export const membersIn = ({ families }: ClanView) =>
  families.flatMap(({ members }) => members).map(byId);
const byId = ({ id }: { id: string }) => id;

export const visits = () => rows('visits');

export const visitRow = (visitor: { id: string }, pet: { id: string }, at = TEST_NOW): Row => ({
  visitor_member_id: visitor.id,
  carogotchi_id: pet.id,
  clan_day: clanDay(at),
  visited_at: at,
});

export async function seedVisit(visitor: { id: string }, pet: { id: string }, at = TEST_NOW) {
  const row = visitRow(visitor, pet, at);
  await testEnv.DB.prepare(
    'INSERT INTO visits (visitor_member_id, carogotchi_id, clan_day, visited_at) VALUES (?, ?, ?, ?)',
  )
    .bind(...Object.values(row))
    .run();
  return row;
}

/** What is counted of a Member, by type: `{ visit: 2 }`. */
export async function usesOf(memberId: string, at = TEST_NOW) {
  const own = (await rows('daily_usage')).filter(
    (row) => row.member_id === memberId && row.clan_day === clanDay(at),
  );
  return Object.fromEntries(own.map((row) => [row.usage_type, row.count]));
}

export const visitFacts = async () =>
  (await facts()).filter((fact) => (fact as { type?: unknown }).type === 'visit.made');

/** An error without its `requestId`, which is different in each one. */
export async function told(response: Response) {
  const { error } = (await response.json()) as { error: Record<string, unknown> };
  const { requestId: _, ...rest } = error;
  return { status: response.status, ...rest };
}
