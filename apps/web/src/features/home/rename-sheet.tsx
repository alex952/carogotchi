import type { CarogotchiResponse, CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { displayNameSchema } from '@caromagotchi/contracts/clan';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Button } from '../../app/button';
import { NameForm } from '../../app/name-form';
import { DailyLimitToast, ErrorCard, FailureToast, RetryButton } from '../../app/notice';
import { useAction } from '../../app/use-action';
import { useHold } from '../../app/use-hold';
import { useKeptFocus } from '../../app/use-kept-focus';
import { renameCarogotchi } from './home-api';

/** A live region under a modal dialog is not there for a screen reader until a moment after. */
const SETTLE_MS = 100;

export interface RenameRefusal {
  readonly error: unknown;
  /** Sends the same name again. */
  readonly again: () => void;
  /** Fires when nobody waits for what the refusal needs any more. */
  readonly signal: AbortSignal;
}

interface RenameSheetProps {
  /** The profile that the screen shows: the owner, or whoever administers them. */
  readonly memberId: string;
  /** Not an egg. */
  readonly pet: CarogotchiView;
  /** Something takes the place of the screen: the sheet hides and keeps what was written. */
  readonly covered?: boolean;
  /** Whether the answer of the server is on its way: nothing closes the sheet until it comes. */
  readonly onHold: (busy: boolean) => void;
  /** «Cerrar» or Esc. The back of the browser is for whoever opens the sheet. */
  readonly onClose: () => void;
  /** The server has confirmed it, and the dialog is no longer over the page. */
  readonly onRenamed: (answer: CarogotchiResponse) => void;
  /** What is not about the name: the session, the permission, the PIN or the Carogotchi. */
  readonly onRefused: (refusal: RenameRefusal) => void | Promise<void>;
}

/** «Cambiar nombre», for the owner and for whoever administers them. */
export function RenameSheet({
  memberId,
  pet,
  covered = false,
  onHold,
  onClose,
  onRenamed,
  onRefused,
}: RenameSheetProps) {
  const action = useAction({ givesUp: true });
  const [refusal, setRefusal] = useState<'name' | 'limit'>();
  const [answer, setAnswer] = useState<CarogotchiResponse>();
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef(document.activeElement);
  const titleId = useId();
  const busy = action.busy || !!answer;
  const open = !covered && !answer;
  useHold(busy, onHold);
  useKeptFocus(dialog);

  useLayoutEffect(() => {
    if (!open) return;
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, [open]);

  // After the one above, so that on leaving the dialog has closed and the page takes the focus.
  useLayoutEffect(() => {
    dialog.current?.querySelector('input')?.focus();
    return () => {
      if (opener.current instanceof HTMLElement) opener.current.focus();
    };
  }, []);

  const confirmed = useRef(onRenamed);
  confirmed.current = onRenamed;
  useEffect(() => {
    if (!answer) return;
    const timer = setTimeout(() => confirmed.current(answer), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [answer]);

  const save = (name: string) => {
    action.run(async (signal) => {
      setRefusal(undefined);
      try {
        const saved = await renameCarogotchi(pet.id, { memberId, name }, signal);
        if (!signal.aborted) setAnswer(saved);
      } catch (error) {
        if (signal.aborted) return;
        if (isApiError(error, 'daily_limit_reached')) return setRefusal('limit');
        if (isApiError(error, 'validation_failed')) return setRefusal('name');
        if (
          isApiError(
            error,
            'unauthenticated',
            'forbidden',
            'not_found',
            'pin_required',
            'state_changed',
          )
        ) {
          return onRefused({ error, again: () => save(name), signal });
        }
        throw error;
      }
    });
  };

  return (
    <dialog
      ref={dialog}
      class="dialog sheet"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      // A browser may close it all the same the second time that it is asked to.
      onClose={() => {
        if (!open || dialog.current?.open) return;
        if (busy) dialog.current?.showModal();
        else onClose();
      }}
    >
      <div class="row">
        <h2 id={titleId} class="title">
          Cambiar nombre
        </h2>
        <Button worksOffline disabled={busy} onClick={onClose}>
          Cerrar
        </Button>
      </div>
      <NameForm
        label="Nombre"
        schema={displayNameSchema}
        initial={pet.name ?? ''}
        submitLabel="Guardar"
        disabled={busy}
        nameRefused={refusal === 'name'}
        notice={
          busy ? (
            <p>Un momento…</p>
          ) : action.failed ? (
            <FailureToast error={action.error} />
          ) : refusal === 'name' ? (
            <ErrorCard>Ese nombre no vale</ErrorCard>
          ) : (
            refusal === 'limit' && <DailyLimitToast />
          )
        }
        onEdit={() => {
          action.dismiss();
          setRefusal(undefined);
        }}
        onSubmit={save}
      >
        {action.failed && <RetryButton onRetry={action.retry} />}
      </NameForm>
    </dialog>
  );
}
