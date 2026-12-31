/**
 * The draw of the items (story 4.1, AD-63), of the eggs (story 5.2, AD-73) and of those of friendship
 * (story 7.2, AD-104): the tables of «Sorteo» of each design are the examples.
 */
import { drops, species } from '@caromagotchi/content/data';
import { describe, expect, it } from 'vitest';
import { dropEntries } from '../src/drops';
import { nextSeed, pick, type Weighted } from '../src/pick';
import { deepFreeze } from './support/fixtures';
import { SEEDS, seeded } from './support/random';

const MOST = 4_294_967_295;

const drawn = (table: keyof typeof drops, seed: number) => pick(dropEntries(drops[table]), seed);

/** `(seed × 1664525 + 1013904223) mod 2^32`, exact: another way to it than `Math.imul`. */
const exactNext = (seed: number) => Number((BigInt(seed) * 1664525n + 1013904223n) % 2n ** 32n);

/** The definition of E04-REQ-05, written as a list with each value as many times as it weighs. */
const byListing = <T>(entries: readonly Weighted<T>[], seed: number): T => {
  const all = entries.flatMap(({ value, weight }) => Array.from({ length: weight }, () => value));
  return all[seed % all.length] as T;
};

describe('`pick`', () => {
  it.each([
    [0, 'baya'],
    [39, 'baya'],
    [40, 'galleta'],
    [64, 'galleta'],
    [65, 'tirita'],
    [84, 'tirita'],
    [85, 'peonza'],
    [199, 'peonza'],
  ])('E04-REQ-05, E04-REQ-28: `careDay` with the seed %i gives `%s`', (seed, itemId) => {
    expect(drawn('careDay', seed)).toBe(itemId);
  });

  it.each([
    ['careDay', { baya: [0, 39], galleta: [40, 64], tirita: [65, 84], peonza: [85, 99] }],
    ['playDay', { pelota: [0, 49], peonza: [50, 79], cometa: [80, 99] }],
    ['hatch', { tirita: [0, 99] }],
    ['evolve', { sopa: [0, 59], jarabe: [60, 84], infusion: [85, 99] }],
  ] as const)('E04-REQ-05: `%s` gives each item in its whole interval', (table, intervals) => {
    const found = Array.from({ length: 100 }, (_, seed) => drawn(table, seed));

    const wanted = Object.entries(intervals).flatMap(([itemId, [first, last]]) =>
      Array.from({ length: last - first + 1 }, () => itemId),
    );
    expect(found).toEqual(wanted);
  });

  it('E04-REQ-05: the largest seed of 32 bits is taken as unsigned', () => {
    expect(drawn('careDay', MOST)).toBe('peonza');
    expect(drawn('careDay', 2 ** 31)).toBe('galleta');
  });

  it('E04-REQ-05: is generic: gives back the same value, not a copy', () => {
    const [one, two] = [{ name: 'one' }, { name: 'two' }];
    const entries = [
      { value: one, weight: 1 },
      { value: two, weight: 2 },
    ];

    expect(pick(entries, 0)).toBe(one);
    expect(pick(entries, 1)).toBe(two);
    expect(pick(entries, 2)).toBe(two);
    expect(pick(entries, 3)).toBe(one);
  });

  it('E04-REQ-05: without entries it throws', () => {
    expect(() => pick([], 0)).toThrow();
    // A stub that always throws would pass the line above.
    expect(pick([{ value: 'only', weight: 1 }], 7)).toBe('only');
  });

  it.each(SEEDS)('E04-REQ-05: over invented tables it follows its definition (%i)', (start) => {
    const random = seeded(start);
    for (let i = 0; i < 500; i += 1) {
      const entries = deepFreeze(
        Array.from({ length: random.int(1, 6) }, (_, value) => ({
          value,
          weight: random.int(1, 40),
        })),
      );
      const seed = random.chance(0.1) ? MOST - random.int(0, 9) : random.int(0, MOST);

      const found = pick(entries, seed);

      expect(found, `seed ${seed}, ${JSON.stringify(entries)}`).toBe(byListing(entries, seed));
      expect(pick(entries, seed), 'the same seed, the same value').toBe(found);
    }
  });
});

