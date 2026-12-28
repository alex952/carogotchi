import { fromArtLegend } from './art-legend';
import { PixelArt } from './pixel-art';
import { TAB_ICONS, type TabIconName } from './tab-icon-maps';

/** Decorative: the word of the tab goes under it. */
export const TabIcon = ({ name }: { readonly name: TabIconName }) => (
  <PixelArt rows={fromArtLegend(TAB_ICONS[name])} scale={2} />
);
