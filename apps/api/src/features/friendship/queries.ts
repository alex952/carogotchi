/**
 * What a visit tells of friendships. It never writes, and it imports nothing of `social`, `care` nor
 * `collection`: `social` imports it.
 */
import { friendship as rules } from '@caromagotchi/content/data';
import type { FriendshipSummary } from '@caromagotchi/contracts/interactions';
import { levelOf, nextEggAt } from '@caromagotchi/rules/friendship';
import { marksFor } from '../../store/read-whole';
import type { Store } from '../../store/store';

/** What anybody is told of the points of a pair. Two of one Family never have a next egg (D-E07-07). */
export const summaryOf = (points: number, crossFamily: boolean) => ({
  level: levelOf(points, rules),
  points,
  nextEggAt: crossFamily ? nextEggAt(points, rules) : null,
});

/**
 * That of each of `myIds` with the one that is visited, in the order of `myIds`: without a row, with no
 * points. One query, or none without ids. `crossFamily` is whether the two owners are of different
 * Families, which decides if there is a next egg.
 */
export async function readFriendships(
  store: Store,
  visitedId: string,
  myIds: readonly string[],
  crossFamily: boolean,
): Promise<FriendshipSummary[]> {
  if (myIds.length === 0) return [];
  const marks = marksFor(myIds);
  const rows = await store.query<{
    carogotchi_a_id: string;
    carogotchi_b_id: string;
    points: number;
  }>(
    `SELECT carogotchi_a_id, carogotchi_b_id, points FROM friendships
     WHERE (carogotchi_a_id = ? AND carogotchi_b_id IN (${marks}))
        OR (carogotchi_b_id = ? AND carogotchi_a_id IN (${marks}))`,
    [visitedId, ...myIds, visitedId, ...myIds],
  );
  const pointsWith = new Map(
    rows.map(({ carogotchi_a_id: a, carogotchi_b_id: b, points }) => [
      a === visitedId ? b : a,
      points,
    ]),
  );
  return myIds.map((myCarogotchiId) => ({
    myCarogotchiId,
    ...summaryOf(pointsWith.get(myCarogotchiId) ?? 0, crossFamily),
  }));
}
