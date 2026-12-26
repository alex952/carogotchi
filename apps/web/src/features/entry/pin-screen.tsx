import {
  type LoginRequest,
  type Me,
  type PinIncorrectDetails,
  type Profile,
  pinIncorrectDetailsSchema,
} from '@caromagotchi/contracts/auth';
import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import { ApiError } from '../../app/api-client';
import { Avatar } from '../../app/avatar';
import { BackButton } from '../../app/button';
import { ErrorCard, FailureToast, Notice, WarningCard } from '../../app/notice';
import { Screen } from '../../app/screen';
import { useAction } from '../../app/use-action';
import { usePause } from '../../app/use-pause';
import { PinPad } from './pin-pad';
import { type PinStop, PinStopNotice, pinStopOf } from './pin-stop';

interface PinScreenProps {
  readonly profile: Profile;
  /** The person is here because the session expired, and has not been told anything else since. */
  readonly expired: boolean;
  /** An attempt is over, or the person leaves: the expired session is no longer news. */
  readonly onMovedOn: () => void;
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
  expired,
  onMovedOn,
  login,
  onHold,
  onBack,
  onEntered,
  onRejected,
}: PinScreenProps) {
  /** Attempts that did not enter, for whatever reason: each one empties the pad. */
  const [attempts, setAttempts] = useState(0);
  const [wrong, setWrong] = useState<Partial<PinIncorrectDetails>>();
  const { reason: stop, pause } = usePause<PinStop>();
  // The server may have counted a login whose answer is lost, so nothing sends the same PIN again:
  // the person writes it, knowing that it is another attempt.
  const { busy, failed, run, dismiss } = useAction({ givesUp: true });

  useLayoutEffect(() => {
    onHold(busy);
    return () => onHold(false);
  }, [busy, onHold]);

  useLayoutEffect(() => onMovedOn, [onMovedOn]);

  // A live region does not announce what it already held when it came to the page.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), 100);
    return () => clearTimeout(timer);
  }, []);
  const explained = expired && settled;

  const enter = async (pin: string, signal: AbortSignal) => {
    let me: Me;
    try {
      me = await login({ memberId: profile.id, pin }, signal);
      signal.throwIfAborted();
    } catch (error) {
      setAttempts((count) => count + 1);
      onMovedOn();
      if (signal.aborted) throw error;
      if (!(error instanceof ApiError)) throw error;
      if (error.code === 'unauthenticated' || error.code === 'not_found') return onRejected();
      const stopped = pinStopOf(error);
      if (stopped) pause(...stopped);
      else if (error.code !== 'pin_incorrect') throw error;
      else setWrong(pinIncorrectDetailsSchema.safeParse(error.details).data ?? {});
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
      <Notice reveal={(explained || !!wrong || !!stop || failed) && `attempt ${attempts}`}>
        {explained && <WarningCard>Ha pasado mucho tiempo. Escribe tu PIN otra vez</WarningCard>}
        {wrong && <WrongPinCard {...wrong} />}
        {stop && <PinStopNotice stop={stop} />}
        {failed && <FailureToast />}
        {busy && <p>Un momento…</p>}
      </Notice>
      <PinPad
        round={attempts}
        disabled={busy || !!stop}
        onEdit={() => {
          setWrong(undefined);
          dismiss();
        }}
        onComplete={(pin) => run((signal) => enter(pin, signal))}
      />
    </Screen>
  );
}

/** Only the server counts: without its number, nothing is said about the attempts that are left. */
function WrongPinCard({ attemptsLeft }: Partial<PinIncorrectDetails>) {
  switch (attemptsLeft) {
    case 2:
      return (
        <ErrorCard>
          Prueba otra vez. Te quedan <b>2</b> intentos
        </ErrorCard>
      );
    case 1:
      return (
        <ErrorCard>
          Prueba otra vez. Te queda <b>1</b> intento
        </ErrorCard>
      );
    default:
      return <ErrorCard>Prueba otra vez</ErrorCard>;
  }
}
