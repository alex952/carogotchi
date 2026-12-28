import type { ArtProblem } from './types.ts';

/** `{file} [{section}] row {row}, column {column}: R{rule} {message}` */
export const problemLine = ({ file, section, row, column, rule, message }: ArtProblem): string =>
  `${file} [${section}] row ${row}, column ${column}: R${rule} ${message}`;

/** What `loadSources` throws: every error of grammar of every file. */
export class ArtSourceError extends Error {
  override readonly name = 'ArtSourceError';
  readonly problems: readonly ArtProblem[];

  constructor(problems: readonly ArtProblem[]) {
    super(problems.map(problemLine).join('\n'));
    this.problems = problems;
  }
}

/** Where a source file is, as a problem names it, also for a copy somewhere else. */
export const sourceFile = (relative: string): string => `apps/web/art/${relative}`;
