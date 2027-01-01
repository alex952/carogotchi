/**
 * The five icons of the Muro as DESIGN.md draws them, «Iconos del Muro (16×16)», and every map of icons
 * of the web. CONTRACTS-8.1.md does not name the file of the five, so they are looked for by what they
 * are and not by where they are.
 */
import path from 'node:path';
import { ROOT, read, walk } from '../../support/repo';

export type Drawing = readonly string[];

export const WALL_ICON_NAMES = [
  'wall-visit',
  'wall-hatch',
  'wall-evolve',
  'wall-egg',
  'wall-sick',
] as const;

const DESIGN = read('_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md');
const SECTION = DESIGN.split('\n#### Iconos del Muro (16×16)\n')[1]?.split(/\n#{2,4} /)[0] ?? '';

/** By its name, in the order of the document. */
export const DESIGNED_WALL_ICONS: ReadonlyMap<string, Drawing> = new Map(
  [...SECTION.matchAll(/^\*\*`(wall-[a-z]+)`.*\n\n```text\n([\s\S]*?)\n```/gm)].map(
    (match) => [match[1] as string, (match[2] as string).split('\n')] as const,
  ),
);

/** The files of the web that hold maps of icons: data without imports, which plain Node loads. */
export const ICON_MAP_FILES = walk('apps/web/src').filter((file) => /-maps\.ts$/.test(file));

const isDrawing = (value: unknown): value is Drawing =>
  Array.isArray(value) && value.length > 0 && value.every((row) => typeof row === 'string');

/** Every drawing of those files, with the name of its export and, in a table of them, its key. */
export async function drawingsOfTheWeb(): Promise<{ name: string; map: Drawing }[]> {
  const found: { name: string; map: Drawing }[] = [];
  for (const file of ICON_MAP_FILES) {
    const module = (await import(path.join(ROOT, file))) as Record<string, unknown>;
    for (const [name, value] of Object.entries(module)) {
      if (isDrawing(value)) found.push({ name, map: value });
      else if (value && typeof value === 'object') {
        for (const [key, map] of Object.entries(value)) {
          if (isDrawing(map)) found.push({ name: `${name}.${key}`, map });
        }
      }
    }
  }
  return found;
}
