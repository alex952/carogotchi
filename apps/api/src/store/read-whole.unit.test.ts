import { describe, expect, it } from 'vitest';
import { ROW_LIMIT, readWhole, readWholeByIds } from './read-whole';
import type { SqlValue, Store } from './store';

/** A store that answers every query with `count` rows, and what it was asked. */
function storeWith(count: number) {
  const asked: { sql: string; params: readonly SqlValue[] }[] = [];
  const store = {
    query: async (sql: string, params: readonly SqlValue[]) => {
      asked.push({ sql, params });
      return Array.from({ length: count }, () => ({}));
    },
  } as unknown as Store;
  return { store, asked };
}

describe('reading every row', () => {
  it('gives them all below the limit, which the query carries', async () => {
    const { store, asked } = storeWith(ROW_LIMIT - 1);

    expect(await readWhole(store, 'SELECT id FROM things')).toHaveLength(ROW_LIMIT - 1);
    expect(asked).toEqual([{ sql: 'SELECT id FROM things LIMIT 20000', params: [] }]);
  });

  it('throws at the limit, because some may be missing', async () => {
    await expect(readWhole(storeWith(ROW_LIMIT).store, 'SELECT id FROM things')).rejects.toThrow();
  });

  it('asks for the ids in groups of 90 at most, and for nothing without ids', async () => {
    const { store, asked } = storeWith(1);
    const ids = Array.from({ length: 181 }, (_, index) => `id-${index}`);
    const sqlFor = (marks: string) => `SELECT id FROM things WHERE id IN (${marks}) AND at < ?`;

    expect(await readWholeByIds(store, ids, sqlFor, [7])).toHaveLength(3);
    expect(asked.map(({ params }) => params.length)).toEqual([91, 91, 2]);
    expect(asked.flatMap(({ params }) => params.slice(0, -1))).toEqual(ids);
    expect(asked.every(({ sql, params }) => sql.split('?').length - 1 === params.length)).toBe(
      true,
    );
    expect(await readWholeByIds(store, [], sqlFor, [7])).toEqual([]);
    expect(asked).toHaveLength(3);
  });
});
