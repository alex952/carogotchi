/** Every generated file, from the sources already read and judged. */
import { composeRows, gridOfFrames, RECIPES, silhouetteOf } from './compose.ts';
import { spritesCss } from './css.ts';
import { APP_ICONS, scaleIcon } from './icon.ts';
import { LAYERS, SCENES } from './layout.ts';
import { emptyGrid, SIDE } from './legend.ts';
import { type ManifestData, manifestSource } from './manifest.ts';
import { STAGES } from './parse.ts';
import { encodePng, hashOf } from './png.ts';
import type { ArtSources, Grid, Stage } from './types.ts';

export const SPRITES = 'public/sprites';
/** Where `APP_ICONS` are. */
export const ICONS = 'public/icons';
export const MANIFEST = 'src/scene/manifest.ts';

const PET_CELLS = Object.values(RECIPES).map((row) => row.length);

/** How many cells of each row of a sheet are used. */
const CELLS: Readonly<Record<Stage, readonly number[]>> = {
  egg: [4, 4],
  baby: PET_CELLS,
  adult: PET_CELLS,
};

export function generate(sources: ArtSources): ReadonlyMap<string, string | Uint8Array> {
  const files = new Map<string, string | Uint8Array>();
  /** Adds a PNG and gives its address from the root of the site. */
  const png = (name: string, grid: Grid): string => {
    files.set(`${SPRITES}/${name}.png`, encodePng(grid));
    return `/sprites/${name}.png?v=${hashOf(grid)}`;
  };

  const species: ManifestData['species'] = new Map(
    [...sources.species.keys()].sort().map((id) => {
      const stages = STAGES.map((stage) => {
        const grid = gridOfFrames(composeRows(sources, id, stage));
        const sheet = {
          src: png(`${id}-${stage}`, grid),
          silhouette: png(`${id}-${stage}-silhouette`, silhouetteOf(grid)),
        };
        return [stage, sheet] as const;
      });
      return [id, Object.fromEntries(stages) as Record<Stage, (typeof stages)[number][1]>];
    }),
  );

  const unknown = Object.fromEntries(
    STAGES.map((stage) => {
      const rows = CELLS[stage].map((used) => Array<Grid>(used).fill(sources.unknown[stage]));
      return [stage, png(`unknown-${stage}`, gridOfFrames(rows))];
    }),
  ) as Record<Stage, string>;

  const blank = emptyGrid(SIDE, SIDE);
  const layers = {
    src: png(
      'layers',
      gridOfFrames(LAYERS.map(([name]) => sources.layers.get(name)?.frames ?? [])),
    ),
    rows: Object.fromEntries(
      LAYERS.map(([name, frames, msPerFrame], row) => {
        const source = sources.layers.get(name);
        return [
          name,
          {
            row,
            frames: source?.frames.length ?? frames,
            msPerFrame: source?.ms ?? msPerFrame,
          },
        ];
      }),
    ),
  };

  const backgrounds = SCENES.map((name) => sources.layers.get(name)?.frames[0] ?? blank);
  const scenes = png(
    'scenes',
    blank.map((_, line) => backgrounds.map((grid) => grid[line]).join('')),
  );

  const data: ManifestData = { species, unknown, layers, scenes };
  files.set(`${SPRITES}/sprites.css`, spritesCss(data));
  files.set(MANIFEST, manifestSource(data));
  for (const { file, scale, size } of APP_ICONS) {
    files.set(file, encodePng(scaleIcon(sources.icon, scale, size)));
  }
  return files;
}
