import type { Statement } from '../../store/store';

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
  | 'member_reactivated';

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
