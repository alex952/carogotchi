/**
 * Story 3.4: «The layer `gift`» of CONTRACTS-3.4.md. It needs the layers of story 3.2, so it is red
 * until the commit that comes after that merge.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { type LayerArt, loadSources } from '../../../../web/scripts/art/index.ts';
import { read, sources, stripComments } from '../../support/repo';
import { components, lettersOf, pixelsOf } from './shapes';
import { blank, cell, decodePng, WEB } from './support';

function gift(): LayerArt {
  const found = loadSources(path.join(WEB, 'art')).layers.get('gift');
  expect(found, 'apps/web/art/layers/gift.art.txt').toBeDefined();
  return found as LayerArt;
}

describe('the source', () => {
  it('E03-REQ-70: one frame of 200 ms, with `R`, `Y` and `K`', () => {
    const { ms, frames } = gift();

    expect([ms, frames.length]).toEqual([200, 1]);
    expect(lettersOf(...frames)).toEqual(['K', 'R', 'Y']);
  });

  it('E03-REQ-70: one component, at the top left, on rows 2 to 11 and columns 0 to 11', () => {
    const pixels = pixelsOf(gift().frames[0] ?? [], 'KRY');

    expect(components(pixels)).toHaveLength(1);
    expect(
      pixels.filter(([row, column]) => row < 2 || row > 11 || column > 11),
      'outside its zone',
    ).toEqual([]);
  });
});

describe('what is committed', () => {
  it('E03-REQ-70: the first cell of row 10 of `layers.png` has it, and the sheet has a row per layer', () => {
    const png = decodePng(readFileSync(path.join(WEB, 'public/sprites/layers.png')));

    expect([png.width, png.height]).toEqual([128, 384]);
    expect([0, 1, 2, 3].map((column) => cell(png.grid, 10, column))).toEqual([
      gift().frames[0],
      blank(),
      blank(),
      blank(),
    ]);
  });

  it('E03-REQ-70: the manifest keeps its row', async () => {
    const file = pathToFileURL(path.join(WEB, 'src/scene/manifest.ts')).href;
    const { manifest } = (await import(/* @vite-ignore */ file)) as {
      manifest: { layers: { rows: Record<string, unknown> } };
    };

    expect(manifest.layers.rows.gift).toEqual({ row: 10, frames: 1, msPerFrame: 200 });
  });

  // Outside `scene`, the word is the interaction of E06 and its icon, which are not this layer. In it,
  // only the gift of a toy paints it (R116 of CONTRACTS-6.3.md), and `look.ts` says for how long.
  it('E03-REQ-70, E06-REQ-84: in the scene, only the manifest and what is played name it', () => {
    const web = sources().filter((file) => file.startsWith('apps/web/src/'));
    const paintsLayers = web.filter((file) => /\blayer: '/.test(stripComments(read(file))));
    expect(paintsLayers, 'control').toEqual(['apps/web/src/scene/look.ts']);
    const naming = web.filter(
      (file) =>
        file.startsWith('apps/web/src/scene/') && /\bgift\b/i.test(stripComments(read(file))),
    );

    expect(naming.sort()).toEqual(['apps/web/src/scene/look.ts', 'apps/web/src/scene/manifest.ts']);
    expect(stripComments(read('apps/web/src/scene/look.ts'))).toMatch(/\blayer: 'gift'/);
  });
});
