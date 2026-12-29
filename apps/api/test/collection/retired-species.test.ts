/**
 * A Species that the content has retired comes out of no egg (E05-REQ-29). The content does not change
 * while the app runs, so here it has a retired one from before the app is loaded: no published one is.
 */
import { expect, it, vi } from 'vitest';

vi.mock('@caromagotchi/content/data', async (original) => {
  const content = await original<typeof import('@caromagotchi/content/data')>();
  const [first, ...others] = content.species;
  return { ...content, species: [{ ...first, retired: true }, ...others] };
});

// The Worker entry point has loaded the content already.
vi.resetModules();
const { species } = await import('@caromagotchi/content/data');
const { kidAtHome, success } = await import('../support/adoption');
const { evolve, forgetEvolveEgg, seedBaby, seedGrownBaby, takeCare } = await import(
  '../support/carogotchis'
);
const { resetDatabase } = await import('../support/database');
const { eggSpecies, NOW, seedDaysInARow } = await import('./setup');

const HUNGRY = { food: 2000, hygiene: 2000, happiness: 2000, energy: 3000 } as const;
/** The first and the last seed of some of the Species, whose shares are now of 76. */
const SEEDS = [0, 23, 24, 75, 76, 99];

it('control: only the first one of the catalogue is retired', () => {
  expect(species.map(({ retired }) => !!retired)).toEqual(species.map((_, at) => at === 0));
});

it.each(SEEDS)(
  'E05-REQ-29: neither a streak nor a growth gives it, nor does it weigh (seed %i)',
  async (seed) => {
    await resetDatabase();
    const { phone, kid } = await kidAtHome();
    phone.app.seed.value = seed;
    const pet = await seedBaby(kid.id, HUNGRY);
    await seedDaysInARow(kid.id, 2, NOW);
    const grown = await seedGrownBaby(kid.id);
    await forgetEvolveEgg(grown.id);

    for (const response of [await takeCare(phone, pet.id, 'feed'), await evolve(phone, grown.id)]) {
      const { granted } = (await success(response)).body as { granted: { speciesId: string }[] };

      expect(granted.map(({ speciesId }) => speciesId)).toEqual([eggSpecies(seed)]);
      expect(granted[0]?.speciesId).not.toBe(species[0]?.id);
    }
  },
);
