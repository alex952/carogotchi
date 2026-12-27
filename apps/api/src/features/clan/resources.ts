/** What the `{id}` of a route points to, for the policy to judge. */
import type { Role } from '@caromagotchi/contracts/clan';
import type { Store } from '../../store/store';

/** Empty when there is no such Family. An `id` that is not a UUID matches none. */
export async function loadFamily(store: Store, id: string) {
  const [family] = await store.query<{ id: string; version: number }>(
    'SELECT id, version FROM families WHERE id = ?',
    [id],
  );
  return family ? { familyId: family.id, version: family.version } : {};
}

/** Empty also for a retired Member: nobody can tell that one from an id that never existed. */
export async function loadActiveMember(store: Store, id: string) {
  const [member] = await store.query<{
    id: string;
    family_id: string;
    role: Role;
    version: number;
  }>("SELECT id, family_id, role, version FROM members WHERE id = ? AND status = 'active'", [id]);
  if (!member) return {};
  const { family_id: familyId, role, version } = member;
  return { memberId: member.id, familyId, role, version };
}
