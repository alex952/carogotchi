/** Node-only helpers that read repository files. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

export const ROOT = path.resolve(import.meta.dirname, '../../../..');

export const read = (relative: string): string => readFileSync(path.join(ROOT, relative), 'utf8');
export const exists = (relative: string): boolean => existsSync(path.join(ROOT, relative));

const SKIP = new Set(['node_modules', 'dist', '.wrangler', '.git', 'coverage']);

/** Repository-relative POSIX paths of every file under `relative`. */
export function walk(relative: string): string[] {
  if (!exists(relative)) return [];
  return readdirSync(path.join(ROOT, relative), { withFileTypes: true }).flatMap((entry) => {
    if (SKIP.has(entry.name)) return [];
    const child = path.posix.join(relative, entry.name);
    return entry.isDirectory() ? walk(child) : [child];
  });
}

/** Production sources of every app and package (tests excluded). */
export function sources(): string[] {
  return ['apps', 'packages']
    .flatMap((group) =>
      exists(group)
        ? readdirSync(path.join(ROOT, group)).flatMap((name) => walk(`${group}/${name}/src`))
        : [],
    )
    .filter((file) => /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(file))
    .filter((file) => !/\.(test|spec)\.[a-z]+$/.test(file));
}

// Matches strings first, so comment markers inside them survive.
const STRING_OR_COMMENT =
  /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\/[^\n]*|\/\*[\s\S]*?\*\//g;

export const stripComments = (code: string): string =>
  code.replace(STRING_OR_COMMENT, (_match, literal: string | undefined) => literal ?? ' ');

export function parseJsonc<T = Record<string, unknown>>(text: string): T {
  const noTrailingCommas = stripComments(text).replace(
    /("(?:\\.|[^"\\])*")|,(?=\s*[}\]])/g,
    (_match, literal: string | undefined) => literal ?? '',
  );
  return JSON.parse(noTrailingCommas) as T;
}
