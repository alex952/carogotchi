/** A visit, as it is read. Opening it is another request: see `visit.ts`. It never writes. */
import type { CarogotchiPage } from '@caromagotchi/contracts/clan-view';
import { clanDay } from '../activity/clan-day';
import { ApiError } from '../api-error';
import type { Services } from '../care/command-parts';
import { listGrownIdsOf, readForVisit } from '../care/queries';
import { readRosterMember } from '../clan/roster';
import { readFriendships } from '../friendship/queries';
import { dailyUsage } from '../usage/daily-usage';
import type { Reader } from './clan';
import { interactionsOf } from './interactions';

/**
 * The policy has already said that the reader may see it. If by now it cannot be seen, `not_found`; to
 * its owner, one that rests can.
 */
export async function readPage(
  { store, now }: Services,
  { memberId, familyId }: Reader,
  carogotchiId: string,
): Promise<CarogotchiPage> {
  const found = await readForVisit(store, carogotchiId, memberId, now);
  const owner = found && (await readRosterMember(store, found.carogotchi.ownerId));
  if (!owner) throw new ApiError('not_found');
  const { carogotchi, helps } = found;
  const crossFamily = owner.family.id !== familyId;
  const page = { serverNow: now, memberId, carogotchi, owner, crossFamily };
  if (owner.id === memberId) return { ...page, interactions: null, friendships: [] };
  const [used, myIds] = await Promise.all([
    dailyUsage(store, memberId, clanDay(now)),
    listGrownIdsOf(store, memberId),
  ]);
  return {
    ...page,
    interactions: interactionsOf(used, helps),
    friendships: await readFriendships(store, carogotchiId, myIds, crossFamily),
  };
}
