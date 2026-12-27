import type { CareAction, CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Button } from '../../app/button';
import { PixelArt } from '../../app/pixel-art';
import {
  ICON_ENERGY,
  ICON_FOOD,
  ICON_HAPPINESS,
  ICON_HYGIENE,
  KEY_HEAL,
  KEY_PLAY,
  KEY_SLEEP,
  KEY_WAKE,
  WARMTH,
} from '../../app/provisional-art';
import { isLow } from './scene';

/** How long a meter marks its key. */
const MARK_MS = 2000;

export const ACTION_ICONS: Record<CareAction, readonly string[]> = {
  warm: WARMTH,
  feed: ICON_FOOD,
  clean: ICON_HYGIENE,
  play: KEY_PLAY,
  sleep: KEY_SLEEP,
  wake: KEY_WAKE,
  heal: KEY_HEAL,
};

const LABELS = {
  feed: 'Comer',
  clean: 'Baño',
  play: 'Jugar',
  sleep: 'Dormir',
  wake: 'Arriba',
  heal: 'Curar',
} as const;

export const METERS = [
  { stat: 'food', name: 'Comida', icon: ICON_FOOD, raisedBy: 'feed' },
  { stat: 'hygiene', name: 'Limpieza', icon: ICON_HYGIENE, raisedBy: 'clean' },
  { stat: 'happiness', name: 'Alegría', icon: ICON_HAPPINESS, raisedBy: 'play' },
  { stat: 'energy', name: 'Energía', icon: ICON_ENERGY, raisedBy: 'sleep' },
] as const;

interface PetCareProps {
  /** A baby or an adult. */
  readonly pet: CarogotchiView;
  readonly needed: readonly CareAction[];
  /** The command without an answer. */
  readonly sending: string | undefined;
  /** A meter has been touched. */
  readonly onMeter: () => void;
  readonly onKey: (action: CareAction) => void;
  /** Between the meters and the keys. */
  readonly children?: ComponentChildren;
}

/** The four meters and the five care keys. */
export function PetCare({ pet, needed, sending, onMeter, onKey, children }: PetCareProps) {
  /** The key that a meter points at. A new object each touch, so that the time starts again. */
  const [pointed, setPointed] = useState<{ readonly action: CareAction }>();
  useEffect(() => {
    if (!pointed) return;
    const timer = setTimeout(() => setPointed(undefined), MARK_MS);
    return () => clearTimeout(timer);
  }, [pointed]);

  const keys = ['feed', 'clean', 'play', pet.asleep ? 'wake' : 'sleep', 'heal'] as const;

  return (
    <>
      <div class="stat-meters">
        {METERS.map(({ stat, name, icon, raisedBy }) => {
          const segments = pet.meters[stat];
          const low = isLow(segments);
          return (
            <div key={stat} class="stat">
              <div class={low ? 'card stat-meter stat-low' : 'card stat-meter'}>
                <span class="stat-name" aria-hidden="true">
                  <PixelArt rows={icon} scale={1} />
                  {name}
                </span>
                <span class="stat-level">
                  {/* biome-ignore lint/a11y/useSemanticElements: `meter` cannot be drawn in segments. */}
                  <span
                    class="stat-segments"
                    role="meter"
                    aria-label={name}
                    aria-valuemin={0}
                    aria-valuemax={5}
                    aria-valuenow={segments}
                    aria-valuetext={`${segments} de 5`}
                  >
                    {Array.from({ length: 5 }, (_, index) => (
                      <span
                        key={index}
                        class={index < segments ? 'stat-segment stat-segment-on' : 'stat-segment'}
                      />
                    ))}
                  </span>
                  {low && <span aria-hidden="true">!</span>}
                </span>
              </div>
              {/* Asleep, «Dormir» is not there to be pointed at. */}
              {!(pet.asleep && raisedBy === 'sleep') && (
                <button
                  type="button"
                  class="stat-raise"
                  onClick={() => {
                    setPointed({ action: raisedBy });
                    onMeter();
                  }}
                >
                  <span class="visually-hidden">{`${name}: ${LABELS[raisedBy]}`}</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
      {children}
      <div class="keys keys-care">
        {keys.map((action) => {
          const isNeeded = needed.includes(action);
          const marked = isNeeded || pointed?.action === action;
          return (
            <Button
              // «Arriba» is the same button as «Dormir», so the focus stays on it.
              key={action === 'wake' ? 'sleep' : action}
              variant="action"
              class={marked ? (isNeeded ? 'key-marked key-needed' : 'key-marked') : undefined}
              focusHome={action === 'sleep' || action === 'wake'}
              pressed={sending === action}
              unavailable={pet.actions?.[action] !== 'ok'}
              onClick={() => onKey(action)}
            >
              <PixelArt rows={ACTION_ICONS[action]} scale={2} />
              {LABELS[action]}
            </Button>
          );
        })}
      </div>
    </>
  );
}
