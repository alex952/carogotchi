import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { useState } from 'preact/hooks';
import { Button } from '../../app/button';
import { Screen } from '../../app/screen';
import { PetScene } from '../../scene/pet-scene';
import type { Played } from '../../scene/use-playing';

interface GrownScreenProps {
  /** The adult that the server has confirmed. */
  readonly pet: CarogotchiView;
  /** Back to Casa. */
  readonly onClose: () => void;
}

/** «¡{nombre} ha crecido!» */
export function GrownScreen({ pet, onClose }: GrownScreenProps) {
  // Afterwards the adult stays, as it is.
  const [playing, setPlaying] = useState<Played | undefined>(() => ({
    action: 'evolve',
    onEnd: () => setPlaying(undefined),
  }));
  return (
    <Screen title={`¡${pet.name} ha crecido!`}>
      <PetScene carogotchi={pet} playing={playing} />
      <Button variant="primary" worksOffline onClick={onClose}>
        ¡Vale!
      </Button>
    </Screen>
  );
}
