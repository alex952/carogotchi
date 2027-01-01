import { fromArtLegend } from '../../app/art-legend';
import { PixelArt } from '../../app/pixel-art';
import {
  DATE_ICON,
  EMOTE_ICON,
  EMOTE_ICONS,
  GIFT_ICON,
  HELP_ICONS,
  WALL_ICONS,
} from '../../app/visit-icon-maps';

export type WallIconName =
  | keyof typeof WALL_ICONS
  | `help-${keyof typeof HELP_ICONS}`
  | 'gift'
  | 'date'
  | 'emote'
  | `emote-${string}`;

interface Drawing {
  readonly rows: readonly string[];
  /** Which part of its `ink` is its line, with forced colours, as in a visit. */
  readonly line: true | 'outline';
}

const drawn = (
  prefix: string,
  icons: Readonly<Record<string, readonly string[]>>,
  line: Drawing['line'],
) =>
  Object.entries(icons).map(
    ([id, rows]) => [`${prefix}${id}`, { rows: fromArtLegend(rows), line }] as const,
  );

const DRAWINGS: ReadonlyMap<string, Drawing> = new Map([
  ...drawn('help-', HELP_ICONS, true),
  ...drawn('', { gift: GIFT_ICON, date: DATE_ICON }, true),
  // What is inside the rest is `ink` on a light colour, as the eyes of a face (R315).
  ...drawn('', { emote: EMOTE_ICON }, 'outline'),
  ...drawn('emote-', EMOTE_ICONS, 'outline'),
  ...drawn('', WALL_ICONS, 'outline'),
]);

export const hasWallIcon = (name: string): name is WallIconName => DRAWINGS.has(name);

/** Decorative: the sentence of the entry says it. */
export function WallIcon({ name }: { readonly name: WallIconName }) {
  const { rows, line } = DRAWINGS.get(name) as Drawing;
  return (
    <span class="wall-icon" data-wall-icon={name}>
      <PixelArt rows={rows} scale={2} inTextColour={line} />
    </span>
  );
}
