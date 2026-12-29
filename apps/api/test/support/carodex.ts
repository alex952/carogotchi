/** Steps and checks of the API tests of story 5.3. Its contracts are in `../CONTRACTS-5.3.md`. */
import { species } from '@caromagotchi/content/data';
import { familyCarodexSchema, myCarodexSchema } from '@caromagotchi/contracts/collection';
import { expect } from 'vitest';
import { sameBrowser } from './admin';
import { success } from './adoption';
import { type Browser, newBrowser } from './browser';
import { testEnv } from './env';
import { type seedRoles, signInAs } from './families';
import { snapshot, snapshotExceptRenewal } from './inspect';
import { MINUTE } from './pin-session';
import { createD1Store, type Store } from './seams';
import { seedMember } from './seed';
import { withPass } from './world';

export const MINE = '/api/carodex';
export const OF_FAMILY = '/api/carodex/family';
export const BOTH = [MINE, OF_FAMILY] as const;

/** Every Species in the order of the content. No test names one. */
export const CATALOGUE = species.map(({ id }) => id);
/** The Species in that place of the content, from 0. */
export const speciesAt = (place: number): string => {
  const id = CATALOGUE[place];
  if (!id) throw new Error(`the content has no Species ${place}`);
  return id;
};

/** What the API sent, which is also of the contract: the schema would hide a key that is left over. */
export async function mineOf(phone: Browser, query = '', headers: Record<string, string> = {}) {
  const { body } = await success(await phone.get(`${MINE}${query}`, headers));
  const read = myCarodexSchema.parse(body);
  expect(body, 'no key is left over').toStrictEqual(read);
  return read;
}

export async function familyOf(phone: Browser, query = '', headers: Record<string, string> = {}) {
  const { body } = await success(await phone.get(`${OF_FAMILY}${query}`, headers));
  const read = familyCarodexSchema.parse(body);
  expect(body, 'no key is left over').toStrictEqual(read);
  return read;
}

/** Who has each Species, by name. */
export const namesIn = ({ species: found }: Awaited<ReturnType<typeof familyOf>>) =>
  Object.fromEntries(
    found.map(({ speciesId, members }) => [speciesId, members.map((one) => one.displayName)]),
  );

/** How an entry of «Familia» shows that Member. */
export const shownAs = (member: { id: string; display_name: string; avatar_id: string }) => ({
  id: member.id,
  displayName: member.display_name,
  avatarId: member.avatar_id,
});

/** Whoever may read neither Carodex, with the code that they are answered. */
export const REFUSED = [
  ['without a session', 401, 'unauthenticated'],
  ['with only a pass', 401, 'unauthenticated'],
  ['a Member with a temporary PIN', 403, 'forbidden'],
  ['a family admin with a temporary PIN', 403, 'forbidden'],
  ['the clan admin with a temporary PIN', 403, 'forbidden'],
] as const;

export async function refusedPhone(
  world: Awaited<ReturnType<typeof seedRoles>>,
  who: (typeof REFUSED)[number][0],
) {
  const phone = newBrowser();
  if (who === 'without a session') return phone;
  if (who === 'with only a pass') {
    await withPass(phone, world.familyA.id, world.codeA.id);
    return phone;
  }
  if (who === 'the clan admin with a temporary PIN') {
    await testEnv.DB.prepare('UPDATE members SET pin_temporary = 1 WHERE id = ?')
      .bind(world.admin.id)
      .run();
    await signInAs(phone, world.admin, world.codeA.id);
    return phone;
  }
  const fresh = await seedMember(world.familyA.id, {
    name: 'Nuevo',
    temporaryPin: true,
    role: who.startsWith('a family admin') ? 'family_admin' : 'member',
  });
  await signInAs(phone, fresh, world.codeA.id);
  return phone;
}

/** The read changes nothing: with `X-Refresh: auto` nothing at all, and without it only the session. */
export async function expectOnlyRead(phone: Browser, path: string) {
  const before = await snapshot();
  await success(await phone.get(path, { 'x-refresh': 'auto' }));
  expect(await snapshot()).toEqual(before);

  phone.app.clock.advance(MINUTE);
  const kept = await snapshotExceptRenewal();
  await success(await phone.get(path));
  const now = await snapshotExceptRenewal();
  const unused = ({ last_used_at: _, ...row }: Record<string, unknown>) => row;
  const comparable = (all: typeof kept) => ({
    ...all,
    sessions: all.sessions?.map(unused),
    device_passes: all.device_passes?.map(unused),
  });
  expect(comparable(now)).toEqual(comparable(kept));
}

/** The same phone, and the queries that its requests make from now on. */
export function watched(phone: Browser) {
  const real = createD1Store(testEnv.DB);
  const asked: { sql: string; values: unknown[] }[] = [];
  const store: Store = {
    ping: () => real.ping(),
    commitBatch: (batch) => real.commitBatch(batch),
    query: ((...args: Parameters<Store['query']>) => {
      asked.push({ sql: args[0], values: [...((args[1] as unknown[] | undefined) ?? [])] });
      return real.query(...args);
    }) as Store['query'],
  };
  const { clock, seed } = phone.app;
  return { phone: sameBrowser(phone, { store, clock, seed }), asked };
}

/** Every query about Carogotchis finds them by their Member, with the index (E05-REQ-57). */
export async function expectIndexed(asked: ReturnType<typeof watched>['asked']) {
  const ofPets = asked.filter(({ sql }) => /\bcarogotchis\b/i.test(sql));
  expect(ofPets.length).toBeGreaterThan(0);
  for (const { sql, values } of ofPets) {
    expect(sql, 'its columns are named').not.toMatch(/SELECT\s+(\w+\.)?\*/i);
    const plan = await testEnv.DB.prepare(`EXPLAIN QUERY PLAN ${sql}`)
      .bind(...values)
      .all<{ detail: string }>();
    const steps = plan.results.map(({ detail }) => detail);
    const step = steps.find((detail) => /carogotchis_member/.test(detail));
    expect(step, `${sql}\n${steps.join('\n')}`).toMatch(/^SEARCH .*member_id=\?/);
  }
}
