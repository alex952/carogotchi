import { expect, it } from 'vitest';
import { care, clan, species, speciesById } from './data';

// Only add to this list: an id that was published is never removed or reused (E02-REQ-23).
const PUBLISHED_SPECIES_IDS = ['musguin'];

it('E02-REQ-22: every file matches its schema', () => {
  expect(care.dailyCommandMax).toBe(400);
  expect(clan.timeZone).toBe('Europe/Madrid');
  expect(species.length).toBeGreaterThan(0);
});

it('E02-REQ-23: keeps every published Species, once', () => {
  expect(species.map(({ id }) => id)).toEqual(PUBLISHED_SPECIES_IDS);
});

it('offers for adoption only Species that exist and are not retired', () => {
  const adoptable = species.filter(({ retired }) => !retired).map(({ id }) => id);
  expect(adoptable).toEqual(expect.arrayContaining(clan.adoptionSpeciesIds));
});

it('finds each Species by its id, and says which id it does not know', () => {
  for (const one of species) expect(speciesById(one.id)).toBe(one);
  for (const id of ['nobody', '', 'toString']) {
    expect(() => speciesById(id)).toThrow(`No Species with the id «${id}»`);
  }
});

it('hatches within the scale and with no stat low', () => {
  for (const value of species.flatMap(({ hatch }) => Object.values(hatch))) {
    expect(value).toBeGreaterThan(care.low);
    expect(value).toBeLessThanOrEqual(care.statMax);
  }
});

it('E02-REQ-19: healing leaves no stat low', () => {
  expect(care.actions.heal.floor).toBeGreaterThan(care.low);
});

it('E02-REQ-19: a stat that is low can always be raised', () => {
  const { statMax, segment, low, actions } = care;
  // A full meter refuses the action, so a low stat must never have one.
  expect(low).toBeLessThanOrEqual(statMax - segment);
  // Otherwise playing would be too tiring even with all the energy.
  expect(statMax - actions.play.energyCost).toBeGreaterThan(low);
});
