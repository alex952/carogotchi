/** Who says whether the game may reload by itself. Contracts: `apps/api/test/CONTRACTS-9.2.md`. */
import type { HomeNow } from './reload-rules';

/** Casa gives, while it is on the screen, how to ask it. Gives how to stop. STUB. */
export function letReload(_homeNow: () => HomeNow): () => void {
  return () => {};
}

/** `mayReload` with what holds at this very moment. STUB: it never may. */
export const canReload = (): boolean => false;
