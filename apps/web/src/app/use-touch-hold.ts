import { useState } from 'preact/hooks';
import { holdTabs } from './tab-hold';
import { useExpiry } from './use-expiry';
import { DOUBLE_TOUCH_MS } from './use-settled';

/**
 * For a screen that takes no touch for a moment because something has just closed over it, or gone from
 * it: whether that is so now, for `holdsWithTabs` of `Screen`, and what starts it, also for the bar.
 */
export function useTouchHold(): readonly [boolean, () => void] {
  /** A new object each time, so that the time starts again. */
  const [since, setSince] = useState<object>();
  useExpiry(since, () => setSince(undefined), DOUBLE_TOUCH_MS);
  const hold = () => {
    holdTabs();
    setSince({});
  };
  return [!!since, hold];
}
