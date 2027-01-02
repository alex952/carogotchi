/**
 * Whether the game can be installed from here, and whether Casa says so. Pure and without imports, so
 * that its tests need no browser: `apps/api/test/CONTRACTS-9.1.md`.
 */

/** In `localStorage`, and nowhere else (INV-6). None of it ever leaves the device. */
export const INSTALL_KEYS = {
  /** JSON: the first two local dates, as `2027-01-04`, on which the game was open. */
  openDays: 'install.openDays',
  /** `1` once the card of Casa does not have to come again. */
  cardSeen: 'install.cardSeen',
} as const;

export type InstallMode = 'installed' | 'available' | 'ios' | 'dismissed' | 'unsupported';

export interface InstallSignals {
  /** `matchMedia('(display-mode: standalone)')`, or `navigator.standalone === true`. */
  readonly standalone: boolean;
  /** `appinstalled`, or the dialog of the browser accepted. */
  readonly installedNow: boolean;
  /** A `beforeinstallprompt` is kept and not yet used, or the person has not answered its dialog. */
  readonly hasPrompt: boolean;
  /** The last dialog was closed without installing, or did not open. */
  readonly refused: boolean;
  /** An iPhone or an iPad: `standalone` in `navigator`, no `beforeinstallprompt` and a touch screen. */
  readonly isIos: boolean;
}

/** The first one that holds. */
export function installModeOf(signals: InstallSignals): InstallMode {
  if (signals.standalone || signals.installedNow) return 'installed';
  if (signals.hasPrompt) return 'available';
  if (signals.isIos) return 'ios';
  return signals.refused ? 'dismissed' : 'unsupported';
}

/** How many different days the game has to be opened on before Casa says anything. */
const CARD_DAYS = 2;

/** The date of the device, whatever the day of the Clan is. */
export const localDay = (now: Date): string =>
  [
    String(now.getFullYear()).padStart(4, '0'),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');

/** What `install.openDays` holds. What cannot be read counts as nothing, and is written over. */
export function readOpenDays(stored: string | null): readonly string[] {
  let days: unknown;
  try {
    days = JSON.parse(stored ?? '[]');
  } catch {
    return [];
  }
  const isSound =
    Array.isArray(days) &&
    days.length <= CARD_DAYS &&
    new Set(days).size === days.length &&
    days.every((day) => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day));
  return isSound ? (days as readonly string[]) : [];
}

/** With today, unless it is there or there are enough. The same array if nothing changes. */
export const nextOpenDays = (days: readonly string[], today: string): readonly string[] =>
  days.length >= CARD_DAYS || days.includes(today) ? days : [...days, today];

export const isCardDue = ({
  mode,
  days,
  seen,
}: {
  readonly mode: InstallMode;
  readonly days: readonly string[];
  readonly seen: boolean;
}): boolean => (mode === 'available' || mode === 'ios') && days.length >= CARD_DAYS && !seen;

/** From the top of the window, in px. */
export interface Span {
  readonly top: number;
  readonly bottom: number;
}

/** At least half of the card is in what can be seen of the page (D-E09-21). */
export function isHalfSeen(card: Span, view: Span): boolean {
  const height = card.bottom - card.top;
  const shown = Math.min(card.bottom, view.bottom) - Math.max(card.top, view.top);
  return height > 0 && shown >= height / 2;
}

const LEFT_FOR: readonly string[] = ['backpack', 'clan', 'wall', 'carodex', 'me'];

/**
 * Whether the person leaves Casa by going to that step of `Entry`. What opens over Casa by itself, or
 * takes its place without anybody having chosen to leave, is not that (D-E09-14).
 */
export const isLeavingHome = (to: string): boolean => LEFT_FOR.includes(to);

/** How long after an accepted dialog the web waits for the browser to say that it is installed. */
export const INSTALL_WAIT_MS = 60_000;

/**
 * Whether an install is half way: its dialog is open, or it was accepted less than a minute ago and
 * `appinstalled` has not come. Some browsers never send it, so the wait has an end.
 */
export function isInstallUnderWay({
  asking,
  acceptedAt,
  now,
}: {
  readonly asking: boolean;
  /** When the dialog was accepted, until `appinstalled` comes. In milliseconds, as `now`. */
  readonly acceptedAt: number | undefined;
  readonly now: number;
}): boolean {
  if (asking) return true;
  if (acceptedAt === undefined) return false;
  // A clock that somebody has put back must not stop the updates.
  return now >= acceptedAt && now - acceptedAt < INSTALL_WAIT_MS;
}
