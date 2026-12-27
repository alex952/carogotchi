/** What the tests of slice B of story 1.2 (administration) share. Routes come from contract.yaml. */
import {
  createFamilyResponseSchema,
  familyCodeSchema,
  issueFamilyCodeResponseSchema,
} from '@caromagotchi/contracts/clan';
import { expect } from 'vitest';
import { type AppOptions, buildApp } from './app';
import { Browser, newBrowser } from './browser';
import { testEnv } from './env';
import { seedRoles, signInAs } from './families';
import { expectOk, withPass } from './world';

export const createFamily = (browser: Browser, name: unknown) =>
  browser.post('/api/families', { name });
export const issueCode = (browser: Browser, familyId: string) =>
  browser.post(`/api/families/${familyId}/code/issue`, {});
export const annulCode = (browser: Browser, familyId: string) =>
  browser.post(`/api/families/${familyId}/code/annul`, {});
export const closeSessions = (browser: Browser, familyId: string) =>
  browser.post(`/api/families/${familyId}/sessions/close`, {});
export const listFamilies = (browser: Browser) => browser.get('/api/admin/families');
export const listMembers = (browser: Browser, familyId: string) =>
  browser.get(`/api/families/${familyId}/members`);
export const setRole = (browser: Browser, memberId: string, role: unknown) =>
  browser.post(`/api/members/${memberId}/role`, { role });
export const renameClan = (browser: Browser, clanName: unknown) =>
  browser.post('/api/clan/rename', { clanName });

export type Roles = Awaited<ReturnType<typeof seedRoles>>;

/** A name that is not one of `seedWorld`. */
export const NEW_FAMILY = 'Olivo Seis';
export const NEW_CLAN_NAME = 'Los Almendros';

/** `seedRoles` and a phone on which the clan admin is signed in. */
export async function asClanAdmin(options: AppOptions = {}, pin: 'recent' | 'stale' = 'recent') {
  const world = await seedRoles();
  const admin = newBrowser(options);
  const signedIn = await signInAs(admin, world.admin, world.codeA.id, pin);
  return { world, admin, adminPass: signedIn.pass, adminSession: signedIn.session };
}

/** The same browser on another app, for a store or a clock of the test's own. */
export const sameBrowser = (browser: Browser, options: AppOptions) =>
  new Browser(buildApp(options), Object.fromEntries(browser.jar));

/** A phone of that Member, signed in, on the app of `browser`. */
export async function phoneOf(
  browser: Browser,
  member: { id: string; family_id: string },
  familyCodeId: string,
) {
  const phone = new Browser(browser.app);
  return { phone, ...(await signInAs(phone, member, familyCodeId)) };
}

/** A new phone on the app of `browser` that holds only a pass of the Family. */
export async function passOf(browser: Browser, familyId: string, familyCodeId: string) {
  const phone = new Browser(browser.app);
  return { phone, pass: await withPass(phone, familyId, familyCodeId) };
}

/** The complete code as the API sent it, without parsing it into another shape. */
export async function issuedCode(response: Response): Promise<string> {
  const { familyCode } = await expectOk(response, issueFamilyCodeResponseSchema);
  return familyCodeSchema.parse(familyCode);
}

export const createdFamily = (response: Response) =>
  expectOk(response, createFamilyResponseSchema, 201);

export async function redeemStatus(browser: Browser, code: string): Promise<number> {
  const phone = new Browser(browser.app);
  return (await phone.post('/api/device-pass/redeem', { code })).status;
}

/** While `run` runs, no security event can be saved. */
export async function withoutSecurityRecord(run: () => Promise<void>) {
  await testEnv.DB.prepare(
    "CREATE TRIGGER refuse_events BEFORE INSERT ON security_events BEGIN SELECT RAISE(ABORT, 'refused by the test'); END",
  ).run();
  try {
    await run();
  } finally {
    await testEnv.DB.prepare('DROP TRIGGER refuse_events').run();
  }
}

/** The status and, of a refusal, the code. */
export async function answerOf(response: Response): Promise<string> {
  if (response.status < 300) return String(response.status);
  const body = (await response.clone().json()) as { error: { code: string } };
  return `${response.status} ${body.error.code}`;
}

export const expectAnswer = async (response: Response, answer: string) =>
  expect(await answerOf(response)).toBe(answer);
