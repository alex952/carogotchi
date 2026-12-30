/** What a date does to its two Carogotchis, for `friendship`, which saves it (AD-101, AD-102). */
import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import type { DateRefusal } from '@caromagotchi/rules/friendship';
import type { Guard, NewFact, Statement } from '../../store/store';
import type { JudgedCarogotchi, People, Services } from './command-parts';
import type { RelativeLook } from './relative';

export type DateCare =
  | { readonly ok: false; readonly reason: DateRefusal }
  | (RelativeLook & {
      readonly ok: true;
      /** What the date is worth, by how the one that is visited was before it. */
      readonly points: number;
      /** That of whoever visits, as it is left, with its `actions`. */
      readonly own: CarogotchiView;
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
  _services: Services,
  _own: JudgedCarogotchi,
  _visited: JudgedCarogotchi,
  _people: People,
): Promise<DateCare> {
  throw new Error('not implemented');
}
