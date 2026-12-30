/** Steps and checks of the API tests of E06: `../CONTRACTS-6.1.md` to `../CONTRACTS-6.3.md`. */
import { care, items, limits } from '@caromagotchi/content/data';
import {
  type CarogotchiPage,
  type ClanView,
  carogotchiPageSchema,
  clanViewSchema,
} from '@caromagotchi/contracts/clan-view';
import {
  type EmoteResponse,
  emoteResponseSchema,
  type GiftResponse,
  giftResponseSchema,
  type HelpResponse,
  helpKindSchema,
  helpResponseSchema,
} from '@caromagotchi/contracts/interactions';
import type { HelpKind } from '@caromagotchi/rules/care';
import { expect } from 'vitest';
import { success } from './adoption';
import type { Browser } from './browser';
import {
  type CarogotchiSeed,
  EMPTY,
  facts,
  memberIn,
  newCommandId,
  seedBaby,
  type seedCarogotchi,
} from './carogotchis';
import { TEST_NOW } from './clock';
import { testEnv } from './env';
import { type Row, rows } from './inspect';
import { seedStack } from './items';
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

/* ---------- Story 6.2: a help ---------- */

export const KINDS = helpKindSchema.options;
export const STAT_OF = { feed: 'food', clean: 'hygiene', cheer: 'happiness' } as const;
export const POINTS_OF = {
  feed: care.help.feed.food,
  clean: care.help.clean.hygiene,
  cheer: care.help.cheer.happiness,
} as const;

/** As the screen of the Member of the session, unless `memberId` says whose screen it is. */
export const sendHelp = async (
  phone: Browser,
  id: string,
  kind: HelpKind = 'feed',
  { commandId = newCommandId(), memberId }: { commandId?: string; memberId?: string } = {},
) =>
  phone.post(`${pagePath(id)}/help`, {
    commandId,
    memberId: memberId ?? (await memberIn(phone)),
    kind,
  });

/** What an accepted help answered, as it was sent: no key is left over. */
export async function helped(response: Response): Promise<HelpResponse> {
  const { body } = await success(response);
  const read = helpResponseSchema.parse(body);
  expect(body, 'no key is left over').toStrictEqual(read);
  return read;
}

/** Awake, sick and with nothing left: it takes any help. */
export const seedSick = (memberId: string, seed: CarogotchiSeed = {}) =>
  seedBaby(memberId, { ...EMPTY, wellbeing: 'sick', ...seed });

/** Awake and sad: it takes any help, and each kind three times without its meter being full. */
export const seedNeedy = (memberId: string, seed: CarogotchiSeed = {}) =>
  seedBaby(memberId, { ...EMPTY, wellbeing: 'sad', sad_since: TEST_NOW, ...seed });

export const factsOfType = async (type: string) =>
  (await facts()).filter((fact) => (fact as { type?: unknown }).type === type);
export const helpFacts = () => factsOfType('interaction.help');

/** `ok`, or the reason or the code of the refusal. */
export async function outcomeOf(response: Response): Promise<string> {
  if (response.status < 300) return 'ok';
  const { error } = (await response.clone().json()) as {
    error: { code: string; details?: { reason?: string } };
  };
  return error.details?.reason ?? error.code;
}

/* ---------- Story 6.3: a gift and an Emote ---------- */

/** As `sendHelp`. `itemId` is what the test sends, valid or not. */
export const sendGift = async (
  phone: Browser,
  id: string,
  itemId: unknown,
  { commandId = newCommandId(), memberId }: { commandId?: string; memberId?: string } = {},
) =>
  phone.post(`${pagePath(id)}/gift`, {
    commandId,
    memberId: memberId ?? (await memberIn(phone)),
    itemId,
  });

/** What an accepted gift answered, as it was sent: no key is left over. */
export async function gifted(response: Response): Promise<GiftResponse> {
  const { body } = await success(response);
  const read = giftResponseSchema.parse(body);
  expect(body, 'no key is left over').toStrictEqual(read);
  return read;
}

/** As `sendHelp`. `emoteId` is what the test sends, valid or not. */
export const sendEmote = async (
  phone: Browser,
  id: string,
  emoteId: unknown = 'hola',
  { commandId = newCommandId(), memberId }: { commandId?: string; memberId?: string } = {},
) =>
  phone.post(`${pagePath(id)}/emote`, {
    commandId,
    memberId: memberId ?? (await memberIn(phone)),
    emoteId,
  });

/** What an accepted Emote answered, as it was sent: no key is left over. */
export async function emoted(response: Response): Promise<EmoteResponse> {
  const { body } = await success(response);
  const read = emoteResponseSchema.parse(body);
  expect(body, 'no key is left over').toStrictEqual(read);
  return read;
}

export const giftFacts = () => factsOfType('interaction.gift');
export const emoteFacts = () => factsOfType('interaction.emote');

/** The nine of the content, by what they do as a gift. */
const idsOfKind = (kind: string) => items.filter((item) => item.kind === kind).map(({ id }) => id);
export const FOODS = idsOfKind('food');
export const MEDICINES = idsOfKind('medicine');
export const TOYS = idsOfKind('toy');
export const NINE = items.map(({ id }) => id);

/** One of each of the nine, or `quantity`. */
export async function seedAllItems(memberId: string, quantity = 1) {
  for (const id of NINE) await seedStack(memberId, id, quantity);
}

/** `{ baya: 2 }`: what a Member has of each item, also a stack that ran out. */
export const held = async (memberId: string): Promise<Record<string, unknown>> =>
  Object.fromEntries(
    (await rows('item_stacks'))
      .filter((row) => row.member_id === memberId)
      .map((row) => [String(row.item_id), row.quantity]),
  );
