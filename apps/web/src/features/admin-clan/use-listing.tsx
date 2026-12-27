import { useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { FailureToast, Notice, RetryButton } from '../../app/notice';
import { useAction } from '../../app/use-action';

/**
 * A list of the server that is read again after each change. What was read before stays meanwhile.
 * `onRefused` receives the answers after which there is nothing to list, and `onPinRequired`, for a
 * list that needs a recent PIN, the one that asks for it.
 */
export function useListing<Item>(
  find: () => Promise<readonly Item[]>,
  onRefused: (error: unknown) => void,
  onPinRequired?: (readAgain: () => void) => void,
) {
  const [items, setItems] = useState<readonly Item[]>();
  const { busy, slow, failed, error, run, retry, cancel } = useAction();

  const read = (): void => {
    cancel();
    run(async (signal) => {
      try {
        const found = await find();
        if (!signal.aborted) setItems(found);
      } catch (refusal) {
        if (signal.aborted) return;
        if (onPinRequired && isApiError(refusal, 'pin_required')) return onPinRequired(read);
        if (!isApiError(refusal, 'unauthenticated', 'forbidden')) throw refusal;
        onRefused(refusal);
      }
    });
  };

  /** How the reading goes, to show above the list. */
  const status = (
    <>
      <Notice reveal={failed && 'failed'}>
        {failed && <FailureToast error={error} />}
        {busy && !items && <p>Un momento…</p>}
      </Notice>
      {(failed || slow) && <RetryButton onRetry={retry} />}
    </>
  );

  return { items, failed, read, status };
}
