/**
 * When the game may reload by itself to change to a new version. Pure and without imports, so that it
 * is tested without a browser. Contracts: `apps/api/test/CONTRACTS-9.2.md`.
 */

/** What Casa says of itself while it is on the screen, and the loading screen once it has failed. */
export interface HomeNow {
  /** It shows its Carogotchis, with nothing over it, no command on its way and no prize to show. */
  readonly free: boolean;
  /** «Reintentar» is on offer: a reload would forget which command it repeats. */
  readonly retrying: boolean;
  /** How many items won, or other good news, nobody has seen whole yet. */
  readonly untold: number;
  /** The game is being installed (`isInstallUnderWay`). */
  readonly installing: boolean;
}

export interface ReloadSignals {
  /** Undefined with any other screen than those two. */
  readonly home: HomeNow | undefined;
  /** `POST` without an answer, whichever screen sent them. */
  readonly pendingPosts: number;
  /** Without connection the reload would change Casa for the loading screen (D-E09-24). */
  readonly online: boolean;
}

export function mayReload({ home, pendingPosts, online }: ReloadSignals): boolean {
  if (!home || !online || pendingPosts > 0) return false;
  return home.free && !home.retrying && home.untold === 0 && !home.installing;
}
