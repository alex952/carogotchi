import type { CarogotchiResponse, CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { BackRow } from '../../app/button';
import { Screen } from '../../app/screen';

export interface HatchScreenProps {
  /** The egg, with `hatchReady`. */
  readonly egg: CarogotchiView;
  /** Whether the answer of the server is on its way: nothing moves until it comes. */
  readonly onHold: (busy: boolean) => void;
  readonly onBack: () => void;
  /** The server has confirmed it. */
  readonly onHatched: (answer: CarogotchiResponse) => void;
  /** The egg is no longer as it was: Casa reads again and explains why. */
  readonly onChanged: (error: unknown) => void;
  /** The session is over. */
  readonly onClosed: (error: unknown) => void;
}

/** Contract step of story 2.2: no screen leads here until it has its form. */
export function HatchScreen({ onBack }: HatchScreenProps) {
  return (
    <Screen title="Ponle nombre" before={<BackRow onClick={onBack} />}>
      <p class="card">Estamos preparando el juego. Vuelve pronto.</p>
    </Screen>
  );
}
