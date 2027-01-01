import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { Button } from '../../app/button';
import { Screen } from '../../app/screen';
import { useInterlude } from '../../app/use-interlude';
import { PetScene } from '../../scene/pet-scene';
import { type Species, signOf } from './catalogue';
import { RaritySigns } from './rarity-signs';

interface NewSpeciesScreenProps {
  /** The one that has just hatched, the first of its Species for this Member. */
  readonly pet: CarogotchiView;
  readonly species: Species;
  /** «Ver en el Carodex». */
  readonly onSee: () => void;
  /** «¡Vale!», Esc: the same as the back of the browser. */
  readonly onClose: () => void;
}

/** «¡Nueva especie!» */
export function NewSpeciesScreen({ pet, species, onSee, onClose }: NewSpeciesScreenProps) {
  // Its buttons wait (D-E05-58).
  const { main, settling, leave } = useInterlude(onClose);

  return (
    <Screen title="¡Nueva especie!" settling={settling}>
      <PetScene carogotchi={pet} />
      <div class="new-species-name">
        <p class="title">{species.name}</p>
        <RaritySigns sign={signOf(species)} />
      </div>
      <div class="stack prize-end">
        <Button
          variant="primary"
          control={main}
          worksOffline
          settling={settling}
          onClick={() => leave(onSee)}
        >
          Ver en el Carodex
        </Button>
        <Button worksOffline settling={settling} onClick={() => leave(onClose)}>
          ¡Vale!
        </Button>
      </div>
    </Screen>
  );
}
