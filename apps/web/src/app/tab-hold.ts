import { DOUBLE_TOUCH_MS } from './use-settled';

let until = 0;

/**
 * A sheet or a question is closing because the person has chosen something: the second tap of a
 * double one could fall on the bar of the tabs, which was under it. The Carodex holds its segments
 * and cards for the same time, a question that opens under the finger, its buttons, and Clan, all of it.
 */
export function holdTabs(): void {
  until = performance.now() + DOUBLE_TOUCH_MS;
}

/** `clicks` is the `detail` of the click: 0 from the keyboard, which is never held. */
export const isTabHeld = (clicks: number): boolean => clicks > 0 && performance.now() < until;

/** As `onClickCapture` of what is held for the same time as the tabs. */
export const dropHeld = (event: MouseEvent): void => {
  if (isTabHeld(event.detail)) event.stopPropagation();
};
