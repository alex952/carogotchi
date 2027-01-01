/** The list of the shell and its version. Contracts: `apps/api/test/CONTRACTS-9.2.md`. */
import type { SwBuild } from './build-line.ts';

/**
 * `files` are those of the output, by their path from it: the client bundle and `public/`, `_headers`
 * included. `code` is that of the worker. Throws, and so breaks the build, as R489 and R490 say. STUB.
 */
export function swBuild(
  _files: ReadonlyMap<string, string | Uint8Array>,
  _code: string,
  disabled: boolean,
): SwBuild {
  return { version: '0'.repeat(12), precache: ['/'], disabled };
}
