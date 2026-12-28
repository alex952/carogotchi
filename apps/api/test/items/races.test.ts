/**
 * «Two commands at once» of CONTRACTS-4.1.md. `overtaken` places another command between the read
 * of one and its batch; `Promise.all` sends two at once to the same database.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { sameBrowser } from '../support/admin';
import {
  answer,
  expectStateChanged,
  factTypes,
  gameRows,
  kidAtHome,
  stored,
  usageOf,
} from '../support/adoption';
import { type Browser, newBrowser } from '../support/browser';
import {
  DAILY_MAX,
  evolve,
  hatch,
  newCommandId,
  seedBaby,
  seedGrownBaby,
  seedItemGrants,
  seedReadyEgg,
  seedUsage,
  takeCare,
} from '../support/carogotchis';
import { TEST_NOW, TestSeed } from '../support/clock';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import { signInAs } from '../support/families';
import { rows, update } from '../support/inspect';
import { forgetItemGrants, itemGrantsOf, seedStack, stacksOf } from '../support/items';
import { retiredByAdmin } from '../support/retirement';
import { startOfClanDay } from '../support/seams';
import {
  another,
  careKey,
  expectWon,
  grantedIn,
  HUNGRY,
  itemFacts,
  keysOf,
  overtaken,
  winner,
  won,
} from './setup';

beforeEach(resetDatabase);

/** The kid with two babies that can be cared for, who has won nothing. */
async function twoBabies() {
  const context = await winner();
  const second = await seedBaby(context.kid.id, HUNGRY);
  await forgetItemGrants(context.kid.id);
  return { ...context, second };
}

const statuses = (...responses: Response[]) => responses.map(({ status }) => status).sort();

describe('two first cares of the day', () => {
  it('E04-REQ-14, E04-REQ-29: at once on two Carogotchis: both are applied and one item is won', async () => {
    const { phone, pet, second, kid } = await twoBabies();

    const answers = await Promise.all([
      takeCare(phone, pet.id, 'feed'),
      takeCare(another(phone), second.id, 'feed'),
    ]);

    const granted = await Promise.all(answers.map(grantedIn));
    expect(granted).toHaveLength(2);
    expect(granted).toEqual(expect.arrayContaining([won('baya'), []]));
    expect(await stored(pet.id)).toMatchObject({ food: 4880, version: 2 });
    expect(await stored(second.id)).toMatchObject({ food: 4880, version: 2 });
    expect((await usageOf(kid.id))[0]?.count).toBe(2);
    await expectWon(kid.id, ['baya']);
  });

  it('E04-REQ-14: the one that another overtakes is applied, with `granted` empty', async () => {
    const { phone, pet, second, kid } = await twoBabies();
    let other: unknown;
    const slow = overtaken(phone, async () => {
      other = await grantedIn(await takeCare(another(phone), second.id, 'feed'));
    });

    expect(await grantedIn(await takeCare(slow.phone, pet.id, 'feed'))).toStrictEqual([]);

    expect(other).toStrictEqual(won('baya'));
    // The unique key refused the first batch: no guard reads the grants.
    expect(slow.guardedBatches()).toBe(2);
    expect(await stored(pet.id)).toMatchObject({ food: 4880, version: 2 });
    expect(await keysOf(kid.id)).toEqual([careKey(kid.id)]);
    await expectWon(kid.id, ['baya']);
    expect(await factTypes()).toEqual(['care.performed', 'item.granted', 'care.performed']);
  });

  it('E04-REQ-14: on the same Carogotchi, both are applied and one item is won', async () => {
    const { phone, pet, kid } = await winner();
    const slow = overtaken(phone, () => takeCare(another(phone), pet.id, 'clean'));

    expect(await grantedIn(await takeCare(slow.phone, pet.id, 'feed'))).toStrictEqual([]);

    expect(await stored(pet.id)).toMatchObject({ food: 4880, hygiene: 6320, version: 3 });
    await expectWon(kid.id, ['baya']);
  });
});

