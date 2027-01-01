/** Items come from the game and from nowhere else (E04-REQ-20, INV-3), and the log has none (AD-64). */
import { items } from '@caromagotchi/content/data';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { answer, success } from '../support/adoption';
import { ORIGIN, operatorHeaders } from '../support/app';
import { newBrowser } from '../support/browser';
import { evolve, hatch, seedBaby, seedGrownBaby, seedReadyEgg } from '../support/carogotchis';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { exampleBody, exampleQuery } from '../support/examples';
import { seedRoles, signInAs } from '../support/families';
import { rows } from '../support/inspect';
import { forgetItemGrants, listItems, seedStack } from '../support/items';
import { type Actor, isAllowed, LOG_KEYS, registeredRoutes } from '../support/seams';
import { grantedIn, HUNGRY, itemFacts, winner, won } from './setup';

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

/** The three commands of the game that give: no other route may. */
const GIVING = ['carogotchi.care', 'carogotchi.hatch', 'carogotchi.evolve'];
const CALLERS = ['operator', 'kid', 'tutor', 'admin'] as const;

/** A quantity that is nowhere else in an answer. */
const HERS = 987_654;

/** All that E04 holds of anybody. */
const holdings = async () => ({
  grants: (await rows('grants')).filter(({ kind }) => kind === 'item'),
  stacks: await rows('item_stacks'),
  facts: await itemFacts(),
});

/** Everybody has a baby that can be cared for, nobody has won and `other` has a full backpack. */
async function setUp() {
  const world = await seedRoles();
  const pets = new Map<string, string>();
  for (const member of [world.kid, world.tutor, world.admin, world.other]) {
    pets.set(member.id, (await seedBaby(member.id, HUNGRY)).id);
    await forgetItemGrants(member.id);
  }
  await seedStack(world.other.id, 'cometa', HERS);
  return { world, pets };
}

describe('every route but those of the game', () => {
  const routes = registeredRoutes().filter(({ action }) => !GIVING.includes(action));

  it.each(routes)(
    'E04-REQ-20: $method $path gives nothing and shows nobody else’s',
    async (route) => {
      for (const caller of CALLERS) {
        await resetDatabase();
        const { world, pets } = await setUp();
        const before = await holdings();
        // Each one that could stand in the place of `:id`: those of somebody else and one's own.
        const own = caller === 'operator' ? world.kid : world[caller];
        const ids = route.path.includes(':id')
          ? [
              world.other.id,
              own.id,
              String(pets.get(world.other.id)),
              String(pets.get(own.id)),
              world.familyB.id,
            ]
          : [''];
        for (const id of ids) {
          const phone = newBrowser();
          if (caller !== 'operator') await signInAs(phone, world[caller], world.codeA.id);
          const headers = caller === 'operator' ? operatorHeaders() : {};
          const url = route.path.replace(':id', id);

          const response =
            route.method === 'GET'
              ? await phone.get(url + exampleQuery(route.path), headers)
              : await phone.post(url, exampleBody(route.path), headers);

          expect(await response.text(), `${url} for ${caller}`).not.toContain(String(HERS));
          expect(await holdings(), `${url} for ${caller}`).toEqual(before);
        }
      }
    },
  );
});

describe('the commands of the game', () => {
  it('E04-REQ-20 (control): the three give, so the walk above would see a fourth', async () => {
    const { phone, send, kid } = await winner();
    const egg = await seedReadyEgg(kid.id);
    const grown = await seedGrownBaby(kid.id);
    await forgetItemGrants(kid.id);

    expect(await grantedIn(await send('feed'))).toStrictEqual(won('baya'));
    expect(await grantedIn(await hatch(phone, egg.id))).toStrictEqual(won('tirita'));
    expect(await grantedIn(await evolve(phone, grown.id))).toStrictEqual(won('sopa'));

    expect((await holdings()).facts).toHaveLength(3);
  });
});

describe('there is no way to write a backpack', () => {
  it('E04-REQ-20: a single route is about items, it reads and its action is `items.listMine`', () => {
    const about = registeredRoutes().filter(({ path, action }) =>
      /item|backpack|grant|shop|price/i.test(`${path} ${action}`),
    );

    expect(about.map(({ method, path, action }) => [method, path, action])).toEqual([
      ['GET', '/api/items', 'items.listMine'],
    ]);
  });

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])(
    'E04-REQ-20: %s on the backpack or on an item of it finds nothing, for anybody',
    async (method) => {
      const { world } = await setUp();
      await seedStack(world.admin.id, 'baya', 1);
      const phone = newBrowser();
      await signInAs(phone, world.admin, world.codeA.id);
      const before = await holdings();
      const cookie = [...phone.jar].map(([name, value]) => `${name}=${value}`).join('; ');

      for (const path of ['/api/items', '/api/items/baya', '/api/operator/items']) {
        for (const headers of [{ cookie }, operatorHeaders()]) {
          const response = await phone.app.request(path, {
            method,
            headers: { origin: ORIGIN, 'content-type': 'application/json', ...headers },
            body: JSON.stringify({ memberId: world.admin.id, itemId: 'baya', quantity: 9 }),
          });
          expect([404, 405], `${method} ${path}`).toContain(response.status);
        }
      }

      expect(await holdings()).toEqual(before);
    },
  );

  it('E04-REQ-19, E04-REQ-20: the policy lets only a Member with a chosen PIN list', () => {
    const member = (fields: object): Actor => ({
      kind: 'member',
      memberId: 'one',
      familyId: 'family',
      role: 'member',
      mustChoosePin: false,
      pinFresh: false,
      ...fields,
    });

    for (const role of ['member', 'family_admin', 'clan_admin']) {
      expect(isAllowed(member({ role }), 'items.listMine', {}), role).toBe(true);
    }
    for (const actor of [
      member({ mustChoosePin: true }),
      { kind: 'anonymous' },
      { kind: 'operator' },
    ] as Actor[]) {
      expect(isAllowed(actor, 'items.listMine', {}), actor.kind).toBe(false);
    }
    for (const action of ['items.grant', 'items.list', 'items.spend', 'items.delete']) {
      expect(isAllowed(member({ role: 'clan_admin', pinFresh: true }), action, {}), action).toBe(
        false,
      );
    }
  });
});

describe('the log', () => {
  it('E04-REQ-20 (AD-64): of what wins and of the list holds the five fields and no item', async () => {
    const { phone, send, kid } = await winner();
    const egg = await seedReadyEgg(kid.id);
    const grown = await seedGrownBaby(kid.id);
    await forgetItemGrants(kid.id);
    const logs = captureConsole();

    const answers = [
      await success(await send('play')),
      await success(await hatch(phone, egg.id)),
      await success(await evolve(phone, grown.id)),
      await success(await listItems(phone)),
      await answer(await send('heal')),
    ];

    expect(answers.map(({ status }) => status)).toEqual([200, 200, 200, 200, 409]);
    const records = logs.lines.flat() as Record<string, unknown>[];
    expect(records.length).toBeGreaterThanOrEqual(answers.length);
    const allowed: string[] = Object.values(LOG_KEYS);
    for (const record of records) {
      expect(Object.keys(record).filter((key) => !allowed.includes(key))).toEqual([]);
    }
    const text = logs.text();
    for (const secret of ['itemId', 'granted', 'quantity', ...items.map(({ id }) => id), kid.id]) {
      expect(text).not.toContain(secret);
    }
  });
});
