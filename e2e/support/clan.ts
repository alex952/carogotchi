/** Fresh credentials of the clan admin, obtained as the operator does (CONTRACTS-1.5.md). */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { type APIRequestContext, type APIResponse, expect } from '@playwright/test';
import { localOperatorToken } from './operator-token';

const API = path.resolve(import.meta.dirname, '../../apps/api');

/** Invented names of the Clan that these tests start on an empty database. */
const FAMILY_NAME = 'Caro Uno';
const ADMIN_NAME = 'Alba';

export interface Credentials {
  familyCode: string;
  temporaryPin: string;
  adminName: string;
}

async function json<T>(response: APIResponse, status: number): Promise<T> {
  expect(response.status(), `${response.url()}: ${await response.text()}`).toBe(status);
  return (await response.json()) as T;
}

let knownAdminName: string | undefined;

/**
 * The name of the clan admin, which another run or a person may have chosen. No answer without a
 * session tells who that is, and that is on purpose, so this reads the local database.
 */
function adminName(): string {
  if (knownAdminName) return knownAdminName;
  const sql = "SELECT display_name FROM members WHERE role = 'clan_admin'";
  const output = execFileSync(
    path.join(API, 'node_modules/.bin/wrangler'),
    ['d1', 'execute', 'DB', '--local', '--json', '--command', sql],
    { cwd: API, encoding: 'utf8' },
  );
  const name: unknown = JSON.parse(output)[0]?.results[0]?.display_name;
  if (typeof name !== 'string') throw new Error('no clan admin in the local database');
  knownAdminName = name;
  return name;
}

/**
 * Starts the Clan on an empty database; on a used one, asks for a new temporary PIN and code.
 * It closes the sessions of the clan admin, so the tests that use it cannot run in parallel.
 */
export async function freshClanAdmin(
  api: APIRequestContext,
  baseURL: string,
): Promise<Credentials> {
  const origin = new URL(baseURL).origin;
  const headers = { origin, authorization: `Bearer ${localOperatorToken()}` };

  const reset = await api.post('/api/operator/reset-clan-admin', {
    headers,
    data: { issueFamilyCode: true },
  });
  if (reset.status() !== 409) {
    const body = await json<{ familyCode: string; temporaryPin: string }>(reset, 200);
    return { ...body, adminName: adminName() };
  }

  const started = await api.post('/api/operator/bootstrap', {
    headers,
    data: { familyName: FAMILY_NAME, adminDisplayName: ADMIN_NAME, adminAvatarId: 'avatar-1' },
  });
  const body = await json<{ familyCode: string; temporaryPin: string }>(started, 201);
  knownAdminName = ADMIN_NAME;
  return { ...body, adminName: ADMIN_NAME };
}
