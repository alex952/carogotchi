/** What `manifest.ts` says about the layout of the sheets: the times are those of DESIGN.md. */
import type { PetRow } from './compose.ts';

export interface AnimationSpec {
  readonly row: number;
  readonly frames: 2 | 4;
  readonly msPerFrame: number;
  readonly iterations: number | 'infinite';
  readonly pauseMs?: number;
}

export const PET_ANIMATIONS: Readonly<Record<PetRow, AnimationSpec>> = {
  idle: { row: 0, frames: 2, msPerFrame: 500, iterations: 'infinite' },
  eat: { row: 1, frames: 4, msPerFrame: 200, iterations: 2 },
  sleep: { row: 2, frames: 2, msPerFrame: 800, iterations: 'infinite' },
  happy: { row: 3, frames: 4, msPerFrame: 150, iterations: 2 },
  sad: { row: 4, frames: 2, msPerFrame: 700, iterations: 'infinite' },
  ill: { row: 5, frames: 2, msPerFrame: 600, iterations: 'infinite' },
};

export const EGG_ANIMATIONS: Readonly<Record<'wobble' | 'hatch', AnimationSpec>> = {
  wobble: { row: 0, frames: 4, msPerFrame: 200, iterations: 'infinite', pauseMs: 1000 },
  hatch: { row: 1, frames: 4, msPerFrame: 300, iterations: 1 },
};

/** The rows of `layers.png`, in order. The figures are for a layer without a source. */
export const LAYERS = [
  ['rain', 2, 400],
  ['blanket', 1, 200],
  ['thermometer', 1, 200],
  ['zzz', 2, 600],
  ['bubbles', 2, 300],
  ['bandage', 1, 200],
  ['crumbs', 2, 200],
  ['sparkle', 4, 200],
  ['crack', 3, 300],
  ['nest', 1, 200],
  ['gift', 1, 200],
  ['date-hearts', 4, 400],
] as const;

/** The layers that play once and stay on their last frame. Any other goes on for ever. */
export const PLAYED_ONCE: readonly string[] = ['date-hearts'];

/** The columns of `scenes.png`, in order. */
export const SCENES = ['sky-day', 'sky-rain', 'sky-night'] as const;

/** Whose egg is in the nest of «Sin Carogotchi». */
export const NEST_SPECIES = 'musguin';
