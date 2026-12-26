import type { LoginRequest, Me, Profile } from '@caromagotchi/contracts/auth';
import { useLayoutEffect, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Avatar } from '../../app/avatar';
import { BackButton } from '../../app/button';
import { ErrorCard, FailureToast, Notice, RetryButton } from '../../app/notice';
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
  /** PINs that were refused, for whatever reason: each one empties the pad. */
  const [refusals, setRefusals] = useState(0);
  const [wrong, setWrong] = useState(false);
  const { reason: stop, pause } = usePause<PinStop>();
  const { busy, slow, failed, error, run, retry, dismiss } = useAction();

  // A login that never answers must not lock the person in.
  const held = busy && !slow;
  useLayoutEffect(() => {
    onHold(held);
    return () => onHold(false);
  }, [held, onHold]);

  const enter = async (pin: string, signal: AbortSignal) => {
    let me: Me;
    try {
      me = await login({ memberId: profile.id, pin }, signal);
      signal.throwIfAborted();
    } catch (error) {
      if (signal.aborted) throw error;
      if (isApiError(error, 'unauthenticated', 'not_found')) {
        return onRejected();
      }
      const stopped = pinStopOf(error);
      if (stopped) pause(...stopped);
      else if (isApiError(error, 'pin_incorrect')) setWrong(true);
      else throw error;
      setRefusals((count) => count + 1);
      return;
    }
    onEntered(me);
  };

  return (
    <Screen
      title="Escribe tu PIN"
      before={
        <div class="row">
          <BackButton disabled={held} onClick={onBack} />
          <Avatar id={profile.avatarId} />
          <span class="title">{profile.displayName}</span>
        </div>
      }
    >
      <Notice>
        {wrong && <ErrorCard>Prueba otra vez</ErrorCard>}
        {stop && <PinStopNotice stop={stop} />}
        {failed && <FailureToast error={error} />}
        {busy && <p>Un momento…</p>}
      </Notice>
      {(failed || slow) && <RetryButton onRetry={retry} />}
      <PinPad
        round={refusals}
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
