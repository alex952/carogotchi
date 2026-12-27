import { useLayoutEffect } from 'preact/hooks';

/** Tells whoever moves between screens, while `held`, that leaving has to wait for an answer. */
export function useHold(held: boolean, onHold: (held: boolean) => void): void {
  useLayoutEffect(() => {
    onHold(held);
    return () => onHold(false);
  }, [held, onHold]);
}
