import type { WaitingEgg } from '@caromagotchi/contracts/wall';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { BackRow, Button } from '../../app/button';
import { Screen } from '../../app/screen';
import { useLeaveOnce } from '../../app/use-leave-once';
import { DOUBLE_TOUCH_MS, useSettled } from '../../app/use-settled';
import { PetScene, unclaimedEgg } from '../../scene/pet-scene';
import { friendsText } from './while-away';

interface FriendEggScreenProps {
  readonly egg: WaitingEgg;
  /** «Ver huevo»: to what comes next. The egg goes on waiting behind «Todos» (R353). */
  readonly onNext: () => void;
  /** «Atrás», Esc: the same as the back of the browser. */
  readonly onBack: () => void;
}

/** «¡Huevo de amistad!», of a date that somebody else had. It brings nothing home. */
export function FriendEggScreen({ egg, onNext, onBack }: FriendEggScreenProps) {
  const main = useRef<HTMLButtonElement>(null);
  /** The buttons come where a child was touching (D-E08-38). */
  const settling = !useSettled(DOUBLE_TOUCH_MS);
  const leave = useLeaveOnce(onBack);
  // Without scrolling: it opens with its title in view. After the focus that `Screen` takes.
  useLayoutEffect(() => main.current?.focus({ preventScroll: true }), []);

  const friends = friendsText(egg);
  return (
    <Screen
      title="¡Huevo de amistad!"
      settling={settling}
      before={<BackRow settling={settling} onClick={() => leave(onBack)} />}
    >
      <PetScene carogotchi={unclaimedEgg(egg.speciesId)} label="Huevo de amistad" />
      {friends && <p class="hint">{friends}</p>}
      <div class="stack prize-end">
        <Button
          variant="primary"
          control={main}
          worksOffline
          settling={settling}
          onClick={() => leave(onNext)}
        >
          Ver huevo
        </Button>
      </div>
    </Screen>
  );
}
