import type { Me } from '@caromagotchi/contracts/auth';
import type {
  CareAction,
  CarogotchiResponse,
  CarogotchiView,
  GrantingCarogotchiResponse,
  MyCarogotchis,
} from '@caromagotchi/contracts/carogotchi';
import type { ItemsResponse } from '@caromagotchi/contracts/items';
import { useEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Avatar } from '../../app/avatar';
import { Button } from '../../app/button';
import { asksLessMotion } from '../../app/less-motion';
import { DAILY_LIMIT, FailureToast, Notice, RetryButton } from '../../app/notice';
import { PixelArt } from '../../app/pixel-art';
import { BADGE_SAD, BADGE_SICK, BADGE_SLEEP } from '../../app/provisional-art';
import { Screen } from '../../app/screen';
import { Shell, type Tab } from '../../app/shell';
import {
  type Message,
  NOTHING_TO_SAY,
  next,
  passes,
  say,
  shown,
  TOAST_MS,
  type ToastQueue,
  win,
} from '../../app/toast-queue';
import { useAction } from '../../app/use-action';
import { useCover } from '../../app/use-cover';
import { useExpiry } from '../../app/use-expiry';
import { useReturn } from '../../app/use-return';
import { useSettled } from '../../app/use-settled';
import type { Playing } from '../../scene/look';
import { PetScene } from '../../scene/pet-scene';
import { sceneOf } from '../../scene/state';
import { type Played, stepsOf } from '../../scene/use-playing';
import { winsOf } from '../backpack/items';
import { LoadingScreen } from '../entry/loading-screen';
import { changedText, HAS_CHANGED, refusalText } from './changed-text';
import { EggBadge, WarmthIcon } from './egg-icons';
import { type Known, keepNewest } from './freshness';
import { adopt, evolve, listMyCarogotchis, refreshMyCarogotchis, takeCare } from './home-api';
import { METERS, PetCare } from './pet-care';
import { type RenameRefusal, RenameSheet } from './rename-sheet';

const REFRESH_MS = 60_000;

const BADGES = { sad: BADGE_SAD, sick: BADGE_SICK, sleep: BADGE_SLEEP };

/** What is said of an accepted care when nothing moves. «Curar» always says its own. */
const RESULTS: Partial<Record<CareAction, string>> = {
  feed: 'Ha comido',
  clean: 'Está limpio',
  play: 'Ha jugado',
  sleep: 'A dormir',
  wake: '¡Arriba!',
  warm: 'Más calentito',
};

type Command = 'adopt' | 'evolve' | CareAction;

interface HomeScreenProps {
  readonly me: Me;
  readonly tabs: readonly Tab[];
  /** What was last known of this Member, to show it at once. */
  readonly known: Known | undefined;
  readonly onKnown: (known: Known) => void;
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
  readonly onCover: (close: (() => void) | undefined) => void;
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
  const [queue, setQueue] = useState(arrival ?? NOTHING_TO_SAY);
  /** In the place of what was said; without a message, that goes away. No item won does. */
  const tell = (message?: Message) => setQueue((now) => say(now, message));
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
  /** The one whose name is being changed, as it was when the sheet opened. */
  const [renaming, setRenaming] = useState<CarogotchiView>();
  const stopRenaming = () => setRenaming(undefined);
  useCover(!!renaming, stopRenaming, onCover);
  const settled = useSettled();
  const action = useAction({ givesUp: true });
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

