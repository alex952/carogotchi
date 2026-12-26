import { useEffect, useRef, useState } from 'preact/hooks';

type State = 'idle' | 'busy' | 'slow' | 'failed';

/** From here on, an answer that has not come is worth another try. */
export const SLOW_MS = 10_000;

/** The signal fires when the action is replaced by its retry or its screen goes away. */
type Action = (signal: AbortSignal) => Promise<void>;

/**
 * Runs one action at a time. An action handles the answers it expects; anything it throws is a
 * failure, and `retry` runs the same action again, also instead of one that is slow.
 */
export function useAction() {
  const [state, setState] = useState<State>('idle');
  const [error, setError] = useState<unknown>();
  // The state arrives with the next render; a second tap can come before.
  const current = useRef<AbortController | undefined>(undefined);
  const last = useRef<Action | undefined>(undefined);

  const start = async (action: Action) => {
    current.current?.abort();
    const controller = new AbortController();
    const isCurrent = () => current.current === controller;
    current.current = controller;
    last.current = action;
    setState('busy');
    const timer = setTimeout(() => isCurrent() && setState('slow'), SLOW_MS);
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

  useEffect(
    () => () => {
      current.current?.abort();
      current.current = undefined;
    },
    [],
  );

  return {
    busy: state === 'busy' || state === 'slow',
    slow: state === 'slow',
    failed: state === 'failed',
    /** What the last failure threw. */
    error,
    run: async (action: Action) => {
      if (!current.current) await start(action);
    },
    retry: () => last.current && start(last.current),
    dismiss: () => setState((now) => (now === 'failed' ? 'idle' : now)),
  };
}
