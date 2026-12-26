import { env } from 'cloudflare:workers';
import { expect, it } from 'vitest';
import { RetryableStoreError } from '../../store/store';
import { createD1Store } from './d1-store';

it('leaves a CHECK failure other than the guard one as it is', async () => {
  await env.DB.exec('CREATE TABLE things (total INTEGER NOT NULL CHECK (total >= 0))');

  const failure = createD1Store(env.DB).commitBatch({
    guards: [],
    statements: [{ sql: 'INSERT INTO things VALUES (-1)', params: [] }],
  });

  await expect(failure).rejects.toThrow('CHECK constraint failed');
  await expect(failure).rejects.not.toBeInstanceOf(RetryableStoreError);
});
