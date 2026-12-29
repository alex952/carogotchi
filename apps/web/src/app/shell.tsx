import type { ComponentChildren } from 'preact';
import { GiftDot } from './item-icon';
import { isTabHeld } from './tab-hold';
import { TabIcon } from './tab-icon';
import type { TabIconName } from './tab-icon-maps';

export interface Tab {
  readonly label: string;
  readonly icon: TabIconName;
  /** There is something new behind it: `news` is what its name adds, such as «hay cosas nuevas». */
  readonly news?: string;
  readonly current: boolean;
  readonly onSelect: () => void;
}

interface ShellProps {
  /** Those that exist. With only one there is no bar, and no room kept for it. */
  readonly tabs: readonly Tab[];
  readonly children: ComponentChildren;
}

/** The frame of the pages with tabs. */
export function Shell({ tabs, children }: ShellProps) {
  return (
    <>
      {children}
      {tabs.length > 1 && (
        <nav class="tab-bar">
          {/* Not a `Button`: without connection a tab still shows what was read. */}
          {tabs.map(({ label, icon, news, current, onSelect }) => (
            <button
              key={label}
              type="button"
              class="tab"
              aria-label={news && `${label}, ${news}`}
              aria-current={current ? 'page' : undefined}
              onClick={({ detail }) => {
                if (!isTabHeld(detail)) onSelect();
              }}
            >
              <span class="tab-icon">
                <TabIcon name={icon} />
                {news && <GiftDot />}
              </span>
              {label}
            </button>
          ))}
        </nav>
      )}
    </>
  );
}
