/**
 * An item and an Emote that the content retires (AD-10): nobody gives or sends them any more, whoever
 * has units keeps them, and what was answered before stays answered (R77, R78, R93). The content is
 * replaced and the whole app is loaded again, as in a deploy: none of them is retired yet.
 */
import { afterAll, beforeEach, expect, it, vi } from 'vitest';

const CONTENT = '@caromagotchi/content/data';

/** The app and the helpers of the tests over a content in which `galleta` and `risa` are retired, or are not. */
async function deploy(retired: boolean) {
  vi.resetModules();
  vi.doMock(CONTENT, async (original) => {
    const content = await original<typeof import('@caromagotchi/content/data')>();
    const items = content.items.map((one) => (one.id === 'galleta' ? { ...one, retired } : one));
    const emotes = content.emotes.map((one) => (one.id === 'risa' ? { ...one, retired } : one));
    return {
      ...content,
      items,
      findItem: (id: string) => items.find((one) => one.id === id),
      emotes,
      findEmote: (id: string) => emotes.find((one) => one.id === id),
    };
  });
  return {
    ...(await import('../support/admin')),
    ...(await import('../support/adoption')),
    ...(await import('../support/carogotchis')),
    ...(await import('../support/database')),
    ...(await import('../support/items')),
    ...(await import('../support/social')),
    ...(await import('../collection/setup')),
  };
}

beforeEach(async () => {
  const { resetDatabase } = await deploy(false);
  await resetDatabase();
});
afterAll(() => vi.doUnmock(CONTENT));

const refusedBy = (field: string) => ({
  status: 422,
  code: 'validation_failed',
  details: { fields: [field] },
});

it('E06-REQ-68: a retired item is validation_failed by `itemId`, also with units, before any other reason', async () => {
  const game = await deploy(true);
  const { world, phoneOf } = await game.setUp();
  await game.seedStack(world.kid.id, 'galleta', 2);
  await game.seedStack(world.kid.id, 'baya', 1);
  const phone = await phoneOf('kid');
  const sick = await game.seedSick(world.other.id);
  const [egg, full] = [
    await game.seedCarogotchi(world.other.id),
    await game.seedBaby(world.other.id),
  ];
  const before = await game.kept();

  for (const { id } of [sick, egg, full]) {
    expect(await game.told(await game.sendGift(phone, id, 'galleta'))).toEqual(refusedBy('itemId'));
  }

  expect(await game.kept()).toEqual(before);
  // Control: another one of the same kind is accepted.
  await game.gifted(await game.sendGift(phone, sick.id, 'baya'));
  // Nor does the limit go first.
  expect(await game.told(await game.sendGift(phone, sick.id, 'galleta'))).toEqual(
    refusedBy('itemId'),
  );
  expect(await game.held(world.kid.id)).toEqual({ galleta: 2, baya: 0 });
});

it('E06-REQ-68: of a retired one without units, the same, and not `no_item`', async () => {
  const game = await deploy(true);
  const { world, phoneOf } = await game.setUp();
  const sick = await game.seedSick(world.other.id);

  const sent = await game.sendGift(await phoneOf('kid'), sick.id, 'galleta');

  expect(await game.told(sent)).toEqual(refusedBy('itemId'));
});

it('E06-REQ-75: a retired Emote is validation_failed by `emoteId`, and saves nothing', async () => {
  const game = await deploy(true);
  const { world, phoneOf } = await game.setUp();
  const phone = await phoneOf('kid');
  const pets = [await game.seedSick(world.other.id), await game.seedCarogotchi(world.other.id)];
  const before = await game.kept();

  for (const { id } of pets) {
    expect(await game.told(await game.sendEmote(phone, id, 'risa'))).toEqual(refusedBy('emoteId'));
  }

  expect(await game.kept()).toEqual(before);
  for (let sent = 0; sent < game.LIMITS.emote; sent += 1) {
    await game.emoted(await game.sendEmote(phone, String(pets[0]?.id), 'hola'));
  }
  // Nor does the limit go first.
  const sixth = await game.sendEmote(phone, String(pets[0]?.id), 'risa');
  expect(await game.told(sixth)).toEqual(refusedBy('emoteId'));
});

it('E06-REQ-75 (R78): whose screen it is goes before it', async () => {
  const game = await deploy(true);
  const { world, phoneOf } = await game.setUp();
  const pet = await game.seedSick(world.other.id);
  await game.seedStack(world.kid.id, 'galleta', 1);
  const phone = await phoneOf('kid');
  const memberId = world.tutor.id;

  for (const sent of [
    await game.sendEmote(phone, pet.id, 'risa', { memberId }),
    await game.sendGift(phone, pet.id, 'galleta', { memberId }),
  ]) {
    expect(await game.told(sent)).toEqual({ status: 403, code: 'forbidden' });
  }
});

it('E06-REQ-78 (R93): the replay of both answers the same after they are retired', async () => {
  const old = await deploy(false);
  const { world, phoneOf } = await old.setUp();
  await old.seedStack(world.kid.id, 'galleta', 2);
  const pet = await old.seedSick(world.other.id);
  const phone = await phoneOf('kid');
  const [gift, emote] = [{ commandId: old.newCommandId() }, { commandId: old.newCommandId() }];
  const given = await old.success(await old.sendGift(phone, pet.id, 'galleta', gift));
  const sent = await old.success(await old.sendEmote(phone, pet.id, 'risa', emote));
  const before = await old.kept();

  const now = await deploy(true);
  const later = now.sameBrowser(phone, {});

  expect(await now.success(await now.sendGift(later, pet.id, 'galleta', gift))).toEqual(given);
  expect(await now.success(await now.sendEmote(later, pet.id, 'risa', emote))).toEqual(sent);
  expect(await now.kept()).toEqual(before);
  // Control: they are retired for a new command.
  expect(await now.told(await now.sendGift(later, pet.id, 'galleta'))).toEqual(refusedBy('itemId'));
});
