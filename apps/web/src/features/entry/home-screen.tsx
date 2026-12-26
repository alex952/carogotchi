import type { Me } from '@caromagotchi/contracts/auth';
import { Avatar } from '../../app/avatar';
import { Button } from '../../app/button';
import { Icon } from '../../app/icon';
import { FailureToast, Notice, RetryButton } from '../../app/notice';
import { Screen } from '../../app/screen';
import { useAction } from '../../app/use-action';
import { logout } from './entry-api';

interface HomeScreenProps {
  readonly me: Me;
  readonly onLeft: () => void;
}

/** Provisional: the pet, the meters and the tab bar come with the epics that fill them. */
export function HomeScreen({ me, onLeft }: HomeScreenProps) {
  const { busy, failed, error, run, retry } = useAction();
  const leave = async () => {
    await logout();
    onLeft();
  };
  return (
    <Screen
      title="Casa"
      before={
        <header class="row">
          <Avatar id={me.avatarId} />
          <span class="title">{me.displayName}</span>
          <Button disabled={busy} onClick={() => run(leave)}>
            <Icon name="leave" />
            Salir
          </Button>
        </header>
      }
    >
      <p class="card">Estamos preparando el juego. Vuelve pronto.</p>
      <Notice>{failed && <FailureToast error={error} />}</Notice>
      {failed && <RetryButton onRetry={retry} />}
    </Screen>
  );
}
