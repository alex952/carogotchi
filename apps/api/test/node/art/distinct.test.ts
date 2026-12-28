/**
 * Story 3.3: rule 8, the silhouettes of two Species differ (CONTRACTS-3.3.md, «Rule 8»). The bodies
 * are invented: plain boxes with `K` pixels on top, so that they pass every other rule and differ by
 * an exact number of positions, which each case checks on its own as a control.
 */
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import {
  type ArtProblem,
  ArtSourceError,
  buildArt,
  checkArt,
  type Grid,
  loadSources,
  validate,
  writeArt,
} from '../../../../web/scripts/art/index.ts';
import { EGG_MAP } from './musguin';
import {
  type ArtFiles,
  artDir,
  artFiles,
  box,
  differences,
  MUSGUIN,
  paint,
  place,
  places,
  realWebCopy,
  removeTempDirs,
  type SpeciesFixture,
  silhouette,
  speciesText,
  webDir,
} from './support';

afterAll(removeTempDirs);

/** Rows 15 to 28, columns 8 to 23. */
const BABY = box(16, 14);
/** Rows 11 to 28, columns 6 to 25. */
const ADULT = box(20, 18);

const species = (baby: Grid = BABY, adult: Grid = ADULT, egg: Grid = EGG_MAP): SpeciesFixture => ({
  egg,
  baby: { body: baby },
  adult: { body: adult },
});

const ink = (body: Grid, cells: readonly (readonly [number, number])[]) =>
  paint(body, ...cells.map(([row, column]) => [row, column, 'K'] as const));

/** The baby with `count` pixels over its top, from the left or from the right. */
const babyWith = (count: number, from: 'left' | 'right') =>
  ink(
    BABY,
    Array.from({ length: count }, (_, at) => [14, from === 'left' ? 8 + at : 23 - at] as const),
  );

/** The adult with `count` pixels in the two rows over its top, in its left or right half. */
const adultWith = (count: number, from: 'left' | 'right') =>
  ink(
    ADULT,
    Array.from(
      { length: count },
      (_, at) => [at < 10 ? 10 : 9, from === 'left' ? 6 + (at % 10) : 25 - (at % 10)] as const,
    ),
  );

const apart = (one: Grid, other: Grid) => differences(silhouette(one), silhouette(other));

const judge = (files: ArtFiles) => validate(loadSources(artDir(files)));
const two = (first: SpeciesFixture, second: SpeciesFixture) =>
  artFiles({ alga: first, brezo: second });

const at = (id: string, stage: 'baby' | 'adult', row: number, column: number) =>
  place(`species/${id}.art.txt`, stage, row, column, 8);

const message = (earlier: string, pixels: number, stage: 'baby' | 'adult') =>
  `silhouette differs from ${earlier} by ${pixels} px, minimum ${stage === 'baby' ? 16 : 30}`;

const said = (problems: readonly ArtProblem[]) =>
  problems
    .map(({ file, section, message }) => `${path.basename(file)} ${section}: ${message}`)
    .sort();

describe('rule 8: the minimum of each stage', () => {
  it.each([
    [7, 8, true],
    [8, 8, false],
  ])(
    'E03-REQ-67: babies with %i pixels on one side and %i on the other (fails: %s)',
    (left, right, fails) => {
      const [first, second] = [babyWith(left, 'left'), babyWith(right, 'right')];
      expect(apart(first, second), 'control').toBe(left + right);

      // The adults differ by far more than 30.
      const found = judge(
        two(species(first, adultWith(20, 'left')), species(second, adultWith(20, 'right'))),
      );

      expect(places(found)).toEqual(fails ? [at('brezo', 'baby', 14, 8)] : []);
      expect(found.map((problem) => problem.message)).toEqual(
        fails ? [message('alga', 15, 'baby')] : [],
      );
    },
  );

  it.each([
    [15, 14, true],
    [15, 15, false],
  ])(
    'E03-REQ-67: adults with %i pixels on one side and %i on the other (fails: %s)',
    (left, right, fails) => {
      const [first, second] = [adultWith(left, 'left'), adultWith(right, 'right')];
      expect(apart(first, second), 'control').toBe(left + right);

      const found = judge(
        two(species(babyWith(8, 'left'), first), species(babyWith(8, 'right'), second)),
      );

      expect(places(found)).toEqual(fails ? [at('brezo', 'adult', 9, 6)] : []);
      expect(found.map((problem) => problem.message)).toEqual(
        fails ? [message('alga', 29, 'adult')] : [],
      );
    },
  );
});

