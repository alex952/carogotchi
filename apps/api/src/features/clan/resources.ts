/** What the `{id}` of a route points to, for the policy to judge. */
import type { Role } from '@caromagotchi/contracts/clan';
import type { Store } from '../../store/store';

export type MemberStatus = 'active' | 'retired';

/** Empty when there is no such Family. An `id` that is not a UUID matches none. */
export async function loadFamily(store: Store, id: string) {
  const [family] = await store.query<{ id: string; version: number }>(
    'SELECT id, version FROM families WHERE id = ?',
    [id],
  );
  return family ? { familyId: family.id, version: family.version } : {};
}

/** For the two commands that reach a retired Member: retiring, which says so, and reactivating. */
export async function loadMember(store: Store, id: string) {
  const [member] = await store.query<{
    id: string;
    family_id: string;
    role: Role;
    status: MemberStatus;
    version: number;
  }>('SELECT id, family_id, role, status, version FROM members WHERE id = ?', [id]);
  if (!member) return {};
  const { family_id: familyId, role, status, version } = member;
  return { memberId: member.id, familyId, role, status, version };
}

/** Empty also for a retired Member: nobody can tell that one from an id that never existed. */
export async function loadActiveMember(store: Store, id: string) {
  const member = await loadMember(store, id);
  return member.status === 'active' ? member : {};
}
