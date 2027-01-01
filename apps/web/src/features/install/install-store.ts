/**
 * What the browser says about installing the game, kept in memory for «Yo» and Casa, and what this
 * device keeps of it. Contracts: `apps/api/test/CONTRACTS-9.1.md`. It listens from the moment that it
 * loads, before anybody has a session: the offer of the browser comes once.
 */
import { useLayoutEffect, useState } from 'preact/hooks';
import {
  INSTALL_KEYS,
  type InstallMode,
  installModeOf,
  isCardDue,
  localDay,
  nextOpenDays,
  readOpenDays,
} from './install-state';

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

/** `beforeinstallprompt`, which only Chromium has and the DOM types lack. */
interface InstallOffer extends Event {
  readonly prompt: () => Promise<unknown>;
  readonly userChoice: Promise<{ readonly outcome: 'accepted' | 'dismissed' }>;
}

// Only a new page changes these two.
const standalone =
  matchMedia('(display-mode: standalone)').matches ||
  ('standalone' in navigator && navigator.standalone === true);
/** Neither the `User-Agent` nor the size of the window: Safari on a Mac has no touch screen. */
const isIos =
  'standalone' in navigator && !('onbeforeinstallprompt' in window) && navigator.maxTouchPoints > 0;

/** The last one, not used yet. */
let offer: InstallOffer | undefined;
let asking = false;
let refused = false;
let installedNow = false;
let days: readonly string[] = [];
let seen = false;
/** In this page, also when the browser refuses to write it. */
let seenHere = false;

/** What the device keeps, with today counted. Without its storage no day counts, so there is no card. */
function readDevice(): void {
  days = [];
  try {
    const stored = readOpenDays(localStorage.getItem(INSTALL_KEYS.openDays));
    seen = localStorage.getItem(INSTALL_KEYS.cardSeen) !== null;
    days = stored;
    const next = nextOpenDays(stored, localDay(new Date()));
    if (next === stored) return;
    localStorage.setItem(INSTALL_KEYS.openDays, JSON.stringify(next));
    days = next;
  } catch {
    // Refused. What could be read stays, and a day that could not be written does not count.
  }
}

const listeners = new Set<(now: Install) => void>();
const installedListeners = new Set<() => void>();

function look(): Install {
  const mode = installModeOf({
    standalone,
    installedNow,
    hasPrompt: !!offer || asking,
    refused,
    isIos,
  });
  const cardDue = isCardDue({ mode, days, seen: seen || seenHere });
  return { mode, asking, cardDue, install, markCardSeen };
}

function publish(): void {
  current = look();
  for (const listener of listeners) listener(current);
}

async function install(): Promise<InstallOutcome> {
  if (!offer || asking) return 'ignored';
  const used = offer;
  // Before anything waits: the browser lets each one be used once.
  offer = undefined;
  asking = true;
  publish();
  let outcome: InstallOutcome;
  try {
    const [, choice] = await Promise.all([used.prompt(), used.userChoice]);
    outcome = choice.outcome === 'accepted' ? 'accepted' : 'dismissed';
  } catch {
    outcome = 'failed';
  }
  asking = false;
  if (outcome === 'accepted') setInstalled();
  else refused = true;
  publish();
  return outcome;
}

function markCardSeen(): void {
  seenHere = true;
  try {
    localStorage.setItem(INSTALL_KEYS.cardSeen, '1');
  } catch {
    // The card then goes for as long as the page is open.
  }
  publish();
}

/** For as long as the page is open, whatever the browser offers later. */
function setInstalled(): void {
  installedNow = true;
  offer = undefined;
}

readDevice();
let current = look();

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  if (installedNow) return;
  offer = event as InstallOffer;
  publish();
});

window.addEventListener('appinstalled', () => {
  setInstalled();
  publish();
  for (const listener of installedListeners) listener();
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  readDevice();
  publish();
});

/** Renders again when any of it changes. */
export function useInstall(): Install {
  const [shown, setShown] = useState(current);
  useLayoutEffect(() => {
    // It can have changed since this render.
    setShown(current);
    listeners.add(setShown);
    return () => {
      listeners.delete(setShown);
    };
  }, []);
  return shown;
}

/** Calls back with each `appinstalled`. Gives how to stop. */
export const onInstalled = (listener: () => void): (() => void) => {
  installedListeners.add(listener);
  return () => {
    installedListeners.delete(listener);
  };
};
