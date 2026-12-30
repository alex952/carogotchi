/** How a change of wellbeing is told in the Activity, whichever command saves it. */
import { type Transition, transitionId } from '@caromagotchi/rules/care';
import type { NewFact } from '../../store/store';
import { newFact } from '../activity/facts';
import type { Carogotchi } from './carogotchis';
import type { People } from './command-parts';

/** A Member with their Family: whose Carogotchi it is, or who acts. */
export interface Owner {
  readonly memberId: string;
  readonly familyId: string;
}

/**
 * One for each of them, in their order. Whoever heals it is the author of that; what time has done
 * is of nobody (AD-8).
 */
export const transitionFacts = (
  transitions: readonly Transition[],
  carogotchi: Carogotchi,
  people: People,
  now: number,
): NewFact[] =>
  transitions.map((transition) => transitionFact(transition, carogotchi, people, now));

function transitionFact(
  transition: Transition,
  { id: carogotchiId }: Carogotchi,
  { actor, owner }: People,
  now: number,
): NewFact {
  const common = {
    id: transitionId(carogotchiId, transition),
    carogotchiId,
    owner,
    occurredAt: transition.occurredAt,
    recordedAt: now,
  };
  switch (transition.type) {
    case 'carogotchi.became_sad':
      return newFact({ ...common, type: transition.type, payload: { stats: transition.stats } });
    case 'carogotchi.became_sick':
      return newFact({ ...common, type: transition.type, payload: {} });
    case 'carogotchi.recovered':
      return newFact({
        ...common,
        type: transition.type,
        actor,
        payload: { by: transition.by },
      });
  }
}
