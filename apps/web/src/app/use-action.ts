import { useRef, useState } from 'preact/hooks';

type State = 'idle' | 'busy' | 'failed';

/**
 * Runs one action at a time. An action handles the answers it expects; anything it throws is a
 * failure, and `retry` runs the same action again.
 */
export function useAction() {
  const [state, setState] = useState<State>('idle');
  const busy = useRef(false);
  const last = useRef<(() => Promise<void>) | undefined>(undefined);

  const run = async (action: () => Promise<void>) => {
    // The state arrives with the next render; a second tap can come before.
    if (busy.current) return;
    busy.current = true;
    last.current = action;
    setState('busy');
    try {
      await action();
      setState('idle');
    } catch {
      setState('failed');
    } finally {
      busy.current = false;
    }
  };

  return {
    busy: state === 'busy',
    failed: state === 'failed',
    run,
    retry: () => last.current && run(last.current),
    dismiss: () => setState((current) => (current === 'failed' ? 'idle' : current)),
  };
}
