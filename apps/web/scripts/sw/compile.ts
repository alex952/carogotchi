/** The code of the worker as the build publishes it, without its first line. */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { transformWithOxc } from 'vite';

const SOURCE = path.resolve(import.meta.dirname, '../../src/sw/sw.ts');

/** It is one classic script with no imports, so taking its types away is all that it needs. */
export async function workerCode(): Promise<string> {
  const { code } = await transformWithOxc(await readFile(SOURCE, 'utf8'), SOURCE, {
    sourcemap: false,
  });
  return code;
}
