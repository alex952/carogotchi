import { fromArtLegend } from '../../app/art-legend';
import { PixelArt } from '../../app/pixel-art';
import { FRIENDSHIP_HEARTS, RARITY_STARS } from '../../app/rarity-icon-maps';
import { SIGN_WORDS, type Sign } from './catalogue';

/** How many times its drawing is painted. */
const DRAWINGS: Readonly<Record<Sign, number>> = {
  common: 1,
  rare: 2,
  very_rare: 3,
  friendship: 1,
};

/** The stars or the hearts and their word, under them if it does not fit beside them. */
export function RaritySigns({ sign }: { readonly sign: Sign }) {
  const rows = fromArtLegend(sign === 'friendship' ? FRIENDSHIP_HEARTS : RARITY_STARS[sign]);
  return (
    <span class="rarity" data-rarity={sign}>
      <span class="rarity-drawings">
        {Array.from({ length: DRAWINGS[sign] }, (_, index) => (
          <PixelArt key={index} rows={rows} scale={1} />
        ))}
      </span>
      <span class="rarity-word">{SIGN_WORDS[sign]}</span>
    </span>
  );
}
