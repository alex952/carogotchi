/**
 * The generator of the sprite sheets. The acceptance tests import only this module. Contracts:
 * `apps/api/test/CONTRACTS-3.1.md` to `CONTRACTS-3.4.md`.
 */
export { composeFrame, composeSheet, silhouetteOf } from './compose.ts';
export { CONTACT_SHEET, contactSheet, writeContactSheet } from './contact-sheet.ts';
export { buildArt, checkArt, loadSources, writeArt } from './files.ts';
export { APP_ICONS, scaleIcon } from './icon.ts';
export { encodePng } from './png.ts';
export { ArtSourceError, problemLine } from './problem.ts';
export type * from './types.ts';
export { validate } from './validate.ts';
export { MAX_PNG_BYTES, MAX_SPRITES_BYTES, overweight } from './weight.ts';
