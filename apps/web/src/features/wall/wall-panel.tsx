import type { WallResponse, WallScope } from '@caromagotchi/contracts/wall';
import type { RefObject } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Button } from '../../app/button';
import { FailureToast, Notice, OpeningNotice, RetryButton } from '../../app/notice';
import { holdTabs } from '../../app/tab-hold';
import { useAction } from '../../app/use-action';
import type { useOwnRead } from '../../app/use-own-read';
import { useRefresh } from '../../app/use-refresh';
import { readWall, refreshWall } from './wall-api';
import { WallItem } from './wall-item';
import { appendPage, mergeFirstPage, type WallList, type WallMemory } from './wall-list';
import { tell } from './wall-text';

/** Those that fill a phone. */
const BOXES = 5;

const entriesIn = (panel: HTMLElement | null) => [
  ...(panel?.querySelectorAll<HTMLElement>('[data-entry]') ?? []),
];

/** The entry with that id, if it is on the page. */
export const entryIn = (panel: HTMLElement | null, id: string | undefined) =>
  entriesIn(panel).find(({ dataset }) => dataset.entry === id);

/** Where each entry is that has not gone up behind the segments, from the first one in view. */
function placesIn(panel: HTMLElement | null) {
  const segments = panel?.previousElementSibling?.getBoundingClientRect().bottom ?? 0;
  return entriesIn(panel)
    .map((element) => ({ id: element.dataset.entry, box: element.getBoundingClientRect() }))
    .filter(({ box }) => box.bottom > Math.max(0, segments))
    .map(({ id, box }) => ({ id, top: box.top }));
}

interface WallPanelProps {
  readonly scope: WallScope;
  readonly memory: WallMemory;
  /** The `tabpanel`, right after the segments. */
  readonly panel: RefObject<HTMLElement | null>;
  readonly read: ReturnType<typeof useOwnRead>;
  /** `id` is that of its Carogotchi, and `entry` is what was touched. */
  readonly onVisit: (id: string, entry: string) => void;
  /** To the tab Clan. */
  readonly onClan: () => void;
}

/** What there is in the segment of the screen. Nothing is read of the other ones. */
export function WallPanel({ scope, memory, panel, read, onVisit, onClan }: WallPanelProps) {
  const opening = useAction();
  const more = useAction({ givesUp: true });
  // The entries are kept outside: this renders them again.
  const [, setAnswers] = useState(0);
  const moreButton = useRef<HTMLButtonElement>(null);
  /** Where the entries were before the first page was put over them. */
  const places = useRef<ReturnType<typeof placesIn>>([]);
  /** What had the focus when «Ver más» was touched: in Safari it is not the button, which takes none. */
  const askedFrom = useRef<Element | null>(null);
  /** The first entry that «Ver más» has brought. */
  const brought = useRef<string | undefined>(undefined);
  /** «Reintentar» has been touched, and gives the focus back to «Ver más». */
  const retried = useRef(false);

  const keepList = (list: WallList) => {
    memory.lists[scope] = list;
    setAnswers((count) => count + 1);
  };

  const keepFirst = (answer: WallResponse) => {
    const shown = memory.lists[scope];
    if (shown && answer.serverNow < shown.serverNow) return;
    places.current = placesIn(panel.current);
    keepList(mergeFirstPage(shown, answer));
  };

  useEffect(() => {
    opening.run(() => read(() => readWall(scope), keepFirst));
  }, []);

  // A read that fails here changes nothing.
  useRefresh(() => {
    read(() => refreshWall(scope), keepFirst).catch(() => {});
  });

  // What comes in or goes away above does not move what is being looked at (R307). At the top of the
  // page that is the title, and the new entries are seen.
  useLayoutEffect(() => {
    const before = places.current;
    places.current = [];
    if (window.scrollY === 0) return;
    for (const { id, top } of before) {
      const entry = entryIn(panel.current, id);
      if (entry) return window.scrollBy(0, entry.getBoundingClientRect().top - top);
    }
  });

  const seeMore = () => {
    askedFrom.current = document.activeElement;
    more.run(async (signal) => {
      // Of now, also with «Reintentar»: a refresh may have changed it.
      const cursor = memory.lists[scope]?.nextCursor;
      if (!cursor) return;
      await read(
        () => readWall(scope, cursor),
        (page) => {
          const shown = memory.lists[scope];
          if (signal.aborted || shown?.nextCursor !== cursor) return;
          const next = appendPage(shown, page);
          keepList(next);
          brought.current = next.entries.slice(shown.entries.length).find(tell)?.id;
          // An entry comes under the finger, where the button was (R306).
          holdTabs();
        },
      );
    });
  };

  useLayoutEffect(() => {
    if (!brought.current) return;
    const entry = entryIn(panel.current, brought.current);
    brought.current = undefined;
    const active = document.activeElement;
    const isWhereItWas = active === moreButton.current || active === askedFrom.current;
    // The person has gone somewhere else meanwhile.
    if (active && active !== document.body && !isWhereItWas) return;
    const button = entry?.querySelector('button');
    // One that cannot be visited takes the focus only from here.
    if (entry && !button) entry.tabIndex = -1;
    (button ?? entry)?.focus({ preventScroll: true });
  });

  useLayoutEffect(() => {
    if (more.busy && retried.current) moreButton.current?.focus({ preventScroll: true });
    retried.current = false;
  }, [more.busy]);

  const list = memory.lists[scope];
  const items = (list?.entries ?? []).flatMap((entry) => {
    const told = tell(entry);
    return told ? [{ entry, told }] : [];
  });

  return (
    <>
      <OpeningNotice opening={opening} isEmpty={!list} />
      {!list && !opening.failed && (
        <div class="stack wall-list" aria-hidden="true">
          {Array.from({ length: BOXES }, (_, index) => (
            <div key={index} class="skeleton wall-box" />
          ))}
        </div>
      )}
      {list && items.length > 0 && (
        <ul class="list wall-list">
          {items.map(({ entry, told }) => (
            <WallItem
              key={entry.id}
              entry={entry}
              told={told}
              today={list.today}
              onVisit={() => entry.carogotchi && onVisit(entry.carogotchi.id, entry.id)}
            />
          ))}
        </ul>
      )}
      {list && !items.length && !list.nextCursor && (
        <div class="stack wall-empty">
          <p>Aún no ha pasado nada</p>
          <Button variant="primary" worksOffline focusHome onClick={onClan}>
            Visitar
          </Button>
        </div>
      )}
      {list?.nextCursor && (
        <div class="stack wall-more">
          <Notice compact reveal={more.failed && 'failed'} withButton>
            {more.failed ? (
              <FailureToast error={more.error} />
            ) : (
              more.busy && <p class="visually-hidden">Un momento…</p>
            )}
          </Notice>
          {more.failed ? (
            <RetryButton
              onRetry={() => {
                retried.current = true;
                more.retry();
              }}
            />
          ) : (
            // It says that it waits inside, because what is under it can be behind the bar.
            <Button control={moreButton} label="Ver más" pressed={more.busy} onClick={seeMore}>
              {more.busy ? 'Un momento…' : 'Ver más'}
            </Button>
          )}
        </div>
      )}
    </>
  );
}
