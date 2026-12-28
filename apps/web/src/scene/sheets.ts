import { manifest, type Stage } from './manifest';

/** Every sheet asked for. Kept, so that the browser does not drop one and ask for it again. */
const asked = new Map<string, HTMLImageElement>();
/** Those that did not load: they are not asked for again while the page lasts. */
const failed = new Set<string>();

/** The address of a sheet, if the manifest has the Species. */
export const sheetOf = (species: string, stage: Stage, silhouette = false): string | undefined =>
  Object.hasOwn(manifest.species, species)
    ? manifest.species[species]?.[stage][silhouette ? 'silhouette' : 'src']
    : undefined;

/** Asks for an address of the manifest, once while the page lasts. */
export function askForSheet(url: string): HTMLImageElement {
  const known = asked.get(url);
  if (known) return known;
  const image = new Image();
  image.addEventListener('error', () => failed.add(url));
  image.src = url;
  asked.set(url, image);
  return image;
}

export const hasFailed = (url: string): boolean => failed.has(url);
