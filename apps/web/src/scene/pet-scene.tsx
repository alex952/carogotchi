import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import type { ComponentChildren } from 'preact';
import { manifest } from './manifest';
import { eggText, NEST_TEXT, petText } from './pet-text';
import { SheetLayer, Sprite } from './sprite';
import { sceneOf } from './state';

export type Playing = 'feed' | 'clean' | 'play' | 'heal' | 'warm' | 'hatch' | 'evolve';

export interface PetSceneProps {
  /** Null is «Sin Carogotchi»: an egg in a nest. */
  readonly carogotchi: CarogotchiView | null;
  /** What the server has just confirmed. A new object plays it from the start. */
  readonly playing?: { readonly action: Playing; readonly onEnd: () => void };
  /** The first frame, without moving. */
  readonly still?: boolean;
  /** Makes a baby or an adult a button. Called only when it is well. */
  readonly onTouch?: () => void;
  /** What Casa puts over the scene, such as the badge. */
  readonly children?: ComponentChildren;
}

const textOf = (pet: CarogotchiView | null): string => {
  if (!pet) return NEST_TEXT;
  return pet.egg ? eggText(pet.egg) : petText(pet.name, pet.stage, sceneOf(pet).phrase);
};

/** The square with the background, the shadow and the pet, from back to front (AD-54). */
export function PetScene({ carogotchi, still, onTouch, children }: PetSceneProps) {
  const stage = carogotchi?.stage ?? 'egg';
  const image = (
    <span class="pet-image" role="img" aria-label={textOf(carogotchi)}>
      <span class="scene scene-sky-day" data-scene="sky-day" />
      <span class="pet-shadow" />
      <Sprite
        species={carogotchi?.speciesId ?? manifest.nestSpecies}
        stage={stage}
        animation={stage === 'egg' ? 'wobble' : 'idle'}
        scale="home"
        still={still || !carogotchi}
      />
      {!carogotchi && <SheetLayer name="nest" scale="home" />}
    </span>
  );
  const isWell = !!carogotchi && !carogotchi.egg && sceneOf(carogotchi).state === 'well';
  return (
    <div class="pet-screen">
      {children}
      <span class="pet-screen__ground" />
      {onTouch && carogotchi && !carogotchi.egg ? (
        <button type="button" class="pet-scene" onClick={isWell ? onTouch : undefined}>
          {image}
        </button>
      ) : (
        <div class="pet-scene">{image}</div>
      )}
    </div>
  );
}
