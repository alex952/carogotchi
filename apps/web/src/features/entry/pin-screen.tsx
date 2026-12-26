import type { Me, Profile } from '@caromagotchi/contracts/auth';
import { useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Avatar } from '../../app/avatar';
import { Button } from '../../app/button';
import { Icon } from '../../app/icon';
import { ErrorCard, FailureToast, Notice, RetryButton } from '../../app/notice';
import { Screen } from '../../app/screen';
import { useAction } from '../../app/use-action';
import { login } from './entry-api';
import { PinPad } from './pin-pad';

interface PinScreenProps {
  readonly profile: Profile;
  readonly onBack: () => void;
  readonly onEntered: (me: Me) => void;
  /** The pass or the profile is gone. */
  readonly onRejected: () => void;
}

export function PinScreen({ profile, onBack, onEntered, onRejected }: PinScreenProps) {
  const [wrongs, setWrongs] = useState(0);
  const [wrong, setWrong] = useState(false);
  const { busy, failed, run, retry, dismiss } = useAction();

  const enter = async (pin: string) => {
    let me: Me;
    try {
      me = await login({ memberId: profile.id, pin });
    } catch (error) {
      if (isApiError(error, 'unauthenticated') || isApiError(error, 'not_found')) {
        return onRejected();
      }
      if (!isApiError(error, 'pin_incorrect')) throw error;
      setWrongs((count) => count + 1);
      setWrong(true);
      return;
    }
    onEntered(me);
  };

  return (
    <Screen
      title="Escribe tu PIN"
      before={
        <div class="row">
          <Button worksOffline onClick={onBack}>
            <Icon name="back" />
            Atrás
          </Button>
          <Avatar id={profile.avatarId} />
          <span class="title">{profile.displayName}</span>
        </div>
      }
    >
      <Notice>
        {wrong && <ErrorCard>Prueba otra vez</ErrorCard>}
        {failed && <FailureToast />}
      </Notice>
      {failed && <RetryButton onRetry={retry} />}
      <PinPad
        key={wrongs}
        disabled={busy}
        onEdit={() => {
          setWrong(false);
          dismiss();
        }}
        onComplete={(pin) => run(() => enter(pin))}
      />
    </Screen>
  );
}
