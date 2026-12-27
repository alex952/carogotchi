import type {
  CreateProfileRequest,
  LoginRequest,
  Me,
  ProfilesResponse,
} from '@caromagotchi/contracts/auth';
import type { AvatarId, Role } from '@caromagotchi/contracts/clan';
import { isWeakPin } from '@caromagotchi/contracts/pin';
import { RetryableStoreError, type Statement, type Store } from '../../store/store';
import { ApiError } from '../api-error';
import type { AccessTokens, DevicePass } from './access';
import { hashToken, newPinSalt, newToken, type PepperedCrypto } from './crypto';
import { inheritPassHistory, releasePass } from './device-pass';
import { normaliseFamilyCode, touchFamily } from './family-code';
import { nameKey } from './names';
import {
  BLOCKING_FAILURES,
  PIN_WAIT_MS,
  type PinLockState,
  pinLockOf,
  pinWarningOf,
  WAITING_FAILURES,
} from './pin-lockout';
import { recordSecurityEvent } from './security-log';

export interface Services {
  readonly store: Store;
  readonly peppered: PepperedCrypto;
  readonly now: number;
  /** The cookies as they came: a command closes what they point to, whatever its state. */
  readonly tokens: AccessTokens;
}

export const MAX_ACTIVE_MEMBERS = 12;

/** Returns the token of the new pass. Unknown, replaced, annulled and malformed codes look alike. */
export async function redeemFamilyCode(
  { store, peppered, now, tokens }: Services,
  typedCode: string,
): Promise<string> {
  const code = normaliseFamilyCode(typedCode);
  if (!code) throw new ApiError('family_code_invalid');
  const [found] = await store.query<{ id: string; family_id: string }>(
    "SELECT id, family_id FROM family_codes WHERE code_hmac = ? AND status = 'active'",
    [await peppered.hashFamilyCode(code)],
  );
  if (!found) throw new ApiError('family_code_invalid');

  const token = newToken();
  const passId = crypto.randomUUID();
  const statements: Statement[] = [
    {
      sql: `INSERT INTO device_passes (id, token_hash, family_id, family_code_id, status,
                                       created_at, last_used_at, version)
            VALUES (?, ?, ?, ?, 'active', ?, ?, 1)`,
      params: [passId, await hashToken(token), found.family_id, found.id, now, now],
    },
    ...(await deleteCookieSession(tokens)),
  ];
  if (tokens.device) {
    const previous = await hashToken(tokens.device);
    // A shared device goes on being one, whatever ended its pass (AD-14).
    statements.push(inheritPassHistory(previous, passId), releasePass(previous, now));
  }
  await store.commitBatch({
    guards: [{ name: 'statusIs', table: 'family_codes', id: found.id, status: 'active' }],
    statements,
  });
  return token;
}

/** «Otra familia»: without a session or a pass there is nothing to do. */
export async function releaseDevice(
  store: Store,
  tokens: AccessTokens,
  now: number,
): Promise<void> {
  const statements = await deleteCookieSession(tokens);
  if (tokens.device) statements.push(releasePass(await hashToken(tokens.device), now));
  if (statements.length > 0) await store.commitBatch({ guards: [], statements });
}

/** By name: the order of creation would tell who the clan admin is. */
export async function listProfiles(store: Store, familyId: string): Promise<ProfilesResponse> {
  const rows = await store.query<{ id: string; display_name: string; avatar_id: AvatarId }>(
    `SELECT id, display_name, avatar_id FROM members
     WHERE family_id = ? AND status = 'active'
     ORDER BY display_name_key
     LIMIT ${MAX_ACTIVE_MEMBERS}`,
    [familyId],
  );
  return {
    profiles: rows.map((row) => ({
      id: row.id,
      displayName: row.display_name,
      avatarId: row.avatar_id,
    })),
  };
}

/** An attempt that is already counted as a failure. The right PIN undoes it. */
export interface PinAttempt extends PinLockState {
  /** The PIN that the profile had when the attempt was counted. */
  readonly pinHmac: string;
}

interface PinLockRow {
  readonly role: Role;
  readonly pin_failed_count: number;
  readonly pin_locked_until: number | null;
}

const toLockState = (row: PinLockRow): PinLockState => ({
  role: row.role,
  failedCount: row.pin_failed_count,
  lockedUntil: row.pin_locked_until,
});

/**
 * Counts the attempt, and starts its wait, before the PIN is checked: simultaneous ones can neither
 * share a count nor pass a threshold together. With the one for the PIN inside a session, the only
 * write outside `commitBatch` (AD-23).
 */
