import type { RefObject } from 'preact';
import { useLayoutEffect } from 'preact/hooks';

/** Marks what takes the focus of a control near it that goes away. */
export const FOCUS_HOME = { 'data-focus-home': '' };

const HOME = '[data-focus-home]';

/** Those in it, in order. A notice that says nothing is no place to leave anybody. */
const homesIn = (element: Element): HTMLElement[] =>
  [element, ...element.querySelectorAll(HOME)].filter(
    (home): home is HTMLElement =>
      home instanceof HTMLElement && home.matches(HOME) && home.textContent !== '',
  );

/** Something that held the focus, with what stood beside it, the nearest first. */
interface Held {
  readonly element: Element;
  readonly next: readonly Element[];
  readonly previous: readonly Element[];
}

const holding = (element: Element): Held => {
  const all = [...(element.parentElement?.children ?? [])];
  const at = all.indexOf(element);
  return { element, next: all.slice(at + 1), previous: all.slice(0, at).reverse() };
};

const isBefore = (element: Element, other: Element): boolean =>
  !!(other.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_PRECEDING);

/**
 * `path` goes from the control up to `root`, without it. An item of a list leaves the focus to the
 * next one, or to the one before if it was the last. Anything else leaves it to the `FOCUS_HOME`
 * before it, or else the first one, in the smallest part of the screen that is still there.
 */
function nearestHome(path: readonly Held[], root: Element): HTMLElement {
  const gone = path.findLastIndex(({ element }) => !element.isConnected);
  const lost = path[gone];
  if (lost?.element.matches('li')) {
    for (const item of [...lost.next, ...lost.previous]) {
      const [home] = item.isConnected ? homesIn(item) : [];
      if (home) return home;
    }
  }
  for (let index = gone; index < path.length; index += 1) {
    const homes = homesIn(path[index + 1]?.element ?? root);
    const before = path[index]?.previous.find(({ isConnected }) => isConnected);
    const passed = homes.filter(
      (home) => before && (before.contains(home) || isBefore(home, before)),
    );
    const home = passed.at(-1) ?? homes[0];
    if (home) return home;
  }
  return root as HTMLElement;
}

/**
 * An action can take its own control away, and the browser then leaves the focus at the start of
 * the page. It goes to the nearest `FOCUS_HOME` instead, once nothing covers the screen, and from
 * there to another one if that one is left empty.
 */
export function useKeptFocus(screen: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const root = screen.current;
    if (!root) return;
    let path: Held[] = [];
    const remember = ({ target }: FocusEvent) => {
      path = [];
      for (let at = target as Element | null; at && at !== root; at = at.parentElement) {
        path.push(holding(at));
      }
    };
    const recover = (changes: readonly MutationRecord[]) => {
      const control = path[0]?.element;
      if (!control || root.closest('[hidden]')) return;
      // What took the focus says nothing any more, such as a notice whose answer has come.
      if (document.activeElement === control && control.matches(HOME) && !control.textContent) {
        return nearestHome(path, root).focus({ preventScroll: true });
      }
      if (document.activeElement !== document.body) return;
      if (!control.isConnected) return nearestHome(path, root).focus({ preventScroll: true });
      // An item that changes its place in a list loses the focus, and nothing else is wrong.
      const hasMoved = changes.some(({ removedNodes }) =>
        [...removedNodes].some((node) => node.contains(control)),
      );
      if (hasMoved && control instanceof HTMLElement) control.focus({ preventScroll: true });
    };
    // The whole page, because what covers a screen is not inside it.
    const observer = new MutationObserver(recover);
    observer.observe(document.body, { childList: true, subtree: true });
    root.addEventListener('focusin', remember);
    return () => {
      observer.disconnect();
      root.removeEventListener('focusin', remember);
    };
  }, [screen]);
}
