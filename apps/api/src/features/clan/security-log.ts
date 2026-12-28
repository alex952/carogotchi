import type { Statement, Store } from '../../store/store';
import { ApiError } from '../api-error';
import type { AccessTokens } from './access';
import { hashToken } from './crypto';

/** The closed list of AD-31. A story that records something else adds its types here. */
export type SecurityEventType =
  | 'pin_wait_started'
  | 'pin_blocked'
  | 'clan_bootstrapped'
  | 'clan_admin_pin_reset'
  | 'family_created'
  | 'family_code_issued'
  | 'family_code_annulled'
  | 'family_sessions_closed'
  | 'member_role_changed'
  | 'member_joined'
  | 'clan_renamed'
  | 'member_added'
  | 'member_renamed'
  | 'member_pin_reset'
  | 'member_retired'
  | 'member_reactivated'
  /** An administrator, that of another. The Member is its owner. */
  | 'carogotchi_renamed';

/** Ids only. One that does not apply is `null`. */
export interface SecurityEvent {
  readonly type: SecurityEventType;
  /** The Member affected, not the one who acts. */
  readonly memberId: string | null;
  /** The Family of that Member, or the one managed. */
  readonly familyId: string | null;
  /** The pass that the request came from. */
  readonly devicePassId: string | null;
}

/** The pass of the session, which may have been annulled since: it is where the request comes from. */
export async function passOfSession(store: Store, tokens: AccessTokens): Promise<string> {
  const [session] = await store.query<{ device_pass_id: string }>(
    'SELECT device_pass_id FROM sessions WHERE token_hash = ?',
    [await hashToken(tokens.session ?? '')],
  );
  if (!session) throw new ApiError('unauthenticated');
  return session.device_pass_id;
}

/** Goes in the batch of the command that it records, so that neither is saved without the other. */
export function recordSecurityEvent(
  { type, memberId, familyId, devicePassId }: SecurityEvent,
  now: number,
): Statement {
  return {
    sql: `INSERT INTO security_events (id, type, member_id, family_id, device_pass_id, occurred_at)
          VALUES (?, ?, ?, ?, ?, ?)`,
    params: [crypto.randomUUID(), type, memberId, familyId, devicePassId, now],
  };
}
