import type { Me } from '@caromagotchi/contracts/auth';
import type {
  CareAction,
  CarogotchiResponse,
  CarogotchiView,
  GrantingCarogotchiResponse,
  MyCarogotchis,
} from '@caromagotchi/contracts/carogotchi';
import {
  type ItemAction,
  type ItemsResponse,
  itemActionSchema,
} from '@caromagotchi/contracts/items';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { MeButton } from '../../app/avatar';
import { Button } from '../../app/button';
import { asksLessMotion } from '../../app/less-motion';
import { FailureToast, Notice, RetryButton, Toast } from '../../app/notice';
import { letReload } from '../../app/reload-gate';
import { Screen } from '../../app/screen';
import { Shell, type Tab } from '../../app/shell';
import { holdTabs } from '../../app/tab-hold';
import type { Message, ToastQueue } from '../../app/toast-queue';
import { useAction } from '../../app/use-action';
import { useAlive } from '../../app/use-alive';
import { type OnCover, useCover } from '../../app/use-cover';
import { useRefresh } from '../../app/use-refresh';
import { useReturn } from '../../app/use-return';
import { DOUBLE_TOUCH_MS, useSettled } from '../../app/use-settled';
import { useToasts } from '../../app/use-toasts';
import { useTouchHold } from '../../app/use-touch-hold';
import { PetScene } from '../../scene/pet-scene';
import { sceneOf } from '../../scene/state';
import { usePlayed } from '../../scene/use-playing';
import { rereadItems } from '../backpack/backpack-api';
import { heldOf, winsOf } from '../backpack/items';
import { LoadingScreen } from '../entry/loading-screen';
import { InstallCard, type OnCard } from '../install/install-card';
import { InstallSheet } from '../install/install-sheet';
import { isInstalling, onInstalled, useInstall } from '../install/install-store';
import { installedMessage, notOpenedMessage } from '../install/install-text';
import { CareSheet } from './care-sheet';
import { changedText, HAS_CHANGED, RESULTS, refusalText, refusedText } from './changed-text';
import { EggBadge, WarmthIcon } from './egg-icons';
import { eggOf, type GrantedEgg } from './eggs';
import { type Known, keepClaimed, keepNewest } from './freshness';
import { adopt, evolve, listMyCarogotchis, refreshMyCarogotchis, takeCare } from './home-api';
import { METERS, PetCare } from './pet-care';
import type { PetChoice } from './pet-choice';
import { PetStrip } from './pet-strip';
import { SceneBadge } from './pet-thumb';
import { PetsSheet } from './pets-sheet';
import { type RenameRefusal, RenameSheet } from './rename-sheet';

type Command = 'adopt' | 'evolve' | CareAction;

/** An egg that a care has given, and what the same care had to say, which waits behind it. */
export interface Prize {
  readonly egg: GrantedEgg;
  readonly said?: Message;
  readonly wins: readonly Message[];
}

interface HomeScreenProps {
  readonly me: Me;
  readonly tabs: readonly Tab[];
  /** What was last known of this Member, to show it at once. */
  readonly known: Known | undefined;
  readonly onKnown: (known: Known) => void;
  /** Which of them is on the screen. */
  readonly choice: PetChoice;
  /** The backpack as last read. Without it, a key does its basic care (E04-REQ-61). */
  readonly items: ItemsResponse | undefined;
  /** Whoever keeps it drops an answer with an earlier `serverNow` than the one it has. */
  readonly onItems: (answer: ItemsResponse) => void;
  /** What Casa says as it opens. */
  readonly arrival: ToastQueue | undefined;
  /** `arrival` has been taken: it is not said again. */
  readonly onArrived: () => void;
  /** To «Yo». */
  readonly onMe: () => void;
  /** «¡Va a nacer!» */
  readonly onHatch: (egg: CarogotchiView) => void;
  /** The server has confirmed that it is an adult. `untold` are items won before. */
  readonly onGrown: (answer: GrantingCarogotchiResponse, untold: readonly Message[]) => void;
  /** A care has given an item, or a command whose answer comes once Casa has closed. */
  readonly onWon: () => void;
  /** A command has given an egg, whether or not somebody is waiting for its answer. */
  readonly onEgg: () => void;
  /** How many answers have had an egg: with another one, the list is read again. */
  readonly eggs: number;
  /** «¡Huevo nuevo!», once what the care plays is over. */
  readonly onPrize: (prize: Prize) => void;
  /** Casa opens with «Todos» open, from the prize. */
  readonly startWithAll: boolean;
  /** Casa opens with the focus on its pet, from the prize, «¡Nueva especie!» or «Mientras no estabas». */
  readonly startOnPet: boolean;
  /** What is in Casa takes no touch as it opens, as the bar (`holdTabs`), from «Mientras no estabas». */
  readonly startHeld: boolean;
  /** Those that have been given something, as «Mientras no estabas» has just told. */
  readonly gifted: readonly string[];
  /**
   * The person has come back to the app with Casa on the screen. `isFree` says, also later, whether
   * nothing covers it and nothing waits for an answer.
   */
  readonly onReturn: (isFree: () => boolean) => void;
  /** Whether what covers Casa waits for an answer: leaving has to wait too. */
  readonly onHold: (held: boolean) => void;
  /**
   * How to ask whether the card for installing has been seen, while it is there. Whoever moves between
   * screens knows if the person leaves, and then a card that has been seen does not come again.
   */
  readonly onCard: OnCard;
  /** What back closes before it leaves Casa, while there is something. */
  readonly onCover: OnCover;
  /** The session in this browser is now of another profile. */
  readonly onSomebodyElse: () => void;
  /** The session is over. */
  readonly onClosed: (error: unknown) => void;
}

