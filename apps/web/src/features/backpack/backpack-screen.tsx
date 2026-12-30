import type { Me } from '@caromagotchi/contracts/auth';
import type {
  CareResponse,
  CarogotchiResponse,
  CarogotchiView,
  MyCarogotchis,
} from '@caromagotchi/contracts/carogotchi';
import type { ItemsResponse } from '@caromagotchi/contracts/items';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { MeButton } from '../../app/avatar';
import { Button } from '../../app/button';
import { ConfirmDialog } from '../../app/confirm-dialog';
import { ItemIcon } from '../../app/item-icon';
import { FailureToast, Notice, RetryButton, Toast } from '../../app/notice';
import { Screen } from '../../app/screen';
import { Shell, type Tab } from '../../app/shell';
import type { ToastQueue } from '../../app/toast-queue';
import { useAction } from '../../app/use-action';
import { type OnCover, useCover } from '../../app/use-cover';
import { useHold } from '../../app/use-hold';
import { useReturn } from '../../app/use-return';
import { useSettled } from '../../app/use-settled';
import { useToasts } from '../../app/use-toasts';
import { RESULTS, refusedText } from '../home/changed-text';
import { eggOf } from '../home/eggs';
import { type Known, keepNewest } from '../home/freshness';
import { refreshMyCarogotchis, takeCare } from '../home/home-api';
import type { Prize } from '../home/home-screen';
import type { PetChoice } from '../home/pet-choice';
import { listMyItems, refreshMyItems, rereadItems } from './backpack-api';
import { ItemSheet } from './item-sheet';
import { actionOf, type HeldItem, heldOf, labelOf, questionOf, winsOf } from './items';

interface BackpackScreenProps {
  readonly me: Me;
  readonly tabs: readonly Tab[];
  /** What was last known of this Member, to show it at once. */
  readonly known: ItemsResponse | undefined;
  /** How many times something has been won: with another one, the list is read again. */
  readonly wins: number;
  /** Whoever keeps it drops an answer with an earlier `serverNow` than the one it has. */
  readonly onKnown: (answer: ItemsResponse) => void;
  /** The Carogotchis of this Member, as last known: an item is used with the one of Casa. */
  readonly pets: Known | undefined;
  readonly onPets: (known: Known) => void;
  /** Which of them is the one of Casa. */
  readonly choice: PetChoice;
  /** A use has given an item. */
  readonly onWon: () => void;
  /** A use has given an egg, whether or not somebody is waiting for its answer. */
  readonly onEgg: () => void;
  /** «¡Huevo nuevo!», with the answer of the use (D-E05-28). */
  readonly onPrize: (prize: Prize) => void;
  /** What Mochila says as it opens, after a prize. */
  readonly arrival: ToastQueue | undefined;
  /** `arrival` has been taken: it is not said again. */
  readonly onArrived: () => void;
  /** Whether a use waits for its answer over the screen: leaving has to wait too. */
  readonly onHold: (held: boolean) => void;
  /** To «Yo». */
  readonly onMe: () => void;
  /** «Ir a Casa». */
  readonly onHome: () => void;
  /** «Ir al Clan», from the sheet of an item. */
  readonly onClan: () => void;
  /** What back closes before it leaves the backpack: the sheet of an item. */
  readonly onCover: OnCover;
  /** The session in this browser is now of another profile. */
  readonly onSomebodyElse: () => void;
  /** The session is over. */
  readonly onClosed: (error: unknown) => void;
}

/** How many boxes stand for a list that is on its way. */
const BOXES = 6;

/** An item whose sheet is open. */
interface Opened {
  readonly itemId: string;
  /** The question is over the sheet: what it asks stays, whatever a read brings meanwhile. */
  readonly asked?: { readonly held: HeldItem; readonly pet: CarogotchiView };
}

