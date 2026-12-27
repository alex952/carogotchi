/** What the commands that add or change a Member share, whoever sends them. */
import type { AvatarId, Role } from '@caromagotchi/contracts/clan';
import type { Statement, Store } from '../../store/store';
import { ApiError } from '../api-error';
import { nameKey } from './names';

export const MAX_ACTIVE_MEMBERS = 12;

/**
 * Refuses when the Family is full and then when the name is taken, in the order of the design.
 * The batch still needs `activeMembersBelow` and `touchFamily`: this is what explains the refusal.
 */
export async function requirePlace(
  store: Store,
  familyId: string,
  displayName: string,
): Promise<{ familyName: string; clanName: string }> {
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
    [nameKey(displayName), familyId],
  );
  // The pass or the policy found the Family, and none is ever deleted.
  if (!family) throw new ApiError('not_found');
  if (family.active_members >= MAX_ACTIVE_MEMBERS) throw new ApiError('family_full');
  if (family.same_name > 0) throw new ApiError('name_taken');
  return { familyName: family.name, clanName: family.clan_name };
}

/** For a Member who changes their name: their own is not taken. */
export async function requireFreeName(
  store: Store,
  { id, familyId }: { readonly id: string; readonly familyId: string },
  displayName: string,
): Promise<void> {
  const others = await store.query(
    `SELECT id FROM members
     WHERE family_id = ? AND status = 'active' AND display_name_key = ? AND id <> ?`,
    [familyId, nameKey(displayName), id],
  );
  if (others.length > 0) throw new ApiError('name_taken');
}

interface NewMember {
  readonly id: string;
  readonly familyId: string;
  readonly displayName: string;
  readonly avatarId: AvatarId;
  readonly role: Role;
  readonly credential: StoredPin;
  /** Somebody else knows the PIN: the Member has to choose another. */
  readonly pinTemporary: boolean;
}

/** What the database keeps of a PIN. */
interface StoredPin {
  readonly salt: string;
  readonly pinHmac: string;
}

export function insertMember(member: NewMember, now: number): Statement {
  const { id, familyId, displayName, avatarId, role, credential, pinTemporary } = member;
  return {
    sql: `INSERT INTO members (id, family_id, display_name, display_name_key, avatar_id, role,
                               status, pin_salt, pin_hmac, pin_temporary, created_at, version)
          VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, 1)`,
    params: [
      id,
      familyId,
      displayName,
      nameKey(displayName),
      avatarId,
      role,
      credential.salt,
      credential.pinHmac,
      pinTemporary ? 1 : 0,
      now,
    ],
  };
}

/** A temporary PIN in the place of the one they had. It ends their wait or block and sessions. */
export const replacePin = (memberId: string, { salt, pinHmac }: StoredPin): Statement[] => [
  {
    sql: `UPDATE members
          SET pin_salt = ?, pin_hmac = ?, pin_temporary = 1,
              pin_failed_count = 0, pin_locked_until = NULL, version = version + 1
          WHERE id = ?`,
    params: [salt, pinHmac, memberId],
  },
  closeSessionsOf(memberId),
];

export const closeSessionsOf = (memberId: string): Statement => ({
  sql: 'DELETE FROM sessions WHERE member_id = ?',
  params: [memberId],
});
