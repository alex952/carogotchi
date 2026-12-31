/**
 * INV-7: nobody changes the Carogotchi of another, except in the ways of a closed list (R40 of
 * CONTRACTS-6.2.md, R109 of CONTRACTS-6.3.md, R161 of CONTRACTS-7.1.md, R217 of CONTRACTS-7.2.md and
 * «Prueba de recorrido de INV-7» of the design of E06). It walks every `POST` that the app serves: a new one without its row
 * here makes it fail.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { DAY, MINUTE, NOW, setUp } from '../collection/setup';
import { newBrowser } from '../support/browser';
import { ACTIONS } from '../support/care';
import {
  FULL,
  newCommandId,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
  seedPendingEgg,
  seedReadyEgg,
  seedResting,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { exampleBody } from '../support/examples';
import { signInAs } from '../support/families';
import { friendshipEggsOf, seedFriendship } from '../support/friendship';
import { type Row, rows, update } from '../support/inspect';
import { seedStack } from '../support/items';
import { isPending } from '../support/pending';
import { retiredByAdmin } from '../support/retirement';
import { registeredRoutes } from '../support/seams';
import { seedMember } from '../support/seed';
import { held, seedSick, TOYS } from '../support/social';

beforeEach(resetDatabase);

/** `:id` is of something of the owner, of whom everybody else is a stranger or an administrator. */
type Target = (ownerId: string, familyId: string) => Promise<string>;
interface Case {
  readonly name: string;
  readonly target: Target;
  /** Over the example of the route. */
  readonly body?: object;
}
type Way =
  /** Only its owner does it, and it changes something of theirs. */
  | { readonly kind: 'owner'; readonly cases: readonly Case[] }
  /** Whoever does it, what the owner has stays as it was. */
  | { readonly kind: 'harmless'; readonly target?: Target }
  /** The closed list: who may, and which columns change. */
  | {
      readonly kind: 'allowed';
      readonly target: Target;
      /** Over the example of the route. */
      readonly body?: object;
      readonly who: readonly Actor[];
      readonly columns: readonly string[];
      /** What whoever does it needs to have. */
      readonly has?: (actorId: string) => Promise<void>;
      /** What the request says that is of whoever does it. */
      readonly names?: (actorId: string) => Promise<object>;
      readonly retired?: true;
    };

/** Those who are not its owner: two ordinary Members and three administrators. */
const ACTORS = ['stranger', 'sibling', 'familyAdmin', 'otherFamilyAdmin', 'clanAdmin'] as const;
type Actor = (typeof ACTORS)[number];

const pet =
  (seed: (memberId: string) => Promise<{ id: string }>): Target =>
  async (ownerId) =>
    (await seed(ownerId)).id;
const sickPet = pet((id) => seedSick(id));
const ownerItself: Target = async (ownerId) => ownerId;
const theirFamily: Target = async (_, familyId) => familyId;
/** What freezes or moves the time of one, and nothing of what it is like (AD-20). */
const INSTANTS = ['last_warmed_at', 'last_updated_at', 'rested_at', 'sad_since', 'version'];

