import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Button } from '../../app/button';
import { Screen } from '../../app/screen';
import { holdTabs } from '../../app/tab-hold';
import { DOUBLE_TOUCH_MS } from '../../app/use-settled';
import { PetScene } from '../../scene/pet-scene';
import { type Species, signOf } from './catalogue';
import { RaritySigns } from './rarity-signs';

interface NewSpeciesScreenProps {
  /** The one that has just hatched, the first of its Species for this Member. */
  readonly pet: CarogotchiView;
  readonly species: Species;
  /** «Ver en el Carodex». */
  readonly onSee: () => void;
  /** «¡Vale!», Esc: the same as the back of the browser. */
  readonly onClose: () => void;
}

/** «¡Nueva especie!» */
export function NewSpeciesScreen({ pet, species, onSee, onClose }: NewSpeciesScreenProps) {
  const main = useRef<HTMLButtonElement>(null);
  /** The buttons come where a child was touching: for a moment none takes a touch (D-E05-58). */
  const [settling, setSettling] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setSettling(false), DOUBLE_TOUCH_MS);
    return () => clearTimeout(timer);
  }, []);

  // Whatever closes it, the bar that comes back is under what was just touched.
  useLayoutEffect(() => () => holdTabs(), []);
  // Without scrolling: it opens with its title in view. After the focus that `Screen` takes.
  useLayoutEffect(() => main.current?.focus({ preventScroll: true }), []);

  /** Once: the browser moves later, and a second step back would leave the app. */
  const gone = useRef(false);
  const leave = useRef((_to: () => void) => {});
  leave.current = (to) => {
    if (gone.current) return;
    gone.current = true;
    to();
  };
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.repeat) leave.current(close.current);
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, []);

  return (
    <Screen title="¡Nueva especie!">
      <PetScene carogotchi={pet} />
      <div class="new-species-name">
        <p class="title">{species.name}</p>
        <RaritySigns sign={signOf(species)} />
      </div>
      <div class="stack prize-end">
        <Button
          variant="primary"
          control={main}
          worksOffline
          settling={settling}
          onClick={() => leave.current(onSee)}
        >
          Ver en el Carodex
        </Button>
        <Button worksOffline settling={settling} onClick={() => leave.current(onClose)}>
          ¡Vale!
        </Button>
      </div>
    </Screen>
  );
}
