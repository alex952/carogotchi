import { useEffect, useRef, useState } from 'preact/hooks';
import { asksLessMotion } from '../app/less-motion';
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

/** How long `onEnd` waits when nothing moves. */
const STILL_MS = 2000;

/** The sheets that did not load: they are not asked for again while the page lasts. */
const failed = new Set<string>();

/**
 * The class of the sheet to paint: that of `unknown` if there is none for the Species or if it does
 * not load. A background does not say that it failed, so an image asks for the same address.
 */
function useSheet(species: string, stage: Stage, silhouette: boolean): string {
  const sheet = Object.hasOwn(manifest.species, species) ? manifest.species[species] : undefined;
  const url = silhouette ? sheet?.[stage].silhouette : sheet?.[stage].src;
  const [, setFailedHere] = useState<string>();

  useEffect(() => {
    if (!url || failed.has(url)) return;
    const image = new Image();
    image.onerror = () => {
      failed.add(url);
      setFailedHere(url);
    };
    image.src = url;
    return () => {
      image.onerror = null;
    };
  }, [url]);

  if (!url || failed.has(url)) return `sheet-unknown-${stage}`;
  return `sheet-${species}-${stage}${silhouette ? '-silhouette' : ''}`;
}

const classes = (...names: readonly (string | false | undefined)[]) =>
  names.filter(Boolean).join(' ');

const scaleClass = (scale: Scale) => (scale === 'home' ? 'sprite-home' : `sprite-x${scale}`);

/**
 * The only component that animates a pet (AD-53). Decorative: whoever uses it gives the name. Its
 * classes are those of the generated `sprites.css`.
 */
export function Sprite({
  species,
  stage,
  animation,
  scale,
  loop,
  onEnd,
  silhouette = false,
  still,
}: SpriteProps) {
  const sheet = useSheet(species, stage, silhouette);
  const latest = useRef(onEnd);
  latest.current = onEnd;
  const ends = !!onEnd;

  // Without movement there is no `animationend`.
  useEffect(() => {
    if (!ends || !(still || asksLessMotion())) return;
    const timer = setTimeout(() => latest.current?.(), STILL_MS);
    return () => clearTimeout(timer);
  }, [ends, still, animation]);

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
      onAnimationEnd={() => latest.current?.()}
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
