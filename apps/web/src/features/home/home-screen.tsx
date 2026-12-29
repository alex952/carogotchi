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
import { useEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { MeButton } from '../../app/avatar';
import { Button } from '../../app/button';
import { asksLessMotion } from '../../app/less-motion';
import { FailureToast, Notice, RetryButton, Toast } from '../../app/notice';
import { PixelArt } from '../../app/pixel-art';
import { BADGE_REST, BADGE_SAD, BADGE_SICK, BADGE_SLEEP } from '../../app/provisional-art';
import { Screen } from '../../app/screen';
import { Shell, type Tab } from '../../app/shell';
import { holdTabs } from '../../app/tab-hold';
import type { ToastQueue } from '../../app/toast-queue';
import { useAction } from '../../app/use-action';
import { type OnCover, useCover } from '../../app/use-cover';
import { useReturn } from '../../app/use-return';
import { useSettled } from '../../app/use-settled';
import { useToasts } from '../../app/use-toasts';
import type { Playing } from '../../scene/look';
import { PetScene } from '../../scene/pet-scene';
import { sceneOf } from '../../scene/state';
import { type Played, stepsOf } from '../../scene/use-playing';
import { rereadItems } from '../backpack/backpack-api';
import { heldOf, winsOf } from '../backpack/items';
import { LoadingScreen } from '../entry/loading-screen';
import { CareSheet } from './care-sheet';
import { changedText, HAS_CHANGED, RESULTS, refusalText, refusedText } from './changed-text';
import { EggBadge, WarmthIcon } from './egg-icons';
import { type Known, keepNewest } from './freshness';
import { adopt, evolve, listMyCarogotchis, refreshMyCarogotchis, takeCare } from './home-api';
import { METERS, PetCare } from './pet-care';
import type { PetChoice } from './pet-choice';
import { PetStrip } from './pet-strip';
import { PetsSheet } from './pets-sheet';
import { type RenameRefusal, RenameSheet } from './rename-sheet';

const REFRESH_MS = 60_000;

const BADGES = { sad: BADGE_SAD, sick: BADGE_SICK, sleep: BADGE_SLEEP, rest: BADGE_REST };

type Command = 'adopt' | 'evolve' | CareAction;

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
  /** The server has confirmed that it is an adult. */
  readonly onGrown: (answer: GrantingCarogotchiResponse) => void;
  /** A care has given an item, or a command whose answer comes once Casa has closed. */
  readonly onWon: () => void;
  /** Whether what covers Casa waits for an answer: leaving has to wait too. */
  readonly onHold: (held: boolean) => void;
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
  onHold,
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
  /** What the drawing is playing. A new object each time, so that it starts again. */
  const [playing, setPlaying] = useState<Played>();
  /** Takes the place of what is played, also when there is nothing to play. */
  const play = (action: Playing) => {
    const next: Played = {
      action,
      onEnd: () => setPlaying((now) => (now === next ? undefined : now)),
    };
    setPlaying(stepsOf(action).length ? next : undefined);
  };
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
  /** The choice is kept outside: this renders Casa again. */
  const [, setChosen] = useState<string>();
  useCover(!!renaming || !!choosing, renaming ? stopRenaming : stopChoosing, onCover);
  const settled = useSettled(undefined, !!renaming || !!choosing || !!allOpener);
  const action = useAction({ givesUp: true });
  const isSending = (name: Command) => action.busy && pending === name;
  /** Something takes the place of the message, or covers it. */
  const isAway = !known || !settled || isSending('adopt') || action.failed;
  const { told, toldKey, tell, tellWins } = useToasts(isAway, arrival);
  /** An answer can come when Casa is no longer on the screen. */
  const alive = useRef(true);
  const attempts = useRef(0);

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

  /** Throws what says nothing about the session. */
  const read = async (get: () => Promise<MyCarogotchis>): Promise<void> => {
    try {
      const answer = await get();
      if (alive.current) take(answer);
    } catch (error) {
      if (!alive.current) return;
      if (isApiError(error, 'unauthenticated')) return onClosed(error);
      if (isApiError(error, 'forbidden')) return onSomebodyElse();
      throw error;
    }
  };

  /** A read that fails here changes nothing. */
  const refresh = () => read(refreshMyCarogotchis).catch(() => {});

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

  const latest = useRef(refresh);
  latest.current = refresh;
  useReturn(() => {
    refresh();
    readItems();
  });
  useEffect(() => {
    alive.current = true;
    onArrived();
    open();
    readItems();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') latest.current();
    }, REFRESH_MS);
    return () => {
      alive.current = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (known) onKnown(known);
  }, [known, onKnown]);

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
      if (wins.length) {
        // Also when nobody waits for the answer: it is new in the backpack.
        onWon();
        // Not told once Casa has closed. Mochila, if it is open, reads its list again by itself.
        if (!alive.current) return;
      }
      if (withItem || wins.length) readItems();
      if (signal.aborted) return;
      spending.current = false;
      if (!take(answer) || name === 'adopt') return;
      if (name === 'evolve') return onGrown(answer);
      // «Dormir» and «Arriba» only change the scene (E03-REQ-44).
      if (name === 'sleep' || name === 'wake') setPlaying(undefined);
      else play(name);
      if (name === 'heal' || asksLessMotion()) tell({ text: RESULTS[name], done: true });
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

  const startRenaming = (named: CarogotchiView, opener: HTMLElement) => {
    // Its answer opens another screen, and the sheet would be left over it.
    if (isSending('evolve')) return;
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
    if (action.busy) return;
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
    setPlaying(undefined);
  };

  const choosePet = (id: string) => {
    if (action.busy) return;
    forgetShown();
    choice.choose(id);
    setChosen(id);
  };

  const openAll = (opener: HTMLElement) => {
    if (!action.busy) setAllOpener(opener);
  };

  /** Only if it was the one on the screen does another take its place. */
  const rested = (id: string) => {
    if (id === pet?.id) forgetShown();
  };

  /** Calls nobody, so a «Reintentar» on offer stays. */
  const touchDrawing = () => {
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

  /** Neither seen nor heard behind a sheet. */
  const hasFailed = action.failed && settled;

  return (
    <Shell tabs={tabs}>
      <Screen title="Casa" hideTitle>
        <div class="device-frame">
          <header class="row">
            <MeButton avatarId={me.avatarId} onClick={onMe} />
            {pet && !egg && !pet.resting ? (
              <Button variant="name" onClick={(element) => startRenaming(pet, element)}>
                <span class="title">{pet.name}</span>
              </Button>
            ) : (
              <span class="title">{pet ? (egg ? 'Huevo' : pet.name) : me.displayName}</span>
            )}
          </header>
          {known.carogotchis.length > 1 && (
            <PetStrip
              pets={known.carogotchis.filter(({ resting }) => !resting)}
              shownId={pet?.id}
              onChoose={choosePet}
              onAll={openAll}
            />
          )}
          <PetScene
            carogotchi={pet ?? null}
            playing={pet?.resting ? undefined : playing}
            still={pet?.resting}
            onTouch={pet?.resting ? undefined : touchDrawing}
          >
            {egg && <EggBadge />}
            {scene?.badge && (
              <span class={scene.badge === 'sick' ? 'badge badge-sick' : 'badge'}>
                <PixelArt rows={BADGES[scene.badge]} scale={2} />
              </span>
            )}
          </PetScene>
          {pet && scene && (
            <PetCare
              key={pet.id}
              pet={pet}
              needed={scene.needed}
              sending={action.busy ? pending : undefined}
              onMeter={() => tell()}
              onKey={touchKey}
            >
              {pet.evolveReady && (
                <Button variant="primary" pressed={isSending('evolve')} onClick={() => grow(pet)}>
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
                <Button variant="primary" onClick={() => onHatch(pet)}>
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
          choice={choice}
          onAnswer={take}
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
    </Shell>
  );
}
