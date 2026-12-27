import type { Me } from '@caromagotchi/contracts/auth';
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isApiError, isSessionExpired } from '../../app/api-client';
import { ConfirmDialog } from '../../app/confirm-dialog';
import { DoneCard, ErrorCard, FailureToast, RetryButton, WarningCard } from '../../app/notice';
import { useAction } from '../../app/use-action';
import { useCover } from '../../app/use-cover';
import { useHold } from '../../app/use-hold';
import { ConfirmPinScreen } from '../me/confirm-pin-screen';

/** What an administration screen receives from whoever moves between screens. */
export interface AdministrationProps {
  readonly me: Me;
  /** Whether leaving has to wait for an answer. */
  readonly onHold: (held: boolean) => void;
  /** What back closes before it leaves the screen, while there is something. */
  readonly onCover: (close: (() => void) | undefined) => void;
  readonly onBack: () => void;
  /** The server answered `forbidden`: this person does not administer this. */
  readonly onForbidden: () => void;
  /** The session is over, also because this person closed those of their own Family. */
  readonly onClosed: (error: unknown) => void;
  /** The fifth wrong PIN in a row closed the session. */
  readonly onLockedOut: () => void;
}

type Command = (signal: AbortSignal) => Promise<unknown>;

type Result = 'done' | 'taken' | 'invalid' | 'full';

/** What takes the place of the screen, which stays behind as it was. */
type Cover =
  | { readonly name: 'pin'; readonly command: Command }
  | { readonly name: 'panel'; readonly panel: ComponentChildren };

interface Question {
  readonly text: ComponentChildren;
  readonly warning?: string;
  readonly yes: string;
  readonly danger?: boolean;
  readonly onYes: () => void;
}

export type Administration = ReturnType<typeof useAdministration>;

/**
 * What the administration screens share: one action at a time, which asks for the PIN when it is
 * not recent, its question, and its message in the place of the screen that it is about.
 */
export function useAdministration({
  me,
  onHold,
  onCover,
  onForbidden,
  onClosed,
  onLockedOut,
}: AdministrationProps) {
  /** Another value reads the lists again. */
  const [round, setRound] = useState(0);
  const refresh = () => setRound((count) => count + 1);
  const action = useAction();
  const [place, setPlace] = useState<string>();
  /** Where the message goes when its place is no longer on the screen. */
  const home = useRef<string | undefined>(undefined);
  const [result, setResult] = useState<Result>();
  const [question, setQuestion] = useState<Question>();
  const [cover, setCover] = useState<Cover>();

  // An answer can bring something that is seen only once.
  const held = action.busy && !action.slow;
  useHold(held, onHold);

  const uncover = () => {
    setQuestion(undefined);
    setCover(undefined);
  };
  useCover(!!question || !!cover, uncover, onCover);

  /** The focus goes back to what opened the cover, and a cover opens at its top. */
  const behind = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);
  const hidden = !!cover;
  useLayoutEffect(() => {
    if (hidden) return window.scrollTo(0, 0);
    const target = opener.current;
    opener.current = null;
    if (!(target instanceof HTMLElement)) return;
    if (target.isConnected) target.focus();
    else behind.current?.querySelector('main')?.focus();
  }, [hidden]);
  const show = (next: Cover) => {
    opener.current = document.activeElement;
    setCover(next);
  };

  /** What no action or list can go on after. */
  const refuse = (error: unknown) =>
    isApiError(error, 'forbidden') ? onForbidden() : onClosed(error);

  const attempt = async (command: Command, signal: AbortSignal) => {
    try {
      await command(signal);
    } catch (error) {
      if (signal.aborted) return;
      if (isApiError(error, 'unauthenticated', 'forbidden')) return refuse(error);
      if (isApiError(error, 'pin_required')) return show({ name: 'pin', command });
      if (isApiError(error, 'validation_failed')) return setResult('invalid');
      // Somebody was faster, perhaps this person with a request whose answer was lost.
      if (isApiError(error, 'state_changed', 'name_taken', 'family_full', 'not_found')) refresh();
      if (isApiError(error, 'name_taken')) return setResult('taken');
      if (isApiError(error, 'family_full')) return setResult('full');
      // It already is as it was asked to be.
      if (isApiError(error, 'state_changed')) return setResult('done');
      if (isApiError(error, 'not_found')) setPlace(home.current);
      throw error;
    }
  };

  const send = (command: Command) => action.run((signal) => attempt(command, signal));

  /** `lasting` is where the message goes once `at` is gone, such as a form that closes. */
  const act = (at: string, command: Command, lasting = at) => {
    home.current = lasting;
    setPlace(at);
    setResult(undefined);
    send(command);
  };

  const forget = () => {
    setResult(undefined);
    action.dismiss();
  };

  /** The action is done. */
  const succeed = () => {
    setPlace(home.current);
    setResult('done');
  };

  /** Acts only after a «yes». */
  const ask = (asked: Omit<Question, 'onYes'>, onYes: () => void) => {
    forget();
    setQuestion({
      ...asked,
      onYes: () => {
        setQuestion(undefined);
        onYes();
      },
    });
  };

  const messageAt = (here: string, taken = 'Ese nombre ya está') => {
    if (here !== place) return;
    if (action.failed) return <FailureToast error={action.error} />;
    if (action.busy) return <p>Un momento…</p>;
    switch (result) {
      case 'done':
        return <DoneCard>Hecho</DoneCard>;
      case 'taken':
        return <ErrorCard>{taken}</ErrorCard>;
      case 'invalid':
        return <ErrorCard>Ese nombre no vale</ErrorCard>;
      case 'full':
        return <WarningCard>La familia está completa</WarningCard>;
    }
  };

  /** Goes beside the message, for what can be sent again. */
  const retryAt = (here: string) =>
    here === place &&
    (action.failed || action.slow) && <RetryButton onRetry={() => action.retry()} />;

  /** The message of `here` is one to see before going on. */
  const mustSee = (here: string) => here === place && (!!result || action.failed);

  /** The name that was sent from `here` is what its message is about. */
  const isNameRefused = (here: string) =>
    here === place && (result === 'taken' || result === 'invalid');

  /** The screen, with what covers it. */
  const frame = (screen: ComponentChildren) => (
    <>
      <div ref={behind} class="behind" hidden={hidden}>
        {screen}
      </div>
      {question && (
        <ConfirmDialog
          question={question.text}
          warning={question.warning}
          yes={question.yes}
          danger={question.danger}
          onYes={question.onYes}
          onNo={() => setQuestion(undefined)}
        />
      )}
      {cover?.name === 'pin' && (
        <ConfirmPinScreen
          me={me}
          title="Escribe tu PIN para seguir"
          onHold={onHold}
          onBack={() => setCover(undefined)}
          onConfirmed={() => {
            setCover(undefined);
            send(cover.command);
          }}
          // An expired session goes to the PIN of the same profile, like anywhere else.
          onClosed={(error) => (isSessionExpired(error) ? onClosed(error) : onLockedOut())}
        />
      )}
      {cover?.name === 'panel' && cover.panel}
    </>
  );

  return {
    round,
    refresh,
    busy: action.busy,
    held,
    act,
    ask,
    succeed,
    forget,
    refuse,
    /** Something seen only once, in the place of the screen. Nothing keeps it once it closes. */
    reveal: (panel: (close: () => void) => ComponentChildren) =>
      show({ name: 'panel', panel: panel(() => setCover(undefined)) }),
    messageAt,
    retryAt,
    mustSee,
    isNameRefused,
    frame,
  };
}
