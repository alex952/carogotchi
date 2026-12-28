import { manifest, type Stage } from './manifest';

/** Every sheet asked for. Kept, so that the browser does not drop one and ask for it again. */
const asked = new Map<string, HTMLImageElement>();
/** Those that did not load. One that is asked for again is here until it loads. */
const failed = new Set<string>();

// With the connection back, whoever needs one of them asks for it again. This listener has to run
// before those of the sprites, and it does: it is added when the module loads.
window.addEventListener('online', () => {
  for (const url of failed) asked.delete(url);
});

/** The address of a sheet, if the manifest has the Species. */
export const sheetOf = (species: string, stage: Stage, silhouette = false): string | undefined =>
  Object.hasOwn(manifest.species, species)
    ? manifest.species[species]?.[stage][silhouette ? 'silhouette' : 'src']
    : undefined;

/** A rule keeps the image that failed, and paints nothing, until its `background-image` is set again. */
function paintAgain(url: string): void {
  for (const { cssRules } of document.styleSheets) {
    for (const rule of cssRules) {
      if (!(rule instanceof CSSStyleRule)) continue;
      const { backgroundImage } = rule.style;
      if (!backgroundImage.includes(url)) continue;
      rule.style.backgroundImage = 'none';
      rule.style.backgroundImage = backgroundImage;
    }
  }
}

/** Asks for an address of the manifest, once unless it failed and the connection has come back. */
export function askForSheet(url: string): HTMLImageElement {
  const known = asked.get(url);
  if (known) return known;
  const image = new Image();
  image.addEventListener('error', () => failed.add(url));
  image.addEventListener('load', () => {
    if (failed.delete(url)) paintAgain(url);
  });
  image.src = url;
  asked.set(url, image);
  return image;
}

/**
 * Runs `then` when a sheet has loaded or failed, or after `most` ms: at once if it already has.
 * Gives what stops the wait.
 */
export function whenSettled(url: string, most: number, then: () => void): () => void {
  const image = askForSheet(url);
  if (image.complete) {
    then();
    return () => {};
  }
  const stop = () => {
    clearTimeout(timer);
    image.removeEventListener('load', settle);
    image.removeEventListener('error', settle);
  };
  const settle = () => {
    stop();
    then();
  };
  const timer = setTimeout(settle, most);
  image.addEventListener('load', settle);
  image.addEventListener('error', settle);
  return stop;
}

export const hasFailed = (url: string): boolean => failed.has(url);
