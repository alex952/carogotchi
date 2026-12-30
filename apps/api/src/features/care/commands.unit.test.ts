import { env } from 'cloudflare:workers';
import { species } from '@caromagotchi/content/data';
import { carogotchiResponseSchema } from '@caromagotchi/contracts/carogotchi';
import { beforeEach, describe, expect, it } from 'vitest';
import { type AppOptions, buildApp } from '../../../test/support/app';
import { Browser, newBrowser } from '../../../test/support/browser';
import {
  adopt,
  DAILY_MAX,
  evolve,
  facts,
  hatch,
  listMine,
  newCommandId,
  renamePet,
  SPECIES,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
  seedReadyEgg,
  seedResting,
  seedUsage,
  takeCare,
} from '../../../test/support/carogotchis';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { seedRoles, signInAs } from '../../../test/support/families';
import { rows, snapshotExceptRenewal } from '../../../test/support/inspect';
import { retiredByAdmin } from '../../../test/support/retirement';
import { hookedStore } from '../../../test/support/store-hooks';
import { signedIn } from '../../../test/support/world';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { Store } from '../../store/store';

// Races and the state that each command leaves. The acceptance tests are in `test/adoption`.

beforeEach(resetDatabase);

const MINUTE = 60_000;
const count = async (table: string) => (await rows(table)).length;
const usage = async () => (await rows('daily_usage')).map((row) => row.count);
const types = async () => (await facts()).map((fact) => (fact as { type?: unknown }).type);
const answerOf = async (response: Response) => ({
  status: response.status,
  body: await response.json(),
});
const refusal = async (response: Response) =>
  (await response.json<{ error: { code: string; details?: unknown } }>()).error;

/** The same phone, on an app with a store of the test's own. */
const phoneOn = (phone: Browser, options: AppOptions) =>
  new Browser(buildApp(options), Object.fromEntries(phone.jar));

/** Runs `interfere` once, right after the first look for a receipt has found none. */
function afterReceiptRead(interfere: () => Promise<unknown>): Store {
  const real = createD1Store(env.DB);
  let done = false;
  return {
    ...real,
    async query<Row>(...args: Parameters<Store['query']>) {
      const found = await real.query<Row>(...args);
      if (!done && args[0].includes('command_receipts')) {
        done = true;
        await interfere();
      }
      return found;
    },
  };
}

type Send = (browser: Browser, petId: string, commandId?: string) => Promise<Response>;
const COMMANDS: readonly (readonly [string, Send])[] = [
  ['adopt', (browser, _petId, commandId) => adopt(browser, commandId)],
  ['warm', (browser, petId, commandId) => takeCare(browser, petId, 'warm', commandId)],
  ['hatch', (browser, petId, commandId) => hatch(browser, petId, 'Brote', commandId)],
  ['evolve', (browser, petId, commandId) => evolve(browser, petId, commandId)],
];

/** An egg or a baby for which that command is the last one possible: one segment left, or none. */
const readyFor = (name: string, memberId: string) => {
  if (name === 'evolve') return seedGrownBaby(memberId);
  return name === 'warm'
    ? seedCarogotchi(memberId, { warmth: SPECIES.egg.warmthToHatch - 1 })
    : seedReadyEgg(memberId);
};

describe.each(COMMANDS)('the same request of %s, twice', (name, send) => {
  it.each([
    ['one after another', undefined],
    ['the second saved after the first looked for its receipt', afterReceiptRead],
    [
      'the second saved between the read of the first and its batch',
      (before: () => Promise<unknown>) => hookedStore({ before }).store,
    ],
  ])('%s: one effect and the same answer', async (_when, storeWith) => {
    const { world, phone } = await signedIn();
    const pet = await readyFor(name, world.kid.id);
    // Only one command is left today, so the first one also reaches the limit.
    await seedUsage(world.kid.id, DAILY_MAX - 1);
    const commandId = newCommandId();
    const deliver = async (browser: Browser) => answerOf(await send(browser, pet.id, commandId));

    let first: unknown;
    const early = async () => {
      first = await deliver(phone);
    };
    if (!storeWith) await early();
    const second = await deliver(storeWith ? phoneOn(phone, { store: storeWith(early) }) : phone);

    expect(second).toEqual(first);
    expect(second.status).toBe(name === 'adopt' ? 201 : 200);
    expect(await count('command_receipts')).toBe(1);
    expect(await usage()).toEqual([DAILY_MAX]);
    expect(await count('activity')).toBe(name === 'adopt' ? 2 : 1);
  });

  it('five at once: one effect and five equal answers', async () => {
    const { world, phone } = await signedIn();
    const pet = await readyFor(name, world.kid.id);
    const commandId = newCommandId();

    const responses = await Promise.all(
      Array.from({ length: 5 }, () => send(phone, pet.id, commandId)),
    );

    const answers = await Promise.all(responses.map(answerOf));
    for (const answer of answers) expect(answer).toEqual(answers[0]);
    expect(answers[0]?.status).toBeLessThan(300);
    expect(await usage()).toEqual([1]);
    expect(await count('command_receipts')).toBe(1);
  });
});

