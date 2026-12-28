/**
 * Story 3.1: the rules of `art:check`, 1 to 7 and 9, each with a case that passes and one that
 * fails. Only the place of a problem and its rule are compared, never its words
 * (CONTRACTS-3.1.md, «Where a problem is»). Rule 8 comes with story 3.3.
 */
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import {
  ArtSourceError,
  buildArt,
  checkArt,
  loadSources,
  problemLine,
  validate,
  writeArt,
} from '../../../../web/scripts/art/index.ts';
import { ADULT_MAP, BABY_MAP, EGG_MAP, EYES } from './musguin';
import {
  type ArtFiles,
  artDir,
  artFiles,
  blank,
  boundingBox,
  box,
  differences,
  FACES,
  facesText,
  grammar,
  judged,
  layerText,
  MUSGUIN,
  paint,
  place,
  places,
  RECIPES,
  rectangle,
  reference,
  removeTempDirs,
  SKY_DAY,
  SPECIES_FILE,
  type SpeciesFixture,
  stageOf,
  webDir,
} from './support';

afterAll(removeTempDirs);

const species = (changes: Partial<SpeciesFixture>) =>
  artFiles({ musguin: { ...MUSGUIN, ...changes } });

/** A Species of two plain boxes, which passes every rule when their sizes do. */
const boxes = (
  [babyWidth, babyHeight]: readonly [number, number] = [14, 16],
  [adultWidth, adultHeight]: readonly [number, number] = [18, 20],
): SpeciesFixture => ({
  egg: EGG_MAP,
  baby: { body: box(babyWidth, babyHeight) },
  adult: { body: box(adultWidth, adultHeight) },
});

/** The problems of one rule, in one section when it is given. */
const of = (files: ArtFiles, rule: number, section?: string) =>
  judged(files).filter(
    (problem) => problem.rule === rule && (!section || problem.section === section),
  );

const musguin = (section: string, row: number, column: number, rule: Parameters<typeof place>[4]) =>
  place(SPECIES_FILE, section, row, column, rule);

/** The text of one file with its first `from` replaced. */
function edited(name: string, from: string | RegExp, to: string, files = artFiles()): ArtFiles {
  const text = files[name] as string;
  expect(text.replace(from, to), 'control: the edit changes the file').not.toBe(text);
  return { ...files, [name]: text.replace(from, to) };
}

/** The file with the rows of the map of one section changed. */
function rows(
  name: string,
  section: string,
  change: (map: string[]) => string[],
  files = artFiles(),
): ArtFiles {
  const lines = (files[name] as string).split('\n');
  let start = lines.indexOf(`[${section}]`) + 1;
  while (lines[start]?.includes('=')) start += 1;
  let end = start;
  while (lines[end] && !lines[end]?.startsWith('[')) end += 1;
  const map = change(lines.slice(start, end));
  lines.splice(start, end - start, ...map);
  return { ...files, [name]: lines.join('\n') };
}

const only = (found: ReturnType<typeof grammar>) => places(found);

