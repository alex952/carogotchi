/** What a Member changes of themselves: name, avatar and PIN. */
import type {
  ChangePinRequest,
  Me,
  UpdateProfileRequest,
  VerifyPinRequest,
} from '@caromagotchi/contracts/auth';
import { isWeakPin } from '@caromagotchi/contracts/pin';
import { RetryableStoreError, type Statement, type Store } from '../../store/store';
import { ApiError } from '../api-error';
import type { AccessTokens } from './access';
import { hashToken, newPinSalt } from './crypto';
import { type ActiveMember, readActiveMember, type Services, toMe } from './entry';
import { nameKey } from './names';

/** Failures in a row, inside a session, that close it (AD-13). */
const CLOSING_FAILURES = 5;

/** Only what `changes` holds. */
export async function updateProfile(
  { store }: Services,
  memberId: string,
  changes: UpdateProfileRequest,
): Promise<Me> {
  const member = await readOneself(store, memberId);
  const displayName = changes.displayName ?? member.display_name;
  const avatarId = changes.avatarId ?? member.avatar_id;
  const key = nameKey(displayName);
  const others = await store.query(
    `SELECT id FROM members
     WHERE family_id = ? AND status = 'active' AND display_name_key = ? AND id <> ?`,
    [member.family_id, key, memberId],
  );
  if (others.length > 0) throw new ApiError('name_taken');

  await store.commitBatch({
    guards: [
      { name: 'memberActive', memberId },
      { name: 'versionIs', table: 'members', id: memberId, version: member.version },
    ],
    statements: [
      {
        sql: `UPDATE members
              SET display_name = ?, display_name_key = ?, avatar_id = ?, version = version + 1
              WHERE id = ?`,
        params: [displayName, key, avatarId, memberId],
      },
    ],
  });
  return toMe({ ...member, display_name: displayName, avatar_id: avatarId });
}

/** Keeps only the session that chooses: whoever entered with the temporary PIN loses access. */
export async function choosePin(
  services: Services,
  memberId: string,
  newPin: string,
): Promise<void> {
  const member = await readActiveMember(services.store, memberId);
  // Somebody was faster than this request: the policy explains it when the command starts again.
  if (member?.pin_temporary !== 1) throw new RetryableStoreError('The temporary PIN is gone');
  if (isWeakPin(newPin)) throw new ApiError('pin_too_weak');
  await savePin(services, member, newPin);
}

/** An attempt to write the PIN inside a session, already counted as a failure. */
export interface SessionPinAttempt {
  /** Failures in a row in this session, with this one. */
  readonly failedCount: number;
}

/**
 * Counts the attempt before the PIN is checked, like `reservePinAttempt` and outside `commitBatch`
 * for the same reason (AD-23). The count is of the session: the profile and its wait do not change.
 */
export async function reserveSessionPinAttempt(
  store: Store,
  tokens: AccessTokens,
): Promise<SessionPinAttempt> {
  const [reserved] = await store.query<{ pin_failed_count: number }>(
    `UPDATE sessions SET pin_failed_count = pin_failed_count + 1, version = version + 1
     WHERE token_hash = ? AND pin_failed_count < ${CLOSING_FAILURES}
     RETURNING pin_failed_count`,
    [await sessionHash(tokens)],
  );
  if (!reserved) return closeSession(store, tokens);
  return { failedCount: reserved.pin_failed_count };
}

/** A weak PIN is refused before the attempt counts: nobody has failed anything. */
export async function reservePinChange(
  store: Store,
  tokens: AccessTokens,
  { newPin }: ChangePinRequest,
): Promise<SessionPinAttempt> {
  if (isWeakPin(newPin)) throw new ApiError('pin_too_weak');
  return reserveSessionPinAttempt(store, tokens);
}

/** Opens the time in which the Member can administer. */
export async function verifyPin(
  services: Services,
  memberId: string,
  { pin }: VerifyPinRequest,
  attempt: SessionPinAttempt,
): Promise<void> {
  const member = await checkSessionPin(services, memberId, pin, attempt);
  await services.store.commitBatch({
    guards: [{ name: 'credentialIs', memberId, pinHmac: member.pin_hmac }],
    statements: [pinWritten(await sessionHash(services.tokens), services.now)],
  });
}

/** Keeps only the session that changes it. */
export async function changePin(
  services: Services,
  memberId: string,
  { currentPin, newPin }: ChangePinRequest,
  attempt: SessionPinAttempt,
): Promise<void> {
  await savePin(services, await checkSessionPin(services, memberId, currentPin, attempt), newPin);
}

/** Never says how many attempts are left (E01-REQ-153). */
async function checkSessionPin(
  { store, peppered, tokens }: Services,
  memberId: string,
  pin: string,
  { failedCount }: SessionPinAttempt,
): Promise<ActiveMember> {
  const member = await readOneself(store, memberId);
  const { pin_salt: salt, pin_hmac: pinHmac } = member;
  if (await peppered.verifyPin({ memberId, salt, pin }, pinHmac)) return member;
  if (failedCount >= CLOSING_FAILURES) return closeSession(store, tokens);
  throw new ApiError('pin_incorrect');
}

async function closeSession(store: Store, tokens: AccessTokens): Promise<never> {
  await store.commitBatch({
    guards: [],
    statements: [
      { sql: 'DELETE FROM sessions WHERE token_hash = ?', params: [await sessionHash(tokens)] },
    ],
  });
  throw new ApiError('unauthenticated');
}

async function savePin(
  { store, peppered, now, tokens }: Services,
  { id: memberId, pin_hmac: previous }: ActiveMember,
  pin: string,
): Promise<void> {
  const salt = newPinSalt();
  const pinHmac = await peppered.hashPin({ memberId, salt, pin });
  const currentSession = await sessionHash(tokens);
  await store.commitBatch({
    guards: [{ name: 'credentialIs', memberId, pinHmac: previous }],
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
      pinWritten(currentSession, now),
    ],
  });
}

const pinWritten = (tokenHash: string, now: number): Statement => ({
  sql: `UPDATE sessions
        SET pin_failed_count = 0, pin_verified_at = ?, version = version + 1
        WHERE token_hash = ?`,
  params: [now, tokenHash],
});

/** The policy has already refused whoever has no session; the check gives the compiler its proof. */
async function sessionHash({ session }: AccessTokens): Promise<string> {
  if (!session) throw new ApiError('unauthenticated');
  return hashToken(session);
}

/** Retired after the session was read: there is no session any more. */
async function readOneself(store: Store, memberId: string): Promise<ActiveMember> {
  const member = await readActiveMember(store, memberId);
  if (!member) throw new ApiError('unauthenticated');
  return member;
}
