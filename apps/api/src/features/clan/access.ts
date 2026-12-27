import type { Role } from '@caromagotchi/contracts/clan';
import type { Statement, Store } from '../../store/store';
import { hashToken } from './crypto';
import { isSessionAlive, SHARED_DEVICE_WINDOW_MS } from './session-lifetime';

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
  /** The session exists, its Member is active and one of its limits has passed (AD-14). */
  readonly sessionExpired?: true;
  readonly pass?: DevicePass;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const DEVICE_PASS_UNUSED_MS = 180 * DAY_MS;

/** Read on every request, so a change of role or status applies to the next one. */
export async function resolveAccess(
  store: Store,
  tokens: AccessTokens,
  now: number,
): Promise<Access> {
  const [found, pass] = await Promise.all([
    tokens.session ? readSession(store, tokens.session, now) : {},
    tokens.device ? readPass(store, tokens.device, now) : undefined,
  ]);
  return { ...found, pass };
}

async function readSession(
  store: Store,
  token: string,
  now: number,
): Promise<Pick<Access, 'session' | 'sessionExpired'>> {
  const [row] = await store.query<{
    id: string;
    member_id: string;
    family_id: string;
    role: Role;
    pin_temporary: number;
    pin_verified_at: number;
    created_at: number;
    last_used_at: number;
    device_members: number;
  }>(
    `SELECT sessions.id, sessions.member_id, sessions.pin_verified_at,
            sessions.created_at, sessions.last_used_at,
            members.family_id, members.role, members.pin_temporary,
            (SELECT COUNT(*) FROM device_pass_members
             WHERE device_pass_members.device_pass_id = sessions.device_pass_id
               AND device_pass_members.last_entered_at >= sessions.last_used_at - ?
            ) AS device_members
     FROM sessions
     JOIN members ON members.id = sessions.member_id
     WHERE sessions.token_hash = ? AND members.status = 'active'`,
    [SHARED_DEVICE_WINDOW_MS, await hashToken(token)],
  );
  if (!row) return {};
  const life = {
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at,
    deviceMembers: row.device_members,
  };
  if (!isSessionAlive(life, now)) return { sessionExpired: true };
  return {
    session: {
      id: row.id,
      memberId: row.member_id,
      familyId: row.family_id,
      role: row.role,
      mustChoosePin: row.pin_temporary === 1,
      pinVerifiedAt: row.pin_verified_at,
    },
  };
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
