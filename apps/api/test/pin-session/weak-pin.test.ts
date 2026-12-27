/** "Moderate" weak PINs: exactly the families of the ruling of story 1.4, and nothing else. */
import {
  bootstrapResponseSchema,
  emptySchema,
  resetClanAdminResponseSchema,
} from '@caromagotchi/contracts/clan';
import { beforeEach, describe, expect, it } from 'vitest';
import { newBrowser, setCookies } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import {
  onlyRow,
  snapshotExceptPassRenewal,
  snapshotExceptRenewal,
  update,
} from '../support/inspect';
import { clockOf, lockState, MINUTE } from '../support/pin-session';
import { isWeakPin } from '../support/seams';
import { seedMember } from '../support/seed';
import { hookedStore } from '../support/store-hooks';
import {
  bootstrap,
  expectOk,
  login,
  resetClanAdmin,
  seedWorld,
  withPass,
  withSession,
} from '../support/world';

beforeEach(resetDatabase);

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const REPEATED = DIGITS.map((d) => String(d).repeat(4));
const run = (start: number, step: number) =>
  DIGITS.slice(0, 4)
    .map((i) => (start + step * i + 40) % 10)
    .join('');
/** Up or down one by one, where 9 to 0 and 0 to 9 are steps too. */
const SEQUENCES = DIGITS.flatMap((d) => [run(d, 1), run(d, -1)]);
const YEARS = Array.from({ length: 200 }, (_, i) => String(1900 + i));
const COMMON = ['1212', '1122', '2580', '0852', '1313', '6969', '1004'];
const WEAK = new Set([...REPEATED, ...SEQUENCES, ...YEARS, ...COMMON]);

const NOT_WEAK = [
  '2468',
  '1357',
  '2323',
  '1221',
  '3141',
  '2512',
  // Just outside each family.
  '1899',
  '2100',
  '1235',
  '0124',
  '4320',
  '0986',
  '8902',
  '1110',
  '0001',
  '2122',
  '1213',
  '1123',
  '2581',
  '1005',
  '6968',
  '3131',
  '9696',
  '4001',
  '0258',
];

/** A kid's phone, with a temporary PIN: the only route of this story that sets one. */
async function choosing() {
  const world = await seedWorld();
  await update('members', world.kid.id, { pin_temporary: 1, pin_failed_count: 3 });
  const phone = newBrowser();
  await withSession(phone, world.kid, world.codeA.id);
  return { world, phone };
}

const choose = (browser: ReturnType<typeof newBrowser>, newPin: unknown) =>
  browser.post('/api/me/pin/choose', { newPin });

