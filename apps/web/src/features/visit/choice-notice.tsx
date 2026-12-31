import { FailureToast, Notice, RetryButton, Toast } from '../../app/notice';
import type { Message } from '../../app/toast-queue';
import type { useAction } from '../../app/use-action';

interface ChoiceNoticeProps {
  /** The read of the list. With something known to show, one that fails says nothing. */
  readonly reading: ReturnType<typeof useAction>;
  /** There is no list yet, not even an empty one. */
  readonly isUnknown: boolean;
  /** Why the last one that was touched cannot be chosen. */
  readonly reason: Message | undefined;
}

/**
 * What a sheet to choose from a list says, under it: out of what scrolls, and with its room kept, so
 * that no row moves.
 */
export function ChoiceNotice({ reading, isUnknown, reason }: ChoiceNoticeProps) {
  const failed = isUnknown && reading.failed;
  return (
    <>
      <Notice reveal={failed ? 'failed' : (reason?.text ?? false)}>
        {failed ? (
          <FailureToast error={reading.error} />
        ) : isUnknown ? (
          <p class="visually-hidden">Un momento…</p>
        ) : (
          reason && <Toast key={reason} message={reason} />
        )}
      </Notice>
      {failed && <RetryButton onRetry={reading.retry} />}
    </>
  );
}