describe('rule 1: the grammar of every file', () => {
  it('E03-REQ-03, E03-REQ-04, E03-REQ-14: the sources of the fixture pass', () => {
    expect(only(grammar(artFiles()))).toEqual([]);
    expect(judged(artFiles())).toEqual([]);
  });

  it('E03-REQ-03, E03-REQ-04: what is read is what is written', () => {
    const sources = loadSources(artDir());
    const found = sources.species.get('musguin');

    expect(found?.egg).toEqual(EGG_MAP);
    expect(found?.baby).toEqual(stageOf(BABY_MAP));
    expect(found?.adult).toEqual(stageOf(ADULT_MAP));
    expect(sources.faces).toEqual(FACES);
    expect(sources.layers.get('crack')?.ms).toBe(300);
    expect(sources.layers.get('crack')?.frames).toHaveLength(3);
    expect(sources.layers.get('sky-day')?.frames).toEqual([SKY_DAY]);
  });

  it('E03-REQ-14: comments and blank lines between sections are allowed', () => {
    const files = edited(SPECIES_FILE, '[baby]', '# a comment\n\n\n[baby]');

    expect(only(grammar(files))).toEqual([]);
  });

  it('E03-REQ-02, E03-REQ-14: a background takes all 16 letters of the legend', () => {
    const all = paint(SKY_DAY, ...[...'KNTMCPRBGYLFSEHV'].map((l, at) => [0, at, l] as const));
    const files = { ...artFiles(), 'layers/sky-day.art.txt': layerText(200, [all]) };

    expect(only(grammar(files))).toEqual([]);
  });

  it.each([
    ['of another type', '# art v1 layer'],
    ['of another version', '# art v2 species'],
    ['missing', ''],
  ])('E03-REQ-14: a header that is %s', (_, header) => {
    const files = edited(SPECIES_FILE, '# art v1 species', header);

    expect(only(grammar(files))).toContainEqual(musguin('header', 0, 0, 1));
  });

  it('E03-REQ-02, E03-REQ-14: each character outside the legend, a small letter too', () => {
    const files = rows(SPECIES_FILE, 'egg', (map) => paint(map, [9, 14, 'k'], [12, 15, 'X']));

    expect(only(grammar(files))).toEqual(
      [musguin('egg', 12, 15, 1), musguin('egg', 9, 14, 1)].sort((a, b) =>
        JSON.stringify(a).localeCompare(JSON.stringify(b)),
      ),
    );
  });

  it.each([
    ['31 columns', (map: string[]) => map.with(9, (map[9] as string).slice(1)), 9, 31],
    ['33 columns', (map: string[]) => map.with(9, `${map[9]}.`), 9, 32],
    ['31 rows', (map: string[]) => map.slice(0, 31), 31, 0],
    ['33 rows', (map: string[]) => [...map, '.'.repeat(32)], 32, 0],
  ])('E03-REQ-14: a map of %s', (_, change, row, column) => {
    const files = rows(SPECIES_FILE, 'egg', change);

    expect(only(grammar(files))).toEqual([musguin('egg', row, column, 1)]);
  });

  it.each([
    ['a section that is missing', /\[adult\][\s\S]*$/, '', 'adult'],
    ['a section that is unknown', /$/, `\n[teen]\n${blank().join('\n')}\n`, 'teen'],
    ['a section that is repeated', /$/, `\n[egg]\n${EGG_MAP.join('\n')}\n`, 'egg'],
    ['a key that is missing', 'mouth = 13,22\n', '', 'baby'],
    ['a key that is unknown', 'mouth = 13,22\n', 'mouth = 13,22\ntail = 1,1\n', 'baby'],
    ['a key that is repeated', 'eyes = 10,18\n', 'eyes = 10,18\neyes = 10,18\n', 'baby'],
    ['a key that is not valid', 'eyes = 10,18', 'eyes = ten,18', 'baby'],
  ])('E03-REQ-03, E03-REQ-14: %s', (_, from, to, section) => {
    const files = edited(SPECIES_FILE, from, to);

    expect(only(grammar(files))).toContainEqual(musguin(section, 0, 0, 1));
  });

  it.each(['T', 'L', 'Y'])(
    'E03-REQ-04: a face takes only `K`, `C`, `H` and `.`, not %s',
    (letter) => {
      const files = rows('faces.art.txt', 'eyes open', (map) => paint(map, [1, 0, letter]));

      expect(only(grammar(files))).toEqual([place('faces.art.txt', 'eyes open', 1, 0, 1)]);
    },
  );

  it('E03-REQ-04: a glyph of another size, and one that is missing', () => {
    const narrow = rows('faces.art.txt', 'mouth open', (map) =>
      map.with(1, (map[1] as string).slice(1)),
    );
    const missing = edited('faces.art.txt', /\[mouth frown\][\s\S]*$/, '');

    expect(only(grammar(narrow))).toEqual([place('faces.art.txt', 'mouth open', 1, 5, 1)]);
    expect(only(grammar(missing))).toEqual([place('faces.art.txt', 'mouth frown', 0, 0, 1)]);
  });

  it('E03-REQ-09, E03-REQ-14: the reserve takes only `T`, `C` and `.`', () => {
    const files = rows('unknown.art.txt', 'egg', (map) => paint(map, [20, 12, 'K']));

    expect(only(grammar(files))).toEqual([place('unknown.art.txt', 'egg', 20, 12, 1)]);
  });

  it('E03-REQ-14: the first transparent pixel of a background', () => {
    const files = rows('layers/sky-day.art.txt', '0', (map) =>
      paint(map, [5, 7, '.'], [6, 1, '.']),
    );

    expect(only(grammar(files))).toEqual([place('layers/sky-day.art.txt', '0', 5, 7, 1)]);
  });

  it.each([
    ['`ms` under 200', 'ms = 300', 'ms = 100', 'header'],
    ['no `ms`', 'ms = 300\n', '', 'header'],
    ['a fifth frame', /$/, `[3]\n${blank().join('\n')}\n[4]\n${blank().join('\n')}\n`, '4'],
  ])('E03-REQ-14: a layer with %s', (_, from, to, section) => {
    const files = edited('layers/crack.art.txt', from, to);

    expect(only(grammar(files))).toContainEqual(place('layers/crack.art.txt', section, 0, 0, 1));
  });

  it('E03-REQ-14: every error of every file at once, not only the first', () => {
    let files = artFiles({ musguin: MUSGUIN, nubelo: MUSGUIN });
    files = rows(SPECIES_FILE, 'egg', (map) => paint(map, [9, 14, 'x']), files);
    files = rows(SPECIES_FILE, 'adult', (map) => map.slice(0, 31), files);
    files = rows('species/nubelo.art.txt', 'baby', (map) => paint(map, [0, 0, 'z']), files);
    files = rows('faces.art.txt', 'eyes ill', (map) => paint(map, [0, 0, 'Z']), files);

    const found = grammar(files);

    expect(only(found)).toHaveLength(4);
    expect(only(found)).toEqual(
      expect.arrayContaining([
        musguin('egg', 9, 14, 1),
        musguin('adult', 31, 0, 1),
        place('species/nubelo.art.txt', 'baby', 0, 0, 1),
        place('faces.art.txt', 'eyes ill', 0, 0, 1),
      ]),
    );
    const error = new ArtSourceError(found);
    expect(error.message.split('\n')).toEqual(found.map(problemLine));
  });

  it('E03-REQ-14: a file with an error of rule 1 is not judged by the others', () => {
    let files = rows(SPECIES_FILE, 'baby', (map) => paint(map, [23, 8, 'L']));
    files = rows(SPECIES_FILE, 'egg', (map) => paint(map, [0, 0, 'x']), files);

    const lines = checkArt(webDir(files));

    expect(lines).toContainEqual(expect.stringContaining('[egg] row 0, column 0: R1 '));
    expect(lines.filter((line) => /: R[2-9] /.test(line))).toEqual([]);
  });
});

