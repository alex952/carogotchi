import type { Item } from '@caromagotchi/content/items-schema';
import type { CarogotchiPage } from '@caromagotchi/contracts/clan-view';
import type {
  EmoteId,
  EmoteResponse,
  GiftResponse,
  HelpKind,
  HelpResponse,
} from '@caromagotchi/contracts/interactions';
import type { ItemsResponse } from '@caromagotchi/contracts/items';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Avatar } from '../../app/avatar';
import { Button } from '../../app/button';
import { ConfirmDialog } from '../../app/confirm-dialog';
import { Icon } from '../../app/icon';
import { FailureToast, Notice, RetryButton, Toast } from '../../app/notice';
import { Screen } from '../../app/screen';
import { Shell, type Tab } from '../../app/shell';
import { holdTabs } from '../../app/tab-hold';
import { type Message, TOAST_MS } from '../../app/toast-queue';
import { useAction } from '../../app/use-action';
import { useAlive } from '../../app/use-alive';
import { type OnCover, useCover } from '../../app/use-cover';
import { useExpiry } from '../../app/use-expiry';
import { useHold } from '../../app/use-hold';
import { useRefresh } from '../../app/use-refresh';
import type { Playing } from '../../scene/look';
import { PetScene } from '../../scene/pet-scene';
import { sceneOf } from '../../scene/state';
import { type Played, stepsOf } from '../../scene/use-playing';
import { rereadItems } from '../backpack/backpack-api';
import { giftQuestionOf } from '../backpack/items';
import { HAS_CHANGED, refusalReason } from '../home/changed-text';
import { EggBadge } from '../home/egg-icons';
import { SceneBadge } from '../home/pet-thumb';
import { EmoteSheet } from './emote-sheet';
import { GiftSheet } from './gift-sheet';
import { GIFT_SENT, giftRefusal } from './gift-text';
import { HelpButtons } from './help-buttons';
import { ALREADY_CURED, COME_BACK_TOMORROW, cured, HELPED, helpRefusal } from './help-text';
import { LimitRow } from './limit-row';
import { SendButtons, type SendKind } from './send-buttons';
import { readPage, refreshPage, sendEmote, sendGift, sendHelp, sendVisit } from './visit-api';

const PLAYED: Record<HelpKind, Playing> = { feed: 'feed', clean: 'clean', cheer: 'play' };
/** A toy does nothing to the one that is visited: only its box is seen. */
const GIFT_PLAYED: Record<Item['kind'], Playing> = { food: 'feed', medicine: 'heal', toy: 'gift' };

/** Which of the five sent what waits for its answer. */
type Sender = HelpKind | SendKind;

/** A gift that is being asked about, as it was chosen: a refresh does not change it. */
interface Asked {
  readonly item: Item;
  readonly name: string;
}

type Open = { readonly sheet: 'gift'; readonly asked?: Asked } | { readonly sheet: 'emote' };

/** What is said, and what takes its place a moment later. */
interface Told {
  readonly message: Message;
  readonly then?: Message;
}

/** How a refusal of the server is said, and whether the visit is read again before. */
interface Refusal {
  readonly reread: boolean;
  /** `fresh` is what has been read again, if it could be. */
  readonly text: (fresh?: CarogotchiPage) => string;
}

interface Delivery<Answer> {
  readonly from: Sender;
  readonly post: () => Promise<Answer>;
  readonly accepted: (answer: Answer) => void;
  /** Nothing if the same request is worth another try. */
  readonly refused: (error: unknown) => Refusal | undefined;
}

/** A retired item or Emote: the same request would get the same answer (D-E06-79). */
const NO_LONGER: Refusal = { reread: false, text: () => HAS_CHANGED };

interface VisitScreenProps {
  /** Who is here. */
  readonly memberId: string;
  /** The Carogotchi that is visited. */
  readonly id: string;
  readonly tabs: readonly Tab[];
  /** The backpack of who visits, as last known. */
  readonly items: ItemsResponse | undefined;
  readonly onItems: (answer: ItemsResponse) => void;
  /** Whether a gift waits for its answer over the screen: leaving has to wait too. */
  readonly onHold: (held: boolean) => void;
  /** What back closes before it leaves the visit: a sheet or its question. */
  readonly onCover: OnCover;
  /** «Atrás». */
  readonly onBack: () => void;
  /** It is not there any more. */
  readonly onGone: () => void;
  /** The session in this browser is now of another profile. */
  readonly onSomebodyElse: () => void;
  /** The session is over. */
  readonly onClosed: (error: unknown) => void;
}

