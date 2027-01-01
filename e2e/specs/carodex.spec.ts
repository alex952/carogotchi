/**
 * Story 5.3: the Carodex shows what a Member and their Family have discovered. Screens and the list of
 * tests in `apps/api/test/CONTRACTS-5.3.md`; steps in `support/carodex.ts`; texts in
 * `support/labels.ts`. The 400 ms and the 3 s are counted on a stopped clock.
 */
import { FRIENDSHIP_HEARTS, RARITY_STARS } from '../../apps/web/src/app/rarity-icon-maps';
import {
  announced,
  baby as babyDrawing,
  failure,
  HATCH,
  hatchAs,
  hatchButton,
  hold,
  home,
  isForScreenReadersOnly,
  LIST,
  openNaming,
  petName,
  readyButton,
  retry,
  said,
} from '../support/adoption';
import {
  alterNext,
  backpack,
  backpackTab,
  carodexTab,
  clanTab,
  countMessages,
  DROPS,
  drawingOf,
  expectApart,
  expectBar,
  expectNoBar,
  expectThreeSeconds,
  homeTab,
  itemOf,
  listenFor,
  marksOf,
  newsTab,
  openBackpack,
  stopTheClock,
  tabBar,
  tabsReady,
  untilSaid,
  wallTab,
  watchFor,
  wonText,
} from '../support/backpack';
import { careKey, scene, tokenColour } from '../support/care';
import {
  anySheet,
  atCarodex,
  breakStreak,
  card,
  cardAt,
  cards,
  carodex,
  closeSheet,
  coloursOf,
  counter,
  drawing,
  drawingIn,
  enter,
  everyWord,
  expectCards,
  expectRarity,
  expectSegment,
  FAMILY,
  facesIn,
  GIL,
  gridOf,
  hatchedOf,
  hatchKnown,
  hatchNew,
  MINE,
  main,
  membersWithIt,
  NOA,
  nameOfCard,
  newSpeciesScreen,
  OF_FAMILY,
  ORDER,
  okay,
  oneThatIs,
  openCarodex,
  openFamily,
  openSheet,
  PIN,
  panel,
  panelOf,
  READY_MS,
  reading,
  type Species,
  seeInCarodex,
  segment,
  segments,
  setAvatar,
  setWaitingSpecies,
  sheet,
  signsOf,
  speciesAt,
  TOTAL,
  touchSegment,
  warmUp,
  watchNewSpecies,
  wordOf,
} from '../support/carodex';
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import {
  adult,
  alt,
  baby,
  bringIntoView,
  choose,
  drawnBadge,
  egg,
  pageHeight,
  petButton,
  resting,
  shown,
  touchesInVain,
  touchTwice,
} from '../support/collection';
import {
  addFamily,
  addMembers,
  givePet,
  givePets,
  giveStreak,
  localSql,
  type PetSeed,
  removeFamily,
  retireProfile,
  takePetAway,
} from '../support/database';
import { prizeReady, seeEgg } from '../support/eggs';
import { backButton, button, profile, redeemCode, signOut, tabTo, typePin } from '../support/entry';
import { expectOfflineBand, offlineBand } from '../support/entry-notices';
import {
  expectFocusOn,
  expectStill,
  expectUncut,
  headingOne,
  meButton,
  openMe,
  scrollDown,
  scrollTop,
  sidewaysScroll,
} from '../support/families';
import { LABELS } from '../support/labels';
import { builtOutput } from '../support/local-server';
import { comeBackToTheApp, expectInSight, expectNumericFigures } from '../support/pin-session';
import { animationName, sprite } from '../support/scene';
import { answerOf, expectRoom, holdOne } from '../support/scene-states';
import { expect, type Locator, type Page, test } from '../support/test';
import {
  closeSessionsOf,
  expectFocusKept,
  expectNothingBehind,
  gilEnters,
  readsOf,
  untilThere,
} from '../support/use-items';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

test.beforeEach(async ({ request, baseURL }) => {
  // Starts the Clan on an empty database.
  await freshClanAdmin(request, baseURL as string);
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [NOA, GIL], PIN);
});
test.afterEach(() => removeFamily(FAMILY.name));

const [BROTE, MUSGO, NUBE] = ['Brote', 'Musgo', 'Nube'];
const [COMMON, RARE, VERY_RARE, FRIENDLY] = [
  oneThatIs('common'),
  oneThatIs('rare'),
  oneThatIs('very_rare'),
  oneThatIs('friendship'),
];
/** Common too: nothing tells it from the first one but its place, its name and its drawing. */
const ANOTHER = speciesAt(1);

const of = (one: Species, pet: PetSeed): PetSeed => ({ ...pet, speciesId: one.id });
/** An egg of that Species that is about to hatch. */
const ready = (one: Species, seed: PetSeed = {}): PetSeed => of(one, { ...egg(5), ...seed });

const SIZES = [
  [360, 740],
  [320, 480],
  [1280, 800],
] as const;

const boxOf = async (target: Locator) => {
  const box = await target.boundingBox();
  if (!box) throw new Error('it is not on screen');
  return box;
};

test('una racha concede un Huevo, eclosiona y su Especie aparece en el Carodex y en la vista de Familia', {
  // E05-REQ-76, E05-REQ-71, E05-REQ-64, E05-REQ-68.
  tag: '@ci',
}, async ({ page }) => {
  givePet(NOA, of(COMMON, adult(BROTE)));
  giveStreak(NOA, 2);
  await atCarodex(page);
  await expect(counter(page, 1)).toBeVisible();
  await expectCards(page, [COMMON]);
  await homeTab(page).click();

  await careKey(page, 'clean').click();
  await prizeReady(page);
  setWaitingSpecies(NOA, RARE.id);
  await seeEgg(page).click();
  await expect(shown(page, LABELS.eggAlt(0))).toBeVisible();
  await expect(sprite(scene(page))).toHaveAttribute('data-species', RARE.id);
  warmUp(NOA);
  await comeBackToTheApp(page);
  await expect(hatchButton(page)).toBeVisible();
  await hatchNew(page, NUBE);

  await expect(newSpeciesScreen(page).getByText(RARE.name, { exact: true })).toBeVisible();
  expect(hatchedOf(NOA, RARE.id)).toBe(1);
  await seeInCarodex(page).click();

  await expectBar(page, 'Carodex');
  await expectSegment(page, LABELS.mine);
  await expect(counter(page, 2)).toBeVisible();
  await expectCards(page, [COMMON, RARE]);
  await expect(card(page, RARE)).toBeFocused();
  await expect(panel(page).getByText(LABELS.daysInARow(3), { exact: true })).toBeVisible();
  await expect(panel(page).getByText(LABELS.nextEggAt(7), { exact: true })).toBeVisible();
  // The segments take no touch as it opens (D-E05-66).
  await page.waitForTimeout(READY_MS + 100);
  await openFamily(page);
  await expect(counter(page, 2)).toBeVisible();
  await expect(card(page, RARE).locator('.avatar')).toHaveCount(1);
  await expect(card(page, RARE)).toHaveAccessibleDescription(LABELS.whoHasIt(NOA));
});

test.describe('«Mío»', () => {
  test('E05-REQ-64, E05-REQ-65, E05-REQ-66, E05-REQ-67, E05-REQ-72: with 1 of 8, the eight cards in order, the counter and the streak', async ({
    page,
  }) => {
    givePet(NOA, of(VERY_RARE, adult(BROTE)));
    givePet(GIL, of(COMMON, adult(MUSGO)));
    giveStreak(NOA, 2);

    await atCarodex(page);

    await expectBar(page, 'Carodex');
    await expect(main(page)).toBeFocused();
    await expect(meButton(page)).toBeVisible();
    await expect(page.locator('.device-frame'), 'it has no red frame').toHaveCount(0);
    await expectSegment(page, LABELS.mine);
    await expect(counter(page, 1)).toBeVisible();
    await expect(panel(page).getByText(LABELS.daysInARow(2), { exact: true })).toBeVisible();
    await expect(panel(page).getByText(LABELS.nextEggAt(3), { exact: true })).toBeVisible();
    expect(TOTAL).toBe(8);
    await expect(panel(page).getByRole('list')).toHaveCount(1);
    await expectCards(page, [VERY_RARE]);
    for (const [place, one] of ORDER.entries()) {
      const its = cardAt(page, place);
      await expectRarity(its, one);
      const image = drawing(its);
      await expect(image).toHaveCount(1);
      await expect(image).toHaveAttribute('data-species', one.id);
      await expect(image).toHaveAttribute('data-stage', 'baby');
      await expect(image).toHaveAttribute('data-animation', 'idle');
      expect(await image.boundingBox(), 'it is painted ×3').toMatchObject({
        width: 96,
        height: 96,
      });
      expect(await animationName(image), 'its first frame, still').toBe('none');
      await expect(its.locator('.avatar')).toHaveCount(0);
      if (one === VERY_RARE) {
        await expect(image).toContainClass(`sheet-${one.id}-baby`);
        await expect(image).not.toContainClass(`sheet-${one.id}-baby-silhouette`);
        await expect(its.getByText(one.name, { exact: true })).toBeVisible();
        await expect(its.getByText(LABELS.unknownSpecies, { exact: true })).toHaveCount(0);
        await expect(its).toHaveAccessibleDescription('');
        continue;
      }
      await expect(image).toContainClass(`sheet-${one.id}-baby-silhouette`);
      await expect(its.getByText(LABELS.unknownSpecies, { exact: true })).toBeVisible();
      const friendly = one.origin === 'friendship';
      await expect(its.getByText(LABELS.bornOfFriendship, { exact: true })).toHaveCount(
        friendly ? 1 : 0,
      );
      await expect(its).toHaveAccessibleDescription(friendly ? LABELS.bornOfFriendship : '');
    }
    const words = await everyWord(page);
    expect(words).toContain(VERY_RARE.name);
    for (const { name } of ORDER.filter((one) => one !== VERY_RARE)) {
      expect(words, 'what is to be discovered is not named').not.toContain(name);
    }
    expect(words, 'nor is anybody else').not.toContain(GIL);
    await expectNumericFigures(page);
  });

  test('E05-REQ-66: the stars and the hearts are drawn as on the contact sheet, and are not the same', async ({
    page,
  }) => {
    givePets(NOA, [of(COMMON, adult(BROTE)), of(FRIENDLY, resting(MUSGO))]);
    await atCarodex(page);

    const signs = async (one: Species) =>
      Promise.all(
        (await signsOf(card(page, one)).locator('svg').all()).map((svg) => drawingOf(svg, 16)),
      );

    expect(await signs(COMMON)).toEqual([RARITY_STARS.common]);
    expect(await signs(RARE)).toEqual([RARITY_STARS.rare, RARITY_STARS.rare]);
    expect(await signs(VERY_RARE)).toEqual(Array(3).fill(RARITY_STARS.very_rare));
    expect(await signs(FRIENDLY)).toEqual([FRIENDSHIP_HEARTS]);
  });

  test('E05-REQ-65: the egg goes before «Huevo nuevo a los 3», and nothing but words says the streak', async ({
    page,
  }) => {
    givePet(NOA, adult(BROTE));
    giveStreak(NOA, 2);
    await atCarodex(page);
    const next = panel(page).getByText(LABELS.nextEggAt(3), { exact: true });
    const days = panel(page).getByText(LABELS.daysInARow(2), { exact: true });

    const badge = panel(page).locator('svg').first();
    expect(await drawingOf(badge, 16)).toEqual(drawnBadge('badge-egg'));
    const [icon, line, over] = [await boxOf(badge), await boxOf(next), await boxOf(days)];
    expect(icon).toMatchObject({ width: 16, height: 16 });
    expect(icon.x).toBeLessThan(line.x + line.width / 2);
    expect(icon.y + icon.height / 2).toBeGreaterThan(line.y);
    expect(icon.y + icon.height / 2).toBeLessThan(line.y + line.height);
    expect(over.y + over.height).toBeLessThanOrEqual(line.y + 1);
    await expect(panel(page).getByRole('meter')).toHaveCount(0);
    await expect(panel(page).getByRole('progressbar')).toHaveCount(0);
  });

  for (const [what, before] of [
    ['a new Member', 0],
    ['a broken streak', 5],
  ] as const) {
    test(`E05-REQ-65: ${what} reads «Días seguidos: 0», without red and without more`, async ({
      page,
    }) => {
      if (before) {
        givePet(NOA, { warmth: 1 });
        giveStreak(NOA, before);
        breakStreak(NOA);
      }
      await atCarodex(page);

      await expect(counter(page, 0)).toBeVisible();
      await expectCards(page, []);
      const next = before ? 7 : 3;
      const lines = [LABELS.daysInARow(0), LABELS.nextEggAt(next)];
      const ink = await tokenColour(page, 'ink');
      for (const text of lines) {
        const line = panel(page).getByText(text, { exact: true });
        await expect(line).toBeVisible();
        await expect(line).toHaveCSS('color', ink);
      }
      const used = await coloursOf(panel(page));
      for (const red of ['brick', 'coral']) {
        expect(used, red).not.toContain(await tokenColour(page, red));
      }
      const words = (await panel(page).textContent()) ?? '';
      expect(words.match(/\d+/g), 'no other figure').toEqual(['0', '8', '0', String(next)]);
      expect(words).not.toMatch(/racha|perd|rota|ayer/i);
      await expect(retry(page)).toHaveCount(0);
      await expect(page.getByText(LABELS.nobodyBorn)).toHaveCount(0);
    });
  }

  test('E05-REQ-67, E05-REQ-55: an egg, at home or waiting, discovers nothing', async ({
    page,
  }) => {
    givePets(NOA, [of(COMMON, adult(BROTE)), of(RARE, egg(3))]);

    await atCarodex(page);

    await expect(counter(page, 1)).toBeVisible();
    await expectCards(page, [COMMON]);
  });
});

