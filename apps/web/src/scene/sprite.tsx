import { useEffect, useRef, useState } from 'preact/hooks';
import { asksLessMotion } from '../app/less-motion';
import type { Animation, LayerName, Stage } from './manifest';
import { askForSheet, hasFailed, hasRecovered, sheetOf } from './sheets';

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

/**
 * How to paint the sheet. Its class is that of `unknown` if there is none for the Species or if it
 * does not load. A background does not say that it failed, so an image asks for the same address. It
 * asks again when the connection comes back, and `unknown` stays until the sheet loads.
 */
function useSheet(species: string, stage: Stage, silhouette: boolean) {
  const url = sheetOf(species, stage, silhouette);
  const [, setSettled] = useState({});

  useEffect(() => {
    if (!url) return;
    let image: HTMLImageElement;
    const paint = () => setSettled({});
    const follow = () => {
      image = askForSheet(url);
      image.addEventListener('load', paint);
      image.addEventListener('error', paint);
    };
    follow();
    // It may have failed since it was painted.
    if (hasFailed(url)) paint();
    window.addEventListener('online', follow);
    return () => {
      window.removeEventListener('online', follow);
      image.removeEventListener('load', paint);
      image.removeEventListener('error', paint);
    };
  }, [url]);

  if (!url || hasFailed(url)) return { sheet: `sheet-unknown-${stage}` };
  return {
    sheet: `sheet-${species}-${stage}${silhouette ? '-silhouette' : ''}`,
    style: hasRecovered(url) ? { backgroundImage: `url("${url}")` } : undefined,
  };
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
  const { sheet, style } = useSheet(species, stage, silhouette);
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
      style={style}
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
