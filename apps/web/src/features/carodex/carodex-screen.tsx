import type { Me } from '@caromagotchi/contracts/auth';
import type { FamilyCarodex, MyCarodex } from '@caromagotchi/contracts/collection';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { MeButton } from '../../app/avatar';
import { FailureToast, Notice, RetryButton, Toast } from '../../app/notice';
import { PixelArt } from '../../app/pixel-art';
import { BADGE_EGG } from '../../app/provisional-art';
import { Screen } from '../../app/screen';
import { Shell, type Tab } from '../../app/shell';
import { dropHeld } from '../../app/tab-hold';
import { NOTHING_TO_SAY, TOAST_MS, type ToastQueue } from '../../app/toast-queue';
import { useAction } from '../../app/use-action';
import { type OnCover, useCover } from '../../app/use-cover';
import { useExpiry } from '../../app/use-expiry';
import { useReturn } from '../../app/use-return';
import { useSettled } from '../../app/use-settled';
import { useToasts } from '../../app/use-toasts';
import {
  readFamilyCarodex,
  readMyCarodex,
  refreshFamilyCarodex,
  refreshMyCarodex,
} from './carodex-api';
import { CATALOGUE, NOBODY_HAS_IT, NOT_DISCOVERED, type Species } from './catalogue';
import { SpeciesCard } from './species-card';
import { SpeciesSheet } from './species-sheet';

type Segment = 'mine' | 'family';

const SEGMENTS: readonly { readonly segment: Segment; readonly word: string }[] = [
  { segment: 'mine', word: 'Mío' },
  { segment: 'family', word: 'Familia' },
];

interface CarodexScreenProps {
  readonly me: Me;
  readonly tabs: readonly Tab[];
  /** What was last read of this Member, to show it at once. */
  readonly mine: MyCarodex | undefined;
  readonly family: FamilyCarodex | undefined;
  /** Whoever keeps them drops an answer with an earlier `serverNow` than the one it has. */
  readonly onMine: (answer: MyCarodex) => void;
  readonly onFamily: (answer: FamilyCarodex) => void;
  /** What is said as it opens, from «¡Nueva especie!». */
  readonly arrival: ToastQueue | undefined;
  /** The Species whose card takes the focus, from «Ver en el Carodex». */
  readonly card: string | undefined;
  /** `arrival` and `card` have been taken. */
  readonly onArrived: () => void;
  /** To «Yo». */
  readonly onMe: () => void;
  /** What back closes before it leaves the Carodex: the sheet of a Species. */
  readonly onCover: OnCover;
  /** The session in this browser is now of another profile. */
  readonly onSomebodyElse: () => void;
  /** The session is over. */
  readonly onClosed: (error: unknown) => void;
}

/** Everything that is said here goes away by itself, also what would stay elsewhere. */
const passing = ({ said, wins }: ToastQueue): ToastQueue => ({
  wins: said ? [said, ...wins] : wins,
});

