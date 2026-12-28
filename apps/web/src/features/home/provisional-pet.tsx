import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { PixelArt } from '../../app/pixel-art';
import { ADULT, BABY, BADGE_EGG, EGG, WARMTH } from '../../app/provisional-art';
import type { StatePhrase } from './scene';

/** A strip of the nest, from its first and last column, counted from 1 as DESIGN.md does. */
const strip = (row: string, first: number, last: number, inside: string): string => {
  const edged = `K${inside.repeat(last - first - 1)}K`;
  return row.slice(0, first - 1) + edged + row.slice(last);
};

/** Two outlined strips in front of the egg: rows 26 to 28 and rows 29 and 30. */
const EGG_IN_NEST = EGG.map((row, index) => {
  const number = index + 1;
  if (number === 26 || number === 28) return strip(row, 4, 29, 'K');
  if (number === 27) return strip(row, 4, 29, 'T');
  if (number === 29) return strip(row, 6, 27, 'T');
  if (number === 30) return strip(row, 6, 27, 'K');
  return row;
});

/** What the drawing of an egg says to a screen reader. */
export const eggText = (egg: CarogotchiView['egg']): string =>
  egg ? `Huevo, calor ${egg.warmth} de ${egg.warmthToHatch}` : 'Huevo';

/** What the drawing of a baby or an adult says to a screen reader. */
export const petText = (
  name: CarogotchiView['name'],
  stage: CarogotchiView['stage'],
  state: StatePhrase,
): string => `${name}, ${stage === 'adult' ? 'adulto' : 'cría'}, ${state}`;

interface ProvisionalPetProps {
  readonly stage: CarogotchiView['stage'];
  /** The accessible name of the image. */
  readonly label: string;
  /** Only an egg that nobody has adopted. */
  readonly nest?: boolean;
  /** One pixel of the drawing to a side, or up. */
  readonly shift?: 'left' | 'right' | 'up';
  /** Whole number of CSS pixels per pixel of the drawing, out of a `pet-screen`. */
  readonly scale?: number;
}

const shifted = (rows: readonly string[], to: ProvisionalPetProps['shift']): readonly string[] => {
  switch (to) {
    case 'left':
      return rows.map((row) => `${row.slice(1)}.`);
    case 'right':
      return rows.map((row) => `.${row.slice(0, -1)}`);
    case 'up':
      // The last row of every drawing is empty.
      return [...rows.slice(1), ...rows.slice(-1)];
    default:
      return rows;
  }
};

/** Inside a `pet-screen` its size follows the width of that, in `styles.css`. */
export function ProvisionalPet({
  stage,
  label,
  nest = false,
  shift,
  scale = 4,
}: ProvisionalPetProps) {
  const rows = stage === 'adult' ? ADULT : stage === 'baby' ? BABY : nest ? EGG_IN_NEST : EGG;
  return <PixelArt class="pet" label={label} rows={shifted(rows, shift)} scale={scale} />;
}

export const WarmthIcon = ({ scale }: { readonly scale: number }) => (
  <PixelArt rows={WARMTH} scale={scale} />
);

/** Decorative: the header and the text of the drawing already say that it is an egg. */
export const EggBadge = () => (
  <span class="badge">
    <PixelArt rows={BADGE_EGG} scale={2} />
  </span>
);
