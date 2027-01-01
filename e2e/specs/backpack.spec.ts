/**
 * Story 4.1: a Member wins items by caring, hears of them and finds them in Mochila. Those of using
 * them are in `use-items.spec.ts`, but for the two of CI. Screens in `apps/api/test/CONTRACTS-4.1.md`; texts in `support/labels.ts`. The draw of the server is not
 * controlled: a test that needs a certain item changes the answer (`winNext`) or seeds the stack
 * (`giveItems`). The seconds of the messages are counted on a stopped clock.
 */

import { ITEM_ICONS } from '../../apps/web/src/app/item-icon-maps';
import {
  adoptButton,
  announced,
  answerNotNew,
  baby,
  CARE,
  closeNewSpecies,
  failure,
  HATCH,
  hatchButton,
  hold,
  home,
  LIST,
  nameScreen,
  nest,
  newSpeciesScreen,
  openNaming,
  petName,
  readyButton,
  retry,
  said,
  warmKey,
} from '../support/adoption';
import {
  alterNext,
  atHome,
  backpack,
  backpackTab,
  carodexTab,
  clanTab,
  closeSheet,
  countMessages,
  DROPS,
  drawingOf,
  empty,
  enter,
  expectApart,
  expectBar,
  expectNoBar,
  expectThreeSeconds,
  FAMILY,
  FIRST,
  GIL,
  give,
  goHome,
  granted,
  homeTab,
  ITEMS,
  ITEMS_PATH,
  type Item,
  itemOf,
  itemSheet,
  list,
  listenFor,
  marksOf,
  NOA,
  newsTab,
  openBackpack,
  openSheet,
  PIN,
  placeOfBar,
  rowsOfTiles,
  SECOND,
  stopTheClock,
  storedItems,
  THIRD,
  tabBar,
  tile,
  tiles,
  untilSaid,
  wallTab,
  watchFor,
  winNext,
  wonText,
} from '../support/backpack';
import {
  careKey,
  expectMeters,
  MIDDLE,
  PET,
  petButton,
  storedCare,
  tokenColour,
} from '../support/care';
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import { bringIntoView } from '../support/collection';
import {
  addFamily,
  addMembers,
  giveItems,
  givePet,
  localSql,
  MINUTES_TO_GROW,
  makeFamilyAdmin,
  removeFamily,
} from '../support/database';
import {
  backButton,
  button,
  doubleTextSize,
  FIRST_VISIT,
  heading,
  profile,
  redeemCode,
  signOut,
  tabTo,
  typePin,
  watchConsole,
} from '../support/entry';
import { expectNothingDimmed, expectOfflineBand } from '../support/entry-notices';
import {
  expectFocusSomewhere,
  expectStill,
  expectUncut,
  expectWholeWords,
  meButton,
  openMe,
  scrollDown,
  sidewaysScroll,
} from '../support/families';
import {
  closeButton,
  growButton,
  grownHeading,
  headerName,
  okayButton,
  sheet as renameSheet,
} from '../support/growth-names';
import { LABELS } from '../support/labels';
import { openMyFamily } from '../support/members';
import { comeBackToTheApp, expectInSight, expectNumericFigures } from '../support/pin-session';
import { answerOf, expectRoom, holdOne, placesOfControls } from '../support/scene-states';
import { expect, type Locator, type Page, test } from '../support/test';
import {
  careSheet,
  careWith,
  itemOption,
  optionsOf,
  petIdOf,
  storedStack,
  usesOf,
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

const KEYS = ['feed', 'clean', 'play', 'sleep', 'heal'] as const;
const WON = ITEMS.map(wonText);
const ALL_NINE = Object.fromEntries(ITEMS.map(({ id }, at) => [id, at + 1]));

/** The ways to ask for less motion. */
const WAYS = [
  ['prefers-reduced-motion', (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' })],
  [
    '«Menos movimiento»',
    (page: Page) => page.addInitScript(() => localStorage.setItem('less-motion', 'true')),
  ],
] as const;

/** Casa with that baby, and a clock that only the test moves. */
async function atHomeWithoutTime(page: Page, seed: Parameters<typeof atHome>[1] = {}) {
  await page.clock.install();
  await atHome(page, seed);
  await stopTheClock(page);
}

/** Each request for the list of items, with its `X-Refresh`. */
function listReads(page: Page) {
  const reads: (string | undefined)[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === ITEMS_PATH) reads.push(request.headers()['x-refresh']);
  });
  return reads;
}

/** The items of an answer that the page has just read. */
const itemsOf = async (response: Awaited<ReturnType<typeof answerOf>>) =>
  ((await response.json()) as { granted: { itemId: string }[] }).granted.map(({ itemId }) =>
    itemOf(itemId),
  );

test.describe('winning', () => {
  test('E04-REQ-55, E04-REQ-22, E04-REQ-24, E04-REQ-25: gana un Objeto, lo usa y ve su efecto', {
    tag: '@ci',
  }, async ({ page }) => {
    await atHome(page, { canWin: true, stats: { ...MIDDLE, happiness: 2000, energy: 7200 } });
    await expect(backpackTab(page)).toBeVisible();
    const answered = answerOf(page, '/care');

    await careKey(page, 'play').click();

    const [ofCare, ofPlay, ...others] = (await itemsOf(await answered)) as [Item, Item];
    expect(others).toEqual([]);
    expect(DROPS.careDay?.map(({ itemId }) => itemId)).toContain(ofCare.id);
    expect(DROPS.playDay?.map(({ itemId }) => itemId)).toContain(ofPlay.id);
    await expect(said(page, wonText(ofCare))).toBeVisible();
    await expectMeters(page, { happiness: 4 });
    await expect(newsTab(page)).toBeVisible();
    const same = ofCare.id === ofPlay.id;
    const units = same ? 2 : 1;
    expect(storedItems(NOA)).toMatchObject({ kinds: same ? 1 : 2, units: 2 });

    // Mochila shows it, which also says that its list has been read after the win.
    await openBackpack(page);
    await expect(tiles(page)).toHaveCount(same ? 1 : 2);
    await expect(tile(page, ofPlay, units)).toBeVisible();
    await expect(backpackTab(page)).toBeVisible();
    await expect(newsTab(page)).toHaveCount(0);
    await homeTab(page).click();
    await expect(home(page)).toBeVisible();

    await careKey(page, 'play').click();
    const sheet = careSheet(page, 'play');
    await expect(sheet).toBeVisible();
    await expect(optionsOf(page, 'play').first()).toHaveAccessibleName(LABELS.freeCare.play);
    await itemOption(page, 'play', ofPlay, units).click();

    await expect(sheet).toHaveCount(0);
    await expectMeters(page, { happiness: 5 });
    expect(storedStack(NOA, ofPlay)?.quantity).toBe(units - 1);
    expect(usesOf(NOA)).toBe(1);
  });

  test('E04-REQ-56, E04-REQ-38, E04-REQ-42: el cuidado con un Objeto de otro Miembro o sin unidades se rechaza por la API', {
    tag: '@ci',
  }, async ({ page }) => {
    give({ stats: MIDDLE }, GIL);
    giveItems(GIL, { [FIRST.id]: 2 });
    give({ stats: MIDDLE });
    giveItems(NOA, { [SECOND.id]: 0, [THIRD.id]: 1 });
    await enter(page);
    const pets = [petIdOf(NOA), petIdOf(GIL)] as const;
    const before = [storedCare(NOA), storedCare(GIL)];

    const care = (pet: string, item: Item) =>
      careWith(page, pet, { commandId: crypto.randomUUID(), action: 'feed', itemId: item.id });
    const noItem = { status: 409, code: 'state_changed', reason: 'no_item' };
    expect(await care(pets[0], FIRST), 'only Gil has it').toEqual(noItem);
    expect(await care(pets[0], SECOND), 'none is left').toEqual(noItem);
    for (const item of [FIRST, THIRD]) {
      expect(await care(pets[1], item), 'on the Carogotchi of Gil').toMatchObject({
        status: 403,
        code: 'forbidden',
      });
    }

    expect([storedCare(NOA), storedCare(GIL)]).toEqual(before);
    expect(storedStack(GIL, FIRST)).toEqual({ quantity: 2, version: 1 });
    expect(storedStack(NOA, SECOND)).toEqual({ quantity: 0, version: 1 });
    expect(storedStack(NOA, THIRD)).toEqual({ quantity: 1, version: 1 });
    expect([usesOf(NOA), usesOf(GIL)]).toEqual([0, 0]);
  });

  test('E04-REQ-24: the first «Jugar» wins two: one message after the other, 3 s each', async ({
    page,
  }) => {
    await atHomeWithoutTime(page, { canWin: true });
    const answered = answerOf(page, '/care');

    await careKey(page, 'play').click();

    const [ofCare, ofPlay, ...others] = await itemsOf(await answered);
    expect(others).toEqual([]);
    expect(DROPS.careDay?.map(({ itemId }) => itemId)).toContain(ofCare?.id);
    expect(DROPS.playDay?.map(({ itemId }) => itemId)).toContain(ofPlay?.id);
    await untilSaid(page, wonText(ofCare as Item));
    const told = await listenFor(page, 8000, [LABELS.results.play, ...WON]);
    if (ofCare?.id === ofPlay?.id) {
      // The same item twice is one text for the time of two.
      expect(told.map(({ text }) => text)).toEqual([wonText(ofCare as Item)]);
      expect(told[0]?.ms).toBeGreaterThanOrEqual(5600);
    } else {
      expect(told.map(({ text }) => text)).toEqual(
        [ofCare, ofPlay].map((item) => wonText(item as Item)),
      );
      told.forEach(expectThreeSeconds);
    }
  });

  for (const [how, set] of WAYS) {
    test(`E04-REQ-24: with ${how}, the result first and then each item, 3 s each`, async ({
      page,
    }) => {
      await set(page);
      await atHomeWithoutTime(page);
      await winNext(page, CARE, FIRST, SECOND);

      await careKey(page, 'feed').click();

      await untilSaid(page, LABELS.results.feed);
      const told = await listenFor(page, 11_000, [LABELS.results.feed, ...WON]);
      expect(told.map(({ text }) => text)).toEqual([
        LABELS.results.feed,
        wonText(FIRST),
        wonText(SECOND),
      ]);
      told.forEach(expectThreeSeconds);
    });
  }

  test('E04-REQ-24: a result without anything won stays, as before', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await atHomeWithoutTime(page);

    await careKey(page, 'feed').click();

    await untilSaid(page, LABELS.results.feed);
    const told = await listenFor(page, 8000, [LABELS.results.feed, ...WON]);
    expect(told).toEqual([{ text: LABELS.results.feed, ms: 8000 }]);
  });

  test('E04-REQ-24: a reason takes the place of an item, which is told again whole', async ({
    page,
  }) => {
    await atHomeWithoutTime(page);
    await winNext(page, CARE, FIRST, SECOND);
    await careKey(page, 'feed').click();
    await untilSaid(page, wonText(FIRST));
    await listenFor(page, 1500, WON);

    await careKey(page, 'heal').click({ force: true });

    await untilSaid(page, LABELS.isHealthy);
    const told = await listenFor(page, 11_000, [LABELS.isHealthy, ...WON]);
    expect(told.map(({ text }) => text)).toEqual([
      LABELS.isHealthy,
      wonText(FIRST),
      wonText(SECOND),
    ]);
    told.forEach(expectThreeSeconds);
  });

  test('E04-REQ-24: while «No ha podido ser» is there, no time passes for an item', async ({
    page,
  }) => {
    await atHomeWithoutTime(page);
    await winNext(page, CARE, FIRST);
    await careKey(page, 'feed').click();
    await untilSaid(page, wonText(FIRST));
    await page.route(`**${CARE}`, (route) => route.abort(), { times: 1 });

    await careKey(page, 'clean').click();
    await untilSaid(page, LABELS.actionFailed);
    const meanwhile = await listenFor(page, 5000, [LABELS.actionFailed, ...WON]);
    expect(meanwhile).toEqual([{ text: LABELS.actionFailed, ms: 5000 }]);

    await retry(page).click();
    await untilSaid(page, wonText(FIRST));
    const told = await listenFor(page, 5000, WON);
    expect(told.map(({ text }) => text)).toEqual([wonText(FIRST)]);
    told.forEach(expectThreeSeconds);
  });

  test('E04-REQ-24: a touch on the pet does not take an item away', async ({ page }) => {
    await atHomeWithoutTime(page);
    await winNext(page, CARE, FIRST);
    await careKey(page, 'feed').click();
    await untilSaid(page, wonText(FIRST));

    await petButton(page, 'está bien').click();

    const told = await listenFor(page, 5000, WON);
    expect(told.map(({ text }) => text)).toEqual([wonText(FIRST)]);
  });

  test('E04-REQ-24, E04-REQ-26: each one is announced, also the same item twice', async ({
    page,
  }) => {
    await atHomeWithoutTime(page);
    await winNext(page, CARE, FIRST, FIRST);
    const messages = await countMessages(page, wonText(FIRST));

    await careKey(page, 'feed').click();
    await untilSaid(page, wonText(FIRST));
    await expect(announced(page, wonText(FIRST))).toBeAttached();
    // Also what says it to a screen reader has come by then.
    await listenFor(page, 500, WON);
    const once = await messages();
    await listenFor(page, 3500, WON);

    // The second one is another element: it is not the first that stays.
    expect(await messages()).toBeGreaterThan(once);
    await expect(announced(page, wonText(FIRST))).toBeAttached();
  });

  test('E04-REQ-59: of three entries, one of an unknown kind, it tells the two that it knows', async ({
    page,
  }) => {
    const { errors, expect401 } = watchConsole(page);
    expect401(...FIRST_VISIT);
    await atHomeWithoutTime(page);
    const badge = { kind: 'badge', speciesId: 'nobody' };
    await alterNext(page, CARE, (body) => ({
      ...body,
      granted: [granted(FIRST), badge, granted(SECOND)],
    }));

    await careKey(page, 'feed').click();

    await untilSaid(page, wonText(FIRST));
    const told = await listenFor(page, 9000, ['¡Has ganado']);
    // Two of 3 s with the same beginning, and nothing after them.
    expect(told).toHaveLength(1);
    expect(told[0]?.ms).toBeGreaterThanOrEqual(5600);
    expect(told[0]?.ms).toBeLessThanOrEqual(6600);
    await expect(newsTab(page)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  for (const [what, change] of [
    ['without `granted`', ({ granted: _, ...body }: Record<string, unknown>) => body],
    ['with it empty', (body: Record<string, unknown>) => ({ ...body, granted: [] })],
    [
      'with only an unknown kind',
      (body: Record<string, unknown>) => ({ ...body, granted: [{ kind: 'badge' }] }),
    ],
    [
      'with an item that this web does not have',
      (body: Record<string, unknown>) => ({
        ...body,
        granted: [{ kind: 'item', itemId: 'del-futuro' }],
      }),
    ],
  ] as const) {
    test(`E04-REQ-59: an answer ${what} tells nothing, without an error or a dot`, async ({
      page,
    }) => {
      const { errors, expect401 } = watchConsole(page);
      expect401(...FIRST_VISIT);
      await atHome(page, { stats: { ...MIDDLE, food: 2000 } });
      const ever = await watchFor(page, ['¡Has ganado', 'del-futuro', LABELS.actionFailed]);
      await alterNext(page, CARE, change);

      await careKey(page, 'feed').click();

      await expectMeters(page, { food: 4 });
      // Time for a message to come, if it wrongly did.
      await page.waitForTimeout(500);
      expect(await ever()).toEqual([]);
      await expect(backpackTab(page)).toBeVisible();
      await expect(newsTab(page)).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }

  test('E04-REQ-24, E04-REQ-12: after hatching, the greeting and then the item of the birth', async ({
    page,
  }) => {
    await page.clock.install();
    givePet(NOA, { warmth: 5, canWin: true });
    await enter(page);
    await openNaming(page);
    await petName(page).fill(PET);
    // Without «¡Nueva especie!»: what is said after it is in `carodex.spec.ts`.
    await answerNotNew(page);
    await stopTheClock(page);
    const answered = answerOf(page, '/hatch');
    await readyButton(page).click();
    const [item] = await itemsOf(await answered);
    expect(DROPS.hatch?.map(({ itemId }) => itemId)).toEqual([item?.id]);

    await untilSaid(page, LABELS.hello(PET));
    await expect(home(page)).toBeVisible();
    await expect(baby(page, PET)).toBeVisible();
    const told = await listenFor(page, 8000, [LABELS.hello(PET), ...WON]);
    expect(told.map(({ text }) => text)).toEqual([LABELS.hello(PET), wonText(item as Item)]);
    told.forEach(expectThreeSeconds);
    await expect(newsTab(page)).toBeVisible();
  });

  test('E04-REQ-24, E04-REQ-12: after growing, only the item, once in Casa', async ({ page }) => {
    await page.clock.install();
    give({ growthMinutes: MINUTES_TO_GROW, canWin: true });
    await enter(page);
    const answered = answerOf(page, '/evolve');
    await growButton(page).click();
    const [item] = await itemsOf(await answered);
    expect(DROPS.evolve?.map(({ itemId }) => itemId)).toContain(item?.id);
    await expect(grownHeading(page)).toBeVisible();
    await expect(page.getByText(wonText(item as Item))).toHaveCount(0);
    await stopTheClock(page);

    await okayButton(page).click();

    await expect(home(page)).toBeVisible();
    // The clock stands still: a live region says nothing that it already had when it came.
    await expect(page.getByText(wonText(item as Item))).toHaveCount(0);
    await untilSaid(page, wonText(item as Item));
    const told = await listenFor(page, 6000, WON);
    expect(told.map(({ text }) => text)).toEqual([wonText(item as Item)]);
    told.forEach(expectThreeSeconds);
    await expect(newsTab(page)).toBeVisible();
  });

  test('E04-REQ-24: what was not told on leaving Casa is not told later', async ({ page }) => {
    await atHomeWithoutTime(page);
    await winNext(page, CARE, FIRST, SECOND);
    await careKey(page, 'feed').click();
    await untilSaid(page, wonText(FIRST));

    await openMe(page);
    expect(await listenFor(page, 4000, WON)).toEqual([]);
    await backButton(page).click();
    await expect(home(page)).toBeVisible();

    expect(await listenFor(page, 4000, WON)).toEqual([]);
    await expect(newsTab(page)).toBeVisible();
  });

  test('E04-REQ-24: an answer that nobody waited for in Casa is not told in Mochila', async ({
    page,
  }) => {
    await atHome(page, { canWin: true });
    const held = await holdOne(page, CARE, { server: true });
    const ever = await watchFor(page, WON);
    await careKey(page, 'feed').click();
    await held.reached;

    await openBackpack(page);
    // The server had already saved it: the list has it all the same.
    await expect(tiles(page)).toHaveCount(1);
    held.release();
    await page.waitForTimeout(500);
    await homeTab(page).click();
    await expect(home(page)).toBeVisible();
    await page.waitForTimeout(500);

    expect(await ever()).toEqual([]);
  });

  test('E04-REQ-24, E04-REQ-25: a win answered with Mochila open comes to its list, and not to the dot', async ({
    page,
  }) => {
    await atHome(page, { canWin: true });
    const held = await holdOne(page, CARE);
    const ever = await watchFor(page, [...WON, LABELS.backpackNews]);
    await careKey(page, 'feed').click();
    await held.reached;
    // Casa has read the list, so Mochila shows it before its own read, which has to be over.
    const opened = answerOf(page, ITEMS_PATH);
    await openBackpack(page);
    await opened;
    // Control: the server has not had the care yet.
    await expect(empty(page)).toBeVisible();
    const reads = listReads(page);

    held.release();

    await expect(tiles(page)).toHaveCount(1);
    expect(reads).toEqual(['auto']);
    await homeTab(page).click();
    await expect(home(page)).toBeVisible();
    await expect(backpackTab(page)).toBeVisible();
    await page.waitForTimeout(300);
    expect(await ever()).toEqual([]);
  });

  test('E04-REQ-24, E04-REQ-25: a win answered with «Yo» open is not told, and has its dot', async ({
    page,
  }) => {
    await atHome(page, { canWin: true });
    const held = await holdOne(page, CARE);
    const ever = await watchFor(page, WON);
    await careKey(page, 'feed').click();
    await held.reached;
    await openMe(page);
    const answered = answerOf(page, '/care');

    held.release();
    await answered;
    await backButton(page).click();

    await expect(newsTab(page)).toBeVisible();
    await page.waitForTimeout(300);
    expect(await ever()).toEqual([]);
  });

  test('E04-REQ-24: no time passes for an item while «Cambiar nombre» is open', async ({
    page,
  }) => {
    await atHomeWithoutTime(page);
    await winNext(page, CARE, FIRST);
    await careKey(page, 'feed').click();
    await untilSaid(page, wonText(FIRST));

    await headerName(page).click();
    await expect(renameSheet(page)).toBeVisible();
    await page.clock.runFor(5000);
    await expect(page.getByText(wonText(FIRST))).toHaveCount(0);
    await closeButton(page).click();

    await untilSaid(page, wonText(FIRST));
    const told = await listenFor(page, 5000, WON);
    expect(told.map(({ text }) => text)).toEqual([wonText(FIRST)]);
    told.forEach(expectThreeSeconds);
  });

  test('E04-REQ-09, E04-REQ-24: the first «Calor» of an egg just adopted wins, and tells it', async ({
    page,
  }) => {
    await enter(page);
    await adoptButton(page).click();
    await expect(warmKey(page)).toBeVisible();
    const answered = answerOf(page, '/care');

    await warmKey(page).click();

    const [item, ...others] = await itemsOf(await answered);
    expect(others).toEqual([]);
    expect(DROPS.careDay?.map(({ itemId }) => itemId)).toContain(item?.id);
    await expect(said(page, wonText(item as Item))).toBeVisible();
    await expect(newsTab(page)).toBeVisible();
    expect(storedItems(NOA)).toEqual({ kinds: 1, units: 1, first: item?.id });
  });

  test('E04-REQ-24: the message is over the bar, whole, and covers no key', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await atHomeWithoutTime(page);
    const before = await placesOfControls(page);
    // The item with the longest message.
    const longest = [...ITEMS].sort((a, b) => wonText(b).length - wonText(a).length)[0] as Item;
    await winNext(page, CARE, longest);

    await careKey(page, 'feed').click();
    await untilSaid(page, wonText(longest));

    const message = said(page, wonText(longest));
    await expectInSight(message);
    await expectApart(message, [tabBar(page), ...KEYS.map((key) => careKey(page, key))]);
    await expect
      .poll(() => placesOfControls(page), { message: 'nothing moves for it' })
      .toEqual(before);
  });
});

test.describe('the dot', () => {
  /** Noa wins an item, as far as this page can tell. */
  async function win(page: Page) {
    await winNext(page, CARE, FIRST);
    await careKey(page, 'feed').click();
    await expect(newsTab(page)).toBeVisible();
  }
  const dot = (page: Page) => tabBar(page).locator('.news-dot');

  test('E04-REQ-25, E04-REQ-26: comes with the item, says it in the name and goes on opening Mochila', async ({
    page,
  }) => {
    await atHome(page);
    await expect(backpackTab(page)).toBeVisible();
    await expect(dot(page)).toHaveCount(0);

    await win(page);

    await expect(newsTab(page)).toHaveAccessibleName(LABELS.backpackNews);
    await expect(dot(page)).toHaveCount(1);
    await expect(homeTab(page).locator('.news-dot')).toHaveCount(0);
    await openBackpack(page);
    await expect(dot(page)).toHaveCount(0);
    await expect(newsTab(page)).toHaveCount(0);
    await homeTab(page).click();
    await expect(home(page)).toBeVisible();
    await expect(backpackTab(page)).toBeVisible();
    await expect(dot(page)).toHaveCount(0);
  });

  test('E04-REQ-25: is a still gift of 16 px over the top right corner of the icon', {
    tag: '@desktop',
  }, async ({ page }) => {
    await atHome(page);
    const tabs = await placesOfControls(page);
    await win(page);

    await expect(dot(page)).toHaveAttribute('aria-hidden', 'true');
    const gift = await dot(page).boundingBox();
    expect(gift).toMatchObject({ width: 16, height: 16 });
    const icon = await newsTab(page).locator('svg:not(.news-dot)').first().boundingBox();
    if (!gift || !icon) throw new Error('the icon or the dot is not on screen');
    const [x, y] = [gift.x + gift.width / 2, gift.y + gift.height / 2];
    expect(x).toBeGreaterThan(icon.x + icon.width / 2);
    expect(y).toBeLessThan(icon.y + icon.height / 2);
    expect(
      await dot(page).evaluate((element) => {
        const all = [element, element.parentElement as Element];
        return all.flatMap((one) => one.getAnimations()).length;
      }),
      'it never moves',
    ).toBe(0);
    await expect
      .poll(() => placesOfControls(page), { message: 'nothing moves for it' })
      .toEqual(tabs);
  });

  test('E04-REQ-25: is of the Member who won, and changing profile clears it for good', async ({
    page,
  }) => {
    await atHome(page);
    await win(page);

    await signOut(page);
    await profile(page, GIL).click();
    await typePin(page, PIN);
    await expect(home(page)).toBeVisible();
    await expect(backpackTab(page)).toBeVisible();
    await expect(dot(page)).toHaveCount(0);

    await signOut(page);
    await profile(page, NOA).click();
    await typePin(page, PIN);
    await expect(home(page)).toBeVisible();
    await expect(backpackTab(page)).toBeVisible();
    await expect(dot(page)).toHaveCount(0);
  });

  test('E04-REQ-25: a win answered when another Member has entered is not theirs', async ({
    page,
  }) => {
    await atHome(page, { canWin: true });
    const held = await holdOne(page, CARE, { server: true });
    await careKey(page, 'feed').click();
    await held.reached;
    await signOut(page);
    await profile(page, GIL).click();
    await typePin(page, PIN);
    await expect(nest(page)).toBeVisible();
    const ever = await watchFor(page, [...WON, LABELS.backpackNews]);
    const answered = answerOf(page, '/care');

    held.release();
    await answered;
    await page.waitForTimeout(500);

    await expect(backpackTab(page)).toBeVisible();
    expect(await ever()).toEqual([]);
  });

  test('E04-REQ-25: stays for the same Member who signs out and in again', async ({ page }) => {
    await atHome(page);
    await win(page);

    await signOut(page);
    await profile(page, NOA).click();
    await typePin(page, PIN);

    await expect(home(page)).toBeVisible();
    await expect(newsTab(page)).toBeVisible();
    await expect(dot(page)).toHaveCount(1);
  });

  test('E04-REQ-25: stays in «Yo» and back, and not after a reload: nothing is stored', async ({
    page,
  }) => {
    await atHome(page);
    await win(page);
    await openMe(page);
    await backButton(page).click();
    await expect(newsTab(page)).toBeVisible();
    const stored = await page.evaluate(() =>
      JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie, history.state]),
    );
    for (const secret of [FIRST.id, 'granted', 'news']) expect(stored).not.toContain(secret);

    await page.reload();

    await expect(backpackTab(page)).toBeVisible();
    await expect(dot(page)).toHaveCount(0);
  });
});

/** Where the word itself starts, which need not have an element of its own. */
const topOfWord = (control: Locator, word: string) =>
  control.evaluate((element, wanted) => {
    const words = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      if (words.currentNode.nodeValue?.trim() !== wanted) continue;
      const range = document.createRange();
      range.selectNodeContents(words.currentNode);
      return range.getBoundingClientRect().top;
    }
    throw new Error(`the word «${wanted}» is not there`);
  }, word);

test.describe('where the bar is', () => {
  for (const [what, seed, main] of [
    ['without a Carogotchi', null, nest],
    ['with an egg', { warmth: 2 }, warmKey],
    ['with one about to hatch', { warmth: 5 }, hatchButton],
    ['with a baby', { name: PET, stats: MIDDLE }, (page: Page) => careKey(page, 'feed')],
  ] as const) {
    test(`E04-REQ-21: in Casa ${what}, and in Mochila from there`, async ({ page }) => {
      if (seed) givePet(NOA, seed);
      await enter(page);
      await expect(main(page)).toBeVisible();
      await expectBar(page, 'Casa');

      await openBackpack(page);

      await expectBar(page, 'Mochila');
      await expect(empty(page)).toBeVisible();
    });
  }

  test('E04-REQ-21, E06-REQ-18, E08-REQ-16: five tabs, icon over word, the same width, and not a `tablist`', {
    tag: '@desktop',
  }, async ({ page }) => {
    await atHome(page);

    await expect(page.getByRole('tablist')).toHaveCount(0);
    await expect(page.getByRole('tab')).toHaveCount(0);
    const boxes = [];
    for (const [one, word] of [
      [homeTab(page), LABELS.home],
      [backpackTab(page), LABELS.backpack],
      [clanTab(page), LABELS.clanTab],
      [wallTab(page), LABELS.wall],
      [carodexTab(page), LABELS.carodex],
    ] as const) {
      const icon = one.locator('svg');
      await expect(icon).toHaveCount(1);
      await expect(icon).toHaveAttribute('aria-hidden', 'true');
      const drawn = await icon.boundingBox();
      await expect(one.getByText(word, { exact: true })).toBeVisible();
      expect(drawn).toMatchObject({ width: 32, height: 32 });
      expect((drawn?.y ?? 0) + 32).toBeLessThanOrEqual((await topOfWord(one, word)) + 1);
      boxes.push(await one.boundingBox());
    }
    const [first, ...others] = boxes;
    let left = first?.x ?? 0;
    for (const box of others) {
      expect(Math.abs((first?.width ?? 0) - (box?.width ?? 0))).toBeLessThanOrEqual(1);
      expect(left).toBeLessThan(box?.x ?? 0);
      left = box?.x ?? 0;
    }
    // Each is a fifth of the bar.
    const last = boxes.at(-1);
    const whole = (last?.x ?? 0) + (last?.width ?? 0) - (first?.x ?? 0);
    expect(Math.abs((first?.width ?? 0) - whole / 5)).toBeLessThanOrEqual(1);
  });

  test('E04-REQ-21: the current tab is told by `sun` and by more than its colour', async ({
    page,
  }) => {
    await atHome(page);
    const sun = await tokenColour(page, 'sun');
    const marks = {
      casa: await marksOf(homeTab(page)),
      backpack: await marksOf(backpackTab(page)),
    };
    await expect(homeTab(page)).toHaveCSS('background-color', sun);
    await expect(backpackTab(page)).not.toHaveCSS('background-color', sun);
    expect(marks.casa).not.toBe(marks.backpack);

    await openBackpack(page);

    await expect(backpackTab(page)).toHaveCSS('background-color', sun);
    await expect(homeTab(page)).not.toHaveCSS('background-color', sun);
    expect(await marksOf(homeTab(page))).not.toBe(marks.casa);
    expect(await marksOf(backpackTab(page))).not.toBe(marks.backpack);
  });

  test('E04-REQ-21: not before entering, nor in the first read of Casa', async ({ page }) => {
    give();
    await page.goto('/');
    await expectNoBar(page);
    await redeemCode(page, FAMILY.code);
    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    await expectNoBar(page);
    await profile(page, NOA).click();
    await expect(heading(page, LABELS.writePin)).toBeVisible();
    await expectNoBar(page);
    const held = await holdOne(page, LIST);
    await typePin(page, PIN);
    await held.reached;
    await expect(said(page, LABELS.loading)).toBeVisible();
    await expectNoBar(page);

    held.release();

    await expectBar(page, 'Casa');
  });

  test('E04-REQ-21: not in «Yo» nor in the administration of a Family', async ({ page }) => {
    makeFamilyAdmin(NOA);
    await atHome(page);
    await openMe(page);
    await expectNoBar(page);
    await backButton(page).click();
    await expectBar(page, 'Casa');

    await openMyFamily(page);

    await expectNoBar(page);
  });

  test('E04-REQ-21: not while it is named, hatches or grows', async ({ page }) => {
    givePet(NOA, { warmth: 5 });
    await enter(page);
    await expect(hatchButton(page)).toBeVisible();
    await openNaming(page);
    await expectNoBar(page);
    const held = await holdOne(page, HATCH, { server: true });
    await petName(page).fill(PET);
    await readyButton(page).click();
    await held.reached;
    await expect(nameScreen(page)).toBeVisible();
    await expectNoBar(page);
    held.release();
    await expect(newSpeciesScreen(page)).toBeVisible();
    await expectNoBar(page);
    await closeNewSpecies(page);
    await expect(baby(page, PET)).toBeVisible();
    await expectBar(page, 'Casa');

    give({ growthMinutes: MINUTES_TO_GROW });
    await page.reload();
    await growButton(page).click();
    await expect(grownHeading(page)).toBeVisible();
    await expectNoBar(page);
    await okayButton(page).click();
    await expectBar(page, 'Casa');
  });
});

test.describe('moving', () => {
  test('E04-REQ-21: the back of the browser goes from Mochila to Casa', async ({ page }) => {
    await atHome(page);
    await openBackpack(page);
    await expect(backButton(page)).toHaveCount(0);

    await page.goBack();

    await expect(home(page)).toBeVisible();
    await expect(careKey(page, 'feed')).toBeVisible();
    await expectBar(page, 'Casa');
  });

  test('E04-REQ-21: going to and fro does not pile up steps to go back through', async ({
    page,
  }) => {
    await atHome(page);
    const start = await page.evaluate(() => history.length);

    for (let times = 0; times < 4; times += 1) {
      await openBackpack(page);
      await homeTab(page).click();
      await expect(home(page)).toBeVisible();
    }

    expect(await page.evaluate(() => history.length)).toBeLessThanOrEqual(start + 1);
    await openBackpack(page);
    await page.goBack();
    await expect(home(page)).toBeVisible();
  });

  test('E04-REQ-21: the current tab does nothing', async ({ page }) => {
    await atHome(page);
    giveItems(NOA, { [FIRST.id]: 1 });
    const length = () => page.evaluate(() => history.length);
    const start = await length();

    await homeTab(page).click();
    await expectBar(page, 'Casa');
    expect(await length()).toBe(start);

    await openBackpack(page);
    await expect(tile(page, FIRST, 1)).toBeVisible();
    const [reads, inside] = [listReads(page), await length()];
    await backpackTab(page).click();
    await page.waitForTimeout(300);

    await expectBar(page, 'Mochila');
    await expect(tile(page, FIRST, 1)).toBeVisible();
    expect(await length()).toBe(inside);
    expect(reads).toEqual([]);
  });

  test('E04-REQ-21: «Yo» opens from Mochila, and both ways back return to it', async ({ page }) => {
    await atHome(page);
    await openBackpack(page);

    await openMe(page);
    await backButton(page).click();
    await expect(backpack(page)).toBeVisible();
    await openMe(page);
    await page.goBack();

    await expect(backpack(page)).toBeVisible();
    await expectBar(page, 'Mochila');
  });

  test('E04-REQ-21, E04-REQ-19: a session that ends in Mochila asks for the PIN and returns there', async ({
    page,
  }) => {
    give();
    giveItems(NOA, { [FIRST.id]: 2 });
    await enter(page);
    await openBackpack(page);
    await expect(tile(page, FIRST, 2)).toBeVisible();
    localSql(
      'DELETE FROM sessions WHERE member_id IN ' +
        `(SELECT id FROM members WHERE display_name = '${NOA}')`,
    );

    await comeBackToTheApp(page);
    await expect(heading(page, LABELS.writePin)).toBeVisible();
    await expect(page.getByText(FIRST.name, { exact: true })).toHaveCount(0);
    await expectNoBar(page);
    await typePin(page, PIN);

    await expect(backpack(page)).toBeVisible();
    await expect(tile(page, FIRST, 2)).toBeVisible();
  });

  test('E04-REQ-21: the tabs work while a command has no answer', async ({ page }) => {
    await atHome(page);
    const held = await holdOne(page, CARE);
    await careKey(page, 'feed').click();
    await held.reached;

    await openBackpack(page);
    await expect(empty(page)).toBeVisible();
    await homeTab(page).click();

    await expect(home(page)).toBeVisible();
    held.release();
  });
});

/** Seeds the pet first: it takes away what its Member had. */
async function atBackpack(page: Page, quantities: Readonly<Record<string, number>>) {
  give();
  giveItems(NOA, quantities);
  await enter(page);
  await openBackpack(page);
}

test.describe('Mochila', () => {
  test('E04-REQ-22, E04-REQ-26: one button for each item, in the order of the content', async ({
    page,
  }) => {
    const backwards = Object.fromEntries(Object.entries(ALL_NINE).reverse());
    await atBackpack(page, backwards);

    await expect(tiles(page)).toHaveCount(9);
    for (const [at, item] of ITEMS.entries()) {
      const one = tiles(page).nth(at);
      await expect(one).toHaveAccessibleName(LABELS.itemTile(item.name, at + 1));
      await expect(one.getByText(item.name, { exact: true })).toBeVisible();
      const figure = one.getByText(String(at + 1), { exact: true });
      await expect(figure).toBeVisible();
      expect(
        await figure.evaluate((element) => !!element.closest('[aria-hidden="true"]')),
        'the figure is in the name of the button',
      ).toBe(true);
      await expect(figure).toHaveCSS('font-family', /^["']?Atkinson Hyperlegible/);
      await expect(figure).toHaveCSS('font-weight', '700');
    }
    await expectNumericFigures(page);
    await expect(page.getByRole('listitem')).toHaveCount(9);
  });

  test('E04-REQ-22, E04-REQ-27: paints the nine drawings of 16×16 at ×3, with their colours', {
    tag: '@desktop',
  }, async ({ page }) => {
    await atBackpack(page, ALL_NINE);
    await expect(tiles(page)).toHaveCount(9);

    for (const [at, { id }] of ITEMS.entries()) {
      const icon = tiles(page).nth(at).locator('svg');
      await expect(icon).toHaveCount(1);
      expect(await icon.boundingBox(), id).toMatchObject({ width: 48, height: 48 });
      await expect(icon).toHaveAttribute('aria-hidden', 'true');
      expect(await drawingOf(icon, 16), id).toEqual(ITEM_ICONS[id]);
    }
  });

  test('E04-REQ-22: the heading is seen, and «Yo» is over it', { tag: '@desktop' }, async ({
    page,
  }) => {
    await atBackpack(page, { [FIRST.id]: 1 });

    await expectInSight(backpack(page));
    const [me, title] = [await meButton(page).boundingBox(), await backpack(page).boundingBox()];
    const first = await tile(page, FIRST, 1).boundingBox();
    expect(me?.y).toBeLessThanOrEqual(title?.y ?? 0);
    expect(title?.y).toBeLessThan(first?.y ?? 0);
  });

  test('E04-REQ-23: empty, it says so and takes to Casa', async ({ page }) => {
    await atBackpack(page, {});

    await expect(empty(page)).toBeVisible();
    await expect(list(page)).toHaveCount(0);
    await expect(retry(page)).toHaveCount(0);
    await expect(goHome(page)).toBeVisible();

    await goHome(page).click();

    await expect(home(page)).toBeVisible();
    await expectBar(page, 'Casa');
    await openBackpack(page);
    await page.goBack();
    await expect(home(page), 'it went back, and did not add a step').toBeVisible();
  });

  test('E04-REQ-23: what has run out is as if it had never been there', async ({ page }) => {
    await atBackpack(page, { [FIRST.id]: 0 });

    await expect(empty(page)).toBeVisible();
    await expect(page.getByText(FIRST.name, { exact: true })).toHaveCount(0);
  });

  test('E04-REQ-22: an item that this web does not have is not shown', async ({ page }) => {
    const { errors, expect401 } = watchConsole(page);
    expect401(...FIRST_VISIT);
    give();
    giveItems(NOA, { [FIRST.id]: 1 });
    await enter(page);
    await alterNext(page, ITEMS_PATH, (body) => ({
      ...body,
      items: [
        { itemId: 'del-futuro', quantity: 4 },
        { itemId: FIRST.id, quantity: 1 },
      ],
    }));
    const answered = answerOf(page, ITEMS_PATH);

    await openBackpack(page);
    // Casa had already read one without it.
    await answered;
    await page.waitForTimeout(300);

    await expect(tile(page, FIRST, 1)).toBeVisible();
    await expect(tiles(page)).toHaveCount(1);
    await expect(page.getByText('del-futuro')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

test.describe('Mochila with only what this web does not know', () => {
  test('E04-REQ-22, E04-REQ-23: it is an empty Mochila', async ({ page }) => {
    give();
    await enter(page);
    await alterNext(page, ITEMS_PATH, (body) => ({
      ...body,
      items: [{ itemId: 'del-futuro', quantity: 4 }],
    }));
    const answered = answerOf(page, ITEMS_PATH);

    await openBackpack(page);
    // Casa had already read an empty one.
    await answered;
    await page.waitForTimeout(300);

    await expect(empty(page)).toBeVisible();
    await expect(goHome(page)).toBeVisible();
    await expect(list(page)).toHaveCount(0);
    await expect(page.getByText('del-futuro')).toHaveCount(0);
  });
});

test.describe('reading the list', () => {
  test('E04-REQ-23: loading is not empty: boxes, and words for a screen reader', async ({
    page,
  }) => {
    give();
    giveItems(NOA, { [FIRST.id]: 3 });
    // That of Casa too: with the list already read there is nothing to load.
    const release = await hold(page, ITEMS_PATH);
    await enter(page);
    const ever = await watchFor(page, [LABELS.emptyBackpack, LABELS.actionFailed]);

    await openBackpack(page);

    await expect(announced(page, LABELS.loading)).toBeAttached();
    await expect(tiles(page)).toHaveCount(0);
    await expect(retry(page)).toHaveCount(0);
    await expectBar(page, 'Mochila');
    release();
    await expect(tile(page, FIRST, 3)).toBeVisible();
    expect(await ever()).toEqual([]);
  });

  test('E04-REQ-23: after 10 s without an answer it offers «Reintentar», which reads it', async ({
    page,
  }) => {
    give();
    giveItems(NOA, { [FIRST.id]: 3 });
    await page.clock.install();
    let slow = true;
    // Neither that of Casa nor the first one of Mochila is ever answered.
    await page.route(`**${ITEMS_PATH}`, (route) => (slow ? undefined : route.continue()));
    await enter(page);
    await openBackpack(page);

    await page.clock.runFor(9000);
    await expect(retry(page)).toHaveCount(0);
    await page.clock.runFor(1500);
    await expect(retry(page)).toBeVisible();
    await expect(empty(page)).toHaveCount(0);
    slow = false;
    await retry(page).click();

    await expect(tile(page, FIRST, 3)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
  });

  for (const [how, fail] of [
    ['the network fails', { abort: true }],
    ['the server fails', { status: 500 }],
  ] as const) {
    test(`E04-REQ-23: when ${how}, «No ha podido ser» and «Reintentar», and not that it is empty`, async ({
      page,
    }) => {
      give();
      giveItems(NOA, { [FIRST.id]: 3 });
      await page.route(`**${ITEMS_PATH}`, (route) =>
        'abort' in fail ? route.abort() : route.fulfill(failure(fail.status, 'internal')),
      );
      await enter(page);
      const ever = await watchFor(page, [LABELS.emptyBackpack]);

      await openBackpack(page);

      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await expect(retry(page)).toBeVisible();
      await expect(tiles(page)).toHaveCount(0);
      await expectBar(page, 'Mochila');
      await page.unroute(`**${ITEMS_PATH}`);
      await retry(page).click();
      await expect(tile(page, FIRST, 3)).toBeVisible();
      await expect(said(page, LABELS.actionFailed)).toHaveCount(0);
      expect(await ever()).toEqual([]);
    });
  }

  test('E04-REQ-22: what was read before is shown at once, also if the next read fails', async ({
    page,
  }) => {
    await atBackpack(page, { [FIRST.id]: 3 });
    await expect(tile(page, FIRST, 3)).toBeVisible();
    await homeTab(page).click();
    await expect(home(page)).toBeVisible();
    let failed = 0;
    await page.route(`**${ITEMS_PATH}`, async (route) => {
      await route.abort();
      failed += 1;
    });

    await openBackpack(page);

    await expect(tile(page, FIRST, 3)).toBeVisible();
    await expect.poll(() => failed).toBeGreaterThan(0);
    await page.waitForTimeout(300);
    await expect(tile(page, FIRST, 3)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
  });

  test('E04-REQ-18 (D-E04-32): the reads of Casa never renew the session, entering does and coming back does not', async ({
    page,
  }) => {
    give();
    const reads = listReads(page);
    await enter(page);
    await expect.poll(() => reads.length).toBeGreaterThan(0);
    const opened = reads.length;
    await comeBackToTheApp(page);
    await expect.poll(() => reads.length).toBeGreaterThan(opened);
    await page.waitForTimeout(500);
    expect(new Set(reads)).toEqual(new Set(['auto']));

    const before = reads.length;
    await openBackpack(page);
    await expect(empty(page)).toBeVisible();
    await expect.poll(() => reads.length).toBeGreaterThan(before);
    expect(reads.slice(before)).toEqual([undefined]);
    giveItems(NOA, { [FIRST.id]: 2 });
    await comeBackToTheApp(page);

    await expect(tile(page, FIRST, 2)).toBeVisible();
    expect(reads.length).toBeGreaterThan(before + 1);
    expect(new Set(reads.slice(before + 1))).toEqual(new Set(['auto']));
  });

  test('E04-REQ-18: an answer with an earlier `serverNow` is dropped', async ({ page }) => {
    await atBackpack(page, { [FIRST.id]: 3 });
    await expect(tile(page, FIRST, 3)).toBeVisible();
    const now = await page.evaluate(
      async (to) =>
        (
          (await (await fetch(to, { headers: { 'x-refresh': 'auto' } })).json()) as {
            serverNow: number;
          }
        ).serverNow,
      ITEMS_PATH,
    );
    let served = 0;
    const answer = async (later: number, quantity: number) => {
      await page.unroute(`**${ITEMS_PATH}`);
      await page.route(`**${ITEMS_PATH}`, async (route) => {
        const response = await route.fetch();
        const body = (await response.json()) as object;
        const items = [{ itemId: FIRST.id, quantity }];
        await route.fulfill({ response, json: { ...body, serverNow: now + later, items } });
        served += 1;
      });
      served = 0;
      await comeBackToTheApp(page);
      await expect.poll(() => served).toBeGreaterThan(0);
    };

    await answer(60_000, 5);
    await expect(tile(page, FIRST, 5)).toBeVisible();
    await answer(30_000, 1);
    // Time for the page to paint what it has just read, if it wrongly did.
    await page.waitForTimeout(500);

    await expect(tile(page, FIRST, 5)).toBeVisible();
  });
});

test.describe('the backpack of another Member (D-E04-26, INV-1)', () => {
  test('E04-REQ-20: an answer that comes after the profile has changed is not shown', async ({
    page,
  }) => {
    give();
    giveItems(NOA, { [FIRST.id]: 7 });
    await enter(page);
    const held = await holdOne(page, ITEMS_PATH, { server: true });
    await openBackpack(page);
    await held.reached;

    await signOut(page);
    await profile(page, GIL).click();
    await typePin(page, PIN);
    await expect(nest(page)).toBeVisible();
    const ever = await watchFor(page, [LABELS.itemTile(FIRST.name, 7)]);
    held.release();
    await openBackpack(page);

    await expect(empty(page)).toBeVisible();
    await page.waitForTimeout(500);
    await expect(empty(page)).toBeVisible();
    expect(await ever()).toEqual([]);
  });

  test('E04-REQ-20: nor what the first one had, while the list of the second is read', async ({
    page,
  }) => {
    await atBackpack(page, { [FIRST.id]: 7 });
    await expect(tile(page, FIRST, 7)).toBeVisible();
    await signOut(page);
    // From here on: the Casa of the second one reads it too.
    const release = await hold(page, ITEMS_PATH);
    await profile(page, GIL).click();
    await typePin(page, PIN);
    await expect(nest(page)).toBeVisible();
    const ever = await watchFor(page, [LABELS.itemTile(FIRST.name, 7)]);

    await openBackpack(page);

    await expect(announced(page, LABELS.loading)).toBeAttached();
    expect(await ever()).toEqual([]);
    release();
    await expect(empty(page)).toBeVisible();
    expect(await ever()).toEqual([]);
  });

  /** Noa's Mochila stays in `page` while Noa leaves and Gil enters in another tab. */
  async function gilEnters(page: Page) {
    // Without this answer the tab cannot learn from «Yo» that the session is now of Gil.
    await page.route('**/api/me', (route) => route.abort());
    const other = await page.context().newPage();
    await other.goto('/');
    await expect(home(other)).toBeVisible();
    await signOut(other);
    await profile(other, GIL).click();
    await typePin(other, PIN);
    await expect(nest(other)).toBeVisible();
  }

  test('E04-REQ-20: a tab left open does not take the list of the other as its own', async ({
    page,
  }) => {
    await atBackpack(page, { [FIRST.id]: 7 });
    giveItems(GIL, { [SECOND.id]: 5 });
    await expect(tile(page, FIRST, 7)).toBeVisible();
    await gilEnters(page);
    const ever = await watchFor(page, [LABELS.itemTile(SECOND.name, 5)]);

    await comeBackToTheApp(page);

    // As in Casa: neither the old screen nor that of the other, but a way to start again.
    await expect(retry(page)).toBeVisible();
    await expect(tile(page, FIRST, 7)).toHaveCount(0);
    expect(await ever()).toEqual([]);
    await page.unroute('**/api/me');
    await retry(page).click();
    await expect(tabBar(page)).toBeVisible();
    await expect(page.getByText(NOA, { exact: true })).toHaveCount(0);
    await openBackpackOf(page, SECOND, 5);
  });

  /** Mochila of whoever is now in the session, wherever the page has started again. */
  async function openBackpackOf(page: Page, item: Item, quantity: number) {
    if (!(await backpack(page).isVisible())) await openBackpack(page);
    await expect(tile(page, item, quantity)).toBeVisible();
    await expect(tiles(page)).toHaveCount(1);
  }

  test('E04-REQ-20: the first read of a tab left open is not shown either', async ({ page }) => {
    await atHome(page);
    giveItems(GIL, { [SECOND.id]: 5 });
    await gilEnters(page);
    // Nor from a refresh of Casa: only the list of items can tell.
    await page.route(`**${LIST}`, (route) => route.abort());
    const ever = await watchFor(page, [LABELS.itemTile(SECOND.name, 5)]);

    await backpackTab(page).click();

    await expect(retry(page)).toBeVisible();
    expect(await ever()).toEqual([]);
  });
});

/** What E04-REQ-60 says of each one, in the order in which it is seen. */
const SHEETS: Readonly<Record<string, readonly (readonly ['Comida' | 'Alegría', number])[]>> = {
  baya: [['Comida', 3]],
  galleta: [
    ['Comida', 2],
    ['Alegría', 1],
  ],
  sopa: [['Comida', 5]],
  pelota: [['Alegría', 3]],
  peonza: [['Alegría', 2]],
  cometa: [['Alegría', 5]],
  tirita: [],
  jarabe: [],
  infusion: [],
};

test.describe('the sheet of an item', () => {
  test('E04-REQ-60, E04-REQ-48: what each of the nine is for, how many there are, «Usar» and «Regalar»', {
    tag: '@desktop',
  }, async ({ page }) => {
    await atBackpack(page, ALL_NINE);

    expect(ITEMS.map(({ id }) => id)).toEqual(Object.keys(SHEETS));
    for (const [at, item] of ITEMS.entries()) {
      const sheet = await openSheet(page, item, at + 1);
      await expect(sheet.getByRole('heading', { name: item.name, exact: true })).toBeVisible();
      await expect(sheet.getByText(LABELS.youHave(at + 1), { exact: true })).toBeVisible();
      const rows = SHEETS[item.id] ?? [];
      const heard = (text: string) =>
        sheet.getByText(text, { exact: true }).or(sheet.getByLabel(text, { exact: true }));
      for (const [meter, segments] of rows) {
        await expect(heard(LABELS.itemRaises(meter, segments)).first()).toBeAttached();
        await expect(sheet.getByText(`+${segments}`, { exact: true })).toBeVisible();
      }
      const words = (await sheet.textContent()) ?? '';
      expect(words.match(/\+\d/g) ?? [], item.id).toEqual(rows.map(([, count]) => `+${count}`));
      if (rows.length === 0) await expect(heard(LABELS.itemHeals).first()).toBeVisible();
      else expect(words, item.id).not.toContain(LABELS.itemHeals);
      expect(words, 'what a toy costs is not said').not.toContain(LABELS.meters.energy);
      const buttons = sheet.getByRole('button');
      await expect(buttons).toHaveCount(3);
      await expect(buttons.nth(0)).toHaveAccessibleName(LABELS.close);
      await expect(buttons.nth(1)).toHaveAccessibleName(LABELS.use);
      await expect(buttons.nth(2)).toHaveAccessibleName(LABELS.give);
      const drawing = sheet.locator('svg').first();
      expect(await drawing.boundingBox(), item.id).toMatchObject({ width: 48, height: 48 });
      expect(await drawingOf(drawing, 16), item.id).toEqual(ITEM_ICONS[item.id]);
      await closeSheet(page, item).click();
      await expect(sheet).toHaveCount(0);
    }
  });

  for (const [how, leave] of [
    ['«Cerrar»', (page: Page) => closeSheet(page, SECOND).click()],
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E04-REQ-60, E04-REQ-26: ${how} closes it, stays in Mochila and gives the focus back`, async ({
      page,
    }) => {
      await atBackpack(page, { [FIRST.id]: 1, [SECOND.id]: 2 });
      await openSheet(page, SECOND, 2);

      await leave(page);

      await expect(itemSheet(page, SECOND)).toHaveCount(0);
      await expect(backpack(page)).toBeVisible();
      await expect(tile(page, SECOND, 2)).toBeFocused();
      await page.goBack();
      await expect(home(page), 'the sheet leaves no step behind').toBeVisible();
    });
  }

  test('E04-REQ-60, E04-REQ-48: opens with the focus on «Usar», which does not leave the sheet', {
    tag: '@desktop',
  }, async ({ page }) => {
    await atBackpack(page, { [FIRST.id]: 1, [SECOND.id]: 2 });
    await tabTo(page, tile(page, FIRST, 1));

    await page.keyboard.press('Enter');

    await expect(button(itemSheet(page, FIRST), LABELS.use)).toBeFocused();
    for (const pressed of ['Tab', 'Tab', 'Tab', ...Array<string>(4).fill('Shift+Tab')]) {
      await page.keyboard.press(pressed);
      // The browser itself may take a turn between the last and the first.
      const outside = await page.evaluate(() => {
        const { activeElement } = document;
        return (
          !!activeElement?.closest('main, nav, ul') &&
          !activeElement.closest('dialog, [role="dialog"]')
        );
      });
      expect(outside, `after ${pressed}`).toBe(false);
    }
    await tabTo(page, closeSheet(page, FIRST));
    await page.keyboard.press('Space');
    await expect(tile(page, FIRST, 1)).toBeFocused();
  });

  test('E04-REQ-60: a new list changes «Tienes», and without any left it closes', async ({
    page,
  }) => {
    await atBackpack(page, { [FIRST.id]: 1, [SECOND.id]: 2 });
    const sheet = await openSheet(page, SECOND, 2);
    giveItems(NOA, { [FIRST.id]: 1, [SECOND.id]: 3 });

    await comeBackToTheApp(page);
    await expect(sheet.getByText(LABELS.youHave(3), { exact: true })).toBeVisible();
    giveItems(NOA, { [FIRST.id]: 1 });
    await comeBackToTheApp(page);

    await expect(sheet).toHaveCount(0);
    await expect(tiles(page)).toHaveCount(1);
    await expectFocusSomewhere(page);
    await page.goBack();
    await expect(home(page), 'the sheet leaves no step behind').toBeVisible();
  });

  test('E04-REQ-60: opens and closes without a connection', async ({ page }) => {
    await atBackpack(page, { [FIRST.id]: 1 });
    await expect(tile(page, FIRST, 1)).toBeVisible();
    await page.context().setOffline(true);
    await expectOfflineBand(page);

    await openSheet(page, FIRST, 1);
    await closeSheet(page, FIRST).click();

    await expect(itemSheet(page, FIRST)).toHaveCount(0);
    await page.context().setOffline(false);
  });

  for (const [width, height, doubled] of [
    [360, 740, false],
    [320, 640, true],
    [740, 360, false],
    [1280, 800, false],
  ] as const) {
    test(`E04-REQ-60: at ${width}×${height}${doubled ? ' with text at 200 %' : ''} it is at the bottom, 80 % high at most, and all of it can be read`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      if (doubled) await doubleTextSize(page);
      // The one with two rows.
      const item = ITEMS.find(({ effect }) => 'food' in effect && 'happiness' in effect) as Item;
      await atBackpack(page, { [item.id]: 12 });

      const sheet = await openSheet(page, item, 12);

      await expect
        .poll(() =>
          sheet.evaluate((element) => {
            const { top, bottom } = element.getBoundingClientRect();
            return {
              under: Math.round(window.innerHeight - bottom),
              low: (bottom - top) / window.innerHeight <= 0.801,
            };
          }),
        )
        .toEqual({ under: 0, low: true });
      await expectInSight(closeSheet(page, item));
      await expectUncut(sheet.getByRole('heading', { name: item.name, exact: true }));
      for (const text of [LABELS.youHave(12), '+2', '+1']) {
        const line = sheet.getByText(text, { exact: true });
        await bringIntoView(line);
        await expectInSight(line);
      }
      await expectInSight(closeSheet(page, item));
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
      await expectNumericFigures(page);
    });
  }
});

test.describe('layout', () => {
  test('E04-REQ-21: at 360×740 the bar is at the bottom and every key of Casa is over it', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await atHome(page);

    const place = await placeOfBar(page);
    expect(place.under).toBe(0);
    expect(place.height).toBeGreaterThanOrEqual(64);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    for (const key of KEYS) await expectInSight(careKey(page, key));
    for (const one of await page.getByRole('meter').all()) {
      await expect(one).toBeInViewport({ ratio: 1 });
    }
    await expectApart(
      tabBar(page),
      KEYS.map((key) => careKey(page, key)),
    );
    await expectNothingDimmed(page);
    await expectRoom(page);
  });

  for (const [what, seed] of [
    ['the main button of the nest', null],
    ['«Calor» and «¡Va a nacer!»', { warmth: 5 }],
  ] as const) {
    test(`E04-REQ-21: at 360×740 ${what} can be reached over the bar`, { tag: '@desktop' }, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      if (seed) givePet(NOA, seed);
      await enter(page);
      await expectBar(page, 'Casa');

      for (const one of seed ? [warmKey(page), hatchButton(page)] : [adoptButton(page)]) {
        await expectInSight(one);
        await expectApart(tabBar(page), [one]);
      }
    });
  }

  test('E04-REQ-21: over 480 px high it stays with any scroll, and the last tile goes over it', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    await atBackpack(page, ALL_NINE);
    await expect(tiles(page)).toHaveCount(9);
    expect((await placeOfBar(page)).under).toBe(0);

    await scrollDown(page);

    expect(await page.evaluate(() => window.scrollY), 'control: it scrolls').toBeGreaterThan(0);
    expect((await placeOfBar(page)).under).toBe(0);
    await expectInSight(tiles(page).last());
    await expectApart(tabBar(page), [tiles(page).last()]);
  });

  for (const [width, height] of [
    [740, 360],
    [320, 479],
  ] as const) {
    test(`E04-REQ-21: at ${width}×${height} it is at the end of the page and scrolls with it`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await atHome(page);
      const start = await placeOfBar(page);
      expect(start.top, 'under the fold').toBeGreaterThan(height);

      await scrollDown(page);

      const end = await placeOfBar(page);
      expect(end.top).toBeLessThan(start.top);
      expect(end.under).toBe(0);
      await expectApart(
        tabBar(page),
        KEYS.map((key) => careKey(page, key)),
      );
      await backpackTab(page).click();
      await expect(backpack(page)).toBeVisible();
    });
  }

  for (const [width, height] of [
    [320, 640],
    [360, 740],
    [1280, 800],
  ] as const) {
    test(`E04-REQ-21, E04-REQ-22: at ${width} px with text at 200 % both words fit and nothing is cut`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await doubleTextSize(page);
      await atBackpack(page, ALL_NINE);
      await expect(tiles(page)).toHaveCount(9);

      for (const [one, word] of [
        [homeTab(page), LABELS.home],
        [backpackTab(page), LABELS.backpack],
      ] as const) {
        const text = one.getByText(word, { exact: true });
        await expectUncut(text);
        await expectWholeWords(text);
        const box = await one.boundingBox();
        expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(48);
      }
      expect((await placeOfBar(page)).under).toBe(0);
      for (const item of ITEMS) {
        const name = list(page).getByText(item.name, { exact: true });
        await expectUncut(name);
        await expectWholeWords(name);
      }
      await expectRoom(page);
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
    });
  }

  for (const [width, columns, doubled] of [
    [320, 3, false],
    [360, 3, false],
    [420, 4, false],
    [320, 2, true],
    [360, 2, true],
    [420, 2, true],
  ] as const) {
    test(`E04-REQ-22: at ${width} px${doubled ? ' with text at 200 %' : ''}, ${columns} columns`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height: 740 });
      if (doubled) await doubleTextSize(page);
      await atBackpack(page, ALL_NINE);
      await expect(tiles(page)).toHaveCount(9);

      const rows = await rowsOfTiles(page);

      expect(
        rows.slice(0, -1).every((count) => count === columns),
        rows.join(', '),
      ).toBe(true);
      expect(rows.reduce((sum, count) => sum + count, 0)).toBe(9);
      await expectRoom(page);
    });
  }

  test('E04-REQ-22: a quantity of four figures is whole, inside its tile', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await atBackpack(page, { [FIRST.id]: 1234, [SECOND.id]: 1 });

    const one = tile(page, FIRST, 1234);
    const figure = one.getByText('1234', { exact: true });

    await expectUncut(figure);
    const [box, badge] = [await one.boundingBox(), await figure.boundingBox()];
    if (!box || !badge) throw new Error('it is not on screen');
    expect(badge.x).toBeGreaterThanOrEqual(box.x);
    expect(badge.x + badge.width).toBeLessThanOrEqual(box.x + box.width);
    await expectRoom(page);
  });

  test('E04-REQ-21: on a wide window the tabs keep the width of the app, in the middle', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await atHome(page);

    const [first, last] = [await homeTab(page).boundingBox(), await carodexTab(page).boundingBox()];
    if (!first || !last) throw new Error('the tabs are not on screen');
    const [left, right] = [first.x, last.x + last.width];
    expect(right - left).toBeLessThanOrEqual(421);
    expect(Math.abs((left + right) / 2 - 640)).toBeLessThanOrEqual(1);
    expect((await tabBar(page).boundingBox())?.width, 'the background is of the window').toBe(1280);
  });
});

test.describe('keyboard', () => {
  test('E04-REQ-26, E08-REQ-16: in Mochila the focus goes «Yo», the items by rows and the five tabs', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    await atBackpack(page, ALL_NINE);
    await expect(tiles(page)).toHaveCount(9);
    const order = [
      ...(await tiles(page).all()),
      homeTab(page),
      backpackTab(page),
      clanTab(page),
      wallTab(page),
      carodexTab(page),
    ];

    await tabTo(page, meButton(page));

    for (const next of order) {
      await page.keyboard.press('Tab');
      await expect(next).toBeFocused();
      // Nothing that has the focus is under the bar.
      await expectInSight(next);
    }
  });

  test('E04-REQ-26: the tabs work with the keyboard, and the focus is not lost', {
    tag: '@desktop',
  }, async ({ page }) => {
    await atHome(page);
    await tabTo(page, backpackTab(page));
    await page.keyboard.press('Enter');
    await expect(backpack(page)).toBeVisible();
    await expectFocusSomewhere(page);

    await tabTo(page, homeTab(page));
    await page.keyboard.press('Space');

    await expect(home(page)).toBeVisible();
    await expectFocusSomewhere(page);
  });

  test('E04-REQ-26: a list that is read again does not move the focus', async ({ page }) => {
    await atBackpack(page, { [FIRST.id]: 1, [THIRD.id]: 1 });
    await tabTo(page, tile(page, THIRD, 1));
    // One more tile before it, and another figure in its name.
    giveItems(NOA, { [FIRST.id]: 1, [SECOND.id]: 1, [THIRD.id]: 2 });

    await comeBackToTheApp(page);

    await expect(tiles(page)).toHaveCount(3);
    await expect(tile(page, THIRD, 2)).toBeFocused();
  });
});

test.describe('less motion, forced colours and no connection', () => {
  for (const [how, set] of WAYS) {
    test(`E04-REQ-25, E04-REQ-60: with ${how} nothing moves: the bar, the dot, Mochila and a sheet`, async ({
      page,
    }) => {
      await set(page);
      give();
      giveItems(NOA, { [FIRST.id]: 1 });
      await enter(page);
      await winNext(page, CARE, FIRST);
      // «Baño» never opens a sheet, and there is food in the backpack.
      await careKey(page, 'clean').click();
      await expect(newsTab(page)).toBeVisible();
      await expectStill(page);

      await openBackpack(page);
      await expect(tiles(page)).toHaveCount(1);
      await expectStill(page);
      await tiles(page).first().click();
      await expect(itemSheet(page, FIRST)).toBeVisible();
      await expectStill(page);
    });
  }

  test('E04-REQ-21, E04-REQ-22: with forced colours the current tab and the tiles are still told', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await atBackpack(page, { [FIRST.id]: 3 });
    await expect(tile(page, FIRST, 3)).toBeVisible();

    expect(await marksOf(backpackTab(page))).not.toBe(await marksOf(homeTab(page)));
    for (const [what, target] of [
      ['the bar', tabBar(page)],
      ['a tile', tile(page, FIRST, 3)],
    ] as const) {
      const line = await target.evaluate((element) => {
        const { borderTopStyle, borderTopWidth } = getComputedStyle(element);
        return borderTopStyle !== 'none' && Number.parseFloat(borderTopWidth) > 0;
      });
      expect(line, `${what} has a line of its own`).toBe(true);
    }
    await expect(tile(page, FIRST, 3).locator('svg')).toBeVisible();
  });

  test('E04-REQ-21, E04-REQ-22: without a connection the tabs work and what was read is there', async ({
    page,
  }) => {
    await atBackpack(page, { [FIRST.id]: 3 });
    await expect(tile(page, FIRST, 3)).toBeVisible();

    await page.context().setOffline(true);
    await expectOfflineBand(page);
    await homeTab(page).click();
    await expect(home(page)).toBeVisible();
    await expect(careKey(page, 'feed')).toBeVisible();
    await openBackpack(page);

    await expect(tile(page, FIRST, 3)).toBeVisible();
    await expect(backpackTab(page)).not.toHaveAttribute('aria-disabled', 'true');
    await expectNothingDimmed(page);
    await page.context().setOffline(false);
  });

  test('E04-REQ-23: a first visit without a connection fails, and reads it when it comes back', async ({
    page,
  }) => {
    give();
    giveItems(NOA, { [FIRST.id]: 3 });
    // Casa has not been able to read it either.
    await page.route(`**${ITEMS_PATH}`, (route) => route.abort());
    await enter(page);
    const ever = await watchFor(page, [LABELS.emptyBackpack]);
    await page.context().setOffline(true);
    await expectOfflineBand(page);
    await page.unroute(`**${ITEMS_PATH}`);

    await openBackpack(page);
    await expect(retry(page)).toBeVisible();
    await expect(tiles(page)).toHaveCount(0);
    await page.context().setOffline(false);

    await expect(tile(page, FIRST, 3)).toBeVisible();
    expect(await ever()).toEqual([]);
  });
});
