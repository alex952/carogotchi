/** An item and an Emote that the content retires: nobody gives or sends them any more (AD-10). */
import { afterAll, beforeEach, expect, it, vi } from 'vitest';

const CONTENT = '@caromagotchi/content/data';

/** The app and the helpers of the tests, over a content in which both are retired, or are not. */
async function deploy(retired: boolean) {
  vi.resetModules();
  vi.doMock(CONTENT, async (original) => {
    const content = await original<typeof import('@caromagotchi/content/data')>();
    const items = content.items.map((item) => (item.id === 'baya' ? { ...item, retired } : item));
    const emotes = content.emotes.map((one) => (one.id === 'risa' ? { ...one, retired } : one));
    return {
      ...content,
      items,
      emotes,
      findItem: (id: string) => items.find((item) => item.id === id),
      findEmote: (id: string) => emotes.find((one) => one.id === id),
    };
  });
  return {
    ...(await import('../../../test/care-retirement/setup')),
    ...(await import('../../../test/support/admin')),
    ...(await import('../../../test/support/carogotchis')),
    ...(await import('../../../test/support/clock')),
    ...(await import('../../../test/support/database')),
    ...(await import('../../../test/support/inspect')),
    ...(await import('../../../test/support/items')),
    ...(await import('../../../test/support/social')),
  };
}

beforeEach(async () => (await deploy(false)).resetDatabase());
afterAll(() => vi.doUnmock(CONTENT));

const invalid = (field: string) => ({
  status: 422,
  code: 'validation_failed',
  details: { fields: [field] },
});

it('R77, R78: is not valid, before `no_item`, the reason of the game and the limit', async () => {
  const game = await deploy(true);
  const { world, phoneOf } = await game.setUp();
  const { kid, other } = world;
  const phone = await phoneOf('kid');
  const egg = await game.seedCarogotchi(other.id);
  const pet = await game.seedBaby(other.id, { food: 0 });
  await game.seedUsage(kid.id, 1, game.TEST_NOW, 'gift');
  await game.seedUsage(kid.id, 5, game.TEST_NOW, 'emote');
  const giving = async (id: string) => game.told(await game.sendGift(phone, id, 'baya'));

  expect(await giving(egg.id)).toMatchObject(invalid('itemId'));
  await game.seedStack(kid.id, 'baya', 2);
  const before = await game.snapshotExceptRenewal();
  expect(await giving(pet.id)).toMatchObject(invalid('itemId'));
  expect(await game.told(await game.sendEmote(phone, pet.id, 'risa'))).toMatchObject(
    invalid('emoteId'),
  );
  // Whose screen it is goes before.
  const memberId = other.id;
  for (const sent of [
    game.sendGift(phone, pet.id, 'baya', { memberId }),
    game.sendEmote(phone, pet.id, 'risa', { memberId }),
  ]) {
    expect(await game.told(await sent)).toMatchObject({ code: 'forbidden' });
  }
  expect(await game.snapshotExceptRenewal()).toEqual(before);
});

it('R93: what was answered before stays answered', async () => {
  const old = await deploy(false);
  const { world, phoneOf } = await old.setUp();
  const phone = await phoneOf('kid');
  await old.seedStack(world.kid.id, 'baya', 1);
  const { id } = await old.seedBaby(world.other.id, { food: 0 });
  const [one, two] = [{ commandId: old.newCommandId() }, { commandId: old.newCommandId() }];
  const first = await old.gifted(await old.sendGift(phone, id, 'baya', one));
  const second = await old.emoted(await old.sendEmote(phone, id, 'risa', two));

  const now = await deploy(true);
  const later = now.sameBrowser(phone, {});

  expect(await now.gifted(await now.sendGift(later, id, 'baya', one))).toEqual(first);
  expect(await now.emoted(await now.sendEmote(later, id, 'risa', two))).toEqual(second);
});
