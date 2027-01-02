/**
 * What the build and the tests share about `/sw.js`: its first line, the name of its cache and the
 * table of types. Contracts: `apps/api/test/CONTRACTS-9.2.md`. Pure and without imports.
 */

/** What the build puts in the worker. */
export interface SwBuild {
  /** 12 hexadecimal characters. */
  readonly version: string;
  /** The paths of the shell, sorted, each once. `/` is the page. */
  readonly precache: readonly string[];
  /** `SW_DISABLED=1`: this worker empties every cache and goes away. */
  readonly disabled: boolean;
}

/** What the files of `precache` may add up to, without compression (AD-87). */
export const PRECACHE_MAX_BYTES = 768 * 1024;

const CACHE_PREFIX = 'caromagotchi-';

export const cacheNameOf = (version: string): string => `${CACHE_PREFIX}${version}`;

/** By extension, the `Content-Type` that a file must come with. `/` is the only HTML. */
export const CONTENT_TYPES: Readonly<Record<string, readonly string[]>> = {
  css: ['text/css'],
  js: ['text/javascript', 'application/javascript'],
  png: ['image/png'],
  svg: ['image/svg+xml'],
  webmanifest: ['application/manifest+json'],
  woff: ['font/woff'],
  woff2: ['font/woff2'],
};

/** `/sw.js`: the line of this build, and then the code, which is the same in every build. */
export const writeWorker = (build: SwBuild, code: string): string =>
  `const BUILD = ${JSON.stringify(build)};\n${code}`;

/** What `writeWorker` was given. Throws if the text does not begin with that line. */
export function readWorker(text: string): { readonly build: SwBuild; readonly code: string } {
  const [, json, code] = /^const BUILD = (\{.*\});\n([\s\S]*)$/.exec(text) ?? [];
  if (json === undefined || code === undefined) throw new Error('not the sw.js of the build');
  return { build: JSON.parse(json) as SwBuild, code };
}