describe('`nextSeed`', () => {
  it.each([
    [0, 1013904223],
    [39, 1078820698],
    [40, 1080485223],
    [65, 1122098348],
    [85, 1155388848],
    [MOST, 1012239698],
  ])('E04-REQ-06, E04-REQ-28: of %i is %i', (seed, next) => {
    expect(nextSeed(seed)).toBe(next);
  });

  it.each(SEEDS)('E04-REQ-06: is exact and unsigned for any seed of 32 bits (%i)', (start) => {
    const random = seeded(start);
    let seed: number = start;
    for (let i = 0; i < 1000; i += 1) {
      const next = nextSeed(seed);

      expect(next, `after ${seed}`).toBe(exactNext(seed));
      expect(next).toBeGreaterThanOrEqual(0);
      expect(next).toBeLessThanOrEqual(MOST);
      seed = i % 2 ? next : random.int(0, MOST);
    }
  });
});

describe('two draws of one request', () => {
  it.each([
    [0, 'baya', 'pelota'],
    [39, 'baya', 'cometa'],
    [40, 'galleta', 'pelota'],
    [65, 'tirita', 'pelota'],
    [85, 'peonza', 'pelota'],
    [86, 'peonza', 'peonza'],
    [MOST, 'peonza', 'cometa'],
  ])('E04-REQ-06: the seed %i gives `%s` and then `%s`', (seed, ofCare, ofPlay) => {
    expect([drawn('careDay', seed), drawn('playDay', nextSeed(seed))]).toEqual([ofCare, ofPlay]);
  });

  it('E04-REQ-06: over many seeds, each item of the second draw comes about as its weight says', () => {
    const random = seeded(SEEDS[0]);
    const times = 20_000;
    const found = new Map<string, number>();
    for (let i = 0; i < times; i += 1) {
      const itemId = drawn('playDay', nextSeed(random.int(0, MOST)));
      found.set(itemId, (found.get(itemId) ?? 0) + 1);
    }

    for (const { itemId, weight } of drops.playDay) {
      const share = (100 * (found.get(itemId) ?? 0)) / times;
      expect(Math.abs(share - weight), `${itemId}: ${share} %`).toBeLessThan(2);
    }
  });
});

describe('`dropEntries`', () => {
  it.each(Object.keys(drops) as (keyof typeof drops)[])(
    'E04-REQ-05: gives `%s` in its order, with its weights',
    (table) => {
      expect(dropEntries(drops[table])).toEqual(
        drops[table].map(({ itemId, weight }) => ({ value: itemId, weight })),
      );
    },
  );
});

/** The eggs that can come out, in the order of the catalogue. */
const eggEntries = (catalogue: typeof species) =>
  catalogue.flatMap((one) =>
    one.origin === 'normal' && !one.retired ? [{ value: one.id, weight: one.drawWeight }] : [],
  );

