/**
 * A Species that the content has retired: no egg brings it any more, and one that was won before
 * still comes home. The content is replaced for the whole file, because none is retired yet.
 */
import { expect, it, vi } from 'vitest';

vi.mock('@caromagotchi/content/data', async (original) => {
  const content = await original<typeof import('@caromagotchi/content/data')>();
  const species = content.species.map((one, index) =>
    index === 0 ? { ...one, retired: true } : one,
  );
  return { ...content, species };
});

// The Worker entry point has already loaded the content.
vi.resetModules();
const { species } = await import('@caromagotchi/content/data');
const { claimEgg, seedBaby, seedPendingEgg, seedStreak, takeCare } = await import(
  '../../../test/support/carogotchis'
);
const { resetDatabase } = await import('../../../test/support/database');
const { signedIn } = await import('../../../test/support/world');

it('is not drawn, and the egg that already had it comes home', async () => {
  await resetDatabase();
  const { world, phone } = await signedIn();
  const kid = world.kid.id;
  const { id } = await seedBaby(kid, { food: 3000 });
  await seedStreak(kid, { current: 2, last_day: '2026-01-14' });
  const retired = String(species[0]?.id);

  // The seed 0 gives the first one of the draw.
  expect(await (await takeCare(phone, id, 'feed')).json()).toMatchObject({
    granted: [{ kind: 'egg', speciesId: species[1]?.id }],
  });

  const egg = await seedPendingEgg(kid, { content_id: retired });
  const response = await claimEgg(phone, egg.id);
  expect(response.status).toBe(201);
  expect(await response.json()).toMatchObject({ carogotchi: { speciesId: retired } });
});
