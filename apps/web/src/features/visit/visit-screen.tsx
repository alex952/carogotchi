import type { CarogotchiPage } from '@caromagotchi/contracts/clan-view';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Avatar } from '../../app/avatar';
import { Button } from '../../app/button';
import { Icon } from '../../app/icon';
import { FailureToast, Notice, RetryButton } from '../../app/notice';
import { Screen } from '../../app/screen';
import { Shell, type Tab } from '../../app/shell';
import { useAction } from '../../app/use-action';
import { useRefresh } from '../../app/use-refresh';
import { PetScene } from '../../scene/pet-scene';
import { sceneOf } from '../../scene/state';
import { type Played, stepsOf } from '../../scene/use-playing';
import { EggBadge } from '../home/egg-icons';
import { SceneBadge } from '../home/pet-thumb';
import { LimitRow } from './limit-row';
import { readPage, refreshPage, sendVisit } from './visit-api';

interface VisitScreenProps {
  /** Who is here. */
  readonly memberId: string;
  /** The Carogotchi that is visited. */
  readonly id: string;
  readonly tabs: readonly Tab[];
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
const isOlder = (answer: CarogotchiPage, than: CarogotchiPage): boolean =>
  answer.carogotchi.version < than.carogotchi.version ||
  (answer.carogotchi.version === than.carogotchi.version && answer.serverNow < than.serverNow);

/** «Visita»: the Carogotchi of another, to look at. */
export function VisitScreen({
  memberId,
  id,
  tabs,
  onBack,
  onGone,
  onSomebodyElse,
  onClosed,
}: VisitScreenProps) {
  const opening = useAction();
  const [page, setPage] = useState<CarogotchiPage>();
  /** What the drawing is playing: only the jump of a touch. */
  const [playing, setPlaying] = useState<Played>();
  const back = useRef<HTMLButtonElement>(null);
  /** An answer can come when the visit is no longer on the screen. */
  const alive = useRef(true);

  /** Throws what says nothing about the session or about whether it is there. */
  const read = async (get: (id: string) => Promise<CarogotchiPage>): Promise<void> => {
    try {
      const answer = await get(id);
      if (!alive.current) return;
      if (answer.memberId !== memberId) return onSomebodyElse();
      setPage((now) => (now && isOlder(answer, now) ? now : answer));
    } catch (error) {
      if (!alive.current) return;
      if (isApiError(error, 'unauthenticated')) onClosed(error);
      else if (isApiError(error, 'forbidden')) onSomebodyElse();
      else if (isApiError(error, 'not_found')) {
        // Two reads on their way would leave twice.
        alive.current = false;
        onGone();
      } else throw error;
    }
  };

  // After the focus that `Screen` takes.
  useLayoutEffect(() => back.current?.focus({ preventScroll: true }), []);

  useEffect(() => {
    alive.current = true;
    opening.run(() => read(readPage));
    // If it cannot be written down nothing happens: the read is the one that acts (UXQ-100).
    sendVisit(id).catch(() => {});
    return () => {
      alive.current = false;
    };
  }, []);

  // A read that fails here changes nothing.
  useRefresh(() => {
    read(refreshPage).catch(() => {});
  });

  const touch = () => {
    const next: Played = {
      action: 'touch',
      onEnd: () => setPlaying((now) => (now === next ? undefined : now)),
    };
    setPlaying(stepsOf('touch').length ? next : undefined);
  };

  const failed = !page && opening.failed;
  const pet = page?.carogotchi;
  const isEgg = pet?.stage === 'egg';
  const badge = pet && !isEgg ? sceneOf(pet).badge : undefined;
  const uses = page?.interactions;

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
                <LimitRow kind="help" word="Ayudas de hoy" {...uses.help} />
                <LimitRow kind="gift" word="Regalo" {...uses.gift} />
              </>
            )}
            <LimitRow kind="emote" word="Emote" {...uses.emote} />
          </>
        )}
      </Screen>
    </Shell>
  );
}
