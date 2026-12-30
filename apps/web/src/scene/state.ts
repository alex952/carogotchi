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

/** What of it says how it is, which a list also has. */
type Shown = Pick<CarogotchiView, 'asleep' | 'wellbeing'> &
  Partial<Pick<CarogotchiView, 'resting'>>;

/** The state that is shown, with its words and its badge. */
export function shownOf(pet: Shown): Omit<Scene, 'needed'> {
  const state = stateOf(pet);
  // Frozen: it says so before how it was left.
  if (pet.resting) return { state, phrase: 'está descansando', badge: 'rest' };
  if (state === 'asleep') return { state, phrase: 'está dormido', badge: 'sleep' };
  if (state === 'sick') return { state, phrase: 'está malito', badge: 'sick' };
  if (state === 'sad') return { state, phrase: 'está triste', badge: 'sad' };
  return { state, phrase: 'está bien' };
}

/** How a Carogotchi that is not an egg is shown. */
export function sceneOf(pet: CarogotchiView): Scene {
  const shown = shownOf(pet);
  // Frozen: nothing is needed.
  if (pet.resting) return { ...shown, needed: [] };
  // Also asleep, one that is sick needs its medicine.
  if (pet.wellbeing === 'sick') return { ...shown, needed: ['heal'] };
  return { ...shown, needed: shown.state === 'sad' ? neededBySad(pet) : [] };
}
