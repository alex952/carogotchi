/** `art:build` and `art:check` on a folder with the layout of `apps/web`. */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { generate, SPRITES } from './build.ts';
import { type ReadSources, readSources } from './parse.ts';
import { readPng } from './png.ts';
import { ArtSourceError, problemLine } from './problem.ts';
import type { ArtProblem, ArtSources } from './types.ts';
import { judge } from './validate.ts';
import { overweight } from './weight.ts';

const isComplete = (sources: ReadSources): sources is ArtSources =>
  !!sources.faces && !!sources.unknown;

/** What is generated, or every problem of the sources. */
function attempt(artDir: string) {
  const { sources, problems: grammar } = readSources(artDir);
  const problems: readonly ArtProblem[] = [...grammar, ...judge(sources)];
  return !problems.length && isComplete(sources)
    ? { problems, files: generate(sources) }
    : { problems, files: undefined };
}

export function loadSources(artDir: string): ArtSources {
  const { sources, problems } = readSources(artDir);
  if (problems.length || !isComplete(sources)) throw new ArtSourceError(problems);
  return sources;
}

export function buildArt(artDir: string): ReadonlyMap<string, string | Uint8Array> {
  const { problems, files } = attempt(artDir);
  if (!files) throw new ArtSourceError(problems);
  return files;
}

/** Every file under `public/sprites`, by its path from `webDir`. */
const committedSprites = (webDir: string): string[] => {
  const directory = path.join(webDir, SPRITES);
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) =>
      path.relative(webDir, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'),
    )
    .sort();
};

/** How a committed file differs from the generated one, if it does. */
export function difference(file: string, wanted: string | Uint8Array): string | undefined {
  const found = readFileSync(file);
  if (typeof wanted === 'string') {
    return found.equals(Buffer.from(wanted)) ? undefined : 'differs from what is generated';
  }
  const png = readPng(found);
  if (png?.extra.length) return `has the chunk ${png.extra.join(' and ')}`;
  const expected = readPng(Buffer.from(wanted));
  // By its pixels: zlib may compress differently on another platform.
  return png && expected && png.pixels.equals(expected.pixels)
    ? undefined
    : 'differs from what is generated';
}

export function writeArt(webDir: string): readonly string[] {
  const files = buildArt(path.join(webDir, 'art'));
  const changed: string[] = [];
  for (const orphan of committedSprites(webDir).filter((name) => !files.has(name))) {
    rmSync(path.join(webDir, orphan));
    changed.push(orphan);
  }
  for (const [name, content] of files) {
    const file = path.join(webDir, name);
    if (existsSync(file) && !difference(file, content)) continue;
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
    changed.push(name);
  }
  return changed;
}

export function checkArt(webDir: string): readonly string[] {
  const { problems, files } = attempt(path.join(webDir, 'art'));
  if (!files) return problems.map(problemLine);
  const lines: string[] = [];
  const say = (name: string, what: string) => lines.push(`apps/web/${name}: ${what}`);
  for (const [name, content] of files) {
    const file = path.join(webDir, name);
    const found = existsSync(file) ? difference(file, content) : 'is missing';
    if (found) say(name, found);
  }
  const committed = committedSprites(webDir);
  for (const name of committed.filter((one) => !files.has(one))) say(name, 'is not generated');
  const sizes = committed.map((name) => [name, statSync(path.join(webDir, name)).size] as const);
  return [...lines, ...overweight(new Map(sizes))];
}
