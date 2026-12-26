import type { LoginRequest, Me, ProfilesResponse } from '@caromagotchi/contracts/auth';
import type { AvatarId, Role } from '@caromagotchi/contracts/clan';
import { RetryableStoreError, type Statement, type Store } from '../../store/store';
import { ApiError } from '../api-error';
import type { AccessTokens, DevicePass } from './access';
import { hashToken, isWeakPin, newPinSalt, newToken, type PepperedCrypto } from './crypto';
import { normaliseFamilyCode } from './family-code';
import type { PinLockState } from './pin-lockout';

interface Services {
  readonly store: Store;
  readonly peppered: PepperedCrypto;
  readonly now: number;
  /** The cookies as they came: a command closes what they point to, whatever its state. */
  readonly tokens: AccessTokens;
}

const MAX_ACTIVE_MEMBERS = 12;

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
  const statements: Statement[] = [
    {
      sql: `INSERT INTO device_passes (id, token_hash, family_id, family_code_id, status,
                                       created_at, last_used_at, version)
            VALUES (?, ?, ?, ?, 'active', ?, ?, 1)`,
      params: [crypto.randomUUID(), await hashToken(token), found.family_id, found.id, now, now],
    },
    ...(await deleteCookieSession(tokens)),
  ];
  if (tokens.device) {
    statements.push({
      sql: `UPDATE device_passes SET status = 'released', ended_at = ?, version = version + 1
            WHERE token_hash = ? AND status = 'active'`,
      params: [now, await hashToken(tokens.device)],
    });
  }
  await store.commitBatch({
    guards: [{ name: 'statusIs', table: 'family_codes', id: found.id, status: 'active' }],
    statements,
  });
  return token;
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

/**
 * Counts the attempt before the PIN is checked, so that simultaneous ones cannot share a count.
 * With the one for the PIN inside a session, the only write outside `commitBatch` (AD-23).
 * Story 1.4 adds the waits and the lock to this statement, and `pinLockOf` reads what it returns.
 */
export async function reservePinAttempt(
  store: Store,
  { familyId }: DevicePass,
  memberId: string,
): Promise<PinLockState> {
  const [reserved] = await store.query<{
    role: Role;
    pin_failed_count: number;
    pin_locked_until: number | null;
  }>(
    `UPDATE members SET pin_failed_count = pin_failed_count + 1, version = version + 1
     WHERE id = ? AND family_id = ? AND status = 'active'
     RETURNING role, pin_failed_count, pin_locked_until`,
    [memberId, familyId],
  );
  if (!reserved) throw new ApiError('not_found');
  return {
    role: reserved.role,
    failedCount: reserved.pin_failed_count,
    lockedUntil: reserved.pin_locked_until,
  };
}

/** Runs after `reservePinAttempt`. Every attempt reads the PIN again: it may have changed. */
export async function login(
  { store, peppered, now, tokens }: Services,
  pass: DevicePass,
  { memberId, pin }: LoginRequest,
): Promise<{ me: Me; sessionToken: string }> {
  const member = await readActiveMember(store, memberId);
  if (!member || member.family_id !== pass.familyId) throw new ApiError('not_found');
  const { pin_salt: salt, pin_hmac: pinHmac } = member;
  if (!(await peppered.verifyPin({ memberId, salt, pin }, pinHmac))) {
    throw new ApiError('pin_incorrect');
  }

  const sessionToken = newToken();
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
      ...(await deleteCookieSession(tokens)),
      // One session per browser (AD-14), also when two logins started without a cookie to close.
      { sql: 'DELETE FROM sessions WHERE device_pass_id = ?', params: [pass.id] },
      {
        sql: `INSERT INTO sessions (id, token_hash, member_id, device_pass_id, created_at,
                                    last_used_at, pin_verified_at, version)
              VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        params: [
          crypto.randomUUID(),
          await hashToken(sessionToken),
          memberId,
          pass.id,
          now,
          now,
          now,
        ],
      },
    ],
  });
  return { me: toMe(member), sessionToken };
}

export async function logout(store: Store, tokens: AccessTokens): Promise<void> {
  const statements = await deleteCookieSession(tokens);
  if (statements.length > 0) await store.commitBatch({ guards: [], statements });
}

export async function readMe(store: Store, memberId: string): Promise<Me> {
  const member = await readActiveMember(store, memberId);
  // Retired after the session was read.
  if (!member) throw new ApiError('unauthenticated');
  return toMe(member);
}

/** Keeps only the session that chooses: whoever entered with the temporary PIN loses access. */
export async function choosePin(
  { store, peppered, now, tokens }: Services,
  memberId: string,
  newPin: string,
): Promise<void> {
  const member = await readActiveMember(store, memberId);
  // Somebody was faster than this request: the policy explains it when the command starts again.
  if (!member || !tokens.session || member.pin_temporary !== 1) {
    throw new RetryableStoreError('The temporary PIN is gone');
  }
  if (isWeakPin(newPin)) throw new ApiError('pin_too_weak');

  const salt = newPinSalt();
  const pinHmac = await peppered.hashPin({ memberId, salt, pin: newPin });
  const currentSession = await hashToken(tokens.session);
  await store.commitBatch({
    guards: [{ name: 'credentialIs', memberId, pinHmac: member.pin_hmac }],
    statements: [
      {
        sql: `UPDATE members
              SET pin_salt = ?, pin_hmac = ?, pin_temporary = 0, version = version + 1
              WHERE id = ?`,
        params: [salt, pinHmac, memberId],
      },
      {
        sql: 'DELETE FROM sessions WHERE member_id = ? AND token_hash <> ?',
        params: [memberId, currentSession],
      },
      {
        sql: `UPDATE sessions
              SET pin_failed_count = 0, pin_verified_at = ?, version = version + 1
              WHERE token_hash = ?`,
        params: [now, currentSession],
      },
    ],
  });
}

interface ActiveMember {
  readonly id: string;
  readonly display_name: string;
  readonly avatar_id: AvatarId;
  readonly role: Role;
  readonly family_id: string;
  readonly family_name: string;
  // The schema gives every active Member a PIN.
  readonly pin_salt: string;
  readonly pin_hmac: string;
  readonly pin_temporary: number;
}

/** Checks the status again: the Member may have been retired since `resolveAccess` read it. */
async function readActiveMember(store: Store, id: string): Promise<ActiveMember | undefined> {
  const [member] = await store.query<ActiveMember>(
    `SELECT members.id, members.display_name, members.avatar_id, members.role, members.family_id,
            members.pin_salt, members.pin_hmac, members.pin_temporary, families.name AS family_name
     FROM members
     JOIN families ON families.id = members.family_id
     WHERE members.id = ? AND members.status = 'active'`,
    [id],
  );
  return member;
}

const toMe = (member: ActiveMember): Me => ({
  id: member.id,
  displayName: member.display_name,
  avatarId: member.avatar_id,
  role: member.role,
  family: { id: member.family_id, name: member.family_name },
  mustChoosePin: member.pin_temporary === 1,
});

async function deleteCookieSession({ session }: AccessTokens): Promise<Statement[]> {
  if (!session) return [];
  return [{ sql: 'DELETE FROM sessions WHERE token_hash = ?', params: [await hashToken(session)] }];
}
