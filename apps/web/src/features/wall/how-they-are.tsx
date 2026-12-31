import type { OwnMini } from '@caromagotchi/contracts/wall';
import { useId } from 'preact/hooks';
import { eggText, petText } from '../../scene/pet-text';
import { shownOf } from '../../scene/state';
import { PetThumb } from '../home/pet-thumb';

/** «Así están ahora»: one's own that are at home, as in the strip of Casa but only to be looked at. */
export function HowTheyAre({ pets }: { readonly pets: readonly OwnMini[] }) {
  const titleId = useId();
  return (
    <>
      <h2 id={titleId} class="title">
        Así están ahora
      </h2>
      <ul class="away-pets" aria-labelledby={titleId}>
        {pets.map((pet) => {
          const isEgg = pet.stage === 'egg';
          // The answer does not have the warmth of an egg (D-E08-36).
          const heard = isEgg ? eggText(null) : petText(pet.name, pet.stage, shownOf(pet).phrase);
          return (
            <li key={pet.id}>
              <span class="away-pet" role="img" aria-label={heard}>
                <PetThumb pet={pet} />
                <span class="title pet-choice-name">{isEgg ? 'Huevo' : pet.name}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
