import type { Me } from '@caromagotchi/contracts/auth';
import type {
  CareAction,
  CarogotchiResponse,
  CarogotchiView,
  MyCarogotchis,
} from '@caromagotchi/contracts/carogotchi';
import { useEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Avatar } from '../../app/avatar';
import { Button } from '../../app/button';
import { asksLessMotion } from '../../app/less-motion';
import { FailureToast, Notice, RetryButton } from '../../app/notice';
import { PixelArt } from '../../app/pixel-art';
import { BADGE_SAD, BADGE_SICK, BADGE_SLEEP } from '../../app/provisional-art';
import { Screen } from '../../app/screen';
import { Shell, type Tab } from '../../app/shell';
import { useAction } from '../../app/use-action';
import { useReturn } from '../../app/use-return';
import { useSettled } from '../../app/use-settled';
import { LoadingScreen } from '../entry/loading-screen';
import { changedText, HAS_CHANGED, refusalText } from './changed-text';
import { type Known, keepNewest } from './freshness';
import { adopt, listMyCarogotchis, refreshMyCarogotchis, takeCare } from './home-api';
import { ACTION_ICONS, METERS, PetCare } from './pet-care';
import { EggBadge, eggText, ProvisionalPet, petText, WarmthIcon } from './provisional-pet';
import { sceneOf } from './scene';

const REFRESH_MS = 60_000;
/** How long the sign of a confirmed care stays, and the most that a hop takes. */
const CARE_MS = 2000;

const BADGES = { sad: BADGE_SAD, sick: BADGE_SICK, sleep: BADGE_SLEEP };

/** What is said of an accepted care when nothing moves. `warm` has its meter. */
const RESULTS: Partial<Record<CareAction, string>> = {
  feed: 'Ha comido',
  clean: 'Está limpio',
  play: 'Ha jugado',
  sleep: 'A dormir',
  wake: '¡Arriba!',
};

// Casa is the only one so far: the bar comes with the second.
const TABS: readonly Tab[] = [{ label: 'Casa', current: true, onSelect: () => {} }];

type Command = 'adopt' | CareAction;

/** What a toast of Casa says. `done` is for good news: it changes the icon. */
export interface Message {
  readonly text: string;
  readonly done?: boolean;
}

interface HomeScreenProps {
  readonly me: Me;
  /** What was last known of this Member, to show it at once. */
  readonly known: Known | undefined;
  readonly onKnown: (known: Known) => void;
  /** What Casa says as it opens. */
  readonly arrival: Message | undefined;
  /** `arrival` has been taken: it is not said again. */
  readonly onArrived: () => void;
  /** To «Yo». */
  readonly onMe: () => void;
  /** «¡Va a nacer!» */
  readonly onHatch: (egg: CarogotchiView) => void;
  /** The session in this browser is now of another profile. */
  readonly onSomebodyElse: () => void;
  /** The session is over. */
  readonly onClosed: (error: unknown) => void;
}

