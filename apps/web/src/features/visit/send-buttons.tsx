import type { HelpKind, Interactions } from '@caromagotchi/contracts/interactions';
import { fromArtLegend } from '../../app/art-legend';
import { Button } from '../../app/button';
import { PixelArt } from '../../app/pixel-art';
import { HELD_WITH_TABS } from '../../app/tab-hold';
import { DATE_ICON, EMOTE_ICON, GIFT_ICON } from '../../app/visit-icon-maps';
import { LimitCounter, Tomorrow } from './limit-row';
import { leftOf, leftText } from './limits';

export type SendKind = 'gift' | 'date' | 'emote';
/** Which of the six buttons of a visit sends something. */
export type Sender = HelpKind | SendKind;

const SENDS: readonly {
  readonly kind: SendKind;
  readonly word: string;
  readonly art: readonly string[];
  /** Which part of its `ink` is its line, with forced colours (R132, R202, R254). */
  readonly line: true | 'outline';
}[] = [
  { kind: 'gift', word: 'Regalo', art: fromArtLegend(GIFT_ICON), line: true },
  { kind: 'date', word: 'Cita', art: fromArtLegend(DATE_ICON), line: true },
  // Its eyes and its mouth are `ink` on `cream`.
  { kind: 'emote', word: 'Emote', art: fromArtLegend(EMOTE_ICON), line: 'outline' },
];

interface SendButtonsProps {
  readonly uses: Pick<Interactions, SendKind>;
  /** Nothing is given to an egg, and nobody goes on a date with it. */
  readonly isEgg: boolean;
  /** One that is asleep goes on no date. */
  readonly isAsleep: boolean;
  /** What sent what has no answer yet. */
  readonly sending: Sender | undefined;
  readonly onSend: (kind: SendKind, button: HTMLButtonElement) => void;
}

/** «Regalo», «Cita» and «Emote», each with its uses of today inside (D-E06-72). */
export function SendButtons({ uses, isEgg, isAsleep, sending, onSend }: SendButtonsProps) {
  return (
    <div class="sends">
      {/* The second touch of a double one would open a sheet (D-E06-80). */}
      <div class="sends-grid" {...HELD_WITH_TABS}>
        {SENDS.filter(({ kind }) => !isEgg || kind === 'emote').map(({ kind, word, art, line }) => {
          const today = uses[kind];
          if (!today) return null;
          const left = leftOf(today);
          const heard = left === 0 ? ': vuelve mañana' : `, ${leftText(left)} hoy`;
          return (
            <Button
              key={kind}
              class="send-button"
              interaction={kind}
              label={`${word}${heard}`}
              focusHome
              pressed={sending === kind}
              unavailable={left === 0 || (kind === 'date' && isAsleep)}
              onClick={(button) => onSend(kind, button)}
            >
              <PixelArt rows={art} scale={2} inTextColour={line} />
              <span>{word}</span>
              {left === 0 ? <Tomorrow /> : <LimitCounter kind={kind} {...today} />}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
