/** «While the owner is retired»: nobody reads, nobody writes and nothing moves. */
import { retiredMembersResponseSchema } from '@caromagotchi/contracts/clan';
import { beforeEach, describe, expect, it } from 'vitest';
import { adopted, listed, success } from '../support/adoption';
import type { Browser } from '../support/browser';
import {
  adopt,
  evolve,
  facts,
  hatch,
  listMine,
  listPetsOf,
  newCommandId,
  renamePet,
  seedBaby,
  seedGrownBaby,
  seedReadyEgg,
  takeCare,
} from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import { rows, snapshotExceptRenewal } from '../support/inspect';
import { listRetired } from '../support/retirement';
import { createD1Store, listCarogotchisOf } from '../support/seams';
import { AN_UNKNOWN_ID, expectOk } from '../support/world';
import { DAY, MINUTE, reading, setUp, type Who } from './setup';

beforeEach(resetDatabase);

/** The kid, with an egg that can hatch and a baby that can grow, is retired. */
async function retiredKid() {
  const context = await setUp();
  const kid = context.world.kid.id;
  const egg = await seedReadyEgg(kid, { name: null });
  const baby = await seedGrownBaby(kid, {
    food: 2000,
    name: 'Zarzamora',
    created_at: TEST_NOW + 1,
  });
  const own = await context.phoneOf('kid');
  await context.retire();
  return { ...context, egg, baby, own };
}

const COMMANDS = [
  ['care of the egg', 'egg', (phone: Browser, id: string) => takeCare(phone, id, 'warm')],
  ['care', 'baby', (phone: Browser, id: string) => takeCare(phone, id, 'feed')],
  ['hatch', 'egg', (phone: Browser, id: string) => hatch(phone, id)],
  ['evolve', 'baby', (phone: Browser, id: string) => evolve(phone, id)],
  ['rename', 'baby', (phone: Browser, id: string) => renamePet(phone, id)],
] as const;

const OTHERS: readonly (readonly [string, Who])[] = [
  ['another Member', 'other'],
  ['the family admin of their Family', 'tutor'],
  ['the family admin of another Family', 'otherTutor'],
  ['the clan admin', 'admin'],
];

