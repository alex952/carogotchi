import { fromArtLegend } from '../../app/art-legend';
import { PixelArt } from '../../app/pixel-art';
import { MOON } from '../../app/visit-icon-maps';

interface Uses {
  readonly used: number;
  readonly max: number;
}

export const leftOf = ({ used, max }: Uses): number => Math.max(0, max - used);

/** «queda 1» or «quedan 2», as a screen reader says it. */
export const leftText = (left: number): string => `${left === 1 ? 'queda' : 'quedan'} ${left}`;

const MOON_ART = fromArtLegend(MOON);

/** In a button without uses left. */
export const Tomorrow = () => (
  <span class="help-tomorrow">
    <PixelArt rows={MOON_ART} scale={1} />
    Mañana
  </span>
);

interface LimitCounterProps extends Uses {
  /** Written as `data-limit`, when nothing around it says which limit this is. */
  readonly kind?: 'gift' | 'date' | 'emote';
}

/** A square for each use of the day, the ones that are left first. Not heard: words say it. */
export function LimitCounter({ kind, used, max }: LimitCounterProps) {
  const left = leftOf({ used, max });
  return (
    <span class="limit-counter" data-limit={kind} aria-hidden="true">
      {Array.from({ length: max }, (_, index) => (
        <span key={index} class="limit-square" data-full={index < left ? 'true' : 'false'} />
      ))}
    </span>
  );
}

interface LimitRowProps extends Uses {
  readonly word: string;
}

/** `limit-counter` in a row of its own, with its word: «Ayudas de hoy». */
export function LimitRow({ word, used, max }: LimitRowProps) {
  const left = leftOf({ used, max });
  return (
    <p class="limit-row" data-limit="help">
      <span class="visually-hidden">{`${word}: ${leftText(left)} de ${max}`}</span>
      <span aria-hidden="true">{word}</span>
      <LimitCounter used={used} max={max} />
    </p>
  );
}
