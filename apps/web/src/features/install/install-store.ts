/**
 * What the browser says about installing the game, kept in memory for «Yo» and Casa. Contracts:
 * `apps/api/test/CONTRACTS-9.1.md`. Without logic yet: nothing can be installed.
 */
import type { InstallMode } from './install-state';

/** `failed`: the dialog did not open. `ignored`: there is no offer to use, or it is being answered. */
export type InstallOutcome = 'accepted' | 'dismissed' | 'failed' | 'ignored';

export interface Install {
  readonly mode: InstallMode;
  /** The dialog of the browser is open: «Instalar» stays sunken. */
  readonly asking: boolean;
  /** Casa has to show the card. */
  readonly cardDue: boolean;
  /** Opens the dialog of the browser. Only in `available`: in `ios` the screen opens the sheet. */
  readonly install: () => Promise<InstallOutcome>;
  /** The card does not come again on this device. */
  readonly markCardSeen: () => void;
}

const NOTHING: Install = {
  mode: 'unsupported',
  asking: false,
  cardDue: false,
  install: async () => 'ignored',
  markCardSeen: () => {},
};

/** Renders again when any of it changes. */
export const useInstall = (): Install => NOTHING;

/** Calls back with each `appinstalled`. Gives how to stop. */
export const onInstalled = (_listener: () => void): (() => void) => {
  return () => {};
};
