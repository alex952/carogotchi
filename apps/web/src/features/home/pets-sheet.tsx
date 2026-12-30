import type {
  CarogotchiResponse,
  CarogotchiView,
  MyCarogotchis,
} from '@caromagotchi/contracts/carogotchi';
import type { PendingEgg } from '@caromagotchi/contracts/collection';
import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Button } from '../../app/button';
import { ConfirmDialog } from '../../app/confirm-dialog';
import { FailureToast, Notice, RetryButton, Toast } from '../../app/notice';
import { Sheet } from '../../app/sheet';
import type { Message } from '../../app/toast-queue';
import { useAction } from '../../app/use-action';
import { type OnCover, useCover } from '../../app/use-cover';
import { useExpiry } from '../../app/use-expiry';
import { useHold } from '../../app/use-hold';
import { DOUBLE_TOUCH_MS, useSettled } from '../../app/use-settled';
import { ONLY_ADULTS_REST, refusedText } from './changed-text';
import { becauseOf, claimRefusal, EGG_AT_HOME, refusalReason } from './eggs';
import { claimEgg, comeHome, rest } from './home-api';
import type { PetChoice } from './pet-choice';
import { EggThumb, PetThumb } from './pet-thumb';

/** What the button of a row does, which says in which group the row is. */
type Kind = 'rest' | 'home';

const COMMANDS = { rest, home: comeHome };

const DONE: Record<Kind, (name: string) => string> = {
  rest: (name) => `${name} está descansando`,
  home: (name) => `${name} ya está en casa`,
};

/** A row, by the button that it has, or one of the two other places of the focus. */
type Target = `${Kind | 'claim'}:${string}` | 'close' | 'retry';

/** The room between what is brought into view and the edge of the list. */
const EDGE_PX = 6;

/** The list has padding of its own, as wide as `EDGE_PX`. This adds to it, or takes away what was. */
const addRoom = (list: HTMLElement, px: number) => {
  list.style.paddingBottom = px > 0 ? `${EDGE_PX + px}px` : '';
};

/**
 * Leaves the whole of `row` in what the list shows over the message, and each heading whole or out
 * of sight, with the shortest scroll that does. With the last row, that may need room under it.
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
  const headings = [...list.querySelectorAll('h3')].map((one) => one.getBoundingClientRect());

  // How far to scroll so that something touches an edge from inside, or has just gone past it.
  const toTop = (one: DOMRect) => one.top - top - EDGE_PX;
  const toBottom = (one: DOMRect) => one.bottom - bottom + EDGE_PX;
  const pastTop = (one: DOMRect) => one.bottom - top;
  const pastBottom = (one: DOMRect) => one.top - bottom;

  const forTheRow = toBottom(its) > 0 ? toBottom(its) : Math.min(0, toTop(its));
  const isGood = (by: number) =>
    list.scrollTop + by >= 0 &&
    by >= toBottom(its) &&
    by <= toTop(its) &&
    headings.every(
      (one) =>
        (by <= one.top - top || by >= pastTop(one)) &&
        (by <= pastBottom(one) || by >= one.bottom - bottom),
    );
  const [shortest = forTheRow] = [
    forTheRow,
    ...headings.flatMap((one) => [toTop(one), pastTop(one), toBottom(one), pastBottom(one)]),
  ]
    .filter(isGood)
    .sort((one, other) => Math.abs(one) - Math.abs(other));
  addRoom(list, shortest - (list.scrollHeight - list.clientHeight - list.scrollTop));
  list.scrollTop += shortest;
}

interface PetsSheetProps {
  /** «Todos». */
  readonly opener: HTMLElement;
  readonly pets: readonly CarogotchiView[];
  readonly homeMax: number;
  /** The eggs that wait, from the oldest. */
  readonly eggs: readonly PendingEgg[];
  readonly choice: PetChoice;
  /** An answer of the server. False if it is of another profile. */
  readonly onAnswer: (answer: CarogotchiResponse) => boolean;
  /** An egg has been brought home. False if the answer is of another profile. */
  readonly onClaimed: (grantId: string, answer: CarogotchiResponse) => boolean;
  /**
   * Reads the list again. It never throws: `left` if it is of another profile, and nothing if the
   * read failed.
   */
  readonly onReread: () => Promise<MyCarogotchis | 'left' | undefined>;
  /** The server has confirmed that one has gone to rest. */
  readonly onRested: (id: string) => void;
  readonly onHold: (held: boolean) => void;
  readonly onCover: OnCover;
  readonly onClose: () => void;
  readonly onSomebodyElse: () => void;
  readonly onClosed: (error: unknown) => void;
}

