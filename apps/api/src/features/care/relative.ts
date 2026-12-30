/** What somebody does to the Carogotchi of another, for `social`, which saves it (AD-90, AD-91). */
import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import type { availableHelps, CareRefusal, HelpKind, Transition } from '@caromagotchi/rules/care';
import type { Guard, NewFact, Statement } from '../../store/store';
import type { factsOf, JudgedCarogotchi, People, Services } from './command-parts';

export type RelativeCare =
  | { readonly ok: false; readonly reason: CareRefusal }
  | {
      readonly ok: true;
      /** Nobody has changed it since it was judged. Those of the Members are for whoever saves it. */
      readonly guard: Guard;
      /** The Carogotchi, with its `sick_help_count` and its next `version`. */
      readonly statements: readonly Statement[];
      /** What the fact of the interaction shares with the others of its batch. */
      readonly fact: ReturnType<typeof factsOf>;
      /** What time had left to save. They go before the fact of the interaction. */
      readonly pendingFacts: readonly NewFact[];
      /** `carogotchi.recovered`, if this heals it. After the fact of the interaction. */
      readonly ownFacts: readonly NewFact[];
      /** As it is left. Never with `actions`. */
      readonly carogotchi: CarogotchiView;
      /** What another help would get now. */
      readonly helps: ReturnType<typeof availableHelps>;
      /** Those of `pendingFacts` and `ownFacts`, in that order. */
      readonly transitions: readonly Transition[];
    };

/**
 * Decides over the version that the policy judged, or the attempt starts again (D-E06-17). It saves
 * nothing and looks at no limit of the day.
 */
export async function planRelativeCare(
  _services: Services,
  _judged: JudgedCarogotchi,
  _people: People,
  _use: { readonly help: HelpKind },
): Promise<RelativeCare> {
  throw new Error('not implemented');
}
