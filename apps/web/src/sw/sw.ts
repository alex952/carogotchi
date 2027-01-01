/**
 * The service worker: one classic script, without `import` or `export`. Contracts:
 * `apps/api/test/CONTRACTS-9.2.md`. STUB: it listens for nothing, so it gets installed and answers nothing.
 */

/** The first line of `/sw.js`, which the build writes (AD-82). As `SwBuild` of `scripts/sw/build-line.ts`. */
declare const BUILD: {
  readonly version: string;
  readonly precache: readonly string[];
  readonly disabled: boolean;
};
