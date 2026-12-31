/** Who is in the Clan, for any Member. Only the active ones (AD-20), but for one. It never writes. */
import type { Profile } from '@caromagotchi/contracts/auth';
import { readWholeByIds } from '../../store/read-whole';
import type { Store } from '../../store/store';

/** One for each active Member and one for each Family without anybody. */
const MAX_ROWS = 500;

export interface RosterFamily {
  readonly id: string;
  readonly name: string;
  /** For whoever orders them. It is not sent. */
  readonly nameKey: string;
  /** By `display_name_key` and `id`. Empty when nobody of the Family is active. */
  readonly members: readonly Profile[];
}

/** Every Family by `name_key` and `id`, also those without anybody. One query, with a `LIMIT` of 500. */
export async function listRoster(store: Store): Promise<readonly RosterFamily[]> {
  const rows = await store.query<{
    family_id: string;
    name: string;
    name_key: string;
    /** Null, as the other two, in the only row of a Family without anybody. */
    member_id: string | null;
    display_name: string;
    avatar_id: Profile['avatarId'];
  }>(
    `SELECT families.id AS family_id, families.name, families.name_key, members.id AS member_id,
       members.display_name, members.avatar_id
     FROM families
     LEFT JOIN members ON members.family_id = families.id AND members.status = 'active'
     ORDER BY families.name_key, families.id, members.display_name_key, members.id
     LIMIT ?`,
    [MAX_ROWS],
  );
  const families = new Map<string, RosterFamily & { readonly members: Profile[] }>();
  for (const row of rows) {
    const family = families.get(row.family_id) ?? {
      id: row.family_id,
      name: row.name,
      nameKey: row.name_key,
      members: [],
    };
    families.set(family.id, family);
    if (row.member_id !== null) {
      const { member_id: id, display_name: displayName, avatar_id: avatarId } = row;
      family.members.push({ id, displayName, avatarId });
    }
  }
  return [...families.values()];
}

/**
 * How those Members are called now, by id, also the retired ones: what they did stays in the Muro with
 * their name (AD-20). One query for up to 90 ids, and none without any.
 */
export async function describeMembers(
  store: Store,
  ids: readonly string[],
): Promise<ReadonlyMap<string, Profile>> {
  const rows = await readWholeByIds<{
    id: string;
    display_name: string;
    avatar_id: Profile['avatarId'];
  }>(
    store,
    ids,
    (marks) => `SELECT id, display_name, avatar_id FROM members WHERE id IN (${marks})`,
  );
  return new Map(
    rows.map(({ id, display_name: displayName, avatar_id: avatarId }) => [
      id,
      { id, displayName, avatarId },
    ]),
  );
}

export interface RosterMember extends Profile {
  readonly family: { readonly id: string; readonly name: string };
}

/** `null` if there is no such Member or they are retired. */
export async function readRosterMember(
  store: Store,
  memberId: string,
): Promise<RosterMember | null> {
  const [row] = await store.query<{
    id: string;
    display_name: string;
    avatar_id: Profile['avatarId'];
    family_id: string;
    family_name: string;
  }>(
    `SELECT members.id, members.display_name, members.avatar_id, families.id AS family_id,
       families.name AS family_name
     FROM members JOIN families ON families.id = members.family_id
     WHERE members.id = ? AND members.status = 'active'`,
    [memberId],
  );
  if (!row) return null;
  return {
    id: row.id,
    displayName: row.display_name,
    avatarId: row.avatar_id,
    family: { id: row.family_id, name: row.family_name },
  };
}
