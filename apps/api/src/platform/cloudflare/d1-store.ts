import {
  type Guard,
  type NewFact,
  RetryableStoreError,
  type SqlValue,
  type Store,
  type VersionedTable,
} from '../../store/store';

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

    async commitBatch({ guards, statements, facts = [] }) {
      const checks = guards.map((guard) => guardStatement(db, guard));
      try {
        const results = await db.batch<{ seq: number }>([
          ...checks,
          ...statements.map(({ sql, params }) => db.prepare(sql).bind(...params)),
          ...facts.map((fact) => factStatement(db, fact)),
          db.prepare('DELETE FROM batch_guard'),
        ]);
        const first = checks.length + statements.length;
        return {
          facts: facts.map((fact, index) => {
            const seq = results[first + index]?.results[0]?.seq;
            if (seq === undefined) throw new Error('D1 returned no seq for a fact');
            return { ...fact, seq };
          }),
        };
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
      return holds(
        db,
        `${tableName(guard.table)} WHERE ${keyColumn(guard.table)} = ? AND version = ?`,
        [guard.id, guard.version],
      );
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
    case 'usageBelow':
      return holds(
        db,
        `(SELECT COALESCE(MAX(count), 0) AS total FROM daily_usage
          WHERE member_id = ? AND usage_type = ? AND clan_day = ?) AS used
         WHERE used.total < ?`,
        [guard.memberId, guard.usageType, guard.clanDay, guard.max],
      );
    case 'itemQuantityAtLeast':
      return holds(db, 'item_stacks WHERE member_id = ? AND item_id = ? AND quantity >= ?', [
        guard.memberId,
        guard.itemId,
        guard.min,
      ]);
    case 'carogotchisAtHomeBelow':
      return holds(
        db,
        `(SELECT COUNT(*) AS total FROM carogotchis WHERE member_id = ? AND resting = 0) AS home
         WHERE home.total < ?`,
        [guard.memberId, guard.max],
      );
    case 'nonEggAtHomeAtLeast':
      return holds(
        db,
        `(SELECT COUNT(*) AS total FROM carogotchis
          WHERE member_id = ? AND resting = 0 AND stage <> 'egg') AS home
         WHERE home.total >= ?`,
        [guard.memberId, guard.min],
      );
    default:
      throw new Error(`Unknown guard: ${(guard as Guard).name}`);
  }
}

/** The column that identifies a row for `versionIs`. */
const keyColumn = (table: VersionedTable): string => (table === 'streaks' ? 'member_id' : 'id');

/** D1 runs its batches one at a time, so the next `seq` cannot be taken twice (AD-40). */
function factStatement(db: D1Database, fact: NewFact): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO activity (seq, id, type, actor_member_id, actor_family_id, carogotchi_id,
         other_carogotchi_id, owner_member_id, owner_family_id, origin, clan_day, occurred_at,
         recorded_at, payload)
       SELECT COALESCE(MAX(seq), 0) + 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? FROM activity
       RETURNING seq`,
    )
    .bind(
      fact.id,
      fact.type,
      fact.actorMemberId,
      fact.actorFamilyId,
      fact.carogotchiId,
      fact.otherCarogotchiId,
      fact.ownerMemberId,
      fact.ownerFamilyId,
      fact.origin,
      fact.clanDay,
      fact.occurredAt,
      fact.recordedAt,
      JSON.stringify(fact.payload),
    );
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