describe('the retired Member, on the phone that had their session', () => {
  it.each(COMMANDS)(
    'E02-REQ-117: «%s» is unauthenticated and writes nothing',
    async (_, which, send) => {
      const context = await retiredKid();
      const before = await snapshotExceptRenewal();

      await expectEnvelope(await send(context.own, context[which].id), 401, 'unauthenticated');

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );

  it('E02-REQ-116, E02-REQ-117: lists, adoption and their own card are unauthenticated', async () => {
    const { world, own } = await retiredKid();
    const before = await snapshotExceptRenewal();

    for (const send of [
      () => listMine(own),
      () => adopt(own, newCommandId(), world.kid.id),
      () => listPetsOf(own, world.kid.id),
    ]) {
      await expectEnvelope(await send(), 401, 'unauthenticated');
    }

    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('E02-REQ-117: a command sent again with its `commandId` is unauthenticated too', async () => {
    const { world, retire, phoneOf } = await setUp();
    const egg = await seedReadyEgg(world.kid.id);
    const grown = await seedGrownBaby(world.kid.id);
    const hungry = await seedBaby(world.kid.id, { food: 2000 });
    const phone = await phoneOf('kid');
    const [one, two, three, four] = [
      newCommandId(),
      newCommandId(),
      newCommandId(),
      newCommandId(),
    ];
    const sent = [
      () => adopt(phone, one, world.kid.id),
      () => hatch(phone, egg.id, 'Brote', two),
      () => evolve(phone, grown.id, three),
      () => takeCare(phone, hungry.id, 'feed', four),
    ];
    for (const send of sent) expect((await send()).status).toBeLessThan(300);
    expect(await rows('command_receipts')).toHaveLength(4);
    await retire();
    const before = await snapshotExceptRenewal();

    for (const send of sent) await expectEnvelope(await send(), 401, 'unauthenticated');

    expect(await snapshotExceptRenewal()).toEqual(before);
  });
});

describe.each(OTHERS)('%s', (_, who) => {
  it.each(COMMANDS)(
    'E02-REQ-116: «%s» is not_found, as for an id that never existed',
    async (__, which, send) => {
      const context = await retiredKid();
      const phone = await context.phoneOf(who);
      const before = await snapshotExceptRenewal();

      const one = await expectEnvelope(await send(phone, context[which].id), 404, 'not_found');
      const never = await expectEnvelope(await send(phone, AN_UNKNOWN_ID), 404, 'not_found');

      expect(one.error.details).toBeUndefined();
      expect(never.error.details).toBeUndefined();
      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );

  it('E02-REQ-116: the card of the retired Member is not_found', async () => {
    const { world, phoneOf } = await retiredKid();
    const phone = await phoneOf(who);
    const before = await snapshotExceptRenewal();

    const { error } = await expectEnvelope(await listPetsOf(phone, world.kid.id), 404, 'not_found');

    expect(error.details).toBeUndefined();
    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('E02-REQ-115, E02-REQ-117: their own list and adoption go on as always', async () => {
    const { world, phoneOf, egg, baby } = await retiredKid();
    const phone = await phoneOf(who);
    const theirs = await rows('carogotchis');

    expect((await listed(phone)).carogotchis).toEqual([]);
    const { carogotchi } = await adopted(await adopt(phone));

    expect(carogotchi.ownerId).toBe(world[who].id);
    expect((await listed(phone)).carogotchis.map(({ id }) => id)).toEqual([carogotchi.id]);
    const kept = (await rows('carogotchis')).filter(({ id }) => id === egg.id || id === baby.id);
    expect(kept).toEqual(theirs);
  });
});

it('E02-REQ-116: an administrator with a stale PIN reads not_found, not pin_required', async () => {
  const { world, clock, phoneOf, baby } = await retiredKid();
  const phones = [await phoneOf('admin'), await phoneOf('tutor')];
  clock.advance(11 * MINUTE);

  for (const phone of phones) {
    await expectEnvelope(await renamePet(phone, baby.id), 404, 'not_found');
    await expectEnvelope(await listPetsOf(phone, world.kid.id), 404, 'not_found');
  }
});

it('E02-REQ-115: `listCarogotchisOf` is empty and `readCarogotchi` is null', async () => {
  const { world, egg, baby } = await retiredKid();
  const later = TEST_NOW + 400 * DAY;

  expect(await listCarogotchisOf(createD1Store(testEnv.DB), world.kid.id, later)).toEqual([]);
  expect(await reading(egg.id, later)).toBeNull();
  expect(await reading(baby.id, later)).toBeNull();
});

it('E02-REQ-114: however much time passes and whatever is asked, nothing of theirs moves', async () => {
  const { world, clock, phoneOf, baby } = await retiredKid();
  const saved = await rows('carogotchis');

  for (let month = 0; month < 3; month += 1) {
    clock.advance(30 * DAY);
    const phone = await phoneOf('admin');
    await listPetsOf(phone, world.kid.id);
    await takeCare(phone, baby.id, 'feed');
    await listed(await phoneOf('other'));
    await reading(baby.id, clock.now());
  }

  expect(await rows('carogotchis')).toEqual(saved);
  expect(await facts()).toEqual([]);
});

it('E02-REQ-115: «Miembros retirados» does not tell which Carogotchis they have', async () => {
  const { phoneOf, egg, baby } = await retiredKid();
  const response = await listRetired(await phoneOf('admin'));
  const text = await response.clone().text();

  await expectOk(response, retiredMembersResponseSchema);
  for (const secret of [egg.id, baby.id, 'Zarzamora']) expect(text).not.toContain(secret);
});

it('E02-REQ-116: reactivated, the same requests find them again', async () => {
  const { world, reactivate, phoneOf, baby } = await retiredKid();
  await reactivate();
  const phone = await phoneOf('admin');

  expect((await listPetsOf(phone, world.kid.id)).status).toBe(200);
  await success(await renamePet(phone, baby.id));
});