test.describe('«Familia»', () => {
  test('E05-REQ-68, E05-REQ-60, E05-REQ-72: who has each one, by name, and its own counter', async ({
    page,
  }) => {
    const ANA = 'Ana 23';
    addMembers(FAMILY.name, [ANA], PIN);
    setAvatar(NOA, 1);
    setAvatar(GIL, 5);
    setAvatar(ANA, 7);
    givePets(NOA, [of(COMMON, adult(BROTE)), of(COMMON, baby(MUSGO)), of(FRIENDLY, resting(NUBE))]);
    givePets(GIL, [of(COMMON, adult('Copo')), of(RARE, resting('Siesta')), of(ANOTHER, egg(2))]);
    givePet(ANA, of(COMMON, adult('Luz')));
    const faces = await atCarodex(page, NOA, [NOA, GIL, ANA]);
    expect(new Set(Object.values(faces)).size, 'control: three faces').toBe(3);
    await expect(counter(page, 2)).toBeVisible();

    await openFamily(page);

    await expectSegment(page, LABELS.ofFamily);
    await expect(counter(page, 3)).toBeVisible();
    await expectCards(page, [COMMON, RARE, FRIENDLY]);
    for (const [one, who] of [
      [COMMON, [ANA, GIL, NOA]],
      [RARE, [GIL]],
      [FRIENDLY, [NOA]],
    ] as const) {
      const its = card(page, one);
      expect(await facesIn(its), one.name).toEqual(who.map((name) => faces[name]));
      for (const avatar of await its.locator('.avatar').all()) {
        expect(await avatar.boundingBox()).toMatchObject({ width: 24, height: 24 });
        expect(await avatar.ariaSnapshot(), 'it is not heard').toBe('');
      }
      await expect(its).toHaveAccessibleDescription(LABELS.whoHasIt(...who));
      await expect(its.getByText(LABELS.bornOfFriendship)).toHaveCount(0);
      await expectRarity(its, one);
      await expect(drawing(its)).not.toContainClass(`sheet-${one.id}-baby-silhouette`);
    }
    const nobody = card(page, ANOTHER);
    await expect(nobody.locator('.avatar')).toHaveCount(0);
    await expect(nobody).toHaveAccessibleDescription('');
    await expect(drawing(nobody)).toContainClass(`sheet-${ANOTHER.id}-baby-silhouette`);
    const words = await everyWord(page);
    for (const secret of [BROTE, 'Copo', 'Siesta', NUBE, ANOTHER.name, LABELS.resting]) {
      expect(words, secret).not.toContain(secret);
    }
    expect(words).not.toMatch(/Días seguidos|Huevo nuevo/);
    await expect(page.getByText(LABELS.nobodyBorn)).toHaveCount(0);
    await expectNumericFigures(page);

    // Back in «Mío», nothing of it is left.
    await touchSegment(page, LABELS.mine);
    await expect(counter(page, 2)).toBeVisible();
    await expectCards(page, [COMMON, FRIENDLY]);
    await expect(cards(page).locator('.avatar')).toHaveCount(0);
    for (const its of await cards(page).all()) {
      await expect(its).not.toHaveAccessibleDescription(/La tiene/);
    }
  });

  test('E05-REQ-68: with two, «La tienen … y …»', async ({ page }) => {
    givePet(NOA, of(COMMON, adult(BROTE)));
    givePet(GIL, of(COMMON, adult(MUSGO)));
    await atCarodex(page);
    await openFamily(page);

    await expect(card(page, COMMON)).toHaveAccessibleDescription(`La tienen ${GIL} y ${NOA}`);
  });

  test('E05-REQ-68 (D-E05-64): four avatars at most, in one line, and «+N» for the others', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    const [ANA, EVA, IAN, LIA] = ['Ana 23', 'Eva 23', 'Ian 23', 'Lia 23'];
    addMembers(FAMILY.name, [ANA, EVA, IAN, LIA], PIN);
    const five = [ANA, EVA, GIL, IAN, LIA];
    five.forEach((who, at) => {
      setAvatar(who, at + 1);
      const first = of(COMMON, adult(BROTE));
      givePets(who, at < 4 ? [first, of(RARE, adult(MUSGO))] : [first]);
    });
    const faces = await atCarodex(page, NOA, five);

    await openFamily(page);

    for (const [one, who, more] of [
      [RARE, five.slice(0, 4), 0],
      [COMMON, five, 1],
    ] as const) {
      const its = card(page, one);
      expect(await facesIn(its), one.name).toEqual(five.slice(0, 4).map((name) => faces[name]));
      const rest = its.getByText(/^\+\d+$/);
      await expect(rest).toHaveCount(more ? 1 : 0);
      if (more) {
        await expect(rest).toHaveText(LABELS.moreAvatars(more));
        expect(await rest.ariaSnapshot(), 'the description says it').toBe('');
      }
      await expect(its).toHaveAccessibleName(nameOfCard(one, true));
      await expect(its).toHaveAccessibleDescription(
        more ? LABELS.howManyHaveIt(...who) : LABELS.whoHasIt(...who),
      );
    }
    // Nobody is missing from its sheet.
    await openSheet(page, COMMON);
    await expect(membersWithIt(page, COMMON).getByRole('listitem')).toHaveText(five);
  });

  test('E05-REQ-68: with nobody born, it says so under the counter', async ({ page }) => {
    givePet(GIL, egg(2));
    await atCarodex(page);
    await expect(page.getByText(LABELS.nobodyBorn)).toHaveCount(0);

    await openFamily(page);

    await expectCards(page, []);
    const line = panel(page).getByText(LABELS.nobodyBorn, { exact: true });
    await expect(line).toBeVisible();
    const [above, below] = [await boxOf(counter(page, 0)), await boxOf(line)];
    expect(above.y + above.height).toBeLessThanOrEqual(below.y + 1);
    expect(below.y).toBeLessThan((await boxOf(cardAt(page, 0))).y);
  });

  test('E05-REQ-74, E05-REQ-60: a Member who is retired goes, with what only they had', async ({
    page,
  }) => {
    givePet(NOA, of(COMMON, adult(BROTE)));
    givePets(GIL, [of(COMMON, adult(MUSGO)), of(RARE, adult(NUBE))]);
    await atCarodex(page);
    await openFamily(page);
    await expect(counter(page, 2)).toBeVisible();
    retireProfile(GIL);

    await touchSegment(page, LABELS.mine);
    await openFamily(page);

    await expect(counter(page, 1)).toBeVisible();
    await expectCards(page, [COMMON]);
    await expect(card(page, COMMON)).toHaveAccessibleDescription(LABELS.whoHasIt(NOA));
    expect(await everyWord(page)).not.toContain(GIL);
  });

  test('E05-REQ-61, E05-REQ-60: nothing of another Family is asked for or shown', async ({
    page,
  }) => {
    const NEXT_DOOR = { name: 'Olivo Veinticuatro', code: '2424CARD24' };
    addFamily(NEXT_DOOR.name, NEXT_DOOR.code);
    addMembers(NEXT_DOOR.name, ['Ivo 24'], PIN);
    try {
      givePets('Ivo 24', [of(RARE, adult(MUSGO)), of(VERY_RARE, resting(NUBE))]);
      givePet(NOA, of(COMMON, adult(BROTE)));
      const asked: string[] = [];
      page.on('request', (request) => {
        const { pathname, search } = new URL(request.url());
        if (/carodex/.test(pathname) && pathname.startsWith('/api/')) asked.push(pathname + search);
      });
      await atCarodex(page);
      await openFamily(page);

      await expect(counter(page, 1)).toBeVisible();
      await expectCards(page, [COMMON]);
      expect(await everyWord(page)).not.toContain('Ivo');
      expect(new Set(asked)).toEqual(new Set([MINE, OF_FAMILY]));
    } finally {
      removeFamily(NEXT_DOOR.name);
    }
  });
});

