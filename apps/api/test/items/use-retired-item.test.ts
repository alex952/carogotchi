/**
 * An item that the content retires (AD-10): nobody can use it, whoever has it keeps it, and what was
 * answered before stays answered. The content is replaced and the whole app is loaded again, as in a
 * deploy: none of the nine is retired yet.
 */
import { afterAll, beforeEach, expect, it, vi } from 'vitest';

const CONTENT = '@caromagotchi/content/data';

/** The app and the helpers of the tests over a content in which `galleta` is retired, or is not. */
async function deploy(retired: boolean) {
  vi.resetModules();
  vi.doMock(CONTENT, async (original) => {
    const content = await original<typeof import('@caromagotchi/content/data')>();
    const items = content.items.map((item) =>
      item.id === 'galleta' ? { ...item, retired } : item,
    );
    return { ...content, items, findItem: (id: string) => items.find((item) => item.id === id) };
  });
  return {
    ...(await import('../support/admin')),
    ...(await import('../support/adoption')),
    ...(await import('../support/carogotchis')),
    ...(await import('../support/database')),
    ...(await import('../support/entry-and-me')),
    ...(await import('../support/items')),
    ...(await import('./setup')),
  };
}

beforeEach(async () => {
  const { resetDatabase } = await deploy(false);
  await resetDatabase();
});
afterAll(() => vi.doUnmock(CONTENT));

it('E04-REQ-31: a retired one is validation_failed by `itemId`, and stays in its stack', async () => {
  const game = await deploy(true);
  const { use, kid } = await game.holder({ galleta: 2, baya: 1 });
  const before = await game.everything();

  await game.expectInvalid(await use('feed', 'galleta'), ['itemId']);

  expect(await game.everything()).toEqual(before);
  // Control: another one of the same kind is accepted.
  await game.success(await use('feed', 'baya'));
  expect(await game.stackOf(kid.id, 'galleta')).toEqual({ quantity: 2, version: 1 });
});

it('E04-REQ-31: goes before `no_item`, before the reason of the game and before the limit', async () => {
  const game = await deploy(true);
  const { use, phone, kid } = await game.holder({}, { food: 7200 });
  const egg = await game.seedCarogotchi(kid.id);
  await game.seedUsage(kid.id, game.DAILY_MAX);

  await game.expectInvalid(await use('feed', 'galleta'), ['itemId']);
  await game.expectInvalid(await game.takeCareWith(phone, egg.id, 'feed', 'galleta'), ['itemId']);
});

it('E04-REQ-43: the replay of a use answers the same after its item is retired', async () => {
  const old = await deploy(false);
  const { use, phone, pet, kid } = await old.holder({ galleta: 2 });
  const commandId = old.newCommandId();
  const first = await old.success(await use('feed', 'galleta', commandId));
  const before = await old.everything();

  const now = await deploy(true);
  const later = now.sameBrowser(phone, {});
  const again = await now.takeCareWith(later, pet.id, 'feed', 'galleta', commandId);

  expect(await now.success(again)).toEqual(first);
  expect(await now.everything()).toEqual(before);
  expect(await now.stackOf(kid.id, 'galleta')).toEqual({ quantity: 1, version: 2 });
  // Control: it is retired for a new command.
  await now.expectInvalid(await now.takeCareWith(later, pet.id, 'feed', 'galleta'), ['itemId']);
});
