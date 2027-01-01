/** The list of the shell and its version. Contracts: `apps/api/test/CONTRACTS-9.2.md`. */
import { createHash } from 'node:crypto';
import path from 'node:path';
import { CONTENT_TYPES, PRECACHE_MAX_BYTES, type SwBuild } from './build-line.ts';

type Content = string | Uint8Array;

const sha256 = (content: Content): string => createHash('sha256').update(content).digest('hex');

/** `_headers` is not served, `sw.js` cannot list itself, and of `/api` nothing is ever kept. */
const isListed = (name: string): boolean => {
  const parts = name.split('/');
  return (
    name !== '_headers' &&
    name !== 'sw.js' &&
    parts[0] !== 'api' &&
    !parts.some((part) => part.startsWith('.'))
  );
};

/** `/index.html` answers with a redirect, which cannot serve a navigation. */
const servedAt = (name: string): string => (name === 'index.html' ? '/' : `/${name}`);

/**
 * `files` are those of the output, by their path from it: the client bundle and `public/`, `_headers`
 * included. `code` is that of the worker. Throws, and so breaks the build, as R489 and R490 say.
 */
export function swBuild(
  files: ReadonlyMap<string, Content>,
  code: string,
  disabled: boolean,
): SwBuild {
  const listed = new Map<string, Content>();
  for (const [name, content] of files) {
    if (!isListed(name)) continue;
    // The worker would refuse it on every device, and nobody would know.
    if (name !== 'index.html' && !Object.hasOwn(CONTENT_TYPES, path.posix.extname(name).slice(1))) {
      throw new Error(`sw.js: no Content-Type is known for ${name}`);
    }
    listed.set(servedAt(name), content);
  }
  if (!listed.has('/')) throw new Error('sw.js: index.html is missing');

  const shell = [...listed].sort(([one], [other]) => (one < other ? -1 : 1));
  const bytes = shell.reduce((sum, [, content]) => sum + Buffer.byteLength(content), 0);
  if (bytes > PRECACHE_MAX_BYTES) {
    throw new Error(`sw.js: the shell has ${bytes} bytes and ${PRECACHE_MAX_BYTES} is the most`);
  }

  const parts = [
    ...shell.map(([served, content]) => `${served} ${sha256(content)}`),
    sha256(code),
    // A new policy has to reach the cached page.
    sha256(files.get('_headers') ?? ''),
  ];
  return {
    version: sha256(parts.join('\n')).slice(0, 12),
    precache: shell.map(([served]) => served),
    disabled,
  };
}
