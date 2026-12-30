import type { CareAction, CarogotchiView } from '@caromagotchi/contracts/carogotchi';

export type StatePhrase =
  'está bien' | 'está triste' | 'está malito' | 'está dormido' | 'está descansando';

export type PetState = 'asleep' | 'sick' | 'sad' | 'well';

export interface Scene {
  readonly state: PetState;
  readonly phrase: StatePhrase;
  readonly badge?: 'rest' | 'sleep' | 'sick' | 'sad';
  /** The keys that are marked as needed. */
  readonly needed: readonly CareAction[];
}

/** The action that raises each stat. */
export const RAISES = {
  food: 'feed',
  hygiene: 'clean',
  happiness: 'play',
  energy: 'sleep',
} as const;

/** A meter with 1 segment or none. */
export const isLow = (segments: number): boolean => segments <= 1;

function neededBySad({ meters, actions }: CarogotchiView): readonly CareAction[] {
  const low = (['food', 'hygiene', 'happiness', 'energy'] as const).filter((stat) =>
    isLow(meters[stat]),
  );
  // Too tired to play: what helps is rest.
  if (low.length === 1 && low[0] === 'happiness' && actions?.play === 'too_tired') {
    return ['sleep'];
  }
  return low.map((stat) => RAISES[stat]).filter((action) => actions?.[action] === 'ok');
}

/** The one state that is shown when there are several. */
export function stateOf({
  asleep,
  wellbeing,
}: Pick<CarogotchiView, 'asleep' | 'wellbeing'>): PetState {
  return asleep ? 'asleep' : wellbeing;
}

/** How a Carogotchi that is not an egg is shown. */
export function sceneOf(pet: CarogotchiView): Scene {
  const state = stateOf(pet);
  // Frozen: nothing is needed, and it says so before how it was left.
  if (pet.resting) return { state, phrase: 'está descansando', badge: 'rest', needed: [] };
  if (state === 'asleep') {
    return {
      state,
      phrase: 'está dormido',
      badge: 'sleep',
      needed: pet.wellbeing === 'sick' ? ['heal'] : [],
    };
  }
  if (state === 'sick') {
    return { state, phrase: 'está malito', badge: 'sick', needed: ['heal'] };
  }
  if (state === 'sad') {
    return {
      state,
      phrase: 'está triste',
      badge: 'sad',
      needed: neededBySad(pet),
    };
  }
  return { state, phrase: 'está bien', needed: [] };
}