/**
 * «Todos»: who is at home, who rests and which eggs wait. What is said of an action is read here,
 * because the page is inert behind the sheet (D-E05-45).
 */
export function PetsSheet({
  opener,
  pets,
  homeMax,
  eggs,
  choice,
  onAnswer,
  onClaimed,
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
  /** An egg has left its row, and the next «Traer a casa» is under the finger (D-E05-53). */
  const [moved, setMoved] = useState<object>();
  useExpiry(moved, () => setMoved(undefined), DOUBLE_TOUCH_MS);
  /** A live region that comes back to the page does not announce what it already holds. */
  const settled = useSettled(undefined, !!asked);
  const atHomeId = useId();
  const restingId = useId();
  const waitingId = useId();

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
    const list = body.current;
    if (!list || asked || !(told || action.failed)) return;
    showOverMessage(list, list.querySelector(`[data-pet="${aboutId}"]`));
    return () => addRoom(list, 0);
  }, [told, action.failed, asked, settled, aboutId, isAboutResting, eggs.length]);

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

  /** It does not ask. «Reintentar» sends the same `commandId`. */
  const bringHome = ({ grantId }: PendingEgg) => {
    const request = { commandId: crypto.randomUUID() };
    action.run(async (signal) => {
      setSent(`claim:${grantId}`);
      setTold(undefined);
      setAboutId(grantId);
      let answer: CarogotchiResponse;
      try {
        answer = await claimEgg(grantId, request, signal);
      } catch (error) {
        if (signal.aborted) return;
        if (isApiError(error, 'unauthenticated')) return onClosed(error);
        if (isApiError(error, 'forbidden')) return onSomebodyElse();
        if (!isApiError(error, 'daily_limit_reached', 'state_changed', 'not_found')) throw error;
        const list = await onReread();
        if (signal.aborted || list === 'left') return;
        // Without the list nobody knows whose session this is now (D-E05-38).
        if (!list && isApiError(error, 'not_found')) throw error;
        const text = claimRefusal(error, list ?? { carogotchis: pets, homeMax });
        if (!text) throw error;
        const isLost = refusalReason(error) === 'already_claimed' || isApiError(error, 'not_found');
        if (isLost) setMoved({});
        return answered(text, isLost ? 'close' : `claim:${grantId}`);
      }
      if (signal.aborted || !onClaimed(grantId, answer)) return;
      onReread();
      setMoved({});
      const { id } = answer.carogotchi;
      setAboutId(id);
      answered(EGG_AT_HOME, `rest:${id}`, true);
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

  const eggRow = (egg: PendingEgg, index: number) => {
    const target: Target = `claim:${egg.grantId}`;
    const isSending = action.busy && sent === target;
    const because = becauseOf(egg.reason);
    return (
      <li key={egg.grantId} class="card pet-row" data-row={target} data-pet={egg.grantId}>
        <EggThumb speciesId={egg.speciesId} />
        <span class="pet-row-name pet-row-egg">
          <span class="title">Huevo</span>
          {because && <span>{because}</span>}
        </span>
        <Button
          focusHome
          label={`Traer a casa: huevo ${index + 1} de ${eggs.length}`}
          pressed={isSending}
          disabled={action.busy && !isSending}
          settling={!ready || !!moved}
          onClick={() => {
            if (!action.busy) bringHome(egg);
          }}
        >
          Traer a casa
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
          underFinger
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
          {eggs.length > 0 && (
            <>
              <h3 id={waitingId} class="title">
                Huevos esperando
              </h3>
              <ul class="list" aria-labelledby={waitingId}>
                {eggs.map(eggRow)}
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
