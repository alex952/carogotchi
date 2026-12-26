export type SqlValue = string | number | null;

export interface Statement {
  readonly sql: string;
  readonly params: readonly SqlValue[];
}

/**
 * The row `id` of `table` still has this `version`. Guarded tables have both columns.
 * `table` holds only lower-case letters and underscores; the adapter rejects anything else.
 */
export interface VersionIs {
  readonly name: 'versionIs';
  readonly table: string;
  readonly id: string;
  readonly version: number;
}

export type Guard = VersionIs;

export interface Batch {
  readonly guards: readonly Guard[];
  readonly statements: readonly Statement[];
}

export interface Store {
  query<Row>(sql: string, params?: readonly SqlValue[]): Promise<Row[]>;
  /** Atomic: throws `RetryableStoreError` and saves nothing when a guard or unique key fails. */
  commitBatch(batch: Batch): Promise<void>;
  /** Reads the database; fails when it is unreachable or not migrated. */
  ping(): Promise<void>;
}

export class RetryableStoreError extends Error {
  override readonly name = 'RetryableStoreError';
}
