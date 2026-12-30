import type { Item } from '@caromagotchi/content/items-schema';
import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import type { HelpState } from '@caromagotchi/contracts/interactions';
import type { ItemsResponse } from '@caromagotchi/contracts/items';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Button } from '../../app/button';
import { ItemIcon } from '../../app/item-icon';
import { FailureToast, Notice, RetryButton, Toast } from '../../app/notice';
import { Sheet } from '../../app/sheet';
import type { Message } from '../../app/toast-queue';
import { useAction } from '../../app/use-action';
import { useAlive } from '../../app/use-alive';
import { listMyItems } from '../backpack/backpack-api';
import { heldOf, labelOf } from '../backpack/items';
import { giftReason } from './gift-text';

/** How many boxes stand for a list that is on its way. */
const BOXES = 3;

interface GiftSheetProps {
  /** «Regalo». */
  readonly opener: HTMLElement | null;
  /** Who visits, and whose backpack it is. */
  readonly memberId: string;
  /** The one that is visited, as the screen shows it. */
  readonly pet: Pick<CarogotchiView, 'asleep' | 'wellbeing' | 'meters'>;
  /** What feeding it as a help would get now. */
  readonly feeding: HelpState | undefined;
  /** The backpack as last known. */
  readonly items: ItemsResponse | undefined;
  /** Whoever keeps it drops an answer with an earlier `serverNow` than the one it has. */
  readonly onItems: (answer: ItemsResponse) => void;
  /** The question is over the sheet, which is still seen behind it. */
  readonly asking: boolean;
  /** What was asked has been sent and has no answer yet. */
  readonly waiting: boolean;
  readonly onAsk: (item: Item) => void;
  readonly onClose: () => void;
  readonly onSomebodyElse: () => void;
  readonly onClosed: (error: unknown) => void;
}

/** «Elige un regalo»: the backpack of who visits. Why one cannot be given is said here. */
export function GiftSheet({
  opener,
  memberId,
  pet,
  feeding,
  items,
  onItems,
  asking,
  waiting,
  onAsk,
  onClose,
  onSomebodyElse,
  onClosed,
}: GiftSheetProps) {
  const reading = useAction({ givesUp: true });
  const alive = useAlive();
  /** A new object each time, so that the same one is announced again. */
  const [reason, setReason] = useState<Message>();
  const rows = (items && heldOf(items))?.map((held) => ({
    ...held,
    off: giftReason(held.item, pet, feeding),
  }));
  const firstToGive = rows?.findIndex(({ off }) => !off);
  const first = useRef<HTMLButtonElement>(null);
  /** The row that was asked about, for the focus to go back to. */
  const askedRow = useRef<HTMLButtonElement | undefined>(undefined);

  useEffect(() => {
    reading.run(async () => {
      let answer: ItemsResponse;
      try {
        answer = await listMyItems();
      } catch (error) {
        if (!alive.current) return;
        if (isApiError(error, 'unauthenticated')) return onClosed(error);
        if (isApiError(error, 'forbidden')) return onSomebodyElse();
        throw error;
      }
      if (!alive.current) return;
      if (answer.memberId !== memberId) return onSomebodyElse();
      onItems(answer);
    });
  }, []);

  useLayoutEffect(() => {
    if (!asking) askedRow.current?.focus();
  }, [asking]);

  const choose = (item: Item, off: string | undefined, row: HTMLButtonElement) => {
    if (off) return setReason({ text: off });
    setReason(undefined);
    askedRow.current = row;
    onAsk(item);
  };

  // With something known to show, a read that fails says nothing.
  const failed = !rows && reading.failed;

  return (
    <Sheet
      opener={opener}
      title="Elige un regalo"
      initialFocus={first}
      covered={waiting}
      onClose={onClose}
    >
      {rows?.length ? (
        <ul class="sheet-body care-options">
          {rows.map(({ item, quantity, off }, index) => (
            <li key={item.id}>
              <Button
                class="care-option"
                control={index === firstToGive ? first : undefined}
                focusHome
                unavailable={!!off}
                label={off ? `${labelOf({ item, quantity })}. ${off}` : labelOf({ item, quantity })}
                onClick={(row) => choose(item, off, row)}
              >
                <ItemIcon itemId={item.id} scale={2} />
                <span class="care-option-name">
                  {item.name}
                  {off && <span class="gift-reason">{off}</span>}
                </span>
                <span class="quantity-badge">{quantity}</span>
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <div class="sheet-body stack gift-empty">
          {rows && <p>No tienes nada que regalar</p>}
          {!rows &&
            !failed &&
            Array.from({ length: BOXES }, (_, index) => (
              <div key={index} class="skeleton gift-box" aria-hidden="true" />
            ))}
        </div>
      )}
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
