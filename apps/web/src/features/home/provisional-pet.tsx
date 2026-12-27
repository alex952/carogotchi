import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { PixelArt } from '../../app/pixel-art';

// Provisional art of E02, pixel by pixel from «Arte provisional de E02» of DESIGN.md.

const EGG = [
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '.............KKKKKK.............',
  '...........KKCCCCCCKK...........',
  '..........KCCCCCCCCCCK..........',
  '.........KCCCCCCCCCCCCK.........',
  '........KCCCCCCCCCCCCCCK........',
  '........KCCCCCCCCCCCCCCK........',
  '.......KCCCCCCCCCCCCCCCCK.......',
  '.......KCCCCCCCCCCCCCCCCK.......',
  '......KCCCCCCCCCCCCCCCCCCK......',
  '......KCCCCCCCCCCCCCCCCCCK......',
  '......KCCCCCCCCCCCCCCCCCCK......',
  '......KCCCCCCCCCCCCCCCCCCK......',
  '......KCCCCCCCCCCCCCCCCCCK......',
  '......KCCCCCCCCCCCCCCCCCCK......',
  '......KCCCCCCCCCCCCCCCCCCK......',
  '.......KLCCCLLCCLCCCLLCCK.......',
  '.......KLLCLLLLLLLCLLLLLK.......',
  '........KLLLLLLLLLLLLLLK........',
  '.........KFFLLLFFLLLFFK.........',
  '..........KKKFFFFFFKKK..........',
  '.............KKKKKK.............',
  '................................',
  '................................',
  '................................',
  '................................',
];

const BABY = [
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '...................KKK..........',
  '..................KLLLK.........',
  '..........KKKK...KFLLLK.........',
  '.........KLLLFK.KFKKKK..........',
  '..........KKKKFKFK..............',
  '..............KFFK..............',
  '..............KFFK..............',
  '............KKLLLLKK............',
  '..........KKLLLLLLLLKK..........',
  '.........KLLLLLLLLLLLLK.........',
  '........KLLLLLLLLLLLLLFK........',
  '........KLLCKLLLLLLCKFFK........',
  '.......KLLLKKLLLLLLKKFFFK.......',
  '.......KLLLKKLLLLLLKKFFFK.......',
  '........KLLLLLLLLLLFFFFK........',
  '........KLLLLLKLLKFFFFFK........',
  '.........KFFFFFKKFFFFFK.........',
  '..........KFFFFFFFFFFK..........',
  '..........KFFFKKKKFFFK..........',
  '..........KKKK....KKKK..........',
  '................................',
  '................................',
  '................................',
  '................................',
];

const WARMTH = [
  '................',
  '........K.......',
  '.......KTK......',
  '.......KTTK.....',
  '......KTTTK.....',
  '....K.KTTTTK....',
  '...KTKTTTTTTK...',
  '...KTTTTTSTTTK..',
  '..KTTTTTSSTTTK..',
  '..KTTTTSSSSTTK..',
  '..KTTTSSSSSSTK..',
  '..KTTTSSCSSSTK..',
  '...KTTSCCCSTTK..',
  '....KTTSSSTTK...',
  '.....KKKKKKK....',
  '................',
];

const BADGE_EGG = [
  '................',
  '......KKKK......',
  '.....KCCCCK.....',
  '....KCCCCCCK....',
  '....KCCCCCCK....',
  '...KCCCCCCCCK...',
  '...KCCCCCCCCK...',
  '..KCCCCCCCCCCK..',
  '..KCCCCCCCCCCK..',
  '..KCCCCCCCCCCK..',
  '..KCLCCCCCCCCK..',
  '..KLLLCCLLCCLK..',
  '...KLLLLLLLLK...',
  '....KKLLLLKK....',
  '......KKKK......',
  '................',
];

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

interface ProvisionalPetProps {
  readonly stage: 'egg' | 'baby';
  /** The accessible name of the image. */
  readonly label: string;
  /** Only an egg that nobody has adopted. */
  readonly nest?: boolean;
  /** One pixel of the drawing to a side. */
  readonly shift?: 'left' | 'right';
}

const shifted = (row: string, to: ProvisionalPetProps['shift']): string => {
  if (to === 'left') return `${row.slice(1)}.`;
  return to === 'right' ? `.${row.slice(0, -1)}` : row;
};

/** The size on screen follows the width of the `pet-screen` around it, in `styles.css`. */
export function ProvisionalPet({ stage, label, nest = false, shift }: ProvisionalPetProps) {
  const rows = stage === 'baby' ? BABY : nest ? EGG_IN_NEST : EGG;
  return (
    <PixelArt class="pet" label={label} rows={rows.map((row) => shifted(row, shift))} scale={4} />
  );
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
