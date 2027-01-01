import { useLayoutEffect, useRef } from 'preact/hooks';
import { fromArtLegend } from '../../app/art-legend';
import { Button } from '../../app/button';
import { INSTALL_ADD, INSTALL_SHARE } from '../../app/install-icon-maps';
import { PixelArt } from '../../app/pixel-art';
import { Sheet } from '../../app/sheet';
import { HELD_WITH_TABS, holdTabs } from '../../app/tab-hold';

/** The list puts the numbers. */
const STEPS: readonly { readonly text: string; readonly icon?: readonly string[] }[] = [
  {
    text: 'Toca Compartir (si no lo ves, toca antes “…”)',
    icon: fromArtLegend(INSTALL_SHARE),
  },
  { text: 'Elige “Añadir a pantalla de inicio”', icon: fromArtLegend(INSTALL_ADD) },
  { text: 'Toca “Añadir”' },
];

interface InstallSheetProps {
  /** What takes the focus back. */
  readonly opener: HTMLElement | null;
  /** «Entendido»: what was under the sheet must not take the second touch of a double one. */
  readonly onUnderstood: () => void;
  /** Esc. The back of the browser is for whoever opens the sheet. */
  readonly onClose: () => void;
}

/**
 * «Ponlo en tu pantalla»: on an iPhone or an iPad only the person can install the game. It never says
 * that it is installed, because the web cannot know.
 */
export function InstallSheet({ opener, onUnderstood, onClose }: InstallSheetProps) {
  const understood = useRef<HTMLButtonElement>(null);
  // «Entendido» comes where the card of Casa was.
  useLayoutEffect(() => holdTabs(), []);
  return (
    <Sheet
      opener={opener}
      title="Ponlo en tu pantalla"
      closeButton={false}
      initialFocus={understood}
      onClose={onClose}
    >
      <div class="sheet-body stack">
        <ol class="install-steps">
          {STEPS.map(({ text, icon }) => (
            <li key={text}>
              <div class="install-step">
                <span class="install-step-art">
                  {icon && <PixelArt rows={icon} scale={2} inTextColour="outline" />}
                </span>
                <span class="install-step-words" data-install-step>
                  {text}
                </span>
              </div>
            </li>
          ))}
        </ol>
        <p>Mejor en tu propio móvil o tableta</p>
      </div>
      <div class="sheet-end stack" {...HELD_WITH_TABS}>
        <Button variant="primary" worksOffline control={understood} onClick={onUnderstood}>
          Entendido
        </Button>
      </div>
    </Sheet>
  );
}