describe('rule 2: six colours for each Species', () => {
  const colours = (...adult: (readonly [number, number, string])[]) =>
    species({
      baby: { body: paint(BABY_MAP, [23, 9, 'Y']) },
      adult: { body: paint(ADULT_MAP, ...adult) },
    });

  it('E03-REQ-15: six pass, `K` included; the colours of faces and layers do not count', () => {
    expect(judged(colours())).toEqual([]);
  });

  it('E03-REQ-15: the seventh, where it first appears from `egg` to `adult`', () => {
    expect(judged(colours([20, 7, 'S']))).toEqual([musguin('adult', 20, 7, 2)]);
  });

  it('E03-REQ-15: once for each Species, however many colours more there are', () => {
    expect(judged(colours([20, 7, 'S'], [21, 7, 'E']))).toEqual([musguin('adult', 20, 7, 2)]);
  });
});

describe('rule 3: the outline', () => {
  it('E03-REQ-16: each pixel beside a transparent one that is not `K`', () => {
    const files = species({ baby: { body: paint(BABY_MAP, [23, 8, 'L'], [24, 8, 'L']) } });

    expect(of(files, 3, 'baby')).toEqual([musguin('baby', 23, 8, 3), musguin('baby', 24, 8, 3)]);
  });

  it('E03-REQ-16: in the egg too', () => {
    const files = species({ egg: paint(EGG_MAP, [9, 14, 'C']) });

    expect(of(files, 3)).toContainEqual(musguin('egg', 9, 14, 3));
  });
});

