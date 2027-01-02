/** `pnpm art:build`, `pnpm art:check` (`--check`) and `pnpm art:sheet` (`--sheet`). */
import path from 'node:path';
import {
  ArtSourceError,
  checkArt,
  loadSources,
  problemLine,
  scaleIcon,
  writeArt,
  writeContactSheet,
} from './art/index.ts';

const WEB = path.resolve(import.meta.dirname, '..');

const fail = (lines: readonly string[]) => {
  for (const line of lines) console.error(line);
  process.exitCode = 1;
};

/** Prints the files that it wrote, by their path from the root of the repository. */
const write = (files: () => readonly string[]) => {
  try {
    for (const file of files()) console.log(file);
  } catch (error) {
    if (!(error instanceof ArtSourceError)) throw error;
    fail(error.problems.map(problemLine));
  }
};

const [mode] = process.argv.slice(2);
if (mode === undefined) write(() => writeArt(WEB).map((file) => `apps/web/${file}`));
else if (mode === '--check') {
  const problems = checkArt(WEB);
  if (problems.length) fail(problems);
} else if (mode === '--sheet') {
  // Loaded only here: the other two work without `src/app`.
  const { TAB_ICONS } = await import('../src/app/tab-icon-maps.ts');
  const { GIFT_DOT, ITEM_ICONS, UNKNOWN_ITEM } = await import('../src/app/item-icon-maps.ts');
  const { FRIENDSHIP_HEARTS, RARITY_STARS } = await import('../src/app/rarity-icon-maps.ts');
  const {
    DATE_ICON,
    EMOTE_ICON,
    EMOTE_ICONS,
    FRIENDSHIP_EGG,
    GIFT_ICON,
    HEART_EMPTY,
    HEART_FULL,
    HELP_ICONS,
    MOON,
    WALL_ICONS,
  } = await import('../src/app/visit-icon-maps.ts');
  const { WARNING } = await import('../src/app/notice-icon-maps.ts');
  const { INSTALL_ADD, INSTALL_SHARE } = await import('../src/app/install-icon-maps.ts');
  const { BADGE_EGG, BADGE_REST, BADGE_SAD, BADGE_SICK, BADGE_SLEEP } = await import(
    '../src/app/provisional-art.ts'
  );
  const badges = [BADGE_SAD, BADGE_SICK, BADGE_SLEEP, BADGE_REST, BADGE_EGG];
  const items = [
    ...Object.values(ITEM_ICONS),
    UNKNOWN_ITEM,
    GIFT_DOT,
    ...Object.values(RARITY_STARS),
    FRIENDSHIP_HEARTS,
  ];
  const visit = [
    ...Object.values(HELP_ICONS),
    GIFT_ICON,
    EMOTE_ICON,
    MOON,
    ...Object.values(EMOTE_ICONS),
    HEART_FULL,
    HEART_EMPTY,
    DATE_ICON,
    FRIENDSHIP_EGG,
  ];
  const icons = [...Object.values(TAB_ICONS), ...badges];
  write(() => {
    // The icon of the app at one pixel for each of its own, so that it is seen on its coral.
    const appIcon = scaleIcon(loadSources(path.join(WEB, 'art')).icon, 1, 32);
    const install = [appIcon, INSTALL_SHARE, INSTALL_ADD, WARNING];
    return writeContactSheet(WEB, icons, items, visit, Object.values(WALL_ICONS), install);
  });
} else fail([`Unknown option: ${mode}`]);