export function HomeScreen({
  me,
  known: initial,
  onKnown,
  arrival,
  onArrived,
  onMe,
  onHatch,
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
  const [message, setMessage] = useState(arrival);
  const [pending, setPending] = useState<Command>();
  /** The confirmed care whose icon is shown. */
  const [cared, setCared] = useState<{ readonly action: CareAction }>();
  /** Counts the hops of the drawing; zero when it is still. */
  const [hop, setHop] = useState(0);
  /** One line for each meter that has just changed. */
  const [announced, setAnnounced] = useState<readonly string[]>([]);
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

  useEffect(() => {
    if (!cared) return;
    const timer = setTimeout(() => setCared(undefined), CARE_MS);
    return () => clearTimeout(timer);
  }, [cared]);

  useEffect(() => {
    if (!hop) return;
    const timer = setTimeout(() => setHop(0), CARE_MS);
    return () => clearTimeout(timer);
  }, [hop]);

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
  const command = (name: Command, send: (signal: AbortSignal) => Promise<CarogotchiResponse>) =>
    action.run(async (signal) => {
      setPending(name);
      setMessage(undefined);
      let answer: CarogotchiResponse;
      try {
        answer = await send(signal);
      } catch (error) {
        if (signal.aborted) return;
        if (isApiError(error, 'unauthenticated')) return onClosed(error);
        if (isApiError(error, 'forbidden')) return onSomebodyElse();
        if (isApiError(error, 'daily_limit_reached')) {
          return setMessage({ text: 'Por hoy ya está. Vuelve mañana' });
        }
        if (!isApiError(error, 'state_changed', 'not_found')) throw error;
        await refresh();
        if (!signal.aborted) {
          setMessage({ text: changedText(error, name === 'adopt' ? undefined : name) });
        }
        return;
      }
      if (signal.aborted || !take(answer) || name === 'adopt') return;
      setCared({ action: name });
      if (!answer.carogotchi.asleep) setHop((count) => count + 1);
      const result = asksLessMotion() ? RESULTS[name] : undefined;
      const text = name === 'heal' ? '¡Ya está bien!' : result;
      if (text) setMessage({ text, done: true });
    });

  const adoptEgg = () => {
    const commandId = crypto.randomUUID();
    command('adopt', (signal) => adopt({ commandId, memberId: me.id }, signal));
  };

  const care = ({ id, actions }: CarogotchiView, name: CareAction) => {
    // While a command is on its way no key does anything, not even say its text.
    if (action.busy) return;
    const can = actions?.[name];
    if (can !== 'ok') {
      action.dismiss();
      return setMessage({ text: refusalText(name, can) ?? HAS_CHANGED });
    }
    const commandId = crypto.randomUUID();
    command(name, (signal) => takeCare(id, { commandId, action: name }, signal));
  };

  /** Calls nobody, so a «Reintentar» on offer stays. */
  const touchDrawing = () => {
    setMessage(undefined);
    if (!asksLessMotion()) setHop((count) => count + 1);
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

  const isSending = (name: Command) => action.busy && pending === name;
  const said = settled ? message : undefined;

  return (
    <Shell tabs={TABS}>
      <Screen title="Casa" hideTitle>
        <div class="device-frame">
          <header class="row">
            <Button variant="avatar" onClick={onMe}>
              <Avatar id={me.avatarId} />
              <span class="visually-hidden">Yo</span>
            </Button>
            <span class="title">{!pet ? me.displayName : egg ? 'Huevo' : pet.name}</span>
          </header>
          <div
            class={['pet-screen', scene && `sky-${scene.sky}`, hop > 0 && 'pet-cared']
              .filter(Boolean)
              .join(' ')}
          >
            {!pet ? (
              <ProvisionalPet stage="egg" nest label="Huevo en un nido" />
            ) : egg ? (
              <>
                <EggBadge />
                <ProvisionalPet
                  // A new element each time, so that the movement starts again.
                  key={hop}
                  stage="egg"
                  label={eggText(egg)}
                />
              </>
            ) : (
              scene && (
                <>
                  {scene.badge && (
                    <span class={scene.badge === 'sick' ? 'badge badge-sick' : 'badge'}>
                      <PixelArt rows={BADGES[scene.badge]} scale={2} />
                    </span>
                  )}
                  <button
                    type="button"
                    class="pet-button"
                    onClick={scene.state === 'well' ? touchDrawing : undefined}
                  >
                    <ProvisionalPet
                      key={hop}
                      stage={pet.stage}
                      label={petText(pet.name, pet.stage, scene.phrase)}
                    />
                  </button>
                </>
              )
            )}
            {cared && (
              <span class="care-mark">
                <PixelArt rows={ACTION_ICONS[cared.action]} scale={2} />
              </span>
            )}
          </div>
          {pet && scene && (
            <PetCare
              key={pet.id}
              pet={pet}
              needed={scene.needed}
              sending={action.busy ? pending : undefined}
              onMeter={() => setMessage(undefined)}
              onKey={(name) => care(pet, name)}
            />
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
        <Notice reveal={action.failed ? 'failed' : (said?.text ?? false)}>
          {isSending('adopt') ? (
            <p>Un momento…</p>
          ) : action.failed ? (
            <FailureToast error={action.error} />
          ) : (
            said && (
              <p class="toast">
                <span aria-hidden="true">{said.done ? '✓' : '!'}</span> {said.text}
              </p>
            )
          )}
        </Notice>
        {action.failed && <RetryButton onRetry={action.retry} />}
      </Screen>
    </Shell>
  );
}
