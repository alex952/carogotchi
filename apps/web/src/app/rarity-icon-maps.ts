/**
 * The signs of rarity, of 16×16, letter by letter as DESIGN.md has them, «Colección y Carodex»: with
 * the legend of `apps/web/art`, as `item-icon-maps.ts`. Only data and without imports, because the
 * contact sheet loads it in plain Node.
 */

/** One star of a common Species. Its `Y` is what changes with the rarity. */
const STAR: readonly string[] = [
  '................',
  '.......KK.......',
  '......KYYK......',
  '......KYYK......',
  '.....KYCYYK.....',
  'KKKKKKYCYYKKKKKK',
  'KYYYYCCYYYYYYYYK',
  '.KYYYCYYYYYYYYK.',
  '..KYYYYYYYYYYK..',
  '...KYYYYYYYYK...',
  '...KYYYYYYYYK...',
  '..KYYYYYYYYYYK..',
  '..KYYYYKKYYYYK..',
  '.KYYYKK..KKYYYK.',
  '.KKKK......KKKK.',
  '................',
];

const filledWith = (letter: string): readonly string[] =>
  STAR.map((row) => row.replaceAll('Y', letter));

/** One star, by the rarity of the content. How many are drawn is for whoever shows them. */
export const RARITY_STARS = {
  common: STAR,
  rare: filledWith('G'),
  very_rare: filledWith('V'),
} as const;

/** «De amistad»: two hearts linked, which go in the place of the stars. */
export const FRIENDSHIP_HEARTS: readonly string[] = [
  '................',
  '................',
  '..KKK.KKK.......',
  '.KHHHKHHHK......',
  'KHCHHHHKKKKKKK..',
  'KHHHHHKVVVKVVVK.',
  'KHHHHKVCVVVVVVVK',
  '.KHHHKVVVVVVVVVK',
  '..KHHKVVVVVVVVVK',
  '...KHHKVVVVVVVK.',
  '....KHHKVVVVVK..',
  '.....KKKKVVVK...',
  '.........KVK....',
  '..........K.....',
  '................',
  '................',
];
