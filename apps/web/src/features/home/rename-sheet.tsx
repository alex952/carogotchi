import type { CarogotchiResponse, CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import { useEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Sheet } from '../../app/sheet';
import { useAction } from '../../app/use-action';
import { useHold } from '../../app/use-hold';
import { renameCarogotchi } from './home-api';
import { type NameRefusal, PetNameForm } from './pet-name-form';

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
  /** What was activated to open it. */
  readonly opener: HTMLElement;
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
  opener,
  memberId,
  pet,
  covered = false,
  onHold,
  onClose,
  onRenamed,
  onRefused,
}: RenameSheetProps) {
  const action = useAction({ givesUp: true });
  const [refusal, setRefusal] = useState<NameRefusal>();
  const [answer, setAnswer] = useState<CarogotchiResponse>();
  const field = useRef<HTMLInputElement>(null);
  const busy = action.busy || !!answer;
  useHold(busy, onHold);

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
    <Sheet
      opener={opener}
      title="Cambiar nombre"
      initialFocus={field}
      hidden={covered || !!answer}
      busy={busy}
      onClose={onClose}
    >
      <PetNameForm
        field={field}
        initial={pet.name ?? ''}
        submitLabel="Guardar"
        action={action}
        disabled={busy}
        waiting={busy}
        refusal={refusal}
        onEdit={() => setRefusal(undefined)}
        onSubmit={save}
      />
    </Sheet>
  );
}
