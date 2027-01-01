import {
  type PinIncorrectDetails,
  type Profile,
  pinIncorrectDetailsSchema,
} from '@caromagotchi/contracts/auth';
import type { ErrorCode } from '@caromagotchi/contracts/errors';
import { tolerant } from '@caromagotchi/contracts/tolerant';
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useState } from 'preact/hooks';
import { ApiError, isApiError } from '../../app/api-client';
import { Avatar } from '../../app/avatar';
import { BackRow } from '../../app/button';
import { ErrorCard, FailureToast, Notice } from '../../app/notice';
import { Screen } from '../../app/screen';
import { useAction } from '../../app/use-action';
import { useHold } from '../../app/use-hold';
import { usePause } from '../../app/use-pause';
import { useSettled } from '../../app/use-settled';
import { PinPad } from './pin-pad';
import { type PinStop, PinStopNotice, pinStopOf } from './pin-stop';

interface PinEntryProps<Answer> {
  readonly title: string;
  /** Whose PIN it is, beside «Atrás». */
  readonly whose: Pick<Profile, 'avatarId' | 'displayName'>;
  /** What the person has to know when the screen opens, until the first answer. */
  readonly news?: ComponentChildren;
  /** Opens as after a wrong PIN: this one was accepted here and refused later. */
  readonly refused?: boolean;
  /** An attempt is over, or the person leaves: `news` is no longer that. */
  readonly onMovedOn?: () => void;
  readonly send: (pin: string, signal: AbortSignal) => Promise<Answer>;
  /** Whether leaving has to wait for the answer. */
  readonly onHold: (held: boolean) => void;
  readonly onBack: () => void;
  readonly onAccepted: (answer: Answer, pin: string) => void;
  /** Answers after which no PIN would help here. */
  readonly rejections: readonly ErrorCode[];
  readonly onRejected: (error: unknown) => void;
}

/** Asks for a PIN that already exists, to enter or inside a session. */
export function PinEntry<Answer>({
  title,
  whose,
  news,
  refused = false,
  onMovedOn,
  send,
  onHold,
  onBack,
  onAccepted,
  rejections,
  onRejected,
}: PinEntryProps<Answer>) {
  /** Attempts that were not accepted, for whatever reason: each one empties the pad. */
  const [attempts, setAttempts] = useState(0);
  const [wrong, setWrong] = useState<Partial<PinIncorrectDetails> | undefined>(
    refused ? {} : undefined,
  );
  const { reason: stop, pause } = usePause<PinStop>();
  // The server may have counted an attempt whose answer is lost, so nothing sends the same PIN
  // again: the person writes it, knowing that it is another attempt.
  const { busy, failed, run, dismiss } = useAction({ givesUp: true });

  useHold(busy, onHold);

  useLayoutEffect(() => onMovedOn, [onMovedOn]);

  const settled = useSettled();
  const told = settled && news;

  const attempt = async (pin: string, signal: AbortSignal) => {
    let answer: Answer;
    try {
      answer = await send(pin, signal);
      signal.throwIfAborted();
    } catch (error) {
      setAttempts((count) => count + 1);
      onMovedOn?.();
      if (signal.aborted) throw error;
      if (isApiError(error, ...rejections)) return onRejected(error);
      const stopped = pinStopOf(error);
      if (stopped) return pause(...stopped);
      if (!(error instanceof ApiError) || error.code !== 'pin_incorrect') throw error;
      setWrong(tolerant(pinIncorrectDetailsSchema).safeParse(error.details).data ?? {});
      return;
    }
    onAccepted(answer, pin);
  };

  return (
    <Screen
      title={title}
      before={
        <BackRow disabled={busy} onClick={onBack}>
          <Avatar id={whose.avatarId} />
          <span class="title">{whose.displayName}</span>
        </BackRow>
      }
    >
      <Notice
        reveal={(!!told || (settled && !!wrong) || !!stop || failed) && `attempt ${attempts}`}
      >
        {told}
        {settled && wrong && <WrongPinCard {...wrong} />}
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
        onComplete={(pin) => run((signal) => attempt(pin, signal))}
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
