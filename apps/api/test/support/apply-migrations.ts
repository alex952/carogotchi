import { applyD1Migrations } from 'cloudflare:test';
import { testEnv } from './env';

// Idempotent: only migrations not yet recorded are applied.
await applyD1Migrations(testEnv.DB, testEnv.TEST_MIGRATIONS);
