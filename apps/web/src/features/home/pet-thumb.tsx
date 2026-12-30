import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { PixelArt } from '../../app/pixel-art';
import {
  BADGE_EGG,
  BADGE_REST,
  BADGE_SAD,
  BADGE_SICK,
  BADGE_SLEEP,
} from '../../app/provisional-art';
import { lookOf } from '../../scene/look';
import { Sprite } from '../../scene/sprite';
import { shownOf } from '../../scene/state';

/** The drawing of each badge, for its thumbnail and for the scene of Casa. */
export const BADGES = {
  sad: BADGE_SAD,
  sick: BADGE_SICK,
  sleep: BADGE_SLEEP,
  rest: BADGE_REST,
  egg: BADGE_EGG,
};

/** The badge over the scene of a Carogotchi. */
export const SceneBadge = ({ badge }: { readonly badge: keyof typeof BADGES }) => (
  <span class={badge === 'sick' ? 'badge badge-sick' : 'badge'}>
    <PixelArt rows={BADGES[badge]} scale={2} />
  </span>
);

/** What of a Carogotchi its thumbnail paints, which a list also has. */
type Thumbed = Pick<CarogotchiView, 'speciesId' | 'stage' | 'asleep' | 'wellbeing'> &
  Partial<Pick<CarogotchiView, 'resting'>>;

interface PetThumbProps {
  readonly pet: Thumbed;
  /** In the place of that of its state. */
  readonly badge?: keyof typeof BADGES;
}

/** The still drawing at ×2 with its badge. Whoever uses it gives the name. */
export function PetThumb({ pet, badge: asked }: PetThumbProps) {
  const badge = pet.stage === 'egg' ? 'egg' : (asked ?? shownOf(pet).badge);
  // A still egg is painted the same when it is about to hatch.
  const { animation } = lookOf({ ...pet, hatchReady: false });
  return (
    <span class="pet-mini" aria-hidden="true">
      <Sprite species={pet.speciesId} stage={pet.stage} animation={animation} scale={2} still />
      {badge && (
        <span class={`badge badge-mini badge-${badge}`}>
          <PixelArt rows={BADGES[badge]} scale={1} />
        </span>
      )}
    </span>
  );
}

/** The egg of a Species that waits, still and without a badge. Whoever uses it says «Huevo». */
export const EggThumb = ({ speciesId }: { readonly speciesId: string }) => (
  <span class="pet-mini" aria-hidden="true">
    <Sprite species={speciesId} stage="egg" animation="wobble" scale={2} still />
  </span>
);
