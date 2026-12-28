import { PixelArt } from '../../app/pixel-art';
import { BADGE_EGG, WARMTH } from '../../app/provisional-art';

export const WarmthIcon = ({ scale }: { readonly scale: number }) => (
  <PixelArt rows={WARMTH} scale={scale} />
);

/** Decorative: the header and the text of the drawing already say that it is an egg. */
export const EggBadge = () => (
  <span class="badge">
    <PixelArt rows={BADGE_EGG} scale={2} />
  </span>
);