describe('the Species of an egg (E05-REQ-28, E05-REQ-29)', () => {
  const [catalogue, MANY] = [eggEntries(species), 20_000];

  it.each([
    [0, 'musguin'],
    [23, 'musguin'],
    [24, 'nubelo'],
    [71, 'rocalin'],
    [72, 'chispin'],
    [82, 'chispin'],
    [83, 'caracola'],
    [93, 'caracola'],
    [94, 'lunilla'],
    [99, 'lunilla'],
  ])('E05-REQ-28, E05-REQ-50: the seed %i gives `%s`', (seed, speciesId) => {
    expect(pick(catalogue, seed)).toBe(speciesId);
  });

  it.each([
    [0, ['musguin', 'musguin', 'rocalin']],
    [23, ['musguin', 'lunilla', 'caracola']],
    [72, ['chispin', 'musguin', 'nubelo']],
    [99, ['lunilla', 'lunilla', 'caracola']],
  ])('E05-REQ-80: the seed %i, with 0, 1 and 2 items drawn before', (seed, speciesIds) => {
    const seeds = [seed, nextSeed(seed), nextSeed(nextSeed(seed))];

    expect(seeds.map((one) => pick(catalogue, one))).toEqual(speciesIds);
  });

  it('E05-REQ-29: a retired Species does not come out, and the others share its place', () => {
    const left = eggEntries(
      species.map((one) => (one.id === 'nubelo' ? { ...one, retired: true } : one)),
    );
    const found = Array.from({ length: 76 }, (_, seed) => pick(left, seed));

    expect(new Set(found)).toEqual(
      new Set(['musguin', 'rocalin', 'chispin', 'caracola', 'lunilla']),
    );
    expect(pick(left, 24)).toBe('rocalin');
    expect(pick(left, 76)).toBe('musguin');
  });

  it('E05-REQ-29 (D-E05-04): over many requests each comes out as its weight says, items before it or not', () => {
    const random = seeded(SEEDS[0]);
    for (const advances of [0, 1, 2]) {
      const found = new Map<string, number>();
      for (let i = 0; i < MANY; i += 1) {
        let seed = random.int(0, MOST);
        for (let step = 0; step < advances; step += 1) seed = nextSeed(seed);
        const speciesId = pick(catalogue, seed);
        found.set(speciesId, (found.get(speciesId) ?? 0) + 1);
      }

      for (const { value, weight } of catalogue) {
        const share = (100 * (found.get(value) ?? 0)) / MANY;
        expect(Math.abs(share - weight), `${value}: ${share} %`).toBeLessThan(2);
      }
    }
  });
});

/** Those that a friendship can bring to somebody who has `held`, each of them as likely (R208). */
const friendshipEntries = (held: readonly string[] = []) => {
  const all = species.flatMap(({ id, origin, retired }) =>
    origin === 'friendship' && !retired ? [id] : [],
  );
  const missing = all.filter((id) => !held.includes(id));
  return (missing.length ? missing : all).map((value) => ({ value, weight: 1 }));
};

describe('the Species of the two eggs of a friendship (R208 to R210)', () => {
  const TABLE = [
    [0, 1013904223, 'trenzo', 'farolete'],
    [1, 1015568748, 'farolete', 'trenzo'],
    [2, 1017233273, 'trenzo', 'farolete'],
    [7, 1025555898, 'farolete', 'trenzo'],
    [MOST, 1012239698, 'farolete', 'trenzo'],
  ] as const;

  it.each(TABLE)(
    'E07-REQ-40 (R209): the seed %i, then %i: `%s` for whoever has the date and `%s` for the other',
    (seed, next, ofActor, ofOther) => {
      expect(nextSeed(seed)).toBe(next);
      expect(pick(friendshipEntries(), seed)).toBe(ofActor);
      expect(pick(friendshipEntries(), next)).toBe(ofOther);
    },
  );

  it.each(TABLE)('E07-REQ-39 (R210): with one left it is that one, with the seed %i', (seed) => {
    const all = friendshipEntries().map(({ value }) => value);
    for (const missing of all) {
      const held = all.filter((id) => id !== missing);
      expect(pick(friendshipEntries(held), seed)).toBe(missing);
    }
    // With all of them, any of them again.
    expect(friendshipEntries(all)).toEqual(friendshipEntries());
  });

  it.each(SEEDS)(
    'E07-REQ-40 (R210): with both to choose from, always two different ones (%i)',
    (start) => {
      const random = seeded(start);
      for (let i = 0; i < 1000; i += 1) {
        const seed = random.int(0, MOST);
        const [one, other] = [seed, nextSeed(seed)].map((each) => pick(friendshipEntries(), each));
        expect(one, `seed ${seed}`).not.toBe(other);
      }
    },
  );
});
