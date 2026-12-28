/**
 * The generator of the sprite sheets. The acceptance tests import only this module. Contracts:
 * `apps/api/test/CONTRACTS-3.1.md`.
 */
import type { ArtProblem, ArtSources, Faces, Grid, Recipe, SpeciesStage, Stage } from './types.ts';

export type * from './types.ts';

const pending = (): never => {
  throw new Error('Story 3.1 has yet to write this');
};

/** What `loadSources` throws: every error of grammar of every file. */
export class ArtSourceError extends Error {
  override readonly name = 'ArtSourceError';
  readonly problems: readonly ArtProblem[];

  constructor(problems: readonly ArtProblem[]) {
    super(problems.map(problemLine).join('\n'));
    this.problems = problems;
  }
}

/** `{file} [{section}] row {row}, column {column}: R{rule} {message}` */
export const problemLine = ({ file, section, row, column, rule, message }: ArtProblem): string =>
  `${file} [${section}] row ${row}, column ${column}: R${rule} ${message}`;

/** Reads `artDir`. Throws one `ArtSourceError` with all the errors of rule 1. */
export const loadSources: (artDir: string) => ArtSources = pending;

/** A frame of 32×32 of a baby or an adult. */
export const composeFrame: (body: SpeciesStage, recipe: Recipe, faces: Faces) => Grid = pending;

/** The sheet of a Species: 128×64 for the egg and 128×192 for the others. */
export const composeSheet: (sources: ArtSources, speciesId: string, stage: Stage) => Grid = pending;

/** The same drawing with every pixel that is not transparent in `K`. */
export const silhouetteOf: (grid: Grid) => Grid = pending;

/** Rules 2 to 9. Empty when all is well. */
export const validate: (sources: ArtSources) => readonly ArtProblem[] = pending;

export const encodePng: (grid: Grid) => Uint8Array = pending;

/** Every generated file, by its path from `apps/web`. Throws if a rule is broken. */
export const buildArt: (artDir: string) => ReadonlyMap<string, string | Uint8Array> = pending;

/**
 * `art:build` on a folder with the layout of `apps/web`: gives the paths that it wrote or deleted.
 * With an error of a rule it throws and writes nothing.
 */
export const writeArt: (webDir: string) => readonly string[] = pending;

/** `art:check` on a folder with the layout of `apps/web`: one line per problem, or none. */
export const checkArt: (webDir: string) => readonly string[] = pending;