/** As the rule of Casa: a lower `version` or, with the same one, a lower `serverNow` is dropped. */
const isOlder = (
  answer: Pick<CarogotchiPage, 'carogotchi' | 'serverNow'>,
  than: CarogotchiPage,
): boolean =>
  answer.carogotchi.version < than.carogotchi.version ||
  (answer.carogotchi.version === than.carogotchi.version && answer.serverNow < than.serverNow);

/** Resolves when nobody waits for the action any more. */
const givenUp = (signal: AbortSignal): Promise<undefined> =>
  new Promise((resolve) => signal.addEventListener('abort', () => resolve(undefined)));

/** «Visita»: the Carogotchi of another, to look at, to help and to send it something. */
export function VisitScreen({
  memberId,
  id,
  tabs,
  items,
  onItems,
  onHold,
  onCover,
  onBack,
  onGone,
  onSomebodyElse,
  onClosed,
}: VisitScreenProps) {
  const opening = useAction();
  const [page, setPage] = useState<CarogotchiPage>();
  /** The same page before it is rendered, for the answers to be compared with. */
  const latest = useRef<CarogotchiPage | undefined>(undefined);
  /** What the drawing is playing: what the server has accepted, or the jump of a touch. */
  const [playing, setPlaying] = useState<Played>();
  /** The five send one at a time, and share «Reintentar» (D-E06-72). */
  const acting = useAction({ givesUp: true });
  /** Who sent last. */
  const [sent, setSent] = useState<Sender>();
  /** The button that what is said is about, and that «Reintentar» gives the focus back to. */
  const sentFrom = useRef<HTMLButtonElement | undefined>(undefined);
  /** What was said of the last one, sent or not. It stays until the next action, as in Casa. */
  const [told, setTold] = useState<Told>();
  const [open, setOpen] = useState<Open>();
  /** The button whose sheet was opened last. */
  const opener = useRef<HTMLButtonElement | null>(null);
  /** The gift that has no answer yet and has not been given up. */
  const giftWaiting = useRef<object | undefined>(undefined);
  /** A refresh has said that it is not there, while a gift waits (D-E06-25). */
  const goneMeanwhile = useRef(false);
  const back = useRef<HTMLButtonElement>(null);
  /** An answer can come when the visit is no longer on the screen. */
  const alive = useAlive();

  const gone = () => {
    // Two answers on their way would leave twice.
    alive.current = false;
    onGone();
  };

  /** False if the screen already shows something newer, and then it changes nothing. */
  const show = (next: CarogotchiPage): boolean => {
    if (latest.current && isOlder(next, latest.current)) return false;
    latest.current = next;
    setPage(next);
    return true;
  };

  /**
   * Gives what it has read, unless another screen takes the place. Throws what says nothing about the
   * session or about whether it is there.
   */
  const read = async (
    get: (id: string) => Promise<CarogotchiPage>,
  ): Promise<CarogotchiPage | undefined> => {
    try {
      const answer = await get(id);
      if (!alive.current) return;
      if (answer.memberId !== memberId) {
        onSomebodyElse();
        return;
      }
      show(answer);
      return answer;
    } catch (error) {
      if (!alive.current) return;
      if (isApiError(error, 'unauthenticated')) onClosed(error);
      else if (isApiError(error, 'forbidden')) onSomebodyElse();
      else if (isApiError(error, 'not_found')) {
        if (giftWaiting.current) goneMeanwhile.current = true;
        else gone();
      } else throw error;
    }
  };

  // After the focus that `Screen` takes.
  useLayoutEffect(() => back.current?.focus({ preventScroll: true }), []);

  useEffect(() => {
    opening.run(async () => {
      await read(readPage);
    });
    // If it cannot be written down nothing happens: the read is the one that acts (UXQ-100).
    sendVisit(id).catch(() => {});
  }, []);

  /** It may have been done, whatever has come of it (D-E06-78). */
  const readItemsAgain = () => rereadItems(memberId, onItems);

  // As soon as the buttons take a touch again, also after 10 s without an answer (D-E06-61).
  useLayoutEffect(() => {
    if (!acting.failed) return;
    holdTabs();
    // A gift that fails closes its question and its sheet (D-E06-75).
    setOpen(undefined);
    // Still waited for: it has been given up, and no answer has had it read.
    if (giftWaiting.current) {
      giftWaiting.current = undefined;
      readItemsAgain();
    }
    if (goneMeanwhile.current) gone();
  }, [acting.failed]);

  // «Regalo enviado» and then, to stay, that it is healed (D-E06-76). A sheet stops the time.
  useExpiry(
    told?.then ? told : undefined,
    () => setTold((now) => (now?.then ? { message: now.then } : now)),
    TOAST_MS,
    !!open,
  );

  // What is said pushes «Regalo» and «Emote» down. After `Notice` has brought it into view, the button
  // that it is about comes too, so the page scrolls by as much and the button does not move (R128).
  useLayoutEffect(() => {
    if (!told && !acting.failed) return;
    sentFrom.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, [told, acting.failed]);

  // A read that fails here changes nothing.
  useRefresh(() => {
    read(refreshPage).catch(() => {});
  });

  /** Takes the place of what is played, also when there is nothing to play. */
  const play = (action: Playing) => {
    const next: Played = {
      action,
      onEnd: () => setPlaying((now) => (now === next ? undefined : now)),
    };
    setPlaying(stepsOf(action).length ? next : undefined);
  };

  /** In the place of what was said, also of what was to come after it. */
  const say = (message?: Message, then?: Message) => setTold(message && { message, then });

  /** Calls nobody, so a «Reintentar» on offer stays. */
  const touch = () => {
    say();
    play('touch');
  };

  /** One per touch: «Reintentar» runs the same closure, so it sends the same request. */
  const deliver = <Answer,>({ from, post, accepted, refused }: Delivery<Answer>) =>
    acting.run(async (signal) => {
      setSent(from);
      say();
      /** The sheet and the question close first, and then it is said on the page. */
      const answered = () => {
        holdTabs();
        setOpen(undefined);
      };
      let answer: Answer;
      try {
        answer = await post();
      } catch (error) {
        if (!alive.current || signal.aborted) return;
        answered();
        if (isApiError(error, 'unauthenticated')) return onClosed(error);
        if (isApiError(error, 'forbidden')) return onSomebodyElse();
        if (isApiError(error, 'not_found') || goneMeanwhile.current) return gone();
        const refusal = isApiError(error, 'daily_limit_reached')
          ? { reread: true, text: () => COME_BACK_TOMORROW }
          : refused(error);
        if (!refusal) throw error;
        if (!refusal.reread) return say({ text: refusal.text() });
        // What has been refused is read again and then said, also if the read fails or never ends.
        const fresh = await Promise.race([read(readPage).catch(() => undefined), givenUp(signal)]);
        if (!alive.current) return;
        holdTabs();
        // The server has refused: there is nothing to try again.
        if (signal.aborted) acting.dismiss();
        say({ text: refusal.text(fresh) });
        return;
      }
      // It can come when the visit is closed, or after it has been given up.
      if (!alive.current || signal.aborted) return;
      answered();
      if (goneMeanwhile.current) return gone();
      accepted(answer);
    });

  const helped = (kind: HelpKind, name: string, answer: HelpResponse) => {
    const { serverNow, carogotchi, interactions, transitions } = answer;
    const now = latest.current;
    const isShown = !!now && show({ ...now, serverNow, carogotchi, interactions });
    // Only the help that heals says so, and it says nothing else (D-E06-55).
    const heals = transitions.some(
      (one) => one.type === 'carogotchi.recovered' && one.by === 'help',
    );
    // One that is older than the screen is only told (D-E06-62).
    if (isShown) play(heals ? 'heal' : PLAYED[kind]);
    say({ text: heals ? cured(name) : HELPED[kind](name), done: true });
  };

  const given = ({ item, name }: Asked, answer: GiftResponse) => {
    const { serverNow, carogotchi, interactions, transitions } = answer;
    const now = latest.current;
    const isShown = !!now && show({ ...now, serverNow, carogotchi, interactions });
    if (isShown) play(GIFT_PLAYED[item.kind]);
    const heals = transitions.some(
      (one) => one.type === 'carogotchi.recovered' && one.by === 'gift',
    );
    say({ text: GIFT_SENT, done: true }, heals ? { text: cured(name), done: true } : undefined);
  };

  /** An Emote brings no Carogotchi: only the uses. */
  const emoted = ({ serverNow, interactions }: EmoteResponse) => {
    const now = latest.current;
    if (now) show({ ...now, serverNow, interactions });
    say({ text: 'Emote enviado', done: true });
  };

  /** Why nothing is sent. As in Casa, a «Reintentar» on offer goes away with it (D-E06-59). */
  const refuse = (text: string, button: HTMLButtonElement) => {
    sentFrom.current = button;
    acting.dismiss();
    say({ text });
  };

  const help = (kind: HelpKind, button: HTMLButtonElement) => {
    // While something is on its way no button does anything, not even say its reason.
    if (acting.busy || !page) return;
    const uses = page.interactions?.help;
    if (!uses) return;
    // With nothing left, that is what is said, whatever else stands in the way.
    if (uses.used >= uses.max) return refuse(COME_BACK_TOMORROW, button);
    const reason = uses.kinds[kind];
    if (reason !== 'ok') return refuse(helpRefusal(kind, reason), button);
    sentFrom.current = button;
    const request = { commandId: crypto.randomUUID(), memberId, kind };
    const name = page.carogotchi.name ?? '';
    const wasSick = page.carogotchi.wellbeing === 'sick';
    deliver({
      from: kind,
      post: () => sendHelp(id, request),
      accepted: (answer) => helped(kind, name, answer),
      refused: (error) =>
        isApiError(error, 'state_changed')
          ? {
              reread: true,
              text: (fresh) =>
                wasSick && fresh && fresh.carogotchi.wellbeing !== 'sick'
                  ? ALREADY_CURED
                  : helpRefusal(kind, refusalReason(error)),
            }
          : undefined,
    });
  };

  /** «Regalo» and «Emote» open their sheet, which sends nothing yet. */
  const openSheet = (kind: SendKind, button: HTMLButtonElement) => {
    if (acting.busy) return;
    const uses = page?.interactions?.[kind];
    if (!uses) return;
    if (uses.used >= uses.max) return refuse(COME_BACK_TOMORROW, button);
    opener.current = button;
    // What was said goes away, unless it is healed and that is still to be said (D-E06-89). A
    // «Reintentar» on offer stays.
    if (!told?.then) say();
    setOpen({ sheet: kind });
  };

  const give = (asked: Asked) => {
    sentFrom.current = opener.current ?? undefined;
    const request = { commandId: crypto.randomUUID(), memberId, itemId: asked.item.id };
    const wasSick = latest.current?.carogotchi.wellbeing === 'sick';
    deliver({
      from: 'gift',
      post: async () => {
        const waiting = {};
        giftWaiting.current = waiting;
        try {
          return await sendGift(id, request);
        } finally {
          if (giftWaiting.current === waiting) giftWaiting.current = undefined;
          // Also when nobody waits for it, and with the visit closed.
          readItemsAgain();
        }
      },
      accepted: (answer) => given(asked, answer),
      refused: (error) => {
        if (isApiError(error, 'validation_failed')) return NO_LONGER;
        if (!isApiError(error, 'state_changed')) return undefined;
        const reason = refusalReason(error);
        // Nothing has changed of the one that is visited.
        return { reread: reason !== 'no_item', text: () => giftRefusal(reason, wasSick) };
      },
    });
  };

  const emote = (emoteId: EmoteId) => {
    sentFrom.current = opener.current ?? undefined;
    const request = { commandId: crypto.randomUUID(), memberId, emoteId };
    // The sheet closes with the touch (D-E06-74), and its second one could fall on the bar.
    holdTabs();
    setOpen(undefined);
    deliver({
      from: 'emote',
      post: () => sendEmote(id, request),
      accepted: emoted,
      refused: (error) => {
        if (isApiError(error, 'validation_failed')) return NO_LONGER;
        return isApiError(error, 'state_changed')
          ? { reread: true, text: () => HAS_CHANGED }
          : undefined;
      },
    });
  };

  const retry = () => {
    // «Reintentar» goes away: the focus stays with what it sends.
    sentFrom.current?.focus();
    acting.retry();
  };

  const asked = open?.sheet === 'gift' ? open.asked : undefined;
  const close = () => setOpen(undefined);
  const stopAsking = () => setOpen({ sheet: 'gift' });
  useCover(!!open, asked ? stopAsking : close, onCover);
  useHold(!!asked && acting.busy, onHold);

  const failed = !page && opening.failed;
  const pet = page?.carogotchi;
  const isEgg = pet?.stage === 'egg';
  const badge = pet && !isEgg ? sceneOf(pet).badge : undefined;
  const uses = page?.interactions;
  const sending = acting.busy ? sent : undefined;

  return (
    <Shell tabs={tabs}>
      <Screen
        title={pet ? (isEgg ? 'Huevo' : (pet.name ?? '')) : 'Visita'}
        hideTitle={!pet}
        frame={(title) => (
          <div class="device-frame">
            <header class="row">
              <Button control={back} worksOffline focusHome onClick={onBack}>
                <Icon name="back" />
                Atrás
              </Button>
              {page && <Avatar id={page.owner.avatarId} />}
              <div class="visit-words">
                {title}
                {page && <p>{`de ${page.owner.displayName} – ${page.owner.family.name}`}</p>}
              </div>
            </header>
            {pet ? (
              <PetScene
                carogotchi={pet}
                owner={page.owner.displayName}
                playing={playing}
                onTouch={touch}
              >
                {isEgg && <EggBadge />}
                {badge && <SceneBadge badge={badge} />}
              </PetScene>
            ) : (
              !failed && <div class="skeleton visit-pet-box" aria-hidden="true" />
            )}
          </div>
        )}
      >
        <Notice compact reveal={failed && 'failed'}>
          {failed ? (
            <FailureToast error={opening.error} />
          ) : (
            !page && <p class="visually-hidden">Un momento…</p>
          )}
        </Notice>
        {!page && (opening.failed || opening.slow) && <RetryButton onRetry={opening.retry} />}
        {!page && !failed && (
          <div class="stack" aria-hidden="true">
            <div class="skeleton limit-box" />
            <div class="skeleton limit-box" />
            <div class="skeleton limit-box" />
          </div>
        )}
        {uses && (
          <>
            {!isEgg && (
              <>
                <h2 class="title">Ayudar</h2>
                <LimitRow word="Ayudas de hoy" {...uses.help} />
                <HelpButtons
                  uses={uses.help}
                  sending={sending === 'gift' || sending === 'emote' ? undefined : sending}
                  onHelp={help}
                />
              </>
            )}
            {/* Under the buttons, so that nothing that it says moves them. It stays for an egg. */}
            <Notice
              compact
              reveal={acting.failed ? 'failed' : (told?.message.text ?? false)}
              withButton
            >
              {acting.failed ? (
                <FailureToast error={acting.error} />
              ) : (
                told && <Toast message={told.message} />
              )}
            </Notice>
            {acting.failed && <RetryButton onRetry={retry} />}
            <SendButtons
              uses={uses}
              isEgg={isEgg}
              sending={sending === 'gift' || sending === 'emote' ? sending : undefined}
              onSend={openSheet}
            />
          </>
        )}
      </Screen>
      {/* Before the sheet, so that on leaving both the page is free when the sheet gives the focus
          back to «Regalo». */}
      {asked && (
        <ConfirmDialog
          question={giftQuestionOf(asked.item, asked.name)}
          yes="Regalar"
          main="yes"
          holdsOnClose={false}
          busy={acting.busy}
          onYes={() => give(asked)}
          onNo={stopAsking}
        />
      )}
      {open?.sheet === 'gift' && pet && (
        <GiftSheet
          opener={opener.current}
          memberId={memberId}
          pet={pet}
          feeding={uses?.help.kinds.feed}
          items={items}
          onItems={onItems}
          asking={!!asked}
          waiting={!!asked && acting.busy}
          onAsk={(item) => setOpen({ sheet: 'gift', asked: { item, name: pet.name ?? '' } })}
          onClose={close}
          onSomebodyElse={onSomebodyElse}
          onClosed={onClosed}
        />
      )}
      {open?.sheet === 'emote' && (
        <EmoteSheet opener={opener.current} onSend={emote} onClose={close} />
      )}
    </Shell>
  );
}
