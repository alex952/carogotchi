import { isApiError } from './api-client';
import { useAlive } from './use-alive';

interface OwnReadRules {
  /** Whose screen it is. */
  readonly memberId: string;
  /** The session in this browser is now of another profile. */
  readonly onSomebodyElse: () => void;
  /** The session is over. */
  readonly onClosed: (error: unknown) => void;
}

/**
 * Reads what says of which Member it is, and gives it to `keep` if it is that of the screen. Nothing
 * is done with an answer that comes when the screen is no longer there. Throws what says nothing
 * about the session.
 */
export function useOwnRead({ memberId, onSomebodyElse, onClosed }: OwnReadRules) {
  const alive = useAlive();
  return async <Answer extends { readonly memberId: string }>(
    get: () => Promise<Answer>,
    keep: (answer: Answer) => void,
  ): Promise<void> => {
    try {
      const answer = await get();
      if (!alive.current) return;
      if (answer.memberId !== memberId) return onSomebodyElse();
      keep(answer);
    } catch (error) {
      if (!alive.current) return;
      if (isApiError(error, 'unauthenticated')) onClosed(error);
      else if (isApiError(error, 'forbidden')) onSomebodyElse();
      else throw error;
    }
  };
}
