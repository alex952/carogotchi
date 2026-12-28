import { type Animation, type LayerName, manifest, type Stage } from './manifest';

/** Whole CSS pixels per pixel of the drawing, or whatever fits in the `pet-screen` around it. */
export type Scale = 2 | 3 | 4 | 5 | 6 | 8 | 'home';

export interface SpriteProps {
  /** An id. Without a sheet it is drawn as `unknown`. */
  readonly species: string;
  readonly stage: Stage;
  readonly animation: Animation;
  readonly scale: Scale;
  /** `false` plays it once, without a pause. Otherwise, as the manifest says. */
  readonly loop?: boolean;
  /** The animation is over or, when nothing moves, 2 s have passed. */
  readonly onEnd?: () => void;
  readonly silhouette?: boolean;
  /** The first frame, without moving. */
  readonly still?: boolean;
}

const classes = (...names: readonly (string | false | undefined)[]) =>
  names.filter(Boolean).join(' ');

const scaleClass = (scale: Scale) => (scale === 'home' ? 'sprite-home' : `sprite-x${scale}`);

/**
 * The only component that animates a pet (AD-53). Decorative: whoever uses it gives the name. Its
 * classes are those of the generated `sprites.css`.
 */
export function Sprite({ species, stage, animation, scale, loop, silhouette, still }: SpriteProps) {
  const isKnown = Object.hasOwn(manifest.species, species);
  const sheet = isKnown
    ? `sheet-${species}-${stage}${silhouette ? '-silhouette' : ''}`
    : `sheet-unknown-${stage}`;
  return (
    <span
      class={classes(
        'sprite',
        `stage-${stage}`,
        sheet,
        `anim-${animation}`,
        loop === false && 'anim-once',
        still && 'sprite-still',
        scaleClass(scale),
      )}
      data-testid="pet-sprite"
      data-species={species}
      data-stage={stage}
      data-animation={animation}
      aria-hidden="true"
    />
  );
}

interface SheetLayerProps {
  readonly name: LayerName;
  readonly scale: Scale;
  readonly still?: boolean;
}

/** An effect of `layers.png` over the pet. */
export const SheetLayer = ({ name, scale, still }: SheetLayerProps) => (
  <span
    class={classes('layer', `layer-${name}`, still && 'sprite-still', scaleClass(scale))}
    data-layer={name}
    aria-hidden="true"
  />
);
