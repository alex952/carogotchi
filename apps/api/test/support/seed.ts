/** Inserts invented rows straight into D1, for states that no route can reach. */
import { TEST_NOW } from './clock';
import { testEnv } from './env';
import type { Row } from './inspect';
import { INVENTED_CLAN_NAME, INVENTED_FAMILY_NAMES } from './invented-names';
import { createPepperedCrypto, hashToken, newPinSalt, newToken } from './seams';
import { TEST_SECRETS } from './secrets';

const peppered = createPepperedCrypto(TEST_SECRETS.AUTH_PEPPER);

const insert = <Values extends Row>(table: string, values: Values) =>
  insertRow(table, { created_at: TEST_NOW, ...values });

async function insertRow<Values extends Row>(table: string, values: Values) {
  const row = { id: crypto.randomUUID() as string, version: 1, ...values };
  const columns = Object.keys(row);
  const marks = columns.map(() => '?');
  await testEnv.DB.prepare(`INSERT INTO ${table} (${columns}) VALUES (${marks})`)
    .bind(...Object.values(row))
    .run();
  return row;
}

export const seedClan = () => insert('clans', { singleton: 1, name: INVENTED_CLAN_NAME });

export const seedFamily = (clanId: string, name: string = INVENTED_FAMILY_NAMES[0]) =>
  insert('families', { clan_id: clanId, name, name_key: name.toLowerCase() });

/** `code` has 10 characters, without the hyphen. */
export const seedFamilyCode = async (
  familyId: string,
  code: string,
  status: 'active' | 'replaced' | 'annulled' = 'active',
) =>
  insert('family_codes', {
    family_id: familyId,
    code_hmac: await peppered.hashFamilyCode(code),
    status,
    ended_at: status === 'active' ? null : TEST_NOW,
  });

export interface MemberSeed {
  name?: string;
  avatarId?: string;
  role?: 'member' | 'family_admin' | 'clan_admin';
  pin?: string;
  temporaryPin?: boolean;
  failedCount?: number;
  /** The instant until which it waits. */
  lockedUntil?: number;
  /** A retired Member has no PIN, and an open period of retirement. */
  retired?: boolean;
  /** When that period started; `TEST_NOW` if it is left out. */
  retiredAt?: number;
  /** `TEST_NOW` if it is left out. */
  createdAt?: number;
}

export async function seedMember(familyId: string, seed: MemberSeed = {}) {
  const { name = 'Inventado', role = 'member', pin = '4071', retired = false } = seed;
  const id = crypto.randomUUID();
  const salt = newPinSalt();
  const member = await insert('members', {
    id,
    family_id: familyId,
    display_name: name,
    display_name_key: name.toLowerCase(),
    avatar_id: seed.avatarId ?? 'avatar-1',
    role,
    status: retired ? 'retired' : 'active',
    pin_salt: retired ? null : salt,
    pin_hmac: retired ? null : await peppered.hashPin({ memberId: id, salt, pin }),
    pin_temporary: seed.temporaryPin ? 1 : 0,
    pin_failed_count: seed.failedCount ?? 0,
    pin_locked_until: seed.lockedUntil ?? null,
    created_at: seed.createdAt ?? TEST_NOW,
  });
  if (retired) await seedRetirement(id, seed.retiredAt);
  return member;
}

/** A period of retirement: open, unless it says when it ended. A Member has one open at most. */
export const seedRetirement = (
  memberId: string,
  retiredAt: number = TEST_NOW,
  reactivatedAt: number | null = null,
) =>
  insertRow('member_retirements', {
    member_id: memberId,
    retired_at: retiredAt,
    reactivated_at: reactivatedAt,
  });

/** `token` is the value of the `__Host-device` cookie. */
export async function seedDevicePass(
  familyId: string,
  familyCodeId: string,
  status: 'active' | 'annulled' | 'released' = 'active',
) {
  const token = newToken();
  const row = await insert('device_passes', {
    token_hash: await hashToken(token),
    family_id: familyId,
    family_code_id: familyCodeId,
    status,
    last_used_at: TEST_NOW,
    ended_at: status === 'active' ? null : TEST_NOW,
  });
  return { ...row, token };
}

export interface SessionSeed {
  createdAt?: number;
  lastUsedAt?: number;
  pinVerifiedAt?: number;
}

/** `token` is the value of the `__Host-session` cookie. */
export async function seedSession(
  memberId: string,
  devicePassId: string,
  { createdAt = TEST_NOW, lastUsedAt = TEST_NOW, pinVerifiedAt = TEST_NOW }: SessionSeed = {},
) {
  const token = newToken();
  const row = await insert('sessions', {
    token_hash: await hashToken(token),
    member_id: memberId,
    device_pass_id: devicePassId,
    created_at: createdAt,
    last_used_at: lastUsedAt,
    pin_verified_at: pinVerifiedAt,
  });
  return { ...row, token };
}
