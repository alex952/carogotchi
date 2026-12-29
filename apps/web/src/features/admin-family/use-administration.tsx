import type { Me } from '@caromagotchi/contracts/auth';
import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isApiError, isSessionExpired } from '../../app/api-client';
import { ConfirmDialog } from '../../app/confirm-dialog';
import { DoneCard, ErrorCard, FailureToast, RetryButton, WarningCard } from '../../app/notice';
import { SeenOnceScreen } from '../../app/seen-once-screen';
import { useAction } from '../../app/use-action';
import { useCover } from '../../app/use-cover';
import { useHold } from '../../app/use-hold';
import { type RenameRefusal, RenameSheet } from '../home/rename-sheet';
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

type Result = 'done' | 'saved' | 'retired' | 'taken' | 'invalid' | 'full' | 'failed' | 'must_enter';

/** What the refusals of a name or of a place say, where it is not the usual. */
interface Refusals {
  readonly taken?: string;
  readonly full?: string;
}

/** What takes the place of the screen, which stays behind as it was. */
type Cover =
  | {
      readonly name: 'pin';
      readonly onConfirmed: () => void;
      /** The person went back without writing it. */
      readonly onLeft?: () => void;
    }
  | { readonly name: 'panel'; readonly panel: ComponentChildren };

interface Question {
  readonly text: ComponentChildren;
  readonly warning?: string;
  readonly yes: string;
  readonly no?: string;
  readonly danger?: boolean;
  readonly onYes: () => void;
}

/** «Cambiar nombre», over the screen. */
interface Renaming {
  readonly pet: CarogotchiView;
  /** «Cambiar nombre», which opened the sheet. */
  readonly opener: HTMLElement;
  /** Where «Guardado» goes. */
  readonly here: string;
  /** Where the message goes when it can never be done, because `here` may go away. */
  readonly lasting: string;
  /** The id of the element with the name, which stays in view. */
  readonly keep: string;
  readonly onRenamed: (pet: CarogotchiView) => void;
}

