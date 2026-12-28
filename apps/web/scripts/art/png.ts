/** Indexed PNGs with nothing but what is needed to show them, and their reading back. */
import { createHash } from 'node:crypto';
import { deflateSync, inflateSync } from 'node:zlib';
import { LEGEND, PALETTE } from './legend.ts';
import type { Grid } from './types.ts';

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const ALLOWED = ['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND'];

const CRC_TABLE = Array.from({ length: 256 }, (_, byte) => {
  let crc = byte;
  for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  return crc >>> 0;
});

const crc32 = (bytes: Uint8Array): number => {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (CRC_TABLE[(crc ^ byte) & 0xff] as number) ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

const uint32 = (...values: readonly number[]): Buffer => {
  const bytes = Buffer.alloc(4 * values.length);
  values.forEach((value, index) => {
    bytes.writeUInt32BE(value, 4 * index);
  });
  return bytes;
};

const chunk = (type: string, data: Uint8Array): Buffer => {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  return Buffer.concat([uint32(data.length), body, uint32(crc32(body))]);
};

/** The lines before compressing, each with its filter byte, which is always 0. */
const linesOf = (grid: Grid): Buffer => {
  const width = grid[0]?.length ?? 0;
  const lines = Buffer.alloc((width + 1) * grid.length);
  grid.forEach((line, row) => {
    for (let column = 0; column < width; column += 1) {
      const index = LEGEND.indexOf(line[column] ?? '');
      if (index < 0) throw new Error(`Not a letter of the legend: ${line[column]}`);
      lines[row * (width + 1) + column + 1] = index;
    }
  });
  return lines;
};

export function encodePng(grid: Grid): Uint8Array {
  const header = Buffer.concat([
    uint32(grid[0]?.length ?? 0, grid.length),
    // Depth 8, indexed colour, deflate, filter method 0, no interlace.
    Buffer.from([8, 3, 0, 0, 0]),
  ]);
  const palette = Buffer.from(PALETTE.flatMap((rgb) => [rgb >> 16, (rgb >> 8) & 0xff, rgb & 0xff]));
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', header),
    chunk('PLTE', palette),
    // Only index 0 is transparent.
    chunk('tRNS', Buffer.from([0])),
    chunk('IDAT', deflateSync(linesOf(grid), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** The `?v=` of a sheet: the same on every platform, whatever zlib does. */
export const hashOf = (grid: Grid): string =>
  createHash('sha256')
    .update(uint32(grid[0]?.length ?? 0, grid.length))
    .update(linesOf(grid))
    .digest('hex')
    .slice(0, 8);

interface ReadPng {
  /** The chunks that no generated PNG has. */
  readonly extra: readonly string[];
  /** Everything that decides what is seen, with the lines uncompressed. */
  readonly pixels: Buffer;
}

/** Nothing if there are bytes after the lines, where no viewer would show them. */
function inflateWhole(data: Buffer): Buffer | undefined {
  // `@types/node` does not know what `info` changes in the result.
  const { buffer, engine } = inflateSync(data, { info: true }) as unknown as {
    readonly buffer: Buffer;
    readonly engine: { readonly bytesWritten: number };
  };
  return engine.bytesWritten === data.length ? buffer : undefined;
}

/** Nothing if it is not a whole PNG, or if it has bytes that no pixel needs. */
export function readPng(bytes: Buffer): ReadPng | undefined {
  if (!bytes.subarray(0, SIGNATURE.length).equals(SIGNATURE)) return undefined;
  const chunks: { type: string; data: Buffer }[] = [];
  let at = SIGNATURE.length;
  while (at < bytes.length && chunks.at(-1)?.type !== 'IEND') {
    if (at + 12 > bytes.length) return undefined;
    const end = at + 8 + bytes.readUInt32BE(at);
    if (end + 4 > bytes.length) return undefined;
    const body = bytes.subarray(at + 4, end);
    if (crc32(body) !== bytes.readUInt32BE(end)) return undefined;
    chunks.push({ type: body.toString('latin1', 0, 4), data: body.subarray(4) });
    at = end + 4;
  }
  const last = chunks.at(-1);
  if (at !== bytes.length || last?.type !== 'IEND' || last.data.length) return undefined;
  const dataOf = (type: string) =>
    Buffer.concat(chunks.filter((one) => one.type === type).map((one) => one.data));
  try {
    const lines = inflateWhole(dataOf('IDAT'));
    if (!lines) return undefined;
    const parts = [dataOf('IHDR'), dataOf('PLTE'), dataOf('tRNS'), lines];
    return {
      extra: chunks.map(({ type }) => type).filter((type) => !ALLOWED.includes(type)),
      pixels: Buffer.concat(parts.flatMap((part) => [uint32(part.length), part])),
    };
  } catch {
    // Lines that do not inflate.
    return undefined;
  }
}
