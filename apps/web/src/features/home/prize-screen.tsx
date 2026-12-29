import type { CarogotchiResponse, MyCarogotchis } from '@caromagotchi/contracts/carogotchi';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Button } from '../../app/button';
import { DAILY_LIMIT, FailureToast, Notice, RetryButton, Toast } from '../../app/notice';
import { Screen } from '../../app/screen';
import { holdTabs } from '../../app/tab-hold';
import { useAction } from '../../app/use-action';
import { useHold } from '../../app/use-hold';
import { DOUBLE_TOUCH_MS } from '../../app/use-settled';
import { PetScene } from '../../scene/pet-scene';
import { HAS_CHANGED } from './changed-text';
import {
  ALREADY_CLAIMED,
  becauseOf,
  fullHomeText,
  type GrantedEgg,
  isHomeFull,
  refusalReason,
} from './eggs';
import type { Known } from './freshness';
import { claimEgg } from './home-api';

interface PrizeScreenProps {
  readonly memberId: string;
  readonly egg: GrantedEgg;
  /** What is known of the house, to say whether there is room. */
  readonly known: Known | undefined;
  /**
   * Reads the list again. `left` if another screen is taking the place of this one, and nothing if
   * the read failed.
   */
  readonly onReread: () => Promise<MyCarogotchis | 'left' | undefined>;
  /** The egg is at home. */
  readonly onClaimed: (answer: CarogotchiResponse) => void;
  /** It cannot be brought home from here any more: Casa says why. */
  readonly onRefused: (text: string) => void;
  /** «Luego», Esc: the same as the back of the browser. */
  readonly onLater: () => void;
  /** To Casa with «Todos» open. */
  readonly onMyPets: () => void;
  readonly onHold: (held: boolean) => void;
  readonly onSomebodyElse: () => void;
  readonly onClosed: (error: unknown) => void;
}

/** «¡Huevo nuevo!» */
export function PrizeScreen({
  memberId,
  egg,
  known,
  onReread,
  onClaimed,
  onRefused,
  onLater,
  onMyPets,
  onHold,
  onSomebodyElse,
  onClosed,
}: PrizeScreenProps) {
  const action = useAction({ givesUp: true });
  /** `claim` has said that the house is full, whatever the list says. */
  const [refusedFull, setRefusedFull] = useState(false);
  const [atLimit, setAtLimit] = useState(false);
  const full = refusedFull || isHomeFull(known);
  /**
   * The buttons come where a child was touching: for a moment none takes a touch, also when the
   * screen changes to that of a full house (D-E05-31).
   */
  const [readyFor, setReadyFor] = useState<boolean>();
  useEffect(() => {
    const timer = setTimeout(() => setReadyFor(full), DOUBLE_TOUCH_MS);
    return () => clearTimeout(timer);
  }, [full]);
  const settling = readyFor !== full;

  const end = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const later = useRef<HTMLButtonElement>(null);
  useHold(action.busy, onHold);
  // Whatever closes it, the bar that comes back is under what was just touched.
  useLayoutEffect(() => () => holdTabs(), []);
  // Without scrolling: it opens with its title in view. After the focus that `Screen` takes.
  useLayoutEffect(() => main.current?.focus({ preventScroll: true }), [full]);
  useLayoutEffect(() => {
    if (atLimit) later.current?.focus();
  }, [atLimit]);
  useLayoutEffect(() => {
    if (!action.failed) return;
    end.current?.querySelector<HTMLElement>('.retry')?.focus();
    // The server may have done it all the same.
    onReread();
  }, [action.failed]);

  /** Once: the browser moves later, and a second step back would leave the app. */
  const gone = useRef(false);
  const leave = useRef(() => {});
  leave.current = () => {
    if (action.busy || gone.current) return;
    gone.current = true;
    onLater();
  };
  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.repeat) leave.current();
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, []);

  /** «Reintentar» runs the same closure, so it sends the same `commandId`. */
  const claim = () => {
    const request = { commandId: crypto.randomUUID() };
    action.run(async (signal) => {
      setAtLimit(false);
      let answer: CarogotchiResponse;
      try {
        answer = await claimEgg(egg.grantId, request, signal);
      } catch (error) {
        if (signal.aborted) return;
        if (isApiError(error, 'unauthenticated')) return onClosed(error);
        if (isApiError(error, 'forbidden')) return onSomebodyElse();
        if (isApiError(error, 'daily_limit_reached')) {
          onReread();
          return setAtLimit(true);
        }
        if (!isApiError(error, 'state_changed', 'not_found')) throw error;
        const list = await onReread();
        if (signal.aborted || list === 'left') return;
        const reason = refusalReason(error);
        if (reason === 'home_full') return setRefusedFull(true);
        // Without the list nobody knows whose session this is now (D-E05-38).
        if (!list && isApiError(error, 'not_found')) throw error;
        return onRefused(reason === 'already_claimed' ? ALREADY_CLAIMED : HAS_CHANGED);
      }
      if (signal.aborted) return;
      if (answer.carogotchi.ownerId !== memberId) return onSomebodyElse();
      onClaimed(answer);
    });
  };

  const retry = () => {
    // «Reintentar» goes away, and the focus goes back to the button above it.
    main.current?.focus();
    action.retry();
  };

  const because = becauseOf(egg.reason);
  return (
    <Screen title="¡Huevo nuevo!">
      <PetScene
        carogotchi={{
          speciesId: egg.speciesId,
          stage: 'egg',
          egg: null,
          asleep: false,
          wellbeing: 'well',
          hatchReady: false,
        }}
      />
      {because && <p class="hint">{because}</p>}
      <div ref={end} class="stack prize-end">
        {full && <p class="card hint">{fullHomeText(known)}</p>}
        <Notice compact withButton reveal={action.failed ? 'failed' : atLimit && DAILY_LIMIT}>
          {action.failed ? (
            <FailureToast error={action.error} />
          ) : (
            atLimit && <Toast message={{ text: DAILY_LIMIT }} />
          )}
        </Notice>
        {action.failed && <RetryButton onRetry={retry} />}
        <Button
          variant="primary"
          control={main}
          worksOffline={full}
          pressed={action.busy && !full}
          disabled={action.busy && full}
          settling={settling}
          onClick={full ? onMyPets : claim}
        >
          {full ? 'Mis Carogotchis' : 'Ver huevo'}
        </Button>
        <Button
          control={later}
          worksOffline
          disabled={action.busy}
          settling={settling}
          onClick={() => leave.current()}
        >
          Luego
        </Button>
      </div>
    </Screen>
  );
}
