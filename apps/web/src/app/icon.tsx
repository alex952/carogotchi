import { PixelArt } from './pixel-art';

const ICONS = {
  back: ['...k....', '..kk....', '.kkkkkkk', 'kkkkkkkk', '.kkkkkkk', '..kk....', '...k....'],
  enter: ['....k...', '....kk..', 'kkkkkkk.', 'kkkkkkkk', 'kkkkkkk.', '....kk..', '....k...'],
  retry: ['..kkk..k', '.k...kkk', 'k....kkk', 'k.......', 'k......k', '.k....k.', '..kkkk..'],
  leave: ['kkkkk...', 'k.......', 'k...k...', 'k.kkkkk.', 'k...k...', 'k.......', 'kkkkk...'],
  // Provisional: three bars of signal, crossed out. For a dark background, unlike the rest.
  offline: [
    'rr......cc',
    '.rr.....cc',
    '..rr....cc',
    '...rr...cc',
    'cc..rr..cc',
    'cc.c.rr.cc',
    'cc.cc.rr.c',
    'cc.cc..rr.',
  ],
};

export function Icon({ name }: { readonly name: keyof typeof ICONS }) {
  return <PixelArt rows={ICONS[name]} scale={3} />;
}
