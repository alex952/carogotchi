import type { Me } from '@caromagotchi/contracts/auth';
import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { MeButton } from '../../app/avatar';
import { Notice, Toast } from '../../app/notice';
import { Screen } from '../../app/screen';
import { Segments, segmentId } from '../../app/segments';
import { Shell, type Tab } from '../../app/shell';
import { holdTabs } from '../../app/tab-hold';
import { TOAST_MS } from '../../app/toast-queue';
import { useExpiry } from '../../app/use-expiry';
import { useOwnRead } from '../../app/use-own-read';
import { useSettled } from '../../app/use-settled';
import { useToasts } from '../../app/use-toasts';
import type { ClanArrival } from '../clan/clan-screen';
import { RankingPanel } from './ranking-panel';
import type { WallMemory, WallSegment } from './wall-list';
import { entryIn, WallPanel } from './wall-panel';

/**
 * How the Muro opens: as Clan after a visit that it opened, at the top of `segment` from «Mientras no
 * estabas», or as it was left for anything else.
 */
export type WallArrival = ClanArrival | 'segment' | 'as-it-was';

const SEGMENTS: readonly { readonly segment: WallSegment; readonly word: string }[] = [
  { segment: 'family', word: 'Familia' },
  { segment: 'clan', word: 'Clan' },
  { segment: 'ranking', word: 'Ranking' },
];

interface WallScreenProps {
  readonly me: Me;
  readonly tabs: readonly Tab[];
  /** That of this Member. */
  readonly memory: WallMemory;
  readonly arrival: WallArrival;
  /** `arrival` has been taken. */
  readonly onArrived: () => void;
  /** To «Yo». */
  readonly onMe: () => void;
  readonly onVisit: (id: string) => void;
  /** To the tab Clan. */
  readonly onClan: () => void;
  /** The session in this browser is now of another profile. */
  readonly onSomebodyElse: () => void;
  /** The session is over. */
  readonly onClosed: (error: unknown) => void;
}

/** «Muro»: what has happened in the Family and in the Clan, and the friendly ranking of the Families. */
export function WallScreen({
  me,
  tabs,
  memory,
  arrival,
  onArrived,
  onMe,
  onVisit,
  onClan,
  onSomebodyElse,
  onClosed,
}: WallScreenProps) {
  const [segment, setSegment] = useState(memory.segment);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const tabId = useId();
  /** As it opened: whoever keeps it forgets it at once. */
  const arrived = useRef(arrival).current;
  const settled = useSettled();
  const { told, toldKey, tell } = useToasts(
    !settled,
    arrived === 'gone' ? { said: { text: 'Ya no está' }, wins: [] } : undefined,
  );
  useExpiry(told, () => tell(), TOAST_MS);
  const read = useOwnRead({ memberId: me.id, onSomebodyElse, onClosed });

  // Before the one below, which takes the page there.
  useLayoutEffect(() => {
    onArrived();
    if (arrived === 'as-it-was') return;
    // From another screen: the second touch of a double one would open «Yo» or an entry (R306).
    holdTabs();
    if (arrived !== 'card') memory.scrolls[segment] = 0;
  }, []);

  // Each segment keeps its own scroll. Written down as it moves, because whatever takes the place of
  // the screen, such as a session that ends, has already moved the page.
  useLayoutEffect(() => {
    window.scrollTo(0, memory.scrolls[segment]);
    const keep = () => {
      memory.scrolls[segment] = window.scrollY;
    };
    window.addEventListener('scroll', keep);
    return () => window.removeEventListener('scroll', keep);
  }, [segment]);

  // After the focus that `Screen` takes. The tab «Muro» leaves it there.
  useLayoutEffect(() => {
    if (arrived === 'as-it-was' || arrived === 'top') return;
    const opener = arrived === 'card' ? entryIn(panel.current, memory.opened) : undefined;
    const target =
      opener?.querySelector('button') ?? document.getElementById(segmentId(tabId, segment));
    target?.focus({ preventScroll: true });
  }, []);

  const choose = (next: WallSegment) => {
    if (next === segment) return;
    memory.scrolls[segment] = window.scrollY;
    memory.segment = next;
    setSegment(next);
  };

  return (
    <Shell tabs={tabs}>
      <Screen
        title={segment === 'clan' ? me.clanName : 'Muro'}
        holdsWithTabs
        before={
          <div class="row">
            <MeButton avatarId={me.avatarId} onClick={onMe} />
          </div>
        }
      >
        <Segments
          label="Muro"
          segments={SEGMENTS}
          current={segment}
          panelId={panelId}
          tabId={tabId}
          onChoose={choose}
        />
        <div
          ref={panel}
          id={panelId}
          class="stack"
          role="tabpanel"
          aria-labelledby={segmentId(tabId, segment)}
        >
          {segment === 'ranking' ? (
            <RankingPanel memory={memory} read={read} />
          ) : (
            <WallPanel
              key={segment}
              scope={segment}
              memory={memory}
              panel={panel}
              read={read}
              onVisit={(id, entry) => {
                memory.opened = entry;
                onVisit(id);
              }}
              onClan={onClan}
            />
          )}
        </div>
        {/* Over the bar, wherever the list is, and under no entry. */}
        <div class="said">
          <Notice>{told && <Toast key={toldKey} message={told} />}</Notice>
        </div>
      </Screen>
    </Shell>
  );
}