export async function reservePinAttempt(
  store: Store,
  { familyId }: DevicePass,
  memberId: string,
  now: number,
): Promise<PinAttempt> {
  const [reserved] = await store.query<PinLockRow & { pin_hmac: string }>(
    `UPDATE members
     SET pin_failed_count = pin_failed_count + 1,
         pin_locked_until = CASE
           WHEN pin_failed_count + 1 < ${WAITING_FAILURES} THEN NULL
           WHEN pin_failed_count + 1 = ${WAITING_FAILURES} THEN ?
           WHEN pin_failed_count + 1 < ${BLOCKING_FAILURES} THEN ?
           WHEN role = 'clan_admin' THEN ?
           ELSE NULL END,
         version = version + 1
     WHERE id = ? AND family_id = ? AND status = 'active'
       AND (pin_locked_until IS NULL OR pin_locked_until <= ?)
       AND (pin_failed_count < ${BLOCKING_FAILURES} OR role = 'clan_admin')
     RETURNING role, pin_failed_count, pin_locked_until, pin_hmac`,
    [
      now + PIN_WAIT_MS.fifth,
      now + PIN_WAIT_MS.sixthToNinth,
      now + PIN_WAIT_MS.fromTenth,
      memberId,
      familyId,
      now,
    ],
  );
  if (reserved) return { ...toLockState(reserved), pinHmac: reserved.pin_hmac };

  const [member] = await store.query<PinLockRow>(
    `SELECT role, pin_failed_count, pin_locked_until FROM members
     WHERE id = ? AND family_id = ? AND status = 'active'`,
    [memberId, familyId],
  );
  if (!member) throw new ApiError('not_found');
  const lock = pinLockOf(toLockState(member), now);
  if (lock) throw new ApiError('pin_locked', lock);
  throw new RetryableStoreError('Another attempt unlocked the profile in between');
}

/** Runs after `reservePinAttempt`. Every attempt reads the PIN again: it may have changed. */
export async function login(
  { store, peppered, now, tokens }: Services,
  pass: DevicePass,
  { memberId, pin }: LoginRequest,
  attempt: PinAttempt,
): Promise<{ me: Me; sessionToken: string }> {
  const member = await readActiveMember(store, memberId);
  if (!member || member.family_id !== pass.familyId) throw new ApiError('not_found');
  const { pin_salt: salt, pin_hmac: pinHmac } = member;
  if (!(await peppered.verifyPin({ memberId, salt, pin }, pinHmac))) {
    // With another PIN by now, this one was not refused because of what the reservation counted.
    const isSamePin = attempt.pinHmac === pinHmac;
    const lock = pinLockOf(attempt, now);
    if (lock) {
      const type = lock.reason === 'wait' ? 'pin_wait_started' : 'pin_blocked';
      const event = { type, memberId, familyId: pass.familyId, devicePassId: pass.id } as const;
      await store.commitBatch({ guards: [], statements: [recordSecurityEvent(event, now)] });
      if (isSamePin) throw new ApiError('pin_locked', lock);
    }
    throw new ApiError('pin_incorrect', isSamePin ? pinWarningOf(attempt) : undefined);
  }

  const session = await openSession(memberId, pass, tokens, now);
  await store.commitBatch({
    guards: [
      { name: 'statusIs', table: 'device_passes', id: pass.id, status: 'active' },
      { name: 'credentialIs', memberId, pinHmac },
    ],
    statements: [
      {
        sql: `UPDATE members
              SET pin_failed_count = 0, pin_locked_until = NULL, version = version + 1
              WHERE id = ?`,
        params: [memberId],
      },
      ...session.statements,
    ],
  });
  return { me: toMe(member), sessionToken: session.token };
}

