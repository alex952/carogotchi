import { PixelArt } from './pixel-art';
import { TAB_ICONS, type TabIconName } from './tab-icon-maps';

/** Decorative: the word of the tab goes under it. No screen paints one until E04. */
export const TabIcon = ({ name }: { readonly name: TabIconName }) => (
  <PixelArt rows={TAB_ICONS[name]} scale={2} />
);
