import type { AvatarId } from '@caromagotchi/contracts/clan';
import type { RefObject } from 'preact';
import { Button } from './button';
import { mirror, PixelArt } from './pixel-art';

/** Left halves; the right ones mirror them. Each one has its own outline, not only its colour. */
const HALVES: Record<AvatarId, readonly string[]> = {
  // Sprout
  'avatar-1': ['...f', '..ff', '..kk', '.kll', 'klkl', 'klll', 'kblk', '.kkk'],
  // Cat
  'avatar-2': ['k...', 'tk..', 'ttkk', 'tttt', 'tktt', 'tttb', 'kttt', '.kkk'],
  // Cloud
  'avatar-3': ['....', '..kk', '.kcc', 'kccc', 'cckc', 'cccc', 'kbcc', '.kkk'],
  // Star
  'avatar-4': ['...k', '..ky', 'kkyy', 'yyyy', 'kyky', '.kyy', 'kyyk', 'kkk.'],
  // Bunny
  'avatar-5': ['.kk.', 'kbk.', 'kbkk', 'kccc', 'kckc', 'kccb', 'kccc', '.kkk'],
  // Drop
  'avatar-6': ['...k', '..ks', '..ks', '.kss', 'kssc', 'skss', 'ksss', '.kkk'],
  // Owl
  'avatar-7': ['k...', 'gkkk', 'gggg', 'gccg', 'gckg', 'gggt', 'kggg', '.kkk'],
  // Mushroom
  'avatar-8': ['..kk', '.krr', 'krcr', 'rrrr', 'kkkk', '.kpk', '.kpp', '.kkk'],
};

const ROWS = Object.fromEntries(
  Object.entries(HALVES).map(([id, half]) => [id, half.map(mirror)]),
) as Record<AvatarId, string[]>;

export function Avatar({ id }: { readonly id: AvatarId }) {
  return (
    <span class="avatar">
      <PixelArt rows={ROWS[id]} scale={6} />
    </span>
  );
}

/** To «Yo», from the screens with tabs. */
export const MeButton = ({
  avatarId,
  control,
  onClick,
}: {
  readonly avatarId: AvatarId;
  /** For whoever gives it the focus. */
  readonly control?: RefObject<HTMLButtonElement | null>;
  readonly onClick: () => void;
}) => (
  <Button variant="avatar" control={control} onClick={onClick}>
    <Avatar id={avatarId} />
    <span class="visually-hidden">Yo</span>
  </Button>
);
