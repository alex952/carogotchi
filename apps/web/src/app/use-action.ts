import { useCallback, useEffect, useRef, useState } from 'preact/hooks';

type State = 'idle' | 'busy' | 'slow' | 'failed';

/** From here on, an answer that has not come is worth another try. */
export const SLOW_MS = 10_000;

/** The signal fires when nobody waits for the action any more. */
type Action = (signal: AbortSignal) => Promise<void>;

/** Resolves when nobody waits for the action any more. */
export const givenUp = (signal: AbortSignal): Promise<undefined> =>
  new Promise((resolve) => signal.addEventListener('abort', () => resolve(undefined)));

/**
 * Runs one action at a time. An action handles the answers it expects; anything it throws is a
 * failure, and `retry` runs the same action again, also instead of one that is slow. With `givesUp`
 * there is no slow state: an action without an answer by then has failed.
 */
export function useAction({ givesUp = false } = {}) {
  const [state, setState] = useState<State>('idle');
  const [error, setError] = useState<unknown>();
  // The state arrives with the next render; a second tap can come before.
  const current = useRef<AbortController | undefined>(undefined);
  const last = useRef<Action | undefined>(undefined);

  const abandon = useCallback(() => {
    current.current?.abort();
    current.current = undefined;
  }, []);

  const start = async (action: Action) => {
    abandon();
    const controller = new AbortController();
    const isCurrent = () => current.current === controller;
    current.current = controller;
    last.current = action;
    setState('busy');
    const timer = setTimeout(() => {
      if (!isCurrent()) return;
      if (!givesUp) return setState('slow');
      abandon();
      setError(undefined);
      setState('failed');
    }, SLOW_MS);
    let next: State = 'idle';
    try {
      await action(controller.signal);
    } catch (thrown) {
      next = 'failed';
      if (isCurrent()) setError(thrown);
    }
    clearTimeout(timer);
    if (!isCurrent()) return;
    current.current = undefined;
    setState(next);
  };

  useEffect(() => abandon, [abandon]);

  const cancel = useCallback(() => {
    abandon();
    setState('idle');
  }, [abandon]);

  return {
    busy: state === 'busy' || state === 'slow',
    slow: state === 'slow',
    failed: state === 'failed',
    /** What the last failure threw. Nothing if it was given up without an answer. */
    error,
    run: async (action: Action) => {
      if (!current.current) await start(action);
    },
    retry: () => last.current && start(last.current),
    /** Forgets the action, whatever its state. The server may carry it out all the same. */
    cancel,
    dismiss: () => setState((now) => (now === 'failed' ? 'idle' : now)),
  };
}
