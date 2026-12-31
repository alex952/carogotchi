/** What a date does to its two Carogotchis, for `friendship`, which saves it (AD-101, AD-102). */
import { care, friendship } from '@caromagotchi/content/data';
import { applyDate, type DateRefusal } from '@caromagotchi/rules/friendship';
import type { Guard, NewFact, Statement } from '../../store/store';
import { type OwnerView, updateCarogotchi, versionOf, viewForOwner } from './carogotchis';
import {
  advanceJudged,
  alone,
  factsOf,
  type JudgedCarogotchi,
  type People,
  type Services,
} from './command-parts';
import { lookAt, type RelativeLook } from './relative';
import { transitionFacts } from './transition-facts';

export type DateCare =
  | { readonly ok: false; readonly reason: DateRefusal }
  | (RelativeLook & {
      readonly ok: true;
      /** What the date is worth, by how the one that is visited was before it. */
      readonly points: number;
      /** That of whoever visits, as it is left, with its `actions`. */
      readonly own: OwnerView;
      /** Nobody has changed either since it was judged: that of whoever visits and then the other. */
      readonly guards: readonly Guard[];
      /** Both, in that order, each with its next `version`. */
      readonly statements: readonly Statement[];
      /** What time had left to save of both, in that order. They go before the fact of the date. */
      readonly pendingFacts: readonly NewFact[];
    });

/**
 * `own` is of `people.actor` and `visited`, of `people.owner`. `carogotchi`, `helps` and `fact` are of
 * the one that is visited, but the `occurredAt` of `fact` is not before what either has lived. Both are
 * of the version that was judged, or the attempt starts again. It saves nothing and looks at no limit.
 */
export async function planDateCare(
  services: Services,
  own: JudgedCarogotchi,
  visited: JudgedCarogotchi,
  people: People,
): Promise<DateCare> {
  const { now } = services;
  const [mine, theirs] = await Promise.all([
    advanceJudged(services, own),
    advanceJudged(services, visited),
  ]);
  const result = applyDate(mine.state, theirs.state, care, friendship);
  if (!result.ok) return result;

  const ownAfter = { ...mine.before, state: result.own, version: mine.before.version + 1 };
  const after = { ...theirs.before, state: result.partner, version: theirs.before.version + 1 };
  const me = alone(people.actor);
  const look = lookAt(after, people, now);
  const occurredAt = Math.max(look.fact.occurredAt, factsOf(ownAfter, me, now).occurredAt);
  return {
    ...look,
    ok: true,
    fact: { ...look.fact, occurredAt },
    points: result.points,
    own: viewForOwner(ownAfter, now),
    guards: [versionOf(mine.before), versionOf(theirs.before)],
    statements: [updateCarogotchi(ownAfter), updateCarogotchi(after)],
    pendingFacts: [
      ...transitionFacts(mine.pending, ownAfter, me, now),
      ...transitionFacts(theirs.pending, after, people, now),
    ],
  };
}
