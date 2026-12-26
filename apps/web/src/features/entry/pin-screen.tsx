import type { LoginRequest, Me, Profile } from '@caromagotchi/contracts/auth';
import { useLayoutEffect, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Avatar } from '../../app/avatar';
import { BackButton } from '../../app/button';
import { ErrorCard, FailureToast, Notice } from '../../app/notice';
import { Screen } from '../../app/screen';
import { useAction } from '../../app/use-action';
import { usePause } from '../../app/use-pause';
import { PinPad } from './pin-pad';
import { type PinStop, PinStopNotice, pinStopOf } from './pin-stop';

interface PinScreenProps {
  readonly profile: Profile;
  readonly login: (request: LoginRequest, signal: AbortSignal) => Promise<Me>;
  /** Whether leaving has to wait for the login. */
  readonly onHold: (held: boolean) => void;
  readonly onBack: () => void;
  readonly onEntered: (me: Me) => void;
  /** The pass or the profile is gone. */
  readonly onRejected: () => void;
}

export function PinScreen({
  profile,
  login,
  onHold,
  onBack,
  onEntered,
  onRejected,
}: PinScreenProps) {
  /** Attempts that did not enter, for whatever reason: each one empties the pad. */
  const [attempts, setAttempts] = useState(0);
  const [wrong, setWrong] = useState(false);
  const { reason: stop, pause } = usePause<PinStop>();
  // The server may have counted a login whose answer is lost, so nothing sends the same PIN again:
  // the person writes it, knowing that it is another attempt.
  const { busy, failed, run, dismiss } = useAction({ givesUp: true });

  useLayoutEffect(() => {
    onHold(busy);
    return () => onHold(false);
  }, [busy, onHold]);

  const enter = async (pin: string, signal: AbortSignal) => {
    let me: Me;
    try {
      me = await login({ memberId: profile.id, pin }, signal);
      signal.throwIfAborted();
    } catch (error) {
      setAttempts((count) => count + 1);
      if (signal.aborted) throw error;
      if (isApiError(error, 'unauthenticated', 'not_found')) {
        return onRejected();
      }
      const stopped = pinStopOf(error);
      if (stopped) pause(...stopped);
      else if (isApiError(error, 'pin_incorrect')) setWrong(true);
      else throw error;
      return;
    }
    onEntered(me);
  };

  return (
    <Screen
      title="Escribe tu PIN"
      before={
        <div class="row">
          <BackButton disabled={busy} onClick={onBack} />
          <Avatar id={profile.avatarId} />
          <span class="title">{profile.displayName}</span>
        </div>
      }
    >
      <Notice reveal={!!stop || failed}>
        {wrong && <ErrorCard>Prueba otra vez</ErrorCard>}
        {stop && <PinStopNotice stop={stop} />}
        {failed && <FailureToast />}
        {busy && <p>Un momento…</p>}
      </Notice>
      <PinPad
        round={attempts}
        disabled={busy || !!stop}
        onEdit={() => {
          setWrong(false);
          dismiss();
        }}
        onComplete={(pin) => run((signal) => enter(pin, signal))}
      />
    </Screen>
  );
}
