/** Statements for a device pass that stops giving access. Its row always stays (AD-12, AD-14). */
import type { Statement } from '../../store/store';

/** For «Otra familia» and for a new redemption. A pass that already ended does not change. */
export function releasePass(tokenHash: string, now: number): Statement {
  return {
    sql: `UPDATE device_passes SET status = 'released', ended_at = ?, version = version + 1
          WHERE token_hash = ? AND status = 'active'`,
    params: [now, tokenHash],
  };
}

/** All the passes of a Family, the released ones too, which keep the instant at which they ended. */
export function annulFamilyPasses(familyId: string, now: number): Statement {
  return {
    sql: `UPDATE device_passes
          SET status = 'annulled', ended_at = COALESCE(ended_at, ?), version = version + 1
          WHERE family_id = ? AND status <> 'annulled'`,
    params: [now, familyId],
  };
}

/**
 * Gives a new pass the shared-device history of the one that the browser presented, whatever the
 * state of that one (E01-REQ-132). It goes after the statement that inserts the new pass.
 */
export function inheritPassHistory(previousTokenHash: string, newPassId: string): Statement {
  return {
    sql: `INSERT INTO device_pass_members (device_pass_id, member_id, last_entered_at)
          SELECT ?, device_pass_members.member_id, device_pass_members.last_entered_at
          FROM device_pass_members
          JOIN device_passes ON device_passes.id = device_pass_members.device_pass_id
          WHERE device_passes.token_hash = ?`,
    params: [newPassId, previousTokenHash],
  };
}
