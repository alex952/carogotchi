/** What the tests of story 1.2 share. Rows go straight into D1, never through its routes. */
import { expect } from 'vitest';
import { type Browser, SESSION } from './browser';
import { TEST_NOW } from './clock';
import { type Row, rows } from './inspect';
import { MINUTE, securityEvents } from './pin-session';
import {
  type MemberSeed,
  seedClan,
  seedFamily,
  seedFamilyCode,
  seedMember,
  seedSession,
} from './seed';
import { seedWorld, withPass } from './world';

/** AD-12: active Members that fit in a Family. */
export const MAX_ACTIVE_MEMBERS = 12;

/**
 * `seedWorld` with somebody of every role and state. In the first Family: `admin` (clan admin),
 * `tutor` (family admin) and `kid`. In the second: `otherTutor` (family admin), `other` and
 * `retired`.
 */
export async function seedRoles() {
  const world = await seedWorld();
  const tutor = await seedMember(world.familyA.id, { name: 'Tutora', role: 'family_admin' });
  const otherTutor = await seedMember(world.familyB.id, { name: 'Tutor', role: 'family_admin' });
  const retired = await seedMember(world.familyB.id, { name: 'Retirada', retired: true });
  return { ...world, tutor, otherTutor, retired };
}

export interface FamilySeed {
  name: string;
  /** Without one, the Family never had a code. The code is `inventedCode` of its position. */
  code?: 'active' | 'replaced' | 'annulled';
  members?: MemberSeed[];
}

/** A valid code of 10 characters, a different one for each number. */
export const inventedCode = (number: number) => String(number).padStart(10, '0');

/** A Clan with exactly those Families. At most one Member may be `clan_admin`. */
export async function seedClanWith(families: FamilySeed[]) {
  const clan = await seedClan();
  const seeded = [];
  for (const [index, { name, code, members = [] }] of families.entries()) {
    const family = await seedFamily(clan.id, name);
    const text = inventedCode(index);
    seeded.push({
      family,
      code: code && { text, ...(await seedFamilyCode(family.id, text, code)) },
      members: await Promise.all(members.map((member) => seedMember(family.id, member))),
    });
  }
  return { clan, families: seeded };
}

/** Adds invented Members until the Family has `total` active ones. */
export async function fillFamily(familyId: string, total = MAX_ACTIVE_MEMBERS) {
  const active = (await membersOf(familyId)).filter(({ status }) => status === 'active').length;
  for (let number = active + 1; number <= total; number += 1) {
    await seedMember(familyId, { name: `Relleno ${number}` });
  }
}

/**
 * Signs a Member in with a pass of their Family. With a `stale` PIN it was written 10 minutes and
 * 1 ms before `TEST_NOW`: an administration action answers `pin_required`.
 */
export async function signInAs(
  browser: Browser,
  member: { id: string; family_id: string },
  familyCodeId: string,
  pin: 'recent' | 'stale' = 'recent',
) {
  const pass = await withPass(browser, member.family_id, familyCodeId);
  const pinVerifiedAt = pin === 'recent' ? TEST_NOW : TEST_NOW - 10 * MINUTE - 1;
  const session = await seedSession(member.id, pass.id, { pinVerifiedAt });
  browser.jar.set(SESSION, session.token);
  return { pass, session };
}

const rowsWith = async (table: string, column: string, id: string): Promise<Row[]> =>
  (await rows(table)).filter((row) => row[column] === id);

export const membersOf = (familyId: string) => rowsWith('members', 'family_id', familyId);
export const codesOf = (familyId: string) => rowsWith('family_codes', 'family_id', familyId);
export const passesOf = (familyId: string) => rowsWith('device_passes', 'family_id', familyId);
export const sessionsOf = (memberId: string) => rowsWith('sessions', 'member_id', memberId);
/** The Members who entered with a pass: two or more in 30 days make its device shared. */
export const historyOf = (passId: string) =>
  rowsWith('device_pass_members', 'device_pass_id', passId);

export interface ExpectedEvent {
  type: string;
  memberId?: string;
  familyId?: string;
  devicePassId?: string;
  at?: number;
}

/** The whole security record, oldest first. An id that is left out must be `NULL`. */
export async function expectEvents(...expected: ExpectedEvent[]) {
  const events = (await securityEvents()).map(({ id: _id, ...event }) => event);
  expect(events).toEqual(
    expected.map(({ type, memberId, familyId, devicePassId, at = TEST_NOW }) => ({
      type,
      member_id: memberId ?? null,
      family_id: familyId ?? null,
      device_pass_id: devicePassId ?? null,
      occurred_at: at,
    })),
  );
}
