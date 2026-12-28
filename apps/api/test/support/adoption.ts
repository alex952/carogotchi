/** Steps and checks that the tests of story 2.2 share. Seeds and calls are in `carogotchis.ts`. */
import {
  careResponseSchema,
  carogotchiResponseSchema,
  myCarogotchisSchema,
  stateChangedDetailsSchema,
} from '@caromagotchi/contracts/carogotchi';
import { expect } from 'vitest';
import type { AppOptions } from './app';
import { type Browser, newBrowser } from './browser';
import { facts, listMine } from './carogotchis';
import { expectEnvelope } from './envelope';
import { rowById, rows } from './inspect';
import { expectOk, seedWorld, withSession } from './world';

/** A new world and a phone on which the kid of the first Family is signed in. */
export async function kidAtHome(options: AppOptions = {}) {
  const world = await seedWorld();
  const phone = newBrowser(options);
  const { session } = await withSession(phone, world.kid, world.codeA.id);
  return { world, phone, session, kid: world.kid };
}

export const listed = async (browser: Browser) =>
  expectOk(await listMine(browser), myCarogotchisSchema);
export const adopted = (response: Response) => expectOk(response, carogotchiResponseSchema, 201);
export const hatched = (response: Response) => expectOk(response, carogotchiResponseSchema);
export const cared = (response: Response) => expectOk(response, careResponseSchema);

/** The status and the body as the API sent them: parsing with a schema would normalise names. */
export async function answer(response: Response) {
  const text = await response.text();
  return { status: response.status, body: JSON.parse(text) as Record<string, unknown> };
}

/** The same, and the answer must be a success. */
export async function success(response: Response, status = 200) {
  const found = await answer(response);
  expect(found.status, JSON.stringify(found.body)).toBe(status);
  return found;
}

export async function expectStateChanged(response: Response, reason: string) {
  const { error } = await expectEnvelope(response, 409, 'state_changed');
  expect(stateChangedDetailsSchema.parse(error.details)).toEqual({ reason });
}

/** What the game holds. A refused command leaves every one of these as it was. */
export async function gameRows() {
  return {
    carogotchis: await rows('carogotchis'),
    grants: await rows('grants'),
    stacks: await rows('item_stacks'),
    activity: await facts(),
    receipts: await rows('command_receipts'),
    usage: await rows('daily_usage'),
  };
}

/** The same and the security record: all that a command of the game may write. */
export const everything = async () => ({
  ...(await gameRows()),
  events: await rows('security_events'),
});

/** The row of a Carogotchi. */
export async function stored(id: string) {
  const row = await rowById('carogotchis', id);
  if (!row) throw new Error('the Carogotchi is gone');
  return row;
}

export const usageOf = async (memberId: string) =>
  (await rows('daily_usage')).filter((row) => row.member_id === memberId);

export const factTypes = async () =>
  (await facts()).map((fact) => (fact as { type?: string }).type);
