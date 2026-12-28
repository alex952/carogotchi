/**
 * What Casa says, one message at a time (D-E04-14): what came of the action first and then each item
 * won. Pure and without imports, so that it is tested without a browser.
 */

export interface Message {
  readonly text: string;
  /** Good news: it changes the icon. */
  readonly done?: boolean;
}

export interface ToastQueue {
  /** A result or a reason. The next one takes its place. */
  readonly said?: Message;
  /** Items won that have not been told in full, from the oldest to the newest. */
  readonly wins: readonly Message[];
}

/** How long a message is seen, unless it stays. */
export const TOAST_MS = 3000;

export const NOTHING_TO_SAY: ToastQueue = { wins: [] };

/**
 * `message` goes first, in the place of the last one that was said; without it, that one goes away.
 * The wins stay: one that was on the screen is seen again from its start.
 */
export function say(_queue: ToastQueue, _message?: Message): ToastQueue {
  throw new Error('not implemented');
}

/** Behind everything that waits. */
export function win(_queue: ToastQueue, _wins: readonly Message[]): ToastQueue {
  throw new Error('not implemented');
}

/** The one on the screen. */
export function shown(_queue: ToastQueue): Message | undefined {
  throw new Error('not implemented');
}

/** Whether the one on the screen goes away by itself: a win, or anything with a win behind it. */
export function passes(_queue: ToastQueue): boolean {
  throw new Error('not implemented');
}

/** Without the one on the screen, whose time is over. */
export function next(_queue: ToastQueue): ToastQueue {
  throw new Error('not implemented');
}
