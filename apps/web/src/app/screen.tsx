import type { ComponentChildren } from 'preact';
import { useId, useLayoutEffect, useRef } from 'preact/hooks';

import { HELD_WITH_TABS, keepFocus } from './tab-hold';
import { FOCUS_HOME, useKeptFocus } from './use-kept-focus';

interface ScreenProps {
  readonly title: string;
  readonly children: ComponentChildren;
  /** Above the title. */
  readonly before?: ComponentChildren;
  /** The title is only for screen readers. */
  readonly hideTitle?: boolean;
  /** The title can be given the focus, and takes that of a control that goes away. */
  readonly focusableTitle?: boolean;
  /** Puts the title inside what is above the rest, in the place of `before`. */
  readonly frame?: (title: ComponentChildren) => ComponentChildren;
  /** Takes no touch while the bar of the tabs takes none (`holdTabs`). */
  readonly holdsWithTabs?: boolean;
  /** Its buttons take no touch for a moment (`settling`), and one beside them moves no focus either. */
  readonly settling?: boolean;
}

/**
 * Moves the focus to itself when it appears: a screen reader announces the title, and the first Tab
 * goes to the first control, even if that one is above the title.
 */
export function Screen({
  title,
  before,
  hideTitle = false,
  focusableTitle = false,
  frame,
  holdsWithTabs = false,
  settling = false,
  children,
}: ScreenProps) {
  const main = useRef<HTMLElement>(null);
  const titleId = useId();
  // Without scrolling: a screen opens at its top, or where its message is.
  useLayoutEffect(() => main.current?.focus({ preventScroll: true }), []);
  useKeptFocus(main);
  const heading = (
    <h1
      id={titleId}
      class={hideTitle ? 'visually-hidden' : frame ? 'title' : undefined}
      tabIndex={focusableTitle ? -1 : undefined}
      {...(focusableTitle && FOCUS_HOME)}
    >
      {title}
    </h1>
  );
  return (
    <main
      ref={main}
      class="screen"
      tabIndex={-1}
      aria-labelledby={titleId}
      onMouseDown={settling ? keepFocus : undefined}
      {...(holdsWithTabs && HELD_WITH_TABS)}
    >
      {frame ? (
        frame(heading)
      ) : (
        <>
          {before}
          {heading}
        </>
      )}
      {children}
    </main>
  );
}
