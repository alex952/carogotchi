/**
 * Story 3.1: `writeArt` and `checkArt`, what `pnpm art:build` and `art:check` call, on a temporary
 * folder with the layout of `apps/web`.
 */
import {
  appendFileSync,
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { crc32, deflateSync } from 'node:zlib';
import { afterAll, describe, expect, it } from 'vitest';
import { checkArt, encodePng, writeArt } from '../../../../web/scripts/art/index.ts';
import { BABY_MAP } from './musguin';
import {
  decodePng,
  MUSGUIN,
  paint,
  realWebCopy,
  removeTempDirs,
  SPECIES_FILE,
  speciesText,
  webDir,
} from './support';

afterAll(removeTempDirs);

const PNG = 'public/sprites/musguin-baby.png';
const CSS = 'public/sprites/sprites.css';
const MANIFEST = 'src/scene/manifest.ts';

/** Every generated file of the folder, by path from it, with its bytes and its time of writing. */
function generated(web: string) {
  const names = [
    ...['public/sprites', 'public/icons']
      .filter((folder) => existsSync(path.join(web, folder)))
      .flatMap((folder) => readdirSync(path.join(web, folder)).map((name) => `${folder}/${name}`)),
    MANIFEST,
  ].sort();
  return names.map((name) => {
    const file = path.join(web, name);
    return { name, bytes: readFileSync(file), written: statSync(file, { bigint: true }).mtimeNs };
  });
}

const contents = (web: string) => generated(web).map(({ name, bytes }) => ({ name, bytes }));
const names = (paths: readonly string[]) => paths.map((file) => path.basename(file)).sort();
const one = (name: string) => [expect.stringContaining(name)];

function chunk(type: string, body: Buffer): Buffer {
  const covered = Buffer.concat([Buffer.from(type, 'latin1'), body]);
  const [length, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
  length.writeUInt32BE(body.length);
  sum.writeUInt32BE(crc32(covered));
  return Buffer.concat([length, covered, sum]);
}

/** Bytes that no pixel needs, in a chunk that every PNG has. */
interface Hidden {
  readonly afterLines?: Buffer;
  readonly inEnd?: Buffer;
}

/** The same PNG put together again: compressed in another way, with a chunk more or hiding bytes. */
function rewritten(
  file: string,
  level: number,
  extra?: [string, Buffer],
  { afterLines = Buffer.alloc(0), inEnd = Buffer.alloc(0) }: Hidden = {},
): void {
  const png = decodePng(readFileSync(file));
  const chunks = png.chunks
    .filter(({ type }) => type !== 'IEND')
    .map(({ type, body }) =>
      type === 'IDAT'
        ? chunk(type, Buffer.concat([deflateSync(png.raw, { level }), afterLines]))
        : chunk(type, body),
    );
  if (extra) chunks.push(chunk(...extra));
  chunks.push(chunk('IEND', inEnd));
  writeFileSync(file, Buffer.concat([Buffer.from(png.signature, 'hex'), ...chunks]));
}

describe('two runs with the same sources', () => {
  it('E03-REQ-12, E09-REQ-06 (R439): two folders get the same bytes in PNG, icons, manifest and style sheet', () => {
    const [first, second] = [webDir(), webDir()];

    const [written, again] = [writeArt(first), writeArt(second)];

    expect(names(written)).toEqual(names(again));
    // 12 in `public/sprites/`, the manifest and the four of `public/icons/`.
    expect(written).toHaveLength(17);
    expect(contents(first)).toEqual(contents(second));
  });

  it('E03-REQ-12, E03-REQ-13: a second run writes nothing, and the check is content', () => {
    const web = webDir();
    writeArt(web);
    const before = generated(web);

    expect(writeArt(web)).toEqual([]);
    expect(checkArt(web)).toEqual([]);
    expect(generated(web)).toEqual(before);
  });

  it('E03-REQ-12, E03-REQ-13: a PNG with the same pixels, compressed otherwise, is left alone', () => {
    const web = webDir();
    writeArt(web);
    const original = readFileSync(path.join(web, PNG));
    // Level 0 would leave it over the weight limit of story 3.2.
    rewritten(path.join(web, PNG), 1);
    const other = readFileSync(path.join(web, PNG));
    expect(other, 'control: other bytes').not.toEqual(original);

    expect(checkArt(web)).toEqual([]);
    expect(writeArt(web)).toEqual([]);
    expect(readFileSync(path.join(web, PNG))).toEqual(other);
  });

  it('E03-REQ-12, E03-REQ-13: after a change of a source, only what differs is named and written', () => {
    const web = webDir();
    writeArt(web);
    const changed = { ...MUSGUIN, baby: { body: paint(BABY_MAP, [23, 9, 'F']) } };
    writeFileSync(path.join(web, 'art', SPECIES_FILE), speciesText(changed));
    const before = generated(web);

    const lines = checkArt(web);

    // The egg too: its `hatch` 3 has the baby in it.
    const stale = ['manifest.ts', 'musguin-baby.png', 'musguin-egg.png', 'sprites.css'];
    expect(lines).toHaveLength(stale.length);
    for (const name of stale) {
      expect(lines).toContainEqual(expect.stringContaining(name));
    }
    expect(generated(web), 'the check does not write').toEqual(before);
    expect(names(writeArt(web))).toEqual(stale);
    expect(checkArt(web)).toEqual([]);
  });
});

/**
 * Each one generates all the real art up to three times: less than a second alone, but all of it work of
 * the processor, which on a busy machine has gone over the 5 s of Vitest.
 */
const WHOLE_ART_MS = 20_000;

/** The committed files of the real `apps/web`, broken in a copy. */
describe('what is committed is what is generated', { timeout: WHOLE_ART_MS }, () => {
  it('E03-REQ-13: a copy of the real folder passes and has nothing to write', () => {
    const web = realWebCopy();

    expect(checkArt(web)).toEqual([]);
    expect(writeArt(web)).toEqual([]);
  });

  it('E03-REQ-77: a file that nothing generates is named, and `art:build` deletes it', () => {
    const web = realWebCopy();
    const orphan = path.join(web, 'public/sprites/old-baby.png');
    writeFileSync(orphan, encodePng(['K']));

    expect(checkArt(web)).toEqual(one('old-baby.png'));
    expect(names(writeArt(web))).toEqual(['old-baby.png']);
    expect(readdirSync(path.join(web, 'public/sprites'))).not.toContain('old-baby.png');
    expect(checkArt(web)).toEqual([]);
  });

  it.each([PNG, 'public/sprites/layers.png', CSS, MANIFEST])(
    'E03-REQ-13, E03-REQ-77: %s missing is named, and `art:build` writes it',
    (name) => {
      const web = realWebCopy();
      rmSync(path.join(web, name));

      expect(checkArt(web)).toEqual(one(path.basename(name)));
      expect(names(writeArt(web))).toEqual([path.basename(name)]);
      expect(checkArt(web)).toEqual([]);
    },
  );

  it('E03-REQ-13: a PNG with a pixel edited by hand', () => {
    const web = realWebCopy();
    const file = path.join(web, PNG);
    const { grid } = decodePng(readFileSync(file));
    writeFileSync(file, encodePng(paint(grid, [0, 0, 'R'])));

    expect(checkArt(web)).toEqual(one('musguin-baby.png'));
  });

  it.each([CSS, MANIFEST])('E03-REQ-13: %s edited by hand', (name) => {
    const web = realWebCopy();
    appendFileSync(path.join(web, name), '\n');

    expect(checkArt(web)).toEqual(one(path.basename(name)));
  });

  it.each([
    ['tEXt', Buffer.from('Comment\0invented')],
    ['tIME', Buffer.from([7, 234, 12, 28, 0, 0, 0])],
  ])('E03-REQ-77: a PNG with a `%s` chunk is named', (type, body) => {
    const web = realWebCopy();
    rewritten(path.join(web, PNG), 9, [type, body]);

    expect(checkArt(web)).toEqual(one('musguin-baby.png'));
  });

  it.each([
    ['in `IEND`', { inEnd: Buffer.from('invented') }],
    ['after the lines in `IDAT`', { afterLines: Buffer.from('invented') }],
  ])('E03-REQ-77: a PNG with bytes hidden %s is named', (_, hidden) => {
    const web = realWebCopy();
    rewritten(path.join(web, PNG), 9, undefined, hidden);

    expect(checkArt(web)).toEqual(one('musguin-baby.png'));
  });
});
