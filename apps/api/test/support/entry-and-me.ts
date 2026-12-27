/** What the tests of slice A of story 1.2 (entry and «Yo») share. Routes come from contract.yaml. */
import { type Me, meSchema } from '@caromagotchi/contracts/auth';
import { validationFailedDetailsSchema } from '@caromagotchi/contracts/errors';
import { expect } from 'vitest';
import { type Browser, newBrowser } from './browser';
import { expectEnvelope } from './envelope';
import { signInAs } from './families';
import { expectedPinHmac, rowById, rows } from './inspect';
import { expectOk, seedWorld, type World, withPass } from './world';

export const createProfile = (browser: Browser, body: unknown = NEW_PROFILE) =>
  browser.post('/api/profiles', body);
export const release = (browser: Browser) => browser.post('/api/device-pass/release', {});
export const updateProfile = (browser: Browser, body: unknown) =>
  browser.post('/api/me/profile', body);
export const verifyPin = (browser: Browser, pin: unknown) =>
  browser.post('/api/me/pin/verify', { pin });
export const changePin = (browser: Browser, currentPin: unknown, newPin: unknown) =>
  browser.post('/api/me/pin/change', { currentPin, newPin });
export const redeem = (browser: Browser, code: string) =>
  browser.post('/api/device-pass/redeem', { code });

export const NEW_PROFILE = { displayName: 'Dora', avatarId: 'avatar-3', pin: '8305' };

/** A new world and a phone that holds a valid pass of the first Family, without a session. */
export async function phoneWithPass() {
  const world = await seedWorld();
  const phone = newBrowser();
  const pass = await withPass(phone, world.familyA.id, world.codeA.id);
  return { world, phone, pass };
}

/** A new world and a phone on which that person of it is signed in. */
export async function signedInAs(who: 'admin' | 'kid' = 'kid', pin: 'recent' | 'stale' = 'recent') {
  const world = await seedWorld();
  const phone = newBrowser();
  return {
    world,
    phone,
    member: world[who],
    ...(await signInAs(phone, world[who], world.codeA.id, pin)),
  };
}

/** `Me` as the API sent it: parsing with the schema would normalise the names in it. */
export async function rawMe(response: Response, status = 200): Promise<Me> {
  const text = await response.clone().text();
  await expectOk(response, meSchema, status);
  return JSON.parse(text) as Me;
}

export const expectedMe = (
  world: World,
  member: { id: string; displayName: string; avatarId: string; role?: Me['role'] },
) => ({
  role: 'member',
  ...member,
  family: { id: world.familyA.id, name: world.familyA.name },
  clanName: world.clan.name,
  mustChoosePin: false,
});

export async function expectStoredPin(memberId: string, pin: string) {
  const row = await rowById('members', memberId);
  const salt = String(row?.pin_salt);
  expect(row?.pin_hmac, 'the PIN is stored as AD-27 says').toBe(
    await expectedPinHmac(memberId, salt, pin),
  );
}

export async function expectInvalid(response: Response, fields: string[]) {
  const { error } = await expectEnvelope(response, 422, 'validation_failed');
  expect([...validationFailedDetailsSchema.parse(error.details).fields].sort()).toEqual(fields);
}

/** An error code without `details`: in particular, never `attemptsLeft`. */
export async function expectCode(response: Response, status: number, code: string, where = code) {
  const { error } = await expectEnvelope(response, status, code);
  expect(error.details, `${where}: no details`).toBeUndefined();
}

export const memberNamed = async (name: string) =>
  (await rows('members')).find((row) => row.display_name === name);
