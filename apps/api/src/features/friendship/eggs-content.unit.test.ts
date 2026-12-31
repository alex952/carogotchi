/**
 * The eggs of friendship with other content: closer eggs, the first one with the first date of a pair,
 * and one of the Species retired. The content is replaced for the whole file, because it is read once.
 */
import { beforeEach, expect, it, vi } from 'vitest';

const figures = vi.hoisted(() => ({ firstEggAt: 10, eggEvery: 10 }));

vi.mock('@caromagotchi/content/data', async (original) => {
  const content = await original<typeof import('@caromagotchi/content/data')>();
  const retired = content.species.find(({ origin }) => origin === 'friendship')?.id;
  return {
    ...content,
    // The same object, so that a test can move its thresholds.
    friendship: Object.assign(figures, { ...content.friendship, ...figures }),
    species: content.species.map((one) => (one.id === retired ? { ...one, retired: true } : one)),
  };
});

// The Worker entry point has already loaded the content.
vi.resetModules();
const { species } = await import('@caromagotchi/content/data');
const { DAY, setUp } = await import('../../../test/collection/setup');
const { claimEgg, seedBaby, seedPendingEgg } = await import('../../../test/support/carogotchis');
const { resetDatabase } = await import('../../../test/support/database');
const { dated, friendshipEggsOf, seedFriendship, sendDate } = await import(
  '../../../test/support/friendship'
);
const { onlyRow, update } = await import('../../../test/support/inspect');

const [retired, inUse] = species.flatMap(({ id, origin }) => (origin === 'friendship' ? [id] : []));
const fine = { food: 7000, hygiene: 7000, happiness: 2000, energy: 7000 } as const;

beforeEach(async () => {
  await resetDatabase();
  Object.assign(figures, { firstEggAt: 10, eggEvery: 10 });
});

async function pair() {
  const setup = await setUp();
  const own = await seedBaby(setup.world.kid.id, fine);
  const visited = await seedBaby(setup.world.other.id, fine);
  /** One a day, with the visited one as well as on the first. */
  const go = async () => {
    for (const { id } of [own, visited]) {
      await update('carogotchis', id, { ...fine, last_updated_at: setup.clock.now() });
    }
    const answer = await dated(await sendDate(await setup.phoneOf('kid'), visited.id, own.id));
    setup.clock.advance(DAY);
    return answer;
  };
  return { ...setup, own, visited, go };
}

it('R204: with eggs each 10 points, the six dates of the backlog', async () => {
  const { world, own, visited, go } = await pair();
  await seedFriendship(own, visited, 48, { milestones_granted: 1 });
  const found = [];
  for (let date = 0; date < 6; date += 1) {
    const { friendship, granted } = await go();
    const { milestones_granted } = await onlyRow('friendships');
    found.push([friendship.points, granted.length, milestones_granted]);
  }
  expect(found).toEqual([
    [50, 1, 2],
    [52, 1, 3],
    [54, 1, 4],
    [56, 1, 5],
    [58, 0, 5],
    [60, 1, 6],
  ]);
  expect(await friendshipEggsOf(world.other.id)).toHaveLength(5);
});

it('R212: the first date of a pair may give the first egg, with the id of its new row', async () => {
  figures.firstEggAt = 2;
  const { world, go } = await pair();

  expect((await go()).granted).toHaveLength(1);

  const { id, ...row } = await onlyRow('friendships');
  expect(row).toMatchObject({ points: 2, milestones_granted: 1, version: 1 });
  for (const { id: memberId } of [world.kid, world.other]) {
    expect(await friendshipEggsOf(memberId)).toMatchObject([
      { grant_key: `friendship:${id}:1:${memberId}` },
    ]);
  }
});

it('R207: thresholds that go up take nothing back, and give none until they are passed again', async () => {
  const { world, own, visited, go } = await pair();
  await seedFriendship(own, visited, 18, { milestones_granted: 1 });
  expect((await go()).granted).toHaveLength(1);
  Object.assign(figures, { firstEggAt: 20, eggEvery: 4 });

  const found = [];
  for (let date = 0; date < 4; date += 1) {
    const { granted, friendship } = await go();
    found.push([friendship.points, granted.length]);
  }

  // The third one is at 28.
  expect(found).toEqual([
    [22, 0],
    [24, 0],
    [26, 0],
    [28, 1],
  ]);
  expect(await friendshipEggsOf(world.kid.id)).toHaveLength(2);
  expect(await onlyRow('friendships')).toMatchObject({ milestones_granted: 3 });
});

it('R208: a retired Species is never drawn, also when the owner has the only other one', async () => {
  const { world, phoneOf, own, visited, go } = await pair();
  await seedFriendship(own, visited, 9, { milestones_granted: 0 });
  await seedPendingEgg(world.other.id, { content_id: String(inUse) });

  const { granted } = await go();

  expect(granted).toMatchObject([{ speciesId: inUse }]);
  expect(await friendshipEggsOf(world.other.id)).toMatchObject([{ content_id: inUse }]);
  // One that was won before it was retired still comes home.
  const egg = await seedPendingEgg(world.kid.id, { content_id: String(retired) });
  expect((await claimEgg(await phoneOf('kid'), egg.id)).status).toBe(201);
});
