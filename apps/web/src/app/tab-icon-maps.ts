/**
 * The icons of the tabs, of 16×16, letter by letter as DESIGN.md has them, «Iconos de pestaña»: with
 * the legend of `apps/web/art`, not with that of `pixel-art.tsx`. Only data and without imports,
 * because the contact sheet loads it in plain Node.
 */
export type TabIconName = 'tab-home' | 'tab-backpack' | 'tab-clan' | 'tab-wall' | 'tab-carodex';

/** Until story 3.4 copies the maps. */
const BLANK: readonly string[] = Array.from({ length: 16 }, () => '.'.repeat(16));

/** In the order of the tab bar. */
export const TAB_ICONS: Readonly<Record<TabIconName, readonly string[]>> = {
  'tab-home': BLANK,
  'tab-backpack': BLANK,
  'tab-clan': BLANK,
  'tab-wall': BLANK,
  'tab-carodex': BLANK,
};