/** «Soy nuevo»: a Member of the Family of the pass, and their session. */
export async function createProfile(
  { store, peppered, now, tokens }: Services,
  pass: DevicePass,
  { displayName, avatarId, pin }: CreateProfileRequest,
): Promise<{ me: Me; sessionToken: string }> {
  if (isWeakPin(pin)) throw new ApiError('pin_too_weak');
  const { familyId } = pass;
  const key = nameKey(displayName);
  const [family] = await store.query<{
    name: string;
    clan_name: string;
    active_members: number;
    same_name: number;
  }>(
    `SELECT families.name, clans.name AS clan_name,
            (SELECT COUNT(*) FROM members
             WHERE members.family_id = families.id AND members.status = 'active'
            ) AS active_members,
            (SELECT COUNT(*) FROM members
             WHERE members.family_id = families.id AND members.status = 'active'
               AND members.display_name_key = ?
            ) AS same_name
     FROM families
     JOIN clans ON clans.id = families.clan_id
     WHERE families.id = ?`,
    [key, familyId],
  );
  // A pass always belongs to a Family, and no Family is ever deleted.
  if (!family) throw new ApiError('unauthenticated');
  if (family.active_members >= MAX_ACTIVE_MEMBERS) throw new ApiError('family_full');
  if (family.same_name > 0) throw new ApiError('name_taken');

  const memberId = crypto.randomUUID();
  const salt = newPinSalt();
  const pinHmac = await peppered.hashPin({ memberId, salt, pin });
  const session = await openSession(memberId, pass, tokens, now);
  await store.commitBatch({
    guards: [
      { name: 'statusIs', table: 'device_passes', id: pass.id, status: 'active' },
      { name: 'activeMembersBelow', familyId, max: MAX_ACTIVE_MEMBERS },
    ],
    statements: [
      {
        sql: `INSERT INTO members (id, family_id, display_name, display_name_key, avatar_id, role,
                                   status, pin_salt, pin_hmac, pin_temporary, created_at, version)
              VALUES (?, ?, ?, ?, ?, 'member', 'active', ?, ?, 0, ?, 1)`,
        params: [memberId, familyId, displayName, key, avatarId, salt, pinHmac, now],
      },
      // The anchor of the places of the Family (E01-REQ-131).
      touchFamily(familyId),
      ...session.statements,
      recordSecurityEvent(
        { type: 'member_joined', memberId, familyId, devicePassId: pass.id },
        now,
      ),
    ],
  });
  return {
    me: {
      id: memberId,
      displayName,
      avatarId,
      role: 'member',
      family: { id: familyId, name: family.name },
      clanName: family.clan_name,
      mustChoosePin: false,
    },
    sessionToken: session.token,
  };
}

/** What a batch needs to leave the browser with a session of that Member and no other. */
async function openSession(
  memberId: string,
  pass: DevicePass,
  tokens: AccessTokens,
  now: number,
): Promise<{ token: string; statements: Statement[] }> {
  const token = newToken();
  const statements = [
    ...(await deleteCookieSession(tokens)),
    // One session per browser (AD-14), also when two logins started without a cookie to close.
    { sql: 'DELETE FROM sessions WHERE device_pass_id = ?', params: [pass.id] },
    {
      sql: `INSERT INTO sessions (id, token_hash, member_id, device_pass_id, created_at,
                                  last_used_at, pin_verified_at, version)
            VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      params: [crypto.randomUUID(), await hashToken(token), memberId, pass.id, now, now, now],
    },
    // What makes a device shared (AD-14).
    {
      sql: `INSERT INTO device_pass_members (device_pass_id, member_id, last_entered_at)
            VALUES (?, ?, ?)
            ON CONFLICT (device_pass_id, member_id)
            DO UPDATE SET last_entered_at = excluded.last_entered_at`,
      params: [pass.id, memberId, now],
    },
  ];
  return { token, statements };
}

export async function logout(store: Store, tokens: AccessTokens): Promise<void> {
  const statements = await deleteCookieSession(tokens);
  if (statements.length > 0) await store.commitBatch({ guards: [], statements });
}

export async function readMe(store: Store, memberId: string): Promise<Me> {
  return toMe(await readOneself(store, memberId));
}

export interface ActiveMember {
  readonly id: string;
  readonly display_name: string;
  readonly avatar_id: AvatarId;
  readonly role: Role;
  readonly family_id: string;
  readonly family_name: string;
  readonly clan_name: string;
  // The schema gives every active Member a PIN.
  readonly pin_salt: string;
  readonly pin_hmac: string;
  readonly pin_temporary: number;
  readonly version: number;
}

/** Checks the status again: the Member may have been retired since `resolveAccess` read it. */
export async function readActiveMember(
  store: Store,
  id: string,
): Promise<ActiveMember | undefined> {
  const [member] = await store.query<ActiveMember>(
    `SELECT members.id, members.display_name, members.avatar_id, members.role, members.family_id,
            members.pin_salt, members.pin_hmac, members.pin_temporary, members.version,
            families.name AS family_name, clans.name AS clan_name
     FROM members
     JOIN families ON families.id = members.family_id
     JOIN clans ON clans.id = families.clan_id
     WHERE members.id = ? AND members.status = 'active'`,
    [id],
  );
  return member;
}

/** Retired after the session was read: there is no session any more. */
export async function readOneself(store: Store, memberId: string): Promise<ActiveMember> {
  const member = await readActiveMember(store, memberId);
  if (!member) throw new ApiError('unauthenticated');
  return member;
}

export const toMe = (member: ActiveMember): Me => ({
  id: member.id,
  displayName: member.display_name,
  avatarId: member.avatar_id,
  role: member.role,
  family: { id: member.family_id, name: member.family_name },
  clanName: member.clan_name,
  mustChoosePin: member.pin_temporary === 1,
});

async function deleteCookieSession({ session }: AccessTokens): Promise<Statement[]> {
  if (!session) return [];
  return [{ sql: 'DELETE FROM sessions WHERE token_hash = ?', params: [await hashToken(session)] }];
}