describe('a play that was to give two', () => {
  it('E04-REQ-14: another first play won both: this one gives neither', async () => {
    const { phone, pet, second, kid } = await twoBabies();
    const slow = overtaken(phone, () => takeCare(another(phone), second.id, 'play'));

    expect(await grantedIn(await takeCare(slow.phone, pet.id, 'play'))).toStrictEqual([]);

    await expectWon(kid.id, ['baya', 'pelota']);
  });

  it('E04-REQ-06, E04-REQ-14: a feed won the first: it gives the toy, with the seed not advanced', async () => {
    const { phone, pet, second, kid, draw } = await twoBabies();
    // Advanced, 39 would give `cometa`.
    draw(39);
    const slow = overtaken(phone, () => takeCare(another(phone), second.id, 'feed'));

    expect(await grantedIn(await takeCare(slow.phone, pet.id, 'play'))).toStrictEqual(
      won('pelota'),
    );

    await expectWon(kid.id, ['baya', 'pelota']);
  });
});

describe('a new attempt', () => {
  it('E04-REQ-06: draws with the seed of the request, which is read once', async () => {
    const { phone, pet, kid } = await winner();
    class CountingSeed extends TestSeed {
      reads = 0;
      override next(): number {
        this.reads += 1;
        return this.reads === 1 ? 40 : 85;
      }
    }
    const seed = new CountingSeed();
    const { store } = overtaken(phone, () => update('carogotchis', pet.id, { version: 7 }));

    const response = await takeCare(sameBrowser(phone, { store, seed }), pet.id, 'feed');

    expect(await grantedIn(response)).toStrictEqual(won('galleta'));
    expect(seed.reads).toBe(1);
    await expectWon(kid.id, ['galleta']);
  });

  it('E04-REQ-09, E04-REQ-14: keeps the day of the request, also past midnight', async () => {
    const { phone, pet, second, kid, session } = await twoBabies();
    const lastMoment = startOfClanDay('2026-01-16') - 1;
    phone.app.clock.advance(lastMoment - TEST_NOW);
    await update('sessions', session.id, { last_used_at: lastMoment });
    const other = another(phone);
    const slow = overtaken(phone, async () => {
      await takeCare(other, second.id, 'feed');
      phone.app.clock.advance(1);
    });

    expect(await grantedIn(await takeCare(slow.phone, pet.id, 'feed'))).toStrictEqual([]);

    expect(await keysOf(kid.id)).toEqual([`care-day:${kid.id}:2026-01-15`]);
  });
});

/** Each command that gives, on a Carogotchi that accepts it, with the items of the seed 0. */
const COMMANDS = [
  {
    name: 'play',
    seeded: (id: string) => seedBaby(id, HUNGRY),
    send: (phone: Browser, id: string, commandId?: string) =>
      takeCare(phone, id, 'play', commandId),
    items: ['baya', 'pelota'],
    late: null,
  },
  {
    name: 'hatch',
    seeded: (id: string) => seedReadyEgg(id),
    send: (phone: Browser, id: string, commandId?: string) => hatch(phone, id, 'Brote', commandId),
    items: ['tirita'],
    late: 'not_egg',
  },
  {
    name: 'evolve',
    seeded: (id: string) => seedGrownBaby(id),
    send: (phone: Browser, id: string, commandId?: string) => evolve(phone, id, commandId),
    items: ['sopa'],
    late: 'not_baby',
  },
];

async function ready(one: (typeof COMMANDS)[number]) {
  const context = await kidAtHome();
  const pet = await one.seeded(context.kid.id);
  await forgetItemGrants(context.kid.id);
  return { ...context, pet };
}

