import type { CarogotchiResponse, CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Button } from '../../app/button';
import { ConfirmDialog } from '../../app/confirm-dialog';
import { FailureToast, Notice, RetryButton, Toast } from '../../app/notice';
import { Sheet } from '../../app/sheet';
import type { Message } from '../../app/toast-queue';
import { useAction } from '../../app/use-action';
import { type OnCover, useCover } from '../../app/use-cover';
import { useHold } from '../../app/use-hold';
import { DOUBLE_TOUCH_MS, useSettled } from '../../app/use-settled';
import { ONLY_ADULTS_REST, refusedText } from './changed-text';
import { comeHome, rest } from './home-api';
import type { PetChoice } from './pet-choice';
import { PetThumb } from './pet-thumb';

/** What the button of a row does, which says in which group the row is. */
type Kind = 'rest' | 'home';

const COMMANDS = { rest, home: comeHome };

const DONE: Record<Kind, (name: string) => string> = {
  rest: (name) => `${name} está descansando`,
  home: (name) => `${name} ya está en casa`,
};

/** A row, by the button that it has, or one of the two other places of the focus. */
type Target = `${Kind}:${string}` | 'close' | 'retry';

/** The room between what is brought into view and the edge of the list. */
const EDGE_PX = 6;

/**
 * Leaves the whole of `row` in what the list shows over the message, and no heading half hidden
 * there.
 */
function showOverMessage(list: HTMLElement, row: Element | null): void {
  const dialog = list.closest('dialog');
  if (!dialog) return;
  // Where not everything fits, the sheet scrolls too: the message and its button are at its end.
  dialog.scrollTop = dialog.scrollHeight;
  if (!row) return;
  const top = Math.max(list.getBoundingClientRect().top, dialog.getBoundingClientRect().top);
  const { bottom } = list.getBoundingClientRect();
  const its = row.getBoundingClientRect();
  if (its.bottom > bottom - EDGE_PX) list.scrollTop += its.bottom - bottom + EDGE_PX;
  else if (its.top < top + EDGE_PX) list.scrollTop -= top + EDGE_PX - its.top;
  for (const heading of list.querySelectorAll('h3')) {
    const { top: from, bottom: to } = heading.getBoundingClientRect();
    if (from < bottom && to > bottom) list.scrollTop += to - bottom + EDGE_PX;
  }
}

interface PetsSheetProps {
  /** «Todos». */
  readonly opener: HTMLElement;
  readonly pets: readonly CarogotchiView[];
  readonly homeMax: number;
  readonly choice: PetChoice;
  /** An answer of the server. False if it is of another profile. */
  readonly onAnswer: (answer: CarogotchiResponse) => boolean;
  /** Reads the list again. It never throws. */
  readonly onReread: () => Promise<void>;
  /** The server has confirmed that one has gone to rest. */
  readonly onRested: (id: string) => void;
  readonly onHold: (held: boolean) => void;
  readonly onCover: OnCover;
  readonly onClose: () => void;
  readonly onSomebodyElse: () => void;
  readonly onClosed: (error: unknown) => void;
}

/**
 * «Todos»: who is at home and who rests. What is said of an action is read here, because the page is
 * inert behind the sheet (D-E05-45).
 */