const WAYS: Record<string, Way> = {
  '/api/operator/bootstrap': { kind: 'harmless' },
  '/api/operator/reset-clan-admin': { kind: 'harmless' },
  '/api/device-pass/redeem': { kind: 'harmless' },
  '/api/device-pass/release': { kind: 'harmless' },
  '/api/session/login': { kind: 'harmless' },
  '/api/session/logout': { kind: 'harmless' },
  '/api/profiles': { kind: 'harmless' },
  '/api/me/pin/choose': { kind: 'harmless' },
  '/api/me/pin/verify': { kind: 'harmless' },
  '/api/me/pin/change': { kind: 'harmless' },
  '/api/me/profile': { kind: 'harmless' },
  '/api/clan/rename': { kind: 'harmless' },
  '/api/families': { kind: 'harmless' },
  '/api/families/:id/code/issue': { kind: 'harmless', target: theirFamily },
  '/api/families/:id/code/annul': { kind: 'harmless', target: theirFamily },
  '/api/families/:id/sessions/close': { kind: 'harmless', target: theirFamily },
  '/api/families/:id/members': { kind: 'harmless', target: theirFamily },
  '/api/members/:id/role': { kind: 'harmless', target: ownerItself },
  '/api/members/:id/rename': { kind: 'harmless', target: ownerItself },
  '/api/members/:id/reset-pin': { kind: 'harmless', target: ownerItself },
  // It gives an egg to whoever asks, and never to somebody else.
  '/api/carogotchis/adopt': { kind: 'harmless' },
  '/api/carogotchis/:id/visit': { kind: 'harmless', target: sickPet },
  '/api/carogotchis/:id/emote': { kind: 'harmless', target: sickPet },
  // Only the mark of whoever sends it.
  '/api/while-away/seen': { kind: 'harmless' },

  '/api/carogotchis/:id/care': {
    kind: 'owner',
    cases: [
      { name: 'warm', target: pet((id) => seedCarogotchi(id)), body: { action: 'warm' } },
      ...ACTIONS.map(([action, seed]) => ({
        name: action,
        target: pet((id) => seedBaby(id, seed)),
        body: { action },
      })),
    ],
  },
  '/api/carogotchis/:id/hatch': {
    kind: 'owner',
    cases: [{ name: 'a ready egg', target: pet((id) => seedReadyEgg(id)) }],
  },
  '/api/carogotchis/:id/evolve': {
    kind: 'owner',
    cases: [{ name: 'a grown baby', target: pet((id) => seedGrownBaby(id)) }],
  },
  '/api/carogotchis/:id/rest': {
    kind: 'owner',
    cases: [{ name: 'an adult', target: pet((id) => seedAdult(id)) }],
  },
  '/api/carogotchis/:id/come-home': {
    kind: 'owner',
    cases: [{ name: 'one that rests', target: pet((id) => seedResting(id)) }],
  },
  '/api/eggs/:id/claim': {
    kind: 'owner',
    cases: [{ name: 'an egg that waits', target: pet((id) => seedPendingEgg(id)) }],
  },

  '/api/carogotchis/:id/help': {
    kind: 'allowed',
    target: sickPet,
    who: ACTORS,
    columns: ['food', 'sick_help_count', 'version'],
  },
  // Food, which is not a help: it leaves the count as it was.
  '/api/carogotchis/:id/gift': {
    kind: 'allowed',
    target: sickPet,
    body: { itemId: 'baya' },
    has: (actorId) => seedStack(actorId, 'baya', 1),
    who: ACTORS,
    columns: ['food', 'version'],
  },
  // It is still sick, and no help is counted.
  '/api/carogotchis/:id/date': {
    kind: 'allowed',
    target: sickPet,
    names: async (actorId) => ({ withCarogotchiId: (await seedBaby(actorId)).id }),
    who: ACTORS,
    columns: ['happiness', 'version'],
  },
  '/api/carogotchis/:id/rename': {
    kind: 'allowed',
    target: sickPet,
    // Not the name that the seeds give.
    body: { name: 'Musgo' },
    who: ['familyAdmin', 'clanAdmin'],
    columns: ['name', 'version'],
  },
  '/api/members/:id/retire': {
    kind: 'allowed',
    target: ownerItself,
    who: ['familyAdmin', 'clanAdmin'],
    columns: INSTANTS,
  },
  '/api/members/:id/reactivate': {
    kind: 'allowed',
    target: ownerItself,
    who: ['clanAdmin'],
    columns: INSTANTS,
    retired: true,
  },
};

const POSTS = registeredRoutes().filter(({ method }) => method === 'POST');
const callerOf = (path: string) => POSTS.find((route) => route.path === path)?.caller;