describe('rule 8: where the problem is', () => {
  it('E03-REQ-67: the row and column are the corner of the box of the later body', () => {
    // The pixel over the earlier body moves its box, not that of the later one.
    const found = judge(two(species(babyWith(1, 'left'), adultWith(1, 'left')), species()));

    expect(places(found)).toEqual([at('brezo', 'adult', 11, 6), at('brezo', 'baby', 15, 8)]);
    expect(said(found)).toEqual([
      `brezo.art.txt adult: ${message('alga', 1, 'adult')}`,
      `brezo.art.txt baby: ${message('alga', 1, 'baby')}`,
    ]);
  });

  it('E03-REQ-67: the later id by alphabet, whatever the order of the map', () => {
    const sources = loadSources(artDir(two(species(), species())));
    const reversed = { ...sources, species: new Map([...sources.species].reverse()) };
    expect([...reversed.species.keys()], 'control').toEqual(['brezo', 'alga']);

    for (const given of [sources, reversed]) {
      expect(places(validate(given))).toEqual([
        at('brezo', 'adult', 11, 6),
        at('brezo', 'baby', 15, 8),
      ]);
      expect(said(validate(given))).toEqual([
        `brezo.art.txt adult: ${message('alga', 0, 'adult')}`,
        `brezo.art.txt baby: ${message('alga', 0, 'baby')}`,
      ]);
    }
  });

  it('E03-REQ-67: three equal bodies give three problems in each stage', () => {
    const found = judge(artFiles({ cardo: species(), alga: species(), brezo: species() }));

    expect(said(found)).toEqual(
      (['adult', 'baby'] as const)
        .flatMap((stage) => [
          `brezo.art.txt ${stage}: ${message('alga', 0, stage)}`,
          `cardo.art.txt ${stage}: ${message('alga', 0, stage)}`,
          `cardo.art.txt ${stage}: ${message('brezo', 0, stage)}`,
        ])
        .sort(),
    );
    expect(found.map((problem) => problem.rule)).toEqual([8, 8, 8, 8, 8, 8]);
  });

  it('E03-REQ-67: `checkArt` gives a line with file, section, row, column and rule', () => {
    const lines = checkArt(webDir(two(species(), species())));

    expect(lines).toHaveLength(2);
    expect(lines).toContainEqual(
      expect.stringContaining(
        `apps/web/art/species/brezo.art.txt [baby] row 15, column 8: R8 ${message('alga', 0, 'baby')}`,
      ),
    );
    expect(lines).toContainEqual(
      expect.stringContaining(
        `apps/web/art/species/brezo.art.txt [adult] row 11, column 6: R8 ${message('alga', 0, 'adult')}`,
      ),
    );
  });
});

describe('rule 8: what is compared', () => {
  const both = (id: string) => [at(id, 'adult', 11, 6), at(id, 'baby', 15, 8)];

  it('E03-REQ-67: Musguín is compared as any other', () => {
    const found = judge(artFiles({ musguin: MUSGUIN, zarza: MUSGUIN }));

    expect(found.map(({ file, section, rule }) => [path.basename(file), section, rule])).toEqual(
      expect.arrayContaining([
        ['zarza.art.txt', 'baby', 8],
        ['zarza.art.txt', 'adult', 8],
      ]),
    );
    expect(found).toHaveLength(2);
  });

  it('E03-REQ-67: the eggs are never compared, equal or not', () => {
    const other = paint(EGG_MAP, [20, 15, 'L']);

    // Equal eggs with bodies far enough apart.
    expect(
      judge(
        two(
          species(babyWith(8, 'left'), adultWith(15, 'left')),
          species(babyWith(8, 'right'), adultWith(15, 'right')),
        ),
      ),
    ).toEqual([]);
    // Other eggs do not save equal bodies.
    expect(places(judge(two(species(), species(BABY, ADULT, other))))).toEqual(both('brezo'));
  });

  it('E03-REQ-67: the colours do not count', () => {
    const red = species(box(16, 14, 'R'), box(20, 18, 'R'));

    const found = judge(two(species(), red));

    expect(places(found)).toEqual(both('brezo'));
    expect(said(found)).toEqual([
      `brezo.art.txt adult: ${message('alga', 0, 'adult')}`,
      `brezo.art.txt baby: ${message('alga', 0, 'baby')}`,
    ]);
  });

  it('E03-REQ-67: a moved body is compared as drawn, without moving it back', () => {
    const moved = (body: Grid) => body.map((line) => `.${line.slice(0, -1)}`);
    expect([apart(BABY, moved(BABY)), apart(ADULT, moved(ADULT))], 'control').toEqual([28, 36]);

    expect(judge(two(species(), species(moved(BABY), moved(ADULT))))).toEqual([]);
  });

  it('E03-REQ-67: `unknown` is never compared', () => {
    // The body of the reserve is a full box of 16×16 as a baby and of 22×18 as an adult.
    expect(judge(artFiles({ alga: species(box(16, 16), box(22, 18)) }))).toEqual([]);
  });
});