test.describe('the sheet of a Species', () => {
  /** The three drawings, in order, still and named, each with its word under it. */
  async function expectThree(page: Page, one: Species) {
    const its = sheet(page, one);
    let left = 0;
    await expect(its.getByRole('img')).toHaveCount(3);
    for (const [name, stage] of [
      [LABELS.egg, 'egg'],
      [LABELS.baby, 'baby'],
      [LABELS.adult, 'adult'],
    ] as const) {
      const image = drawingIn(its, name);
      await expect(image).toBeVisible();
      const painted = image.getByTestId('pet-sprite').or(image.and(page.getByTestId('pet-sprite')));
      await expect(painted).toHaveAttribute('data-species', one.id);
      await expect(painted).toHaveAttribute('data-stage', stage);
      expect(await animationName(painted)).toBe('none');
      const word = its.getByText(name, { exact: true }).filter({ visible: true });
      await expect(word).toHaveCount(1);
      const [above, below] = [await boxOf(painted), await boxOf(word)];
      expect(above.x).toBeGreaterThan(left);
      expect(above.y + above.height).toBeLessThanOrEqual(below.y + 1);
      left = above.x + above.width - 1;
    }
  }

  test('E05-REQ-69: in «Mío», the three stages, the rarity and how many, with those that rest and without eggs', async ({
    page,
  }) => {
    givePets(NOA, [
      of(RARE, adult(BROTE)),
      of(RARE, resting(MUSGO)),
      of(RARE, resting(NUBE)),
      of(RARE, egg(1)),
      of(FRIENDLY, resting('Copo')),
    ]);
    givePet(GIL, of(RARE, adult('Luz')));
    await atCarodex(page);

    const its = await openSheet(page, RARE);

    await expect(its.getByRole('heading', { name: RARE.name, exact: true })).toBeVisible();
    await expect(closeSheet(page, RARE)).toBeFocused();
    await expectThree(page, RARE);
    await expectRarity(its, RARE);
    await expect(its.getByText(LABELS.youHave(3), { exact: true })).toBeVisible();
    await expect(its.getByRole('button')).toHaveCount(1);
    await expect(its.getByText(LABELS.membersWithIt)).toHaveCount(0);
    await expect(its.getByText(LABELS.notDiscovered)).toHaveCount(0);
    expect(await its.textContent()).not.toContain(GIL);
    await closeSheet(page, RARE).click();
    await expect(its).toHaveCount(0);

    await openSheet(page, FRIENDLY);
    await expectRarity(sheet(page, FRIENDLY), FRIENDLY);
    await expect(sheet(page, FRIENDLY).getByText(LABELS.youHave(1), { exact: true })).toBeVisible();
  });

  test('E05-REQ-69: in «Familia», with it: how many of mine, and who has it', async ({ page }) => {
    setAvatar(GIL, 5);
    givePets(NOA, [of(COMMON, adult(BROTE)), of(COMMON, resting(MUSGO))]);
    givePets(GIL, [of(COMMON, adult('Copo')), of(COMMON, adult('Luz')), of(COMMON, baby('Sol'))]);
    const faces = await atCarodex(page, NOA, [NOA, GIL]);
    await openFamily(page);

    const its = await openSheet(page, COMMON);

    await expectThree(page, COMMON);
    await expectRarity(its, COMMON);
    await expect(its.getByText(LABELS.youHave(2), { exact: true })).toBeVisible();
    await expect(its.getByText(LABELS.notDiscovered)).toHaveCount(0);
    await expect(
      its.getByRole('heading', { name: LABELS.membersWithIt, exact: true }),
    ).toBeVisible();
    const rows = membersWithIt(page, COMMON).getByRole('listitem');
    await expect(rows).toHaveText([GIL, NOA]);
    expect(await facesIn(membersWithIt(page, COMMON))).toEqual([faces[GIL], faces[NOA]]);
    await expect(its.getByRole('button')).toHaveCount(1);
    expect(await its.textContent(), 'how many Gil has is not said').not.toMatch(
      /Tienes 3|[×x(] ?3/,
    );
  });

  test('E05-REQ-69: in «Mío» it does not say who has it, though «Familia» has been read', async ({
    page,
  }) => {
    givePet(NOA, of(COMMON, adult(BROTE)));
    givePet(GIL, of(COMMON, adult(MUSGO)));
    await atCarodex(page);
    await openFamily(page);
    await touchSegment(page, LABELS.mine);

    const its = await openSheet(page, COMMON);

    await expect(its.getByText(LABELS.youHave(1), { exact: true })).toBeVisible();
    await expect(its.getByText(LABELS.membersWithIt)).toHaveCount(0);
    await expect(its.getByText(GIL)).toHaveCount(0);
  });

  test('E05-REQ-69: in «Familia», without it: «Aún no la has descubierto», and who has it', async ({
    page,
  }) => {
    givePet(NOA, of(COMMON, adult(BROTE)));
    givePet(GIL, of(RARE, resting(MUSGO)));
    await atCarodex(page);
    await openFamily(page);

    const its = await openSheet(page, RARE);

    await expectThree(page, RARE);
    await expect(its.getByText(LABELS.notDiscovered, { exact: true })).toBeVisible();
    await expect(its.getByText(/^Tienes/)).toHaveCount(0);
    await expect(membersWithIt(page, RARE).getByRole('listitem')).toHaveText([GIL]);
  });

  test('E05-REQ-69 (D-E05-60): in «Familia», no «Tienes {n}» until «Mío» has been read', async ({
    page,
  }) => {
    givePets(NOA, [of(COMMON, adult(BROTE)), of(COMMON, resting(MUSGO))]);
    givePet(GIL, of(RARE, adult(NUBE)));
    await enter(page);
    const release = await hold(page, MINE);
    const ever = await watchFor(page, ['Tienes']);
    await carodexTab(page).click();
    await openFamily(page);

    const its = await openSheet(page, COMMON);
    await expect(membersWithIt(page, COMMON)).toBeVisible();
    await expect(its.getByText(LABELS.notDiscovered)).toHaveCount(0);
    await page.waitForTimeout(300);
    expect(await ever()).toEqual([]);
    await closeSheet(page, COMMON).click();
    // Whether the Member has it, «Familia» does say.
    await openSheet(page, RARE);
    await expect(sheet(page, RARE).getByText(LABELS.notDiscovered, { exact: true })).toBeVisible();
    await closeSheet(page, RARE).click();
    expect(await ever()).toEqual([]);

    await reading(page, MINE, async () => release());
    await openSheet(page, COMMON);
    await expect(its.getByText(LABELS.youHave(2), { exact: true })).toBeVisible();
  });

  for (const [how, leave] of [
    ['«Cerrar»', (page: Page) => closeSheet(page, RARE).click()],
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E05-REQ-69, E05-REQ-72: ${how} closes it, stays in its segment and gives the focus back`, async ({
      page,
    }) => {
      givePet(NOA, of(RARE, adult(BROTE)));
      await atCarodex(page);
      for (const name of [LABELS.mine, LABELS.ofFamily] as const) {
        if (name === LABELS.ofFamily) await openFamily(page);
        await openSheet(page, RARE);
        await expectNothingBehind(sheet(page, RARE));

        await leave(page);

        await expect(anySheet(page)).toHaveCount(0);
        await expectSegment(page, name);
        await expectBar(page, 'Carodex');
        await expect(card(page, RARE)).toBeFocused();
      }
    });
  }
});

test.describe('touching one that is to be discovered', () => {
  test('E05-REQ-70: in «Mío» it says so for 3 s, though another has it, and opens nothing', async ({
    page,
  }) => {
    await page.clock.install();
    givePet(NOA, of(COMMON, adult(BROTE)));
    givePet(GIL, of(RARE, adult(MUSGO)));
    await atCarodex(page);
    await stopTheClock(page);

    for (const one of [RARE, FRIENDLY]) {
      await card(page, one).click();
      await untilSaid(page, LABELS.notDiscovered);
      await expect(announced(page, LABELS.notDiscovered)).toBeAttached();
      const told = await listenFor(page, 4000, [LABELS.notDiscovered, LABELS.nobodyHasIt]);
      expect(told.map(({ text }) => text)).toEqual([LABELS.notDiscovered]);
      expectThreeSeconds(told[0]);
      await expect(anySheet(page)).toHaveCount(0);
    }
  });

  test('E05-REQ-70: what was said of a card in one segment goes when the other is shown', async ({
    page,
  }) => {
    givePet(NOA, of(COMMON, adult(BROTE)));
    await atCarodex(page);
    await openFamily(page);
    await touchSegment(page, LABELS.mine);
    await card(page, FRIENDLY).click();
    await expect(said(page, LABELS.notDiscovered)).toBeVisible();

    await touchSegment(page, LABELS.ofFamily);

    // At once, and not when its 3 s are over.
    await expect(page.getByText(LABELS.notDiscovered)).toHaveCount(0, { timeout: 1000 });
  });

  test('E05-REQ-70 (D-E05-36): in «Familia» «Aún no la tiene nadie», and one that another has opens', async ({
    page,
  }) => {
    givePet(GIL, of(RARE, adult(MUSGO)));
    await atCarodex(page);
    await openFamily(page);
    const ever = await watchFor(page, [LABELS.notDiscovered]);

    await card(page, VERY_RARE).click();

    await expect(said(page, LABELS.nobodyHasIt)).toBeVisible();
    await expect(anySheet(page)).toHaveCount(0);
    expect(await ever()).toEqual([]);
    await openSheet(page, RARE);
  });
});

test.describe('«¡Nueva especie!»', () => {
  test('E05-REQ-71: after the birth, the whole window, with the baby, its Species and its rarity', async ({
    page,
  }) => {
    givePets(NOA, [ready(RARE)]);
    await enter(page);
    await openNaming(page);
    await petName(page).fill(NUBE);
    const answered = answerOf(page, '/hatch');
    await readyButton(page).click();
    expect(await (await answered).json()).toMatchObject({ newSpecies: true });
    await expect(sprite(scene(page)), 'the animation goes first').toHaveAttribute(
      'data-animation',
      'hatch',
    );
    await expect(newSpeciesScreen(page)).toHaveCount(0);

    const screen = newSpeciesScreen(page);
    await expect(screen).toBeVisible();
    const title = screen.getByRole('heading', { level: 1, name: LABELS.newSpecies, exact: true });
    await expect(title).toBeVisible();
    await expectNoBar(page);
    await expect(backButton(page)).toHaveCount(0);
    const image = screen.getByRole('img', { name: LABELS.babyAlt(NUBE), exact: true });
    await expect(image).toBeVisible();
    await expect(sprite(screen)).toHaveAttribute('data-species', RARE.id);
    await expect(sprite(screen)).toHaveAttribute('data-stage', 'baby');
    await expect(sprite(screen)).toHaveAttribute('data-animation', 'idle');
    expect(await animationName(sprite(screen)), 'with motion it moves').not.toBe('none');
    await expect(screen.locator('[data-scene="sky-day"]')).toHaveCount(1);
    const name = screen.getByText(RARE.name, { exact: true });
    await expect(name).toBeVisible();
    await expectRarity(screen, RARE);
    await expect(screen.getByRole('button')).toHaveText([LABELS.seeInCarodex, LABELS.okay]);
    await expect(seeInCarodex(page)).toBeFocused();
    let end = 0;
    for (const part of [title, image, name, signsOf(screen), seeInCarodex(page), okay(page)]) {
      const { y, height } = await boxOf(part);
      expect(y, 'from top to bottom').toBeGreaterThanOrEqual(end - 1);
      end = y + height;
    }
    // Touching the drawing does nothing.
    await image.click({ force: true });
    await expect(screen).toBeVisible();
  });

  for (const [how, leave] of [
    ['«¡Vale!»', (page: Page) => okay(page).click()],
    ['back', (page: Page) => page.goBack()],
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
  ] as const) {
    test(`E05-REQ-71: ${how} goes to Casa with the one just born, and forward does not bring it back`, async ({
      page,
    }) => {
      givePets(NOA, [of(COMMON, adult(BROTE)), ready(RARE)]);
      await enter(page);
      await choose(page, LABELS.eggAlt(5));
      await hatchNew(page, NUBE);

      await leave(page);

      await expectBar(page, 'Casa');
      await expect(petButton(page, alt(NUBE, 'está bien', 'cría'))).toBeFocused();
      const ever = await watchNewSpecies(page);
      await page.goForward();
      await page.waitForTimeout(500);
      await expect(babyDrawing(page, NUBE).first()).toBeVisible();
      await expectBar(page, 'Casa');
      expect(await ever()).toBe(false);
    });
  }

  test('E05-REQ-71: a reload goes to Casa, and it does not come back', async ({ page }) => {
    givePets(NOA, [ready(RARE)]);
    await enter(page);
    await hatchNew(page, NUBE);

    await page.reload();

    await expectBar(page, 'Casa');
    await expect(babyDrawing(page, NUBE)).toBeVisible();
    await page.waitForTimeout(500);
    await expect(newSpeciesScreen(page)).toHaveCount(0);
  });

  test('E05-REQ-71: it does not close by itself', async ({ page }) => {
    await page.clock.install();
    givePets(NOA, [ready(RARE)]);
    await enter(page);
    await hatchAs(page, NUBE);
    await expect(newSpeciesScreen(page)).toBeVisible();

    await page.clock.runFor(60_000);

    await expect(newSpeciesScreen(page)).toBeVisible();
  });

  test('E05-REQ-71 (D-E05-35, D-E05-59): «Ver en el Carodex» shows its card in view with the focus, and back goes to Casa', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    // The last one of the content: its card is not in view when the Carodex opens.
    const last = speciesAt(TOTAL - 1);
    givePets(NOA, [of(COMMON, adult(BROTE)), ready(last)]);
    await enter(page);
    await choose(page, LABELS.eggAlt(5));
    await hatchNew(page, NUBE);

    await seeInCarodex(page).click();

    await expectBar(page, 'Carodex');
    await expectSegment(page, LABELS.mine);
    await expect(counter(page, 2)).toBeAttached();
    await expectCards(page, [COMMON, last]);
    await expect(card(page, last)).toBeFocused();
    await expectInSight(card(page, last));
    await page.goBack();
    await expectBar(page, 'Casa');
    await expect(shown(page, alt(NUBE, 'está bien', 'cría'))).toBeVisible();
    await expect(newSpeciesScreen(page)).toHaveCount(0);
  });

  test('E05-REQ-71 (D-E05-72): the card shows its focus also after a touch, until the focus moves', async ({
    page,
  }) => {
    const ringOf = (one: Species) =>
      card(page, one).evaluate((element) => {
        const { outlineStyle, outlineWidth, outlineColor, outlineOffset } =
          getComputedStyle(element);
        return outlineStyle === 'none'
          ? 'none'
          : [outlineStyle, outlineWidth, outlineColor, outlineOffset].join(' ');
      });
    givePets(NOA, [of(COMMON, adult(BROTE)), ready(RARE)]);
    await enter(page);
    await choose(page, LABELS.eggAlt(5));
    await hatchNew(page, NUBE);

    await seeInCarodex(page).click();

    await expect(card(page, RARE)).toBeFocused();
    const shown = await ringOf(RARE);
    expect(shown).not.toBe('none');
    expect(await ringOf(COMMON)).toBe('none');

    // It opens the sheet of another one, and closes it.
    await page.waitForTimeout(READY_MS + 100);
    await card(page, COMMON).click();
    await closeSheet(page, COMMON).click();
    await expect(card(page, COMMON)).toBeFocused();
    expect(await ringOf(RARE)).toBe('none');
    expect(await ringOf(COMMON), 'a touch shows none, as before').toBe('none');

    // The same ring as with the keyboard.
    await tabTo(page, card(page, RARE));
    expect(await ringOf(RARE)).toBe(shown);
  });

  test('E05-REQ-71 (PINNED): the card takes the focus after the read, unless the person has moved it', async ({
    page,
  }) => {
    for (const moves of [false, true]) {
      givePets(NOA, [ready(RARE)]);
      if (moves) await page.reload();
      else await enter(page);
      await expect(hatchButton(page)).toBeVisible();
      await hatchNew(page, NUBE);
      const held = await holdOne(page, MINE);
      await seeInCarodex(page).click();
      await held.reached;
      await expect(carodex(page)).toBeVisible();
      if (moves) await meButton(page).focus();

      held.release();

      await expectCards(page, [RARE]);
      await page.waitForTimeout(300);
      await expect(moves ? meButton(page) : card(page, RARE)).toBeFocused();
    }
  });

  test('E05-REQ-71, E05-REQ-56: the second one of a Species goes straight to Casa', async ({
    page,
  }) => {
    givePets(NOA, [of(RARE, resting(BROTE)), ready(RARE)]);
    await enter(page);
    const ever = await watchNewSpecies(page);
    const answered = answerOf(page, '/hatch');

    await hatchAs(page, NUBE);

    expect(await (await answered).json()).toMatchObject({ newSpecies: false });
    await expectBar(page, 'Casa');
    await expect(babyDrawing(page, NUBE)).toBeVisible();
    await expect(said(page, LABELS.hello(NUBE))).toBeVisible();
    expect(await ever()).toBe(false);
  });

  for (const [what, change] of [
    [
      'an answer without `newSpecies`',
      ({ newSpecies: _, ...body }: Record<string, unknown>) => body,
    ],
    [
      'a Species that this web does not know',
      (body: Record<string, unknown>) => ({
        ...body,
        carogotchi: { ...(body.carogotchi as object), speciesId: 'del-futuro' },
      }),
    ],
  ] as const) {
    test(`E05-REQ-71 (D-E05-62): ${what} goes straight to Casa`, async ({ page }) => {
      givePets(NOA, [ready(RARE)]);
      await enter(page);
      const ever = await watchNewSpecies(page);
      await alterNext(page, HATCH, change);

      await hatchAs(page, NUBE);

      await expectBar(page, 'Casa');
      await expect(babyDrawing(page, NUBE)).toBeVisible();
      expect(await ever()).toBe(false);
    });
  }

  test('E05-REQ-71 (D-E05-62): one of a Species that has been retired goes straight to Casa, though the API says that it is new', async ({
    page,
  }) => {
    test.skip(builtOutput, 'the content of a build cannot be changed');
    // No published Species is retired, so the page is served one that is. The answer is the real one.
    let changed = 0;
    await page.route(new RegExp(`/species/${RARE.id}\\.json`), async (route) => {
      const response = await route.fetch();
      const module = await response.text();
      const retired = module.replace(/(retired"?\s*[:=]\s*)false/g, '$1true');
      if (retired !== module) changed += 1;
      await route.fulfill({ response, body: retired });
    });
    givePets(NOA, [ready(RARE)]);
    await enter(page);
    expect(changed, 'control: the page has it retired').toBe(1);
    const ever = await watchNewSpecies(page);
    const answered = answerOf(page, '/hatch');

    await hatchAs(page, NUBE);

    expect(await (await answered).json()).toMatchObject({
      newSpecies: true,
      carogotchi: { speciesId: RARE.id },
    });
    await expectBar(page, 'Casa');
    await expect(babyDrawing(page, NUBE)).toBeVisible();
    await expect(said(page, LABELS.hello(NUBE))).toBeVisible();
    expect(await ever()).toBe(false);
  });

  test('E05-REQ-71: with less motion, after its still image, with the first frame of the baby', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    givePets(NOA, [ready(RARE)]);
    await enter(page);

    await hatchNew(page, NUBE);

    await expect(sprite(newSpeciesScreen(page))).toHaveAttribute('data-animation', 'idle');
    expect(await animationName(sprite(newSpeciesScreen(page)))).toBe('none');
    await expectStill(page);
  });

  test('E05-REQ-71: without a connection its two buttons work', async ({ page }) => {
    givePets(NOA, [of(COMMON, adult(BROTE)), ready(RARE)]);
    await atCarodex(page);
    await homeTab(page).click();
    await choose(page, LABELS.eggAlt(5));
    await hatchNew(page, NUBE);
    await page.context().setOffline(true);
    await expectOfflineBand(page);

    await seeInCarodex(page).click();

    await expect(carodex(page)).toBeVisible();
    // What had been read is of before the birth.
    await expect(cards(page)).toHaveCount(TOTAL);
    await expect(card(page, RARE)).toBeFocused();
  });
});

test.describe('what is said after it (D-E05-58)', () => {
  const [BIRTH] = (DROPS.hatch ?? []).map(({ itemId }) => itemOf(itemId));
  if (!BIRTH) throw new Error('hatching gives an item');
  const TEXTS = [LABELS.hello(NUBE), wonText(BIRTH)];

  for (const [where, leave, there] of [
    ['Casa', okay, (page: Page) => shown(page, LABELS.babyAlt(NUBE))],
    ['the Carodex', seeInCarodex, carodex],
  ] as const) {
    test(`E05-REQ-71: in ${where}, the greeting and then the item, 3 s each, and nothing before`, async ({
      page,
    }) => {
      await page.clock.install();
      givePets(NOA, [ready(RARE, { canWin: true })]);
      await enter(page);
      const ever = await watchFor(page, TEXTS);
      await hatchAs(page, NUBE);
      await expect(newSpeciesScreen(page)).toBeVisible();
      await page.clock.runFor(5000);
      expect(await ever(), 'it waits').toEqual([]);
      await stopTheClock(page);

      await leave(page).click();

      await untilThere(page, there(page));
      await untilSaid(page, LABELS.hello(NUBE));
      const told = await listenFor(page, 8000, TEXTS);
      expect(told.map(({ text }) => text)).toEqual(TEXTS);
      told.forEach(expectThreeSeconds);
      await expect(newsTab(page), 'the mark of Mochila is on').toBeVisible();
    });
  }

  test('E05-REQ-71 (D-E04-14): with no item behind it, the greeting stays in Casa and goes from the Carodex after 3 s', async ({
    page,
  }) => {
    await page.clock.install();
    for (const [leave, there, stays] of [
      [okay, scene, true],
      [seeInCarodex, carodex, false],
    ] as const) {
      givePets(NOA, [ready(RARE)]);
      if (stays) await enter(page);
      else await page.reload();
      await hatchNew(page, NUBE);
      await page.clock.runFor(READY_MS + 100);
      await stopTheClock(page);

      await leave(page).click();

      await untilThere(page, there(page));
      await untilSaid(page, LABELS.hello(NUBE));
      await page.clock.runFor(2500);
      await expect(said(page, LABELS.hello(NUBE))).toBeVisible();
      await page.clock.runFor(3500);
      await expect(page.getByText(LABELS.hello(NUBE))).toHaveCount(stays ? 1 : 0);
      await page.clock.resume();
    }
  });

  test('E05-REQ-71: each is said once, also after going from the Carodex to Casa', async ({
    page,
  }) => {
    givePets(NOA, [ready(RARE)]);
    await enter(page);
    await hatchNew(page, NUBE);
    const times = await countMessages(page, LABELS.hello(NUBE));
    await seeInCarodex(page).click();
    await expect(said(page, LABELS.hello(NUBE))).toBeVisible();
    const heard = await times();
    await page.waitForTimeout(3500);

    await homeTab(page).click();
    await expectBar(page, 'Casa');
    await page.waitForTimeout(500);

    await expect(page.getByText(LABELS.hello(NUBE))).toHaveCount(0);
    expect(await times()).toBe(heard);
  });
});

test.describe('touches that come twice (D-E05-58)', () => {
  test('E05-REQ-71: its buttons take no touch in the first 400 ms, and look as always', async ({
    page,
  }) => {
    await page.clock.install();
    givePets(NOA, [ready(RARE)]);
    await enter(page);
    await openNaming(page);
    await petName(page).fill(NUBE);
    await stopTheClock(page);
    await readyButton(page).click();
    await untilThere(page, newSpeciesScreen(page));

    const early = async () => {
      for (const one of [seeInCarodex(page), okay(page)]) {
        await expect(one).toHaveCSS('border-top-style', 'solid');
        await expect(one).not.toHaveCSS('box-shadow', 'none');
      }
      await expect(seeInCarodex(page)).toBeFocused();
      await touchesInVain(page, [
        seeInCarodex(page),
        okay(page),
        newSpeciesScreen(page).getByRole('heading'),
      ]);
      await expect(newSpeciesScreen(page)).toBeVisible();
    };
    await early();
    await page.clock.runFor(200);
    await early();

    await page.clock.runFor(READY_MS);
    await okay(page).click();
    await untilThere(page, scene(page));
    await expect(newSpeciesScreen(page)).toHaveCount(0);
  });

  for (const [how, leave, there] of [
    ['«¡Vale!»', (page: Page) => okay(page).click(), scene],
    ['back', (page: Page) => page.goBack(), scene],
    ['«Ver en el Carodex»', (page: Page) => seeInCarodex(page).click(), carodex],
  ] as const) {
    test(`E05-REQ-71: once ${how} closes it, the bar takes no touch for 400 ms`, async ({
      page,
    }) => {
      await page.clock.install();
      givePets(NOA, [ready(RARE)]);
      await enter(page);
      await hatchNew(page, NUBE);
      await page.clock.runFor(READY_MS + 100);
      await stopTheClock(page);

      await leave(page);
      await untilThere(page, there(page));
      await expect(newSpeciesScreen(page)).toHaveCount(0);
      await tabBar(page).getByRole('button').nth(1).click();
      await page.clock.runFor(50);
      await expect(backpack(page)).toHaveCount(0);

      await page.clock.runFor(READY_MS);
      await tabBar(page).getByRole('button').nth(1).click();
      await untilThere(page, backpack(page));
    });
  }
});

test.describe('touches on the Carodex as it opens (D-E05-66)', () => {
  /** The Carodex from «¡Nueva especie!», with its cards drawn and its clock stopped. */
  async function justOpened(page: Page) {
    await page.clock.install();
    givePets(NOA, [of(COMMON, adult(BROTE)), ready(RARE)]);
    await atCarodex(page);
    await homeTab(page).click();
    await choose(page, LABELS.eggAlt(5));
    await hatchNew(page, NUBE);
    await page.clock.runFor(READY_MS + 100);
    await stopTheClock(page);
    await seeInCarodex(page).click();
    await expect(cards(page)).toHaveCount(TOTAL);
  }

  test('E05-REQ-71: neither its cards nor its segments take one for 400 ms after «Ver en el Carodex»', async ({
    page,
  }) => {
    await justOpened(page);

    await card(page, COMMON).click();
    await card(page, VERY_RARE).click();
    await segment(page, LABELS.ofFamily).click();
    await page.clock.runFor(200);
    await card(page, COMMON).click();
    await segment(page, LABELS.ofFamily).click();
    await page.clock.runFor(50);
    await expect(anySheet(page)).toHaveCount(0);
    await expect(page.getByText(LABELS.notDiscovered)).toHaveCount(0);
    await expectSegment(page, LABELS.mine);

    await page.clock.runFor(READY_MS);
    await card(page, COMMON).click();
    await expect(sheet(page, COMMON)).toBeVisible();
    await page.keyboard.press('Escape');
    await segment(page, LABELS.ofFamily).click();
    await expectSegment(page, LABELS.ofFamily);
  });

  test('E05-REQ-72: the keyboard is not held', async ({ page }) => {
    await justOpened(page);

    await card(page, COMMON).focus();
    await page.keyboard.press('Enter');
    await expect(sheet(page, COMMON)).toBeVisible();
  });

  test('E05-REQ-64: nor is a touch, when it opens from the bar', async ({ page }) => {
    givePet(NOA, of(COMMON, adult(BROTE)));
    await atCarodex(page);
    await homeTab(page).click();
    await expect(home(page)).toBeVisible();
    await page.clock.install();
    await stopTheClock(page);

    await carodexTab(page).click();
    await card(page, COMMON).click();

    await expect(sheet(page, COMMON)).toBeVisible();
  });
});

test('E05-REQ-64 (R433 of story 8.3): scrolled, the second touch of a double one on «Mío» does nothing', async ({
  page,
}) => {
  await page.clock.install();
  givePet(NOA, of(COMMON, adult(BROTE)));
  await atCarodex(page);
  await openFamily(page);
  await stopTheClock(page);
  await scrollDown(page);
  expect(await scrollTop(page), 'control: it scrolls').toBeGreaterThan(100);

  await touchTwice(page, segment(page, LABELS.mine));

  await expectSegment(page, LABELS.mine);
  await expectBar(page, 'Carodex');
  expect(await scrollTop(page), 'control: the page has moved under the finger').toBe(0);
  await expect(segment(page, LABELS.mine)).toBeFocused();
  await page.clock.runFor(READY_MS);
  await meButton(page).click();
  await expect(headingOne(page, LABELS.me)).toBeVisible();
});

test.describe('sheets of sprites that fail', () => {
  test('E05-REQ-73: a card, a silhouette and the sheet use `unknown`, and all the rest is as always', async ({
    page,
  }) => {
    for (const one of [COMMON, RARE]) {
      await page.route(`**/sprites/${one.id}-*.png*`, (route) => route.abort());
    }
    givePet(NOA, of(COMMON, adult(BROTE)));
    await atCarodex(page);

    await expect(drawing(card(page, COMMON))).toContainClass('sheet-unknown-baby');
    await expect(drawing(card(page, RARE))).toHaveClass(/sheet-unknown-baby/);
    await expect(drawing(card(page, VERY_RARE))).toContainClass(
      `sheet-${VERY_RARE.id}-baby-silhouette`,
    );
    await expectCards(page, [COMMON]);
    await expectRarity(card(page, COMMON), COMMON);
    await expect(card(page, COMMON).getByText(COMMON.name, { exact: true })).toBeVisible();

    const its = await openSheet(page, COMMON);

    for (const stage of ['egg', 'baby', 'adult']) {
      await expect(its.locator(`[data-stage="${stage}"]`)).toContainClass(`sheet-unknown-${stage}`);
    }
    await expect(its.getByText(LABELS.youHave(1), { exact: true })).toBeVisible();
    await closeSheet(page, COMMON).click();
    await card(page, RARE).click();
    await expect(said(page, LABELS.notDiscovered)).toBeVisible();
  });
});

const READS = [
  [LABELS.mine, MINE],
  [LABELS.ofFamily, OF_FAMILY],
] as const;

test.describe('reading', () => {
  /** The Carodex with that segment chosen, and nothing said of its read. */
  async function show(page: Page, name: (typeof READS)[number][0]) {
    if (name === LABELS.mine) await carodexTab(page).click();
    else await openCarodex(page).then(() => segment(page, LABELS.ofFamily).click());
    await expect(panelOf(page, name)).toBeVisible();
  }

  for (const [name, path] of READS) {
    test(`E05-REQ-64: «${name}» for the first time: the shapes and «Un momento…» only for the reader`, async ({
      page,
    }) => {
      givePet(NOA, of(COMMON, adult(BROTE)));
      await enter(page);
      const release = await hold(page, path);
      const ever = await watchFor(page, [LABELS.discovered(0, TOTAL), LABELS.nobodyBorn]);

      await show(page, name);

      await expect(announced(page, LABELS.loading)).toBeAttached();
      expect(await isForScreenReadersOnly(announced(page, LABELS.loading))).toBe(true);
      await expect(cards(page)).toHaveCount(0);
      await expect(retry(page)).toHaveCount(0);
      await expectBar(page, 'Carodex');
      // Boxes as big as what comes: nothing jumps.
      const height = (await boxOf(panel(page))).height;
      expect(height).toBeGreaterThan(176 * 4);
      release();
      await expectCards(page, [COMMON]);
      await expect(page.getByText(LABELS.loading)).toHaveCount(0);
      expect(await ever()).toEqual([]);
    });

    for (const [how, answer] of [
      ['the network fails', null],
      ['the server fails', failure(500, 'internal')],
    ] as const) {
      test(`E05-REQ-64: when ${how} in «${name}», «No ha podido ser» and «Reintentar», without a counter or cards`, async ({
        page,
      }) => {
        givePet(NOA, of(COMMON, adult(BROTE)));
        await enter(page);
        await page.route(`**${path}`, (route) => (answer ? route.fulfill(answer) : route.abort()));

        await show(page, name);

        await expect(said(page, LABELS.actionFailed)).toBeVisible();
        await expect(retry(page)).toBeVisible();
        await expect(cards(page)).toHaveCount(0);
        await expect(panel(page).getByText(/ de 8/)).toHaveCount(0);
        await expect(page.getByText(LABELS.nobodyBorn)).toHaveCount(0);
        await expectBar(page, 'Carodex');
        // Each segment has its own: the other one can be read.
        await page.waitForTimeout(READY_MS + 100);
        const [other] = READS.filter(([one]) => one !== name);
        await touchSegment(page, other?.[0] ?? LABELS.mine);
        await expectCards(page, [COMMON]);
        await expect(retry(page)).toHaveCount(0);
        await touchSegment(page, name);
        await page.unroute(`**${path}`);
        await retry(page).click();
        await expectCards(page, [COMMON]);
        await expect(counter(page, 1)).toBeVisible();
        await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
      });
    }

    test(`E05-REQ-64: after 10 s without an answer «${name}» offers «Reintentar», which reads it`, async ({
      page,
    }) => {
      await page.clock.install();
      givePet(NOA, of(COMMON, adult(BROTE)));
      await enter(page);
      let slow = true;
      await page.route(`**${path}`, (route) => (slow ? undefined : route.continue()));
      await show(page, name);

      await page.clock.runFor(9000);
      await expect(retry(page)).toHaveCount(0);
      await page.clock.runFor(1500);
      await expect(retry(page)).toBeVisible();
      await expect(cards(page)).toHaveCount(0);
      slow = false;
      await retry(page).click();

      await expectCards(page, [COMMON]);
      await expect(retry(page)).toHaveCount(0);
    });

    test(`E05-REQ-64: with «${name}» already read it is shown at once, and a failure says nothing`, async ({
      page,
    }) => {
      givePet(NOA, of(COMMON, adult(BROTE)));
      await atCarodex(page);
      await openFamily(page);
      await homeTab(page).click();
      let failed = 0;
      await page.route(`**${path}`, async (route) => {
        await route.abort();
        failed += 1;
      });
      const ever = await watchFor(page, [LABELS.actionFailed, LABELS.loading]);

      await show(page, name);

      await expect.poll(() => failed).toBeGreaterThan(0);
      await page.waitForTimeout(300);
      await expectCards(page, [COMMON]);
      await expect(counter(page, 1)).toBeVisible();
      await expect(retry(page)).toHaveCount(0);
      expect(await ever()).toEqual([]);
    });

    test(`E05-REQ-64: an answer of «${name}» older than what is shown is dropped`, async ({
      page,
    }) => {
      givePet(NOA, of(COMMON, adult(BROTE)));
      await atCarodex(page);
      if (name === LABELS.ofFamily) await openFamily(page);
      const now = Date.now();
      let served = 0;
      const answer = async (later: number, lists: object) => {
        await page.unroute(`**${path}`);
        await page.route(`**${path}`, async (route) => {
          const response = await route.fetch();
          const body = (await response.json()) as object;
          await route.fulfill({
            response,
            json: { ...body, serverNow: now + later, ...lists },
          });
          served += 1;
        });
        served = 0;
        await comeBackToTheApp(page);
        await expect.poll(() => served).toBeGreaterThan(0);
      };

      await answer(60_000, {});
      await page.waitForTimeout(300);
      await answer(30_000, { discovered: [], species: [] });
      // Time for the page to paint what it has just read, if it wrongly did.
      await page.waitForTimeout(500);

      await expectCards(page, [COMMON]);
      await expect(counter(page, 1)).toBeVisible();
    });
  }

  test('E05-REQ-64: each one is read when it is shown, and on coming back only that of the screen, without renewing', async ({
    page,
  }) => {
    givePet(NOA, of(COMMON, adult(BROTE)));
    await enter(page);
    const [mine, family] = [readsOf(page, MINE), readsOf(page, OF_FAMILY)];
    await openCarodex(page);
    expect([mine.length, family.length]).toEqual([1, 0]);
    expect(mine).not.toContain('auto');

    await openFamily(page);
    expect(family).toHaveLength(1);
    await touchSegment(page, LABELS.mine);
    await openFamily(page);
    expect(family, 'each time').toHaveLength(2);
    expect(family).not.toContain('auto');

    const before = mine.length;
    await reading(page, OF_FAMILY, () => comeBackToTheApp(page));
    await page.waitForTimeout(300);
    expect(mine).toHaveLength(before);
    expect(new Set(family.slice(2))).toEqual(new Set(['auto']));

    await touchSegment(page, LABELS.mine);
    const [ofMine, ofFamily] = [mine.length, family.length];
    await reading(page, MINE, () => comeBackToTheApp(page));
    await page.waitForTimeout(300);
    expect(family).toHaveLength(ofFamily);
    expect(new Set(mine.slice(ofMine))).toEqual(new Set(['auto']));
  });

  test('E05-REQ-64: a read that comes in moves neither the focus nor the scroll', async ({
    page,
  }) => {
    givePet(NOA, of(COMMON, adult(BROTE)));
    await atCarodex(page);
    await scrollDown(page);
    await cardAt(page, 6).focus();
    const before = await scrollTop(page);
    expect(before).toBeGreaterThan(0);
    givePets(NOA, [of(COMMON, adult(BROTE)), of(RARE, adult(MUSGO))]);

    await reading(page, MINE, () => comeBackToTheApp(page));

    await expectCards(page, [COMMON, RARE]);
    await expect(cardAt(page, 6)).toBeFocused();
    expect(await scrollTop(page)).toBe(before);
  });

  test('E05-REQ-64: without a connection, the band, and tabs, segments, cards and sheet work', async ({
    page,
  }) => {
    givePet(NOA, of(COMMON, adult(BROTE)));
    await atCarodex(page);
    await openFamily(page);
    await page.context().setOffline(true);
    await expectOfflineBand(page);

    await touchSegment(page, LABELS.mine);
    await expectCards(page, [COMMON]);
    await openSheet(page, COMMON);
    await expect(sheet(page, COMMON).getByText(LABELS.youHave(1), { exact: true })).toBeVisible();
    await closeSheet(page, COMMON).click();
    await card(page, RARE).click();
    await expect(said(page, LABELS.notDiscovered)).toBeVisible();
    await touchSegment(page, LABELS.ofFamily);
    await expect(card(page, COMMON)).toHaveAccessibleDescription(LABELS.whoHasIt(NOA));
    await homeTab(page).click();
    await expectBar(page, 'Casa');
    await carodexTab(page).click();
    await expectCards(page, [COMMON]);
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
  });
});

test('E05-REQ-64 (R383): scrolled down, the whole band is seen over the segments', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 600 });
  await atCarodex(page);
  await scrollDown(page);
  expect(await scrollTop(page), 'control').toBeGreaterThan(60);
  await page.context().setOffline(true);

  await expectOfflineBand(page);
  await expectInSight(offlineBand(page));
  await expectInSight(segment(page, LABELS.mine));
  await page.context().setOffline(false);
  await expect(offlineBand(page)).toHaveCount(0);
  await expectInSight(segment(page, LABELS.mine));
});

test.describe('the Carodex of another Member (D-E05-22, INV-1)', () => {
  test('E05-REQ-59: what one had is not shown to the next one, not even while it is read', async ({
    page,
  }) => {
    givePets(NOA, [of(COMMON, adult(BROTE)), of(RARE, adult(MUSGO))]);
    givePet(GIL, of(VERY_RARE, adult(NUBE)));
    await atCarodex(page);
    await signOut(page);
    await profile(page, GIL).click();
    await typePin(page, PIN);
    await expectBar(page, 'Casa');
    const ever = await watchFor(page, [
      LABELS.discovered(2, TOTAL),
      LABELS.discoveredCard(RARE.name, wordOf(RARE)),
    ]);
    const release = await hold(page, MINE);

    await carodexTab(page).click();

    await expect(announced(page, LABELS.loading)).toBeAttached();
    release();
    await expectCards(page, [VERY_RARE]);
    expect(await ever()).toEqual([]);
  });

  test('E05-REQ-60, E05-REQ-61: nor is what one Family had to a Member of another, not even while it is read', async ({
    page,
  }) => {
    const [OTHERS, MAR] = [{ name: 'Olivo Veinticuatro', code: '2424CARD24' }, 'Mar 24'];
    addFamily(OTHERS.name, OTHERS.code);
    addMembers(OTHERS.name, [MAR], PIN);
    try {
      givePet(NOA, of(COMMON, adult(BROTE)));
      givePet(GIL, of(RARE, adult(MUSGO)));
      givePet(MAR, of(VERY_RARE, adult(NUBE)));
      await atCarodex(page);
      await openFamily(page);
      await expectCards(page, [COMMON, RARE]);
      await signOut(page);
      await button(page, LABELS.otherFamily).click();
      await button(page, LABELS.yes).click();
      await redeemCode(page, OTHERS.code);
      await profile(page, MAR).click();
      await typePin(page, PIN);
      await expectBar(page, 'Casa');
      // The question of «Otra familia» has just closed (D-E04-41).
      await tabsReady(page);
      await openCarodex(page);
      const ever = await watchFor(page, [NOA, GIL, LABELS.discovered(2, TOTAL), RARE.name]);
      const release = await hold(page, OF_FAMILY);

      await segment(page, LABELS.ofFamily).click();

      await expect(announced(page, LABELS.loading)).toBeAttached();
      release();
      await expectCards(page, [VERY_RARE]);
      await expect(card(page, VERY_RARE)).toHaveAccessibleDescription(LABELS.whoHasIt(MAR));
      expect(await ever()).toEqual([]);
    } finally {
      removeFamily(OTHERS.name);
    }
  });

  for (const [name, path] of READS) {
    test(`E05-REQ-61: when «${name}» is refused because the PIN is temporary now, the web asks for a new one`, async ({
      page,
    }) => {
      givePet(NOA, of(COMMON, adult(BROTE)));
      await enter(page);
      if (path === OF_FAMILY) await openCarodex(page);
      localSql(`UPDATE members SET pin_temporary = 1 WHERE display_name = '${NOA}'`);

      await (path === MINE ? carodexTab(page) : segment(page, LABELS.ofFamily)).click();

      await expect(headingOne(page, LABELS.chooseNewPin)).toBeVisible();
      await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    });
  }

  for (const [name, path] of READS) {
    test(`E05-REQ-59, E05-REQ-60: a tab left open does not take «${name}» of the other as its own`, async ({
      page,
    }) => {
      givePet(NOA, of(COMMON, adult(BROTE)));
      givePet(GIL, of(VERY_RARE, adult(NUBE)));
      await atCarodex(page);
      if (name === LABELS.ofFamily) await openFamily(page);
      await gilEnters(page, GIL);
      // Only the answer of the Carodex can tell whose session it is.
      await page.route(`**${LIST}`, (route) => route.abort());
      const ever = await watchFor(page, [LABELS.discoveredCard(VERY_RARE.name, wordOf(VERY_RARE))]);
      const seen = path === MINE ? [] : [LABELS.discoveredCard(VERY_RARE.name, wordOf(VERY_RARE))];

      await comeBackToTheApp(page);

      await expect(retry(page)).toBeVisible();
      await expect(cards(page)).toHaveCount(0);
      expect((await ever()).filter((text) => !seen.includes(text))).toEqual([]);
      await page.unroute('**/api/me');
      await page.unroute(`**${LIST}`);
      await retry(page).click();
      await expect(tabBar(page)).toBeVisible();
      await expect(page.getByText(NOA, { exact: true })).toHaveCount(0);
    });
  }
});

test.describe('moving', () => {
  test('E05-REQ-64 (D-E05-59): back goes to Casa from any tab, whichever came before', async ({
    page,
  }) => {
    givePet(NOA, of(COMMON, adult(BROTE)));
    await enter(page);
    const start = await page.evaluate(() => history.length);

    for (const visits of [
      [carodexTab],
      [backpackTab, carodexTab],
      [carodexTab, backpackTab],
      [backpackTab, carodexTab, backpackTab, carodexTab],
    ]) {
      for (const tab of visits) {
        await tab(page).click();
        await expect(tab(page)).toHaveAttribute('aria-current', 'page');
      }
      await page.goBack();
      await expectBar(page, 'Casa');
      await expect(careKey(page, 'feed')).toBeVisible();
    }
    expect(await page.evaluate(() => history.length)).toBeLessThanOrEqual(start + 1);
  });

  test('E05-REQ-72: Casa opened from the bar keeps the focus on the screen, and not on the pet', async ({
    page,
  }) => {
    givePet(NOA, of(COMMON, adult(BROTE)));
    await atCarodex(page);

    await homeTab(page).click();

    await expect(petButton(page, alt(BROTE))).toBeVisible();
    await expect(page.getByRole('main')).toBeFocused();
  });

  test('E05-REQ-64 (D-E05-59): changing segment is not a step', async ({ page }) => {
    givePet(NOA, of(COMMON, adult(BROTE)));
    await atCarodex(page);
    const length = await page.evaluate(() => history.length);
    await openFamily(page);
    await touchSegment(page, LABELS.mine);
    await openFamily(page);
    expect(await page.evaluate(() => history.length)).toBe(length);

    await page.goBack();

    await expectBar(page, 'Casa');
  });

  test('E05-REQ-64 (D-E05-59): it always opens in «Mío»: from Casa, from Mochila, from «Yo» and with forward', async ({
    page,
  }) => {
    givePet(NOA, of(COMMON, adult(BROTE)));
    await atCarodex(page);
    const inFamily = async () => {
      await openFamily(page);
      await expectSegment(page, LABELS.ofFamily);
    };

    await inFamily();
    await homeTab(page).click();
    await openCarodex(page);
    await expectSegment(page, LABELS.mine);

    await inFamily();
    await openBackpack(page);
    await openCarodex(page);
    await expectSegment(page, LABELS.mine);

    for (const leave of [() => backButton(page).click(), () => page.goBack()]) {
      await inFamily();
      await openMe(page);
      await expectNoBar(page);
      await leave();
      await expectBar(page, 'Carodex');
      await expectSegment(page, LABELS.mine);
    }

    await inFamily();
    await page.goBack();
    await expectBar(page, 'Casa');
    await page.goForward();
    await expectBar(page, 'Carodex');
    await expectSegment(page, LABELS.mine);
  });

  test('E05-REQ-64: the current tab does nothing', async ({ page }) => {
    givePet(NOA, of(COMMON, adult(BROTE)));
    await atCarodex(page);
    await openFamily(page);
    const length = await page.evaluate(() => history.length);

    await carodexTab(page).click();
    await page.waitForTimeout(300);

    await expectBar(page, 'Carodex');
    expect(await page.evaluate(() => history.length)).toBe(length);
  });

  test('E05-REQ-64: each segment keeps its own scroll', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    givePet(NOA, of(COMMON, adult(BROTE)));
    await atCarodex(page);
    await openFamily(page);
    await page.evaluate(() => window.scrollTo(0, 150));
    // By the page itself: Playwright would scroll to touch it.
    const change = async (to: typeof LABELS.mine | typeof LABELS.ofFamily) => {
      await segment(page, to).evaluate((tab: HTMLElement) => tab.click());
      await expectSegment(page, to);
    };

    await change(LABELS.mine);
    await expect.poll(() => scrollTop(page)).toBe(0);
    await page.evaluate(() => window.scrollTo(0, 320));
    await change(LABELS.ofFamily);
    await expect.poll(() => scrollTop(page)).toBe(150);
    await change(LABELS.mine);
    await expect.poll(() => scrollTop(page)).toBe(320);
  });

  for (const [width, height] of [
    [360, 740],
    [1280, 800],
  ] as const) {
    test(`E05-REQ-64 (D-E05-65): at ${width}×${height} the segments stay in view while the cards scroll`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      givePet(NOA, of(COMMON, adult(BROTE)));
      await atCarodex(page);
      await openFamily(page);
      await scrollDown(page);
      const far = await scrollTop(page);
      expect(far, 'control: it scrolls').toBeGreaterThan(100);

      for (const name of [LABELS.mine, LABELS.ofFamily]) await expectInSight(segment(page, name));
      await expectInSight(cardAt(page, TOTAL - 1));
      expect(await scrollTop(page), 'nothing has moved it').toBe(far);
      // With a finger, from where the cards are.
      await touchSegment(page, LABELS.mine);
      await expectSegment(page, LABELS.mine);
      await expect.poll(() => scrollTop(page)).toBe(0);
      await touchSegment(page, LABELS.ofFamily);
      await expect.poll(() => scrollTop(page)).toBe(far);

      // Nor do they cover the card that takes the focus on the way up.
      await cardAt(page, TOTAL - 1).focus();
      for (let place = TOTAL - 2; place >= 0; place -= 1) {
        await page.keyboard.press('Shift+Tab');
        await expect(cardAt(page, place)).toBeFocused();
        await expectInSight(cardAt(page, place));
      }
    });
  }

  test('E05-REQ-64 (D-E05-65): at 320×480 the segments go with the cards, which keep two rows in view', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    givePet(NOA, of(COMMON, adult(BROTE)));
    await atCarodex(page);
    await openFamily(page);

    await cardAt(page, 2).evaluate((one) => one.scrollIntoView({ behavior: 'instant' }));

    await expect(segment(page, LABELS.mine)).not.toBeInViewport();
    for (const place of [2, 3, 4, 5]) await expectInSight(cardAt(page, place));
  });

  test('E05-REQ-64: a session that ends asks for the PIN and returns there, in «Mío»', async ({
    page,
  }) => {
    givePet(NOA, of(COMMON, adult(BROTE)));
    await atCarodex(page);
    await openFamily(page);
    closeSessionsOf(NOA);

    await comeBackToTheApp(page);

    await expect(button(page, LABELS.erase)).toBeVisible();
    await expect(cards(page)).toHaveCount(0);
    await typePin(page, PIN);
    await expectBar(page, 'Carodex');
    await expectSegment(page, LABELS.mine);
    await expectCards(page, [COMMON]);
    await page.goBack();
    await expectBar(page, 'Casa');
  });

  test('E05-REQ-64: nor is a session that ended a failure: «Familia» finds it, and asks for the PIN', async ({
    page,
  }) => {
    givePet(NOA, of(COMMON, adult(BROTE)));
    await atCarodex(page);
    closeSessionsOf(NOA);

    await segment(page, LABELS.ofFamily).click();

    await expect(button(page, LABELS.erase)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    await typePin(page, PIN);
    await expectBar(page, 'Carodex');
    await expectSegment(page, LABELS.mine);
    await expectCards(page, [COMMON]);
  });

  test('E05-REQ-64: the tab never has the gift mark, though something new waits', async ({
    page,
  }) => {
    givePets(NOA, [ready(RARE, { canWin: true })]);
    await enter(page);
    await hatchKnown(page, NUBE);

    await expect(newsTab(page).locator('.news-dot')).toBeVisible();
    await expect(carodexTab(page)).toBeVisible();
    await expect(carodexTab(page).locator('.news-dot')).toHaveCount(0);
  });

  test('E05-REQ-64: without a Carogotchi the tab is there too', async ({ page }) => {
    takePetAway(NOA);
    await enter(page);
    await expectBar(page, 'Casa');

    await openCarodex(page);

    await expectCards(page, []);
  });
});

test.describe('layout', () => {
  for (const [width, height] of SIZES) {
    test(`E05-REQ-64, E05-REQ-72: at ${width}×${height}, the segments, the cards and the bar`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const others = Array.from({ length: 10 }, (_, at) => `Primo ${at}`);
      addMembers(FAMILY.name, others, PIN);
      for (const who of [NOA, GIL, ...others]) givePet(who, of(COMMON, adult(BROTE)));
      await enter(page);
      const casa = await boxOf(page.getByRole('main'));
      await openCarodex(page);
      const frame = await boxOf(main(page));
      expect(frame.width, 'as wide as the other screens').toBe(casa.width);
      expect(frame.x).toBe(casa.x);

      for (const name of [LABELS.mine, LABELS.ofFamily] as const) {
        if (name === LABELS.ofFamily) await openFamily(page);
        const [left, right] = [
          await boxOf(segment(page, LABELS.mine)),
          await boxOf(segment(page, LABELS.ofFamily)),
        ];
        expect(Math.abs(left.width - right.width)).toBeLessThanOrEqual(1);
        expect(left.y).toBe(right.y);
        expect(Math.min(left.height, right.height)).toBeGreaterThanOrEqual(48);
        expect(left.x + left.width).toBeLessThanOrEqual(right.x + 5);

        const grid = await gridOf(cards(page));
        expect(grid.columns).toBe(2);
        expect(grid.places).toEqual(ORDER.map((_, at) => [Math.floor(at / 2), at % 2]));
        expect(grid.across).toBeCloseTo(8, 0);
        expect(grid.down).toBeCloseTo(8, 0);
        expect(Math.min(...grid.heights)).toBeGreaterThanOrEqual(176);
        expect(Math.max(...grid.widths) - Math.min(...grid.widths)).toBeLessThanOrEqual(1);
        expect(Math.min(...grid.widths)).toBeGreaterThanOrEqual(144);
        await expectRoom(page);
        expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
        for (const one of ORDER) await expectUncut(card(page, one).getByText(wordOf(one)));
        await scrollDown(page);
        await expectInSight(cardAt(page, TOTAL - 1));
        await expectInSight(cardAt(page, TOTAL - 2));
        await expectApart(tabBar(page), [cardAt(page, TOTAL - 1), cardAt(page, TOTAL - 2)]);
      }

      // Of twelve, four avatars and «+8» in one line, inside their card (D-E05-64).
      const its = await boxOf(card(page, COMMON));
      const avatars = card(page, COMMON).locator('.avatar');
      await expect(avatars).toHaveCount(4);
      const more = card(page, COMMON).getByText(LABELS.moreAvatars(8), { exact: true });
      await expect(more).toBeVisible();
      const middles = new Set<number>();
      for (const part of [...(await avatars.all()), more]) {
        const box = await boxOf(part);
        middles.add(Math.round(box.y + box.height / 2));
        expect(box.x).toBeGreaterThanOrEqual(its.x);
        expect(box.x + box.width).toBeLessThanOrEqual(its.x + its.width);
        expect(box.y + box.height).toBeLessThanOrEqual(its.y + its.height);
      }
      expect(Math.max(...middles) - Math.min(...middles), 'one line').toBeLessThanOrEqual(1);
    });

    test(`E05-REQ-69: at ${width}×${height}, the sheet, with its three drawings in one row`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      givePet(NOA, of(VERY_RARE, adult(BROTE)));
      givePet(GIL, of(VERY_RARE, adult(MUSGO)));
      await atCarodex(page);
      await openFamily(page);

      const its = await openSheet(page, VERY_RARE);

      await expect(closeSheet(page, VERY_RARE)).toBeFocused();
      await expect(closeSheet(page, VERY_RARE)).toBeInViewport({ ratio: 1 });
      expect(await its.evaluate((one) => one.scrollWidth - one.clientWidth)).toBeLessThanOrEqual(0);
      const side = width === 320 ? 64 : 96;
      const cream = await tokenColour(page, 'cream');
      const tops: number[] = [];
      for (const image of await sprite(its).all()) {
        const box = await boxOf(image);
        expect(box).toMatchObject({ width: side, height: side });
        tops.push(Math.round(box.y));
        expect(await backgroundBehind(image), 'on `cream`').toBe(cream);
      }
      expect(tops).toHaveLength(3);
      expect(new Set(tops).size, 'one row').toBe(1);
      for (const text of [
        LABELS.egg,
        LABELS.baby,
        LABELS.adult,
        wordOf(VERY_RARE),
        LABELS.youHave(1),
        LABELS.membersWithIt,
        GIL,
        NOA,
      ]) {
        const line = its.getByText(text, { exact: true }).filter({ visible: true }).first();
        await bringIntoView(line);
        await expectUncut(line);
        await expect(line).toBeInViewport({ ratio: 1 });
      }
      const close = await boxOf(closeSheet(page, VERY_RARE));
      expect(Math.min(close.width, close.height)).toBeGreaterThanOrEqual(48);
    });

    test(`E05-REQ-71: at ${width}×${height}, «¡Nueva especie!»`, { tag: '@desktop' }, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      givePets(NOA, [ready(VERY_RARE)]);
      await enter(page);
      const casa = await boxOf(page.getByRole('main'));
      await hatchNew(page, 'WWWWWWWW 007');

      const screen = newSpeciesScreen(page);
      const title = screen.getByRole('heading', { level: 1 });
      await expect(title).toBeInViewport({ ratio: 1 });
      await expect(seeInCarodex(page)).toBeFocused();
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
      expect((await boxOf(screen)).width).toBe(casa.width);
      const parts = [
        title,
        screen.getByRole('img'),
        screen.getByText(VERY_RARE.name, { exact: true }),
        signsOf(screen),
        seeInCarodex(page),
        okay(page),
      ];
      if (height !== 480) {
        expect(await pageHeight(page), 'nothing scrolls').toBe(height);
        for (const part of parts) await expect(part).toBeInViewport({ ratio: 1 });
      }
      for (const part of [title, parts[2] as Locator, seeInCarodex(page), okay(page)]) {
        await bringIntoView(part);
        await expectUncut(part);
      }
      for (const one of [seeInCarodex(page), okay(page)]) {
        await bringIntoView(one);
        await expectInSight(one);
        expect((await boxOf(one)).height).toBeGreaterThanOrEqual(48);
      }
      expect((await boxOf(okay(page))).width).toBe((await boxOf(seeInCarodex(page))).width);
      await expectRoom(page);
    });
  }
});

/** The first background with a colour behind it. */
const backgroundBehind = (target: Locator) =>
  target.evaluate((element) => {
    for (let at = element.parentElement; at; at = at.parentElement) {
      const { backgroundColor } = getComputedStyle(at);
      if (backgroundColor !== 'rgba(0, 0, 0, 0)') return backgroundColor;
    }
    return '';
  });

test.describe('keyboard and colours', () => {
  test('E05-REQ-72: the whole journey with the keyboard', { tag: '@desktop' }, async ({ page }) => {
    givePet(NOA, of(ORDER[0] as Species, adult(BROTE)));
    givePet(GIL, of(RARE, adult(MUSGO)));
    await enter(page);
    await tabTo(page, carodexTab(page));
    await reading(page, MINE, () => page.keyboard.press('Enter'));
    await expect(main(page)).toBeFocused();
    await expect(cards(page)).toHaveCount(TOTAL);

    // «Yo», one stop for the segments, the eight cards and the bar.
    await page.keyboard.press('Tab');
    await expect(meButton(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(segment(page, LABELS.mine)).toBeFocused();
    await expect(segment(page, LABELS.mine), 'its ring is seen').toHaveCSS(
      'outline-style',
      'solid',
    );
    for (const next of [
      ...(await cards(page).all()),
      homeTab(page),
      backpackTab(page),
      clanTab(page),
      wallTab(page),
      carodexTab(page),
    ]) {
      await page.keyboard.press('Tab');
      await expect(next).toBeFocused();
      await expectInSight(next);
    }

    await segment(page, LABELS.mine).focus();
    for (const [key, name] of [
      ['ArrowRight', LABELS.ofFamily],
      ['ArrowRight', LABELS.mine],
      ['ArrowLeft', LABELS.ofFamily],
      ['ArrowLeft', LABELS.mine],
      ['End', LABELS.ofFamily],
      ['End', LABELS.ofFamily],
      ['Home', LABELS.mine],
      ['Home', LABELS.mine],
      ['End', LABELS.ofFamily],
    ] as const) {
      await page.keyboard.press(key);
      await expect(segment(page, name), key).toBeFocused();
      await expectSegment(page, name);
    }
    await expect(cards(page)).toHaveCount(TOTAL);
    // Still one stop: next is not the other segment.
    await page.keyboard.press('Tab');
    await expect(cardAt(page, 0)).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(segment(page, LABELS.ofFamily)).toBeFocused();

    await tabTo(page, card(page, RARE));
    await page.keyboard.press('Enter');
    await expect(closeSheet(page, RARE)).toBeFocused();
    await expectNothingBehind(sheet(page, RARE));
    await expectFocusKept(page, sheet(page, RARE), 3);
    await page.keyboard.press('Escape');
    await expect(card(page, RARE)).toBeFocused();
    await expectFocusOn(page, RARE.name);
    await page.keyboard.press('Space');
    await expect(closeSheet(page, RARE)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(card(page, RARE)).toBeFocused();
    await tabTo(page, card(page, FRIENDLY));
    await page.keyboard.press('Enter');
    await expect(announced(page, LABELS.nobodyHasIt)).toBeAttached();
    await expect(card(page, FRIENDLY)).toBeFocused();
  });

  test('E05-REQ-71, E05-REQ-72: «¡Nueva especie!» with the keyboard', { tag: '@desktop' }, async ({
    page,
  }) => {
    givePets(NOA, [ready(RARE)]);
    await enter(page);
    await openNaming(page);
    await petName(page).fill(NUBE);
    await tabTo(page, readyButton(page));
    await page.keyboard.press('Enter');
    await expect(newSpeciesScreen(page)).toBeVisible();
    await page.waitForTimeout(READY_MS + 100);
    await expect(seeInCarodex(page)).toBeFocused();
    await expect(seeInCarodex(page), 'its ring is seen').toHaveCSS('outline-style', 'solid');
    await page.keyboard.press('Tab');
    await expect(okay(page)).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(seeInCarodex(page)).toBeFocused();

    await page.keyboard.press('Enter');

    await expect(card(page, RARE)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(closeSheet(page, RARE)).toBeFocused();
  });

  test('E05-REQ-72: the chosen segment is told by `sun` and by more than its colour', async ({
    page,
  }) => {
    givePet(NOA, of(COMMON, adult(BROTE)));
    await atCarodex(page);
    const sun = await tokenColour(page, 'sun');
    const [mine, family] = [segment(page, LABELS.mine), segment(page, LABELS.ofFamily)];
    const before = [await marksOf(mine), await marksOf(family)];
    await expect(mine).toHaveCSS('background-color', sun);
    await expect(family).not.toHaveCSS('background-color', sun);
    expect(before[0]).not.toBe(before[1]);
    for (const tab of await segments(page).getByRole('tab').all()) {
      expect(await tab.getAttribute('aria-controls')).not.toBe('');
    }

    await openFamily(page);

    await expect(family).toHaveCSS('background-color', sun);
    expect(await marksOf(mine)).not.toBe(before[0]);
    expect(await marksOf(family)).not.toBe(before[1]);
  });

  test('E05-REQ-72: with forced colours the segments, the cards and the buttons are told apart', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    givePets(NOA, [of(COMMON, adult(BROTE)), ready(RARE)]);
    await atCarodex(page);
    const hasLine = (target: Locator) =>
      target.evaluate((element) => {
        const { borderTopStyle, borderTopWidth } = getComputedStyle(element);
        return borderTopStyle !== 'none' && Number.parseFloat(borderTopWidth) > 0;
      });

    // Forced colours leave lines and underlines, and a background only where the page keeps its own.
    const told = (target: Locator) =>
      target.evaluate((element) => {
        const style = getComputedStyle(element);
        const keeps = style.getPropertyValue('forced-color-adjust') === 'none';
        return [
          keeps ? style.backgroundColor : '',
          style.borderTopStyle,
          style.borderTopWidth,
          style.textDecorationLine,
        ].join(' ');
      });
    expect(await told(segment(page, LABELS.mine))).not.toBe(
      await told(segment(page, LABELS.ofFamily)),
    );
    for (const one of await cards(page).all()) expect(await hasLine(one)).toBe(true);
    for (const one of [COMMON, RARE, VERY_RARE, FRIENDLY]) {
      const fills = await signsOf(card(page, one)).evaluate((signs) => [
        ...new Set([...signs.querySelectorAll('rect')].map((rect) => getComputedStyle(rect).fill)),
      ]);
      expect(fills.length, 'the signs keep their drawing').toBeGreaterThan(1);
    }
    await openSheet(page, COMMON);
    expect(await hasLine(closeSheet(page, COMMON))).toBe(true);
    await closeSheet(page, COMMON).click();
    await homeTab(page).click();
    await choose(page, LABELS.eggAlt(5));
    await hatchNew(page, NUBE);
    for (const one of [seeInCarodex(page), okay(page)]) expect(await hasLine(one)).toBe(true);
  });
});
