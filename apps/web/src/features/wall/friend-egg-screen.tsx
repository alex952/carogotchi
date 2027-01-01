import type { WaitingEgg } from '@caromagotchi/contracts/wall';
import { BackRow, Button } from '../../app/button';
import { Screen } from '../../app/screen';
import { useInterlude } from '../../app/use-interlude';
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
  // Its buttons wait (D-E08-38).
  const { main, settling, leave } = useInterlude(onBack);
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
