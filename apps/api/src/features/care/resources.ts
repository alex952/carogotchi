import type { Store } from '../../store/store';

/**
 * What the `{id}` of a route points to, for the policy to judge. Empty also when its owner is
 * retired: for everybody that is the same as an id that never existed (AD-46).
 */
export async function loadVisibleCarogotchi(store: Store, id: string) {
  const [found] = await store.query<{
    id: string;
    member_id: string;
    family_id: string;
    resting: 0 | 1;
    version: number;
  }>(
    `SELECT carogotchis.id, carogotchis.member_id, members.family_id, carogotchis.resting,
            carogotchis.version
     FROM carogotchis JOIN members ON members.id = carogotchis.member_id
     WHERE carogotchis.id = ? AND members.status = 'active'`,
    [id],
  );
  if (!found) return {};
  const { member_id: memberId, family_id: familyId, version } = found;
  return { carogotchiId: found.id, memberId, familyId, resting: found.resting === 1, version };
}
