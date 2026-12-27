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
      return holds(db, `${tableName(guard.table)} WHERE id = ? AND version = ?`, [
        guard.id,
        guard.version,
      ]);
    case 'statusIs':
      return holds(db, `${tableName(guard.table)} WHERE id = ? AND status = ?`, [
        guard.id,
        guard.status,
      ]);
    case 'credentialIs':
      return holds(db, "members WHERE id = ? AND status = 'active' AND pin_hmac = ?", [
        guard.memberId,
        guard.pinHmac,
      ]);
    case 'memberActive':
      return guard.role === undefined
        ? holds(db, "members WHERE id = ? AND status = 'active'", [guard.memberId])
        : holds(db, "members WHERE id = ? AND status = 'active' AND role = ?", [
            guard.memberId,
            guard.role,
          ]);
    case 'activeMembersBelow':
      return holds(
        db,
        `(SELECT COUNT(*) AS total FROM members WHERE family_id = ? AND status = 'active') AS active
         WHERE active.total < ?`,
        [guard.familyId, guard.max],
      );
    default:
      throw new Error(`Unknown guard: ${(guard as Guard).name}`);
  }
}

/** Inserts 1 when `rows` finds one and 0, which aborts the batch, when it does not. */
function holds(db: D1Database, rows: string, params: readonly SqlValue[]): D1PreparedStatement {
  return db
    .prepare(`INSERT INTO batch_guard (ok) SELECT EXISTS (SELECT 1 FROM ${rows})`)
    .bind(...params);
}

/**
 * A table name cannot be a bound parameter. Its type is already a closed list; this also stops a
 * value that got past the compiler.
 */
function tableName(table: string): string {
  if (!/^[a-z_]+$/.test(table)) throw new Error('Invalid guard table name');
  return `"${table}"`;
}
