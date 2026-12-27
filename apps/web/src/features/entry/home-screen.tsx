import type { Me } from '@caromagotchi/contracts/auth';
import { Avatar } from '../../app/avatar';
import { Button } from '../../app/button';
import { Screen } from '../../app/screen';

interface HomeScreenProps {
  readonly me: Me;
  /** To «Yo». */
  readonly onMe: () => void;
}

/** Provisional: the pet, the meters and the tab bar come with the epics that fill them. */
export function HomeScreen({ me, onMe }: HomeScreenProps) {
  return (
    <Screen
      title="Casa"
      before={
        <header class="row">
          <Button variant="avatar" onClick={onMe}>
            <Avatar id={me.avatarId} />
            <span class="visually-hidden">Yo</span>
          </Button>
          <span class="title">{me.displayName}</span>
        </header>
      }
    >
      <p class="card">Estamos preparando el juego. Vuelve pronto.</p>
    </Screen>
  );
}
