import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { useState } from 'preact/hooks';
import { Button } from '../../app/button';
import { asksLessMotion } from '../../app/less-motion';
import { Screen } from '../../app/screen';
import { useFrames } from '../../app/use-frames';
import { petText } from '../../scene/pet-text';
import { sceneOf } from '../../scene/state';
import { ProvisionalPet } from './provisional-pet';

interface GrownScreenProps {
  /** The adult that the server has confirmed. */
  readonly pet: CarogotchiView;
  /** Back to Casa. */
  readonly onClose: () => void;
}

interface Frame {
  readonly stage: 'baby' | 'adult';
  readonly shift?: 'up';
  readonly ms: number;
}

/** The adult stays. */
const MOTION: readonly Frame[] = [
  { stage: 'baby', ms: 300 },
  { stage: 'baby', shift: 'up', ms: 300 },
  { stage: 'baby', ms: 300 },
  { stage: 'adult', ms: 300 },
];

const STILL: readonly Frame[] = [
  { stage: 'baby', ms: 300 },
  { stage: 'adult', ms: 300 },
];

/** «¡{nombre} ha crecido!» */
export function GrownScreen({ pet, onClose }: GrownScreenProps) {
  const [frames] = useState(() => (asksLessMotion() ? STILL : MOTION));
  const { stage, shift } = useFrames(frames) ?? { stage: 'adult' };
  return (
    <Screen title={`¡${pet.name} ha crecido!`}>
      <div class="pet-screen">
        <ProvisionalPet
          stage={stage}
          shift={shift}
          label={petText(pet.name, stage, sceneOf(pet).phrase)}
        />
      </div>
      <Button variant="primary" worksOffline onClick={onClose}>
        ¡Vale!
      </Button>
    </Screen>
  );
}
