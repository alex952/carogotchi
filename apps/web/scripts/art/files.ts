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
import { generate, ICONS, SPRITES } from './build.ts';
import { type ReadSources, readSources } from './parse.ts';
import { readPng } from './png.ts';
import { ArtSourceError, problemLine } from './problem.ts';
import type { ArtProblem, ArtSources } from './types.ts';
import { judge } from './validate.ts';
import { overweight } from './weight.ts';

const isComplete = (sources: ReadSources): sources is ArtSources =>
  !!sources.faces && !!sources.unknown && !!sources.icon;

/** Every problem of the sources and, if there is none, the sources. */
function attempt(artDir: string) {
  const { sources, problems: grammar } = readSources(artDir);
  const problems: readonly ArtProblem[] = [...grammar, ...judge(sources)];
  return { problems, sources: !problems.length && isComplete(sources) ? sources : undefined };
}

export function loadSources(artDir: string): ArtSources {
  const { sources, problems } = readSources(artDir);
  if (problems.length || !isComplete(sources)) throw new ArtSourceError(problems);
  return sources;
}

/** As `loadSources`, for sources that also have to keep rules 2 to 9. */
export function soundSources(artDir: string): ArtSources {
  const { problems, sources } = attempt(artDir);
  if (!sources) throw new ArtSourceError(problems);
  return sources;
}

export function buildArt(artDir: string): ReadonlyMap<string, string | Uint8Array> {
  return generate(soundSources(artDir));
}

/** Every file under a folder that is only for generated files, both by their path from `webDir`. */
const committedIn = (webDir: string, folder: string): string[] => {
  const directory = path.join(webDir, folder);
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

/** Writes a generated file, unless the one on disk is as good. Says whether it did. */
export function writeIfChanged(file: string, content: string | Uint8Array): boolean {
  if (existsSync(file) && !difference(file, content)) return false;
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
  return true;
}

export function writeArt(webDir: string): readonly string[] {
  const files = buildArt(path.join(webDir, 'art'));
  const changed: string[] = [];
  const committed = [...committedIn(webDir, SPRITES), ...committedIn(webDir, ICONS)];
  for (const orphan of committed.filter((name) => !files.has(name))) {
    rmSync(path.join(webDir, orphan));
    changed.push(orphan);
  }
  for (const [name, content] of files) {
    if (writeIfChanged(path.join(webDir, name), content)) changed.push(name);
  }
  return changed;
}

export function checkArt(webDir: string): readonly string[] {
  const { problems, sources } = attempt(path.join(webDir, 'art'));
  if (!sources) return problems.map(problemLine);
  const files = generate(sources);
  const lines: string[] = [];
  const say = (name: string, what: string) => lines.push(`apps/web/${name}: ${what}`);
  for (const [name, content] of files) {
    const file = path.join(webDir, name);
    const found = existsSync(file) ? difference(file, content) : 'is missing';
    if (found) say(name, found);
  }
  const sprites = committedIn(webDir, SPRITES);
  for (const name of [...sprites, ...committedIn(webDir, ICONS)]) {
    if (!files.has(name)) say(name, 'is not generated');
  }
  // The budget is that of the sprites: the icons of the app do not count.
  const sizes = sprites.map((name) => [name, statSync(path.join(webDir, name)).size] as const);
  return [...lines, ...overweight(new Map(sizes))];
}
