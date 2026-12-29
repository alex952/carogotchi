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
export function say({ wins }: ToastQueue, message?: Message): ToastQueue {
  return message ? { said: message, wins } : { wins };
}

/** Behind everything that waits. */
export function win(queue: ToastQueue, wins: readonly Message[]): ToastQueue {
  return { ...queue, wins: [...queue.wins, ...wins] };
}

/** The one on the screen. */
export function shown({ said, wins }: ToastQueue): Message | undefined {
  return said ?? wins[0];
}

/** Whether the one on the screen goes away by itself: a win, or anything with a win behind it. */
export function passes({ wins }: ToastQueue): boolean {
  return wins.length > 0;
}

/** Without the one on the screen, whose time is over. */
export function next({ said, wins }: ToastQueue): ToastQueue {
  return { wins: said ? wins : wins.slice(1) };
}