describe('rule 8: with other errors', () => {
  const equal = () => artFiles({ alga: species(), brezo: species(), cardo: species() });
  const broken = (files: ArtFiles, name: string) => ({
    ...files,
    [name]: `${files[name]}[teen]\n`,
  });

  it.each([
    ['alga', ['brezo', 'cardo']],
    ['brezo', ['alga', 'cardo']],
  ])(
    'E03-REQ-67: with an error of rule 1, %s is left out and the others are compared',
    (left, [earlier, later]) => {
      const lines = checkArt(webDir(broken(equal(), `species/${left}.art.txt`)));

      expect(lines).toHaveLength(3);
      expect(lines).toContainEqual(expect.stringContaining(`species/${left}.art.txt [teen]`));
      for (const stage of ['baby', 'adult'] as const) {
        expect(lines).toContainEqual(
          expect.stringMatching(
            new RegExp(
              `species/${later}\\.art\\.txt \\[${stage}\\].*R8 ${message(earlier as string, 0, stage)}`,
            ),
          ),
        );
      }
    },
  );

  it('E03-REQ-67: an error in `faces.art.txt` does not stop it', () => {
    const lines = checkArt(webDir(broken(two(species(), species()), 'faces.art.txt')));

    expect(lines).toHaveLength(3);
    expect(lines).toContainEqual(expect.stringContaining('apps/web/art/faces.art.txt [teen]'));
    expect(
      lines.filter((line) => /brezo\.art\.txt \[(baby|adult)\].*: R8 /.test(line)),
    ).toHaveLength(2);
  });

  it('E03-REQ-67: `buildArt` and `writeArt` throw, and nothing is written', () => {
    const files = artFiles({ musguin: species(), zarza: species() });
    const web = webDir(files);

    for (const run of [() => buildArt(artDir(files)), () => writeArt(web)]) {
      let thrown: unknown;
      try {
        run();
      } catch (error) {
        thrown = error;
      }
      expect(thrown).toBeInstanceOf(ArtSourceError);
      expect(places((thrown as ArtSourceError).problems)).toEqual([
        at('zarza', 'adult', 11, 6),
        at('zarza', 'baby', 15, 8),
      ]);
    }
    expect(readdirSync(path.join(web, 'public/sprites'))).toEqual([]);
    expect(existsSync(path.join(web, 'src/scene/manifest.ts'))).toBe(false);
  });
});

describe('rule 8 on the art of the repository', () => {
  it('E03-REQ-67: the bodies of Nubelo in the file of Rocalín give exactly two lines', () => {
    const web = realWebCopy();
    const art = loadSources(path.join(web, 'art')).species;
    const [nubelo, rocalin] = [art.get('nubelo'), art.get('rocalin')];
    expect(nubelo, 'species/nubelo.art.txt').toBeDefined();
    expect(rocalin, 'species/rocalin.art.txt').toBeDefined();
    if (!nubelo || !rocalin) return;
    writeFileSync(
      path.join(web, 'art/species/rocalin.art.txt'),
      speciesText({ egg: rocalin.egg, baby: nubelo.baby, adult: nubelo.adult }),
    );

    const lines = checkArt(web);

    expect(lines).toHaveLength(2);
    for (const stage of ['baby', 'adult'] as const) {
      expect(lines).toContainEqual(
        expect.stringMatching(
          new RegExp(
            `species/rocalin\\.art\\.txt \\[${stage}\\] row \\d+, column \\d+: R8 ${message('nubelo', 0, stage)}`,
          ),
        ),
      );
    }
  });
});
