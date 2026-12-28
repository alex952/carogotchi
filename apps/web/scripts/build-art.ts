/**
 * `pnpm art:build`, `pnpm art:check` (`--check`) and `pnpm art:sheet` (`--sheet`). The contact
 * sheet comes with story 3.4: until then `--sheet` does nothing.
 */
import path from 'node:path';
import { ArtSourceError, checkArt, problemLine, writeArt } from './art/index.ts';

const WEB = path.resolve(import.meta.dirname, '..');

const fail = (lines: readonly string[]) => {
  for (const line of lines) console.error(line);
  process.exitCode = 1;
};

const build = () => {
  try {
    for (const file of writeArt(WEB)) console.log(`apps/web/${file}`);
  } catch (error) {
    if (!(error instanceof ArtSourceError)) throw error;
    fail(error.problems.map(problemLine));
  }
};

const [mode] = process.argv.slice(2);
if (mode === undefined) build();
else if (mode === '--check') {
  const problems = checkArt(WEB);
  if (problems.length) fail(problems);
} else if (mode !== '--sheet') fail([`Unknown option: ${mode}`]);
