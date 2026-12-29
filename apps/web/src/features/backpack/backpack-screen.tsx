import { findItem } from '@caromagotchi/content/items';
import type { Me } from '@caromagotchi/contracts/auth';
import type { ItemsResponse } from '@caromagotchi/contracts/items';
import { useEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Avatar } from '../../app/avatar';
import { Button } from '../../app/button';
import { ItemIcon } from '../../app/item-icon';
import { FailureToast, Notice, RetryButton } from '../../app/notice';
import { Screen } from '../../app/screen';
import { Shell, type Tab } from '../../app/shell';
import { useAction } from '../../app/use-action';
import { useCover } from '../../app/use-cover';
import { useReturn } from '../../app/use-return';
import type { Known } from '../home/freshness';
import { listMyItems, refreshMyItems } from './backpack-api';
import { ItemSheet } from './item-sheet';

export interface BackpackScreenProps {
  readonly me: Me;
  readonly tabs: readonly Tab[];
  /** What was last known of this Member, to show it at once. */
  readonly known: ItemsResponse | undefined;
  /** How many times something has been won: with another one, the list is read again. */
  readonly wins: number;
  /** Whoever keeps it drops an answer with an earlier `serverNow` than the one it has. */
  readonly onKnown: (answer: ItemsResponse) => void;
  /** The Carogotchis of this Member, as last known: an item is used with the first one. */
  readonly pets: Known | undefined;
  readonly onPets: (known: Known) => void;
  /** A use has given an item. */
  readonly onWon: () => void;
  /** Whether a use waits for its answer over the screen: leaving has to wait too. */
  readonly onHold: (held: boolean) => void;
  /** To «Yo». */
  readonly onMe: () => void;
  /** «Ir a Casa». */
  readonly onHome: () => void;
  /** What back closes before it leaves the backpack: the sheet of an item. */
  readonly onCover: (close: (() => void) | undefined) => void;
  /** The session in this browser is now of another profile. */
  readonly onSomebodyElse: () => void;
  /** The session is over. */
  readonly onClosed: (error: unknown) => void;
}

/** How many boxes stand for a list that is on its way. */
const BOXES = 6;

/** «Mochila» */
export function BackpackScreen({
  me,
  tabs,
  known,
  wins,
  onKnown,
  onMe,
  onHome,
  onCover,
  onSomebodyElse,
  onClosed,
}: BackpackScreenProps) {
  const opening = useAction();
  /** The item whose sheet is open. */
  const [openId, setOpenId] = useState<string>();
  /** An answer can come when Mochila is no longer on the screen. */
  const alive = useRef(true);

  /** Throws what says nothing about the session. */
  const read = async (get: () => Promise<ItemsResponse>): Promise<void> => {
    try {
      const answer = await get();
      if (!alive.current) return;
      if (answer.memberId !== me.id) return onSomebodyElse();
      onKnown(answer);
    } catch (error) {
      if (!alive.current) return;
      if (isApiError(error, 'unauthenticated')) return onClosed(error);
      if (isApiError(error, 'forbidden')) return onSomebodyElse();
      throw error;
    }
  };

  useEffect(() => {
    alive.current = true;
    opening.run(() => read(listMyItems));
    return () => {
      alive.current = false;
    };
  }, []);
  // A read that fails here changes nothing.
  const refresh = () => {
    read(refreshMyItems).catch(() => {});
  };
  useReturn(refresh);
  const seenWins = useRef(wins);
  useEffect(() => {
    if (wins === seenWins.current) return;
    seenWins.current = wins;
    refresh();
  }, [wins]);

  // This page can be older than the server: an item that its content does not have is not shown.
  const stacks = known?.items.flatMap(({ itemId, quantity }) => {
    const item = findItem(itemId);
    return item ? [{ item, quantity }] : [];
  });

  const opened = stacks?.find(({ item }) => item.id === openId);
  const close = () => setOpenId(undefined);
  useCover(!!opened, close, onCover);
  const isGone = !!openId && !opened;
  useEffect(() => {
    // None is left: its sheet does not come back with the next one.
    if (isGone) close();
  }, [isGone]);

  const failed = !stacks && opening.failed;

  return (
    <Shell tabs={tabs}>
      <Screen
        title="Mochila"
        before={
          <div class="row">
            <Button variant="avatar" onClick={onMe}>
              <Avatar id={me.avatarId} />
              <span class="visually-hidden">Yo</span>
            </Button>
          </div>
        }
      >
        <Notice compact reveal={failed && 'failed'}>
          {failed ? (
            <FailureToast error={opening.error} />
          ) : (
            !stacks && <p class="visually-hidden">Un momento…</p>
          )}
        </Notice>
        {!stacks && (opening.failed || opening.slow) && <RetryButton onRetry={opening.retry} />}
        {!stacks && !failed && (
          <div class="item-grid" aria-hidden="true">
            {Array.from({ length: BOXES }, (_, index) => (
              <div key={index} class="skeleton item-box" />
            ))}
          </div>
        )}
        {stacks?.length === 0 && (
          <div class="stack empty-backpack">
            <p>¡Juega y gana cosas!</p>
            <Button variant="primary" worksOffline focusHome onClick={onHome}>
              Ir a Casa
            </Button>
          </div>
        )}
        {!!stacks?.length && (
          <ul class="item-grid" aria-label="Mochila">
            {stacks.map(({ item, quantity }) => (
              <li key={item.id}>
                <Button variant="item" worksOffline focusHome onClick={() => setOpenId(item.id)}>
                  <span class="visually-hidden">{`${item.name}, tienes ${quantity}`}</span>
                  <span class="quantity-badge" aria-hidden="true">
                    {quantity}
                  </span>
                  <ItemIcon itemId={item.id} scale={3} />
                  <span class="item-name" aria-hidden="true">
                    {item.name}
                  </span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Screen>
      {opened && <ItemSheet item={opened.item} quantity={opened.quantity} onClose={close} />}
    </Shell>
  );
}
