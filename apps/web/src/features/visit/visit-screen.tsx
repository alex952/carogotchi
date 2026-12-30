import type { CarogotchiPage } from '@caromagotchi/contracts/clan-view';
import type { HelpKind, HelpRequest, HelpResponse } from '@caromagotchi/contracts/interactions';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Avatar } from '../../app/avatar';
import { Button } from '../../app/button';
import { Icon } from '../../app/icon';
import { FailureToast, Notice, RetryButton, Toast } from '../../app/notice';
import { Screen } from '../../app/screen';
import { Shell, type Tab } from '../../app/shell';
import { holdTabs } from '../../app/tab-hold';
import type { Message } from '../../app/toast-queue';
import { useAction } from '../../app/use-action';
import { useAlive } from '../../app/use-alive';
import { useRefresh } from '../../app/use-refresh';
import type { Playing } from '../../scene/look';
import { PetScene } from '../../scene/pet-scene';
import { sceneOf } from '../../scene/state';
import { type Played, stepsOf } from '../../scene/use-playing';
import { refusalReason } from '../home/changed-text';
import { EggBadge } from '../home/egg-icons';
import { SceneBadge } from '../home/pet-thumb';
import { HelpButtons } from './help-buttons';
import { ALREADY_CURED, COME_BACK_TOMORROW, cured, HELPED, helpRefusal } from './help-text';
import { LimitRow } from './limit-row';
import { readPage, refreshPage, sendHelp, sendVisit } from './visit-api';

const PLAYED: Record<HelpKind, Playing> = { feed: 'feed', clean: 'clean', cheer: 'play' };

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
const isOlder = (
  answer: Pick<CarogotchiPage, 'carogotchi' | 'serverNow'>,
  than: CarogotchiPage,
): boolean =>
  answer.carogotchi.version < than.carogotchi.version ||
  (answer.carogotchi.version === than.carogotchi.version && answer.serverNow < than.serverNow);

/** Resolves when nobody waits for the action any more. */
const givenUp = (signal: AbortSignal): Promise<undefined> =>
  new Promise((resolve) => signal.addEventListener('abort', () => resolve(undefined)));

/** «Visita»: the Carogotchi of another, to look at and to help. */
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
  /** The same page before it is rendered, for the answers to be compared with. */
  const latest = useRef<CarogotchiPage | undefined>(undefined);
  /** What the drawing is playing: a help that the server has accepted, or the jump of a touch. */
  const [playing, setPlaying] = useState<Played>();
  const helping = useAction({ givesUp: true });
  /** The kind of the help last sent, and its button. */
  const [sent, setSent] = useState<HelpKind>();
  const sentFrom = useRef<HTMLButtonElement | undefined>(undefined);
  /** What was said of the last help, sent or not. It stays until the next action, as in Casa. */
  const [told, setTold] = useState<Message>();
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
      else if (isApiError(error, 'not_found')) gone();
      else throw error;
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

  // As soon as the buttons take a touch again, also after 10 s without an answer (D-E06-61).
  useLayoutEffect(() => {
    if (helping.failed) holdTabs();
  }, [helping.failed]);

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

  /** Calls nobody, so a «Reintentar» on offer stays. */
  const touch = () => {
    setTold(undefined);
    play('touch');
  };

  const accepted = (kind: HelpKind, name: string, answer: HelpResponse) => {
    const { serverNow, carogotchi, interactions, transitions } = answer;
    const now = latest.current;
    const isShown = !!now && show({ ...now, serverNow, carogotchi, interactions });
    // Only the help that heals says so, and it says nothing else (D-E06-55).
    const heals = transitions.some(
      (one) => one.type === 'carogotchi.recovered' && one.by === 'help',
    );
    // One that is older than the screen is only told (D-E06-62).
    if (isShown) play(heals ? 'heal' : PLAYED[kind]);
    setTold({ text: heals ? cured(name) : HELPED[kind](name), done: true });
  };

  /** One per touch: «Reintentar» runs the same closure, so it sends the same request. */
  const send = (request: HelpRequest, name: string, wasSick: boolean) =>
    helping.run(async (signal) => {
      const { kind } = request;
      setSent(kind);
      setTold(undefined);
      let answer: HelpResponse;
      try {
        answer = await sendHelp(id, request);
      } catch (error) {
        if (!alive.current || signal.aborted) return;
        holdTabs();
        if (isApiError(error, 'unauthenticated')) return onClosed(error);
        if (isApiError(error, 'forbidden')) return onSomebodyElse();
        if (isApiError(error, 'not_found')) return gone();
        if (!isApiError(error, 'state_changed', 'daily_limit_reached')) throw error;
        // What has been refused is read again and then said, also if the read fails or never ends.
        const fresh = await Promise.race([read(readPage).catch(() => undefined), givenUp(signal)]);
        if (!alive.current) return;
        holdTabs();
        // The server has refused: there is nothing to try again.
        if (signal.aborted) helping.dismiss();
        if (isApiError(error, 'daily_limit_reached')) {
          return setTold({ text: COME_BACK_TOMORROW });
        }
        const healed = wasSick && !!fresh && fresh.carogotchi.wellbeing !== 'sick';
        setTold({ text: healed ? ALREADY_CURED : helpRefusal(kind, refusalReason(error)) });
        return;
      }
      // It can come when the visit is closed, or after it has been given up.
      if (!alive.current || signal.aborted) return;
      holdTabs();
      accepted(kind, name, answer);
    });

  const help = (kind: HelpKind, button: HTMLButtonElement) => {
    // While a help is on its way no button does anything, not even say its reason.
    if (helping.busy || !page) return;
    const uses = page.interactions?.help;
    if (!uses) return;
    // What cannot be done is only told: a «Reintentar» on offer stays until a help is sent (D-E06-59).
    // With nothing left, that is what is said, whatever else stands in the way.
    if (uses.used >= uses.max) return setTold({ text: COME_BACK_TOMORROW });
    const reason = uses.kinds[kind];
    if (reason !== 'ok') return setTold({ text: helpRefusal(kind, reason) });
    sentFrom.current = button;
    const request = { commandId: crypto.randomUUID(), memberId, kind };
    const { name, wellbeing } = page.carogotchi;
    send(request, name ?? '', wellbeing === 'sick');
  };

  const retry = () => {
    // «Reintentar» goes away: the focus stays with what it sends.
    sentFrom.current?.focus();
    helping.retry();
  };

  const failed = !page && opening.failed;
  /** A reason takes the place of «No ha podido ser», and leaves its «Reintentar». */
  const showsFailure = helping.failed && !told;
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
                <HelpButtons
                  uses={uses.help}
                  sending={helping.busy ? sent : undefined}
                  onHelp={help}
                />
              </>
            )}
            {/* Under the buttons, so that nothing that it says moves them. It stays for an egg. */}
            <Notice compact reveal={showsFailure ? 'failed' : (told?.text ?? false)} withButton>
              {showsFailure ? (
                <FailureToast error={helping.error} />
              ) : (
                told && <Toast message={told} />
              )}
            </Notice>
            {helping.failed && <RetryButton onRetry={retry} />}
            {!isEgg && <LimitRow kind="gift" word="Regalo" {...uses.gift} />}
            <LimitRow kind="emote" word="Emote" {...uses.emote} />
          </>
        )}
      </Screen>
    </Shell>
  );
}