  const latest = useRef(refresh);
  latest.current = refresh;
  useReturn(refresh);
  useEffect(() => {
    alive.current = true;
    onArrived();
    open();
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

  const pet = known?.carogotchis[0];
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

  /** One per touch: «Reintentar» runs the same closure, so it sends the same request. */
  const command = (
    name: Command,
    send: (signal: AbortSignal) => Promise<GrantingCarogotchiResponse>,
  ) =>
    action.run(async (signal) => {
      setPending(name);
      tell();
      let answer: GrantingCarogotchiResponse;
      try {
        answer = await send(signal);
      } catch (error) {
        if (signal.aborted) return;
        if (isApiError(error, 'unauthenticated')) return onClosed(error);
        if (isApiError(error, 'forbidden')) return onSomebodyElse();
        if (isApiError(error, 'daily_limit_reached')) {
          return tell({ text: DAILY_LIMIT });
        }
        if (!isApiError(error, 'state_changed', 'not_found')) throw error;
        await refresh();
        if (!signal.aborted) {
          const key = name === 'adopt' || name === 'evolve' ? undefined : name;
          tell({ text: changedText(error, key) });
        }
        return;
      }
      const wins = winsOf(answer.granted);
      if (signal.aborted) {
        // Casa has closed meanwhile: it is not told, but it is new in the backpack.
        if (!alive.current && wins.length) onWon();
        return;
      }
      if (!take(answer) || name === 'adopt') return;
      if (name === 'evolve') return onGrown(answer);
      // «Dormir» and «Arriba» only change the scene (E03-REQ-44).
      if (name === 'sleep' || name === 'wake') setPlaying(undefined);
      else play(name);
      const result = asksLessMotion() ? RESULTS[name] : undefined;
      const text = name === 'heal' ? '¡Ya está bien!' : result;
      if (text) tell({ text, done: true });
      if (!wins.length) return;
      setQueue((now) => win(now, wins));
      onWon();
    });

  const adoptEgg = () => {
    const commandId = crypto.randomUUID();
    command('adopt', (signal) => adopt({ commandId, memberId: me.id }, signal));
  };

  const grow = ({ id }: CarogotchiView) => {
    const commandId = crypto.randomUUID();
    command('evolve', () => evolve(id, { commandId }));
  };

  const startRenaming = (named: CarogotchiView) => {
    // Its answer opens another screen, and the sheet would be left over it.
    if (isSending('evolve')) return;
    tell();
    setRenaming(named);
  };

  const renamed = (answer: CarogotchiResponse) => {
    stopRenaming();
    if (!take(answer)) return;
    action.dismiss();
    tell({ text: 'Guardado', done: true });
  };

  const refuseName = async ({ error }: RenameRefusal) => {
    if (isApiError(error, 'unauthenticated')) return onClosed(error);
    // Nobody needs a recent PIN for their own.
    if (isApiError(error, 'forbidden', 'pin_required')) return onSomebodyElse();
    stopRenaming();
    await refresh();
    if (alive.current) tell({ text: changedText(error) });
  };

  const isSending = (name: Command) => action.busy && pending === name;

  const care = ({ id, actions }: CarogotchiView, name: CareAction) => {
    // While a command is on its way no key does anything, not even say its text.
    if (action.busy) return;
    const can = actions?.[name];
    if (can !== 'ok') {
      action.dismiss();
      return tell({ text: refusalText(name, can) ?? HAS_CHANGED });
    }
    const commandId = crypto.randomUUID();
    command(name, () => takeCare(id, { commandId, action: name }));
  };

  /** Calls nobody, so a «Reintentar» on offer stays. */
  const touchDrawing = () => {
    tell();
    play('touch');
  };

  /** Something takes the place of the message, or covers it: nobody would see it go by. */
  const isAway = !known || !settled || !!renaming || isSending('adopt') || action.failed;
  const told = isAway ? undefined : shown(queue);
  useExpiry(
    passes(queue) ? told : undefined,
    // Something else may have been said since this render.
    () => setQueue((now) => (shown(now) === told ? next(now) : now)),
    TOAST_MS,
  );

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

  return (
    <Shell tabs={tabs}>
      <Screen title="Casa" hideTitle>
        <div class="device-frame">
          <header class="row">
            <Button variant="avatar" onClick={onMe}>
              <Avatar id={me.avatarId} />
              <span class="visually-hidden">Yo</span>
            </Button>
            {pet && !egg ? (
              <Button variant="name" onClick={() => startRenaming(pet)}>
                <span class="title">{pet.name}</span>
              </Button>
            ) : (
              <span class="title">{pet ? 'Huevo' : me.displayName}</span>
            )}
          </header>
          <PetScene carogotchi={pet ?? null} playing={playing} onTouch={touchDrawing}>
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
              onKey={(name) => care(pet, name)}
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
                  onClick={() => care(pet, 'warm')}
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
        <Notice reveal={action.failed ? 'failed' : (told?.text ?? false)}>
          {isSending('adopt') ? (
            <p>Un momento…</p>
          ) : action.failed ? (
            <FailureToast error={action.error} />
          ) : (
            told && (
              // Each item won is an element of its own, so that two of the same are announced twice.
              <p key={told === queue.said ? 'said' : told} class="toast">
                <span aria-hidden="true">{told.done ? '✓' : '!'}</span> {told.text}
              </p>
            )
          )}
        </Notice>
        {action.failed && <RetryButton onRetry={action.retry} />}
      </Screen>
      {renaming && (
        <RenameSheet
          memberId={me.id}
          pet={renaming}
          onHold={onHold}
          onClose={stopRenaming}
          onRenamed={renamed}
          onRefused={refuseName}
        />
      )}
    </Shell>
  );
}
