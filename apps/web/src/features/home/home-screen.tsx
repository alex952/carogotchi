import type { Me } from '@caromagotchi/contracts/auth';
import type {
  CarogotchiResponse,
  CarogotchiView,
  MyCarogotchis,
} from '@caromagotchi/contracts/carogotchi';
import { useEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Avatar } from '../../app/avatar';
import { Button } from '../../app/button';
import { FailureToast, Notice, RetryButton } from '../../app/notice';
import { Screen } from '../../app/screen';
import { Shell, type Tab } from '../../app/shell';
import { useAction } from '../../app/use-action';
import { useReturn } from '../../app/use-return';
import { useSettled } from '../../app/use-settled';
import { LoadingScreen } from '../entry/loading-screen';
import { ALREADY_WARM, changedText } from './changed-text';
import { type Known, keepNewest } from './freshness';
import { adopt, listMyCarogotchis, refreshMyCarogotchis, takeCare } from './home-api';
import { EggBadge, eggText, ProvisionalPet, WarmthIcon } from './provisional-pet';

const REFRESH_MS = 60_000;
/** How long the sign of a confirmed care stays. */
const CARE_MS = 2000;

// Casa is the only one so far: the bar comes with the second.
const TABS: readonly Tab[] = [{ label: 'Casa', current: true, onSelect: () => {} }];

type Command = 'adopt' | 'warm';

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
  /** Counts the confirmed cares; zero when there is no sign to show. */
  const [cared, setCared] = useState(0);
  const [announced, setAnnounced] = useState('');
  const settled = useSettled();
  const action = useAction({ givesUp: true });
  /** An answer can come when Casa is no longer on the screen. */
  const alive = useRef(true);
  const attempts = useRef(0);

  /** False if the answer is of another profile. */
  const take = (answer: MyCarogotchis | CarogotchiResponse): boolean => {
    const views = 'carogotchis' in answer ? answer.carogotchis : [answer.carogotchi];
    if (views.some(({ ownerId }) => ownerId !== me.id)) {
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
    const timer = setTimeout(() => setCared(0), CARE_MS);
    return () => clearTimeout(timer);
  }, [cared]);

  const pet = known?.carogotchis[0];
  const egg = pet?.egg;

  const warmth = egg?.warmth;
  const warmthToHatch = egg?.warmthToHatch;
  const warmthBefore = useRef(warmth);
  useEffect(() => {
    const before = warmthBefore.current;
    warmthBefore.current = warmth;
    if (before !== undefined && warmth !== undefined && warmth !== before) {
      setAnnounced(`Calor, ${warmth} de ${warmthToHatch}`);
    }
  }, [warmth, warmthToHatch]);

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
        if (!signal.aborted) setMessage({ text: changedText(error) });
        return;
      }
      if (signal.aborted || !take(answer)) return;
      if (name === 'warm') setCared((count) => count + 1);
    });

  const adoptEgg = () => {
    const commandId = crypto.randomUUID();
    command('adopt', (signal) => adopt({ commandId }, signal));
  };

  const warm = ({ id, actions }: CarogotchiView) => {
    if (actions?.warm !== 'ok') {
      action.dismiss();
      return setMessage({ text: ALREADY_WARM });
    }
    const commandId = crypto.randomUUID();
    command('warm', (signal) => takeCare(id, { commandId, action: 'warm' }, signal));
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
          <div class={cared ? 'pet-screen pet-cared' : 'pet-screen'}>
            {!pet ? (
              <ProvisionalPet stage="egg" nest label="Huevo en un nido" />
            ) : egg ? (
              <>
                <EggBadge />
                <ProvisionalPet
                  // A new element each time, so that the movement starts again.
                  key={cared}
                  stage="egg"
                  label={eggText(egg)}
                />
              </>
            ) : (
              <ProvisionalPet stage="baby" label={`${pet.name}, cría, está bien`} />
            )}
            {cared > 0 && (
              <span class="care-mark">
                <WarmthIcon scale={2} />
              </span>
            )}
          </div>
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
                  onClick={() => warm(pet)}
                >
                  <WarmthIcon scale={2} />
                  Calor
                </Button>
              </div>
            </>
          )}
        </div>
        <p class="visually-hidden" aria-live="polite">
          {announced}
        </p>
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
