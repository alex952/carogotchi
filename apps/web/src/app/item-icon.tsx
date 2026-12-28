import { fromArtLegend } from './art-legend';
import { GIFT_DOT, ITEM_ICONS, UNKNOWN_ITEM } from './item-icon-maps';
import { PixelArt } from './pixel-art';

interface ItemIconProps {
  readonly itemId: string;
  /** 3 in the backpack and in the sheet of an item; 2 beside a name in a row. */
  readonly scale: 2 | 3;
}

/** Decorative: the name of the item is always beside it. */
export const ItemIcon = ({ itemId, scale }: ItemIconProps) => (
  <PixelArt rows={fromArtLegend(ITEM_ICONS[itemId] ?? UNKNOWN_ITEM)} scale={scale} />
);

/** Decorative: the name of the tab says that there is something new. */
export const GiftDot = () => <PixelArt class="news-dot" rows={fromArtLegend(GIFT_DOT)} scale={2} />;
