/** How a change of wellbeing is told in the Activity, whichever command saves it. */
import { type Transition, transitionId } from '@caromagotchi/rules/care';
import type { NewFact } from '../../store/store';
import { newFact } from '../activity/facts';
import type { Carogotchi } from './carogotchis';

/** The Member whose Carogotchi it is: except for `rename`, always the one who acts. */
export interface Owner {
  readonly memberId: string;
  readonly familyId: string;
}

/** One for each of them, in their order. */
export const transitionFacts = (
  transitions: readonly Transition[],
  carogotchi: Carogotchi,
  owner: Owner,
  now: number,
): NewFact[] => transitions.map((transition) => transitionFact(transition, carogotchi, owner, now));

function transitionFact(
  transition: Transition,
  { id: carogotchiId }: Carogotchi,
  owner: Owner,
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
        actor: owner,
        payload: { by: transition.by },
      });
  }
}