describe('rule 4: every drawing stands on row 28', () => {
  const up = (map: readonly string[]) => [...map.slice(1), ...blank(32, 1)];
  const down = (map: readonly string[]) => [...blank(32, 1), ...map.slice(0, 31)];

  it.each([
    ['egg', 'standing on row 27', () => species({ egg: up(EGG_MAP) }), 8, 8],
    ['baby', 'standing on row 29', () => species({ baby: { body: down(BABY_MAP) } }), 14, 8],
    ['adult', 'standing on row 27', () => species({ adult: { body: up(ADULT_MAP) } }), 10, 5],
  ] as const)('E03-REQ-17: %s %s, at the corner of its box', (section, _, files, row, column) => {
    expect(of(files(), 4)).toEqual([musguin(section, row, column, 4)]);
  });
});

describe('rule 5: air around the body', () => {
  it('E03-REQ-18: a body from column 3 to column 28 passes', () => {
    const files = artFiles({ musguin: boxes([14, 16], [26, 20]) });

    expect(judged(files)).toEqual([]);
  });

  it.each([
    [15, 2],
    [15, 29],
    [3, 15],
  ])('E03-REQ-18: a pixel at row %i, column %i of a base map', (row, column) => {
    const files = species({ egg: paint(EGG_MAP, [row, column, 'K']) });

    expect(of(files, 5, 'egg')).toEqual([musguin('egg', row, column, 5)]);
  });

  it.each([
    ['ill#0', 2, 1],
    ['ill#1', 29, 30],
  ])('E03-REQ-18: a generated frame too: `adult %s`', (frame, base, column) => {
    const files = species({ adult: { body: paint(ADULT_MAP, [20, base, 'K']) } });

    expect(of(files, 5)).toContainEqual(musguin(`adult ${frame}`, 21, column, 5));
    expect(of(files, 5)).toContainEqual(musguin('adult', 20, base, 5));
  });
});

describe('rule 6: the holes of the face', () => {
  const baby = (changes: Partial<SpeciesFixture['baby']>): ArtFiles => {
    const fixture = boxes();
    return artFiles({ musguin: { ...fixture, baby: { ...fixture.baby, ...changes } } });
  };
  const filled = (letter: string) =>
    rectangle(rectangle(box(14, 16), 18, 10, 4, 12, letter), 22, 13, 3, 6, letter);

  it('E03-REQ-19: holes beside the outline that end on row 24 pass', () => {
    expect(judged(baby({}))).toEqual([]);
  });

  it.each([
    ['the eyes over the outline on the left', { eyes: { x: 9, y: 18 } }, 18, 9],
    ['the eyes over the outline on the right', { eyes: { x: 11, y: 18 } }, 18, 22],
    ['the mouth ending on row 25', { mouth: { x: 13, y: 23 } }, 25, 13],
    ['the mouth over the eyes', { mouth: { x: 13, y: 21 } }, 21, 13],
    ['the eyes ending on row 25', { eyes: { x: 10, y: 22 }, mouth: { x: 13, y: 17 } }, 25, 10],
  ])('E03-REQ-19: %s', (_, changes, row, column) => {
    expect(of(baby(changes), 6, 'baby')).toEqual([musguin('baby', row, column, 6)]);
  });

  it.each([...'CPMYGLSHR'])('E03-REQ-76: holes all of %s pass', (letter) => {
    expect(of(baby({ body: filled(letter) }), 6)).toEqual([]);
  });

  it.each([...'KNTFBEV'])('E03-REQ-76: holes all of %s fail, at their first pixel', (letter) => {
    const found = of(baby({ body: filled(letter) }), 6, 'baby');

    expect(found).toContainEqual(musguin('baby', 18, 10, 6));
    expect(found).toContainEqual(musguin('baby', 22, 13, 6));
    expect(found).toHaveLength(2);
  });

  it.each([
    ['one `K` in the eyes', 19, 11, 'K'],
    ['a second colour in the eyes', 19, 12, 'C'],
    ['a second colour in the mouth', 23, 15, 'H'],
  ])('E03-REQ-76: %s', (_, row, column, letter) => {
    const files = baby({ body: paint(box(14, 16), [row, column, letter]) });

    expect(of(files, 6, 'baby')).toEqual([musguin('baby', row, column, 6)]);
  });
});

