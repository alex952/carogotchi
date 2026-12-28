/**
 * The generator of the sprite sheets. The acceptance tests import only this module. Contracts:
 * `apps/api/test/CONTRACTS-3.1.md`.
 */
export { composeFrame, composeSheet, silhouetteOf } from './compose.ts';
export { buildArt, checkArt, loadSources, writeArt } from './files.ts';
export { encodePng } from './png.ts';
export { ArtSourceError, problemLine } from './problem.ts';
export type * from './types.ts';
export { validate } from './validate.ts';
