/** Who says whether the game may reload by itself. Contracts: `apps/api/test/CONTRACTS-9.2.md`. */
import { pendingPosts } from './api-client';
import { type HomeNow, mayReload } from './reload-rules';

let askHome: (() => HomeNow) | undefined;

/** Casa gives, while it is on the screen, how to ask it. Gives how to stop. */
export function letReload(homeNow: () => HomeNow): () => void {
  askHome = homeNow;
  return () => {
    // Another Casa may have taken its place already.
    if (askHome === homeNow) askHome = undefined;
  };
}

/** `mayReload` with what holds at this very moment. */
export const canReload = (): boolean =>
  mayReload({ home: askHome?.(), pendingPosts: pendingPosts(), online: navigator.onLine });
