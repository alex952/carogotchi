import type { ComponentChildren } from 'preact';
import { useId, useLayoutEffect, useRef } from 'preact/hooks';

import { useKeptFocus } from './use-kept-focus';

interface ScreenProps {
  readonly title: string;
  readonly children: ComponentChildren;
  /** Above the title. */
  readonly before?: ComponentChildren;
}

/**
 * Moves the focus to itself when it appears: a screen reader announces the title, and the first Tab
 * goes to the first control, even if that one is above the title.
 */
export function Screen({ title, before, children }: ScreenProps) {
  const main = useRef<HTMLElement>(null);
  const titleId = useId();
  // Without scrolling: a screen opens at its top, or where its message is.
  useLayoutEffect(() => main.current?.focus({ preventScroll: true }), []);
  useKeptFocus(main);
  return (
    <main ref={main} class="screen" tabIndex={-1} aria-labelledby={titleId}>
      {before}
      <h1 id={titleId}>{title}</h1>
      {children}
    </main>
  );
}
