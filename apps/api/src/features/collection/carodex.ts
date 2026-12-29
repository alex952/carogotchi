/**
 * The Carodex: what each Member has discovered. It is derived from the Carogotchis, and nothing keeps
 * it (AD-74). It never writes. Of `care` it imports only the public queries, which import nothing of
 * `collection`: so there is no circle.
 */

import { species } from '@caromagotchi/content/data';
import type { FamilyCarodex, MyCarodex } from '@caromagotchi/contracts/collection';
import type { Store } from '../../store/store';
import { listDiscoveries, listFamilyDiscoveries } from '../care/queries';
import { streakShown } from './streaks';

interface Services {
  readonly store: Store;
  readonly now: number;
}

/** Those that can be discovered, in the order of the content, which is that of both answers. */
const CATALOGUE: readonly string[] = species.filter(({ retired }) => !retired).map(({ id }) => id);

/** That of the Member of the session, with their streak. */
export async function readMyCarodex(
  { store, now }: Services,
  { memberId }: { readonly memberId: string },
): Promise<MyCarodex> {
  const [found, streak] = await Promise.all([
    listDiscoveries(store, memberId),
    streakShown(store, memberId, now),
  ]);
  const discoveries = new Map(found.map((one) => [one.speciesId, one]));
  return {
    serverNow: now,
    memberId,
    total: CATALOGUE.length,
    discovered: CATALOGUE.flatMap((id) => discoveries.get(id) ?? []),
    streak,
  };
}

/** That of the Family of the Member of the session. Both ids are those of the session. */
export async function readFamilyCarodex(
  { store, now }: Services,
  { memberId, familyId }: { readonly memberId: string; readonly familyId: string },
): Promise<FamilyCarodex> {
  const owners = Map.groupBy(
    await listFamilyDiscoveries(store, familyId),
    ({ speciesId }) => speciesId,
  );
  return {
    serverNow: now,
    memberId,
    total: CATALOGUE.length,
    species: CATALOGUE.flatMap((speciesId) => {
      const members = owners.get(speciesId)?.map(({ member }) => member);
      return members ? [{ speciesId, members }] : [];
    }),
  };
}
