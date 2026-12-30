import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import type { RefObject } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { Button } from '../../app/button';
import { GiftDot } from '../../app/item-icon';
import { eggText, petText } from '../../scene/pet-text';
import { sceneOf } from '../../scene/state';
import { PetThumb } from './pet-thumb';

/** The room of the list around its buttons, for their focus ring. */
const RING_PX = 6;

interface PetStripProps {
  /** Those at home, in the order of the server. */
  readonly pets: readonly CarogotchiView[];
  /** The one on the screen, which may not be among them. */
  readonly shownId: string | undefined;
  readonly onChoose: (id: string) => void;
  /** «Todos». */
  readonly onAll: (opener: HTMLElement) => void;
  /** An egg waits behind «Todos». */
  readonly news: boolean;
  /** Its button, for whoever opens the sheet without a touch on it. */
  readonly allButton: RefObject<HTMLButtonElement | null>;
}

/** «Mis Carogotchis»: those at home, and «Todos», which is always in sight. */
export function PetStrip({ pets, shownId, onChoose, onAll, news, allButton }: PetStripProps) {
  const list = useRef<HTMLUListElement>(null);

  // Only the strip scrolls: `scrollIntoView` would move the page too.
  useLayoutEffect(() => {
    const element = list.current;
    const pressed = element?.querySelector('[aria-pressed="true"]');
    if (!element || !pressed) return;
    const room = element.getBoundingClientRect();
    const { left, right } = pressed.getBoundingClientRect();
    if (left < room.left + RING_PX) element.scrollLeft -= room.left + RING_PX - left;
    else if (right > room.right - RING_PX) element.scrollLeft += right - room.right + RING_PX;
  }, [shownId]);

  return (
    <div class="pet-strip">
      <ul ref={list} class="pet-strip-list" aria-label="Mis Carogotchis">
        {pets.map((pet) => (
          <li key={pet.id}>
            <Button
              class="pet-choice"
              worksOffline
              focusHome
              chosen={pet.id === shownId}
              onClick={() => onChoose(pet.id)}
            >
              <span class="visually-hidden">
                {pet.egg ? eggText(pet.egg) : petText(pet.name, pet.stage, sceneOf(pet).phrase)}
              </span>
              <PetThumb pet={pet} />
              <span class="title pet-choice-name" aria-hidden="true">
                {pet.egg ? 'Huevo' : pet.name}
              </span>
            </Button>
          </li>
        ))}
      </ul>
      <Button
        class="pet-strip-all"
        control={allButton}
        label={news ? 'Todos, hay huevos esperando' : undefined}
        worksOffline
        focusHome
        onClick={onAll}
      >
        Todos
        {news && <GiftDot />}
      </Button>
    </div>
  );
}
