import type { HelpKind, Interactions } from '@caromagotchi/contracts/interactions';
import { fromArtLegend } from '../../app/art-legend';
import { Button } from '../../app/button';
import { PixelArt } from '../../app/pixel-art';
import { dropHeld } from '../../app/tab-hold';
import { HELP_ICONS, MOON } from '../../app/visit-icon-maps';
import { HELPS } from './help-text';

const MOON_ART = fromArtLegend(MOON);
const ART: Record<HelpKind, readonly string[]> = {
  feed: fromArtLegend(HELP_ICONS.feed),
  clean: fromArtLegend(HELP_ICONS.clean),
  cheer: fromArtLegend(HELP_ICONS.cheer),
};

interface HelpButtonsProps {
  readonly uses: Interactions['help'];
  /** The help without an answer. */
  readonly sending: HelpKind | undefined;
  readonly onHelp: (kind: HelpKind, button: HTMLButtonElement) => void;
}

/** «Dar comida», «Limpiar» and «Animar». */
export function HelpButtons({ uses, sending, onHelp }: HelpButtonsProps) {
  const left = Math.max(0, uses.max - uses.used);
  const spent = left === 0;
  const heard = spent ? 'vuelve mañana' : `${left === 1 ? 'queda' : 'quedan'} ${left} hoy`;
  return (
    <div class="helps">
      {/* After an answer the second touch of a double one would spend another use (D-E06-56). */}
      <div class="helps-grid" onClickCapture={dropHeld}>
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
            {spent && (
              <span class="help-tomorrow">
                <PixelArt rows={MOON_ART} scale={1} />
                Mañana
              </span>
            )}
          </Button>
        ))}
      </div>
    </div>
  );
}
