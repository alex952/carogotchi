/** The schemas reject malformed content, and the rules obey the figures of the content. */
import { careSchema } from '@caromagotchi/content/care-schema';
import { clanSchema } from '@caromagotchi/content/clan-schema';
import { clan, species } from '@caromagotchi/content/data';
import { speciesSchema } from '@caromagotchi/content/species-schema';
import { describe, expect, it } from 'vitest';
import { advance, applyCare, type SpeciesRules } from '../src/care';
import { at, baby, care, egg, L, musguin, stats, statsOf } from './support/fixtures';

type Path = (string | number)[];

/** A copy of `source` with the value at `path` replaced, or removed if `value` is `undefined`. */
function broken(source: object, path: Path, value: unknown): unknown {
  const copy = structuredClone(source) as Record<string | number, unknown>;
  let target = copy;
  for (const key of path.slice(0, -1)) target = target[key] as Record<string | number, unknown>;
  const last = path.at(-1) as string | number;
  if (value === undefined) delete target[last];
  else target[last] = value;
  return copy;
}

type Fault = [string, Path, unknown];

describe('care.json (E02-REQ-22)', () => {
  it('matches its schema', () => expect(careSchema.safeParse(care).success).toBe(true));

  it.each<Fault>([
    ['an unknown key', ['extra'], 1],
    ['an unknown key in an action', ['actions', 'feed', 'extra'], 1],
    ['an unknown action', ['actions', 'pet'], { food: 1 }],
    ['a missing figure', ['low'], undefined],
    ['a missing action', ['actions', 'heal'], undefined],
    ['a negative figure', ['statMax'], -7200],
    ['a fractional figure', ['segment'], 1440.5],
    ['a text for a number', ['sickAfterSadMinutes'], '1440'],
    ['a negative effect', ['actions', 'play', 'energyCost'], -1],
    ['a fractional effect', ['actions', 'clean', 'hygiene'], 0.5],
    ['an unknown key in clean', ['actions', 'clean', 'extra'], 1],
    ['an unknown key in play', ['actions', 'play', 'extra'], 1],
    ['an unknown key in heal', ['actions', 'heal', 'extra'], 1],
    ['a fractional wait to fall ill', ['sickAfterSadMinutes'], 1440.5],
    ['a negative wait to fall ill', ['sickAfterSadMinutes'], -1440],
    ['a missing daily limit', ['dailyCommandMax'], undefined],
    ['a fractional daily limit', ['dailyCommandMax'], 400.5],
    ['a negative daily limit', ['dailyCommandMax'], -400],
  ])('rejects %s', (_name, path, value) => {
    expect(careSchema.safeParse(broken(care, path, value)).success).toBe(false);
  });
});

describe('clan.json (E02-REQ-22)', () => {
  it('matches its schema', () => expect(clanSchema.safeParse(clan).success).toBe(true));

  it.each<Fault>([
    ['an unknown key', ['extra'], 1],
    ['a missing zone', ['timeZone'], undefined],
    ['an empty zone', ['timeZone'], ''],
    ['a day that is not a date', ['openingDay'], 'lunes'],
    ['no Species to adopt', ['adoptionSpeciesIds'], []],
    ['a malformed Species id', ['adoptionSpeciesIds'], ['Not An Id']],
    ['no days of a streak', ['streakEggDays'], undefined],
    ['a first streak of 0 days', ['streakEggDays', 'first'], 0],
    ['a fractional streak', ['streakEggDays', 'every'], 3.5],
    ['an unknown key in the streak', ['streakEggDays', 'extra'], 1],
  ])('rejects %s', (_name, path, value) => {
    expect(clanSchema.safeParse(broken(clan, path, value)).success).toBe(false);
  });
});