describe('choosing a weak PIN', () => {
  it('E01-REQ-25: the samples of the ruling belong where the test puts them', () => {
    for (const pin of ['1234', '4321', '7890', '0987', '8901', '9012', '1098', '2109', '0000']) {
      expect(WEAK.has(pin), pin).toBe(true);
    }
    for (const pin of NOT_WEAK) expect(WEAK.has(pin), pin).toBe(false);
  });

  it.each([
    ['every repetition', REPEATED],
    ['every sequence, around the ends too', SEQUENCES],
    ['every common PIN', COMMON],
    ['every year from 1900 to 2099', YEARS],
  ])(
    'E01-REQ-25: %s answers pin_too_weak without details, counts nothing and stores nothing',
    async (_name, pins) => {
      const { world, phone } = await choosing();
      const before = await snapshotExceptRenewal();

      const accepted: string[] = [];
      for (const pin of pins) {
        const response = await choose(phone, pin);
        if (response.ok) {
          accepted.push(pin);
          // Keeps the next PIN testable after a wrong acceptance.
          await update('members', world.kid.id, { pin_temporary: 1 });
          continue;
        }
        const { error } = await expectEnvelope(response, 422, 'pin_too_weak');
        expect(error.details, pin).toBeUndefined();
        expect(setCookies(response).map((c) => c.name)).not.toContain('__Host-session');
      }

      expect(accepted, 'weak PINs that were accepted').toEqual([]);
      expect(await snapshotExceptRenewal()).toEqual(before);
      expect((await lockState(world.kid.id)).count).toBe(3);
    },
    30_000,
  );

  it('E01-REQ-25, E01-REQ-62: a rejected PIN does not count as a PIN just written', async () => {
    const { phone } = await choosing();
    const before = await onlyRow('sessions');
    clockOf(phone).advance(MINUTE);

    await expectEnvelope(await choose(phone, '1234'), 422, 'pin_too_weak');

    const after = await onlyRow('sessions');
    expect(after.pin_verified_at).toBe(before.pin_verified_at);
    expect(after.last_used_at, 'the session itself is renewed').toBe(TEST_NOW + MINUTE);
  });

  it('E01-REQ-25: of the 10,000 PINs, exactly those of the ruling are weak', () => {
    // On the rule itself: through the route it would take 10,000 requests.
    const all = Array.from({ length: 10_000 }, (_, i) => String(i).padStart(4, '0'));

    expect(all.filter(isWeakPin)).toEqual(all.filter((pin) => WEAK.has(pin)));
  });

  it('E01-REQ-25: a PIN outside those families is accepted', async () => {
    const { world, phone } = await choosing();

    const rejected: string[] = [];
    for (const pin of NOT_WEAK) {
      await update('members', world.kid.id, { pin_temporary: 1 });
      const response = await choose(phone, pin);
      if (!response.ok) rejected.push(pin);
      else await expectOk(response, emptySchema);
    }

    expect(rejected).toEqual([]);
  });

  it('E01-REQ-25: the person can choose again after a rejection', async () => {
    const { phone } = await choosing();
    await expectEnvelope(await choose(phone, '1234'), 422, 'pin_too_weak');

    await expectOk(await choose(phone, '2468'), emptySchema);
  });

  it('E01-REQ-25: state_changed comes before pin_too_weak when the PIN is not temporary', async () => {
    const world = await seedWorld();
    const phone = newBrowser();
    await withSession(phone, world.kid, world.codeA.id);
    const before = await snapshotExceptPassRenewal();

    await expectEnvelope(await choose(phone, '1234'), 409, 'state_changed');
    expect(await snapshotExceptPassRenewal()).toEqual(before);
  });

  it('E01-REQ-25: also when the PIN stops being temporary once the request is authorised', async () => {
    const { world } = await choosing();
    let cleared = 0;
    const { store, guardedBatches } = hookedStore({
      renewed: async () => {
        cleared += 1;
        await update('members', world.kid.id, { pin_temporary: 0 });
      },
    });
    const phone = newBrowser({ store });
    await withSession(phone, world.kid, world.codeA.id);

    await expectEnvelope(await choose(phone, '1234'), 409, 'state_changed');

    expect(cleared, 'the race took place').toBe(1);
    expect(guardedBatches(), 'nothing was written').toBe(0);
  });

  it('E01-REQ-25: without a session it is unauthenticated, and a malformed PIN is validation_failed', async () => {
    const { phone } = await choosing();

    await expectEnvelope(await choose(newBrowser(), '1234'), 401, 'unauthenticated');
    for (const pin of ['123', '12345', '11a1', 1111]) {
      await expectEnvelope(await choose(phone, pin), 422, 'validation_failed');
    }
  });

  it('E01-REQ-25: a weak PIN that is already stored still opens a session', async () => {
    // The rule is about choosing: nobody is locked out by it.
    const world = await seedWorld();
    const old = await seedMember(world.familyA.id, { name: 'Antigua', pin: '1234' });
    const phone = newBrowser();
    await withPass(phone, world.familyA.id, world.codeA.id);

    expect((await login(phone, old.id, '1234')).status).toBe(200);
  });
});

describe('temporary PINs', () => {
  // About 2.4 % of all PINs are weak: with no filter, 400 draws miss them once in 16 000 runs.
  const DRAWS = 400;

  it('E01-REQ-25: the operator rescue never issues a weak one', async () => {
    await seedWorld();
    const operator = newBrowser();
    const weak: string[] = [];

    for (let i = 0; i < DRAWS; i += 1) {
      const { temporaryPin } = await expectOk(
        await resetClanAdmin(operator),
        resetClanAdminResponseSchema,
      );
      if (WEAK.has(temporaryPin)) weak.push(temporaryPin);
    }

    expect(weak, 'weak temporary PINs').toEqual([]);
  }, 60_000);

  it('E01-REQ-25: the bootstrap never issues a weak one', async () => {
    const operator = newBrowser();
    const weak: string[] = [];

    for (let i = 0; i < DRAWS; i += 1) {
      await resetDatabase();
      const { temporaryPin } = await expectOk(
        await bootstrap(operator),
        bootstrapResponseSchema,
        201,
      );
      if (WEAK.has(temporaryPin)) weak.push(temporaryPin);
    }

    expect(weak, 'weak temporary PINs').toEqual([]);
  }, 60_000);
});
