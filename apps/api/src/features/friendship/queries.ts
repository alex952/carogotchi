/**
 * What a visit tells of friendships. It never writes, and it imports nothing of `social`, `care` nor
 * `collection`: `social` imports it.
 */
import type { FriendshipSummary } from '@caromagotchi/contracts/interactions';
import type { Store } from '../../store/store';

/**
 * That of each of `myIds` with the one that is visited, in the order of `myIds`: without a row, with no
 * points. One query, or none without ids. `crossFamily` is whether the two owners are of different
 * Families, which decides if there is a next egg.
 */
export async function readFriendships(
  _store: Store,
  _visitedId: string,
  _myIds: readonly string[],
  _crossFamily: boolean,
): Promise<readonly FriendshipSummary[]> {
  throw new Error('not implemented');
}
