import type { Role } from '@caromagotchi/contracts/clan';
import type { Statement, Store } from '../../store/store';
import { hashToken } from './crypto';

/** Raw tokens of the access cookies. They may belong to nothing, or to something that expired. */
export interface AccessTokens {
  readonly session?: string;
  readonly device?: string;
}

export interface DevicePass {
  readonly id: string;
  readonly familyId: string;
}

/** What the tokens of a request are worth right now. A part that is not valid is absent. */
export interface Access {
  readonly session?: {
    readonly id: string;
    readonly memberId: string;
    readonly familyId: string;
    readonly role: Role;
    readonly mustChoosePin: boolean;
    readonly pinVerifiedAt: number;
  };
  readonly pass?: DevicePass;
}

const DEVICE_PASS_UNUSED_MS = 180 * 24 * 60 * 60 * 1000;

/** Read on every request, so a change of role or status applies to the next one. */
export async function resolveAccess(
  store: Store,
  tokens: AccessTokens,
  now: number,
): Promise<Access> {
  const [session, pass] = await Promise.all([
    tokens.session ? readSession(store, tokens.session) : undefined,
    tokens.device ? readPass(store, tokens.device, now) : undefined,
  ]);
  return { session, pass };
}

/** How long a session lasts arrives with story 1.4. */
async function readSession(store: Store, token: string): Promise<Access['session']> {
  const [row] = await store.query<{
    id: string;
    member_id: string;
    family_id: string;
    role: Role;
    pin_temporary: number;
    pin_verified_at: number;
  }>(
    `SELECT sessions.id, sessions.member_id, sessions.pin_verified_at,
            members.family_id, members.role, members.pin_temporary
     FROM sessions
     JOIN members ON members.id = sessions.member_id
     WHERE sessions.token_hash = ? AND members.status = 'active'`,
    [await hashToken(token)],
  );
  return (
    row && {
      id: row.id,
      memberId: row.member_id,
      familyId: row.family_id,
      role: row.role,
      mustChoosePin: row.pin_temporary === 1,
      pinVerifiedAt: row.pin_verified_at,
    }
  );
}

async function readPass(store: Store, token: string, now: number): Promise<Access['pass']> {
  const [row] = await store.query<{ id: string; family_id: string }>(
    `SELECT id, family_id FROM device_passes
     WHERE token_hash = ? AND status = 'active' AND last_used_at > ?`,
    [await hashToken(token), now - DEVICE_PASS_UNUSED_MS],
  );
  return row && { id: row.id, familyId: row.family_id };
}

/** Both at once, so whoever plays every day keeps the pass without seeing the profile list. */
export async function renewAccess(
  store: Store,
  { session, pass }: Access,
  now: number,
): Promise<void> {
  const statements: Statement[] = [];
  if (session) {
    statements.push({
      sql: 'UPDATE sessions SET last_used_at = ?, version = version + 1 WHERE id = ?',
      params: [now, session.id],
    });
  }
  if (pass) {
    statements.push({
      sql: `UPDATE device_passes SET last_used_at = ?, version = version + 1
            WHERE id = ? AND status = 'active'`,
      params: [now, pass.id],
    });
  }
  if (statements.length > 0) await store.commitBatch({ guards: [], statements });
}