/** «Carodex». It always opens in «Mío» (D-E05-59). */
export function CarodexScreen({
  me,
  tabs,
  mine,
  family,
  onMine,
  onFamily,
  arrival = NOTHING_TO_SAY,
  card,
  onArrived,
  onMe,
  onCover,
  onSomebodyElse,
  onClosed,
}: CarodexScreenProps) {
  const [segment, setSegment] = useState<Segment>('mine');
  const openingMine = useAction();
  const openingFamily = useAction();
  const [openId, setOpenId] = useState<string>();
  /** The card whose sheet was opened last. */
  const opener = useRef<HTMLElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Partial<Record<Segment, HTMLButtonElement | null>>>({});
  const scrolls = useRef<Record<Segment, number>>({ mine: 0, family: 0 });
  const wanted = useRef(card);
  /** The card that has taken the focus by itself, which shows it also after a touch (D-E05-72). */
  const [arrivedAt, setArrivedAt] = useState<string>();
  const panelId = useId();
  const tabId = useId();
  const settled = useSettled(undefined, !!openId);
  const { told, toldKey, tell } = useToasts(!settled, passing(arrival));
  useExpiry(told, () => tell(), TOAST_MS);
  /** An answer can come when the Carodex is no longer on the screen. */
  const alive = useRef(true);

  /** Throws what says nothing about the session. */
  const read = async <Answer extends { readonly memberId: string }>(
    get: () => Promise<Answer>,
    keep: (answer: Answer) => void,
  ): Promise<void> => {
    try {
      const answer = await get();
      if (!alive.current) return;
      if (answer.memberId !== me.id) return onSomebodyElse();
      keep(answer);
    } catch (error) {
      if (!alive.current) return;
      if (isApiError(error, 'unauthenticated')) onClosed(error);
      else if (isApiError(error, 'forbidden')) onSomebodyElse();
      else throw error;
    }
  };

  useEffect(() => {
    alive.current = true;
    onArrived();
    openingMine.run(() => read(readMyCarodex, onMine));
    return () => {
      alive.current = false;
    };
  }, []);

  // That of the segment on the screen. A read that fails here changes nothing.
  useReturn(() => {
    const again =
      segment === 'mine' ? read(refreshMyCarodex, onMine) : read(refreshFamilyCarodex, onFamily);
    again.catch(() => {});
  });

  const show = (next: Segment) => {
    if (next === segment) return;
    scrolls.current[segment] = window.scrollY;
    // What was said of a card of one segment says nothing of the other.
    tell();
    setSegment(next);
    if (next === 'family') openingFamily.run(() => read(readFamilyCarodex, onFamily));
  };

  // Each segment keeps its own scroll.
  const shownSegment = useRef(segment);
  useLayoutEffect(() => {
    if (shownSegment.current === segment) return;
    shownSegment.current = segment;
    window.scrollTo(0, scrolls.current[segment]);
  }, [segment]);

  const onKeyDown = (event: KeyboardEvent) => {
    const at = SEGMENTS.findIndex((one) => one.segment === segment);
    const count = SEGMENTS.length;
    const to = {
      ArrowLeft: (at + count - 1) % count,
      ArrowRight: (at + 1) % count,
      Home: 0,
      End: count - 1,
    }[event.key];
    const next = to === undefined ? undefined : SEGMENTS[to]?.segment;
    if (!next) return;
    event.preventDefault();
    tabRefs.current[next]?.focus({ preventScroll: true });
    show(next);
  };

  // As soon as the cards are drawn, unless the person has moved the focus by then.
  useLayoutEffect(() => {
    const speciesId = wanted.current;
    if (!speciesId || !mine) return;
    wanted.current = undefined;
    const active = document.activeElement;
    if (active && active !== document.body && !active.matches('main')) return;
    const found = panel.current?.querySelector<HTMLElement>(`[data-card="${speciesId}"] > button`);
    found?.focus({ preventScroll: true });
    found?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    setArrivedAt(speciesId);
  }, [mine]);

  const data = segment === 'mine' ? mine : family;
  const opening = segment === 'mine' ? openingMine : openingFamily;
  const failed = !data && opening.failed;

  const holdersOf = (speciesId: string) =>
    family?.species.find((one) => one.speciesId === speciesId)?.members;
  const ownedOf = (speciesId: string) =>
    mine?.discovered.find((one) => one.speciesId === speciesId)?.owned;
  const isDiscovered = (speciesId: string) =>
    segment === 'mine' ? ownedOf(speciesId) !== undefined : !!holdersOf(speciesId);

  const opened = CATALOGUE.find(({ id }) => id === openId && isDiscovered(id));
  const close = () => setOpenId(undefined);
  useCover(!!opened, close, onCover);
  const isGone = !!openId && !opened;
  useEffect(() => {
    // Nobody has it any more: its sheet does not come back with the next read.
    if (isGone) close();
  }, [isGone]);

  const touch = ({ id }: Species, from: HTMLElement) => {
    if (!isDiscovered(id)) {
      return tell({ text: segment === 'mine' ? NOT_DISCOVERED : NOBODY_HAS_IT });
    }
    opener.current = from;
    tell();
    setOpenId(id);
  };

  const count = segment === 'mine' ? mine?.discovered.length : family?.species.length;
  const has = (speciesId: string) =>
    segment === 'mine' || !!holdersOf(speciesId)?.some(({ id }) => id === me.id);

  return (
    <Shell tabs={tabs}>
      <Screen
        title="Carodex"
        before={
          <div class="row">
            <MeButton avatarId={me.avatarId} onClick={onMe} />
          </div>
        }
      >
        {/* From «Ver en el Carodex», what is under the finger is a card or a segment: as the bar, they
            take no touch for a moment (D-E05-66). */}
        <div
          class="segments"
          role="tablist"
          aria-label="Carodex"
          onKeyDown={onKeyDown}
          onClickCapture={dropHeld}
        >
          {SEGMENTS.map((one) => {
            const current = one.segment === segment;
            return (
              <button
                key={one.segment}
                ref={(element) => {
                  tabRefs.current[one.segment] = element;
                }}
                id={`${tabId}-${one.segment}`}
                type="button"
                role="tab"
                class="button segment"
                aria-selected={current}
                aria-controls={panelId}
                tabIndex={current ? 0 : -1}
                data-focus-home={current ? '' : undefined}
                onClick={() => show(one.segment)}
              >
                {one.word}
              </button>
            );
          })}
        </div>
        <div
          ref={panel}
          id={panelId}
          class="stack"
          role="tabpanel"
          aria-labelledby={`${tabId}-${segment}`}
          onClickCapture={dropHeld}
        >
          <Notice compact reveal={failed && 'failed'}>
            {failed ? (
              <FailureToast error={opening.error} />
            ) : (
              !data && <p class="visually-hidden">Un momento…</p>
            )}
          </Notice>
          {!data && (opening.failed || opening.slow) && <RetryButton onRetry={opening.retry} />}
          {!data && !failed && (
            <div class="stack" aria-hidden="true">
              <div class="skeleton carodex-count-box" />
              <div class="species-grid">
                {CATALOGUE.map(({ id }) => (
                  <div key={id} class="skeleton species-box" />
                ))}
              </div>
            </div>
          )}
          {data && (
            <>
              <p class="carodex-count">{`${count} de ${data.total}`}</p>
              {segment === 'mine' && mine && (
                <div class="streak">
                  <p>
                    Días seguidos: <strong>{mine.streak.current}</strong>
                  </p>
                  <p>
                    <PixelArt rows={BADGE_EGG} scale={1} /> Huevo nuevo a los{' '}
                    <strong>{mine.streak.nextEggAt}</strong>
                  </p>
                </div>
              )}
              {segment === 'family' && count === 0 && <p class="hint">Aún no ha nacido ninguno</p>}
              <ul class="species-grid">
                {CATALOGUE.map((species) => (
                  <li
                    key={species.id}
                    data-card={species.id}
                    data-arrived={species.id === arrivedAt}
                    onFocusOut={() => setArrivedAt(undefined)}
                  >
                    <SpeciesCard
                      species={species}
                      discovered={isDiscovered(species.id)}
                      holders={segment === 'family' ? holdersOf(species.id) : undefined}
                      onTouch={(from) => touch(species, from)}
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        {/* Over the bar and under no card: showing it must not scroll the cards. */}
        <div class="carodex-said">
          <Notice>{told && <Toast key={toldKey} message={told} />}</Notice>
        </div>
      </Screen>
      {opened && (
        <SpeciesSheet
          key={opened.id}
          opener={opener.current}
          species={opened}
          has={has(opened.id)}
          owned={ownedOf(opened.id)}
          holders={segment === 'family' ? holdersOf(opened.id) : undefined}
          onClose={close}
        />
      )}
    </Shell>
  );
}
