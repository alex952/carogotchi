import type { Interactions } from '@caromagotchi/contracts/interactions';
import { fromArtLegend } from '../../app/art-legend';
import { Button } from '../../app/button';
import { PixelArt } from '../../app/pixel-art';
import { dropHeld } from '../../app/tab-hold';
import { EMOTE_ICON, GIFT_ICON, MOON } from '../../app/visit-icon-maps';
import { LimitCounter } from './limit-row';

export type SendKind = 'gift' | 'emote';

const MOON_ART = fromArtLegend(MOON);
const SENDS: readonly {
  readonly kind: SendKind;
  readonly word: string;
  readonly art: readonly string[];
}[] = [
  { kind: 'gift', word: 'Regalo', art: fromArtLegend(GIFT_ICON) },
  { kind: 'emote', word: 'Emote', art: fromArtLegend(EMOTE_ICON) },
];

interface SendButtonsProps {
  readonly uses: Pick<Interactions, SendKind>;
  /** Nothing is given to an egg. */
  readonly isEgg: boolean;
  /** The one that sent what has no answer yet. */
  readonly sending: SendKind | undefined;
  readonly onSend: (kind: SendKind, button: HTMLButtonElement) => void;
}

/** «Regalo» and «Emote», each with its uses of today inside (D-E06-72). */
export function SendButtons({ uses, isEgg, sending, onSend }: SendButtonsProps) {
  return (
    <div class="sends">
      {/* The second touch of a double one would open a sheet (D-E06-80). */}
      <div class="sends-grid" onClickCapture={dropHeld}>
        {SENDS.filter(({ kind }) => !(isEgg && kind === 'gift')).map(({ kind, word, art }) => {
          const { used, max } = uses[kind];
          const left = Math.max(0, max - used);
          const heard =
            left === 0 ? ': vuelve mañana' : `, ${left === 1 ? 'queda' : 'quedan'} ${left} hoy`;
          return (
            <Button
              key={kind}
              class="send-button"
              interaction={kind}
              label={`${word}${heard}`}
              focusHome
              pressed={sending === kind}
              unavailable={left === 0}
              onClick={(button) => onSend(kind, button)}
            >
              <PixelArt rows={art} scale={2} />
              <span>{word}</span>
              {left === 0 ? (
                <span class="help-tomorrow">
                  <PixelArt rows={MOON_ART} scale={1} />
                  Mañana
                </span>
              ) : (
                <LimitCounter kind={kind} used={used} max={max} />
              )}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
