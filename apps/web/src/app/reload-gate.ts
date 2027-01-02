/** Who says whether the game may reload by itself. Contracts: `apps/api/test/CONTRACTS-9.2.md`. */
import { holdPosts, pendingPosts } from './api-client';
import { type HomeNow, mayReload } from './reload-rules';

let askHome: (() => HomeNow) | undefined;

/**
 * Casa gives, while it is on the screen, how to ask it, and so does the loading screen once it has failed.
 * Gives how to stop.
 */
export function letReload(homeNow: () => HomeNow): () => void {
  askHome = homeNow;
  return () => {
    // Another one may have taken its place already.
    if (askHome === homeNow) askHome = undefined;
  };
}

/** `mayReload` with what holds at this very moment. */
export const canReload = (): boolean =>
  mayReload({ home: askHome?.(), pendingPosts: pendingPosts(), online: navigator.onLine });

/**
 * From now on nothing can be touched nor typed and no `POST` leaves, although nothing of it is seen: what
 * the page took now would be lost with it. Gives how to undo it.
 */
export function freeze(): () => void {
  const root = document.documentElement;
  // `inert` takes the focus away.
  const focused = document.activeElement as HTMLElement | null;
  root.inert = true;
  holdPosts(true);
  return () => {
    root.inert = false;
    holdPosts(false);
    focused?.focus({ preventScroll: true });
  };
}
