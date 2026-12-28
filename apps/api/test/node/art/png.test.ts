/** Story 3.1: the PNG that the generator encodes (design, «Codificación PNG»). */
import { describe, expect, it } from 'vitest';
import { encodePng } from '../../../../web/scripts/art/index.ts';
import { decodePng, HEX, LEGEND } from './support';

/** Every letter of the legend, in a grid that is not square. */
const GRID = [LEGEND, [...LEGEND].reverse().join(''), '.'.repeat(17)];

describe('encodePng', () => {
  it('E03-REQ-08: an 8 bit indexed PNG of the size of the grid, without interlace', () => {
    const png = decodePng(encodePng(GRID));

    expect(png.signature).toBe('89504e470d0a1a0a');
    expect([png.width, png.height]).toEqual([17, 3]);
    expect([png.bitDepth, png.colourType, png.interlace]).toEqual([8, 3, 0]);
  });

  it('E03-REQ-02: the palette is the legend in order, and only index 0 is transparent', () => {
    const png = decodePng(encodePng(GRID));

    expect(png.palette).toEqual(['000000', ...[...LEGEND.slice(1)].map((letter) => HEX[letter])]);
    expect(png.transparency).toEqual([0]);
  });

  it('E03-REQ-12: every line has filter 0 and the pixels are those of the grid', () => {
    const png = decodePng(encodePng(GRID));

    expect(png.filters).toEqual([0]);
    expect(png.grid).toEqual(GRID);
  });

  it('E03-REQ-77: only IHDR, PLTE, tRNS, IDAT and IEND, each with its CRC, and no metadata', () => {
    const png = decodePng(encodePng(GRID));
    const types = png.chunks.map(({ type }) => type);

    expect(types.filter((type, at) => type !== types[at - 1])).toEqual([
      'IHDR',
      'PLTE',
      'tRNS',
      'IDAT',
      'IEND',
    ]);
    expect(png.chunks.every(({ crcOk }) => crcOk)).toBe(true);
  });

  it('E03-REQ-12: the same grid gives the same bytes', () => {
    expect(Buffer.from(encodePng(GRID))).toEqual(Buffer.from(encodePng([...GRID])));
  });
});
