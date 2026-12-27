import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { Button } from '../../app/button';
import { Screen } from '../../app/screen';
import { ProvisionalPet, petText } from './provisional-pet';
import { sceneOf } from './scene';

interface GrownScreenProps {
  /** The adult that the server has confirmed. */
  readonly pet: CarogotchiView;
  /** Back to Casa. */
  readonly onClose: () => void;
}

/** «¡{nombre} ha crecido!» */
export function GrownScreen({ pet, onClose }: GrownScreenProps) {
  return (
    <Screen title={`¡${pet.name} ha crecido!`}>
      <div class="pet-screen">
        <ProvisionalPet
          stage={pet.stage}
          label={petText(pet.name, pet.stage, sceneOf(pet).phrase)}
        />
      </div>
      <Button variant="primary" worksOffline onClick={onClose}>
        ¡Vale!
      </Button>
    </Screen>
  );
}
