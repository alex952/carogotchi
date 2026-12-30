/**
 * A Species that the content has retired comes out of no egg (E05-REQ-29) and is in no Carodex
 * (E05-REQ-59, E05-REQ-60). Those that somebody has are still seen in the Clan. The content does not
 * change while the app runs, so here it has a retired one from before the app is loaded: no published
 * one is.
 */
import { expect, it, vi } from 'vitest';

// The module that the web and the Carodex may take the catalogue from has to agree with the other.
vi.mock('@caromagotchi/content/species', async (original) => {
  const content = await original<typeof import('@caromagotchi/content/species')>();
  const [first, ...others] = content.species;
  const species = [{ ...first, retired: true }, ...others] as typeof content.species;
  return { ...content, species, findSpecies: (id: string) => species.find((one) => one.id === id) };
});

vi.mock('@caromagotchi/content/data', async (original) => {
  const content = await original<typeof import('@caromagotchi/content/data')>();
  const species = content.species.map((one, at) => ({ ...one, retired: at === 0 }));
  return { ...content, species, speciesById: (id: string) => species.find((one) => one.id === id) };
});

// The Worker entry point has loaded the content already.
vi.resetModules();
const { species } = await import('@caromagotchi/content/data');
const { kidAtHome, success } = await import('../support/adoption');
const {
  evolve,
  forgetEvolveEgg,
  hatch,
  seedAdult,
  seedBaby,
  seedGrownBaby,
  seedReadyEgg,
  seedResting,
  takeCare,
} = await import('../support/carogotchis');
const { resetDatabase } = await import('../support/database');
const { familyOf, mineOf, namesIn, speciesAt } = await import('../support/carodex');
const { findSpecies } = await import('@caromagotchi/content/species');
const { clanOf, pageOf, petsIn, visited, visits } = await import('../support/social');
const { eggSpecies, NOW, seedDaysInARow } = await import('./setup');

const HUNGRY = { food: 2000, hygiene: 2000, happiness: 2000, energy: 3000 } as const;
/** The first and the last seed of some of the Species, whose shares are now of 76. */
const SEEDS = [0, 23, 24, 75, 76, 99];

it('control: only the first one of the catalogue is retired', () => {
  expect(species.map(({ retired }) => !!retired)).toEqual(species.map((_, at) => at === 0));
  expect(species.map(({ id }) => !!findSpecies(id)?.retired)).toEqual(
    species.map((_, at) => at === 0),
  );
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

it('E05-REQ-59 (D-E05-24): whoever has it does not see it in «Mío», nor in the total', async () => {
  await resetDatabase();
  const { phone, kid } = await kidAtHome();
  await seedAdult(kid.id, { species_id: speciesAt(0) });
  await seedResting(kid.id, NOW, { species_id: speciesAt(0) });
  await seedAdult(kid.id, { species_id: speciesAt(3) });

  const { total, discovered } = await mineOf(phone);

  expect(total).toBe(species.length - 1);
  expect(discovered).toEqual([{ speciesId: speciesAt(3), discoveredAt: NOW, owned: 1 }]);
});

it('E05-REQ-60 (D-E05-24): nor does the Family, whoever has it', async () => {
  await resetDatabase();
  const { phone, kid, world } = await kidAtHome();
  for (const { id } of [kid, world.admin]) await seedAdult(id, { species_id: speciesAt(0) });
  await seedAdult(world.admin.id, { species_id: speciesAt(1) });

  const found = await familyOf(phone);

  expect(found.total).toBe(species.length - 1);
  expect(namesIn(found)).toEqual({ [speciesAt(1)]: ['Alba'] });
});

it('E05-REQ-56, E05-REQ-60 (D-E05-62): one still hatches, and is in neither', async () => {
  await resetDatabase();
  const { phone, kid } = await kidAtHome();
  const egg = await seedReadyEgg(kid.id, { species_id: speciesAt(0) });

  // It is new, and it is the web that shows no «¡Nueva especie!» of it.
  expect((await success(await hatch(phone, egg.id))).body).toMatchObject({
    carogotchi: { stage: 'baby', speciesId: speciesAt(0) },
    newSpecies: true,
  });

  expect((await mineOf(phone)).discovered).toEqual([]);
  expect((await familyOf(phone)).species).toEqual([]);
});

it('E06-REQ-03, E06-REQ-04, E06-REQ-07 (D-E06-46): one that somebody has is seen in the Clan and visited', async () => {
  await resetDatabase();
  const { phone, world } = await kidAtHome();
  const pet = await seedAdult(world.other.id, {
    species_id: speciesAt(0),
    wellbeing: 'sick',
    food: 0,
  });

  const seen = await clanOf(phone);

  expect(petsIn(seen)).toEqual([pet.id]);
  expect(seen.needHelp.map(({ carogotchi }) => carogotchi.id)).toEqual([pet.id]);
  expect((await pageOf(phone, pet.id)).carogotchi.speciesId).toBe(speciesAt(0));
  await visited(phone, pet.id);
  expect(await visits()).toHaveLength(1);
});
