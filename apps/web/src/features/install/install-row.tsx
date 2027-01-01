import type { RefObject } from 'preact';
import { useId } from 'preact/hooks';
import { Button } from '../../app/button';
import type { Install } from './install-store';
import { ON_HOME_SCREEN } from './install-text';

interface InstallRowProps {
  readonly install: Install;
  /** The rest of the screen waits for an answer. */
  readonly disabled: boolean;
  /** For whoever looks at whether its button has the focus. */
  readonly control: RefObject<HTMLButtonElement | null>;
  /** «Instalar». */
  readonly onInstall: () => void;
  /** On an iPhone or an iPad, where the whole row is the button that opens the steps. */
  readonly onSteps: (opener: HTMLElement) => void;
}

/** «Poner en la pantalla de inicio» of «Yo», only where the game can be installed. */
export function InstallRow({ install, disabled, control, onInstall, onSteps }: InstallRowProps) {
  const wordsId = useId();
  if (install.mode === 'ios') {
    return (
      <Button worksOffline disabled={disabled} control={control} onClick={onSteps}>
        {ON_HOME_SCREEN}
      </Button>
    );
  }
  if (install.mode !== 'available') return null;
  return (
    <div class="row">
      <p id={wordsId} class="install-words">
        {ON_HOME_SCREEN}
      </p>
      <Button
        worksOffline
        disabled={disabled}
        control={control}
        pressed={install.asking}
        describedBy={wordsId}
        onClick={onInstall}
      >
        Instalar
      </Button>
    </div>
  );
}
