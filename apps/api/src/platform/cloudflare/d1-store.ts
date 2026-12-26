import { type Guard, RetryableStoreError, type SqlValue, type Store } from '../../store/store';

const RETRYABLE = /CHECK constraint failed: batch_guard_ok|UNIQUE constraint failed/;

export function createD1Store(db: D1Database): Store {
  return {
    async query<Row>(sql: string, params: readonly SqlValue[] = []) {
      const { results } = await db
        .prepare(sql)
        .bind(...params)
        .all<Row>();
      return results;
    },

    async commitBatch({ guards, statements }) {
      const checks = guards.map((guard) => guardStatement(db, guard));
      try {
        await db.batch([
          ...checks,
          ...statements.map(({ sql, params }) => db.prepare(sql).bind(...params)),
          db.prepare('DELETE FROM batch_guard'),
        ]);
      } catch (error) {
        if (error instanceof Error && RETRYABLE.test(error.message)) {
          throw new RetryableStoreError('Batch rejected', { cause: error });
        }
        throw error;
      }
    },

    async ping() {
      await db.prepare('SELECT COUNT(*) AS pending FROM batch_guard').all();
    },
  };
}

function guardStatement(db: D1Database, guard: Guard): D1PreparedStatement {
  switch (guard.name) {
    case 'versionIs':
      return db
        .prepare(
          `INSERT INTO batch_guard (ok) SELECT EXISTS (SELECT 1 FROM ${tableName(guard.table)} WHERE id = ? AND version = ?)`,
        )
        .bind(guard.id, guard.version);
    default:
      throw new Error(`Unknown guard: ${guard.name}`);
  }
}

/** A table name cannot be a bound parameter, so it is checked before it reaches the SQL. */
function tableName(table: string): string {
  if (!/^[a-z_]+$/.test(table)) throw new Error('Invalid guard table name');
  return `"${table}"`;
}
