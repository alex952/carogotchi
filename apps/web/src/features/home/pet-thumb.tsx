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
import { sceneOf } from '../../scene/state';

/** The drawing of each badge, for its thumbnail and for the scene of Casa. */
export const BADGES = {
  sad: BADGE_SAD,
  sick: BADGE_SICK,
  sleep: BADGE_SLEEP,
  rest: BADGE_REST,
  egg: BADGE_EGG,
};

/** The still drawing at ×2 with its badge. Whoever uses it gives the name. */
export function PetThumb({ pet }: { readonly pet: CarogotchiView }) {
  const badge = pet.egg ? 'egg' : sceneOf(pet).badge;
  return (
    <span class="pet-mini" aria-hidden="true">
      <Sprite
        species={pet.speciesId}
        stage={pet.stage}
        animation={lookOf(pet).animation}
        scale={2}
        still
      />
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