export function HomeScreen({
  me,
  tabs,
  known: initial,
  onKnown,
  choice,
  items,
  onItems,
  arrival,
  onArrived,
  onMe,
  onHatch,
  onGrown,
  onWon,
  onEgg,
  eggs,
  onPrize,
  startWithAll,
  startOnPet,
  startHeld,
  gifted,
  onReturn,
  onHold,
  onCard,
  onCover,
  onSomebodyElse,
  onClosed,
}: HomeScreenProps) {
  const [known, setKnown] = useState(initial);
  /** The first read, while there is nothing to show. */
  const [opening, setOpening] = useState<{
    attempt: number;
    failed: boolean;
    error?: unknown;
  }>({ attempt: 0, failed: false });
  const [pending, setPending] = useState<Command>();
  const { playing, play, stopPlaying } = usePlayed();
  /** One line for each meter that has just changed. */
  const [announced, setAnnounced] = useState<readonly string[]>([]);
  /** The one whose name is being changed, as it was when the sheet opened, and from where. */
  const [renaming, setRenaming] = useState<{ pet: CarogotchiView; opener: HTMLElement }>();
  const stopRenaming = () => setRenaming(undefined);
  /** The care whose sheet is open, and its key. */
  const [choosing, setChoosing] = useState<{ action: ItemAction; opener: HTMLElement }>();
  const stopChoosing = () => setChoosing(undefined);
  /** «Todos», while it is open: the button that opened it. */
  const [allOpener, setAllOpener] = useState<HTMLElement>();
  const install = useInstall();
  /** The steps of iOS, from the card. */
  const [stepsOpen, setStepsOpen] = useState(false);
  const closeSteps = () => setStepsOpen(false);
  const meButton = useRef<HTMLButtonElement>(null);
  const [isHolding, holdTouches] = useTouchHold();
  const cardSeen = useRef(false);
  /** The choice is kept outside: this renders Casa again. */
  const [, setChosen] = useState<string>();
  /** Given by the last care and not yet shown: until then Casa takes no touch (D-E05-50). */
  const [prize, setPrize] = useState<Prize>();
  const eggsShown = useRef(initial?.pendingEggs);
  const allButton = useRef<HTMLButtonElement>(null);
  const wantsAll = useRef(startWithAll);
  const wantsPet = useRef(startOnPet);
  // After the focus that `Screen` takes, and without scrolling as there. An egg is not a control: the
  // screen keeps it.
  useLayoutEffect(() => {
    if (!known || !wantsPet.current) return;
    wantsPet.current = false;
    document.querySelector<HTMLElement>('button.pet-scene')?.focus({ preventScroll: true });
  });
  /** As it opened: whoever says it forgets it at once. */
  const opensHeld = useRef(startHeld).current;
  const canBeTouched = useSettled(DOUBLE_TOUCH_MS);
  const closeSheet = renaming ? stopRenaming : choosing ? stopChoosing : closeSteps;
  useCover(!!renaming || !!choosing || stepsOpen, closeSheet, onCover);
  const isCovered = !!renaming || !!choosing || !!allOpener || stepsOpen;
  const settled = useSettled(undefined, isCovered);
  const action = useAction({ givesUp: true });
  const isSending = (name: Command) => action.busy && pending === name;
  /** Something takes the place of the message, or covers it. */
  const isAway = !known || !settled || isSending('adopt') || action.failed;
  const { told, toldKey, tell, tellWins, untold } = useToasts(isAway, arrival);
  // In the queue: it waits its turn, and for whatever is over Casa.
  useLayoutEffect(() => onInstalled(() => tellWins([installedMessage()])), []);
  /** An answer can come when Casa is no longer on the screen. */
  const alive = useAlive();
  const attempts = useRef(0);

  const isFree = useRef(false);
  isFree.current = !!known && !isCovered && !action.busy && !prize;
  useReturn(() => onReturn(() => alive.current && isFree.current));
  const isRetrying = useRef(false);
  isRetrying.current = action.failed;
  useLayoutEffect(
    () =>
      letReload(() => ({
        free: isFree.current,
        retrying: isRetrying.current,
        untold: untold().length,
        installing: isInstalling(),
      })),
    [],
  );

  /** False if the answer is of another profile. */
  const take = (answer: MyCarogotchis | CarogotchiResponse): boolean => {
    const whose = 'memberId' in answer ? answer.memberId : answer.carogotchi.ownerId;
    if (whose !== me.id) {
      onSomebodyElse();
      return false;
    }
    setKnown((now) => keepNewest(now, answer));
    return true;
  };

  /** Throws what says nothing about the session. `left` if another screen takes the place. */
  const read = async (get: () => Promise<MyCarogotchis>): Promise<MyCarogotchis | 'left'> => {
    try {
      const answer = await get();
      return alive.current && take(answer) ? answer : 'left';
    } catch (error) {
      if (!alive.current) return 'left';
      if (isApiError(error, 'unauthenticated')) onClosed(error);
      else if (isApiError(error, 'forbidden')) onSomebodyElse();
      else throw error;
      return 'left';
    }
  };

  /** A read that fails here changes nothing. */
  const refresh = () => read(refreshMyCarogotchis).catch(() => undefined);

  const open = async () => {
    attempts.current += 1;
    const attempt = attempts.current;
    setOpening({ attempt, failed: false });
    try {
      await read(listMyCarogotchis);
    } catch (error) {
      // With something to show, this changes nothing on the screen.
      if (attempt === attempts.current) setOpening({ attempt, failed: true, error });
    }
  };

  /** Says which keys open a sheet. The read of the Carogotchis is what keeps the session alive. */
  const readItems = () => rereadItems(me.id, onItems);

  useRefresh(refresh, () => {
    refresh();
    readItems();
  });
  useEffect(() => {
    onArrived();
    open();
    readItems();
  }, []);

  useEffect(() => {
    if (known) onKnown(known);
  }, [known, onKnown]);

  const seenEggs = useRef(eggs);
  useEffect(() => {
    if (eggs === seenEggs.current) return;
    seenEggs.current = eggs;
    refresh();
  }, [eggs]);

  useLayoutEffect(() => {
    if (!known || !wantsAll.current) return;
    wantsAll.current = false;
    if (allButton.current) setAllOpener(allButton.current);
  });

  const pet = known && choice.shown(known.carogotchis);
  const egg = pet?.egg;

  const scene = pet && !egg ? sceneOf(pet) : undefined;

  const seen = useRef(pet);
  useEffect(() => {
    const before = seen.current;
    seen.current = pet;
    // Neither the first load nor the birth is a change of a meter.
    if (!pet || before?.id !== pet.id || !before.egg !== !pet.egg) return;
    const changed = pet.egg
      ? before.egg?.warmth === pet.egg.warmth
        ? []
        : [`Calor, ${pet.egg.warmth} de ${pet.egg.warmthToHatch}`]
      : METERS.filter(({ stat }) => before.meters[stat] !== pet.meters[stat]).map(
          ({ stat, name }) => `${name}, ${pet.meters[stat]} de 5`,
        );
    if (changed.length) setAnnounced(changed);
  }, [pet]);

  /** A care with an item is on its way: nobody knows yet whether it has been spent. */
  const spending = useRef(false);
  useEffect(() => {
    // Given up on, without an answer. What was answered has read the list already.
    if (action.failed && spending.current) readItems();
  }, [action.failed]);

  /** The key of the care last sent, if it was a care. */
  const sentFrom = useRef<HTMLElement | undefined>(undefined);

  /** One per touch: «Reintentar» runs the same closure, so it sends the same request. */
  const command = (
    name: Command,
    send: (signal: AbortSignal) => Promise<GrantingCarogotchiResponse>,
    { withItem = false, key }: { withItem?: boolean; key?: HTMLElement } = {},
  ) =>
    action.run(async (signal) => {
      sentFrom.current = key;
      setPending(name);
      spending.current = withItem;
      tell();
      let answer: GrantingCarogotchiResponse;
      try {
        answer = await send(signal);
      } catch (error) {
        if (withItem) readItems();
        if (signal.aborted) return;
        spending.current = false;
        if (isApiError(error, 'unauthenticated')) return onClosed(error);
        if (isApiError(error, 'forbidden')) return onSomebodyElse();
        const cared = name === 'adopt' || name === 'evolve' ? undefined : name;
        const text = refusedText(error, cared, withItem);
        if (!text) throw error;
        if (!isApiError(error, 'daily_limit_reached')) await refresh();
        if (!signal.aborted) tell({ text });
        return;
      }
      const wins = winsOf(answer.granted);
      const egg = eggOf(answer.granted);
      // Also when nobody waits for the answer: it waits behind «Todos» (D-E05-29).
      if (egg) onEgg();
      if (wins.length) onWon();
      // Not told once Casa has closed. Mochila, if it is open, reads its list again by itself.
      if ((wins.length || egg) && !alive.current) return;
      if (withItem || wins.length) readItems();
      if (signal.aborted) return;
      spending.current = false;
      if (!take(answer) || name === 'adopt') return;
      if (name === 'evolve') return onGrown(answer, untold());
      // «Dormir» and «Arriba» only change the scene (E03-REQ-44).
      if (name === 'sleep' || name === 'wake') stopPlaying();
      else play(name);
      const said =
        name === 'heal' || asksLessMotion() ? { text: RESULTS[name], done: true } : undefined;
      // Nothing is said over the prize: it is said where the prize goes back to (D-E05-49).
      if (egg) return setPrize({ egg, said, wins });
      if (said) tell(said);
      if (wins.length) tellWins(wins);
    });

  const adoptEgg = () => {
    const commandId = crypto.randomUUID();
    command('adopt', (signal) => adopt({ commandId, memberId: me.id }, signal));
  };

  const grow = ({ id }: CarogotchiView) => {
    const commandId = crypto.randomUUID();
    command('evolve', () => evolve(id, { commandId }));
  };

  // With less motion there is nothing to wait for. With «Cambiar nombre» open, it waits for it.
  const isPrizeDue = !!prize && !renaming && (!playing || !!pet?.resting || asksLessMotion());
  useEffect(() => {
    // What an earlier care won and was still to be told waits behind the prize too.
    if (prize && isPrizeDue) onPrize({ ...prize, wins: [...untold(), ...prize.wins] });
  }, [isPrizeDue]);

  const startRenaming = (named: CarogotchiView, opener: HTMLElement) => {
    // Its answer opens another screen, and the sheet would be left over it.
    if (isSending('evolve') || prize) return;
    tell();
    setRenaming({ pet: named, opener });
  };

  const renamed = (answer: CarogotchiResponse) => {
    holdTabs();
    stopRenaming();
    if (!take(answer)) return;
    action.dismiss();
    tell({ text: 'Guardado', done: true });
  };

  const refuseName = async ({ error }: RenameRefusal) => {
    if (isApiError(error, 'unauthenticated')) return onClosed(error);
    // Nobody needs a recent PIN for their own.
    if (isApiError(error, 'forbidden', 'pin_required')) return onSomebodyElse();
    holdTabs();
    stopRenaming();
    await refresh();
    if (alive.current) tell({ text: changedText(error) });
  };

  /** Without `itemId`, the basic care. If it cannot be done now, it only says why. */
  const care = (name: CareAction, key: HTMLElement, itemId?: string) => {
    const can = pet?.actions?.[name];
    if (!pet || can !== 'ok') {
      action.dismiss();
      return tell({ text: refusalText(name, can) ?? HAS_CHANGED });
    }
    const { id } = pet;
    const request = { commandId: crypto.randomUUID(), action: name, itemId };
    command(name, () => takeCare(id, request), { withItem: !!itemId, key });
  };

  const touchKey = (name: CareAction, key: HTMLElement) => {
    // While a command is on its way no key does anything, not even say its text.
    if (action.busy || prize) return;
    const { data: spends } = itemActionSchema.safeParse(name);
    if (!spends || pet?.actions?.[name] !== 'ok' || !heldOf(items, spends).length) {
      return care(name, key);
    }
    // A «Reintentar» on offer stays until something is chosen.
    tell();
    setChoosing({ action: spends, opener: key });
  };

  const choose = (name: ItemAction, key: HTMLElement, itemId?: string) => {
    holdTabs();
    stopChoosing();
    care(name, key, itemId);
  };

  const retry = () => {
    // «Reintentar» goes away, and the nearest place for the focus would be another key.
    sentFrom.current?.focus();
    action.retry();
  };

  /** What was said and what was on offer were about the one that leaves the screen. */
  const forgetShown = () => {
    action.dismiss();
    tell();
    setAnnounced([]);
    stopPlaying();
  };

  const choosePet = (id: string) => {
    if (action.busy || prize) return;
    forgetShown();
    choice.choose(id);
    setChosen(id);
  };

  const openAll = (opener: HTMLElement) => {
    if (!action.busy && !prize) setAllOpener(opener);
  };

  /** The card goes, and the page gets shorter under the finger. */
  const answerCard = () => {
    holdTouches();
    meButton.current?.focus({ preventScroll: true });
    install.markCardSeen();
  };

  /** The same as the row of «Yo». */
  const seeHow = async () => {
    if (action.busy || prize) return;
    answerCard();
    if (install.mode === 'ios') return setStepsOpen(true);
    const outcome = await install.install();
    if (outcome === 'failed' && alive.current) tell(notOpenedMessage());
  };

  /** The new egg does not take the place of the one on the screen (ruling 2 of 5.1). */
  const claimed = (grantId: string, answer: CarogotchiResponse): boolean => {
    if (answer.carogotchi.ownerId !== me.id) {
      onSomebodyElse();
      return false;
    }
    setKnown((now) => keepClaimed(now, grantId, answer));
    return true;
  };

  /** Only if it was the one on the screen does another take its place. */
  const rested = (id: string) => {
    if (id === pet?.id) forgetShown();
  };

  /** Calls nobody, so a «Reintentar» on offer stays. */
  const touchDrawing = () => {
    // It would take the place of what the prize waits for.
    if (prize) return;
    tell();
    play('touch');
  };

  if (!known) {
    return (
      <LoadingScreen
        key={opening.attempt}
        failed={opening.failed}
        error={opening.error}
        onRetry={open}
      />
    );
  }

  // The prize is what tells of its egg: until it opens, Casa shows those of before (D-E05-56).
  if (!prize) eggsShown.current = known.pendingEggs;
  const waitingEggs = eggsShown.current ?? [];
  const hasEggs = waitingEggs.length > 0;
  /** Neither seen nor heard behind a sheet. */
  const hasFailed = action.failed && settled;

  return (
    <Shell tabs={tabs}>
      <Screen title="Casa" hideTitle holdsWithTabs={(opensHeld && !canBeTouched) || isHolding}>
        <div class="device-frame">
          <header class="row">
            <MeButton avatarId={me.avatarId} control={meButton} onClick={onMe} />
            {pet && !egg && !pet.resting ? (
              <Button variant="name" onClick={(element) => startRenaming(pet, element)}>
                <span class="title">{pet.name}</span>
              </Button>
            ) : (
              <span class="title">{pet ? (egg ? 'Huevo' : pet.name) : me.displayName}</span>
            )}
          </header>
          {(known.carogotchis.length > 1 || hasEggs) && (
            <PetStrip
              pets={known.carogotchis.filter(({ resting }) => !resting)}
              shownId={pet?.id}
              onChoose={choosePet}
              onAll={openAll}
              news={hasEggs}
              allButton={allButton}
            />
          )}
          <PetScene
            carogotchi={pet ?? null}
            playing={pet?.resting ? undefined : playing}
            still={pet?.resting}
            gifted={!!pet && gifted.includes(pet.id)}
            onTouch={pet?.resting ? undefined : touchDrawing}
          >
            {egg && <EggBadge />}
            {scene?.badge && <SceneBadge badge={scene.badge} />}
          </PetScene>
          {pet && scene && (
            <PetCare
              key={pet.id}
              pet={pet}
              needed={scene.needed}
              sending={action.busy ? pending : undefined}
              held={!!prize}
              onMeter={() => tell()}
              onKey={touchKey}
            >
              {pet.evolveReady && (
                <Button
                  variant="primary"
                  pressed={isSending('evolve')}
                  onClick={() => {
                    if (!prize) grow(pet);
                  }}
                >
                  ¡Está creciendo!
                </Button>
              )}
            </PetCare>
          )}
          {!pet && known.canAdopt && (
            <Button variant="primary" pressed={isSending('adopt')} onClick={adoptEgg}>
              Adoptar mi huevo
            </Button>
          )}
          {pet && egg && (
            <>
              <div class="card heat-meter">
                <span class="heat-name" aria-hidden="true">
                  <WarmthIcon scale={1} />
                  Calor
                </span>
                {/* biome-ignore lint/a11y/useSemanticElements: `meter` cannot be drawn in segments. */}
                <div
                  class="heat-segments"
                  role="meter"
                  aria-label="Calor"
                  aria-valuemin={0}
                  aria-valuemax={egg.warmthToHatch}
                  aria-valuenow={egg.warmth}
                  aria-valuetext={`${egg.warmth} de ${egg.warmthToHatch}`}
                >
                  {Array.from({ length: egg.warmthToHatch }, (_, index) => (
                    <span
                      key={index}
                      class={index < egg.warmth ? 'heat-segment heat-segment-on' : 'heat-segment'}
                    />
                  ))}
                </div>
              </div>
              {pet.hatchReady && (
                <Button
                  variant="primary"
                  onClick={() => {
                    if (!prize) onHatch(pet);
                  }}
                >
                  ¡Va a nacer!
                </Button>
              )}
              <div class="keys">
                <Button
                  variant="action"
                  focusHome
                  pressed={isSending('warm')}
                  unavailable={pet.actions?.warm !== 'ok'}
                  onClick={(key) => touchKey('warm', key)}
                >
                  <WarmthIcon scale={2} />
                  Calor
                </Button>
              </div>
            </>
          )}
        </div>
        <div class="visually-hidden" aria-live="polite">
          {announced.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <Notice reveal={hasFailed ? 'failed' : (told?.text ?? false)} withButton>
          {isSending('adopt') ? (
            <p>Un momento…</p>
          ) : hasFailed ? (
            <FailureToast error={action.error} />
          ) : (
            told && <Toast key={toldKey} message={told} />
          )}
        </Notice>
        {action.failed && <RetryButton onRetry={retry} />}
        {install.cardDue && (
          <InstallCard
            covered={isCovered}
            seen={cardSeen}
            onCard={onCard}
            onSeeHow={seeHow}
            onNotNow={answerCard}
          />
        )}
      </Screen>
      {renaming && (
        <RenameSheet
          opener={renaming.opener}
          memberId={me.id}
          pet={renaming.pet}
          onHold={onHold}
          onClose={stopRenaming}
          onRenamed={renamed}
          onRefused={refuseName}
        />
      )}
      {allOpener && (
        <PetsSheet
          opener={allOpener}
          pets={known.carogotchis}
          homeMax={known.homeMax ?? 0}
          eggs={waitingEggs}
          choice={choice}
          onAnswer={take}
          onClaimed={claimed}
          onReread={refresh}
          onRested={rested}
          onHold={onHold}
          onCover={onCover}
          onClose={() => setAllOpener(undefined)}
          onSomebodyElse={onSomebodyElse}
          onClosed={onClosed}
        />
      )}
      {choosing && (
        <CareSheet
          opener={choosing.opener}
          action={choosing.action}
          held={heldOf(items, choosing.action)}
          onChoose={(itemId) => choose(choosing.action, choosing.opener, itemId)}
          onClose={stopChoosing}
        />
      )}
      {stepsOpen && (
        <InstallSheet
          opener={meButton.current}
          onUnderstood={() => {
            holdTouches();
            closeSteps();
          }}
          onClose={closeSteps}
        />
      )}
    </Shell>
  );
}