describe('species/*.json (E02-REQ-22, E02-REQ-23)', () => {
  it('every Species matches its schema', () => {
    for (const each of species) expect(speciesSchema.safeParse(each).success).toBe(true);
  });

  it.each<Fault>([
    ['an unknown key', ['extra'], 1],
    ['no rarity in one that is drawn', ['rarity'], undefined],
    ['an unknown rarity', ['rarity'], 'legendary'],
    ['no weight in one that is drawn', ['drawWeight'], undefined],
    ['a weight of 0', ['drawWeight'], 0],
    ['a fractional weight', ['drawWeight'], 1.5],
    ['a rarity or a weight in one of friendship', ['origin'], 'friendship'],
    ['an unknown key deep down', ['stages', 'adult', 'awake', 'extra'], 1],
    ['a missing id', ['id'], undefined],
    ['a malformed id', ['id'], 'Not An Id'],
    ['no retired mark', ['retired'], undefined],
    ['an unknown origin', ['origin'], 'bought'],
    ['a missing rate', ['stages', 'baby', 'awake', 'food'], undefined],
    ['a negative rate', ['stages', 'baby', 'awake', 'food'], -1],
    ['a fractional rate', ['stages', 'adult', 'asleep', 'hygiene'], 1.5],
    ['an energy gain of 0', ['stages', 'baby', 'asleep', 'energyGain'], 0],
    ['no minutes to evolve', ['stages', 'baby', 'minutesWellToEvolve'], undefined],
    ['a negative interval', ['egg', 'warmIntervalMinutes'], -1],
    ['a fractional warmth', ['egg', 'warmthToHatch'], 4.5],
    ['a negative newborn stat', ['hatch', 'energy'], -1],
    ['an unknown key in the egg', ['egg', 'extra'], 1],
    ['an unknown stage', ['stages', 'elder'], musguin.stages.adult],
    ['an unknown key in a stage', ['stages', 'adult', 'extra'], 1],
    ['an unknown key asleep', ['stages', 'baby', 'asleep', 'energy'], 1],
    ['a fractional energy gain', ['stages', 'adult', 'asleep', 'energyGain'], 0.5],
    ['a fractional interval', ['egg', 'warmIntervalMinutes'], 0.5],
    ['negative minutes to evolve', ['stages', 'baby', 'minutesWellToEvolve'], -1],
    ['fractional minutes to evolve', ['stages', 'baby', 'minutesWellToEvolve'], 4320.5],
  ])('rejects %s', (_name, path, value) => {
    expect(speciesSchema.safeParse(broken(musguin, path, value)).success).toBe(false);
  });
});

describe('one of friendship is never drawn (E05-REQ-26)', () => {
  const { rarity, drawWeight, ...undrawn } = musguin as typeof musguin & {
    rarity?: unknown;
    drawWeight?: unknown;
  };
  const friend = { ...undrawn, origin: 'friendship' };

  it('E05-REQ-26: is valid without a rarity or a weight', () => {
    expect([rarity, drawWeight]).toEqual(['common', 24]);
    expect(speciesSchema.safeParse(friend).success).toBe(true);
  });

  it.each([
    ['only a rarity', { rarity }],
    ['only a weight', { drawWeight }],
    ['both', { rarity, drawWeight }],
  ])('E05-REQ-26: is refused with %s', (_, extra) => {
    expect(speciesSchema.safeParse({ ...friend, ...extra }).success).toBe(false);
  });
});

describe('the rules take rates and thresholds from the content (E02-REQ-24)', () => {
  const awake = stats(10, 1, 0, 5);
  const altered: SpeciesRules & { id: string } = {
    ...musguin,
    stages: {
      baby: { ...musguin.stages.baby, awake, minutesWellToEvolve: 30 },
      adult: {
        awake: stats(1, 2, 3, 4),
        asleep: { food: 5, hygiene: 6, happiness: 7, energyGain: 100 },
      },
    },
  };

  it('uses other awake rates and another figure to evolve, under the same id', () => {
    const result = advance(baby(), at(100), altered, care);
    expect(statsOf(result.state)).toEqual(stats(6200, 7100, 7200, 6700));
    expect(result.evolveReady).toBe(true);
  });

  it('uses other asleep rates', () => {
    const start = baby({ stage: 'adult', asleep: true, energy: 0, food: 5000 });
    const { state } = advance(start, at(10), altered, care);
    expect(statsOf(state)).toEqual(stats(4950, 7140, 7130, 1000));
  });

  it('applies new rates to the time not saved yet, and only to it', () => {
    const saved = advance(baby(), at(100, 30_000), musguin, care).state;
    const later = advance(saved, at(200, 30_000), altered, care).state;
    expect(statsOf(later)).toEqual(stats(5900, 6900, 6900, 6500));
    expect(later.lastUpdatedAt).toBe(at(200));
  });

  it('uses other shared figures', () => {
    const rules = {
      ...care,
      low: 7000,
      sickAfterSadMinutes: 10,
      actions: { ...care.actions, feed: { food: 7 } },
    };
    const result = advance(baby(), at(200), musguin, rules);
    expect(result.transitions).toEqual([
      { type: 'carogotchi.became_sad', occurredAt: at(67), stats: ['food', 'happiness'] },
      { type: 'carogotchi.became_sick', occurredAt: at(77) },
    ]);
    const fed = applyCare(baby({ food: 10 }), 'feed', { by: 'owner', now: L }, musguin, rules);
    expect(fed).toMatchObject({ ok: true, state: { food: 17 } });
  });

  it('uses another warmth to hatch', () => {
    const slow = { ...musguin, egg: { warmthToHatch: 9, warmIntervalMinutes: 0 } };
    expect(advance(egg({ warmth: 8 }), at(1), slow, care).hatchReady).toBe(false);
    expect(advance(egg({ warmth: 9 }), at(1), slow, care).hatchReady).toBe(true);
  });
});
