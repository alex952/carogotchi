import type { RefObject } from 'preact';
import { useLayoutEffect } from 'preact/hooks';

/** Marks what takes the focus of a control near it that goes away. */
export const FOCUS_HOME = { 'data-focus-home': '' };

/**
 * An action can take its own control away, and the browser then leaves the focus at the start of
 * the page. It goes to the nearest `FOCUS_HOME` instead: the first one inside the smallest part of
 * the screen that held the control and is still there.
 */
export function useKeptFocus(screen: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const root = screen.current;
    if (!root) return;
    /** What had the focus, and then what holds it, up to the screen. */
    let path: Element[] = [];
    const remember = ({ target }: FocusEvent) => {
      path = [];
      for (let at = target as Element | null; at && at !== root; at = at.parentElement) {
        path.push(at);
      }
    };
    const recover = () => {
      if (!path[0] || path[0].isConnected) return;
      const around = [...path.filter((element) => element.isConnected), root];
      path = [];
      if (document.activeElement !== document.body) return;
      const home = around
        .map((element) => element.querySelector<HTMLElement>('[data-focus-home]'))
        .find((element) => !!element);
      (home ?? root).focus({ preventScroll: true });
    };
    const changes = new MutationObserver(recover);
    changes.observe(root, { childList: true, subtree: true });
    root.addEventListener('focusin', remember);
    return () => {
      changes.disconnect();
      root.removeEventListener('focusin', remember);
    };
  }, [screen]);
}