export function PetsSheet({
  opener,
  pets,
  homeMax,
  choice,
  onAnswer,
  onReread,
  onRested,
  onHold,
  onCover,
  onClose,
  onSomebodyElse,
  onClosed,
}: PetsSheetProps) {
  const action = useAction({ givesUp: true });
  /** The one of the question. */
  const [asked, setAsked] = useState<CarogotchiView>();
  /** The command last sent. */
  const [sent, setSent] = useState<Target>();
  /** A new object each time, so that the same one is announced again. */
  const [told, setTold] = useState<Message>();
  /** The one that what is said is about. */
  const [aboutId, setAboutId] = useState<string>();
  /** Where the focus goes once what has changed is on the screen. */
  const [wanted, setWanted] = useState<{ readonly target: Target }>();
  const body = useRef<HTMLDivElement>(null);
  /** «A casa» does not ask: the second touch of a double one could fall on it (D-E05-31). */
  const ready = useSettled(DOUBLE_TOUCH_MS);
  /** A live region that comes back to the page does not announce what it already holds. */
  const settled = useSettled(undefined, !!asked);
  const atHomeId = useId();
  const restingId = useId();

  const focus = (target: Target) => {
    const dialog = body.current?.closest('dialog');
    const place =
      target === 'retry'
        ? dialog?.querySelector<HTMLElement>('.retry')
        : dialog?.querySelector<HTMLElement>(`[data-row="${target}"] button`);
    // «Cerrar» is the first button of the sheet.
    (place ?? dialog?.querySelector('button'))?.focus();
  };

  useLayoutEffect(() => {
    if (wanted) focus(wanted.target);
  }, [wanted]);

  const stopAsking = () => {
    if (!asked) return;
    setAsked(undefined);
    setWanted({ target: `rest:${asked.id}` });
  };
  useCover(true, asked ? stopAsking : onClose, onCover, asked ? 2 : 1);
  useHold(action.busy, onHold);

  useLayoutEffect(() => {
    if (!action.failed) return;
    setAsked(undefined);
    setWanted({ target: 'retry' });
    // The server may have done it all the same.
    onReread();
  }, [action.failed]);

  const isAboutResting = pets.find(({ id }) => id === aboutId)?.resting;
  // After the focus and the notice, which bring only themselves into view. Again if its row changes
  // of group.
  useLayoutEffect(() => {
    if (!body.current || asked || !(told || action.failed)) return;
    const row = body.current.querySelector(`[data-pet="${aboutId}"]`);
    showOverMessage(body.current, row);
  }, [told, action.failed, asked, settled, aboutId, isAboutResting]);

  const answered = (text: string, target: Target, done = false) => {
    setAsked(undefined);
    setTold({ text, done });
    setWanted({ target });
  };

  /** «Reintentar» runs the same closure, so it sends the same `commandId`. */
  const send = (kind: Kind, { id, name }: CarogotchiView) => {
    const request = { commandId: crypto.randomUUID() };
    action.run(async (signal) => {
      setSent(`${kind}:${id}`);
      setTold(undefined);
      setAboutId(id);
      if (kind === 'rest') choice.restSent(id);
      let answer: CarogotchiResponse;
      try {
        answer = await COMMANDS[kind](id, request, signal);
      } catch (error) {
        if (signal.aborted) return;
        if (isApiError(error, 'unauthenticated')) return onClosed(error);
        if (isApiError(error, 'forbidden')) return onSomebodyElse();
        const text = refusedText(error);
        if (!text) throw error;
        if (kind === 'rest') choice.restRefused(id);
        await onReread();
        if (!signal.aborted) {
          answered(text, isApiError(error, 'not_found') ? 'close' : `${kind}:${id}`);
        }
        return;
      }
      if (signal.aborted || !onAnswer(answer)) return;
      if (kind === 'rest') onRested(id);
      onReread();
      // The row is now in the other group.
      answered(DONE[kind](name ?? ''), `${kind === 'rest' ? 'home' : 'rest'}:${id}`, true);
    });
  };

  const ask = (pet: CarogotchiView) => {
    action.dismiss();
    setTold(undefined);
    setAsked(pet);
  };

  const sayOnlyAdults = ({ id }: CarogotchiView) => {
    action.dismiss();
    setAboutId(id);
    setTold({ text: ONLY_ADULTS_REST });
  };

  const retry = () => {
    // «Reintentar» goes away, and the focus goes back to what sent the command.
    if (sent) focus(sent);
    action.retry();
  };

  const atHome = pets.filter(({ resting }) => !resting);
  const resting = pets.filter((pet) => pet.resting);

  const row = (kind: Kind, pet: CarogotchiView) => {
    const name = pet.egg ? 'Huevo' : (pet.name ?? '');
    const target: Target = `${kind}:${pet.id}`;
    const isSending = action.busy && sent === target;
    const isGrown = pet.stage === 'adult';
    return (
      <li key={pet.id} class="card pet-row" data-row={target} data-pet={pet.id}>
        <PetThumb pet={pet} />
        <span class="title pet-row-name">{name}</span>
        <Button
          focusHome
          label={kind === 'rest' ? `A descansar: ${name}` : `A casa: ${name}`}
          pressed={isSending}
          disabled={action.busy && !isSending}
          unavailable={kind === 'rest' && !isGrown}
          settling={kind === 'home' && !ready}
          onClick={() => {
            if (action.busy) return;
            if (kind === 'home') return send(kind, pet);
            if (isGrown) ask(pet);
            else sayOnlyAdults(pet);
          }}
        >
          {kind === 'rest' ? 'A descansar' : 'A casa'}
        </Button>
      </li>
    );
  };

  const hasFailed = action.failed && !asked;

  return (
    <>
      {/* Before the sheet, so that on leaving both the page is free when the sheet gives the focus
          back to «Todos». */}
      {asked && (
        <ConfirmDialog
          question={`¿${asked.name} se va a descansar?`}
          warning="No habrá que cuidarlo. Nadie podrá visitarlo."
          yes="A descansar"
          busy={action.busy}
          onYes={() => send('rest', asked)}
          onNo={stopAsking}
        />
      )}
      <Sheet
        opener={opener}
        title="Mis Carogotchis"
        hidden={!!asked}
        busy={action.busy}
        onClose={onClose}
      >
        <div ref={body} class="stack sheet-body pets-body">
          <h3 id={atHomeId} class="title">{`En casa (${atHome.length} de ${homeMax})`}</h3>
          <ul class="list" aria-labelledby={atHomeId}>
            {atHome.map((pet) => row('rest', pet))}
          </ul>
          {resting.length > 0 && (
            <>
              <h3 id={restingId} class="title">
                Descansando
              </h3>
              <ul class="list" aria-labelledby={restingId}>
                {resting.map((pet) => row('home', pet))}
              </ul>
            </>
          )}
        </div>
        <Notice compact withButton reveal={hasFailed ? 'failed' : settled && (told?.text ?? false)}>
          {hasFailed ? (
            <FailureToast error={action.error} />
          ) : (
            settled && told && <Toast key={told} message={told} />
          )}
        </Notice>
        {hasFailed && <RetryButton onRetry={retry} />}
      </Sheet>
    </>
  );
}
