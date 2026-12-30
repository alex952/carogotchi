import { useLayoutEffect, useRef } from 'preact/hooks';

/**
 * Whether the screen is still there, for an answer that can come when it is not. A layout effect,
 * because the clean-up of any other runs some time after the next screen is painted, and an answer
 * that came in between would act on it.
 */
export function useAlive(): { current: boolean } {
  const alive = useRef(true);
  useLayoutEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  return alive;
}
