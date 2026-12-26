import { beforeAll, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../support/app';
import { testEnv } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import {
  createD1Store,
  type Guard,
  guards,
  PUBLIC_ACTION,
  runWithRetry,
  type Statement,
  type Store,
} from '../support/seams';

// A table that exists only for these tests; each test works on its own rows.
const TABLE = 'test_counters';

beforeAll(async () => {
  await testEnv.DB.prepare(
    `CREATE TABLE IF NOT EXISTS ${TABLE} (id TEXT PRIMARY KEY, value INTEGER NOT NULL, version INTEGER NOT NULL) STRICT`,
  ).run();
});

const store = (): Store => createD1Store(testEnv.DB);

const insert = (id: string, value = 0): Statement => ({
  sql: `INSERT INTO ${TABLE} (id, value, version) VALUES (?, ?, 1)`,
  params: [id, value],
});

const increment = (id: string): Statement => ({
  sql: `UPDATE ${TABLE} SET value = value + 1, version = version + 1 WHERE id = ?`,
  params: [id],
});

async function newRow(): Promise<string> {
  const id = crypto.randomUUID();
  await store().commitBatch({ guards: [], statements: [insert(id)] });
  return id;
}

async function read(id: string) {
  const rows = await store().query<{ value: number; version: number }>(
    `SELECT value, version FROM ${TABLE} WHERE id = ?`,
    [id],
  );
  return rows[0];
}

/** One whole command: read, then commit guarded by the version that was read. */
async function addOne(id: string): Promise<void> {
  const row = await read(id);
  if (!row) throw new Error(`row ${id} is missing`);
  await store().commitBatch({
    guards: [guards.versionIs(TABLE, id, row.version)],
    statements: [increment(id)],
  });
}

const failure = (promise: Promise<unknown>): Promise<Error> =>
  promise.then(
    () => {
      throw new Error('expected the operation to fail');
    },
    (error: Error) => error,
  );

const staleCommit = (id: string) =>
  store().commitBatch({ guards: [guards.versionIs(TABLE, id, 999)], statements: [increment(id)] });

describe('commitBatch', () => {
  it('E01-REQ-17, E01-REQ-119: commits every statement when the guards hold', async () => {
    const id = await newRow();
    const other = crypto.randomUUID();

    await store().commitBatch({
      guards: [guards.versionIs(TABLE, id, 1)],
      statements: [increment(id), insert(other, 7)],
    });

    expect(await read(id)).toEqual({ value: 1, version: 2 });
    expect(await read(other)).toEqual({ value: 7, version: 1 });
  });

  it('E01-REQ-17: a false version guard saves nothing', async () => {
    const id = await newRow();
    const other = crypto.randomUUID();

    await expect(
      store().commitBatch({
        guards: [guards.versionIs(TABLE, id, 999)],
        statements: [insert(other), increment(id)],
      }),
    ).rejects.toThrow();

    expect(await read(id)).toEqual({ value: 0, version: 1 });
    expect(await read(other)).toBeUndefined();
  });

  it('E01-REQ-17: a later statement that breaks a unique key rolls back the earlier ones', async () => {
    const id = await newRow();

    await expect(
      store().commitBatch({ guards: [], statements: [increment(id), insert(id)] }),
    ).rejects.toThrow();

    expect(await read(id)).toEqual({ value: 0, version: 1 });
  });

  it('E01-REQ-17: leaves batch_guard empty and keeps working after a failed guard', async () => {
    const id = await newRow();
    await expect(staleCommit(id)).rejects.toThrow();

    await addOne(id);

    expect(await read(id)).toEqual({ value: 1, version: 2 });
    const left = await testEnv.DB.prepare('SELECT COUNT(*) AS n FROM batch_guard').first('n');
    expect(left).toBe(0);
  });

  it('E01-REQ-17: two commits against the same version, only one wins', async () => {
    const id = await newRow();
    const commit = () =>
      store().commitBatch({
        guards: [guards.versionIs(TABLE, id, 1)],
        statements: [increment(id)],
      });

    const results = await Promise.allSettled([commit(), commit()]);

    expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(await read(id)).toEqual({ value: 1, version: 2 });
  });

  it('E01-REQ-120: a guard is a name plus data, without SQL', () => {
    const guard = guards.versionIs(TABLE, 'row', 1);

    expect(JSON.parse(JSON.stringify(guard))).toEqual(guard);
    expect(guard.name).toBe('versionIs');
    expect(JSON.stringify(guard)).not.toMatch(/\b(select|insert|update|delete)\b/i);
  });

  it('E01-REQ-120: rejects a guard that is not a named one and saves nothing', async () => {
    const id = await newRow();

    await expect(
      store().commitBatch({
        // Deliberate: data that would hold for `versionIs`, under a name that does not exist.
        guards: [{ ...guards.versionIs(TABLE, id, 1), name: 'nonsense' } as unknown as Guard],
        statements: [increment(id)],
      }),
    ).rejects.toThrow('nonsense');

    expect(await read(id)).toEqual({ value: 0, version: 1 });
  });

  it('E01-REQ-120: rejects SQL smuggled in the table of a guard and saves nothing', async () => {
    const id = await newRow();
    // Escapes the quoted identifier and makes a stale guard true.
    const table = `${TABLE}" WHERE 1 = 1 OR "id" = ? OR version = ?) --`;

    await expect(
      store().commitBatch({
        guards: [guards.versionIs(table, id, 999)],
        statements: [increment(id)],
      }),
    ).rejects.toThrow('table');

    expect(await read(id)).toEqual({ value: 0, version: 1 });
  });

  it('E01-REQ-121: a failed guard and a repeated unique key give the same error type', async () => {
    const id = await newRow();

    const guardError = await failure(staleCommit(id));
    const uniqueError = await failure(
      store().commitBatch({ guards: [], statements: [insert(id)] }),
    );
    const otherError = await failure(
      store().commitBatch({
        guards: [],
        statements: [{ sql: 'INSERT INTO no_such_table (id) VALUES (?)', params: ['x'] }],
      }),
    );

    expect(uniqueError.constructor).toBe(guardError.constructor);
    expect(guardError.constructor, 'must be a specific error class').not.toBe(Error);
    expect(otherError.constructor, 'other failures are not retryable').not.toBe(
      guardError.constructor,
    );
  });
});

describe('retrying a command', () => {
  it('E01-REQ-18: repeats from the read and succeeds on the third attempt', async () => {
    const id = await newRow();
    let attempts = 0;

    await runWithRetry(async () => {
      attempts += 1;
      if (attempts < 3) await staleCommit(id);
      else await addOne(id);
    });

    expect(attempts).toBe(3);
    expect(await read(id)).toEqual({ value: 1, version: 2 });
  });

  it('E01-REQ-18: gives up with `conflict` after exactly 3 attempts', async () => {
    const id = await newRow();
    const command = vi.fn(() => staleCommit(id));

    await expect(runWithRetry(command)).rejects.toMatchObject({ code: 'conflict' });

    expect(command).toHaveBeenCalledTimes(3);
  });

  it('E01-REQ-18: a repeated unique key is retried too', async () => {
    const id = await newRow();
    const command = vi.fn(() => store().commitBatch({ guards: [], statements: [insert(id)] }));

    await expect(runWithRetry(command)).rejects.toMatchObject({ code: 'conflict' });

    expect(command).toHaveBeenCalledTimes(3);
  });

  it('E01-REQ-18: does not retry any other failure', async () => {
    const command = vi.fn(async () => {
      throw new Error('boom');
    });

    await expect(runWithRetry(command)).rejects.toThrow('boom');

    expect(command).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a stale guard', staleCommit],
    [
      'a repeated unique key',
      (id: string) => store().commitBatch({ guards: [], statements: [insert(id)] }),
    ],
  ])(
    'E01-REQ-18, E01-REQ-143: a command route retries %s, then answers 409',
    async (_name, commit) => {
      const id = await newRow();
      const handler = vi.fn(async () => {
        await commit(id);
        return Response.json({ ok: true });
      });
      const app = buildApp({
        routes: [{ method: 'POST', path: '/api/test/command', action: PUBLIC_ACTION, handler }],
      });

      const response = await app.request('/api/test/command', { method: 'POST' });

      await expectEnvelope(response, 409, 'conflict');
      expect(handler).toHaveBeenCalledTimes(3);
    },
  );

  it('E01-REQ-17, E01-REQ-18: two simultaneous commands on one row lose no change', async () => {
    const id = await newRow();

    await Promise.all([runWithRetry(() => addOne(id)), runWithRetry(() => addOne(id))]);

    expect(await read(id)).toEqual({ value: 2, version: 3 });
  });

  it('E01-REQ-17, E01-REQ-18: ten simultaneous commands stay coherent', async () => {
    const id = await newRow();

    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () => runWithRetry(() => addOne(id))),
    );

    const done = results.filter((r) => r.status === 'fulfilled').length;
    for (const result of results) {
      if (result.status === 'rejected') expect(result.reason).toMatchObject({ code: 'conflict' });
    }
    expect(done).toBeGreaterThan(0);
    expect(await read(id)).toEqual({ value: done, version: done + 1 });
  });
});