/** The kid with one of each kind that a route could want, and a phone for each of the others. */
async function owned() {
  const { world, clock, phoneOf } = await setUp();
  await seedAdult(world.kid.id);
  const sibling = await seedMember(world.familyA.id, { name: 'Hermana' });
  const people = {
    stranger: world.other,
    sibling,
    familyAdmin: world.tutor,
    otherFamilyAdmin: world.otherTutor,
    clanAdmin: world.admin,
  } as const satisfies Record<Actor, { id: string }>;
  const phoneFor = async (actor: Actor) => {
    if (actor !== 'sibling') {
      const who = {
        stranger: 'other',
        familyAdmin: 'tutor',
        otherFamilyAdmin: 'otherTutor',
      } as const;
      return phoneOf(actor === 'clanAdmin' ? 'admin' : who[actor]);
    }
    const phone = newBrowser({ clock });
    await signInAs(phone, sibling, world.codeA.id);
    return phone;
  };
  return { world, clock, owner: world.kid, people, phoneFor, phoneOf };
}

const petsOf = async (ownerId: string) =>
  (await rows('carogotchis')).filter(({ member_id }) => member_id === ownerId);

/** The example of the route as the screen of that Member sends it. */
function bodyOf(path: string, memberId: string, changes: object = {}) {
  const example = { ...exampleBody(path), ...changes };
  return {
    ...example,
    ...('commandId' in example && { commandId: newCommandId() }),
    ...('memberId' in example && { memberId }),
  };
}

const changedColumns = (before: readonly Row[], after: readonly Row[]) => {
  expect(after.map(({ id }) => id)).toEqual(before.map(({ id }) => id));
  return [
    ...new Set(
      after.flatMap((row, at) =>
        Object.keys(row).filter((column) => row[column] !== before[at]?.[column]),
      ),
    ),
  ].sort();
};

it('E06-REQ-39 (R40): every `POST` has its row here, and there is none of a route that is gone', () => {
  expect(Object.keys(WAYS).sort()).toEqual(POSTS.map(({ path }) => path).sort());
});

it('E06-REQ-39 (R40): the list of who changes that of another is closed', () => {
  const allowed = Object.entries(WAYS).filter(([, { kind }]) => kind === 'allowed');
  expect(allowed.map(([path]) => path).sort()).toEqual([
    '/api/carogotchis/:id/date',
    '/api/carogotchis/:id/gift',
    '/api/carogotchis/:id/help',
    '/api/carogotchis/:id/rename',
    '/api/members/:id/reactivate',
    '/api/members/:id/retire',
  ]);
});

const OF_OWNER = Object.entries(WAYS).flatMap(([path, way]) =>
  way.kind === 'owner' ? way.cases.map((one) => [path, one.name, one] as const) : [],
);

describe('what only its owner does', () => {
  it.each(OF_OWNER)(
    'E06-REQ-39 (R40): %s, %s: refused to everybody else, and then done by its owner',
    async (path, _, { target, body }) => {
      const { world, owner, people, phoneFor, phoneOf } = await owned();
      const url = path.replace(':id', await target(owner.id, world.familyA.id));
      const before = await petsOf(owner.id);
      const grants = await rows('grants');

      for (const actor of ACTORS) {
        const phone = await phoneFor(actor);
        const sent = await phone.post(url, bodyOf(path, people[actor].id, body));
        expect([403, 404], `${actor}: ${sent.status}`).toContain(sent.status);
        expect(await petsOf(owner.id), actor).toEqual(before);
        expect(await rows('grants'), actor).toEqual(grants);
      }

      // The control: it was ready, so what stopped the others was not the game.
      const own = await phoneOf('kid');
      const done = await own.post(url, bodyOf(path, owner.id, body));
      expect(done.status, await done.clone().text()).toBeLessThan(300);
      expect(await petsOf(owner.id)).not.toEqual(before);
    },
  );
});

const HARMLESS = Object.entries(WAYS).flatMap(([path, way]) =>
  way.kind === 'harmless' && !isPending(path) ? [[path, way] as const] : [],
);