/** «Mochila» */
export function BackpackScreen({
  me,
  tabs,
  known,
  wins,
  onKnown,
  pets: initialPets,
  onPets,
  choice,
  onWon,
  onEgg,
  onPrize,
  arrival,
  onArrived,
  onHold,
  onMe,
  onHome,
  onClan,
  onCover,
  onSomebodyElse,
  onClosed,
}: BackpackScreenProps) {
  const opening = useAction();
  const using = useAction({ givesUp: true });
  const [open, setOpen] = useState<Opened>();
  /** Nothing on the screen shows them: they say with whom an item is used, and whether it can. */
  const pets = useRef(initialPets);
  /** The tile whose sheet was opened last. */
  const tile = useRef<HTMLElement | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const goHome = useRef<HTMLButtonElement>(null);
  const settled = useSettled(undefined, !!open);
  const { told, toldKey, tell, tellWins, untold } = useToasts(
    !settled || using.busy || using.failed,
    arrival,
  );
  /** An answer can come when Mochila is no longer on the screen. */
  const alive = useRef(true);

  /** Whether `error` is about the session, and so another screen takes the place of this one. */
  const hasEnded = (error: unknown): boolean => {
    if (isApiError(error, 'unauthenticated')) onClosed(error);
    else if (isApiError(error, 'forbidden')) onSomebodyElse();
    else return false;
    return true;
  };

  /** Throws what says nothing about the session. */
  const read = async (get: () => Promise<ItemsResponse>): Promise<void> => {
    try {
      const answer = await get();
      if (!alive.current) return;
      if (answer.memberId !== me.id) return onSomebodyElse();
      onKnown(answer);
    } catch (error) {
      if (alive.current && !hasEnded(error)) throw error;
    }
  };

  const takePets = (answer: MyCarogotchis | CarogotchiResponse): Known => {
    pets.current = keepNewest(pets.current, answer);
    onPets(pets.current);
    return pets.current;
  };

  /** The read of the list, beside it, is what says that the session is over. */
  const refreshPets = async () => {
    try {
      const answer = await refreshMyCarogotchis();
      if (alive.current && answer.memberId === me.id) takePets(answer);
    } catch {
      // What was known stays.
    }
  };

  /** For «Usar», when nothing is known yet. */
  const findPets = async (): Promise<Known | undefined> => {
    try {
      const answer = await refreshMyCarogotchis();
      if (!alive.current) return;
      if (answer.memberId === me.id) return takePets(answer);
      onSomebodyElse();
    } catch (error) {
      if (alive.current && !hasEnded(error)) throw error;
    }
  };

  useEffect(() => {
    alive.current = true;
    onArrived();
    opening.run(() => read(listMyItems));
    refreshPets();
    return () => {
      alive.current = false;
    };
  }, []);
  // A read that fails here changes nothing.
  const refresh = () => {
    read(refreshMyItems).catch(() => {});
  };
  useReturn(() => {
    refresh();
    refreshPets();
  });
  const seenWins = useRef(wins);
  useEffect(() => {
    if (wins === seenWins.current) return;
    seenWins.current = wins;
    refresh();
  }, [wins]);

  const stacks = known && heldOf(known);

  const asked = open?.asked;
  const opened = asked?.held ?? stacks?.find(({ item }) => item.id === open?.itemId);
  const close = () => setOpen(undefined);
  const stopAsking = () => setOpen((now) => now && { itemId: now.itemId });
  useCover(!!opened, asked ? stopAsking : close, onCover);
  useHold(!!asked && using.busy, onHold);
  const isGone = !!open && !opened;
  useEffect(() => {
    // None is left: its sheet does not come back with the next one.
    if (isGone) close();
  }, [isGone]);

  /** An answer closes its own question, and not a sheet opened during «Reintentar». */
  const stopUsing = () => setOpen((now) => (now?.asked ? undefined : now));
  useLayoutEffect(() => {
    if (!using.failed) return;
    // The server may have done it all the same.
    stopUsing();
    refresh();
    refreshPets();
  }, [using.failed]);

  /** «Reintentar» runs the same closure, so it sends the same request and never spends two. */
  const spend = ({ item }: HeldItem, { id }: CarogotchiView) => {
    const action = actionOf(item);
    const request = { commandId: crypto.randomUUID(), action, itemId: item.id };
    using.run(async (signal) => {
      tell();
      let answer: CareResponse;
      try {
        answer = await takeCare(id, request);
      } catch (error) {
        if (signal.aborted || hasEnded(error)) return;
        const text = refusedText(error, action, true);
        if (!text) throw error;
        stopUsing();
        tell({ text });
        refresh();
        refreshPets();
        return;
      }
      const wins = winsOf(answer.granted);
      const egg = eggOf(answer.granted);
      if (egg) onEgg();
      // A win makes whoever has the backpack open read it again. This one may have closed.
      if (wins.length) onWon();
      else rereadItems(me.id, onKnown);
      if (!alive.current) return;
      if (answer.carogotchi.ownerId !== me.id) return onSomebodyElse();
      takePets(answer);
      refreshPets();
      if (signal.aborted) return;
      const said = { text: RESULTS[action], done: true };
      if (egg) {
        // The question and the sheet close first, also a sheet opened during «Reintentar».
        close();
        return onPrize({ egg, said, wins: [...untold(), ...wins] });
      }
      stopUsing();
      tell(said);
      tellWins(wins);
    });
  };

  const retry = () => {
    // «Reintentar» goes away, and what is nearest to it is a message: no place for the focus.
    const place = tile.current?.isConnected ? tile.current : list.current?.querySelector('button');
    (place ?? goHome.current)?.focus();
    using.retry();
  };

  const openSheet = (itemId: string, from: HTMLElement) => {
    tile.current = from;
    tell();
    setOpen({ itemId });
  };

  const failed = !stacks && opening.failed;
  /** Neither seen nor heard behind a sheet, as any other message. */
  const hasFailedToUse = using.failed && settled;

  return (
    <Shell tabs={tabs}>
      <Screen
        title="Mochila"
        before={
          <div class="row">
            <MeButton avatarId={me.avatarId} onClick={onMe} />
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
            <Button variant="primary" worksOffline focusHome control={goHome} onClick={onHome}>
              Ir a Casa
            </Button>
          </div>
        )}
        {!!stacks?.length && (
          <ul ref={list} class="item-grid" aria-label="Mochila">
            {stacks.map(({ item, quantity }) => (
              <li key={item.id}>
                <Button
                  variant="item"
                  worksOffline
                  focusHome
                  onClick={(from) => openSheet(item.id, from)}
                >
                  <span class="visually-hidden">{labelOf({ item, quantity })}</span>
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
        <Notice reveal={hasFailedToUse ? 'failed' : (told?.text ?? false)} withButton>
          {hasFailedToUse ? (
            <FailureToast error={using.error} />
          ) : using.busy && settled ? (
            <p>Un momento…</p>
          ) : (
            told && <Toast key={toldKey} message={told} />
          )}
        </Notice>
        {using.failed && <RetryButton onRetry={retry} />}
      </Screen>
      {/* Before the sheet, so that on leaving both the page is free when the sheet gives the focus
          back to its tile. */}
      {asked && (
        <ConfirmDialog
          question={questionOf(asked.held.item, asked.pet.name ?? '')}
          yes="Usar"
          main="yes"
          busy={using.busy}
          onYes={() => spend(asked.held, asked.pet)}
          onNo={stopAsking}
        />
      )}
      {opened && (
        <ItemSheet
          key={opened.item.id}
          opener={tile.current}
          item={opened.item}
          quantity={opened.quantity}
          hidden={!!asked}
          busy={using.busy}
          pets={() => pets.current}
          readPets={findPets}
          shownOf={(list) => choice.shown(list)}
          onUse={() => tell()}
          onAsk={(pet) => setOpen({ itemId: opened.item.id, asked: { held: opened, pet } })}
          onClan={onClan}
          onClose={close}
        />
      )}
    </Shell>
  );
}
