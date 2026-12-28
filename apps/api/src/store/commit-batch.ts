import { RetryableStoreError } from './store';

const MAX_ATTEMPTS = 3;

export class ConflictError extends Error {
  override readonly name = 'ConflictError';
  readonly code = 'conflict';
}

/**
 * `command` must read, decide and commit, so that every attempt decides on fresh data. It is told
 * when no other attempt will follow.
 */
export async function runWithRetry<Result>(
  command: (lastAttempt: boolean) => Promise<Result>,
): Promise<Result> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await command(attempt === MAX_ATTEMPTS);
    } catch (error) {
      if (!(error instanceof RetryableStoreError)) throw error;
      if (attempt === MAX_ATTEMPTS) {
        throw new ConflictError('Command kept colliding', { cause: error });
      }
    }
  }
}
