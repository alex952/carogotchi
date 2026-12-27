/**
 * A new pass inherits the shared-device history of the pass that the browser presents (E01-REQ-132,
 * 149 and 150; AD-12, AD-14 and AD-24). What makes it visible is the short life of a session on a
 * shared device: 30 minutes without use.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { Browser, DEVICE, newBrowser, SESSION } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { createProfile, redeem, release } from '../support/entry-and-me';
import { historyOf } from '../support/families';
import { rows, update } from '../support/inspect';
import { MINUTE, seedEntry } from '../support/pin-session';
import { CODE_A, CODE_B, DAY, login, PIN, seedWorld, type World, withPass } from '../support/world';

beforeEach(resetDatabase);

/** A phone whose pass has seen those Members, each at the given instant. */
async function phoneSeen(entries: (world: World) => [string, number][]) {
  const world = await seedWorld();
  const phone = newBrowser();
  const pass = await withPass(phone, world.familyA.id, world.codeA.id);
  for (const [memberId, at] of entries(world)) await seedEntry(pass.id, memberId, at);
  return { world, phone, pass };
}

const both = (world: World): [string, number][] => [
  [world.kid.id, TEST_NOW - DAY],
  [world.admin.id, TEST_NOW - 2 * DAY],
];

async function newPassOf(phone: Browser) {
  const passes = await rows('device_passes');
  const hashes = passes.filter((p) => p.status === 'active');
  expect(hashes, 'one active pass for this phone').toHaveLength(1);
  expect(phone.jar.get(DEVICE)).toBeDefined();
  return String(hashes[0]?.id);
}

const entriesOf = async (passId: string) =>
  (await historyOf(passId)).map((row) => `${row.member_id} ${row.last_entered_at}`).sort();

const asEntries = (entries: [string, number][]) => entries.map(([id, at]) => `${id} ${at}`).sort();

/** After 31 minutes without use: 401 on a shared device, 200 on a personal one. */
async function idleStatus(phone: Browser) {
  phone.app.clock.advance(31 * MINUTE);
  return (await phone.get('/api/me')).status;
}

describe('redeeming a code again on a device', () => {
  it.each(['released', 'annulled', 'active'])(
    'E01-REQ-132: copies the history of the %s pass of the cookie, with its instants, and keeps it on the old one',
    async (status) => {
      const { world, phone, pass } = await phoneSeen(both);
      if (status !== 'active') {
        await update('device_passes', pass.id, { status, ended_at: TEST_NOW });
      }

      expect((await redeem(phone, CODE_A)).status).toBe(200);

      expect(await entriesOf(await newPassOf(phone))).toEqual(asEntries(both(world)));
      expect(await entriesOf(pass.id)).toEqual(asEntries(both(world)));
    },
  );

  it.each(['released', 'annulled'])(
    'E01-REQ-132, E01-REQ-149: after a %s pass, a session of one of its Members still lasts 30 minutes unused',
    async (status) => {
      const { world, phone, pass } = await phoneSeen(both);
      await update('device_passes', pass.id, { status, ended_at: TEST_NOW });
      await redeem(phone, CODE_A);
      expect((await login(phone, world.kid.id, PIN)).status).toBe(200);

      expect(await idleStatus(phone)).toBe(401);
    },
  );

  it('E01-REQ-132, E01-REQ-149: entering twice, «Otra familia» and the code again keep the device shared, through the routes', async () => {
    const world = await seedWorld();
    const phone = newBrowser();
    await redeem(phone, CODE_A);
    await login(phone, world.kid.id, PIN);
    await login(phone, world.admin.id, PIN);

    for (let time = 1; time <= 2; time += 1) {
      await release(phone);
      await redeem(phone, CODE_A);
    }
    expect((await login(phone, world.kid.id, PIN)).status).toBe(200);

    expect(await idleStatus(phone)).toBe(401);
  });

  it('E01-REQ-132: the code of another Family carries the history over too', async () => {
    const { world, phone, pass } = await phoneSeen(both);
    await update('device_passes', pass.id, { status: 'released', ended_at: TEST_NOW });

    await redeem(phone, CODE_B);
    expect((await login(phone, world.other.id, PIN)).status).toBe(200);

    expect(await idleStatus(phone)).toBe(401);
  });

  it('E01-REQ-132: a new profile on the inherited pass opens a session of a shared device', async () => {
    const { phone } = await phoneSeen(both);
    await release(phone);
    await redeem(phone, CODE_A);

    expect((await createProfile(phone)).status).toBe(201);

    expect(await idleStatus(phone)).toBe(401);
  });

  it('E01-REQ-132: a device without a previous pass starts as a personal one', async () => {
    const world = await seedWorld();
    const phone = newBrowser();

    await redeem(phone, CODE_A);
    expect(await historyOf(await newPassOf(phone))).toEqual([]);
    await login(phone, world.kid.id, PIN);

    expect(await idleStatus(phone)).toBe(200);
  });

  it.each([
    ['no device cookie', undefined],
    ['an unknown token in the device cookie', 'A'.repeat(43)],
  ])(
    'E01-REQ-132: with %s nothing is inherited from the pass of another device',
    async (_name, token) => {
      const { phone: tablet, world, pass } = await phoneSeen(both);
      const phone = new Browser(tablet.app, token ? { [DEVICE]: token } : {});

      await redeem(phone, CODE_A);
      const added = (await rows('device_passes')).find((p) => p.id !== pass.id);
      expect(await historyOf(String(added?.id))).toEqual([]);
      await login(phone, world.kid.id, PIN);

      expect(await idleStatus(phone)).toBe(200);
      expect(await entriesOf(pass.id), 'the other device keeps its own').toEqual(
        asEntries(both(world)),
      );
    },
  );

  it('E01-REQ-132: the session cookie alone brings no history', async () => {
    const { phone, world, pass } = await phoneSeen(both);
    await login(phone, world.kid.id, PIN);
    phone.jar.delete(DEVICE);
    expect(phone.jar.has(SESSION)).toBe(true);

    await redeem(phone, CODE_A);

    const added = (await rows('device_passes')).find((p) => p.id !== pass.id);
    expect(await historyOf(String(added?.id))).toEqual([]);
  });

  it.each([
    ['exactly 30 days', 30 * DAY, 401],
    ['30 days and 1 ms', 30 * DAY + 1, 200],
  ])(
    'E01-REQ-132: an inherited entry %s before the last use of the session answers accordingly (AD-24)',
    async (_name, ago, status) => {
      const { world, phone } = await phoneSeen((w) => [[w.admin.id, TEST_NOW - ago]]);
      await release(phone);
      await redeem(phone, CODE_A);
      await login(phone, world.kid.id, PIN);

      expect(await idleStatus(phone)).toBe(status);
    },
  );

  it('E01-REQ-132: the window counts back from the last use of the session, not from now', async () => {
    const { world, phone } = await phoneSeen((w) => [[w.admin.id, TEST_NOW - 29 * DAY]]);
    await release(phone);
    await redeem(phone, CODE_A);
    await login(phone, world.kid.id, PIN);

    phone.app.clock.advance(2 * DAY);

    expect((await phone.get('/api/me')).status).toBe(401);
  });
});
