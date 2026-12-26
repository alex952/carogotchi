/** Fresh credentials of the clan admin, obtained as the operator does (CONTRACTS-1.5.md). */
import { type APIRequestContext, type APIResponse, expect } from '@playwright/test';
import { localOperatorToken } from './operator-token';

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

/** The name of the clan admin, which another run or a person may have chosen. */
async function adminName(api: APIRequestContext, origin: string, code: string): Promise<string> {
  const redeemed = await api.post('/api/device-pass/redeem', {
    headers: { origin },
    data: { code },
  });
  await json(redeemed, 200);
  // Passed by hand: a `Secure` cookie is not sent over http by this request context.
  const pass = redeemed
    .headersArray()
    .filter((h) => h.name.toLowerCase() === 'set-cookie')
    .map((h) => h.value.split(';')[0] as string)
    .find((pair) => pair.startsWith('__Host-device='));
  const { profiles } = await json<{ profiles: { displayName: string }[] }>(
    await api.get('/api/profiles', { headers: { cookie: pass as string } }),
    200,
  );
  const names = profiles.map((p) => p.displayName);
  if (names.includes(ADMIN_NAME)) return ADMIN_NAME;
  expect(
    names,
    'the local Clan was started by hand: empty the local D1 or keep one profile',
  ).toHaveLength(1);
  return names[0] as string;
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
    return { ...body, adminName: await adminName(api, origin, body.familyCode) };
  }

  const started = await api.post('/api/operator/bootstrap', {
    headers,
    data: { familyName: FAMILY_NAME, adminDisplayName: ADMIN_NAME, adminAvatarId: 'avatar-1' },
  });
  const body = await json<{ familyCode: string; temporaryPin: string }>(started, 201);
  return { ...body, adminName: ADMIN_NAME };
}
