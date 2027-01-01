import { testEnv } from './env';

// Children first, because of the foreign keys.
export const TABLES = [
  'command_receipts',
  'daily_usage',
  'grants',
  'streaks',
  'item_stacks',
  'activity',
  'activity_seen',
  'visits',
  'friendships',
  'carogotchis',
  'security_events',
  'device_pass_members',
  'sessions',
  'device_passes',
  'member_retirements',
  'members',
  'family_codes',
  'families',
  'clans',
];

/** The migration of the triggers of `activity`, which refuse to change or delete a fact (AD-8). */
const appendOnly = () => {
  const migration = testEnv.TEST_MIGRATIONS.find(({ name }) => name.includes('append_only'));
  if (!migration) throw new Error('no migration with the triggers of activity');
  return migration.queries;
};

/**
 * Empties the domain tables. Only here are the triggers of `activity` taken away, and they are back
 * before anybody else can write. Call it in `beforeEach`: tests of one file share the database. The
 * migrations are already applied (`apply-migrations.ts`), and each file has its own database.
 */
export async function resetDatabase(): Promise<void> {
  await testEnv.DB.batch(
    [
      'DROP TRIGGER activity_no_update',
      'DROP TRIGGER activity_no_delete',
      ...TABLES.map((table) => `DELETE FROM ${table}`),
      ...appendOnly(),
    ].map((sql) => testEnv.DB.prepare(sql)),
  );
}
