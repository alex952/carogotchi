import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { useState } from 'preact/hooks';
import { Button } from '../../app/button';
import { asksLessMotion } from '../../app/less-motion';
import { Screen } from '../../app/screen';
import { useFrames } from '../../app/use-frames';
import { PetScene } from '../../scene/pet-scene';

interface GrownScreenProps {
  /** The adult that the server has confirmed. */
  readonly pet: CarogotchiView;
  /** Back to Casa. */
  readonly onClose: () => void;
}

interface Frame {
  readonly stage: 'baby' | 'adult';
  readonly ms: number;
}

/** The adult stays. */
const MOTION: readonly Frame[] = [
  { stage: 'baby', ms: 900 },
  { stage: 'adult', ms: 300 },
];

const STILL: readonly Frame[] = [
  { stage: 'baby', ms: 300 },
  { stage: 'adult', ms: 300 },
];

/** «¡{nombre} ha crecido!» */
export function GrownScreen({ pet, onClose }: GrownScreenProps) {
  const [frames] = useState(() => (asksLessMotion() ? STILL : MOTION));
  const { stage } = useFrames(frames) ?? { stage: 'adult' };
  return (
    <Screen title={`¡${pet.name} ha crecido!`}>
      <PetScene still carogotchi={{ ...pet, stage }} />
      <Button variant="primary" worksOffline onClick={onClose}>
        ¡Vale!
      </Button>
    </Screen>
  );
}
