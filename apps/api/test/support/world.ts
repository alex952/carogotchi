/** Invented Families and Members, seeded straight into D1, and the steps that tests repeat. */
import { expect } from 'vitest';
import { operatorHeaders } from './app';
import { type Browser, DEVICE, newBrowser, SESSION } from './browser';
import { INVENTED_CLAN_NAME, INVENTED_FAMILY_NAMES } from './invented-names';
import {
  type SessionSeed,
  seedClan,
  seedDevicePass,
  seedFamily,
  seedFamilyCode,
  seedMember,
  seedSession,
} from './seed';

export const DAY = 86_400_000;

/** None is weak under E01-REQ-25 (story 1.4), so these tests stay valid after it. */
export const PIN = '4071';
export const OTHER_PIN = '6284';
export const THIRD_PIN = '8305';
/** A strong PIN different from `taken`, which may be random. */
export const pinOtherThan = (...taken: string[]) =>
  [PIN, OTHER_PIN, THIRD_PIN].find((pin) => !taken.includes(pin)) as string;

export const CODE_A = '7K3MQ9XW2T';
export const CODE_B = '4HJ8NP6RSV';

export const AN_UNKNOWN_ID = '3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11';

export async function seedWorld() {
  const clan = await seedClan();
  const familyA = await seedFamily(clan.id, INVENTED_FAMILY_NAMES[0]);
  const familyB = await seedFamily(clan.id, INVENTED_FAMILY_NAMES[1]);
  const codeA = await seedFamilyCode(familyA.id, CODE_A);
  const codeB = await seedFamilyCode(familyB.id, CODE_B);
  const admin = await seedMember(familyA.id, { name: 'Alba', role: 'clan_admin' });
  const kid = await seedMember(familyA.id, { name: 'Bruno' });
  const other = await seedMember(familyB.id, { name: 'Clara' });
  return { clan, familyA, familyB, codeA, codeB, admin, kid, other };
}

export type World = Awaited<ReturnType<typeof seedWorld>>;

/** A browser that already holds a valid pass of the Family. */
export async function withPass(browser: Browser, familyId: string, familyCodeId: string) {
  const pass = await seedDevicePass(familyId, familyCodeId);
  browser.jar.set(DEVICE, pass.token);
  return pass;
}

/** A browser with a pass and an open session, without going through the login route. */
export async function withSession(
  browser: Browser,
  member: { id: string; family_id: string },
  familyCodeId: string,
  seed?: SessionSeed,
) {
  const pass = await withPass(browser, member.family_id, familyCodeId);
  const session = await seedSession(member.id, pass.id, seed);
  browser.jar.set(SESSION, session.token);
  return { pass, session };
}

/** A new world, and a phone on which the kid of the first Family is signed in. */
export async function signedIn() {
  const world = await seedWorld();
  const phone = newBrowser();
  return { world, phone, ...(await withSession(phone, world.kid, world.codeA.id)) };
}

export const login = (browser: Browser, memberId: string, pin: string) =>
  browser.post('/api/session/login', { memberId, pin });

export const BOOTSTRAP = {
  clanName: INVENTED_CLAN_NAME,
  familyName: INVENTED_FAMILY_NAMES[0],
  adminDisplayName: 'Alba',
  adminAvatarId: 'avatar-1',
} as const;

export const bootstrap = (browser: Browser, body: unknown = BOOTSTRAP) =>
  browser.post('/api/operator/bootstrap', body, operatorHeaders());

export const resetClanAdmin = (browser: Browser, body: unknown = {}) =>
  browser.post('/api/operator/reset-clan-admin', body, operatorHeaders());

export async function expectOk<T>(
  response: Response,
  schema: { parse(value: unknown): T },
  status = 200,
) {
  const text = await response.text();
  expect(response.status, `body: ${text}`).toBe(status);
  return schema.parse(JSON.parse(text));
}
