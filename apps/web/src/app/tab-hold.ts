import { DOUBLE_TOUCH_MS } from './use-settled';

let until = 0;

/**
 * A sheet or a question is closing because the person has chosen something: the second tap of a
 * double one could fall on the bar of the tabs, which was under it. What else could be under the
 * finger takes no touch for the same time with `HELD_WITH_TABS`.
 */
export function holdTabs(ms = DOUBLE_TOUCH_MS): void {
  until = performance.now() + ms;
}

/** `clicks` is the `detail` of the click: 0 from the keyboard, which is never held. */
const isTabHeld = (clicks: number): boolean => clicks > 0 && performance.now() < until;

/**
 * The browser gives the focus to what is pressed before its click comes, or takes it away where there is
 * nothing. As `onMouseDown` of what drops a touch: the focus stays where the screen has put it (R384).
 */
export const keepFocus = (event: MouseEvent): void => event.preventDefault();

/** What is held for the same time as the tabs: neither its clicks nor its presses do anything. */
export const HELD_WITH_TABS = {
  onClickCapture: (event: MouseEvent) => {
    if (isTabHeld(event.detail)) event.stopPropagation();
  },
  onMouseDownCapture: (event: MouseEvent) => {
    if (isTabHeld(event.detail)) keepFocus(event);
  },
};
