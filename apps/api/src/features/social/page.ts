/** A visit, as it is read. Opening it is another request: see `visit.ts`. It never writes. */
import type { CarogotchiPage } from '@caromagotchi/contracts/clan-view';
import { clanDay } from '../activity/clan-day';
import { ApiError } from '../api-error';
import type { Services } from '../care/command-parts';
import { readForVisit } from '../care/queries';
import { readRosterMember } from '../clan/roster';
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
  return {
    serverNow: now,
    memberId,
    carogotchi,
    owner,
    interactions:
      owner.id === memberId
        ? null
        : interactionsOf(await dailyUsage(store, memberId, clanDay(now)), helps),
    // Those of `readFriendships`, once it has its logic (E07-REQ-24).
    friendships: [],
    crossFamily: owner.family.id !== familyId,
  };
}