describe('rule 7: the size of a baby and of an adult', () => {
  it.each([
    [
      [14, 12],
      [18, 16],
    ],
    [
      [20, 18],
      [26, 24],
    ],
    [
      [16, 16],
      [19, 16],
    ],
    [
      [16, 14],
      [18, 17],
    ],
  ] as const)('E03-REQ-20: a baby of %j and an adult of %j pass', (baby, adult) => {
    expect(of(artFiles({ musguin: boxes(baby, adult) }), 7)).toEqual([]);
  });

  it.each<['baby' | 'adult', [number, number], [number, number]]>([
    ['baby', [13, 14], [18, 18]],
    ['baby', [21, 14], [26, 20]],
    ['baby', [16, 11], [22, 18]],
    ['baby', [16, 19], [22, 22]],
    ['adult', [14, 12], [17, 16]],
    ['adult', [20, 18], [27, 22]],
    ['adult', [16, 12], [22, 15]],
    ['adult', [16, 16], [22, 25]],
    ['adult', [18, 14], [20, 16]],
  ])('E03-REQ-20: the %s fails with a baby of %j and an adult of %j', (stage, baby, adult) => {
    const [width, height] = stage === 'baby' ? baby : adult;

    expect(of(artFiles({ musguin: boxes(baby, adult) }), 7)).toEqual([
      musguin(stage, 29 - height, 16 - Math.floor(width / 2), 7),
    ]);
  });
});

describe('rule 9: the first frames tell the states apart', () => {
  const sad0 = RECIPES.sad[0] as (typeof RECIPES.sad)[number];
  const sleep0 = RECIPES.sleep[0] as (typeof RECIPES.sleep)[number];

  it('E03-REQ-21: 12 pixels pass', () => {
    for (const map of [BABY_MAP, ADULT_MAP]) {
      expect(differences(reference(stageOf(map), sad0), reference(stageOf(map), sleep0))).toBe(12);
    }
    expect(judged(artFiles())).toEqual([]);
  });

  it('E03-REQ-21: 11 pixels fail, in the later frame of the two', () => {
    const faces = { ...FACES, eyes: { ...FACES.eyes, sad: paint(EYES.sad, [0, 3, '.']) } };
    const files = { ...artFiles(), 'faces.art.txt': facesText(faces) };

    expect(judged(files)).toEqual(
      (['adult', 'baby'] as const).map((stage) => {
        const map = stage === 'baby' ? BABY_MAP : ADULT_MAP;
        const { top, left } = boundingBox(reference(stageOf(map), sad0));
        return musguin(`${stage} sad#0`, top, left, 9);
      }),
    );
  });
});

describe('several errors at once', () => {
  const broken = () => {
    const bad: SpeciesFixture = {
      egg: [...EGG_MAP.slice(1), ...blank(32, 1)],
      baby: { body: paint(BABY_MAP, [23, 8, 'L']) },
      adult: { body: ADULT_MAP, mouth: { x: 13, y: 23 } },
    };
    const air = { ...MUSGUIN, egg: paint(EGG_MAP, [15, 2, 'K']) };
    return artFiles({ musguin: bad, nubelo: air });
  };

  it('E03-REQ-14: `validate` gives all of them, of every file', () => {
    const found = validate(loadSources(artDir(broken())));

    expect(places(found)).toEqual(
      expect.arrayContaining([
        musguin('egg', 8, 8, 4),
        musguin('baby', 23, 8, 3),
        musguin('adult', 25, 13, 6),
        place('species/nubelo.art.txt', 'egg', 15, 2, 5),
      ]),
    );
  });

  it('E03-REQ-14: `checkArt` gives a line for each: file, section, row, column and rule', () => {
    const web = webDir(broken());
    const found = validate(loadSources(path.join(web, 'art')));

    const lines = checkArt(web);

    expect(lines).toEqual(expect.arrayContaining(found.map(problemLine)));
    expect(lines).toContainEqual(
      expect.stringMatching(
        /^apps\/web\/art\/species\/musguin\.art\.txt \[baby\] row 23, column 8: R3 \S/,
      ),
    );
  });

  it('E03-REQ-12, E03-REQ-14: with a broken rule nothing is built and nothing is written', () => {
    const web = webDir(broken());

    expect(() => buildArt(path.join(web, 'art'))).toThrow(ArtSourceError);
    expect(() => writeArt(web)).toThrow(ArtSourceError);

    expect(readdirSync(path.join(web, 'public/sprites'))).toEqual([]);
    expect(existsSync(path.join(web, 'src/scene/manifest.ts'))).toBe(false);
  });
});