describe('what touches none of another', () => {
  it.each(HARMLESS)('E06-REQ-39 (R40): %s, whoever does it', async (path, { target }) => {
    for (const actor of ACTORS) {
      await resetDatabase();
      const { world, owner, people, phoneFor } = await owned();
      await seedSick(owner.id);
      const id = await target?.(owner.id, world.familyA.id);
      const before = await petsOf(owner.id);
      const phone = await phoneFor(actor);
      const url = path.replace(':id', String(id));

      // As their own screen, and as that of the owner.
      for (const memberId of [people[actor].id, owner.id]) {
        const sent = await phone.post(url, bodyOf(path, memberId));

        expect(sent.status, actor).toBeLessThan(500);
        // With a body that is not valid it would prove nothing.
        if (callerOf(path) === 'session') expect(sent.status, actor).not.toBe(422);
        expect(await petsOf(owner.id), actor).toEqual(before);
      }
    }
  });
});

const ALLOWED = Object.entries(WAYS).flatMap(([path, way]) =>
  way.kind === 'allowed' && !isPending(path)
    ? ACTORS.map((actor) => [path, actor, way] as const)
    : [],
);

describe('the closed list', () => {
  it.each(ALLOWED)('E06-REQ-39 (R40): %s by %s', async (path, actor, way) => {
    const { world, clock, owner, people, phoneFor } = await owned();
    const id = await way.target(owner.id, world.familyA.id);
    // Each instant that a return moves has a value in one of them.
    const sad = await seedBaby(owner.id, { food: 0, wellbeing: 'sad', sad_since: NOW });
    const warmed = await seedCarogotchi(owner.id, { warmth: 1, last_warmed_at: NOW });
    await seedResting(owner.id);
    await way.has?.(people[actor].id);
    const named = await way.names?.(people[actor].id);
    if (way.retired) {
      await retiredByAdmin(world, owner.id);
      clock.advance(DAY);
    }
    const before = await petsOf(owner.id);
    const phone = await phoneFor(actor);

    const sent = await phone.post(
      path.replace(':id', id),
      bodyOf(path, people[actor].id, { ...way.body, ...named }),
    );

    const changed = changedColumns(before, await petsOf(owner.id));
    if (!way.who.includes(actor)) {
      expect([403, 404]).toContain(sent.status);
      expect(changed).toEqual([]);
      return;
    }
    expect(sent.status, await sent.clone().text()).toBeLessThan(300);
    expect(changed.filter((column) => !way.columns.includes(column))).toEqual([]);
    if (path.startsWith('/api/carogotchis')) {
      expect(changed, 'and all of them do').toEqual([...way.columns].sort());
      const others = (await petsOf(owner.id)).filter((row) => row.id !== id);
      expect(others).toEqual(before.filter((row) => row.id !== id));
    }
    if (way.retired) {
      const moved = async (one: string) => (await petsOf(owner.id)).find((row) => row.id === one);
      expect(await moved(sad.id)).toMatchObject({ sad_since: NOW + DAY, food: 0 });
      expect(await moved(warmed.id)).toMatchObject({ last_warmed_at: NOW + DAY, warmth: 1 });
    }
  });

  const GIFT = '/api/carogotchis/:id/gift';

  it.each(ACTORS)(
    'E06-REQ-87 (R109): a medicine by %s changes the stats, the wellbeing and the count, and no more',
    async (actor) => {
      const { world, owner, people, phoneFor } = await owned();
      const id = await pet((ownerId) => seedSick(ownerId, { asleep: 1, sick_help_count: 2 }))(
        owner.id,
        world.familyA.id,
      );
      await seedStack(people[actor].id, 'tirita', 1);
      await seedStack(owner.id, 'tirita', 1);
      const before = await petsOf(owner.id);

      const sent = await (await phoneFor(actor)).post(
        GIFT.replace(':id', id),
        bodyOf(GIFT, people[actor].id, { itemId: 'tirita' }),
      );

      expect(sent.status, await sent.clone().text()).toBe(200);
      const after = await petsOf(owner.id);
      expect(changedColumns(before, after)).toEqual(
        [
          'energy',
          'food',
          'happiness',
          'hygiene',
          'sick_help_count',
          'version',
          'wellbeing',
        ].sort(),
      );
      expect(after.filter((row) => row.id !== id)).toEqual(before.filter((row) => row.id !== id));
      expect(await held(owner.id)).toEqual({ tirita: 1 });
    },
  );

  it.each(ACTORS.flatMap((actor) => TOYS.map((itemId) => [actor, itemId] as const)))(
    'E06-REQ-87 (R109): a toy by %s changes none, and only adds one to the stack of the owner: %s',
    async (actor, itemId) => {
      const { world, owner, people, phoneFor } = await owned();
      const id = await sickPet(owner.id, world.familyA.id);
      for (const { id: memberId } of [...Object.values(people), owner]) {
        for (const one of TOYS) await seedStack(memberId, one, 2);
      }
      const before = await petsOf(owner.id);
      const stacks = await rows('item_stacks');

      const sent = await (await phoneFor(actor)).post(
        GIFT.replace(':id', id),
        bodyOf(GIFT, people[actor].id, { itemId }),
      );

      expect(sent.status, await sent.clone().text()).toBe(200);
      expect(await petsOf(owner.id)).toEqual(before);
      const quantityFor: Record<string, number> = { [people[actor].id]: 1, [owner.id]: 3 };
      expect(await rows('item_stacks')).toEqual(
        stacks.map((row) =>
          row.item_id === itemId && quantityFor[String(row.member_id)]
            ? { ...row, quantity: quantityFor[String(row.member_id)], version: 2 }
            : row,
        ),
      );
    },
  );

  it('E06-REQ-87 (R109): no other route adds to the backpack of another', async () => {
    for (const { path } of POSTS.filter((one) => one.path !== GIFT)) {
      const way = WAYS[path];
      await resetDatabase();
      const { world, owner, people, phoneFor } = await owned();
      const target =
        way?.kind === 'owner'
          ? way.cases[0]?.target
          : (way as { target?: Target } | undefined)?.target;
      const id = await target?.(owner.id, world.familyA.id);
      await seedStack(owner.id, 'pelota', 1);
      const phone = await phoneFor('clanAdmin');

      const body = way?.kind === 'owner' ? way.cases[0]?.body : undefined;
      await phone.post(path.replace(':id', String(id)), bodyOf(path, people.clanAdmin.id, body));

      expect(await held(owner.id), path).toEqual({ pelota: 1 });
    }
  });

  const DATE = '/api/carogotchis/:id/date';
  /** What `advance` moves in a baby that is awake, besides what a date does. */
  const TIME = ['energy', 'food', 'growth_minutes', 'hygiene', 'last_updated_at'];

  it.each(
    ACTORS.flatMap((actor) =>
      (
        [
          ['one that is well', {}, ['happiness', 'version']],
          [
            'one that stops being sad',
            { happiness: 1000, wellbeing: 'sad', sad_since: NOW },
            ['happiness', 'sad_since', 'version', 'wellbeing'],
          ],
          ['one that is full', { happiness: 7200 }, ['version']],
          [
            'one that had got sick and nobody had saved it',
            { ...FULL, last_updated_at: NOW - 3400 * MINUTE },
            // 0 of happiness, and the date.
            ['happiness', 'version', 'wellbeing', ...TIME],
          ],
        ] as const
      ).map(([what, seed, columns]) => [actor, what, seed, columns] as const),
    ),
  )(
    'E07-REQ-32 (R161): a date of %s with %s changes no more than it should',
    async (actor, _, seed, columns) => {
      const { owner, people, phoneFor } = await owned();
      const actorId = people[actor].id;
      const { id } = await seedBaby(owner.id, {
        food: 3000,
        hygiene: 3000,
        happiness: 3000,
        energy: 3000,
        ...seed,
      });
      await seedSick(owner.id);
      const mine = await seedBaby(actorId, { happiness: 3000 });
      await seedSick(actorId);
      for (const memberId of [owner.id, actorId]) await seedStack(memberId, 'pelota', 1);
      const [before, beforeOwn] = [await petsOf(owner.id), await petsOf(actorId)];
      /** All that either of them has besides their Carogotchis, but the use of whoever asks. */
      const rest = async () => ({
        members: await rows('members'),
        stacks: await rows('item_stacks'),
        streaks: await rows('streaks'),
        grants: await rows('grants'),
        visits: await rows('visits'),
        usage: (await rows('daily_usage')).filter(({ member_id }) => member_id !== actorId),
      });
      const had = await rest();

      const sent = await (await phoneFor(actor)).post(
        DATE.replace(':id', id),
        bodyOf(DATE, actorId, { withCarogotchiId: mine.id }),
      );

      expect(sent.status, await sent.clone().text()).toBe(200);
      const after = await petsOf(owner.id);
      expect(changedColumns(before, after)).toEqual([...columns].sort());
      expect(after.filter((row) => row.id !== id)).toEqual(before.filter((row) => row.id !== id));
      const afterOwn = await petsOf(actorId);
      expect(changedColumns(beforeOwn, afterOwn)).toEqual(['happiness', 'version']);
      expect(afterOwn.filter((row) => row.id !== mine.id)).toEqual(
        beforeOwn.filter((row) => row.id !== mine.id),
      );
      expect(await rest()).toEqual(had);
    },
  );

  it.each(ACTORS)(
    'E07-REQ-36, E07-REQ-41 (R217): a date of %s that reaches a milestone: one row more in `grants`, or none within a Family',
    async (actor) => {
      const { world, owner, people, phoneFor } = await owned();
      const who = people[actor];
      const { id } = await seedBaby(owner.id, { happiness: 3000 });
      const mine = await seedBaby(who.id, { happiness: 3000 });
      const isWithin = who.family_id === owner.family_id;
      const pair = await seedFriendship(mine, { id }, 19, { cross_family: isWithin ? 0 : 1 });
      // Their house is full, and they have an egg that waits already.
      await seedAdult(owner.id);
      await seedPendingEgg(owner.id);
      for (const memberId of [owner.id, who.id]) await seedStack(memberId, 'pelota', 1);
      const before = await petsOf(owner.id);
      const grants = await rows('grants');
      const rest = async () => ({
        members: await rows('members'),
        stacks: await rows('item_stacks'),
        streaks: await rows('streaks'),
        visits: await rows('visits'),
        usage: (await rows('daily_usage')).filter(({ member_id }) => member_id !== who.id),
      });
      const had = await rest();

      const sent = await (await phoneFor(actor)).post(
        DATE.replace(':id', id),
        bodyOf(DATE, who.id, { withCarogotchiId: mine.id }),
      );

      expect(sent.status, await sent.clone().text()).toBe(200);
      const after = await petsOf(owner.id);
      expect(changedColumns(before, after)).toEqual(['happiness', 'version']);
      expect(after.filter((row) => row.id !== id)).toEqual(before.filter((row) => row.id !== id));
      expect(await rest()).toEqual(had);
      const now = await rows('grants');
      const known = new Set(grants.map((row) => row.id));
      expect(now.filter((row) => known.has(row.id))).toEqual(grants);
      expect(
        now
          .filter((row) => !known.has(row.id))
          .map((row) => row.member_id)
          .sort(),
      ).toEqual(isWithin ? [] : [owner.id, who.id].sort());
      if (isWithin) return;
      expect(await friendshipEggsOf(owner.id)).toMatchObject([
        {
          grant_key: `friendship:${pair.id}:1:${owner.id}`,
          status: 'pending',
          carogotchi_id: null,
        },
      ]);
      expect(world.kid.id).toBe(owner.id);
    },
  );

  it('E06-REQ-39 (R40): a help changes no more than its stat, whichever it is', async () => {
    const { owner, people, phoneFor } = await owned();
    const { id } = await seedSick(owner.id, { name: 'Musgo' });
    const phone = await phoneFor('stranger');
    for (const [kind, stat] of [
      ['feed', 'food'],
      ['clean', 'hygiene'],
      ['cheer', 'happiness'],
    ] as const) {
      await update('carogotchis', id, { sick_help_count: 0 });
      const before = await petsOf(owner.id);
      const path = '/api/carogotchis/:id/help';

      const sent = await phone.post(
        path.replace(':id', id),
        bodyOf(path, people.stranger.id, { kind }),
      );

      expect(sent.status).toBe(200);
      expect(changedColumns(before, await petsOf(owner.id))).toEqual(
        [stat, 'sick_help_count', 'version'].sort(),
      );
    }
  });
});
