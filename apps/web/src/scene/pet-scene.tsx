import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { lookOf, type Playing } from './look';
import { manifest } from './manifest';
import { eggText, NEST_TEXT, petText } from './pet-text';
import { SheetLayer, Sprite } from './sprite';
import { sceneOf } from './state';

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

/** How long what is played lasts, until story 3.2 gives each action its animation. */
const PLAY_MS = 2000;

const textOf = (pet: CarogotchiView | null): string => {
  if (!pet) return NEST_TEXT;
  return pet.egg ? eggText(pet.egg) : petText(pet.name, pet.stage, sceneOf(pet).phrase);
};

/** The square with the background, the shadow and the pet, from back to front (AD-54). */
export function PetScene({ carogotchi, playing, still, onTouch, children }: PetSceneProps) {
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(playing.onEnd, PLAY_MS);
    return () => clearTimeout(timer);
  }, [playing]);

  // A new image for each thing played, so that the hop starts again. Only the image: the button
  // around it keeps the focus.
  const played = useRef({ last: playing, count: 0 });
  if (playing && playing !== played.current.last) {
    played.current = { last: playing, count: played.current.count + 1 };
  }

  const look = lookOf(carogotchi);
  const image = (
    <span
      key={played.current.count}
      class={playing && !carogotchi?.asleep ? 'pet-image pet-hop' : 'pet-image'}
      role="img"
      aria-label={textOf(carogotchi)}
    >
      <span class={`scene scene-${look.scene}`} data-scene={look.scene} />
      <span class="pet-shadow" />
      <Sprite
        species={carogotchi?.speciesId ?? manifest.nestSpecies}
        stage={look.stage}
        animation={look.animation}
        scale="home"
        still={still || look.still}
      />
      {look.stateLayers.map((layer) => (
        <SheetLayer key={layer.name} name={layer.name} scale="home" still={layer.still} />
      ))}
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
