import { useRef } from 'preact/hooks';
import { HELD_WITH_TABS, holdTabs } from './tab-hold';

interface SegmentsProps<Segment extends string> {
  /** The name of the `tablist`. */
  readonly label: string;
  readonly segments: readonly { readonly segment: Segment; readonly word: string }[];
  readonly current: Segment;
  /** The id of the `tabpanel` that all of them have, and what the ids of the tabs start with. */
  readonly panelId: string;
  readonly tabId: string;
  readonly onChoose: (segment: Segment) => void;
}

/** The id of the tab of a segment, which names the `tabpanel`. */
export const segmentId = (tabId: string, segment: string): string => `${tabId}-${segment}`;

/**
 * The parts of a screen, one at a time: a single stop for Tab, and the arrows change it at once. As the
 * bar, they take no touch for a moment when the screen opens under the finger (D-E05-66). Nor does
 * the screen, which has to be `holdsWithTabs`, once one of them has been touched (R433). The current one
 * takes the focus of a control that goes away.
 */
export function Segments<Segment extends string>({
  label,
  segments,
  current,
  panelId,
  tabId,
  onChoose,
}: SegmentsProps<Segment>) {
  const tabRefs = useRef<Partial<Record<Segment, HTMLButtonElement | null>>>({});

  const onKeyDown = (event: KeyboardEvent) => {
    const at = segments.findIndex(({ segment }) => segment === current);
    const count = segments.length;
    const to = {
      ArrowLeft: (at + count - 1) % count,
      ArrowRight: (at + 1) % count,
      Home: 0,
      End: count - 1,
    }[event.key];
    const next = to === undefined ? undefined : segments[to]?.segment;
    if (!next) return;
    event.preventDefault();
    tabRefs.current[next]?.focus({ preventScroll: true });
    onChoose(next);
  };

  return (
    <div
      class="segments"
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      {...HELD_WITH_TABS}
    >
      {segments.map(({ segment, word }) => {
        const isCurrent = segment === current;
        return (
          <button
            key={segment}
            ref={(element) => {
              tabRefs.current[segment] = element;
            }}
            id={segmentId(tabId, segment)}
            type="button"
            role="tab"
            class="button segment"
            aria-selected={isCurrent}
            aria-controls={panelId}
            tabIndex={isCurrent ? 0 : -1}
            data-focus-home={isCurrent ? '' : undefined}
            onClick={() => {
              // Each one has its own scroll: what comes under the finger may be «Yo» or a card.
              if (!isCurrent) holdTabs();
              onChoose(segment);
            }}
          >
            {word}
          </button>
        );
      })}
    </div>
  );
}
