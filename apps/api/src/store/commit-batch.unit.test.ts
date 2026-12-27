import { describe, expect, it } from 'vitest';
import { ConflictError, runWithRetry } from './commit-batch';
import { RetryableStoreError } from './store';

describe('runWithRetry', () => {
  it('tells only the third attempt that it is the last one', async () => {
    const told: boolean[] = [];

    await expect(
      runWithRetry(async (lastAttempt) => {
        told.push(lastAttempt);
        throw new RetryableStoreError('Collides');
      }),
    ).rejects.toThrow(ConflictError);

    expect(told).toEqual([false, false, true]);
  });
});
