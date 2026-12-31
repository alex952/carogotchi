import type { HelpKind, Interactions } from '@caromagotchi/contracts/interactions';
import { fromArtLegend } from '../../app/art-legend';
import { Button } from '../../app/button';
import { PixelArt } from '../../app/pixel-art';
import { HELD_WITH_TABS } from '../../app/tab-hold';
import { HELP_ICONS } from '../../app/visit-icon-maps';
import { HELPS } from './help-text';
import { Tomorrow } from './limit-row';
import { leftOf, leftText } from './limits';
import type { Sender } from './send-buttons';

const ART: Record<HelpKind, readonly string[]> = {
  feed: fromArtLegend(HELP_ICONS.feed),
  clean: fromArtLegend(HELP_ICONS.clean),
  cheer: fromArtLegend(HELP_ICONS.cheer),
};

interface HelpButtonsProps {
  readonly uses: Interactions['help'];
  /** What sent what has no answer yet. */
  readonly sending: Sender | undefined;
  readonly onHelp: (kind: HelpKind, button: HTMLButtonElement) => void;
}

/** «Dar comida», «Limpiar» and «Animar». */
export function HelpButtons({ uses, sending, onHelp }: HelpButtonsProps) {
  const left = leftOf(uses);
  const spent = left === 0;
  const heard = spent ? 'vuelve mañana' : `${leftText(left)} hoy`;
  return (
    <div class="helps">
      {/* After an answer the second touch of a double one would spend another use (D-E06-56). */}
      <div class="helps-grid" {...HELD_WITH_TABS}>
        {HELPS.map(({ kind, word }) => (
          <Button
            key={kind}
            class="help-button"
            help={kind}
            label={`Ayudar: ${word.toLowerCase()}, ${heard}`}
            focusHome
            pressed={sending === kind}
            unavailable={spent || uses.kinds[kind] !== 'ok'}
            onClick={(button) => onHelp(kind, button)}
          >
            <PixelArt rows={ART[kind]} scale={2} inTextColour />
            <span>{word}</span>
            {spent && <Tomorrow />}
          </Button>
        ))}
      </div>
    </div>
  );
}
