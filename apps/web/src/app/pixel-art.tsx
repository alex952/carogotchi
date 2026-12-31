/** Colours of DESIGN.md, one letter each. Anything else is transparent. */
const PALETTE: Record<string, string> = {
  k: '#2B2233',
  n: '#4A3B5C',
  c: '#FFF4E0',
  p: '#F3DFC1',
  r: '#E4685D',
  t: '#F29E4C',
  y: '#FFD35C',
  l: '#6BBF59',
  f: '#2F6B45',
  s: '#7EC8E3',
  a: '#2D6A9F',
  b: '#F4A6C0',
  g: '#7B4FA6',
  // The provisional legend of E02 (DESIGN.md), in the variables of `styles.css`.
  K: 'var(--ink)',
  C: 'var(--cream)',
  P: 'var(--paper)',
  M: 'var(--mist)',
  L: 'var(--leaf)',
  S: 'var(--sun)',
  T: 'var(--tangerine)',
  B: 'var(--blush)',
  Y: 'var(--sky)',
  R: 'var(--brick)',
  F: 'var(--forest)',
  // Not of E02: the tab icons need it.
  Z: 'var(--stone)',
};

interface PixelArtProps {
  /** One string per row, one letter per pixel. */
  readonly rows: readonly string[];
  /** Whole number of CSS pixels per pixel of the drawing. */
  readonly scale: number;
  readonly class?: string;
  /**
   * It stands on the background of the page or of a button: with forced colours on a dark one, where
   * `ink` is not seen, its line is of the colour of the text. For a drawing whose `ink` is its line.
   * With `outline`, only what encloses it: for one with `ink` on a light colour inside, as a face.
   */
  readonly inTextColour?: boolean | 'outline';
  /** Makes the drawing an image with this name. Without it, it is decorative. */
  readonly label?: string;
}

/** The whole row of a symmetric drawing from its left half. */
export const mirror = (half: string): string => half + [...half].reverse().join('');

/** Whether a pixel is at the edge of the drawing: next to one that is transparent, also in diagonal. */
const isOutline = (rows: readonly string[], x: number, y: number): boolean =>
  [y - 1, y, y + 1].some((row) =>
    [x - 1, x, x + 1].some((column) => !PALETTE[rows[row]?.[column] ?? '']),
  );

/** Decorative unless it has a `label`: whatever it illustrates also says it with text. */
export function PixelArt({
  rows,
  scale,
  class: className,
  inTextColour = false,
  label,
}: PixelArtProps) {
  const width = rows[0]?.length ?? 0;
  return (
    <svg
      class={className}
      width={width * scale}
      height={rows.length * scale}
      viewBox={`0 0 ${width} ${rows.length}`}
      shape-rendering="crispEdges"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
    >
      {rows.flatMap((row, y) =>
        Array.from(row, (letter, x) => {
          const fill = PALETTE[letter];
          const isLine =
            letter.toLowerCase() === 'k' &&
            (inTextColour === 'outline' ? isOutline(rows, x, y) : inTextColour);
          return (
            fill && (
              <rect
                key={`${x}-${y}`}
                class={isLine ? 'art-line' : undefined}
                x={x}
                y={y}
                width="1"
                height="1"
                fill={fill}
              />
            )
          );
        }),
      )}
    </svg>
  );
}
