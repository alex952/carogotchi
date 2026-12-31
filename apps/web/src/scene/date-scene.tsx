import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { useState } from 'preact/hooks';
import { SheetLayer, Sprite } from './sprite';

export type Dated = Pick<CarogotchiView, 'speciesId' | 'stage' | 'name'>;

/** One of the two over its shadow, with nothing of how it is. */
function Happy({ pet }: { readonly pet: Dated }) {
  /** Its two hops leave it in the air: then it stays on its first frame, on the ground. */
  const [landed, setLanded] = useState(false);
  return (
    <span class="pet-image">
      <span class="pet-shadow" />
      <Sprite
        species={pet.speciesId}
        stage={pet.stage}
        animation="happy"
        scale={4}
        still={landed}
        onEnd={() => setLanded(true)}
      />
    </span>
  );
}

interface DateSceneProps {
  /** On the left. */
  readonly own: Dated;
  /** On the right. */
  readonly visited: Dated;
}

/** Two Carogotchis under one sky, with the hearts of their date over them, once. */
export const DateScene = ({ own, visited }: DateSceneProps) => (
  <div class="pet-screen">
    <span class="pet-screen__ground" />
    <span class="date-image" role="img" aria-label={`${own.name} y ${visited.name} en una cita`}>
      <span class="scene scene-sky-day sprite-home" data-scene="sky-day" aria-hidden="true" />
      <span class="date-pair" aria-hidden="true">
        <Happy pet={own} />
        <Happy pet={visited} />
      </span>
      <SheetLayer name="date-hearts" scale="home" />
    </span>
  </div>
);