interface AdministrationOptions extends AdministrationProps {
  /** Reads what only whoever administers this screen can read. */
  readonly readAgain: () => Promise<unknown>;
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
  readAgain,
}: AdministrationOptions) {
  /** Another value reads the lists again. */
  const [round, setRound] = useState(0);
  const refresh = () => setRound((count) => count + 1);
  const action = useAction();
  const [place, setPlace] = useState<string>();
  /** Where the message goes when its place is no longer on the screen. */
  const home = useRef<string | undefined>(undefined);
  const [result, setResult] = useState<Result>();
  /** The id of the element that the message must not take out of view. */
  const kept = useRef<string | undefined>(undefined);
  const [question, setQuestion] = useState<Question>();
  const [cover, setCover] = useState<Cover>();
  const [renaming, setRenaming] = useState<Renaming>();

  // An answer can bring something that is seen only once.
  const held = action.busy && !action.slow;
  useHold(held, onHold);

  const uncover = () => {
    // The sheet is under the PIN that it needs, and stays with what was written.
    if (!cover) setRenaming(undefined);
    setQuestion(undefined);
    setCover(undefined);
    if (cover?.name === 'pin') cover.onLeft?.();
  };
  useCover(!!question || !!cover || !!renaming, uncover, onCover);

  /** The focus goes back to what opened the cover, and a cover opens at its top. */
  const behind = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);
  const hidden = !!cover;
  useLayoutEffect(() => {
    if (hidden) return window.scrollTo(0, 0);
    const target = opener.current;
    opener.current = null;
    if (!(target instanceof HTMLElement)) return;
    if (target.isConnected && target !== document.body) return target.focus();
    // After `useKeptFocus`, which knows better where to go when the control is gone.
    queueMicrotask(() => {
      if (document.activeElement === document.body) behind.current?.querySelector('main')?.focus();
    });
  }, [hidden]);
  const show = (next: Cover) => {
    opener.current = document.activeElement;
    setCover(next);
  };

  /** Something seen only once, in the place of the screen. Nothing keeps it once it closes. */
  const reveal = (panel: (close: () => void) => ComponentChildren) =>
    show({ name: 'panel', panel: panel(() => setCover(undefined)) });

  const shown = useRef(cover);
  shown.current = cover;
  /** For a list that needs a recent PIN. It never takes the place of something seen only once. */
  const askForPin = (onConfirmed: () => void, onLeft: () => void) =>
    shown.current ? onLeft() : show({ name: 'pin', onConfirmed, onLeft });

  /** What no action or list can go on after. */
  const refuse = (error: unknown) =>
    isApiError(error, 'forbidden') ? onForbidden() : onClosed(error);

  /** What was asked for can never be done. It is not worth another try. */
  const fail = () => {
    refresh();
    setPlace(home.current);
    setResult('failed');
  };

  /** Only what the command was about may be out of reach, and not the screen. */
  const checkAccess = async (signal: AbortSignal) => {
    try {
      await readAgain();
    } catch (error) {
      if (signal.aborted) return;
      if (isApiError(error, 'unauthenticated', 'forbidden')) return refuse(error);
    }
    if (!signal.aborted) fail();
  };

  const attempt = async (command: Command, signal: AbortSignal) => {
    try {
      await command(signal);
    } catch (error) {
      if (signal.aborted) return;
      if (isApiError(error, 'unauthenticated')) return onClosed(error);
      if (isApiError(error, 'forbidden')) return checkAccess(signal);
      if (isApiError(error, 'not_found')) return fail();
      if (isApiError(error, 'pin_required')) {
        return show({ name: 'pin', onConfirmed: () => send(command) });
      }
      if (isApiError(error, 'validation_failed')) return setResult('invalid');
      // Somebody was faster, perhaps this person with a request whose answer was lost.
      if (isApiError(error, 'state_changed', 'name_taken', 'family_full')) refresh();
      if (isApiError(error, 'name_taken')) return setResult('taken');
      if (isApiError(error, 'family_full')) return setResult('full');
      // It already is as it was asked to be.
      if (isApiError(error, 'state_changed')) return succeed();
      throw error;
    }
  };

  const send = (command: Command) => action.run((signal) => attempt(command, signal));

  /** `lasting` is where the message goes once `at` is gone, such as a form that closes. */
  const act = (at: string, command: Command, lasting = at) => {
    home.current = lasting;
    kept.current = undefined;
    setPlace(at);
    setResult(undefined);
    send(command);
  };

  const forget = () => {
    setResult(undefined);
    action.dismiss();
  };

  /**
   * The action is done. `retired` also says what a family admin has to do next. `keep` is the id of
   * an element that stays in view.
   */
  const succeed = (how: 'done' | 'retired' = 'done', keep?: string) => {
    kept.current = keep;
    setPlace(home.current);
    setResult(how);
  };

  /** Says at `here` that the Member has to enter and choose a PIN before. */
  const sendToEnter = (here: string) => {
    setPlace(here);
    setResult('must_enter');
  };

  const keepInView = () => {
    const element = kept.current && document.getElementById(kept.current);
    if (element) element.scrollIntoView({ block: 'nearest', behavior: 'instant' });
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

  /** Opens «Cambiar nombre», which sends by itself and asks here for what it needs. */
  const renamePet = (next: Renaming) => {
    forget();
    home.current = next.lasting;
    setRenaming(next);
  };

  const renamed = ({ here, keep, onRenamed }: Renaming, pet: CarogotchiView) => {
    setRenaming(undefined);
    onRenamed(pet);
    kept.current = keep;
    setPlace(here);
    setResult('saved');
  };

  const refuseName = async ({ error, again, signal }: RenameRefusal) => {
    if (isApiError(error, 'unauthenticated')) return onClosed(error);
    if (isApiError(error, 'pin_required')) return show({ name: 'pin', onConfirmed: again });
    if (isApiError(error, 'forbidden')) await checkAccess(signal);
    else fail();
    if (!signal.aborted) setRenaming(undefined);
  };

  const messageAt = (
    here: string,
    { taken = 'Ese nombre ya está', full = 'La familia está completa' }: Refusals = {},
  ) => {
    if (here !== place) return;
    if (action.failed) return <FailureToast error={action.error} />;
    if (action.busy) return <p>Un momento…</p>;
    switch (result) {
      case 'done':
        return <DoneCard>Hecho</DoneCard>;
      case 'saved':
        return <DoneCard>Guardado</DoneCard>;
      case 'retired':
        return <WarningCard>Avisa a quien lleva el clan</WarningCard>;
      case 'taken':
        return <ErrorCard>{taken}</ErrorCard>;
      case 'invalid':
        return <ErrorCard>Ese nombre no vale</ErrorCard>;
      case 'full':
        return <WarningCard>{full}</WarningCard>;
      case 'failed':
        return <FailureToast />;
      case 'must_enter':
        return <WarningCard>Primero tiene que entrar y elegir su PIN.</WarningCard>;
    }
  };

  /** Goes beside the message, for what can be sent again. */
  const retryAt = (here: string) =>
    here === place &&
    (action.failed || action.slow) && <RetryButton onRetry={() => action.retry()} />;

  /** The message of `here` is one to see before going on. */
  const mustSee = (here: string) => here === place && !hidden && (!!result || action.failed);

  /** The name that was sent from `here` is what its message is about. */
  const isNameRefused = (here: string) =>
    here === place && (result === 'taken' || result === 'invalid');

  /** The screen, with what covers it. */
  const frame = (screen: ComponentChildren) => (
    <>
      <div ref={behind} class="behind" hidden={hidden}>
        {screen}
      </div>
      {/* Before the PIN, so that its dialog has closed when that screen takes the focus. */}
      {renaming && (
        <RenameSheet
          opener={renaming.opener}
          memberId={me.id}
          pet={renaming.pet}
          covered={hidden}
          onHold={onHold}
          onClose={() => setRenaming(undefined)}
          onRenamed={({ carogotchi }) => renamed(renaming, carogotchi)}
          onRefused={refuseName}
        />
      )}
      {question && (
        <ConfirmDialog
          question={question.text}
          warning={question.warning}
          yes={question.yes}
          no={question.no}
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
          onBack={uncover}
          onConfirmed={() => {
            setCover(undefined);
            cover.onConfirmed();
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
    renamePet,
    succeed,
    sendToEnter,
    keepInView,
    /** Something takes the place of the screen. */
    covered: hidden,
    forget,
    refuse,
    askForPin,
    reveal,
    /** It is said in person, so nothing copies it. */
    revealPin: (memberName: string, temporaryPin: string) =>
      reveal((close) => (
        <SeenOnceScreen title={memberName} secret={temporaryPin} onClose={close} />
      )),
    messageAt,
    retryAt,
    mustSee,
    isNameRefused,
    frame,
  };
}
