import type { CarogotchiView, MyCarogotchis } from '@caromagotchi/contracts/carogotchi';
import type { FriendshipSummary } from '@caromagotchi/contracts/interactions';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Button } from '../../app/button';
import { FailureToast, Notice, RetryButton, Toast } from '../../app/notice';
import { Sheet } from '../../app/sheet';
import type { Message } from '../../app/toast-queue';
import { useAction } from '../../app/use-action';
import { useOwnRead } from '../../app/use-own-read';
import { listMyCarogotchis } from '../home/home-api';
import { PetThumb } from '../home/pet-thumb';
import { stayReason } from './date-text';
import { FRIENDSHIP, Hearts, heartsText } from './hearts';

/** How many boxes stand for a list that is on its way. */
const BOXES = 3;

interface DateSheetProps {
  /** «Cita». */
  readonly opener: HTMLElement | null;
  /** Who visits, and whose they are. */
  readonly memberId: string;
  /** Theirs as last known, also those that rest. */
  readonly pets: readonly CarogotchiView[] | undefined;
  /** Whoever keeps them drops what is older than what it has. */
  readonly onPets: (answer: MyCarogotchis) => void;
  /** Of each of theirs with the one that is visited. */
  readonly friendships: readonly FriendshipSummary[];
  /** The question is over the sheet, which is still seen behind it. */
  readonly asking: boolean;
  /** What was asked has been sent and has no answer yet. */
  readonly waiting: boolean;
  /** The one that was asked about cannot go any more. A new object each time. */
  readonly refusal: Message | undefined;
  readonly onAsk: (own: CarogotchiView) => void;
  readonly onClose: () => void;
  readonly onSomebodyElse: () => void;
  readonly onClosed: (error: unknown) => void;
}

/** «¿Quién va a la cita?»: those at home of who visits. Why one cannot go is said here. */
export function DateSheet({
  opener,
  memberId,
  pets,
  onPets,
  friendships,
  asking,
  waiting,
  refusal,
  onAsk,
  onClose,
  onSomebodyElse,
  onClosed,
}: DateSheetProps) {
  const reading = useAction({ givesUp: true });
  const read = useOwnRead({ memberId, onSomebodyElse, onClosed });
  /** A new object each time, so that the same one is announced again. */
  const [reason, setReason] = useState<Message>();
  const rows = pets
    ?.filter(({ resting }) => !resting)
    .map((pet) => ({
      pet,
      off: stayReason(pet),
      level: friendships.find(({ myCarogotchiId }) => myCarogotchiId === pet.id)?.level ?? 0,
    }));
  const firstToGo = rows?.findIndex(({ off }) => !off);
  const first = useRef<HTMLButtonElement>(null);
  const body = useRef<HTMLDivElement>(null);
  /** The row that was asked about, for the focus to go back to. */
  const asked = useRef<{ readonly id: string; readonly row: HTMLButtonElement } | undefined>(
    undefined,
  );

  useEffect(() => {
    reading.run(() => read(listMyCarogotchis, onPets));
  }, []);

  useLayoutEffect(() => {
    if (!asking) asked.current?.row.focus();
  }, [asking]);

  useLayoutEffect(() => {
    if (!refusal) return;
    setReason(refusal);
    // A read that is still on its way may be from before.
    reading.retry();
  }, [refusal]);

  // The one that was asked about is gone: as when the sheet opens. Before `useKeptFocus`, which would
  // choose the row beside it, also if that one cannot go.
  const isAskedGone = !!rows && !rows.some(({ pet }) => pet.id === asked.current?.id);
  useLayoutEffect(() => {
    if (!isAskedGone || !asked.current) return;
    asked.current = undefined;
    if (asking || document.activeElement !== document.body) return;
    const target =
      body.current?.querySelector<HTMLElement>('li > [aria-disabled="false"]') ??
      body.current?.closest('dialog')?.querySelector('button');
    target?.focus();
  }, [isAskedGone, asking]);

  const choose = (own: CarogotchiView, off: string | undefined, row: HTMLButtonElement) => {
    if (off) return setReason({ text: off });
    setReason(undefined);
    asked.current = { id: own.id, row };
    onAsk(own);
  };

  // With something known to show, a read that fails says nothing.
  const failed = !rows && reading.failed;

  return (
    <Sheet
      opener={opener}
      title="¿Quién va a la cita?"
      initialFocus={first}
      covered={waiting}
      onClose={onClose}
    >
      {rows && rows.length > 0 && firstToGo === -1 && (
        <p class="hint date-nobody">Ahora no puede ir ninguno</p>
      )}
      <div ref={body} class="sheet-body">
        {rows?.length ? (
          <ul class="care-options date-list">
            {rows.map(({ pet, off, level }, index) => {
              const isEgg = pet.stage === 'egg';
              const name = isEgg ? 'Huevo' : (pet.name ?? '');
              const heard = isEgg ? name : `${name}, ${FRIENDSHIP} ${heartsText(level)}`;
              return (
                <li key={pet.id}>
                  <Button
                    class="care-option"
                    control={index === firstToGo ? first : undefined}
                    focusHome
                    unavailable={!!off}
                    label={off ? `${heard}. ${off}` : heard}
                    onClick={(row) => choose(pet, off, row)}
                  >
                    <PetThumb pet={pet} />
                    <span class="date-words">
                      <span class="date-name">
                        <span class="title">{name}</span>
                        {off && <span class="gift-reason">{off}</span>}
                      </span>
                      {!isEgg && <Hearts full={level} scale={1} />}
                    </span>
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div class="stack gift-empty">
            {rows && <p>Aún sin Carogotchi</p>}
            {!rows &&
              !failed &&
              Array.from({ length: BOXES }, (_, index) => (
                <div key={index} class="skeleton date-box" aria-hidden="true" />
              ))}
          </div>
        )}
      </div>
      {/* Out of what scrolls, and with its room kept, so that what it says moves no row. */}
      <Notice reveal={failed ? 'failed' : (reason?.text ?? false)}>
        {failed ? (
          <FailureToast error={reading.error} />
        ) : !rows ? (
          <p class="visually-hidden">Un momento…</p>
        ) : (
          reason && <Toast key={reason} message={reason} />
        )}
      </Notice>
      {failed && <RetryButton onRetry={reading.retry} />}
    </Sheet>
  );
}
