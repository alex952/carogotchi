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
};

interface PixelArtProps {
  /** One string per row, one letter per pixel. */
  readonly rows: readonly string[];
  /** Whole number of CSS pixels per pixel of the drawing. */
  readonly scale: number;
  readonly class?: string;
}

/** The whole row of a symmetric drawing from its left half. */
export const mirror = (half: string): string => half + [...half].reverse().join('');

/** Decorative: whatever it illustrates also says it with text. */
export function PixelArt({ rows, scale, class: className }: PixelArtProps) {
  const width = rows[0]?.length ?? 0;
  return (
    <svg
      class={className}
      width={width * scale}
      height={rows.length * scale}
      viewBox={`0 0 ${width} ${rows.length}`}
      shape-rendering="crispEdges"
      aria-hidden="true"
    >
      {rows.flatMap((row, y) =>
        Array.from(row, (letter, x) => {
          const fill = PALETTE[letter];
          return fill && <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={fill} />;
        }),
      )}
    </svg>
  );
}
