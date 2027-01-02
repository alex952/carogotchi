import type { CareAction, CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { Button } from '../../app/button';
import { WarningIcon } from '../../app/icon';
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
import { useExpiry } from '../../app/use-expiry';
import { isLow, RAISES } from '../../scene/state';

/** How long a meter marks its key. */
const MARK_MS = 2000;

const ACTION_ICONS: Record<CareAction, readonly string[]> = {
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
  { stat: 'food', name: 'Comida', icon: ICON_FOOD },
  { stat: 'hygiene', name: 'Limpieza', icon: ICON_HYGIENE },
  { stat: 'happiness', name: 'Alegría', icon: ICON_HAPPINESS },
  { stat: 'energy', name: 'Energía', icon: ICON_ENERGY },
] as const;

interface PetCareProps {
  /** A baby or an adult. */
  readonly pet: CarogotchiView;
  readonly needed: readonly CareAction[];
  /** The command without an answer. */
  readonly sending: string | undefined;
  /** Something is about to take the place of the screen: a meter does nothing (D-E05-50). */
  readonly held: boolean;
  /** A meter has been touched. */
  readonly onMeter: () => void;
  readonly onKey: (action: CareAction, key: HTMLButtonElement) => void;
  /** Between the meters and the keys. */
  readonly children?: ComponentChildren;
}

/** The four meters and the five care keys. */
export function PetCare({ pet, needed, sending, held, onMeter, onKey, children }: PetCareProps) {
  /** The key that a meter points at. A new object each touch, so that the time starts again. */
  const [pointed, setPointed] = useState<{ readonly action: CareAction }>();
  useExpiry(pointed, () => setPointed(undefined), MARK_MS);

  const keys = ['feed', 'clean', 'play', pet.asleep ? 'wake' : 'sleep', 'heal'] as const;

  return (
    <>
      <div class="stat-meters">
        {METERS.map(({ stat, name, icon }) => {
          const raisedBy = RAISES[stat];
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
                  {low && <WarningIcon />}
                </span>
              </div>
              {/* Asleep, «Dormir» is not there to be pointed at. */}
              {!(pet.asleep && raisedBy === 'sleep') && (
                <button
                  type="button"
                  class="stat-raise"
                  onClick={() => {
                    if (held) return;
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
          const marked = !pet.resting && (isNeeded || pointed?.action === action);
          return (
            <Button
              // «Arriba» is the same button as «Dormir», so the focus stays on it.
              key={action === 'wake' ? 'sleep' : action}
              variant="action"
              class={marked ? (isNeeded ? 'key-marked key-needed' : 'key-marked') : undefined}
              focusHome={action === 'sleep' || action === 'wake'}
              pressed={sending === action}
              unavailable={pet.actions?.[action] !== 'ok'}
              onClick={(key) => onKey(action, key)}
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
