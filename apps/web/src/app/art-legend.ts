/** The letters of the legend of `apps/web/art` that `pixel-art.tsx` has for another colour, or lacks. */
const LETTERS: Readonly<Record<string, string>> = {
  N: 'n', // night
  R: 'r', // coral
  B: 'R', // brick
  E: 'a', // sea
  S: 'Y', // sky
  Y: 'S', // sun
  G: 'T', // tangerine
  T: 'Z', // stone
  H: 'B', // blush
  V: 'g', // grape
};

/** A map drawn with the legend of the art, as `PixelArt` paints it. */
export const fromArtLegend = (rows: readonly string[]): string[] =>
  rows.map((row) => Array.from(row, (letter) => LETTERS[letter] ?? letter).join(''));
