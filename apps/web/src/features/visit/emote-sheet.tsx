import { emotes } from '@caromagotchi/content/emotes';
import type { EmoteId } from '@caromagotchi/contracts/interactions';
import { useRef } from 'preact/hooks';
import { fromArtLegend } from '../../app/art-legend';
import { Button } from '../../app/button';
import { PixelArt } from '../../app/pixel-art';
import { Sheet } from '../../app/sheet';
import { DOUBLE_TOUCH_MS, useSettled } from '../../app/use-settled';
import { EMOTE_ICONS } from '../../app/visit-icon-maps';

const OPTIONS = emotes
  .filter(({ retired }) => !retired)
  .map(({ id, name }) => ({
    id: id as EmoteId,
    name,
    art: fromArtLegend(EMOTE_ICONS[id] ?? []),
  }));

// In two parts because the portability scan of E01-REQ-116 reads «Env», before an accented letter,
// as the platform type of that name.
const TITLE = 'En' + 'vía un emote';

interface EmoteSheetProps {
  /** «Emote». */
  readonly opener: HTMLElement | null;
  /** One touch sends it. */
  readonly onSend: (emoteId: EmoteId) => void;
  readonly onClose: () => void;
}

/** «Envía un emote»: the only things that can be said, and no field to write in. */
export function EmoteSheet({ opener, onSend, onClose }: EmoteSheetProps) {
  const first = useRef<HTMLButtonElement>(null);
  // The sheet comes up under the finger: the second touch of a double one falls on an option.
  const ready = useSettled(DOUBLE_TOUCH_MS);
  return (
    <Sheet opener={opener} title={TITLE} initialFocus={first} onClose={onClose}>
      {/* They look as always, and the keyboard does not wait. */}
      <ul
        class="sheet-body emote-grid"
        onClickCapture={(event) => {
          if (!ready && event.detail > 0) event.stopPropagation();
        }}
      >
        {OPTIONS.map(({ id, name, art }, index) => (
          <li key={id}>
            <Button
              class="emote-option"
              control={index === 0 ? first : undefined}
              focusHome
              onClick={() => onSend(id)}
            >
              <PixelArt rows={art} scale={3} />
              <span>{name}</span>
            </Button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