describe('a receipt', () => {
  it('answers what it saved, hours later and with the original serverNow', async () => {
    const { phone } = await signedIn();
    const commandId = newCommandId();
    const first = await answerOf(await adopt(phone, commandId));
    phone.app.clock.advance(5 * 60 * MINUTE);

    expect(await answerOf(await adopt(phone, commandId))).toEqual(first);
    expect(first.body).toMatchObject({ serverNow: TEST_NOW });
  });

  it('stops a second warm that the egg would still accept', async () => {
    const { world, phone } = await signedIn();
    const pet = await seedCarogotchi(world.kid.id);
    const commandId = newCommandId();
    const first = await answerOf(await takeCare(phone, pet.id, 'warm', commandId));
    await takeCare(phone, pet.id);

    expect(await answerOf(await takeCare(phone, pet.id, 'warm', commandId))).toEqual(first);
    expect(first.body).toMatchObject({ carogotchi: { egg: { warmth: 1 } } });
    expect(await rows('carogotchis')).toMatchObject([{ warmth: 2 }]);
  });

  it('refuses its commandId for another body, another Carogotchi or another command', async () => {
    const { world, phone } = await signedIn();
    const pet = await seedReadyEgg(world.kid.id);
    const another = await seedReadyEgg(world.kid.id);
    const commandId = newCommandId();
    expect((await hatch(phone, pet.id, 'Brote', commandId)).status).toBe(200);
    const before = await snapshotExceptRenewal();

    for (const response of [
      await hatch(phone, pet.id, 'Musgo', commandId),
      await hatch(phone, another.id, 'Brote', commandId),
      await takeCare(phone, pet.id, 'warm', commandId),
      await adopt(phone, commandId),
    ]) {
      expect(response.status).toBe(422);
      expect(await refusal(response)).toMatchObject({
        code: 'validation_failed',
        details: { fields: ['commandId'] },
      });
    }
    expect(await snapshotExceptRenewal()).toEqual(before);
    // The name counts once normalised.
    expect((await hatch(phone, pet.id, '  Brote ', commandId)).status).toBe(200);
  });

  it('is not left by a refusal, which is judged again', async () => {
    const { world, phone } = await signedIn();
    const pet = await seedCarogotchi(world.kid.id, { warmth: 4 });
    const commandId = newCommandId();
    expect(await refusal(await hatch(phone, pet.id, 'Brote', commandId))).toMatchObject({
      details: { reason: 'not_ready' },
    });
    expect(await count('command_receipts')).toBe(0);
    await takeCare(phone, pet.id);
    expect((await hatch(phone, pet.id, 'Brote', commandId)).status).toBe(200);
  });
});

