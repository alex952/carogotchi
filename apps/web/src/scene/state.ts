import type { CareAction, CarogotchiView } from '@caromagotchi/contracts/carogotchi';

export type StatePhrase = 'está bien' | 'está triste' | 'está malito' | 'está dormido';

export interface Scene {
  readonly state: 'asleep' | 'sick' | 'sad' | 'well';
  readonly phrase: StatePhrase;
  readonly sky: 'night' | 'paper' | 'mist' | 'sky';
  readonly badge?: 'sleep' | 'sick' | 'sad';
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

/** How a Carogotchi that is not an egg is shown. */
export function sceneOf(pet: CarogotchiView): Scene {
  const sick = pet.wellbeing === 'sick';
  if (pet.asleep) {
    return {
      state: 'asleep',
      phrase: 'está dormido',
      sky: 'night',
      badge: 'sleep',
      needed: sick ? ['heal'] : [],
    };
  }
  if (sick) {
    return { state: 'sick', phrase: 'está malito', sky: 'paper', badge: 'sick', needed: ['heal'] };
  }
  if (pet.wellbeing === 'sad') {
    return {
      state: 'sad',
      phrase: 'está triste',
      sky: 'mist',
      badge: 'sad',
      needed: neededBySad(pet),
    };
  }
  return { state: 'well', phrase: 'está bien', sky: 'sky', needed: [] };
}
