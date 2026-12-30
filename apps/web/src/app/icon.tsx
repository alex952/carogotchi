import { PixelArt } from './pixel-art';

const ICONS = {
  back: ['...k....', '..kk....', '.kkkkkkk', 'kkkkkkkk', '.kkkkkkk', '..kk....', '...k....'],
  enter: ['....k...', '....kk..', 'kkkkkkk.', 'kkkkkkkk', 'kkkkkkk.', '....kk..', '....k...'],
  retry: ['..kkk..k', '.k...kkk', 'k....kkk', 'k.......', 'k......k', '.k....k.', '..kkkk..'],
  leave: ['kkkkk...', 'k.......', 'k...k...', 'k.kkkkk.', 'k...k...', 'k.......', 'kkkkk...'],
};

export function Icon({ name }: { readonly name: keyof typeof ICONS }) {
  return <PixelArt rows={ICONS[name]} scale={3} inTextColour />;
}

/** Provisional: bars of signal and a cross. For a dark background, unlike the rest. */
const NO_SIGNAL = [
  'rr...rr.........',
  'rrr.rrr.....ccc.',
  '.rrrrr......ccc.',
  '..rrr.......ccc.',
  '.rrrrr......ccc.',
  'rrr.rrr.ccc.ccc.',
  'rr...rr.ccc.ccc.',
  '........ccc.ccc.',
  '........ccc.ccc.',
  '....ccc.ccc.ccc.',
  '....ccc.ccc.ccc.',
  '....ccc.ccc.ccc.',
  'ccc.ccc.ccc.ccc.',
  'ccc.ccc.ccc.ccc.',
  'ccc.ccc.ccc.ccc.',
  'ccc.ccc.ccc.ccc.',
];

export const NoSignalIcon = () => <PixelArt rows={NO_SIGNAL} scale={2} />;
