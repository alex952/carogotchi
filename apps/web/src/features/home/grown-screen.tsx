import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { useState } from 'preact/hooks';
import { Button } from '../../app/button';
import { Screen } from '../../app/screen';
import { type OnCover, useCover } from '../../app/use-cover';
import { PetScene } from '../../scene/pet-scene';
import type { Played } from '../../scene/use-playing';

interface GrownScreenProps {
  /** The adult that the server has confirmed. */
  readonly pet: CarogotchiView;
  /** To what comes next: Casa, or the prize of the egg that growing has given. */
  readonly onClose: () => void;
  /** Whether the back of the browser goes on too, and does not return to Casa (D-E05-51). */
  readonly backGoesOn: boolean;
  readonly onCover: OnCover;
}

/** «¡{nombre} ha crecido!» */
export function GrownScreen({ pet, onClose, backGoesOn, onCover }: GrownScreenProps) {
  useCover(backGoesOn, onClose, onCover);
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
