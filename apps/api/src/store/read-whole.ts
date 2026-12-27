/** Reads for figures that would be wrong if a row were missing. */
import type { SqlValue, Store } from './store';

/** Far more than a Clan has. */
export const ROW_LIMIT = 20_000;

/** D1 takes 100 parameters per query: this leaves room for some besides the ids. */
const IDS_PER_QUERY = 90;

/** Every row of `sql`, which comes without a `LIMIT`. It throws rather than leave one out. */
export async function readWhole<Row>(
  store: Store,
  sql: string,
  params: readonly SqlValue[] = [],
): Promise<Row[]> {
  const rows = await store.query<Row>(`${sql} LIMIT ${ROW_LIMIT}`, params);
  if (rows.length >= ROW_LIMIT) throw new Error(`A query reached its limit of ${ROW_LIMIT} rows`);
  return rows;
}

/** The same for a list of ids of any length. `sqlFor` has the marks of the ids before any other. */
export async function readWholeByIds<Row>(
  store: Store,
  ids: readonly string[],
  sqlFor: (marks: string) => string,
  params: readonly SqlValue[] = [],
): Promise<Row[]> {
  const groups: (readonly string[])[] = [];
  for (let from = 0; from < ids.length; from += IDS_PER_QUERY) {
    groups.push(ids.slice(from, from + IDS_PER_QUERY));
  }
  const found = await Promise.all(
    groups.map((group) => readWhole<Row>(store, sqlFor(marksFor(group)), [...group, ...params])),
  );
  return found.flat();
}

/** As many `?` as values, for an `IN`. */
export const marksFor = (values: readonly unknown[]): string => values.map(() => '?').join(', ');
