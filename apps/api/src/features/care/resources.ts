import { findSpecies } from '@caromagotchi/content/species';
import type { Store } from '../../store/store';

/**
 * What the `{id}` of a route points to, for the policy to judge. Empty also when its owner is
 * retired: for everybody that is the same as an id that never existed (AD-46).
 */
export async function loadVisibleCarogotchi(store: Store, id: string) {
  const found = await findTarget(store, id);
  return found ? resourceOf(found) : {};
}

/** The same for what is seen in the Clan: nor is there one whose Species the content does not know. */
export async function loadClanCarogotchi(store: Store, id: string) {
  const found = await findTarget(store, id);
  return found && findSpecies(found.species_id) ? resourceOf(found) : {};
}

interface Target {
  id: string;
  member_id: string;
  family_id: string;
  species_id: string;
  resting: 0 | 1;
  version: number;
}

const resourceOf = ({ id, member_id, family_id, resting, version }: Target) => ({
  carogotchiId: id,
  memberId: member_id,
  familyId: family_id,
  resting: resting === 1,
  version,
});

async function findTarget(store: Store, id: string): Promise<Target | undefined> {
  const [found] = await store.query<Target>(
    `SELECT carogotchis.id, carogotchis.member_id, members.family_id,
            carogotchis.species_id, carogotchis.resting, carogotchis.version
     FROM carogotchis JOIN members ON members.id = carogotchis.member_id
     WHERE carogotchis.id = ? AND members.status = 'active'`,
    [id],
  );
  return found;
}
