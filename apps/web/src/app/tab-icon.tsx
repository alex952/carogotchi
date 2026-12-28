import { PixelArt } from './pixel-art';
import { TAB_ICONS, type TabIconName } from './tab-icon-maps';

/** The letters of the legend of the art that `pixel-art.tsx` has for another colour, or lacks. */
const LETTERS: Readonly<Record<string, string>> = {
  R: 'r', // coral
  B: 'R', // brick
  S: 'Y', // sky
  Y: 'S', // sun
  G: 'T', // tangerine
  T: 'Z', // stone
  H: 'B', // blush
  V: 'g', // grape
};

const translate = (row: string): string =>
  Array.from(row, (letter) => LETTERS[letter] ?? letter).join('');

/** Decorative: the word of the tab goes under it. No screen paints one until E04. */
export const TabIcon = ({ name }: { readonly name: TabIconName }) => (
  <PixelArt rows={TAB_ICONS[name].map(translate)} scale={2} />
);
