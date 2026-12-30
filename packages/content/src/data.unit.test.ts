import { expect, it } from 'vitest';
import { careSchema } from './care-schema';
import { care, clan, emotes, findEmote, friendship, limits, species, speciesById } from './data';
import { emotesSchema } from './emotes-schema';
import { friendshipSchema } from './friendship-schema';
import { limitsSchema } from './limits-schema';

// Only add to this list: an id that was published is never removed or reused (E02-REQ-23).
const PUBLISHED_SPECIES_IDS = [
  'musguin',
  'nubelo',
  'rocalin',
  'chispin',
  'caracola',
  'lunilla',
  'trenzo',
  'farolete',
];

it('E02-REQ-22: every file matches its schema', () => {
  expect(care.dailyCommandMax).toBe(400);
  expect(clan.timeZone).toBe('Europe/Madrid');
  expect(species.length).toBeGreaterThan(0);
});

it('E06-REQ-09, E07-REQ-01: the limits of the day are whole numbers from 1, and no other key is accepted', () => {
  expect(limits).toEqual({ help: 3, gift: 1, emote: 5, visit: 20, date: 1 });
  expect(limitsSchema.safeParse({ ...limits, wave: 1 }).success).toBe(false);
  expect(limitsSchema.safeParse({ ...limits, date: undefined }).success).toBe(false);
  expect(limitsSchema.safeParse({ ...limits, gift: 0 }).success).toBe(false);
  expect(limitsSchema.safeParse({ ...limits, emote: 1.5 }).success).toBe(false);
});

it('E06-REQ-27, E06-REQ-33: a help adds what the basic care does, and three heal', () => {
  const { feed, clean, play } = care.actions;
  expect(care.help).toEqual({
    feed: { food: 2880 },
    clean: { hygiene: 4320 },
    cheer: { happiness: 2880 },
    sickHelpsToRecover: 3,
  });
  // D-E06-03: a change of one that forgets the other has to be on purpose.
  expect(care.help).toMatchObject({ feed, clean, cheer: { happiness: play.happiness } });
  for (const changes of [{ sickHelpsToRecover: 0 }, { feed: { food: 0 } }, { heal: {} }]) {
    const help = { ...care.help, ...changes };
    expect(careSchema.safeParse({ ...care, help }).success).toBe(false);
  }
});

it('E06-REQ-74: there are six Emotes, in the order of the sheet', () => {
  expect(emotes).toEqual([
    { id: 'hola', name: 'Hola', retired: false },
    { id: 'corazon', name: 'Corazón', retired: false },
    { id: 'animo', name: '¡Ánimo!', retired: false },
    { id: 'risa', name: 'Risa', retired: false },
    { id: 'bien', name: '¡Bien!', retired: false },
    { id: 'te-echo-de-menos', name: 'Te echo de menos', retired: false },
  ]);
  expect(findEmote('animo')?.name).toBe('¡Ánimo!');
  expect(findEmote('invented')).toBeUndefined();
  const [first] = emotes;
  for (const wrong of [[], [first, first], [{ ...first, text: 'x' }], [{ ...first, name: '' }]]) {
    expect(emotesSchema.safeParse(wrong).success).toBe(false);
  }
});

it('E07-REQ-01: a friendship has its seven figures, and no date is worth two hearts or two eggs', () => {
  expect(friendship).toEqual({
    pointsWell: 2,
    pointsUnwell: 1,
    pointsPerLevel: 4,
    maxLevel: 5,
    firstEggAt: 20,
    eggEvery: 30,
    dateHappiness: 1440,
  });
  // D-E07-02: a date adds one segment.
  expect(friendship.dateHappiness).toBe(care.segment);
  for (const changes of [
    { pointsUnwell: 0 },
    { pointsWell: 1.5 },
    { pointsWell: 5 },
    { pointsPerLevel: 1 },
    { firstEggAt: 1 },
    { eggEvery: 1 },
    { maxLevel: 6 },
    { dateHappiness: undefined },
    { happinessMax: 5760 },
  ]) {
    const changed = { ...friendship, ...changes };
    expect(friendshipSchema.safeParse(changed).success, JSON.stringify(changes)).toBe(false);
  }
});

it('E02-REQ-23: keeps every published Species, once', () => {
  expect(species.map(({ id }) => id)).toEqual(PUBLISHED_SPECIES_IDS);
});

it('offers for adoption only Species that exist and are not retired', () => {
  const adoptable = species.filter(({ retired }) => !retired).map(({ id }) => id);
  expect(adoptable).toEqual(expect.arrayContaining(clan.adoptionSpeciesIds));
});

it('E05-REQ-27, E05-REQ-30: the weights add up to 100, and only the common ones are adopted', () => {
  const drawn = species.filter((one) => one.origin === 'normal');
  expect(drawn.map(({ id, rarity, drawWeight }) => [id, rarity, drawWeight])).toEqual([
    ['musguin', 'common', 24],
    ['nubelo', 'common', 24],
    ['rocalin', 'common', 24],
    ['chispin', 'rare', 11],
    ['caracola', 'rare', 11],
    ['lunilla', 'very_rare', 6],
  ]);
  expect(clan.adoptionSpeciesIds).toEqual(['musguin', 'nubelo', 'rocalin']);
});

it('E05-REQ-31, E05-REQ-32: only the wait of the egg changes from one Species to another', () => {
  expect(species.map(({ egg }) => egg.warmIntervalMinutes)).toEqual([
    0, 0, 0, 240, 240, 480, 240, 240,
  ]);
  for (const { egg, hatch, stages } of species) {
    expect(egg.warmthToHatch).toBe(5);
    expect({ hatch, stages }).toEqual({ hatch: species[0]?.hatch, stages: species[0]?.stages });
  }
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