describe('the limit of the day', () => {
  it.each(COMMANDS)('%s at the limit saves nothing', async (name, send) => {
    const { world, phone } = await signedIn();
    const pet = await readyFor(name, world.kid.id);
    await seedUsage(world.kid.id, DAILY_MAX);
    const before = await snapshotExceptRenewal();

    const response = await send(phone, pet.id);

    expect(response.status).toBe(409);
    expect(await refusal(response)).toMatchObject({ code: 'daily_limit_reached' });
    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('holds when the last use goes to another command before the batch', async () => {
    const { world, phone } = await signedIn();
    const pet = await seedCarogotchi(world.kid.id);
    const other = await seedCarogotchi(world.kid.id);
    await seedUsage(world.kid.id, DAILY_MAX - 1);
    // On another Carogotchi, so that only the guard of the use can see the collision.
    const { store } = hookedStore({ before: () => takeCare(phone, other.id) });

    const response = await takeCare(phoneOn(phone, { store }), pet.id);

    expect(await refusal(response)).toMatchObject({ code: 'daily_limit_reached' });
    expect(await usage()).toEqual([DAILY_MAX]);
    expect((await rows('carogotchis')).map(({ warmth }) => warmth).sort()).toEqual([0, 1]);
  });

  it('is never passed by many commands at once', async () => {
    const { world, phone } = await signedIn();
    const pets = await Promise.all(Array.from({ length: 6 }, () => seedCarogotchi(world.kid.id)));
    await seedUsage(world.kid.id, DAILY_MAX - 2);

    const responses = await Promise.all(pets.map(({ id }) => takeCare(phone, id)));

    const accepted = responses.filter(({ status }) => status === 200).length;
    expect(accepted).toBe(2);
    expect(await usage()).toEqual([DAILY_MAX]);
    expect(await count('activity')).toBe(accepted);
  });

  it('starts again on the next Clan day', async () => {
    const { world, phone } = await signedIn();
    const pet = await seedCarogotchi(world.kid.id);
    await seedUsage(world.kid.id, DAILY_MAX);
    phone.app.clock.advance(24 * 60 * MINUTE);
    expect((await takeCare(phone, pet.id)).status).toBe(200);
    expect((await usage()).sort()).toEqual([1, DAILY_MAX]);
  });
});

describe('two commands of their own', () => {
  it('two adoptions leave one egg, and the other reads why', async () => {
    const { phone } = await signedIn();
    const { store } = hookedStore({ before: () => adopt(phone) });

    const response = await adopt(phoneOn(phone, { store }));

    expect(await refusal(response)).toEqual(
      expect.objectContaining({ code: 'state_changed', details: { reason: 'already_adopted' } }),
    );
    expect([await count('carogotchis'), await count('grants')]).toEqual([1, 1]);
    expect(await types()).toEqual(['egg.granted', 'carogotchi.adopted']);
    expect(await usage()).toEqual([1]);
  });

  it('two warms both count', async () => {
    const { world, phone } = await signedIn();
    const pet = await seedCarogotchi(world.kid.id, { warmth: 3 });
    const { store } = hookedStore({ before: () => takeCare(phone, pet.id) });
    expect((await takeCare(phoneOn(phone, { store }), pet.id)).status).toBe(200);
    expect(await rows('carogotchis')).toMatchObject([{ warmth: 5, version: 3 }]);
  });

  it.each(COMMANDS)('%s of a Member retired in between saves nothing', async (name, send) => {
    const { world, phone } = await signedIn();
    const pet = await readyFor(name, world.kid.id);
    const pets = await rows('carogotchis');
    const { store } = hookedStore({ before: () => retiredByAdmin(world, world.kid.id) });

    const response = await send(phoneOn(phone, { store }), pet.id);

    expect(response.status).toBe(401);
    // Only the retirement has saved it, as it was.
    expect(await rows('carogotchis')).toEqual(pets.map((row) => ({ ...row, version: 2 })));
    expect([await count('activity'), await count('command_receipts')]).toEqual([0, 0]);
  });
});

describe('the generic path of care', () => {
  it('saves the transitions that time had left, before the care itself', async () => {
    const { world, phone } = await signedIn();
    const pet = await seedCarogotchi(world.kid.id, { stage: 'baby', food: 1443 });
    phone.app.clock.advance(10 * MINUTE + 30_000);

    const response = await takeCare(phone, pet.id, 'feed');

    const at = TEST_NOW + MINUTE;
    expect(await response.json()).toMatchObject({
      carogotchi: { wellbeing: 'well', version: 2 },
      transitions: [{ type: 'carogotchi.became_sad', occurredAt: at, stats: ['food'] }],
    });
    expect(await facts()).toMatchObject([
      {
        id: `carogotchi.became_sad:${pet.id}:${at}`,
        actor_member_id: null,
        owner_member_id: world.kid.id,
        occurred_at: at,
        recorded_at: TEST_NOW + 10 * MINUTE + 30_000,
      },
      { type: 'care.performed', payload: { action: 'feed' }, actor_member_id: world.kid.id },
    ]);
    expect(await rows('carogotchis')).toMatchObject([
      { last_updated_at: TEST_NOW + 10 * MINUTE, sad_since: null },
    ]);
  });

  it('waking up leaves no fact but counts for the day; healing leaves two', async () => {
    const { world, phone } = await signedIn();
    const pet = await seedCarogotchi(world.kid.id, { stage: 'baby', asleep: 1, energy: 3000 });
    expect((await takeCare(phone, pet.id, 'wake')).status).toBe(200);
    expect(await count('activity')).toBe(0);
    expect(await usage()).toEqual([1]);

    const sick = await seedCarogotchi(world.kid.id, {
      stage: 'baby',
      wellbeing: 'sick',
      // A later request saved it already: this one is not dated before that.
      last_updated_at: TEST_NOW + MINUTE,
    });
    expect((await takeCare(phone, sick.id, 'heal')).status).toBe(200);
    expect(await facts()).toMatchObject([
      { type: 'care.performed', occurred_at: TEST_NOW + MINUTE },
      { type: 'carogotchi.recovered', occurred_at: TEST_NOW + MINUTE, payload: { by: 'owner' } },
    ]);
  });
});

describe('E05-REQ-56: a new Species', () => {
  const OTHER_SPECIES = String(species.find(({ id }) => id !== SPECIES.id)?.id);
  const isNew = async (response: Promise<Response>) => {
    const { status, body } = await answerOf(await response);
    expect(status).toBe(200);
    return (body as { newSpecies?: unknown }).newSpecies;
  };

  it('is the first one that hatches, and not the second', async () => {
    const { world, phone } = await signedIn();
    const kid = world.kid.id;
    const [first, second] = [await seedReadyEgg(kid), await seedReadyEgg(kid)];
    // Those of another Species, and those of another Member of the Family, say nothing.
    await seedBaby(kid, { species_id: OTHER_SPECIES });
    await seedBaby(world.admin.id);

    expect(await isNew(hatch(phone, first.id))).toBe(true);
    expect(await isNew(hatch(phone, second.id))).toBe(false);
  });

  it('is not one of which another rests', async () => {
    const { world, phone } = await signedIn();
    const egg = await seedReadyEgg(world.kid.id);
    await seedResting(world.kid.id);

    expect(await isNew(hatch(phone, egg.id))).toBe(false);
  });

  it('may be so for both of two at the same time, and each receipt keeps its answer', async () => {
    const { world, phone } = await signedIn();
    const [first, second] = [await seedReadyEgg(world.kid.id), await seedReadyEgg(world.kid.id)];
    const { store } = hookedStore({
      before: async () => expect(await isNew(hatch(phone, second.id))).toBe(true),
    });
    const commandId = newCommandId();

    expect(await isNew(hatch(phoneOn(phone, { store }), first.id, 'Brote', commandId))).toBe(true);
    expect(await isNew(hatch(phone, first.id, 'Brote', commandId))).toBe(true);
    expect((await rows('carogotchis')).map(({ stage }) => stage)).toEqual(['baby', 'baby']);
  });
});

describe('growing', () => {
  it('saves what time had left before it, also while it is sad and asleep', async () => {
    const { world, phone } = await signedIn();
    const pet = await seedGrownBaby(world.kid.id, { food: 1441, energy: 3000, asleep: 1 });
    phone.app.clock.advance(3 * MINUTE + 1000);

    const response = await evolve(phone, pet.id);

    expect(await response.json()).toMatchObject({
      carogotchi: { stage: 'adult', wellbeing: 'sad', asleep: true, version: 2 },
    });
    expect(await types()).toEqual(['carogotchi.became_sad', 'carogotchi.evolved']);
    expect(await rows('carogotchis')).toMatchObject([
      { evolved_at: TEST_NOW + 3 * MINUTE + 1000, last_updated_at: TEST_NOW + 3 * MINUTE },
    ]);
  });
});

describe('a new name', () => {
  it('touches nothing else, and what time has done stays pending', async () => {
    const { world, phone } = await signedIn();
    const pet = await seedCarogotchi(world.kid.id, { stage: 'baby', food: 1443 });
    phone.app.clock.advance(10 * MINUTE);

    const response = await renamePet(phone, pet.id);

    expect(await response.json()).toMatchObject({
      carogotchi: { name: 'Musgo', wellbeing: 'sad', version: 2, actions: {} },
    });
    expect(await rows('carogotchis')).toEqual([{ ...pet, name: 'Musgo', version: 2 }]);
    expect([await count('activity'), await count('security_events')]).toEqual([0, 0]);
    expect(await usage()).toEqual([1]);
  });

  it('that it already has saves nothing, even at the limit', async () => {
    const { world, phone } = await signedIn();
    const pet = await seedCarogotchi(world.kid.id, { stage: 'baby' });
    await seedUsage(world.kid.id, DAILY_MAX);
    const before = await snapshotExceptRenewal();

    expect((await renamePet(phone, pet.id, ' Brote ')).status).toBe(200);
    expect(await refusal(await renamePet(phone, pet.id))).toMatchObject({
      code: 'daily_limit_reached',
    });
    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('given by an administrator is recorded, and not once its owner is retired', async () => {
    const world = await seedRoles();
    const phone = newBrowser();
    const { pass } = await signInAs(phone, world.admin, world.codeA.id);
    const pet = await seedCarogotchi(world.other.id, { stage: 'baby' });

    const { carogotchi } = await (await renamePet(phone, pet.id)).json<{ carogotchi: object }>();

    expect(carogotchi).toMatchObject({ name: 'Musgo', version: 2 });
    expect(carogotchi).not.toHaveProperty('actions');
    const events = await rows('security_events');
    expect(events).toMatchObject([
      {
        type: 'carogotchi_renamed',
        member_id: world.other.id,
        family_id: world.other.family_id,
        device_pass_id: pass.id,
      },
    ]);

    const { store } = hookedStore({ before: () => retiredByAdmin(world, world.other.id) });
    const late = await renamePet(phoneOn(phone, { store }), pet.id, 'Trufa');

    expect(await refusal(late)).toMatchObject({ code: 'not_found' });
    // The third version is that of the retirement.
    expect(await rows('carogotchis')).toMatchObject([{ name: 'Musgo', version: 3 }]);
    expect(
      (await rows('security_events')).filter(({ type }) => type === 'carogotchi_renamed'),
    ).toEqual(events);
  });
});

it('from the nest to a name', async () => {
  const { world, phone } = await signedIn();
  expect(await (await listMine(phone)).json()).toEqual({
    serverNow: TEST_NOW,
    memberId: world.kid.id,
    canAdopt: true,
    carogotchis: [],
    homeMax: 3,
    pendingEggs: [],
  });
  const adopted = carogotchiResponseSchema.parse(await (await adopt(phone)).json()).carogotchi;
  for (let touch = 0; touch < SPECIES.egg.warmthToHatch; touch += 1) {
    expect((await takeCare(phone, adopted.id)).status).toBe(200);
  }
  phone.app.clock.advance(90_000);
  const born = await (await hatch(phone, adopted.id)).json<{ carogotchi: object }>();

  expect(born).toHaveProperty('newSpecies', true);
  expect(born.carogotchi).toMatchObject({ stage: 'baby', name: 'Brote', egg: null, version: 7 });
  expect(await (await listMine(phone)).json()).toMatchObject({
    canAdopt: false,
    carogotchis: [born.carogotchi],
  });
  expect(await rows('carogotchis')).toMatchObject([
    { hatched_at: TEST_NOW + 90_000, last_updated_at: TEST_NOW + MINUTE, created_at: TEST_NOW },
  ]);
  expect((await rows('members')).find(({ id }) => id === world.kid.id)?.version).toBe(2);
});

it('a list writes nothing', async () => {
  const { world, phone } = await signedIn();
  await seedCarogotchi(world.kid.id, { stage: 'baby' });
  phone.app.clock.advance(3 * 24 * 60 * MINUTE);
  const before = await snapshotExceptRenewal();
  const response = await listMine(phone, { 'x-refresh': 'auto' });
  expect(await response.json()).toMatchObject({ carogotchis: [{ wellbeing: 'sick', version: 1 }] });
  expect(await snapshotExceptRenewal()).toEqual(before);
});
