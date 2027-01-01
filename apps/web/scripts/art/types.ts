/** One string per row, one letter of the legend per pixel. Rows and columns count from 0. */
export type Grid = readonly string[];

export type Stage = 'egg' | 'baby' | 'adult';

export type EyesName = 'open' | 'blink' | 'closed' | 'happy' | 'sad' | 'ill';
export type MouthName = 'neutral' | 'open' | 'smile' | 'frown';

/** The top left corner of a hole of the face. */
export interface Anchor {
  readonly x: number;
  readonly y: number;
}

/** A baby or an adult, before any face is drawn on it. */
export interface SpeciesStage {
  readonly body: Grid;
  /** Of a hole of 12×4. */
  readonly eyes: Anchor;
  /** Of a hole of 6×3. */
  readonly mouth: Anchor;
}

export interface SpeciesArt {
  readonly egg: Grid;
  readonly baby: SpeciesStage;
  readonly adult: SpeciesStage;
}

export interface Faces {
  readonly eyes: Readonly<Record<EyesName, Grid>>;
  readonly mouths: Readonly<Record<MouthName, Grid>>;
}

/** An effect, or a background. */
export interface LayerArt {
  readonly ms: number;
  readonly frames: readonly Grid[];
}

/** Everything under `art/`, already read and without errors of grammar. */
export interface ArtSources {
  /** By id, which is the name of the file. */
  readonly species: ReadonlyMap<string, SpeciesArt>;
  readonly faces: Faces;
  /** By name of the file, backgrounds included. */
  readonly layers: ReadonlyMap<string, LayerArt>;
  readonly unknown: Readonly<Record<Stage, Grid>>;
  /** That of the app: 32×32, and `.` is what the generator fills with coral. */
  readonly icon: Grid;
}

/** How a frame of a baby or an adult is made. */
export interface Recipe {
  /** Pixels down; negative is up. */
  readonly dy: number;
  /** Pixels to the right; negative is to the left. */
  readonly dx: -1 | 0 | 1;
  readonly eyes: EyesName;
  readonly mouth: MouthName;
}

export interface ArtProblem {
  /** From the root of the repository, with `/`. */
  readonly file: string;
  /** Without brackets; that of a generated frame is like `baby sad#0`. */
  readonly section: string;
  readonly row: number;
  readonly column: number;
  readonly rule: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  readonly message: string;
}