describe.each(COMMANDS)('«$name»', (one) => {
  it('E04-REQ-14, E04-REQ-17: the same one twice at once: one saved answer, one grant', async () => {
    const { phone, pet, kid } = await ready(one);
    const commandId = newCommandId();

    const [first, second] = await Promise.all([
      one.send(phone, pet.id, commandId),
      one.send(another(phone), pet.id, commandId),
    ]);

    const found = await answer(first);
    expect(found.body.granted).toStrictEqual(won(...one.items));
    expect(await answer(second)).toEqual(found);
    await expectWon(kid.id, one.items);
    expect(await rows('command_receipts')).toHaveLength(1);
  });

  it('E04-REQ-14, E04-REQ-17: overtaken by its twin, answers what the twin won', async () => {
    const { phone, pet, kid } = await ready(one);
    const commandId = newCommandId();
    let twin: Awaited<ReturnType<typeof answer>> | undefined;
    const slow = overtaken(phone, async () => {
      twin = await answer(await one.send(another(phone, 1000), pet.id, commandId));
    });

    const response = await answer(await one.send(slow.phone, pet.id, commandId));

    expect(twin?.body.granted).toStrictEqual(won(...one.items));
    expect(response).toEqual(twin);
    await expectWon(kid.id, one.items);
  });

  it('E04-REQ-15: against the retirement of its owner, wins and saves nothing', async () => {
    const { phone, pet, kid, world } = await ready(one);
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await retiredByAdmin(world, kid.id);
      before = await gameRows();
    });

    await expectEnvelope(await one.send(slow.phone, pet.id), 401, 'unauthenticated');

    expect(before).toBeDefined();
    expect(await gameRows()).toEqual(before);
    expect(await itemGrantsOf(kid.id)).toEqual([]);
    expect(await stacksOf(kid.id)).toEqual([]);
    expect(await itemFacts()).toEqual([]);
  });

  it('E04-REQ-15: when the use goes from 399 to 400 before its batch, wins nothing', async () => {
    const { phone, pet, kid } = await ready(one);
    await seedUsage(kid.id, DAILY_MAX - 1);
    let before: unknown;
    const slow = overtaken(phone, async () => {
      await testEnv.DB.prepare('UPDATE daily_usage SET count = ?').bind(DAILY_MAX).run();
      before = await gameRows();
    });

    await expectEnvelope(await one.send(slow.phone, pet.id), 409, 'daily_limit_reached');

    expect(before).toBeDefined();
    expect(await gameRows()).toEqual(before);
    expect(await itemGrantsOf(kid.id)).toEqual([]);
  });

  if (one.late) {
    const reason = one.late;

    it(`E04-REQ-12, E04-REQ-14: two at once: one item, and the other reads ${reason}`, async () => {
      const { phone, pet, kid } = await ready(one);

      const answers = await Promise.all([
        one.send(phone, pet.id),
        one.send(another(phone), pet.id),
      ]);

      expect(statuses(...answers)).toEqual([200, 409]);
      await expectStateChanged(answers.find((a) => a.status === 409) as Response, reason);
      await expectWon(kid.id, one.items);
    });
  }

  it('E04-REQ-14: whose keys are granted before its batch happens without them', async () => {
    const { phone, pet, kid } = await ready(one);
    const slow = overtaken(phone, () => seedItemGrants(kid.id, pet.id));

    expect(await grantedIn(await one.send(slow.phone, pet.id))).toStrictEqual([]);

    expect(await stored(pet.id)).toMatchObject({ version: 2 });
    expect(await stacksOf(kid.id)).toEqual([]);
    expect(await itemFacts()).toEqual([]);
  });
});

describe('two Members and two units', () => {
  it('E04-REQ-08, E04-REQ-14: two Members who win the same item have one stack each', async () => {
    const { phone, pet, kid, world } = await winner();
    const tablet = newBrowser();
    await signInAs(tablet, world.other, world.codeB.id);
    const hers = await seedBaby(world.other.id, HUNGRY);
    await forgetItemGrants(world.other.id);

    const answers = await Promise.all([
      takeCare(phone, pet.id, 'feed'),
      takeCare(tablet, hers.id, 'feed'),
    ]);

    expect(await Promise.all(answers.map(grantedIn))).toEqual([won('baya'), won('baya')]);
    for (const member of [kid, world.other]) {
      expect(await stacksOf(member.id)).toMatchObject([{ item_id: 'baya', quantity: 1 }]);
      await expectWon(member.id, ['baya']);
    }
  });

  it('E04-REQ-08: a stack that appears before the batch gets the unit on top', async () => {
    const { phone, pet, kid } = await winner();
    const slow = overtaken(phone, () => seedStack(kid.id, 'baya', 4));

    expect(await grantedIn(await takeCare(slow.phone, pet.id, 'feed'))).toStrictEqual(won('baya'));

    expect(await stacksOf(kid.id)).toMatchObject([{ item_id: 'baya', quantity: 5, version: 2 }]);
  });
});
