import { isWeakPin } from '@caromagotchi/contracts/pin';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { BackButton } from '../../app/button';
import { ErrorCard, FailureToast, Notice, RetryButton, WarningCard } from '../../app/notice';
import { Screen } from '../../app/screen';
import { useAction } from '../../app/use-action';
import { usePause } from '../../app/use-pause';
import { PinPad } from './pin-pad';
import { type PinStop, PinStopNotice, pinStopOf } from './pin-stop';

/** What an answer can refuse that is not about the new PIN: another PIN would not help. */
const REJECTIONS = [
  'unauthenticated',
  'state_changed',
  'pin_incorrect',
  'name_taken',
  'family_full',
] as const;

/** For a temporary PIN, «Soy nuevo» and «Cambiar PIN»: only what is saved differs. */
interface ChoosePinScreenProps<Saved> {
  /** The PIN is being written for the second time. */
  readonly repeat: boolean;
  /** «Atrás» is there the first time too, which `onBack` then leaves. Not for a temporary PIN. */
  readonly mayLeave?: boolean;
  /** Whether leaving has to wait for the answer. */
  readonly onHold: (held: boolean) => void;
  /** Written once: on to the second time. */
  readonly onFirst: () => void;
  /** From the second time to the first, or out of the screen. */
  readonly onBack: () => void;
  /** Sends the PIN, once it has been written twice. */
  readonly save: (newPin: string, signal: AbortSignal) => Promise<Saved>;
  readonly onChosen: (saved: Saved) => void;
  /** Refused with one of `REJECTIONS`, such as a session that is gone. */
  readonly onRejected: (error: unknown) => void;
}

export function ChoosePinScreen<Saved>({
  repeat,
  mayLeave = false,
  onHold,
  onFirst,
  onBack,
  save,
  onChosen,
  onRejected,
}: ChoosePinScreenProps<Saved>) {
  /** What was written the first time; the server only receives a PIN written twice. */
  const first = useRef<string | undefined>(undefined);
  const [different, setDifferent] = useState(false);
  const [weak, setWeak] = useState(false);
  /** PINs refused before the second time: each one empties the pad. */
  const [refused, setRefused] = useState(0);
  const { reason: stop, pause } = usePause<PinStop>();
  const { busy, slow, failed, run, retry, cancel, dismiss } = useAction();

  // A choice that never answers must not lock the person in.
  const held = busy && !slow;
  useLayoutEffect(() => {
    onHold(held);
    return () => onHold(false);
  }, [held, onHold]);

  // Back at the first time, also with the browser, nobody waits for the second any more.
  useLayoutEffect(() => {
    if (!repeat) cancel();
  }, [repeat, cancel]);

  // Going back has to wait until the answer no longer holds the screen.
  useLayoutEffect(() => {
    if (weak && repeat && !busy) onBack();
  }, [weak, repeat, busy, onBack]);

  const send = async (newPin: string, signal: AbortSignal) => {
    let saved: Saved;
    try {
      saved = await save(newPin, signal);
      signal.throwIfAborted();
    } catch (error) {
      if (signal.aborted) throw error;
      if (isApiError(error, ...REJECTIONS)) return onRejected(error);
      if (isApiError(error, 'pin_too_weak')) return setWeak(true);
      const stopped = pinStopOf(error);
      if (stopped) return pause(...stopped);
      throw error;
    }
    onChosen(saved);
  };

  const complete = (pin: string) => {
    if (!repeat) {
      if (isWeakPin(pin)) {
        setWeak(true);
        return setRefused((count) => count + 1);
      }
      first.current = pin;
      return onFirst();
    }
    if (first.current === pin) return run((signal) => send(pin, signal));
    setDifferent(true);
    onBack();
  };

  return (
    <Screen
      title="Elige un PIN nuevo"
      before={
        (repeat || mayLeave) && (
          <div class="row">
            <BackButton disabled={held} onClick={onBack} />
          </div>
        )
      }
    >
      <p class="hint">
        No vale <b>1234</b>, <b>1111</b> ni un año
      </p>
      <Notice
        reveal={(different || weak || !!stop || failed || slow) && (repeat ? 'second' : 'first')}
      >
        {different && <ErrorCard>No son iguales</ErrorCard>}
        {weak && <WarningCard>Muy fácil. Elige otro.</WarningCard>}
        {stop && <PinStopNotice stop={stop} />}
        {repeat && failed && <FailureToast />}
        {busy && <p>Un momento…</p>}
        {repeat && !busy && !failed && !different && !weak && !stop && <p>Otra vez</p>}
      </Notice>
      {repeat && (failed || slow) && <RetryButton onRetry={retry} />}
      <PinPad
        round={`${repeat} ${!!stop} ${refused}`}
        disabled={busy || !!stop}
        onEdit={() => {
          setDifferent(false);
          setWeak(false);
          dismiss();
        }}
        onComplete={complete}
      />
    </Screen>
  );
}
