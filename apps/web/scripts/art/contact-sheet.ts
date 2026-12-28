/** The contact sheet, on which a person approves the art (E03-REQ-72 and 75). Never deployed. */
import type { ArtSources, Grid } from './types.ts';

/** From the root of the repository. */
export const CONTACT_SHEET = 'docs/art/hoja-de-contacto.png';

/** The whole sheet with one letter per pixel of the drawings: the PNG has 4×4 of its own for each. */
export function contactSheet(_sources: ArtSources, _icons: readonly Grid[]): Grid {
  throw new Error('Story 3.4 has yet to write it');
}

/**
 * `art:sheet` for a folder with the layout of `apps/web`, inside its repository. Gives the path that
 * it wrote from the root of that repository, or nothing if the pixels were already those.
 */
export function writeContactSheet(_webDir: string, _icons: readonly Grid[]): readonly string[] {
  throw new Error('Story 3.4 has yet to write it');
}
