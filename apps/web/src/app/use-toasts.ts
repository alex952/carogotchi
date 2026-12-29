import { useRef, useState } from 'preact/hooks';
import {
  type Message,
  NOTHING_TO_SAY,
  next,
  passes,
  say,
  shown,
  TOAST_MS,
  type ToastQueue,
  win,
} from './toast-queue';
import { useExpiry } from './use-expiry';

/**
 * The queue of messages of a screen. While `isAway`, something takes their place or covers them:
 * nobody would see one go by, so none is told and no time passes.
 */
export function useToasts(isAway: boolean, first: ToastQueue = NOTHING_TO_SAY) {
  const [queue, setQueue] = useState(first);
  const told = isAway ? undefined : shown(queue);
  const latest = useRef(queue);
  latest.current = queue;
  useExpiry(
    passes(queue) ? told : undefined,
    // Something else may have been said since this render.
    () => setQueue((now) => (shown(now) === told ? next(now) : now)),
    TOAST_MS,
  );
  return {
    /** The one to show now. */
    told,
    /** Each item won is an element of its own, so that two of the same are announced twice. */
    toldKey: told === queue.said ? 'said' : told,
    /** In the place of what was said; without a message, that goes away. No item won does. */
    tell: (message?: Message) => setQueue((now) => say(now, message)),
    /** Items won, to tell after what is said. */
    tellWins: (wins: readonly Message[]) => setQueue((now) => win(now, wins)),
    /** The items won that nobody has seen whole yet, for whoever takes the place of the screen. */
    untold: () => latest.current.wins,
  };
}
