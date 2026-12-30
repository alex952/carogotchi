/**
 * Story 4.2: a Member uses items, from the keys of Casa and from Mochila. Screens in
 * `apps/api/test/CONTRACTS-4.2.md`; steps in `support/use-items.ts`; texts in `support/labels.ts`.
 * The two tests of CI are in `backpack.spec.ts`. The 400 ms of a double touch and the seconds of the
 * messages are counted on a stopped clock, and answers are held to look at what is in between.
 */

import {
  adoptButton,
  announced,
  CARE,
  failure,
  LIST,
  loseAnswer,
  retry,
  said,
  warmKey,
} from '../support/adoption';
import {
  alterNext,
  backpackTab,
  closeSheet,
  empty,
  expectApart,
  expectThreeSeconds,
  goHome,
  homeTab,
  ITEMS,
  ITEMS_PATH,
  type Item,
  itemSheet,
  listenFor,
  newsTab,
  openBackpack,
  openSheet,
  stopTheClock,
  tabBar,
  tabsReady,
  tile,
  tiles,
  untilSaid,
  watchFor,
  winNext,
  wonText,
} from '../support/backpack';
import {
  careKey,
  changePet,
  expectMeters,
  MIDDLE,
  PET,
  paintOf,
  storedCare,
} from '../support/care';
import { freshClanAdmin } from '../support/clan';
import { dialog, dialogButton } from '../support/clan-admin';
import { useOwnAddress } from '../support/client';
import { bringIntoView } from '../support/collection';
import {
  addFamily,
  addMembers,
  giveItems,
  givePet,
  type PetSeed,
  reachDailyLimit,
  removeFamily,
  takePetAway,
} from '../support/database';
import {
  button,
  doubleTextSize,
  heading,
  home,
  profile,
  signOut,
  tabTo,
  typePin,
} from '../support/entry';
import { expectDisabledStyle, expectOfflineBand } from '../support/entry-notices';
import { expectStill, expectUncut, expectWholeWords, sidewaysScroll } from '../support/families';
import { addPet, headerName } from '../support/growth-names';
import { LABELS } from '../support/labels';
import { comeBackToTheApp, expectInSight, expectNumericFigures } from '../support/pin-session';
import { layer } from '../support/scene';
import { answerOf, holdOne, watchScene } from '../support/scene-states';
import { expect, type Locator, type Page, test } from '../support/test';
import {
  ALL_NINE,
  actionOf,
  anyCareSheet,
  ask,
  careSheet,
  caresOf,
  closeCareSheet,
  closeSessionsOf,
  countArrivals,
  enter,
  expectFocusKept,
  expectNothingBehind,
  FAMILY,
  FOOD,
  freeOption,
  GIL,
  gilEnters,
  give,
  ITEM_KEYS,
  itemOption,
  itemsOf,
  listRead,
  MEDICINE,
  NOA,
  no,
  OTHER_FOOD,
  openCareSheet,
  optionsOf,
  PIN,
  question,
  questionFor,
  readsOf,
  SICK,
  seedFor,
  stopped,
  storedStack,
  TOY,
  untilThere,
  useButton,
  usesOf,
  yes,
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

/** One item of each kind, for the tests that go through the three keys. */
const ONE_OF = { feed: FOOD, play: TOY, heal: MEDICINE } as const;
const RESULT = {
  feed: LABELS.results.feed,
  play: LABELS.results.play,
  heal: LABELS.healed,
} as const;
/** What is seen over the pet once the server confirms the action. */
const LAYER = { feed: 'crumbs', play: 'sparkle', heal: 'bandage' } as const;
/** From `seedFor`, after one item of `ONE_OF`, in segments. */
const RAISED = { feed: { food: 5 }, play: { happiness: 5 }, heal: { food: 3 } } as const;

/** The ways to ask for less motion. */
const WAYS = [
  ['prefers-reduced-motion', (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' })],
  [
    '«Menos movimiento»',
    (page: Page) => page.addInitScript(() => localStorage.setItem('less-motion', 'true')),
  ],
] as const;

/** Casa with that pet and those items, and the list already read. */
async function atHome(
  page: Page,
  quantities: Readonly<Record<string, number>>,
  seed: PetSeed = {},
) {
  give(seed);
  giveItems(NOA, quantities);
  await enter(page);
  await expect(page.getByRole('meter')).toHaveCount(4);
}

/** Mochila with those items, after Casa. */
async function atBackpack(
  page: Page,
  quantities: Readonly<Record<string, number>>,
  seed: PetSeed = {},
) {
  await atHome(page, quantities, seed);
  // It reads both as it opens. What a test changes next in the database must not reach them.
  const reads = Promise.all([listRead(page), answerOf(page, LIST)]);
  await openBackpack(page);
  await expect(tiles(page)).toHaveCount(Object.keys(quantities).length);
  await reads;
}

/** A touch on something that Playwright takes for disabled, because of its `aria-disabled`. */
async function touch(target: Locator) {
  // Forced, it does not wait for a sheet that is still coming up either.
  await stopped(target);
  await target.click({ force: true });
}

const quantityOf = (item: Item, member = NOA) => storedStack(member, item)?.quantity;

test.describe('which keys open a sheet', () => {
  for (const key of ITEM_KEYS) {
    test(`E04-REQ-44: «${LABELS.keys[key]}» with an item for it opens «${LABELS.careSheets[key]}» and sends nothing`, async ({
      page,
    }) => {
      await atHome(page, { [ONE_OF[key].id]: 2 }, seedFor(key));
      const sent = caresOf(page);

      const sheet = await openCareSheet(page, key);

      await expect(sheet.getByRole('heading', { name: LABELS.careSheets[key] })).toBeVisible();
      await expect(optionsOf(page, key)).toHaveCount(2);
      await page.waitForTimeout(500);
      expect(sent).toEqual([]);
    });

    test(`E04-REQ-47: «${LABELS.keys[key]}» with items only for the other keys acts at once`, async ({
      page,
    }) => {
      const others = ITEMS.filter((item) => actionOf(item) !== key);
      await atHome(page, Object.fromEntries(others.map(({ id }) => [id, 3])), seedFor(key));
      const sent = caresOf(page);

      await careKey(page, key).click();

      await expect(layer(page, LAYER[key])).toBeVisible();
      await expect(dialog(page)).toHaveCount(0);
      expect(sent).toMatchObject([{ action: key }]);
      expect(sent[0]).not.toHaveProperty('itemId');
    });
  }

  test('E04-REQ-44: «Baño», «Dormir» and «Arriba» never do, with every item in the backpack', async ({
    page,
  }) => {
    await atHome(page, ALL_NINE);
    const sent = caresOf(page);

    await careKey(page, 'clean').click();
    await expect(layer(page, 'bubbles')).toBeVisible();
    await careKey(page, 'sleep').click();
    await expect(careKey(page, 'wake')).toBeVisible();
    await careKey(page, 'wake').click();
    await expect(careKey(page, 'sleep')).toBeVisible();

    await expect(dialog(page)).toHaveCount(0);
    expect(sent.map(({ action }) => action)).toEqual(['clean', 'sleep', 'wake']);
    expect(sent.some((one) => 'itemId' in one)).toBe(false);
  });

  test('E04-REQ-44: nor «Calor», on an egg', async ({ page }) => {
    givePet(NOA, { warmth: 1 });
    giveItems(NOA, ALL_NINE);
    await enter(page);
    const sent = caresOf(page);

    await warmKey(page).click();

    await expect(page.getByRole('meter')).toHaveAttribute('aria-valuenow', '2');
    await expect(dialog(page)).toHaveCount(0);
    expect(sent).toHaveLength(1);
  });

  for (const [key, text, seed] of [
    ['feed', LABELS.notHungry, { stats: { ...MIDDLE, food: 7200 } }],
    ['feed', LABELS.isAsleep, { asleep: true }],
    ['play', LABELS.isTired, { stats: { ...MIDDLE, energy: 2000 } }],
    ['play', LABELS.isSick, SICK],
    ['heal', LABELS.isHealthy, {}],
  ] as const) {
    test(`E04-REQ-44: «${LABELS.keys[key]}» that cannot be used says «${text}», without a sheet`, async ({
      page,
    }) => {
      await atHome(page, ALL_NINE, seed);
      const sent = caresOf(page);

      await touch(careKey(page, key));

      await expect(said(page, text)).toBeVisible();
      await expect(dialog(page)).toHaveCount(0);
      expect(sent).toEqual([]);
    });
  }

  test('E04-REQ-61: while the list is being read, the key acts at once', async ({ page }) => {
    give();
    giveItems(NOA, ALL_NINE);
    const held = await holdOne(page, ITEMS_PATH);
    await enter(page, { read: false });
    await held.reached;
    const sent = caresOf(page);

    await careKey(page, 'feed').click();

    await expect(layer(page, LAYER.feed)).toBeVisible();
    await expect(dialog(page)).toHaveCount(0);
    expect(sent).toHaveLength(1);
    expect(sent[0]).not.toHaveProperty('itemId');
    // Once it is read, the next key opens its sheet.
    const read = listRead(page);
    held.release();
    await read;
    await openCareSheet(page, 'play');
  });

  for (const [how, answer] of [
    ['the network fails', null],
    ['the server fails', failure(500, 'internal')],
    ['it is forbidden', failure(403, 'forbidden')],
    ['the session of the list is over', failure(401, 'unauthenticated')],
  ] as const) {
    test(`E04-REQ-61 (D-E04-32): if ${how} when Casa reads the list, it says nothing and the key acts at once`, async ({
      page,
    }) => {
      give();
      giveItems(NOA, ALL_NINE);
      let failed = 0;
      await page.route(`**${ITEMS_PATH}`, async (route) => {
        await (answer ? route.fulfill(answer) : route.abort());
        failed += 1;
      });
      await enter(page, { read: false });
      const ever = await watchFor(page, [LABELS.actionFailed, LABELS.retry, LABELS.writePin]);
      await expect.poll(() => failed).toBeGreaterThan(0);
      const sent = caresOf(page);

      await careKey(page, 'feed').click();

      await expect(layer(page, LAYER.feed)).toBeVisible();
      await expect(dialog(page)).toHaveCount(0);
      expect(sent).toHaveLength(1);
      await expect(home(page)).toBeVisible();
      expect(await ever()).toEqual([]);
    });
  }

  test('E04-REQ-61 (D-E04-32): after a read that worked, one that fails changes nothing', async ({
    page,
  }) => {
    await atHome(page, { [FOOD.id]: 3 });
    const ever = await watchFor(page, [LABELS.actionFailed, LABELS.retry]);
    let failed = 0;
    await page.route(`**${ITEMS_PATH}`, async (route) => {
      await route.abort();
      failed += 1;
    });
    await comeBackToTheApp(page);
    await expect.poll(() => failed).toBeGreaterThan(0);

    await openCareSheet(page, 'feed');

    await expect(itemOption(page, 'feed', FOOD, 3)).toBeVisible();
    expect(await ever()).toEqual([]);
  });

  test('E04-REQ-61 (D-E04-32): nor does one that answers the list of another Member', async ({
    page,
  }) => {
    await atHome(page, { [FOOD.id]: 3 });
    await alterNext(page, ITEMS_PATH, (body) => ({
      ...body,
      memberId: crypto.randomUUID(),
      items: [],
    }));
    const read = listRead(page);
    await comeBackToTheApp(page);
    await read;

    await openCareSheet(page, 'feed');

    await expect(itemOption(page, 'feed', FOOD, 3)).toBeVisible();
  });

  test('E04-REQ-47: with only items that this web does not know, the key acts at once', async ({
    page,
  }) => {
    give();
    await alterNext(page, ITEMS_PATH, (body) => ({
      ...body,
      items: [{ itemId: 'del-futuro', quantity: 4 }],
    }));
    await enter(page);
    const sent = caresOf(page);

    await careKey(page, 'feed').click();

    await expect(layer(page, LAYER.feed)).toBeVisible();
    expect(sent).toHaveLength(1);
    await expect(dialog(page)).toHaveCount(0);
  });

  test('E04-REQ-44: while a command is on its way, no key opens a sheet', async ({ page }) => {
    await atHome(page, ALL_NINE);
    const sent = caresOf(page);
    const held = await holdOne(page, CARE);
    await careKey(page, 'clean').click();
    await held.reached;

    for (const key of ['feed', 'play'] as const) await touch(careKey(page, key));

    await page.waitForTimeout(300);
    await expect(dialog(page)).toHaveCount(0);
    held.release();
    await expect(layer(page, 'bubbles')).toBeVisible();
    expect(sent).toHaveLength(1);
    await openCareSheet(page, 'feed');
  });
});

test.describe('what Casa reads', () => {
  for (const [what, seed] of [
    ['with an egg', { warmth: 1 }],
    ['without a Carogotchi', null],
  ] as const) {
    test(`E04-REQ-61 (D-E04-32): ${what} it reads the list too, without renewing the session`, async ({
      page,
    }) => {
      if (seed) givePet(NOA, seed);
      const reads = readsOf(page, ITEMS_PATH);

      await enter(page);

      expect(reads.length).toBeGreaterThan(0);
      expect(new Set(reads)).toEqual(new Set(['auto']));
    });
  }

  test('E04-REQ-61 (D-E04-32): when the person comes back, and not each 60 s', async ({ page }) => {
    await page.clock.install();
    await atHome(page, { [FOOD.id]: 1 });
    const [items, pets] = [readsOf(page, ITEMS_PATH), readsOf(page, LIST)];

    await page.clock.runFor(125_000);
    await expect.poll(() => pets.length, { message: 'control: Casa does' }).toBeGreaterThan(0);
    await page.waitForTimeout(300);
    expect(items).toEqual([]);

    giveItems(NOA, { [FOOD.id]: 4 });
    const read = listRead(page);
    await comeBackToTheApp(page);
    await read;
    expect(new Set(items)).toEqual(new Set(['auto']));
    await openCareSheet(page, 'feed');
    await expect(itemOption(page, 'feed', FOOD, 4)).toBeVisible();
  });

  test('E04-REQ-61 (D-E04-33): after winning something, and the next touch opens the sheet', async ({
    page,
  }) => {
    // Room for two meals: with the meter full the key says so, and opens no sheet.
    await atHome(page, {}, { stats: { ...MIDDLE, food: 2000 } });
    await winNext(page, CARE, FOOD);
    giveItems(NOA, { [FOOD.id]: 1 });
    const read = listRead(page);

    await careKey(page, 'feed').click();
    await read;

    await expect(newsTab(page)).toBeVisible();
    await openCareSheet(page, 'feed');
    await expect(itemOption(page, 'feed', FOOD, 1)).toBeVisible();
  });
});

test.describe('the care sheet', () => {
  for (const key of ITEM_KEYS) {
    test(`E04-REQ-45: of «${LABELS.keys[key]}»: the free one first and then its items, in the order of the backpack`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await atHome(page, ALL_NINE, seedFor(key));
      const sheet = await openCareSheet(page, key);

      await stopped(sheet);

      const all = itemsOf(key);
      const options = optionsOf(page, key);
      await expect(options).toHaveCount(all.length + 1);
      await expect(options.first()).toHaveAccessibleName(LABELS.freeCare[key]);
      await expect(options.first().getByText(LABELS.freeCare[key])).toBeVisible();
      for (const [at, item] of all.entries()) {
        const option = options.nth(at + 1);
        const quantity = ALL_NINE[item.id] as number;
        await expect(option).toHaveAccessibleName(LABELS.itemTile(item.name, quantity));
        const name = option.getByText(item.name, { exact: true });
        const figure = option.getByText(String(quantity), { exact: true });
        await expect(name).toBeVisible();
        await expect(figure).toBeVisible();
        const [word, badge] = [await name.boundingBox(), await figure.boundingBox()];
        expect(badge?.x, 'the quantity is on the right').toBeGreaterThan(
          (word?.x ?? 0) + (word?.width ?? 0) - 1,
        );
      }
      const width = await sheet.evaluate((element) => element.clientWidth);
      let under = 0;
      for (const option of await options.all()) {
        const icon = option.locator('svg');
        await expect(icon).toHaveCount(1);
        expect(await icon.boundingBox()).toMatchObject({ width: 32, height: 32 });
        expect(await icon.evaluate((svg) => !!svg.closest('[aria-hidden="true"]'))).toBe(true);
        const box = await option.boundingBox();
        expect(box?.height).toBeGreaterThanOrEqual(64);
        expect(box?.width).toBeGreaterThan(width * 0.85);
        expect(box?.y, 'one under another').toBeGreaterThanOrEqual(under);
        under = (box?.y ?? 0) + (box?.height ?? 0);
      }
      // The effect is not said here, nor that something is given away.
      expect(await sheet.textContent()).not.toMatch(/\+\d|más \d|regalar/i);
      await expectNumericFigures(page);
    });

    test(`E04-REQ-46: of «${LABELS.keys[key]}»: a touch on an item uses it, closes and shows the action`, async ({
      page,
    }) => {
      const item = ONE_OF[key];
      await atHome(page, { [item.id]: 2 }, seedFor(key));
      const sent = caresOf(page);
      await openCareSheet(page, key);
      const read = listRead(page);

      await itemOption(page, key, item, 2).click();

      await expect(dialog(page)).toHaveCount(0);
      await expect(layer(page, LAYER[key])).toBeVisible();
      if (key === 'heal') await expect(said(page, LABELS.healed)).toBeVisible();
      await expectMeters(page, RAISED[key]);
      await expect(careKey(page, key)).toBeFocused();
      expect(sent).toEqual([{ commandId: expect.any(String), action: key, itemId: item.id }]);
      expect(quantityOf(item)).toBe(1);
      expect(usesOf(NOA)).toBe(1);
      await read;
    });

    test(`E04-REQ-46: of «${LABELS.keys[key]}»: the free one is the basic care, and spends nothing`, async ({
      page,
    }) => {
      const item = ONE_OF[key];
      await atHome(page, { [item.id]: 2 }, seedFor(key));
      const sent = caresOf(page);
      await openCareSheet(page, key);

      await freeOption(page, key).click();

      await expect(dialog(page)).toHaveCount(0);
      await expect(layer(page, LAYER[key])).toBeVisible();
      await expect(careKey(page, key)).toBeFocused();
      expect(sent).toHaveLength(1);
      expect(Object.keys(sent[0] ?? {}).sort()).toEqual(['action', 'commandId']);
      expect(quantityOf(item)).toBe(2);
      expect(usesOf(NOA)).toBe(0);
    });
  }

  test('E04-REQ-46: the key stays sunken until the answer, and nothing is played before it', async ({
    page,
  }) => {
    // It is still hungry after it, so the key does not end disabled, which is not raised either.
    await atHome(page, { [FOOD.id]: 2 }, { stats: { ...MIDDLE, food: 1000 } });
    const sent = caresOf(page);
    const held = await holdOne(page, CARE);
    await openCareSheet(page, 'feed');

    await itemOption(page, 'feed', FOOD, 2).click();
    await held.reached;

    await expect(dialog(page)).toHaveCount(0);
    await expect(careKey(page, 'feed')).toHaveCSS('box-shadow', 'none');
    await expectMeters(page, { food: 1 });
    await expect(layer(page, LAYER.feed)).toHaveCount(0);
    await touch(careKey(page, 'feed'));
    await expect(dialog(page)).toHaveCount(0);
    held.release();
    await expect(layer(page, LAYER.feed)).toBeVisible();
    await expect(careKey(page, 'feed')).not.toHaveCSS('box-shadow', 'none');
    expect(sent).toHaveLength(1);
  });

  test('E04-REQ-46, E04-REQ-47 (D-E04-33): the next one has a unit less, and after the last one the key acts', async ({
    page,
  }) => {
    await atHome(
      page,
      { [TOY.id]: 2 },
      { stats: { ...MIDDLE, happiness: 100, energy: 7200 }, wellbeing: 'sad' },
    );
    const sent = caresOf(page);
    for (const left of [2, 1]) {
      await openCareSheet(page, 'play');
      const read = listRead(page);
      await itemOption(page, 'play', TOY, left).click();
      await read;
      // Room for the next one.
      changePet(NOA, "happiness = 100, wellbeing = 'well'");
      const again = answerOf(page, LIST);
      await comeBackToTheApp(page);
      await again;
      await expectMeters(page, { happiness: 1 });
    }

    await careKey(page, 'play').click();

    await expect.poll(() => sent.length).toBe(3);
    await expect(dialog(page)).toHaveCount(0);
    expect(sent.map(({ itemId }) => itemId)).toEqual([TOY.id, TOY.id, undefined]);
    expect(storedStack(NOA, TOY)).toEqual({ quantity: 0, version: 3 });
  });

  for (const [how, leave] of [
    ['«Cerrar»', (page: Page) => closeCareSheet(page, 'feed').click()],
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E04-REQ-45: ${how} closes it, sends nothing and gives the focus back to the key`, async ({
      page,
    }) => {
      await atHome(page, { [FOOD.id]: 2 });
      const sent = caresOf(page);
      const steps = await page.evaluate(() => history.length);
      await openCareSheet(page, 'feed');

      await leave(page);

      await expect(dialog(page)).toHaveCount(0);
      await expect(home(page)).toBeVisible();
      await expect(careKey(page, 'feed')).toBeFocused();
      await openCareSheet(page, 'feed');
      await leave(page);
      await expect(dialog(page)).toHaveCount(0);
      expect(await page.evaluate(() => history.length)).toBeLessThanOrEqual(steps + 1);
      expect(sent).toEqual([]);
      expect(quantityOf(FOOD)).toBe(2);
    });
  }

  test('E04-REQ-46 (D-E04-34): a double touch on the key spends nothing: 400 ms without taking one', async ({
    page,
  }) => {
    await page.clock.install();
    await atHome(page, { [FOOD.id]: 2, [OTHER_FOOD.id]: 2 });
    const sent = caresOf(page);
    await stopTheClock(page);

    await careKey(page, 'feed').dblclick();
    await untilThere(page, careSheet(page, 'feed'));
    const options = await optionsOf(page, 'feed').all();
    expect(options).toHaveLength(3);
    const paint = await paintOf(itemOption(page, 'feed', OTHER_FOOD, 2));
    const early = async () => {
      for (const option of options) {
        await expect(option).toHaveAttribute('aria-disabled', 'true');
        await touch(option);
      }
      await freeOption(page, 'feed').focus();
      await page.keyboard.press('Enter');
      await page.keyboard.press('Space');
      await expect(careSheet(page, 'feed')).toBeVisible();
    };
    await early();
    await page.clock.runFor(200);
    await early();
    expect(sent).toEqual([]);

    await page.clock.runFor(400);

    for (const option of options) await expect(option).not.toHaveAttribute('aria-disabled', 'true');
    expect(
      await paintOf(itemOption(page, 'feed', OTHER_FOOD, 2)),
      'it looked as always in the meantime',
    ).toBe(paint);
    await itemOption(page, 'feed', FOOD, 2).click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]?.itemId).toBe(FOOD.id);
  });

  test('E04-REQ-45 (D-E04-34): «Cerrar» works from the start', async ({ page }) => {
    await page.clock.install();
    await atHome(page, { [FOOD.id]: 2 });
    await stopTheClock(page);
    await careKey(page, 'feed').click();
    await untilThere(page, careSheet(page, 'feed'));
    await expect(freeOption(page, 'feed')).toHaveAttribute('aria-disabled', 'true');
    await expect(closeCareSheet(page, 'feed')).not.toHaveAttribute('aria-disabled', 'true');

    await closeCareSheet(page, 'feed').click();

    await expect(dialog(page)).toHaveCount(0);
  });

  test('E04-REQ-46: two touches on an option send one care', async ({ page }) => {
    await atHome(page, { [FOOD.id]: 2 });
    const sent = caresOf(page);
    await openCareSheet(page, 'feed');
    await expect(freeOption(page, 'feed')).not.toHaveAttribute('aria-disabled', 'true');

    // Both before the page can paint: what is under the sheet does not get the second one.
    await itemOption(page, 'feed', FOOD, 2).evaluate((option: HTMLElement) => {
      option.click();
      option.click();
    });

    await expect(layer(page, LAYER.feed)).toBeVisible();
    expect(sent).toHaveLength(1);
    expect(quantityOf(FOOD)).toBe(1);
  });

  test('E04-REQ-45 (D-E04-37): follows the list while it is open, and never closes by itself', async ({
    page,
  }) => {
    await atHome(page, { [FOOD.id]: 2, [OTHER_FOOD.id]: 1 });
    await openCareSheet(page, 'feed');
    const comeBackWith = async (quantities: Record<string, number>) => {
      giveItems(NOA, quantities);
      await comeBackToTheApp(page);
    };

    await comeBackWith({ [FOOD.id]: 5, [OTHER_FOOD.id]: 1 });
    await expect(itemOption(page, 'feed', FOOD, 5)).toBeVisible();
    await comeBackWith({ [OTHER_FOOD.id]: 1 });
    await expect(optionsOf(page, 'feed')).toHaveCount(2);
    await expect(itemOption(page, 'feed', OTHER_FOOD, 1)).toBeVisible();
    await comeBackWith({});
    await expect(optionsOf(page, 'feed')).toHaveCount(1);
    await page.waitForTimeout(300);

    await expect(careSheet(page, 'feed')).toBeVisible();
    const sent = caresOf(page);
    await freeOption(page, 'feed').click();
    await expect(layer(page, LAYER.feed)).toBeVisible();
    expect(sent).toHaveLength(1);
  });

  test('E04-REQ-45: the focus is not lost when the option that has it goes away', async ({
    page,
  }) => {
    await atHome(page, { [FOOD.id]: 1 });
    await openCareSheet(page, 'feed');
    await tabTo(page, itemOption(page, 'feed', FOOD, 1));
    giveItems(NOA, {});

    await comeBackToTheApp(page);

    await expect(optionsOf(page, 'feed')).toHaveCount(1);
    await page.keyboard.press('Tab');
    await expectFocusKept(page, careSheet(page, 'feed'), 2);
    await page.keyboard.press('Escape');
    await expect(careKey(page, 'feed')).toBeFocused();
  });

  for (const which of ['the free one', 'an item'] as const) {
    test(`E04-REQ-46 (D-E04-37): choosing ${which} when it is not hungry any more closes, says why and sends nothing`, async ({
      page,
    }) => {
      await atHome(page, { [FOOD.id]: 2 });
      const sent = caresOf(page);
      await openCareSheet(page, 'feed');
      changePet(NOA, 'food = 7200');
      const read = answerOf(page, LIST);
      await comeBackToTheApp(page);
      await read;
      await expectMeters(page, { food: 5 });
      await expect(careSheet(page, 'feed')).toBeVisible();

      await (which === 'an item'
        ? itemOption(page, 'feed', FOOD, 2)
        : freeOption(page, 'feed')
      ).click();

      await expect(dialog(page)).toHaveCount(0);
      await expect(said(page, LABELS.notHungry)).toBeVisible();
      await expect(careKey(page, 'feed')).toBeFocused();
      expect(sent).toEqual([]);
      expect(quantityOf(FOOD)).toBe(2);
    });
  }

  test('E04-REQ-45: opening it takes away the result that was said', async ({ page }) => {
    await atHome(page, { [FOOD.id]: 2 });
    await touch(careKey(page, 'heal'));
    await expect(said(page, LABELS.isHealthy)).toBeVisible();

    await openCareSheet(page, 'feed');

    await expect(page.getByText(LABELS.isHealthy)).toHaveCount(0);
    await closeCareSheet(page, 'feed').click();
    await page.waitForTimeout(300);
    await expect(page.getByText(LABELS.isHealthy)).toHaveCount(0);
  });

  test('E04-REQ-45: opening it leaves a «Reintentar», until something is chosen', async ({
    page,
  }) => {
    await atHome(page, { [FOOD.id]: 2 });
    await page.route(`**${CARE}`, (route) => route.abort(), { times: 1 });
    await careKey(page, 'clean').click();
    await expect(retry(page)).toBeVisible();

    await openCareSheet(page, 'feed');
    await closeCareSheet(page, 'feed').click();
    await expect(retry(page)).toBeVisible();
    await openCareSheet(page, 'feed');
    await itemOption(page, 'feed', FOOD, 2).click();

    await expect(layer(page, LAYER.feed)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
  });

  test('E04-REQ-45 (D-E04-36): no time passes for a win behind it, and nothing is read or heard there', async ({
    page,
  }) => {
    await page.clock.install();
    await atHome(page, { [FOOD.id]: 2 });
    await stopTheClock(page);
    await winNext(page, CARE, TOY);
    await careKey(page, 'clean').click();
    await untilSaid(page, wonText(TOY));

    await careKey(page, 'feed').click();
    await untilThere(page, careSheet(page, 'feed'));
    await page.clock.runFor(5000);
    await expect(page.getByText(wonText(TOY))).toHaveCount(0);
    await closeCareSheet(page, 'feed').click();

    await untilSaid(page, wonText(TOY));
    const told = await listenFor(page, 5000, [wonText(TOY)]);
    expect(told).toHaveLength(1);
    told.forEach(expectThreeSeconds);
  });

  test('E04-REQ-45: without a connection its options are disabled, and look so, and «Cerrar» works', async ({
    page,
  }) => {
    await atHome(page, { [FOOD.id]: 2 });
    const sent = caresOf(page);
    await openCareSheet(page, 'feed');
    await expect(freeOption(page, 'feed')).not.toHaveAttribute('aria-disabled', 'true');

    await page.context().setOffline(true);
    for (const option of await optionsOf(page, 'feed').all()) {
      await expectDisabledStyle(option);
      await touch(option);
    }
    await expect(careSheet(page, 'feed')).toBeVisible();
    expect(sent).toEqual([]);
    await page.context().setOffline(false);
    await expect(freeOption(page, 'feed')).not.toHaveAttribute('aria-disabled', 'true');
    await page.context().setOffline(true);
    await expectDisabledStyle(freeOption(page, 'feed'));
    await closeCareSheet(page, 'feed').click();

    await expect(dialog(page)).toHaveCount(0);
    await page.context().setOffline(false);
    expect(sent, 'nothing waits in a queue').toEqual([]);
  });

  test('E04-REQ-45: opens with the focus on the free one, which stays inside, over an inert page', {
    tag: '@desktop',
  }, async ({ page }) => {
    await atHome(page, { [FOOD.id]: 2 });
    await tabTo(page, careKey(page, 'feed'));

    await page.keyboard.press('Enter');

    await expect(freeOption(page, 'feed')).toBeFocused();
    await expectNothingBehind(careSheet(page, 'feed'));
    await expectFocusKept(page, careSheet(page, 'feed'));
  });

  for (const pressed of ['Enter', 'Space']) {
    test(`E04-REQ-46: with the keyboard, ${pressed} on an item uses it`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await atHome(page, { [FOOD.id]: 2 });
      const sent = caresOf(page);
      await tabTo(page, careKey(page, 'feed'));
      await page.keyboard.press('Space');
      await expect(freeOption(page, 'feed')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(itemOption(page, 'feed', FOOD, 2)).toBeFocused();
      await expect(itemOption(page, 'feed', FOOD, 2)).not.toHaveAttribute('aria-disabled', 'true');

      await page.keyboard.press(pressed);

      await expect(layer(page, LAYER.feed)).toBeVisible();
      await expect(careKey(page, 'feed')).toBeFocused();
      expect(sent).toMatchObject([{ itemId: FOOD.id }]);
    });
  }
});

/** What can come of a use, the same in both screens, with what is left of three units. */
interface Outcome {
  readonly name: string;
  readonly text: string;
  readonly left: number;
  /** After the screen has read everything and before the use. */
  readonly before: (page: Page) => Promise<unknown> | unknown;
}

const OUTCOMES: readonly Outcome[] = [
  {
    name: 'E04-REQ-52: spent on another device, `no_item`',
    text: LABELS.noneLeft,
    left: 0,
    before: () => giveItems(NOA, { [FOOD.id]: 0 }),
  },
  {
    name: 'E04-REQ-50: fed on another device, `not_needed`',
    text: LABELS.notHungry,
    left: 3,
    before: () => changePet(NOA, 'food = 7200'),
  },
  {
    name: 'E04-REQ-50: put to sleep on another device, `asleep`',
    text: LABELS.isAsleep,
    left: 3,
    before: () => changePet(NOA, 'asleep = 1'),
  },
  {
    name: 'E04-REQ-52 (D-E04-39): an item that the server does not take',
    text: LABELS.hasChanged,
    left: 3,
    before: (page) =>
      page.route(
        `**${CARE}`,
        (route) => route.fulfill(failure(422, 'validation_failed', { fields: ['itemId'] })),
        { times: 1 },
      ),
  },
  {
    name: 'E04-REQ-52: at the limit of the day',
    text: LABELS.dailyLimit,
    left: 3,
    before: () => reachDailyLimit(NOA),
  },
];

/** The answers after which the same command can be sent again. */
const FAILURES = [
  ['the network fails', null],
  ['the server answers conflict', failure(409, 'conflict')],
  ['the server answers internal', failure(500, 'internal')],
] as const;

const failNext = (page: Page, answer: ReturnType<typeof failure> | null) =>
  page.route(`**${CARE}`, (route) => (answer ? route.fulfill(answer) : route.abort()), {
    times: 1,
  });

test.describe('what comes of a use in Casa', () => {
  const useFood = async (page: Page, quantity = 3) => {
    await openCareSheet(page, 'feed');
    await itemOption(page, 'feed', FOOD, quantity).click();
  };

  for (const { name, text, left, before } of OUTCOMES) {
    test(`${name}: says «${text}», without «Reintentar», and reads the list again`, async ({
      page,
    }) => {
      await atHome(page, { [FOOD.id]: 3 });
      await before(page);
      const sent = caresOf(page);
      await openCareSheet(page, 'feed');
      const read = listRead(page);

      await itemOption(page, 'feed', FOOD, 3).click();

      await expect(said(page, text)).toBeVisible();
      await expect(announced(page, text)).toBeAttached();
      await expect(dialog(page)).toHaveCount(0);
      await expect(retry(page)).toHaveCount(0);
      await expect(layer(page, LAYER.feed)).toHaveCount(0);
      await expect(careKey(page, 'feed')).toBeFocused();
      await read;
      expect(sent).toHaveLength(1);
      expect(quantityOf(FOOD)).toBe(left);
      expect(usesOf(NOA)).toBe(0);
    });
  }

  test('E04-REQ-52, E04-REQ-47: after «Ya no te queda» the key acts at once', async ({ page }) => {
    await atHome(page, { [FOOD.id]: 1 });
    giveItems(NOA, {});
    const sent = caresOf(page);
    await openCareSheet(page, 'feed');
    const read = listRead(page);
    await itemOption(page, 'feed', FOOD, 1).click();
    await expect(said(page, LABELS.noneLeft)).toBeVisible();
    await read;

    await careKey(page, 'feed').click();

    await expect(layer(page, LAYER.feed)).toBeVisible();
    await expect(page.getByText(LABELS.noneLeft)).toHaveCount(0);
    expect(sent.map(({ itemId }) => itemId)).toEqual([FOOD.id, undefined]);
  });

  for (const [how, answer] of FAILURES) {
    test(`E04-REQ-46, E04-REQ-43: when ${how}, «Reintentar» sends the same command and item`, async ({
      page,
    }) => {
      await atHome(page, { [FOOD.id]: 3 });
      const sent = caresOf(page);
      await failNext(page, answer);
      const read = listRead(page);
      await useFood(page);
      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await expect(dialog(page)).toHaveCount(0);
      await read;

      await retry(page).click();

      await expect(layer(page, LAYER.feed)).toBeVisible();
      await expect(dialog(page), 'it does not ask again').toHaveCount(0);
      expect(sent).toHaveLength(2);
      expect(sent[0]).toMatchObject({ action: 'feed', itemId: FOOD.id });
      expect(sent[1]).toEqual(sent[0]);
      expect(quantityOf(FOOD)).toBe(2);
    });
  }

  test('E04-REQ-43: a lost answer and «Reintentar» spend one unit', async ({ page }) => {
    await atHome(page, { [FOOD.id]: 1 });
    const sent = caresOf(page);
    await loseAnswer(page, CARE);
    await useFood(page, 1);
    await expect(said(page, LABELS.actionFailed)).toBeVisible();

    // The list already says that none is left, and the same command still has its answer.
    await retry(page).click();

    await expect(layer(page, LAYER.feed)).toBeVisible();
    await expectMeters(page, { food: 5 });
    await expect(page.getByText(LABELS.noneLeft)).toHaveCount(0);
    expect(sent[1]).toEqual(sent[0]);
    expect(storedStack(NOA, FOOD)).toEqual({ quantity: 0, version: 2 });
    expect(usesOf(NOA)).toBe(1);
    expect(storedCare(NOA)?.version).toBe(2);
  });

  test('E04-REQ-45 (D-E04-36): «No ha podido ser» is not there behind a sheet, and comes back when it closes', async ({
    page,
  }) => {
    await atHome(page, { [FOOD.id]: 2 });
    await failNext(page, null);
    await careKey(page, 'clean').click();
    await expect(said(page, LABELS.actionFailed)).toBeVisible();

    for (const [open, close] of [
      [() => openCareSheet(page, 'feed'), () => closeCareSheet(page, 'feed').click()],
      [() => headerName(page).click(), () => page.keyboard.press('Escape')],
    ] as const) {
      await open();
      await expect(dialog(page)).toBeVisible();
      await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
      await expect(page.locator('button', { hasText: LABELS.retry })).toHaveCount(1);
      await close();
      await expect(dialog(page)).toHaveCount(0);
      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await expect(retry(page)).toBeVisible();
    }
  });

  test('E04-REQ-46: a Carogotchi that no longer exists: «Ha cambiado», without «Reintentar», and Casa shows it', async ({
    page,
  }) => {
    await atHome(page, { [FOOD.id]: 3 });
    await openCareSheet(page, 'feed');
    takePetAway(NOA);
    giveItems(NOA, { [FOOD.id]: 3 });
    const answered = answerOf(page, '/care');

    await itemOption(page, 'feed', FOOD, 3).click();

    expect((await answered).status()).toBe(404);
    await expect(said(page, LABELS.hasChanged)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    await expect(careKey(page, 'feed')).toHaveCount(0);
    await expect(adoptButton(page)).toBeVisible();
    expect(quantityOf(FOOD)).toBe(3);
  });

  test('E04-REQ-46: without an answer for 10 s it offers «Reintentar»', async ({ page }) => {
    await page.clock.install();
    await atHome(page, { [FOOD.id]: 3 });
    const sent = caresOf(page);
    await page.route(`**${CARE}`, () => {}, { times: 1 });
    await useFood(page);
    await expect.poll(() => sent.length).toBe(1);
    const read = listRead(page);

    await page.clock.runFor(10_500);

    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    // The server may have spent it all the same.
    await read;
    await retry(page).click();
    await expectMeters(page, { food: 5 });
    expect(sent[1]).toEqual(sent[0]);
    expect(quantityOf(FOOD)).toBe(2);
  });

  for (const [how, set] of WAYS) {
    test(`E04-REQ-46: with ${how}, the sheet is there at once, and then the result and each win`, async ({
      page,
    }) => {
      await set(page);
      await page.clock.install();
      await atHome(page, { [FOOD.id]: 3 });
      await stopTheClock(page);
      await careKey(page, 'feed').click();
      await untilThere(page, careSheet(page, 'feed'));
      await expectStill(page);
      await winNext(page, CARE, TOY, MEDICINE);
      await page.clock.runFor(500);

      await itemOption(page, 'feed', FOOD, 3).click();

      await untilSaid(page, LABELS.results.feed);
      const texts = [LABELS.results.feed, wonText(TOY), wonText(MEDICINE)];
      const told = await listenFor(page, 11_000, texts);
      expect(told.map(({ text }) => text)).toEqual(texts);
      told.forEach(expectThreeSeconds);
      await expect(newsTab(page)).toBeVisible();
    });
  }

  test('E04-REQ-46: with motion, the animation says it and the win is told with the answer', async ({
    page,
  }) => {
    await atHome(page, { [TOY.id]: 1 });
    const ever = await watchFor(page, [LABELS.results.play]);
    await winNext(page, CARE, FOOD);
    await openCareSheet(page, 'play');

    await itemOption(page, 'play', TOY, 1).click();

    await expect(layer(page, LAYER.play)).toBeVisible();
    await expect(said(page, wonText(FOOD))).toBeVisible();
    await expect(newsTab(page)).toBeVisible();
    expect(await ever()).toEqual([]);
  });

  test('E04-REQ-46 (D-E04-27): an answer that comes with Mochila open changes its list, and is not told', async ({
    page,
  }) => {
    await atHome(page, { [FOOD.id]: 3 });
    const held = await holdOne(page, CARE);
    await useFood(page);
    await held.reached;
    const ever = await watchFor(page, [LABELS.results.feed, LABELS.actionFailed]);
    await tabsReady(page);
    await openBackpack(page);
    await expect(tile(page, FOOD, 3)).toBeVisible();

    held.release();

    await expect(tile(page, FOOD, 2)).toBeVisible();
    await homeTab(page).click();
    await expect(home(page)).toBeVisible();
    await page.waitForTimeout(300);
    expect(await ever()).toEqual([]);
  });

  test('E04-REQ-46: a session that is over asks for the PIN, and nothing is spent', async ({
    page,
  }) => {
    await atHome(page, { [FOOD.id]: 3 });
    await openCareSheet(page, 'feed');
    closeSessionsOf(NOA);

    await itemOption(page, 'feed', FOOD, 3).click();

    await expect(heading(page, LABELS.writePin)).toBeVisible();
    await expect(dialog(page)).toHaveCount(0);
    expect(quantityOf(FOOD)).toBe(3);
    await typePin(page, PIN);
    await expect(careKey(page, 'feed')).toBeVisible();
    await expect(dialog(page)).toHaveCount(0);
  });
});

test.describe('«Usar» in the sheet of an item', () => {
  test('E04-REQ-48: under what each one is for, as wide as the sheet and with the focus', {
    tag: '@desktop',
  }, async ({ page }) => {
    await atBackpack(page, ALL_NINE);

    for (const [at, item] of ITEMS.entries()) {
      const sheet = await openSheet(page, item, at + 1);
      const use = useButton(page, item);
      await expect(use).toBeFocused();
      await expect(use).not.toHaveAttribute('aria-disabled', 'true');
      await expectInSight(use);
      const [box, have] = [
        await use.boundingBox(),
        await sheet.getByText(LABELS.youHave(at + 1), { exact: true }).boundingBox(),
      ];
      expect(box?.y).toBeGreaterThanOrEqual((have?.y ?? 0) + (have?.height ?? 0));
      const width = await sheet.evaluate((element) => element.clientWidth);
      expect(box?.width).toBeGreaterThan(width * 0.85);
      expect(box?.height).toBeGreaterThanOrEqual(48);
      await closeSheet(page, item).click();
      await expect(tile(page, item, at + 1)).toBeFocused();
    }
  });

  for (const [who, key, seed] of [
    ['one that is well', 'play', {}],
    ['one that is sick', 'heal', SICK],
    ['one that is hungry', 'feed', {}],
  ] as const) {
    test(`E04-REQ-49: with ${who}, each item of «${LABELS.keys[key]}» asks with its article, and «No» has the focus`, async ({
      page,
    }) => {
      await atBackpack(page, ALL_NINE, seed);
      const sent = caresOf(page);

      for (const item of itemsOf(key)) {
        await openSheet(page, item, ALL_NINE[item.id] as number);
        await ask(page, item);
        // Written out: the label works the article out as the web does.
        const article = item.nameWithArticle.startsWith('una ') ? 'la' : 'el';
        const text = `¿Usar ${article} ${item.name.toLowerCase()} con ${PET}?`;
        await expect(dialog(page).getByText(text, { exact: true })).toBeVisible();
        await expect(dialog(page)).toHaveCount(1);
        await expect(dialog(page).getByRole('button')).toHaveCount(2);
        await expect(dialogButton(page, LABELS.no)).toBeFocused();
        await expect(itemSheet(page, item), 'it takes the place of the sheet').toHaveCount(0);
        await no(page, item).click();
        await expect(useButton(page, item)).toBeFocused();
        await closeSheet(page, item).click();
      }

      expect(sent).toEqual([]);
    });
  }

  test('E04-REQ-49 (D-E04-21): in the question «Usar» is the main button, and «No» is not', async ({
    page,
  }) => {
    await atBackpack(page, { [FOOD.id]: 1 });
    const paint = (target: Locator) =>
      target.evaluate((element) => getComputedStyle(element).backgroundColor);
    await openSheet(page, FOOD, 1);
    const main = await paint(useButton(page, FOOD));

    await ask(page, FOOD);

    expect(await paint(yes(page, FOOD))).toBe(main);
    expect(await paint(no(page, FOOD))).not.toBe(main);
  });

  for (const [how, leave] of [
    ['«No»', (page: Page) => no(page, FOOD).click()],
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E04-REQ-49: ${how} returns to the sheet with the focus on «Usar», and nothing is sent`, async ({
      page,
    }) => {
      await atBackpack(page, { [FOOD.id]: 3 });
      const sent = caresOf(page);
      await openSheet(page, FOOD, 3);
      await ask(page, FOOD);

      await leave(page);

      await expect(question(page, FOOD)).toHaveCount(0);
      await expect(itemSheet(page, FOOD)).toBeVisible();
      await expect(
        itemSheet(page, FOOD).getByText(LABELS.youHave(3), { exact: true }),
      ).toBeVisible();
      await expect(useButton(page, FOOD)).toBeFocused();
      expect(sent).toEqual([]);
      // One step back for each one that was opened.
      await page.goBack();
      await expect(itemSheet(page, FOOD)).toHaveCount(0);
      await expect(tile(page, FOOD, 3)).toBeFocused();
      await page.goBack();
      await expect(home(page)).toBeVisible();
    });
  }

  test('E04-REQ-49 (D-E04-34): a double touch on «Usar» spends nothing: the question waits 400 ms', async ({
    page,
  }) => {
    await page.clock.install();
    await atBackpack(page, { [FOOD.id]: 3 });
    const sent = caresOf(page);
    await openSheet(page, FOOD, 3);
    await stopTheClock(page);

    await useButton(page, FOOD).dblclick();
    await untilThere(page, question(page, FOOD));
    const paint = await paintOf(yes(page, FOOD));
    const early = async () => {
      await expect(yes(page, FOOD)).toHaveAttribute('aria-disabled', 'true');
      await touch(yes(page, FOOD));
      await yes(page, FOOD).focus();
      await page.keyboard.press('Enter');
      await no(page, FOOD).focus();
      await expect(question(page, FOOD)).toBeVisible();
    };
    await early();
    await page.clock.runFor(200);
    await early();
    expect(sent).toEqual([]);
    await expect(no(page, FOOD)).not.toHaveAttribute('aria-disabled', 'true');

    await page.clock.runFor(400);

    await expect(yes(page, FOOD)).not.toHaveAttribute('aria-disabled', 'true');
    expect(await paintOf(yes(page, FOOD)), 'it looked as always in the meantime').toBe(paint);
    await yes(page, FOOD).click();
    await expect.poll(() => sent.length).toBe(1);
  });

  test('E04-REQ-49 (D-E04-34): the second touch of a double one that lands on «No» closes the question', async ({
    page,
  }) => {
    await page.clock.install();
    await atBackpack(page, { [FOOD.id]: 3 });
    const sent = caresOf(page);
    await openSheet(page, FOOD, 3);
    await stopTheClock(page);
    await useButton(page, FOOD).click();
    await untilThere(page, question(page, FOOD));
    await expect(yes(page, FOOD), 'control: the 400 ms go on').toHaveAttribute(
      'aria-disabled',
      'true',
    );

    await no(page, FOOD).click();

    await expect(question(page, FOOD)).toHaveCount(0);
    await expect(useButton(page, FOOD)).toBeFocused();
    await page.clock.runFor(1000);
    expect(sent).toEqual([]);
    expect(quantityOf(FOOD)).toBe(3);
  });

  test('E04-REQ-49: a question that the browser closes by itself is a «No»', async ({ page }) => {
    await atBackpack(page, { [FOOD.id]: 3 });
    const sent = caresOf(page);
    await openSheet(page, FOOD, 3);
    await ask(page, FOOD);

    await question(page, FOOD).evaluate((element: HTMLDialogElement) => element.close());

    await expect(question(page, FOOD)).toHaveCount(0);
    await expect(itemSheet(page, FOOD)).toBeVisible();
    await expect(useButton(page, FOOD)).toBeFocused();
    expect(sent).toEqual([]);
  });
});

test.describe('with whom, and whether it can', () => {
  /** «Usar» says that inside the sheet, which stays open, and sends nothing. */
  async function expectReason(page: Page, item: Item, quantity: number, text: string) {
    const sent = caresOf(page);
    const sheet = await openSheet(page, item, quantity);
    const regions = sheet.locator('[aria-live="polite"], [role="status"], [role="log"], output');
    await expect(regions.first(), 'the live region is there from the start').toBeAttached();
    await expect(sheet.getByText(text)).toHaveCount(0);
    const arrivals = await countArrivals(page, text);

    await useButton(page, item).click();

    const reason = said(page, text);
    await expect(sheet.getByText(text).first()).toBeVisible();
    await expect(regions.filter({ hasText: text }).first()).toBeAttached();
    await expectInSight(reason);
    const [words, use] = [await reason.boundingBox(), await useButton(page, item).boundingBox()];
    expect((words?.y ?? 0) + (words?.height ?? 0), 'over «Usar»').toBeLessThanOrEqual(
      (use?.y ?? 0) + 1,
    );
    await expect(useButton(page, item)).toBeFocused();
    await expect(dialog(page)).toHaveCount(1);
    const once = await arrivals();
    expect(once).toBeGreaterThan(0);

    // Said twice, it is announced twice.
    await useButton(page, item).click();
    await expect.poll(arrivals).toBeGreaterThan(once);
    await expect(sheet.getByText(text).first()).toBeVisible();

    await closeSheet(page, item).click();
    await page.waitForTimeout(300);
    await expect(page.getByText(text), 'it goes with the sheet').toHaveCount(0);
    await openSheet(page, item, quantity);
    await expect(sheet.getByText(text)).toHaveCount(0);
    expect(sent).toEqual([]);
    expect(quantityOf(item)).toBe(quantity);
  }

  test('E04-REQ-51: without a Carogotchi, «Todavía no puede usarlo»', async ({ page }) => {
    giveItems(NOA, { [FOOD.id]: 2 });
    await enter(page);
    await openBackpack(page);

    await expectReason(page, FOOD, 2, LABELS.cannotUseYet);
  });

  for (const [what, warmth] of [
    ['an egg', 2],
    ['one about to hatch', 5],
  ] as const) {
    test(`E04-REQ-51: with ${what}, «Todavía no puede usarlo»`, async ({ page }) => {
      givePet(NOA, { warmth });
      giveItems(NOA, { [MEDICINE.id]: 2 });
      await enter(page);
      await openBackpack(page);

      await expectReason(page, MEDICINE, 2, LABELS.cannotUseYet);
    });
  }

  for (const [what, item, text, seed] of [
    ['a food, asleep', FOOD, LABELS.isAsleep, { asleep: true }],
    ['a toy, asleep', TOY, LABELS.isAsleep, { asleep: true }],
    ['a medicine, asleep and well', MEDICINE, LABELS.isHealthy, { asleep: true }],
    ['a medicine, well', MEDICINE, LABELS.isHealthy, {}],
    ['a food, full', FOOD, LABELS.notHungry, { stats: { ...MIDDLE, food: 7200 } }],
    ['a toy, happy', TOY, LABELS.enoughPlay, { stats: { ...MIDDLE, happiness: 7200 } }],
    ['a toy, tired', TOY, LABELS.isTired, { stats: { ...MIDDLE, energy: 2000 } }],
    ['a toy, sick', TOY, LABELS.isSick, SICK],
  ] as const) {
    test(`E04-REQ-50 (D-E04-36): ${what}: «${text}» is read inside the sheet`, async ({ page }) => {
      await atBackpack(page, { [item.id]: 2 }, seed);

      await expectReason(page, item, 2, text);
    });
  }

  test('E04-REQ-49: a medicine for one that is asleep and sick heals it, and it sleeps on', async ({
    page,
  }) => {
    await atBackpack(page, { [MEDICINE.id]: 1 }, { ...SICK, asleep: true });
    await openSheet(page, MEDICINE, 1);
    await ask(page, MEDICINE);

    await yes(page, MEDICINE).click();

    await expect(said(page, LABELS.healed)).toBeVisible();
    expect(storedCare(NOA)).toMatchObject({ wellbeing: 'well', asleep: 1 });
  });

  test('E04-REQ-49 (D-E04-35): with two, it is used with the one that Casa shows', async ({
    page,
  }) => {
    give();
    addPet(NOA, 'Musgo');
    giveItems(NOA, { [FOOD.id]: 1 });
    await enter(page);
    await expect(page.getByText(PET, { exact: true }).first(), 'control').toBeVisible();
    await openBackpack(page);
    await openSheet(page, FOOD, 1);

    await ask(page, FOOD, PET);
    await yes(page, FOOD).click();
    await expect(said(page, LABELS.results.feed)).toBeVisible();

    await goHome(page).click();
    await expectMeters(page, { food: 5 });
  });

  test('E04-REQ-50 (D-E04-35): Mochila reads the Carogotchis on opening and on coming back, and follows them', async ({
    page,
  }) => {
    await atHome(page, { [FOOD.id]: 2 });
    const reads = readsOf(page, LIST);
    const opened = answerOf(page, LIST);
    await openBackpack(page);
    await opened;
    changePet(NOA, 'food = 7200');

    const back = answerOf(page, LIST);
    await comeBackToTheApp(page);
    await back;
    await page.waitForTimeout(200);

    expect(reads.length).toBeGreaterThan(1);
    expect(new Set(reads)).toEqual(new Set(['auto']));
    await openSheet(page, FOOD, 2);
    await useButton(page, FOOD).click();
    await expect(itemSheet(page, FOOD).getByText(LABELS.notHungry).first()).toBeVisible();
  });

  test('E04-REQ-50 (D-E04-36): a reason goes away when «Usar» is touched again, also if it can be used by then', async ({
    page,
  }) => {
    await atBackpack(page, { [FOOD.id]: 2 }, { asleep: true });
    const sheet = await openSheet(page, FOOD, 2);
    await useButton(page, FOOD).click();
    await expect(sheet.getByText(LABELS.isAsleep).first()).toBeVisible();
    changePet(NOA, 'asleep = 0');
    const read = answerOf(page, LIST);
    await comeBackToTheApp(page);
    await read;
    await page.waitForTimeout(200);
    await expect(sheet.getByText(LABELS.isAsleep).first(), 'a read does not').toBeVisible();

    await ask(page, FOOD);
    await no(page, FOOD).click();

    await expect(useButton(page, FOOD)).toBeFocused();
    await expect(sheet.getByText(LABELS.isAsleep)).toHaveCount(0);
  });

  test('E04-REQ-49 (D-E04-35): a read of the Carogotchis that fails says nothing, and the last one holds', async ({
    page,
  }) => {
    await atHome(page, { [FOOD.id]: 2 });
    let failed = 0;
    await page.route(`**${LIST}`, async (route) => {
      await route.abort();
      failed += 1;
    });
    const ever = await watchFor(page, [LABELS.actionFailed, LABELS.retry]);

    await openBackpack(page);
    await expect.poll(() => failed).toBeGreaterThan(0);
    await openSheet(page, FOOD, 2);
    await ask(page, FOOD);

    expect(await ever()).toEqual([]);
  });

  test('E04-REQ-49 (D-E04-35): opened after the PIN without any read, «Usar» reads them before it decides', async ({
    page,
  }) => {
    await atBackpack(page, { [FOOD.id]: 2 });
    await page.route(`**${LIST}`, (route) => route.abort());
    closeSessionsOf(NOA);
    await comeBackToTheApp(page);
    await expect(heading(page, LABELS.writePin)).toBeVisible();
    await typePin(page, PIN);
    const sheet = await openSheet(page, FOOD, 2);

    await useButton(page, FOOD).click();
    await expect(sheet.getByText(LABELS.actionFailed).first()).toBeVisible();
    await expect(question(page, FOOD)).toHaveCount(0);

    // It can be touched again, and stays sunken while it reads.
    await page.unroute(`**${LIST}`);
    const held = await holdOne(page, LIST);
    await useButton(page, FOOD).click();
    await held.reached;
    await expect(useButton(page, FOOD)).toHaveCSS('box-shadow', 'none');
    await expect(sheet).toBeVisible();
    held.release();

    await expect(question(page, FOOD)).toBeVisible();
    await expect(no(page, FOOD)).toBeFocused();
  });

  /** Mochila after writing the PIN again, with no read of the Carogotchis that has worked. */
  async function withoutPets(page: Page) {
    await atBackpack(page, { [FOOD.id]: 2 });
    await page.route(`**${LIST}`, (route) => route.abort());
    closeSessionsOf(NOA);
    await comeBackToTheApp(page);
    await expect(heading(page, LABELS.writePin)).toBeVisible();
    await typePin(page, PIN);
    await openSheet(page, FOOD, 2);
    await useButton(page, FOOD).click();
    await expect(itemSheet(page, FOOD).getByText(LABELS.actionFailed).first()).toBeVisible();
    await page.unroute(`**${LIST}`);
  }

  test('E04-REQ-49 (D-E04-35): if that read says that the session is over, it asks for the PIN', async ({
    page,
  }) => {
    await withoutPets(page);
    closeSessionsOf(NOA);

    await useButton(page, FOOD).click();

    await expect(heading(page, LABELS.writePin)).toBeVisible();
    await expect(dialog(page)).toHaveCount(0);
  });

  for (const [how, answerWith] of [
    [
      'forbidden',
      (page: Page) =>
        page.route(`**${LIST}`, (route) => route.fulfill(failure(403, 'forbidden')), { times: 1 }),
    ],
    [
      'the Carogotchis of another Member',
      (page: Page) => alterNext(page, LIST, (body) => ({ ...body, memberId: crypto.randomUUID() })),
    ],
  ] as const) {
    test(`E04-REQ-38 (D-E04-35): if that read answers ${how}, it goes to whoever has the session`, async ({
      page,
    }) => {
      await withoutPets(page);
      await answerWith(page);

      await useButton(page, FOOD).click();

      await expect(home(page)).toBeVisible();
      await expect(dialog(page)).toHaveCount(0);
      expect(usesOf(NOA)).toBe(0);
    });
  }
});

test.describe('what comes of a use in Mochila', () => {
  const useFood = async (page: Page, quantity = 3) => {
    await openSheet(page, FOOD, quantity);
    await ask(page, FOOD);
    await yes(page, FOOD).click();
  };

  for (const key of ITEM_KEYS) {
    test(`E04-REQ-49: «${RESULT[key]}», with one unit less, in Mochila and without an animation`, async ({
      page,
    }) => {
      const item = ONE_OF[key];
      await atBackpack(page, { [item.id]: 3 }, seedFor(key));
      const sent = caresOf(page);
      const pets = readsOf(page, LIST);
      const seen = await watchScene(page);
      await openSheet(page, item, 3);
      await ask(page, item);

      await yes(page, item).click();

      await expect(said(page, RESULT[key])).toBeVisible();
      const withIcon = page.locator('p, div, output, span').filter({
        hasText: new RegExp(`^\\s*✓\\s*${RESULT[key]}\\s*$`),
      });
      await expect(withIcon.first()).toBeVisible();
      await expect(announced(page, RESULT[key])).toBeAttached();
      await expect(dialog(page)).toHaveCount(0);
      await expect(tile(page, item, 2)).toBeVisible();
      await expect(tile(page, item, 2)).toBeFocused();
      await expect(backpackTab(page)).toHaveAttribute('aria-current', 'page');
      expect(sent).toEqual([{ commandId: expect.any(String), action: key, itemId: item.id }]);
      expect(quantityOf(item)).toBe(2);
      expect(usesOf(NOA)).toBe(1);
      await expect.poll(() => pets.length).toBeGreaterThan(0);

      await tabsReady(page);
      await homeTab(page).click();
      await expect(home(page)).toBeVisible();
      await expectMeters(page, RAISED[key]);
      await page.waitForTimeout(500);
      const played = (await seen()).filter(({ stage }) => stage);
      expect(new Set(played.map(({ animation }) => animation))).toEqual(new Set(['idle']));
      expect(played.flatMap(({ layers }) => layers)).toEqual([]);
      await expect(page.getByText(RESULT[key]), 'it is not said again').toHaveCount(0);
    });
  }

  test('E04-REQ-49 (D-E04-29): until the answer «Usar» is sunken and «No» disabled, and nothing closes it', async ({
    page,
  }) => {
    await atBackpack(page, { [FOOD.id]: 3 });
    const sent = caresOf(page);
    const held = await holdOne(page, CARE);
    await useFood(page);
    await held.reached;

    const waiting = async () => {
      await expect(question(page, FOOD)).toBeVisible();
      await expect(yes(page, FOOD)).toHaveCSS('box-shadow', 'none');
      await expectDisabledStyle(no(page, FOOD));
    };
    await waiting();
    await touch(yes(page, FOOD));
    await touch(no(page, FOOD));
    await waiting();
    // The browser closes by force a dialog that has kept itself open once.
    for (let times = 0; times < 3; times += 1) {
      await page.keyboard.press('Escape');
      await waiting();
    }
    await question(page, FOOD).evaluate((element: HTMLDialogElement) => element.close());
    await waiting();
    await page.goBack();
    await waiting();
    // Nor what a read says meanwhile: the server decides.
    giveItems(NOA, { [OTHER_FOOD.id]: 1 });
    const read = listRead(page);
    await comeBackToTheApp(page);
    await read;
    await waiting();
    giveItems(NOA, { [FOOD.id]: 3 });
    expect(sent).toHaveLength(1);

    held.release();

    await expect(said(page, LABELS.results.feed)).toBeVisible();
    await expect(dialog(page)).toHaveCount(0);
    expect(sent).toHaveLength(1);
    await expect(tile(page, FOOD, 2)).toBeVisible();
    await page.goBack();
    await expect(home(page), 'no step is left behind').toBeVisible();
  });

  test('E04-REQ-49: if it runs out with the question open, nothing changes and the server decides', async ({
    page,
  }) => {
    await atBackpack(page, { [FOOD.id]: 1 });
    await openSheet(page, FOOD, 1);
    await ask(page, FOOD);
    giveItems(NOA, {});
    const read = listRead(page);
    await comeBackToTheApp(page);
    await read;
    await expect(question(page, FOOD)).toBeVisible();

    await yes(page, FOOD).click();

    await expect(said(page, LABELS.noneLeft)).toBeVisible();
    await expect(dialog(page)).toHaveCount(0);
    await expect(empty(page)).toBeVisible();
  });

  const [ONE, TWO, THREE] = itemsOf('feed') as [Item, Item, Item];
  for (const [what, quantities, used, next] of [
    ['the next tile', { [ONE.id]: 1, [TWO.id]: 1, [THREE.id]: 1 }, TWO, THREE],
    ['the one before, if it was the last', { [ONE.id]: 1, [TWO.id]: 1 }, TWO, ONE],
    ['«Ir a Casa», if it was the only one', { [ONE.id]: 1 }, ONE, null],
  ] as const) {
    test(`E04-REQ-49: the last unit takes its tile away, and the focus goes to ${what}`, async ({
      page,
    }) => {
      await atBackpack(page, quantities);
      await openSheet(page, used, 1);
      await ask(page, used);

      await yes(page, used).click();

      await expect(said(page, LABELS.results.feed)).toBeVisible();
      await expect(tile(page, used, 1)).toHaveCount(0);
      if (next) await expect(tile(page, next, 1)).toBeFocused();
      else {
        await expect(empty(page)).toBeVisible();
        await expect(goHome(page)).toBeFocused();
      }
      expect(storedStack(NOA, used)).toEqual({ quantity: 0, version: 2 });
    });
  }

  for (const { name, text, left, before } of OUTCOMES) {
    test(`${name}: from Mochila says «${text}» there, without «Reintentar», and reads again`, async ({
      page,
    }) => {
      await atBackpack(page, { [FOOD.id]: 3, [TOY.id]: 1 });
      await before(page);
      if (left === 0) giveItems(NOA, { [FOOD.id]: 0, [TOY.id]: 1 });
      const sent = caresOf(page);
      await openSheet(page, FOOD, 3);
      await ask(page, FOOD);
      const [items, pets] = [listRead(page), answerOf(page, LIST)];

      await yes(page, FOOD).click();

      await expect(said(page, text)).toBeVisible();
      await expect(announced(page, text)).toBeAttached();
      await expect(dialog(page)).toHaveCount(0);
      await expect(retry(page)).toHaveCount(0);
      await expect(backpackTab(page)).toHaveAttribute('aria-current', 'page');
      await items;
      await pets;
      await expect(left ? tile(page, FOOD, left) : tile(page, TOY, 1)).toBeFocused();
      await expect(tiles(page)).toHaveCount(left ? 2 : 1);
      expect(sent).toHaveLength(1);
      expect(quantityOf(FOOD)).toBe(left);
      expect(usesOf(NOA)).toBe(0);
    });
  }

  for (const [how, answer] of FAILURES) {
    test(`E04-REQ-49, E04-REQ-43: from Mochila, when ${how}, «Reintentar» sends the same command and item`, async ({
      page,
    }) => {
      await atBackpack(page, { [FOOD.id]: 3 });
      const sent = caresOf(page);
      await failNext(page, answer);
      await useFood(page);
      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await expect(dialog(page)).toHaveCount(0);
      await expect(tile(page, FOOD, 3)).toBeFocused();
      const held = await holdOne(page, CARE);

      await retry(page).click();
      await held.reached;

      await expect(said(page, LABELS.loading)).toBeVisible();
      await expect(dialog(page), 'it does not ask again').toHaveCount(0);
      held.release();
      await expect(said(page, LABELS.results.feed)).toBeVisible();
      await expect(tile(page, FOOD, 2)).toBeVisible();
      expect(sent).toHaveLength(2);
      expect(sent[0]).toMatchObject({ action: 'feed', itemId: FOOD.id });
      expect(sent[1]).toEqual(sent[0]);
      expect(quantityOf(FOOD)).toBe(2);
    });
  }

  test('E04-REQ-43: from Mochila, a lost answer and «Reintentar» spend one unit, also the last one', async ({
    page,
  }) => {
    await atBackpack(page, { [FOOD.id]: 1 });
    const sent = caresOf(page);
    await loseAnswer(page, CARE);
    await useFood(page, 1);
    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await expect(empty(page), 'the server had spent it').toBeVisible();

    await retry(page).click();

    await expect(said(page, LABELS.results.feed)).toBeVisible();
    expect(sent[1]).toEqual(sent[0]);
    expect(storedStack(NOA, FOOD)).toEqual({ quantity: 0, version: 2 });
    expect(usesOf(NOA)).toBe(1);
  });

  test('E04-REQ-49: from Mochila, without an answer for 10 s it offers «Reintentar»', async ({
    page,
  }) => {
    await page.clock.install();
    await atBackpack(page, { [FOOD.id]: 3 });
    const sent = caresOf(page);
    await page.route(`**${CARE}`, () => {}, { times: 1 });
    await useFood(page);
    await expect.poll(() => sent.length).toBe(1);

    await page.clock.runFor(10_500);

    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await expect(dialog(page)).toHaveCount(0);
    await retry(page).click();
    await expect(said(page, LABELS.results.feed)).toBeVisible();
    expect(sent[1]).toEqual(sent[0]);
    expect(quantityOf(FOOD)).toBe(2);
  });

  test('E04-REQ-49: the result and then each win, 3 s each, and no dot', async ({ page }) => {
    await page.clock.install();
    await atBackpack(page, { [FOOD.id]: 3 });
    const ever = await watchFor(page, [LABELS.backpackNews]);
    await winNext(page, CARE, TOY, MEDICINE);
    await stopTheClock(page);
    await tile(page, FOOD, 3).click();
    await untilThere(page, itemSheet(page, FOOD));
    await useButton(page, FOOD).click();
    await untilThere(page, question(page, FOOD));
    await page.clock.runFor(500);
    const read = listRead(page);

    await yes(page, FOOD).click();

    await untilSaid(page, LABELS.results.feed);
    const texts = [LABELS.results.feed, wonText(TOY), wonText(MEDICINE)];
    const told = await listenFor(page, 11_000, texts);
    expect(told.map(({ text }) => text)).toEqual(texts);
    told.forEach(expectThreeSeconds);
    await read;
    expect(await ever()).toEqual([]);
  });

  test('E04-REQ-49: a result with nothing behind stays until a tile is touched', async ({
    page,
  }) => {
    await page.clock.install();
    await atBackpack(page, { [FOOD.id]: 3 });
    await useFood(page);
    await expect(said(page, LABELS.results.feed)).toBeVisible();
    await stopTheClock(page);
    const told = await listenFor(page, 8000, [LABELS.results.feed]);
    expect(told).toEqual([{ text: LABELS.results.feed, ms: 8000 }]);

    await tile(page, FOOD, 2).click();
    await untilThere(page, itemSheet(page, FOOD));

    await expect(page.getByText(LABELS.results.feed)).toHaveCount(0);
    await closeSheet(page, FOOD).click();
    await page.clock.runFor(1000);
    await expect(page.getByText(LABELS.results.feed)).toHaveCount(0);
  });

  test('E04-REQ-49 (D-E04-36): no time passes for a win while the sheet of an item is open', async ({
    page,
  }) => {
    await page.clock.install();
    await atBackpack(page, { [FOOD.id]: 3 });
    await winNext(page, CARE, TOY);
    await useFood(page);
    await expect(said(page, LABELS.results.feed)).toBeVisible();
    await expect(tile(page, FOOD, 2)).toBeVisible();
    await stopTheClock(page);

    await tile(page, FOOD, 2).click();
    await untilThere(page, itemSheet(page, FOOD));
    await page.clock.runFor(5000);
    await expect(page.getByText(wonText(TOY))).toHaveCount(0);
    await closeSheet(page, FOOD).click();

    await untilSaid(page, wonText(TOY));
    const told = await listenFor(page, 5000, [wonText(TOY)]);
    expect(told).toHaveLength(1);
    told.forEach(expectThreeSeconds);
  });

  test('E04-REQ-49: what is said is over the bar and covers no tile', { tag: '@desktop' }, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await atBackpack(page, ALL_NINE);
    const quantity = ALL_NINE[FOOD.id] as number;
    await openSheet(page, FOOD, quantity);
    await ask(page, FOOD);

    await yes(page, FOOD).click();

    const message = said(page, LABELS.results.feed);
    await expect(message).toBeVisible();
    await message.scrollIntoViewIfNeeded();
    await expectInSight(message);
    await expectApart(message, [tabBar(page), ...(await tiles(page).all())]);
  });

  test('E04-REQ-49: without a connection «Usar» is disabled in both, and «Cerrar» and «No» work', async ({
    page,
  }) => {
    await atBackpack(page, { [FOOD.id]: 3 });
    const sent = caresOf(page);
    await openSheet(page, FOOD, 3);
    await ask(page, FOOD);
    await expect(yes(page, FOOD)).not.toHaveAttribute('aria-disabled', 'true');

    await page.context().setOffline(true);
    await expectDisabledStyle(yes(page, FOOD));
    await touch(yes(page, FOOD));
    await no(page, FOOD).click();
    await expectDisabledStyle(useButton(page, FOOD));
    await touch(useButton(page, FOOD));
    await expect(question(page, FOOD)).toHaveCount(0);
    await closeSheet(page, FOOD).click();
    await expect(dialog(page)).toHaveCount(0);
    await expectOfflineBand(page);
    await page.context().setOffline(false);

    await openSheet(page, FOOD, 3);
    await expect(useButton(page, FOOD)).not.toHaveAttribute('aria-disabled', 'true');
    expect(sent, 'nothing waits in a queue').toEqual([]);
  });

  test('E04-REQ-49: a session that is over asks for the PIN, and nothing is spent', async ({
    page,
  }) => {
    await atBackpack(page, { [FOOD.id]: 3 });
    await openSheet(page, FOOD, 3);
    await ask(page, FOOD);
    closeSessionsOf(NOA);
    // Only the answer to the use can tell.
    for (const path of [LIST, ITEMS_PATH]) await page.route(`**${path}`, (route) => route.abort());

    await yes(page, FOOD).click();

    await expect(heading(page, LABELS.writePin)).toBeVisible();
    await expect(dialog(page)).toHaveCount(0);
    expect(quantityOf(FOOD)).toBe(3);
    for (const path of [LIST, ITEMS_PATH]) await page.unroute(`**${path}`);
    await typePin(page, PIN);
    await expect(tile(page, FOOD, 3)).toBeVisible();
  });

  /** The words of the button, also while it is behind a dialog. */
  const retryBehind = (page: Page) => page.locator('button', { hasText: LABELS.retry });

  test('E04-REQ-49 (D-E04-36): «No ha podido ser» is not there behind a sheet and comes back; «Reintentar» stays until another use', async ({
    page,
  }) => {
    await atBackpack(page, { [FOOD.id]: 3, [TOY.id]: 1 });
    const sent = caresOf(page);
    await failNext(page, null);
    await useFood(page);
    await expect(said(page, LABELS.actionFailed)).toBeVisible();

    await openSheet(page, TOY, 1);
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    await expect(retryBehind(page)).toHaveCount(1);
    await closeSheet(page, TOY).click();
    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await expect(retry(page)).toBeVisible();

    await openSheet(page, TOY, 1);
    await ask(page, TOY);
    await no(page, TOY).click();
    await expect(retryBehind(page)).toHaveCount(1);
    await ask(page, TOY);
    await yes(page, TOY).click();

    await expect(said(page, LABELS.results.play)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    expect(sent.map(({ itemId }) => itemId)).toEqual([FOOD.id, TOY.id]);
    expect([quantityOf(FOOD), quantityOf(TOY)]).toEqual([3, 0]);
  });

  test('E04-REQ-49: in a sheet opened during a «Reintentar», «Usar» is disabled until the answer', async ({
    page,
  }) => {
    await atBackpack(page, { [FOOD.id]: 3, [TOY.id]: 1 });
    const sent = caresOf(page);
    await failNext(page, null);
    await useFood(page);
    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    const held = await holdOne(page, CARE);
    await retry(page).click();
    await held.reached;

    await openSheet(page, TOY, 1);
    await expect(useButton(page, TOY)).toHaveAttribute('aria-disabled', 'true');
    await touch(useButton(page, TOY));
    await expect(question(page, TOY)).toHaveCount(0);
    held.release();

    await expect(useButton(page, TOY)).not.toHaveAttribute('aria-disabled', 'true');
    await expect(itemSheet(page, TOY), 'the answer does not close it').toBeVisible();
    await expect(page.getByText(LABELS.results.feed)).toHaveCount(0);
    await closeSheet(page, TOY).click();
    await expect(said(page, LABELS.results.feed)).toBeVisible();
    expect(sent).toHaveLength(2);
    expect(quantityOf(FOOD)).toBe(2);
  });

  for (const [what, quantities, used, next] of [
    ['its tile', { [FOOD.id]: 1, [OTHER_FOOD.id]: 2 }, OTHER_FOOD, OTHER_FOOD],
    [
      'the first tile left, if its own has gone',
      { [FOOD.id]: 1, [OTHER_FOOD.id]: 1 },
      OTHER_FOOD,
      FOOD,
    ],
    ['«Ir a Casa», if none is left', { [FOOD.id]: 1 }, FOOD, null],
  ] as const) {
    test(`E04-REQ-49: after «Reintentar» the focus goes to ${what}, and never to a message`, async ({
      page,
    }) => {
      await atBackpack(page, quantities);
      const quantity = (quantities as Record<string, number>)[used.id] as number;
      await loseAnswer(page, CARE);
      await openSheet(page, used, quantity);
      await ask(page, used);
      await yes(page, used).click();
      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      // The server had spent it, and the list has been read again.
      const place = next ? tile(page, next, 1) : goHome(page);
      await expect(place).toBeVisible();
      await expect(tile(page, used, quantity)).toHaveCount(0);
      const held = await holdOne(page, CARE);
      await retry(page).focus();

      await page.keyboard.press('Enter');
      await held.reached;

      await expect(said(page, LABELS.loading)).toBeVisible();
      await expect(place).toBeFocused();
      held.release();
      await expect(said(page, LABELS.results.feed)).toBeVisible();
      await expect(place).toBeFocused();
    });
  }

  test('E04-REQ-50: a Carogotchi that no longer exists: «Ha cambiado», without «Reintentar», and they are read again', async ({
    page,
  }) => {
    await atBackpack(page, { [FOOD.id]: 3 });
    await openSheet(page, FOOD, 3);
    await ask(page, FOOD);
    takePetAway(NOA);
    giveItems(NOA, { [FOOD.id]: 3 });
    const answered = answerOf(page, '/care');
    const pets = answerOf(page, LIST);

    await yes(page, FOOD).click();

    expect((await answered).status()).toBe(404);
    await expect(said(page, LABELS.hasChanged)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    await pets;
    await page.waitForTimeout(100);
    await openSheet(page, FOOD, 3);
    await useButton(page, FOOD).click();
    await expect(itemSheet(page, FOOD).getByText(LABELS.cannotUseYet).first()).toBeVisible();
    expect(quantityOf(FOOD)).toBe(3);
  });

  test('E04-REQ-42, E04-REQ-43: the last unit used from two tabs is spent once, and the other one says so', async ({
    page,
  }) => {
    await atBackpack(page, { [FOOD.id]: 1 });
    const other = await page.context().newPage();
    await other.goto('/');
    await expect(home(other)).toBeVisible();
    await openBackpack(other);
    for (const tab of [page, other]) {
      await openSheet(tab, FOOD, 1);
      await ask(tab, FOOD);
      await expect(yes(tab, FOOD)).not.toHaveAttribute('aria-disabled', 'true');
    }

    await Promise.all([page, other].map((tab) => yes(tab, FOOD).click()));

    for (const tab of [page, other]) {
      await expect(
        said(tab, LABELS.results.feed).or(said(tab, LABELS.noneLeft)).first(),
      ).toBeVisible();
      await expect(empty(tab)).toBeVisible();
    }
    const done = await Promise.all(
      [page, other].map((tab) => said(tab, LABELS.results.feed).isVisible()),
    );
    expect(done.filter(Boolean)).toHaveLength(1);
    expect(storedStack(NOA, FOOD)).toEqual({ quantity: 0, version: 2 });
    expect(usesOf(NOA)).toBe(1);
  });
});

test.describe('the session of another Member (INV-1, INV-7)', () => {
  /** Only the answer to the use can tell that the session is now of Gil. */
  async function hideTheReads(page: Page) {
    for (const path of [LIST, ITEMS_PATH]) await page.route(`**${path}`, (route) => route.abort());
  }

  /** Neither has spent anything, and the page has stopped showing what was of Noa. */
  async function expectNothingSpent(page: Page) {
    await expect(dialog(page)).toHaveCount(0);
    await expect(retry(page)).toBeVisible();
    await expect(careKey(page, 'feed')).toHaveCount(0);
    await expect(tiles(page)).toHaveCount(0);
    expect([quantityOf(FOOD), quantityOf(FOOD, GIL)]).toEqual([3, 5]);
    expect([usesOf(NOA), usesOf(GIL)]).toEqual([0, 0]);
  }

  test('E04-REQ-38: a care sheet left open does not use the items of the one who has entered', async ({
    page,
  }) => {
    give({}, GIL);
    giveItems(GIL, { [FOOD.id]: 5 });
    await atHome(page, { [FOOD.id]: 3 });
    await openCareSheet(page, 'feed');
    await hideTheReads(page);
    await gilEnters(page);
    const answered = answerOf(page, '/care');

    await itemOption(page, 'feed', FOOD, 3).click();

    expect((await answered).status()).toBe(403);
    await expectNothingSpent(page);
  });

  test('E04-REQ-38: nor does a question left open in Mochila', async ({ page }) => {
    give({}, GIL);
    giveItems(GIL, { [FOOD.id]: 5 });
    await atBackpack(page, { [FOOD.id]: 3 });
    await openSheet(page, FOOD, 3);
    await ask(page, FOOD);
    await hideTheReads(page);
    await gilEnters(page);
    const answered = answerOf(page, '/care');

    await yes(page, FOOD).click();

    expect((await answered).status()).toBe(403);
    await expectNothingSpent(page);
  });

  test('E04-REQ-46: a use answered when another Member has entered says nothing to them', async ({
    page,
  }) => {
    give({}, GIL);
    giveItems(GIL, { [FOOD.id]: 5 });
    await atHome(page, { [FOOD.id]: 3 });
    const held = await holdOne(page, CARE, { server: true });
    await openCareSheet(page, 'feed');
    await itemOption(page, 'feed', FOOD, 3).click();
    await held.reached;
    await signOut(page);
    await profile(page, GIL).click();
    const read = listRead(page);
    await typePin(page, PIN);
    await expect(careKey(page, 'feed')).toBeVisible();
    await read;
    const ever = await watchFor(page, [
      LABELS.results.feed,
      LABELS.actionFailed,
      LABELS.itemTile(FOOD.name, 2),
      LABELS.itemTile(FOOD.name, 3),
    ]);
    const answered = answerOf(page, '/care');

    held.release();
    await answered;
    await page.waitForTimeout(300);

    await openCareSheet(page, 'feed');
    await expect(itemOption(page, 'feed', FOOD, 5)).toBeVisible();
    expect(await ever()).toEqual([]);
    expect([quantityOf(FOOD), quantityOf(FOOD, GIL)]).toEqual([2, 5]);
  });

  test('E04-REQ-45: the list of the first one opens no sheet for the second one', async ({
    page,
  }) => {
    give({}, GIL);
    await atHome(page, { [FOOD.id]: 3 });
    await signOut(page);
    await page.route(`**${ITEMS_PATH}`, (route) => route.abort());
    await profile(page, GIL).click();
    await typePin(page, PIN);
    await expect(careKey(page, 'feed')).toBeVisible();

    await careKey(page, 'feed').click();

    await expect(layer(page, LAYER.feed)).toBeVisible();
    await expect(anyCareSheet(page)).toHaveCount(0);
  });
});

test.describe('layout, keyboard and colours', () => {
  /** At the bottom, 80 % high at most, without sideways scroll. */
  async function expectAtBottom(page: Page, sheet: Locator) {
    await expect
      .poll(() =>
        sheet.evaluate((element) => {
          const { top, bottom } = element.getBoundingClientRect();
          return {
            under: Math.round(window.innerHeight - bottom),
            low: (bottom - top) / window.innerHeight <= 0.801,
            sideways: element.scrollWidth - element.clientWidth,
          };
        }),
      )
      .toEqual({ under: 0, low: true, sideways: 0 });
    expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
  }

  const SIZES = [
    [360, 740, false],
    [320, 640, false],
    [320, 640, true],
    [740, 360, false],
    [1280, 800, false],
  ] as const;
  const MANY = Object.fromEntries(ITEMS.map(({ id }) => [id, 12]));

  for (const [width, height, doubled] of SIZES) {
    const where = `at ${width}×${height}${doubled ? ' with text at 200 %' : ''}`;

    test(`E04-REQ-45: ${where} every option of the three sheets can be read and touched`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      if (doubled) await doubleTextSize(page);
      for (const key of ITEM_KEYS) {
        if (key === 'feed') await atHome(page, MANY);
        if (key === 'heal') {
          changePet(NOA, "food = 0, wellbeing = 'sick'");
          await comeBackToTheApp(page);
          await expect(careKey(page, 'heal')).not.toHaveAttribute('aria-disabled', 'true');
        }
        const sheet = await openCareSheet(page, key);
        await expectAtBottom(page, sheet);
        const title = sheet.getByRole('heading', { name: LABELS.careSheets[key] });
        await expectUncut(title);
        await expectWholeWords(title);
        await expectInSight(closeCareSheet(page, key));
        const words = [LABELS.freeCare[key], ...itemsOf(key).map((item) => item.name)];
        for (const [at, option] of (await optionsOf(page, key).all()).entries()) {
          await option.scrollIntoViewIfNeeded();
          await expectInSight(option);
          expect((await option.boundingBox())?.height).toBeGreaterThanOrEqual(64);
          const text = option.getByText(words[at] as string, { exact: true });
          await expectUncut(text);
          await expectWholeWords(text);
        }
        await expectInSight(closeCareSheet(page, key));
        await closeCareSheet(page, key).click();
      }
    });

    test(`E04-REQ-48, E04-REQ-49: ${where} «Usar», a reason and the question can be read and touched`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      if (doubled) await doubleTextSize(page);
      await atBackpack(page, MANY);
      // The food with two effects is the longest sheet.
      const long = itemsOf('feed').find(({ effect }) => 'happiness' in effect) as Item;
      const sheet = await openSheet(page, long, 12);
      await expectAtBottom(page, sheet);
      const give = button(sheet, LABELS.give);
      for (const one of [useButton(page, long), give, closeSheet(page, long)]) {
        await expectInSight(one);
      }
      await expectApart(useButton(page, long), [give]);

      await ask(page, long);
      const text = dialog(page).getByText(questionFor(long), { exact: true });
      await expectUncut(text);
      await expectWholeWords(text);
      for (const one of [yes(page, long), no(page, long)]) {
        await one.scrollIntoViewIfNeeded();
        await expectInSight(one);
        const box = await one.boundingBox();
        expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(48);
      }
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
      await no(page, long).click();
      await closeSheet(page, long).click();

      // The longest reason.
      changePet(NOA, "food = 0, wellbeing = 'sick'");
      const read = answerOf(page, LIST);
      await comeBackToTheApp(page);
      await read;
      await page.waitForTimeout(200);
      const other = await openSheet(page, TOY, 12);
      await useButton(page, TOY).click();
      const reason = said(page, LABELS.isSick);
      await expect(other.getByText(LABELS.isSick).first()).toBeVisible();
      await expectUncut(reason);
      await expectInSight(useButton(page, TOY));
      await expectInSight(closeSheet(page, TOY));
      // In a short window it is what comes last, and the sheet scrolls to it.
      await bringIntoView(button(other, LABELS.give));
      await expectInSight(button(other, LABELS.give));
    });
  }

  test('E04-REQ-49: with the keyboard alone, from the tile to the result', {
    tag: '@desktop',
  }, async ({ page }) => {
    await atBackpack(page, { [FOOD.id]: 3, [TOY.id]: 1 });
    await tabTo(page, tile(page, FOOD, 3));
    await page.keyboard.press('Enter');
    await expect(useButton(page, FOOD)).toBeFocused();
    await expectNothingBehind(itemSheet(page, FOOD));
    await expectFocusKept(page, itemSheet(page, FOOD), 3);
    await tabTo(page, useButton(page, FOOD));
    await page.keyboard.press('Space');
    await expect(no(page, FOOD)).toBeFocused();
    await expectNothingBehind(question(page, FOOD));
    await expectFocusKept(page, question(page, FOOD), 3);
    await tabTo(page, yes(page, FOOD));
    await expect(yes(page, FOOD)).not.toHaveAttribute('aria-disabled', 'true');

    await page.keyboard.press('Enter');

    await expect(said(page, LABELS.results.feed)).toBeVisible();
    await expect(tile(page, FOOD, 2)).toBeFocused();
  });

  for (const [how, set] of WAYS) {
    test(`E04-REQ-49: with ${how}, neither the question nor its result moves`, async ({ page }) => {
      await set(page);
      await atBackpack(page, { [FOOD.id]: 3 });
      await openSheet(page, FOOD, 3);
      await expectStill(page);
      await ask(page, FOOD);
      await expectStill(page);

      await yes(page, FOOD).click();

      await expect(said(page, LABELS.results.feed)).toBeVisible();
      await expectStill(page);
    });
  }

  test('E04-REQ-45, E04-REQ-49: with forced colours, controls keep a line and what is disabled a dashed one', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await atHome(page, { [FOOD.id]: 3 });
    const line = (target: Locator) =>
      target.evaluate((element) => {
        const { borderTopStyle, borderTopWidth } = getComputedStyle(element);
        return Number.parseFloat(borderTopWidth) > 0 ? borderTopStyle : 'none';
      });
    await openCareSheet(page, 'feed');
    for (const option of await optionsOf(page, 'feed').all()) {
      expect(await line(option)).toBe('solid');
    }
    await expect(itemOption(page, 'feed', FOOD, 3).locator('svg')).toBeVisible();
    await page.context().setOffline(true);
    await expect.poll(() => line(freeOption(page, 'feed'))).toBe('dashed');
    await page.context().setOffline(false);
    await closeCareSheet(page, 'feed').click();

    await openBackpack(page);
    await openSheet(page, FOOD, 3);
    await ask(page, FOOD);
    expect([await line(yes(page, FOOD)), await line(no(page, FOOD))]).toEqual(['solid', 'solid']);
    const held = await holdOne(page, CARE);
    await yes(page, FOOD).click();
    await held.reached;
    await expect.poll(() => line(no(page, FOOD))).toBe('dashed');
    expect(await line(yes(page, FOOD))).toBe('solid');
    held.release();
    await expect(said(page, LABELS.results.feed)).toBeVisible();
  });

  test('E04-REQ-45: the free one has the little house of the tab, and no item has it', async ({
    page,
  }) => {
    await atHome(page, { [FOOD.id]: 3 });
    const pixels = (target: Locator) =>
      target
        .locator('svg')
        .first()
        .evaluate((svg) =>
          [...svg.querySelectorAll('rect')]
            .map((rect) =>
              ['x', 'y', 'width', 'height'].map((name) => rect.getAttribute(name)).join(),
            )
            .join(';'),
        );
    const house = await pixels(homeTab(page));

    await openCareSheet(page, 'feed');

    expect(await pixels(freeOption(page, 'feed'))).toBe(house);
    expect(await pixels(itemOption(page, 'feed', FOOD, 3))).not.toBe(house);
  });
});
