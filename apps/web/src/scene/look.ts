/**
 * What `PetScene` paints, as data: the look of a Carogotchi and the steps of what is played over it.
 * The tables are those of `apps/api/test/CONTRACTS-3.2.md`.
 */
import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { type Animation, type LayerName, manifest, type SceneName, type Stage } from './manifest';
import { type PetState, stateOf } from './state';

/** What can be played: a confirmed command, or a touch. «Dormir» and «Arriba» play nothing. */
export type Playing =
  'feed' | 'clean' | 'play' | 'heal' | 'gift' | 'warm' | 'touch' | 'hatch' | 'evolve';

/** One image of what is played. What it does not say is that of the state of the Carogotchi. */
export interface Step {
  readonly ms: number;
  readonly stage?: Stage;
  readonly animation?: Animation;
  /** A single iteration, without a pause. */
  readonly once?: boolean;
  /** The first frame, without moving. */
  readonly still?: boolean;
  /** Over everything else. */
  readonly layer?: LayerName;
}

export interface Look {
  readonly scene: SceneName;
  readonly stage: Stage;
  readonly animation: Animation;
  readonly once?: boolean;
  readonly still?: boolean;
  /** From back to front. */
  readonly stateLayers: readonly { readonly name: LayerName; readonly still?: boolean }[];
  /** In front of those of the state. */
  readonly actionLayer?: LayerName;
}

/** How long those iterations last, as the manifest says. */
function lasting(stage: Stage, animation: Animation, iterations: number): number {
  const spec = manifest.stages[stage].animations[animation];
  if (!spec) throw new Error(`The sheet of ${stage} has no ${animation}`);
  return spec.frames * spec.msPerFrame * iterations;
}

const EAT_MS = lasting('baby', 'eat', 2);
const HAPPY_MS = lasting('baby', 'happy', 2);
const { sparkle } = manifest.layers.rows;

/** With less motion: how long the layer of an action stays, and each image of a birth or a growth. */
const LESS_ACTION_MS = 2000;
const LESS_IMAGE_MS = 1000;
/** Before and after the sparks of a growth. */
const GROWTH_STILL_MS = 600;

const stillBaby = { stage: 'baby', animation: 'idle', still: true } as const;

/** The steps of each thing played, with motion and with less. A touch does nothing with less. */
export const TIMELINES: Readonly<
  Record<Playing, { readonly motion: readonly Step[]; readonly less: readonly Step[] }>
> = {
  feed: {
    motion: [{ ms: EAT_MS, animation: 'eat', layer: 'crumbs' }],
    less: [{ ms: LESS_ACTION_MS, layer: 'crumbs' }],
  },
  clean: {
    motion: [{ ms: HAPPY_MS, animation: 'happy', layer: 'bubbles' }],
    less: [{ ms: LESS_ACTION_MS, layer: 'bubbles' }],
  },
  play: {
    motion: [{ ms: HAPPY_MS, animation: 'happy', layer: 'sparkle' }],
    less: [{ ms: LESS_ACTION_MS, layer: 'sparkle' }],
  },
  heal: {
    motion: [{ ms: HAPPY_MS, animation: 'happy', layer: 'bandage' }],
    less: [{ ms: LESS_ACTION_MS, layer: 'bandage' }],
  },
  // A toy that is given: its box, over the state as it is, which also with motion does not change.
  gift: {
    motion: [{ ms: LESS_ACTION_MS, layer: 'gift' }],
    less: [{ ms: LESS_ACTION_MS, layer: 'gift' }],
  },
  warm: {
    motion: [{ ms: lasting('egg', 'wobble', 1), animation: 'wobble', once: true }],
    less: [],
  },
  touch: {
    motion: [{ ms: lasting('baby', 'happy', 1), animation: 'happy', once: true }],
    less: [],
  },
  hatch: {
    motion: [{ ms: lasting('egg', 'hatch', 1), stage: 'egg', animation: 'hatch' }],
    less: [
      { ms: LESS_IMAGE_MS, stage: 'egg', animation: 'wobble', still: true, layer: 'crack' },
      { ms: LESS_IMAGE_MS, still: true },
    ],
  },
  evolve: {
    motion: [
      { ms: GROWTH_STILL_MS, ...stillBaby },
      { ms: sparkle.frames * sparkle.msPerFrame, ...stillBaby, layer: 'sparkle' },
      { ms: GROWTH_STILL_MS, animation: 'idle', still: true },
    ],
    less: [
      { ms: LESS_IMAGE_MS, ...stillBaby },
      { ms: LESS_IMAGE_MS, still: true },
    ],
  },
};

/** Null is «Sin Carogotchi»: an egg in a nest. */
type Seen = Pick<CarogotchiView, 'stage' | 'asleep' | 'wellbeing' | 'hatchReady'> | null;

/**
 * Over the state of one that was given something, once its owner has been told (D-E08-39). The layer of
 * what is played takes its place.
 */
export const GIFTED_LAYER = {
  name: 'gift',
  still: true,
} as const satisfies Look['stateLayers'][number];

type Rest = Omit<Look, 'stage'>;

const EGG: Rest = { scene: 'sky-day', animation: 'wobble', stateLayers: [] };

const STATES: Readonly<Record<PetState, Rest>> = {
  asleep: { scene: 'sky-night', animation: 'sleep', stateLayers: [{ name: 'zzz' }] },
  sick: {
    scene: 'sky-day',
    animation: 'ill',
    stateLayers: [{ name: 'blanket' }, { name: 'thermometer' }],
  },
  sad: { scene: 'sky-rain', animation: 'sad', stateLayers: [{ name: 'rain' }] },
  well: { scene: 'sky-day', animation: 'idle', stateLayers: [] },
};

function atRest(pet: Seen): Look {
  if (!pet) {
    return { ...EGG, stage: 'egg', still: true, stateLayers: [{ name: 'nest', still: true }] };
  }
  if (pet.stage !== 'egg') return { ...STATES[stateOf(pet)], stage: pet.stage };
  return {
    ...EGG,
    stage: 'egg',
    stateLayers: pet.hatchReady ? [{ name: 'crack', still: true }] : [],
  };
}

/** What to paint for the newest view of a Carogotchi, during a step or at rest. Pure. */
export function lookOf(pet: Seen, step?: Step): Look {
  const rest = atRest(pet);
  if (!pet || !step) return rest;
  const stage = step.stage ?? pet.stage;
  const animation = step.animation ?? rest.animation;
  // An egg being warmed that was born on another device.
  if (!manifest.stages[stage].animations[animation]) return rest;
  // Nothing that moves wakes it. A step with a stage of its own does not paint how it is now.
  if (pet.asleep && !step.stage && !step.still) {
    // The plaster is drawn over the letters, and what was left of them around it made no sense.
    const stateLayers = rest.stateLayers.filter(
      ({ name }) => !(name === 'zzz' && step.layer === 'bandage'),
    );
    return { ...rest, stateLayers, actionLayer: step.layer };
  }
  return { ...rest, stage, animation, once: step.once, still: step.still, actionLayer: step.layer };
}
