import { testEnv } from './env';

// Children first, because of the foreign keys.
export const TABLES = [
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

/**
 * Empties the domain tables. Call it in `beforeEach`: tests of one file share the database. The
 * migrations are already applied (`apply-migrations.ts`), and each file has its own database.
 */
export async function resetDatabase(): Promise<void> {
  await testEnv.DB.batch(TABLES.map((table) => testEnv.DB.prepare(`DELETE FROM ${table}`)));
}
