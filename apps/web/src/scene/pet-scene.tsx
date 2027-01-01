import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { GIFTED_LAYER, type Look, lookOf } from './look';
import { manifest, type SceneName } from './manifest';
import { eggText, NEST_TEXT, petText } from './pet-text';
import { askForSheet, sheetOf } from './sheets';
import { SheetLayer, Sprite } from './sprite';
import { sceneOf, stateOf } from './state';
import { type Played, stepsOf, usePlaying } from './use-playing';

/** An egg that has been granted and is not a Carogotchi yet: it has no warmth. */
type UnclaimedEgg = Pick<
  CarogotchiView,
  'speciesId' | 'stage' | 'egg' | 'asleep' | 'wellbeing' | 'hatchReady'
>;

/** What a screen gives `PetScene` for it. */
export const unclaimedEgg = (speciesId: string): UnclaimedEgg => ({
  speciesId,
  stage: 'egg',
  egg: null,
  asleep: false,
  wellbeing: 'well',
  hatchReady: false,
});

export interface PetSceneProps {
  /** Null is «Sin Carogotchi»: an egg in a nest. */
  readonly carogotchi: CarogotchiView | UnclaimedEgg | null;
  /** What the server has just confirmed, or a touch. */
  readonly playing?: Played;
  /** The first frame, without moving. */
  readonly still?: boolean;
  /** The name of the drawing, in the place of what it says of how it is. */
  readonly label?: string;
  /** A box still over its state, while nothing that is played has a layer of its own (D-E08-39). */
  readonly gifted?: boolean;
  /** Whose it is, for one that is visited: its drawing says it (D-E06-30). */
  readonly owner?: string;
  /** Makes a baby or an adult a button. Called only when it is well and nothing is played. */
  readonly onTouch?: () => void;
  /** What goes over the scene, such as the badge. */
  readonly children?: ComponentChildren;
}

/** The sky beside the background. By day it is that of `pet-screen` itself. */
const SKIES: Readonly<Record<SceneName, string>> = {
  'sky-day': 'pet-screen',
  'sky-rain': 'pet-screen pet-screen--rain',
  'sky-night': 'pet-screen pet-screen--night',
};

/** The name follows the stage that is painted, which in a birth or a growth is not yet the new one. */
const textOf = (
  pet: PetSceneProps['carogotchi'],
  stage: Look['stage'],
  owner: string | undefined,
): string => {
  if (!pet) return NEST_TEXT;
  if (stage === 'egg' || !('name' in pet)) return owner ? `Huevo de ${owner}` : eggText(pet.egg);
  return petText(pet.name, stage, sceneOf(pet).phrase, owner);
};

/** The square with the background, the shadow and the pet, from back to front (AD-54). */
export function PetScene({
  carogotchi,
  playing,
  still,
  label,
  gifted = false,
  owner,
  onTouch,
  children,
}: PetSceneProps) {
  const sheet = carogotchi ? sheetOf(carogotchi.speciesId, carogotchi.stage) : undefined;
  const step = usePlaying(playing, sheet);

  // So that the first action is not without its layer.
  useEffect(() => {
    askForSheet(manifest.layers.src);
  }, []);

  // A birth and a growth paint more than one stage, and none should come late.
  useEffect(() => {
    if (!playing || !carogotchi) return;
    const stages = stepsOf(playing.action).map(({ stage }) => stage ?? carogotchi.stage);
    for (const stage of [...stages, carogotchi.stage]) {
      const url = sheetOf(carogotchi.speciesId, stage);
      if (url) askForSheet(url);
    }
  }, [playing]);

  // A new sprite and a new action layer for each thing played, so that both start again.
  const played = useRef({ last: playing, count: 0 });
  if (playing && playing !== played.current.last) {
    played.current = { last: playing, count: played.current.count + 1 };
  }
  const { count } = played.current;

  const look = lookOf(carogotchi, step);
  const image = (
    <span class="pet-image" role="img" aria-label={label ?? textOf(carogotchi, look.stage, owner)}>
      <span class={`scene scene-${look.scene}`} data-scene={look.scene} aria-hidden="true" />
      <span class="pet-shadow" aria-hidden="true" />
      <Sprite
        key={`sprite-${count}`}
        species={carogotchi?.speciesId ?? manifest.nestSpecies}
        stage={look.stage}
        animation={look.animation}
        scale="home"
        loop={!look.once}
        still={still || look.still}
      />
      {look.stateLayers.map((layer) => (
        <SheetLayer key={layer.name} name={layer.name} scale="home" still={still || layer.still} />
      ))}
      {look.actionLayer ? (
        <SheetLayer key={`action-${count}`} name={look.actionLayer} scale="home" />
      ) : (
        gifted && <SheetLayer key="gifted" {...GIFTED_LAYER} scale="home" />
      )}
    </span>
  );
  const grown = !!carogotchi && carogotchi.stage !== 'egg';
  const isWell = grown && stateOf(carogotchi) === 'well';
  return (
    <div class={SKIES[look.scene]}>
      {children}
      <span class="pet-screen__ground" />
      {onTouch && grown ? (
        <button type="button" class="pet-scene" onClick={isWell && !playing ? onTouch : undefined}>
          {image}
        </button>
      ) : (
        <div class="pet-scene">{image}</div>
      )}
    </div>
  );
}
