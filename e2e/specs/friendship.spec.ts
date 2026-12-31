/**
 * Story 7.1: one of a Member goes on a date with that of another, and their friendship grows. Screens
 * and the list of tests in `apps/api/test/CONTRACTS-7.1.md`; steps in `support/friendship.ts`;
 * Families in `support/social.ts`; texts in `support/labels.ts`.
 */
import { announced, failure, LIST, loseAnswer, retry, said } from '../support/adoption';
import {
  alterNext,
  drawingOf,
  homeTab,
  newsTab,
  stopTheClock,
  tabBar,
  watchFor,
} from '../support/backpack';
import { statMeter } from '../support/care';
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import { bringIntoView, drawnInDesign, saidOutside, shown, touch } from '../support/collection';
import {
  addFamily,
  addMembers,
  giveFriendship,
  givePet,
  givePets,
  giveUses,
  localSql,
  removeFamily,
  retireProfile,
} from '../support/database';
import { button, typePin } from '../support/entry';
import { expectDisabledStyle, expectOfflineBand } from '../support/entry-notices';
import { scrollDown } from '../support/families';
import {
  approvedDateIcon,
  ask,
  BRISA,
  CARDO,
  closeScene,
  closeSheet,
  dateAnswered,
  dateKey,
  dateOf,
  dateRow,
  dateRows,
  dateSheet,
  dateSquares,
  datesSent,
  datesWritten,
  dialogs,
  drawingOfDate,
  eggRow,
  expectDate,
  expectDateUses,
  expectFriendship,
  expectHeartDrawing,
  expectHeartsIn,
  expectScene,
  friendshipOf,
  friendshipRows,
  goKey,
  goOnDate,
  heartIcon,
  LIVE,
  letGo,
  MUSGO,
  meterIn,
  NUBE,
  noKey,
  okayKey,
  openBrisa,
  openDate,
  question,
  refuseDate,
  running,
  sceneMain,
  seed,
  underTheButtons,
  visit,
  visiting,
  visitWithoutList,
  watchHearts,
  ZARZA,
} from '../support/friendship';
import { LABELS } from '../support/labels';
import { comeBackToTheApp, expectInSight } from '../support/pin-session';
import { expectRoom, holdOne } from '../support/scene-states';
import {
  asleep,
  atClan,
  back,
  boxOf,
  changeNamed,
  clanTitle,
  DATE,
  drawn,
  EMOTE,
  EMOTES,
  emoteOption,
  emoteSheet,
  enter,
  FAMILY,
  families,
  forgetUses,
  GIL,
  giftSheet,
  HELP,
  HELPS,
  HOLD_MS,
  helpKey,
  helpOf,
  helpsReady,
  IRIS,
  listed,
  memberIdOf,
  NOA,
  OTHER_FAMILY,
  openClan,
  openVisit,
  PAGE,
  PIN,
  petIdNamed,
  petNamed,
  refuseHelp,
  requestsOf,
  SIZES,
  sad,
  sendAway,
  sendKey,
  sendOf,
  sick,
  storedNamed,
  unfold,
  visitMain,
  well,
} from '../support/social';
import { expect, type Locator, type Page, test } from '../support/test';
import {
  closeSessionsOf,
  countArrivals,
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
  addFamily(OTHER_FAMILY.name, OTHER_FAMILY.code);
  addMembers(OTHER_FAMILY.name, [IRIS], PIN);
});
test.afterEach(() => {
  removeFamily(FAMILY.name);
  removeFamily(OTHER_FAMILY.name);
});

const EGG = { warmth: 3 };
const FULL = { food: 7200, hygiene: 7200, happiness: 7200, energy: 7200 };
/** It takes any help. */
const HUNGRY = { food: 2000, hygiene: 4000, happiness: 4000, energy: 4000 };
const [HOLA] = EMOTES as [(typeof EMOTES)[number]];
const FAILURES: string[] = [LABELS.actionFailed, LABELS.retry];

/** The page says it, to who looks and to who listens, and nothing is open any more. */
async function expectSaid(page: Page, text: string) {
  await expect(said(page, text)).toBeVisible();
  await expect(announced(page, text)).toBeAttached();
  await expect(dialogs(page)).toHaveCount(0);
}

/** The visit is read again, as when somebody comes back to the app. */
const refresh = (page: Page) =>
  Promise.all([
    page.waitForResponse(
      (answer) => answer.request().method() === 'GET' && PAGE.test(new URL(answer.url()).pathname),
    ),
    comeBackToTheApp(page),
  ]);

async function sendEmote(page: Page, left = 5) {
  await sendKey(page, 'emote', left).click();
  await expect(emoteSheet(page)).toBeVisible();
  await letGo(page);
  await emoteOption(page, HOLA.name).click();
}

/** A date that has failed without reaching the server, with «Reintentar» on offer. */
async function failedDate(page: Page) {
  await refuseDate(page, failure(409, 'conflict'));
  await goOnDate(page);
  await expect(retry(page)).toBeVisible();
  await expect(dialogs(page)).toHaveCount(0);
}

const nothingWritten = () => {
  expect(datesWritten()).toEqual({ uses: 0, facts: 0 });
  expect(friendshipRows()).toBe(0);
};

test('E07-REQ-30, E07-REQ-33 (R183): the second date of the day, spent on another device with the question open: «Vuelve mañana», and nothing is saved', {
  tag: '@ci',
}, async ({ page }) => {
  await visiting(page);
  await expectDateUses(page, 1);
  await ask(page);
  giveUses(NOA, 'date', 1);
  await letGo(page);
  const { pages } = requestsOf(page);

  await goKey(page).click();

  await expectSaid(page, LABELS.comeBackTomorrow);
  await expect(retry(page)).toHaveCount(0);
  await expect(sceneMain(page)).toHaveCount(0);
  await expectDateUses(page, 0);
  expect(pages().length, 'the visit is read again').toBeGreaterThan(0);
  expect(datesWritten()).toEqual({ uses: 1, facts: 0 });
  expect(friendshipRows()).toBe(0);
  expect(storedNamed(BRISA)).toMatchObject({ version: 1 });
  expect(storedNamed(MUSGO)).toMatchObject({ version: 1 });
});

test('E07-REQ-11, E07-REQ-33 (R146): a date with the Carogotchi of another as own is forbidden, and nothing is saved', {
  tag: '@ci',
}, async ({ page }) => {
  givePet(IRIS, well(BRISA));
  givePet(GIL, well(CARDO));
  givePet(NOA, well(MUSGO));
  await enter(page);
  const memberId = memberIdOf(NOA);
  const visited = petIdNamed(BRISA);

  // No screen offers it: sent from the page, with its session. That of a relative, and the visited.
  for (const other of [CARDO, BRISA]) {
    const answer = await page.evaluate(
      async ([id, body]) => {
        const response = await fetch(`/api/carogotchis/${id}/date`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
        });
        return { status: response.status, code: (await response.json()).error?.code };
      },
      [
        visited,
        JSON.stringify({
          commandId: crypto.randomUUID(),
          memberId,
          withCarogotchiId: petIdNamed(other),
        }),
      ] as const,
    );
    expect(answer, `with ${other} as own`).toEqual({ status: 403, code: 'forbidden' });
  }

  nothingWritten();
  for (const name of [MUSGO, BRISA, CARDO]) {
    expect(storedNamed(name), name).toMatchObject({ version: 1 });
  }
});

test.describe('layout', () => {
  for (const [width, height] of SIZES) {
    test(`E07-REQ-25 to E07-REQ-29 (R173, R178, R193): at ${width}×${height}: the three buttons, the card, the sheet with 3, the question and the scene`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await visiting(page, { own: [well(MUSGO), asleep(NUBE), EGG] });
      const keys = [sendOf(page, 'gift'), dateOf(page), sendOf(page, 'emote')];
      // 320×480 is not one of those of R173.
      if (height >= 560) {
        expect(await page.evaluate(() => window.scrollY)).toBe(0);
        for (const key of keys) await expectInSight(key);
      }
      for (const key of keys) {
        await bringIntoView(key);
        await expectInSight(key);
      }
      const boxes = [];
      for (const key of keys) boxes.push(await boxOf(key));
      const [gift, date, emote] = boxes as [
        (typeof boxes)[0],
        (typeof boxes)[0],
        (typeof boxes)[0],
      ];
      for (const box of boxes) expect(box.height).toBeGreaterThanOrEqual(64);
      if (gift.y === date.y) {
        expect(date.y, 'three columns').toBe(emote.y);
        expect(gift.x).toBeLessThan(date.x);
        expect(date.x).toBeLessThan(emote.x);
      } else {
        expect([date.x, emote.x], 'or one column').toEqual([gift.x, gift.x]);
        expect(gift.y).toBeLessThan(date.y);
        expect(date.y).toBeLessThan(emote.y);
      }
      await expectRoom(page);

      await scrollDown(page);
      await expectInSight(meterIn(page));
      const meter = await boxOf(meterIn(page));
      const bottom = Math.max(...(await Promise.all(keys.map(boxOf))).map((b) => b.y + b.height));
      expect(meter.y, 'under the row of the buttons').toBeGreaterThanOrEqual(bottom);
      expect(meter.y + meter.height).toBeLessThanOrEqual((await boxOf(tabBar(page))).y);

      await bringIntoView(dateOf(page));
      const sheet = await openDate(page);
      await expect(dateRows(page)).toHaveCount(3);
      await expectRoom(page);
      for (const at of [0, 1, 2]) {
        const one = dateRows(page).nth(at);
        await bringIntoView(one);
        await expectInSight(one);
        expect((await boxOf(one)).height).toBeGreaterThanOrEqual(64);
        await expectInSight(sheet.getByRole('heading', { name: LABELS.dateSheet }));
        await expectInSight(closeSheet(page));
      }
      // A reason is said out of what scrolls (R179).
      await touch(eggRow(page));
      await expectInSight(sheet.locator(LIVE).getByText(LABELS.isEgg));

      await dateRow(page).click();
      await expect(question(page)).toBeVisible();
      await expectRoom(page);
      for (const one of [goKey(page), noKey(page)]) {
        await bringIntoView(one);
        await expectInSight(one);
        const box = await boxOf(one);
        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(48);
      }
      await letGo(page);
      await goKey(page).click();

      await expectScene(page);
      await expectRoom(page);
      await bringIntoView(okayKey(page));
      await expectInSight(okayKey(page));
      const [main, okay] = [await boxOf(sceneMain(page)), await boxOf(okayKey(page))];
      expect(okay.width, '«¡Vale!» is as wide as the screen').toBeGreaterThanOrEqual(
        main.width - 48,
      );
    });
  }
});

test('E07-REQ-27 to E07-REQ-29 (R181, R182, R192, R193): with the keyboard: the order, the sheet, the question, the scene, Esc and the focus after each one', {
  tag: '@desktop',
}, async ({ page }) => {
  await visiting(page, { visited: well(BRISA, { stats: HUNGRY }), own: [well(MUSGO), well(NUBE)] });
  await refuseHelp(page, failure(409, 'conflict'));
  await helpKey(page, 'cheer').focus();
  await page.keyboard.press('Enter');
  await expect(retry(page)).toBeVisible();
  await helpsReady(page);

  await back(page).focus();
  const order = [
    drawn(page, LABELS.visitedPet(BRISA, 'cría', IRIS, 'está bien')).first(),
    helpKey(page, 'feed'),
    helpKey(page, 'clean'),
    helpKey(page, 'cheer'),
    retry(page),
    sendKey(page, 'gift'),
    dateKey(page),
    sendKey(page, 'emote'),
    // The card is no stop (R170).
    homeTab(page),
  ];
  for (const next of order) {
    await page.keyboard.press('Tab');
    await expect(next).toBeFocused();
  }
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(dateKey(page)).toBeFocused();
  await expect(dateKey(page)).toHaveCSS('outline-style', 'solid');

  await page.keyboard.press('Enter');
  await expect(dateRow(page), 'the first that can go').toBeFocused();
  await expectFocusKept(page, dateSheet(page), 4);
  await page.keyboard.press('Escape');
  await expect(dialogs(page)).toHaveCount(0);
  await expect(dateKey(page)).toBeFocused();

  await page.keyboard.press('Space');
  await expect(dateRow(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(noKey(page)).toBeFocused();
  await expectNothingBehind(question(page));
  await expectFocusKept(page, question(page), 3);
  await page.keyboard.press('Escape');
  await expect(question(page)).toHaveCount(0);
  await expect(dateRow(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(noKey(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dateRow(page)).toBeFocused();

  await page.keyboard.press('Enter');
  await letGo(page);
  await goKey(page).focus();
  await page.keyboard.press('Enter');
  await expectScene(page);
  await expect(okayKey(page)).toBeFocused();
  await expect(okayKey(page)).not.toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('Enter');

  await expect(visitMain(page, BRISA)).toBeVisible();
  await expect(dateKey(page, 0), 'still there without uses').toBeFocused();
});

test('E07-REQ-25 to E07-REQ-27 (R193): with forced colours: a full and an empty heart, the button spent and a row that cannot go', {
  tag: '@desktop',
}, async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  seed({ own: [well(MUSGO), asleep(NUBE)] });
  giveFriendship(MUSGO, BRISA, 9);
  await atClan(page);
  await openBrisa(page);
  await expectDate(page);
  const border = (target: Locator) =>
    target.evaluate((element) => {
      const { borderTopStyle, borderTopWidth } = getComputedStyle(element);
      return Number.parseFloat(borderTopWidth) > 0 ? borderTopStyle : 'none';
    });
  const told = async (scope: Locator) => {
    await bringIntoView(scope);
    const [full, empty] = [
      await heartIcon(scope, 0).screenshot(),
      await heartIcon(scope, 4).screenshot(),
    ];
    expect(full.equals(empty), 'a full heart can be told from an empty one').toBe(false);
  };

  await expectFriendship(page, 2);
  await told(meterIn(page));
  expect(await border(dateOf(page))).toBe('solid');

  await openDate(page);
  expect(await border(dateRow(page, MUSGO, 2))).toBe('solid');
  expect(await border(dateRow(page, NUBE, 0, LABELS.isAsleep))).toBe('dashed');
  await told(dateRow(page, MUSGO, 2));
  await closeSheet(page).click();

  giveUses(NOA, 'date', 1);
  await refresh(page);
  await expectDateUses(page, 0);
  expect(await border(dateOf(page))).toBe('dashed');
});

for (const [what, media, isText] of [
  ['dark', { forcedColors: 'active', colorScheme: 'dark' }, true],
  ['none, on a dark system', { forcedColors: 'none', colorScheme: 'dark' }, false],
] as const) {
  test(`E07-REQ-26 (R202, as R132): forced colours, ${what}: the line of the icon of «Cita» is ${isText ? 'of the colour of the text' : 'ink'}`, async ({
    page,
  }) => {
    await page.emulateMedia(media);
    await visiting(page);

    const { line, text } = await dateOf(page).evaluate((element, rows) => {
      const pixels = [...(element.querySelector('svg')?.querySelectorAll('rect') ?? [])];
      const isLine = (pixel: Element) =>
        rows[Number(pixel.getAttribute('y'))]?.[Number(pixel.getAttribute('x'))] === 'K';
      return {
        line: [...new Set(pixels.filter(isLine).map((pixel) => getComputedStyle(pixel).fill))],
        text: getComputedStyle(element).color,
      };
    }, approvedDateIcon());

    if (isText) expect(text).toBe('rgb(255, 255, 255)');
    expect(line).toEqual([isText ? text : 'rgb(43, 34, 51)']);
  });
}

// The server always sends them (R144): only an answer that is written by hand has none.
test('E07-REQ-26 (R201): a visit without the uses of the date has no «Cita», and the other two stay', async ({
  page,
}) => {
  seed();
  await atClan(page);
  await alterNext(page, '/api/carogotchis/*', (body) => {
    const { date: _, ...interactions } = body.interactions as Record<string, unknown>;
    return { ...body, interactions };
  });
  await openBrisa(page);

  await expect(sendKey(page, 'gift')).toBeVisible();
  await expect(sendKey(page, 'emote')).toBeVisible();
  await expect(dateOf(page)).toHaveCount(0);
});

test.describe('the card «Amistad»', () => {
  // R171: it does not say whose it is, so which of two alike is taken cannot be seen.
  for (const [what, musgo, nube, level] of [
    ['the second is the best', 4, 11, 2],
    ['the first is the best', 17, 5, 4],
    ['two alike', 13, 13, 3],
  ] as const) {
    test(`E07-REQ-25 (R171): with two of their own, ${what}`, async ({ page }) => {
      seed({ own: [well(MUSGO), well(NUBE)] });
      giveFriendship(MUSGO, BRISA, musgo);
      giveFriendship(NUBE, BRISA, nube);
      await atClan(page);
      await openBrisa(page);

      await expectFriendship(page, level);
    });
  }

  for (const [what, points, level] of [
    ['without a date yet', 0, 0],
    ['with five hearts', 50, 5],
  ] as const) {
    test(`E07-REQ-25, E07-REQ-31 (R170 to R172): ${what}: under the buttons, its word and its hearts, and neither an egg nor a line nor a figure`, async ({
      page,
    }) => {
      seed();
      if (points) giveFriendship(MUSGO, BRISA, points);
      await atClan(page);
      await openBrisa(page);
      const { posts } = requestsOf(page);

      await expectFriendship(page, level);
      await expectHeartDrawing(meterIn(page), 0, level > 0, 32);
      await expectHeartDrawing(meterIn(page), 4, level > 4, 32);
      expect(await underTheButtons(page)).toEqual({
        texts: [LABELS.friendship],
        drawings: 5,
      });
      await expect(page.getByRole('button').filter({ has: meterIn(page) })).toHaveCount(0);
      await scrollDown(page);
      await touch(meterIn(page));
      await expect(dialogs(page)).toHaveCount(0);
      expect(posts()).toEqual([]);
    });
  }

  test('E07-REQ-25 (R171): without any of their own, the five are empty', async ({ page }) => {
    await visit(page, { own: [] });

    await expectFriendship(page, 0);
  });

  test('E07-REQ-25 (R170): neither in an egg nor with one’s own', async ({ page }) => {
    givePet(GIL, EGG);
    await visit(page);
    await expectFriendship(page, 0);

    await back(page).click();
    await page.waitForTimeout(HOLD_MS + 100);
    await unfold(page, GIL);
    await openVisit(page, listed(page, LABELS.egg), LABELS.egg);
    await expect(meterIn(page)).toHaveCount(0);
    await expect(page.getByText(LABELS.friendship, { exact: true })).toHaveCount(0);

    // One's own opens Casa, and there is no card there.
    await back(page).click();
    await page.waitForTimeout(HOLD_MS + 100);
    await unfold(page, NOA);
    await listed(page, petNamed(MUSGO)).click();
    await expect(shown(page, petNamed(MUSGO))).toBeVisible();
    await expect(meterIn(page)).toHaveCount(0);
  });
});

test.describe('the button «Cita»', () => {
  for (const [what, visited] of [
    ['well', well(BRISA)],
    ['sad', sad(BRISA)],
    ['sick', sick(BRISA)],
  ] as const) {
    test(`E07-REQ-26, E07-REQ-31 (R174): one that is ${what}, with a use: between «Regalo» and «Emote», and it opens the sheet also if none can go`, async ({
      page,
    }) => {
      await visiting(page, { visited, own: [asleep(MUSGO)] });

      await expectDateUses(page, 1);
      const key = dateKey(page);
      await expect(key).not.toHaveAttribute('aria-disabled', 'true');
      await expect(key.getByText(LABELS.dateRow, { exact: true })).toBeVisible();
      const icon = key.locator('svg').first();
      expect(await drawingOf(icon, 16)).toEqual(approvedDateIcon());
      expect(await boxOf(icon)).toMatchObject({ width: 32, height: 32 });
      expect((await boxOf(key)).height).toBeGreaterThanOrEqual(64);
      expect((await boxOf(dateSquares(page).first())).y).toBeGreaterThan((await boxOf(icon)).y);
      expect(
        await page
          .locator('button[data-interaction]')
          .evaluateAll((all) => all.map((one) => one.getAttribute('data-interaction'))),
      ).toEqual(['gift', 'date', 'emote']);

      await openDate(page);
    });
  }

  for (const [what, visited, used, text] of [
    ['without a use', well(BRISA), 1, LABELS.comeBackTomorrow],
    ['asleep, with a use', asleep(BRISA), 0, LABELS.isAsleep],
    ['asleep and without a use: the moon goes first', asleep(BRISA), 1, LABELS.comeBackTomorrow],
  ] as const) {
    test(`E07-REQ-26 (R174, R175): ${what}: not available, and it says why without a sheet`, async ({
      page,
    }) => {
      await visiting(page, { visited, used });
      const { posts } = requestsOf(page);
      const left = used ? 0 : 1;
      await expectDateUses(page, left);
      const key = dateKey(page, left);
      await expectDisabledStyle(key);
      for (const kind of ['gift', 'emote'] as const) {
        await expect(sendOf(page, kind), 'only «Cita»').not.toHaveAttribute(
          'aria-disabled',
          'true',
        );
      }
      if (used) {
        expect(await drawingOf(key.locator('svg').nth(1), 16)).toEqual(drawnInDesign('moon'));
      }

      await touch(key);
      await expectSaid(page, text);
      await bringIntoView(key);
      for (const above of [sendOf(page, 'gift'), key, sendOf(page, 'emote')]) {
        const [message, one] = [await boxOf(said(page, text)), await boxOf(above)];
        expect(message.y + message.height, 'over the three buttons').toBeLessThanOrEqual(one.y);
      }
      await key.press('Enter');
      await expectSaid(page, text);
      await expect(dialogs(page)).toHaveCount(0);
      expect(posts()).toEqual([]);
    });
  }

  test('E07-REQ-26 (R174): in an egg there is no «Cita», and «Emote» stays alone', async ({
    page,
  }) => {
    givePet(GIL, EGG);
    await visiting(page);

    await back(page).click();
    await page.waitForTimeout(HOLD_MS + 100);
    await unfold(page, GIL);
    await openVisit(page, listed(page, LABELS.egg), LABELS.egg);

    await expect(dateOf(page)).toHaveCount(0);
    await expect(page.getByText(LABELS.dateRow, { exact: true })).toHaveCount(0);
    await expect(page.locator('button[data-interaction]')).toHaveCount(1);
  });

  test('E07-REQ-26 (R174, R187): sunken while its date is tried again, and not while an Emote waits', async ({
    page,
  }) => {
    await visiting(page);
    const emote = await holdOne(page, EMOTE, { server: true });
    await sendEmote(page);
    await emote.reached;
    await expect(dateOf(page)).not.toHaveClass(/pressed/);
    await expectDateUses(page, 1);
    emote.release();
    await expectSaid(page, LABELS.emoteSent);
    await helpsReady(page);

    await failedDate(page);
    await helpsReady(page);
    const date = await holdOne(page, DATE, { server: true });
    await retry(page).click();
    await date.reached;

    await expect(dateOf(page)).toHaveClass(/pressed/);
    await expect(sendOf(page, 'gift')).not.toHaveClass(/pressed/);
    await expect(sendOf(page, 'emote')).not.toHaveClass(/pressed/);
    await expectDateUses(page, 1);
    date.release();
    await expectScene(page);
  });

  test('E07-REQ-26 (R174): without a connection it is disabled, with the band, and nothing is sent', async ({
    page,
  }) => {
    await visiting(page);
    const { posts } = requestsOf(page);

    await page.context().setOffline(true);
    await expectOfflineBand(page);
    await expectDisabledStyle(dateKey(page));
    await touch(dateKey(page));
    await dateKey(page).press('Enter');
    await expect(dialogs(page)).toHaveCount(0);
    expect(posts()).toEqual([]);

    await page.context().setOffline(false);
    await expect(dateKey(page)).not.toHaveAttribute('aria-disabled', 'true');
  });

  for (const used of [0, 1]) {
    test(`E07-REQ-26 (R177): an answer without the uses of the date leaves ${used ? 'it spent' : 'its use'}`, async ({
      page,
    }) => {
      await visiting(page, { used });
      // The server says otherwise, so that what stays can only be what was on the screen.
      giveUses(NOA, 'date', used ? 0 : 1);
      await alterNext(page, EMOTE, (body) => {
        const { date: _, ...interactions } = body.interactions as Record<string, unknown>;
        return { ...body, interactions };
      });

      await sendEmote(page);

      await expectSaid(page, LABELS.emoteSent);
      await page.waitForTimeout(200);
      await expectDateUses(page, used ? 0 : 1);
    });
  }
});

/** A row that cannot go: in its place, and it says why each time that it is touched (R179). */
async function expectCannotGo(page: Page, one: Locator, reason: string) {
  await expect(one).toHaveAttribute('aria-disabled', 'true');
  await expect(one.getByText(reason).first()).toBeAttached();
  const told = dateSheet(page).locator(LIVE).filter({ hasText: reason });
  const heard = await countArrivals(page, reason);
  for (const times of [1, 2]) {
    await touch(one);
    await expect.poll(heard, { message: 'said twice, it is announced twice' }).toBe(times);
    await expect(told).toHaveCount(1);
    await expectInSight(told.getByText(reason).first());
  }
  await expect(dateSheet(page)).toBeVisible();
  await expect(question(page)).toHaveCount(0);
  expect(await saidOutside(page, reason)).toBe(0);
}

test.describe('«¿Quién va a la cita?»', () => {
  test('E07-REQ-27, E07-REQ-31 (R178, R179, R181): each of theirs in the order of the strip, with its hearts, and the focus on the first that can go', async ({
    page,
  }) => {
    seed({ own: [asleep(NUBE), well(MUSGO), sad(CARDO)] });
    giveFriendship(MUSGO, BRISA, 9);
    giveFriendship(CARDO, BRISA, 4);
    await atClan(page);
    await openBrisa(page);
    await expectDate(page);
    const { posts } = requestsOf(page);

    const sheet = await openDate(page);

    await expect(sheet.getByRole('button', { name: LABELS.close, exact: true })).toBeVisible();
    await expect(dateRows(page)).toHaveCount(3);
    const rows = [
      [NUBE, 0, LABELS.isAsleep],
      [MUSGO, 2],
      [CARDO, 1],
    ] as const;
    for (const [at, [name, level, reason]] of rows.entries()) {
      const one = dateRows(page).nth(at);
      await expect(one).toHaveAccessibleName(LABELS.dateOption(name, level, reason));
      await expect(one.getByText(name, { exact: true })).toBeVisible();
      await expectHeartsIn(one, level);
      await expectHeartDrawing(one, 0, level > 0, 16);
      expect((await boxOf(one)).height).toBeGreaterThanOrEqual(64);
      expect(
        await one.evaluate((element) =>
          [...element.querySelectorAll('*')].some((part) => {
            const { width, height } = part.getBoundingClientRect();
            return width === 64 && height === 64;
          }),
        ),
        `the thumbnail of ${name} is at twice its size`,
      ).toBe(true);
      expect(await running(one), 'and still').toBe(0);
      if (!reason) await expect(one).not.toHaveAttribute('aria-disabled', 'true');
    }
    await expect(dateRow(page, MUSGO, 2)).toBeFocused();
    await expect(sheet.getByText(LABELS.nobodyCanGo)).toHaveCount(0);
    expect(posts()).toEqual([]);
  });

  test('E07-REQ-27 (R178, R179): why each cannot go, asleep and also sick, said twice; and none that can', async ({
    page,
  }) => {
    await visiting(page, {
      own: [
        asleep(NUBE, { stats: { ...HUNGRY, food: 0, energy: 100 }, wellbeing: 'sick' }),
        sick(ZARZA),
        EGG,
      ],
    });
    const { posts } = requestsOf(page);

    const sheet = await openDate(page);

    await expect(closeSheet(page), 'there is nobody to take').toBeFocused();
    const nobody = sheet.getByText(LABELS.nobodyCanGo, { exact: true });
    await expect(nobody).toBeVisible();
    expect((await boxOf(nobody)).y).toBeLessThan((await boxOf(dateRows(page).first())).y);
    await expect(dateRows(page)).toHaveCount(3);
    await expect(eggRow(page).getByText(LABELS.egg, { exact: true })).toBeVisible();
    await expect(eggRow(page).locator('[data-heart]'), 'an egg has no hearts').toHaveCount(0);
    await expectCannotGo(page, dateRow(page, NUBE, 0, LABELS.isAsleep), LABELS.isAsleep);
    await expectCannotGo(page, dateRow(page, ZARZA, 0, LABELS.unwell), LABELS.unwell);
    await expectCannotGo(page, eggRow(page), LABELS.isEgg);
    expect(posts()).toEqual([]);
    await expect(dialogs(page)).toHaveCount(1);
  });

  test('E07-REQ-27 (R179): none at home: only «Aún sin Carogotchi»', async ({ page }) => {
    await visiting(page, { own: [] });

    const sheet = await openDate(page);

    await expect(sheet.getByText(LABELS.noPetYet, { exact: true })).toBeVisible();
    await expect(sheet.getByText(LABELS.nobodyCanGo)).toHaveCount(0);
    await expect(dateRows(page)).toHaveCount(0);
    await expect(sheet.getByRole('button')).toHaveCount(1);
    await expect(closeSheet(page)).toBeFocused();
  });

  /** Nothing is known of what they have: no read of the list has been answered since Noa entered. */
  async function withNothingKnown(page: Page) {
    await visitWithoutList(page);
    await expectDate(page);
    await page.unroute(`**${LIST}`);
  }

  test('E07-REQ-27 (R180, R181): nothing known and slow: boxes and «Un momento…», and a read that comes in moves no focus', async ({
    page,
  }) => {
    await withNothingKnown(page);
    const read = await holdOne(page, LIST, { server: true });

    const sheet = await openDate(page);
    await read.reached;

    await expect(sheet.locator(LIVE).filter({ hasText: LABELS.loading })).toHaveCount(1);
    await expect(sheet.locator('.skeleton').first()).toBeVisible();
    await expect(sheet.getByText(LABELS.noPetYet)).toHaveCount(0);
    await expect(sheet.getByText(LABELS.nobodyCanGo)).toHaveCount(0);
    await expect(closeSheet(page)).toBeFocused();
    read.release();

    await expect(dateRow(page)).toBeVisible();
    await expect(sheet.getByText(LABELS.loading)).toHaveCount(0);
    await expect(sheet.locator('.skeleton')).toHaveCount(0);
    await expect(closeSheet(page)).toBeFocused();
  });

  for (const how of ['fails', 'has no answer in 10 s'] as const) {
    test(`E07-REQ-27 (R180): nothing known and the read ${how}: «Reintentar» inside the sheet, which works`, async ({
      page,
    }) => {
      await page.clock.install();
      await withNothingKnown(page);
      // Taking the route away would let go the read that has no answer, and its list would come.
      let isBack = false;
      await page.route(`**${LIST}`, (route) => {
        if (isBack) return route.fallback();
        if (how === 'fails') return route.fulfill(failure(500, 'internal'));
      });

      const sheet = await openDate(page);
      if (how !== 'fails') {
        await page.clock.runFor(9000);
        await expect(sheet.getByText(LABELS.actionFailed)).toHaveCount(0);
        await page.clock.runFor(1500);
      }

      await expect(sheet.getByText(LABELS.actionFailed)).toBeVisible();
      await expect(button(sheet, LABELS.retry)).toBeVisible();
      await expect(sheet.getByText(LABELS.noPetYet)).toHaveCount(0);
      await expect(sheet.getByText(LABELS.nobodyCanGo)).toHaveCount(0);
      isBack = true;
      await button(sheet, LABELS.retry).click();

      await expect(dateRow(page)).toBeVisible();
      await expect(sheet.getByText(LABELS.actionFailed)).toHaveCount(0);
    });
  }

  test('E07-REQ-27 (R180): what is known is shown meanwhile, the read changes it in its place, each time that it opens', async ({
    page,
  }) => {
    await visiting(page, { own: [well(MUSGO), well(NUBE)] });
    changeNamed(NUBE, 'asleep = 1, energy = 100');
    const reads = readsOf(page, LIST);
    const read = await holdOne(page, LIST, { server: true });

    await openDate(page);
    await read.reached;
    await expect(dateRow(page, NUBE, 0)).toBeVisible();
    await expect(dateRow(page)).toBeFocused();
    read.release();

    await expect(dateRow(page, NUBE, 0, LABELS.isAsleep)).toBeVisible();
    await expect(dateRows(page)).toHaveCount(2);
    await expect(dateRow(page), 'the focus does not move').toBeFocused();
    expect(reads).toHaveLength(1);
    await closeSheet(page).click();
    await openDate(page);
    await expect.poll(() => reads.length).toBe(2);
  });

  test('E07-REQ-27 (R180): known, and the read fails: nothing is said', async ({ page }) => {
    await visiting(page);
    const ever = await watchFor(page, [...FAILURES, LABELS.loading]);
    await page.route(`**${LIST}`, (route) => route.fulfill(failure(500, 'internal')));
    const read = page.waitForResponse((answer) => new URL(answer.url()).pathname === LIST);

    await openDate(page);
    await read;
    await page.waitForTimeout(300);

    await expect(dateRow(page)).toBeVisible();
    expect(await ever()).toEqual([]);
  });

  for (const [what, spoil] of [
    [
      'is of another Member',
      (page: Page) => alterNext(page, LIST, (body) => ({ ...body, memberId: memberIdOf(GIL) })),
    ],
    [
      'is forbidden',
      (page: Page) =>
        page.route(`**${LIST}`, (route) => route.fulfill(failure(403, 'forbidden')), { times: 1 }),
    ],
  ] as const) {
    test(`E07-REQ-27 (R180): if the list ${what}, the web starts again`, async ({ page }) => {
      await visiting(page);
      const ever = await watchFor(page, FAILURES);
      await spoil(page);

      await dateKey(page).click();

      await expect(shown(page, petNamed(MUSGO))).toBeVisible();
      await expect(dialogs(page)).toHaveCount(0);
      expect(await ever()).toEqual([]);
    });
  }

  test('E07-REQ-27 (R180): and if the session has ended, the PIN', async ({ page }) => {
    await visiting(page);
    closeSessionsOf(NOA);

    await dateKey(page).click();

    await expect(button(page, LABELS.erase)).toBeVisible();
    await expect(dialogs(page)).toHaveCount(0);
  });

  for (const [how, leave] of [
    ['«Cerrar»', (page: Page) => closeSheet(page).click()],
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E07-REQ-27 (R181): ${how} closes it, stays in the visit and gives the focus back to «Cita»`, async ({
      page,
    }) => {
      await visiting(page);
      const { posts } = requestsOf(page);
      await openDate(page);
      await expectNothingBehind(dateSheet(page));

      await leave(page);

      await expect(dateSheet(page)).toHaveCount(0);
      await expect(visitMain(page, BRISA)).toBeVisible();
      await expect(dateOf(page)).toBeFocused();
      expect(posts()).toEqual([]);
    });
  }
});

test.describe('the question', () => {
  test('E07-REQ-28 (R182): the focus on «No»; «No», Esc and back return to the row, and «Cerrar» starts no wait', async ({
    page,
  }) => {
    await visiting(page);
    const { posts } = requestsOf(page);
    await openDate(page);

    for (const leave of [
      () => noKey(page).click(),
      () => page.keyboard.press('Escape'),
      () => page.goBack(),
    ]) {
      await dateRow(page).click();
      await expect(question(page)).toBeVisible();
      await expect(question(page).getByRole('button')).toHaveCount(2);
      await expect(goKey(page)).toBeVisible();
      await expect(noKey(page)).toBeFocused();
      await expect(dateSheet(page), 'still seen behind it').toBeVisible();
      await expectNothingBehind(question(page));

      await leave();

      await expect(question(page)).toHaveCount(0);
      await expect(dateSheet(page)).toBeVisible();
      await expect(dateRow(page)).toBeFocused();
    }
    await closeSheet(page).click();
    await openDate(page);
    expect(posts()).toEqual([]);
    nothingWritten();
  });

  test('E07-REQ-27, E07-REQ-28 (R181, R182): the focus goes back also where the browser does not give it to what is touched', async ({
    page,
  }) => {
    await visiting(page, { own: [asleep(NUBE), well(MUSGO)] });
    // As Safari: the click comes, and the focus stays where it was.
    const touchOnly = (target: Locator) =>
      target.evaluate((element) => (element as HTMLElement).click());
    await back(page).focus();
    await touchOnly(dateKey(page));
    await expect(dateRow(page)).toBeFocused();
    await closeSheet(page).focus();
    await touchOnly(dateRow(page));
    await touchOnly(noKey(page));
    await expect(dateRow(page)).toBeFocused();
    await touchOnly(closeSheet(page));
    await expect(dateKey(page)).toBeFocused();
  });

  test('E07-REQ-28 (R182): two quick touches send nothing: «¡A la cita!» takes none for 400 ms', async ({
    page,
  }) => {
    await page.clock.install();
    await visiting(page);
    const sent = datesSent(page);
    await openDate(page);
    await stopTheClock(page);

    await dateRow(page).click();
    await untilThere(page, question(page));
    await touch(goKey(page));
    await page.clock.runFor(200);
    await touch(goKey(page));
    expect(sent).toEqual([]);
    await expect(question(page)).toBeVisible();

    await page.clock.runFor(HOLD_MS);
    await goKey(page).click();

    await expect.poll(() => sent.length).toBe(1);
  });

  test('E07-REQ-28 (R182): while it waits, «¡A la cita!» is sunken, «No» disabled and nothing closes it', async ({
    page,
  }) => {
    await visiting(page);
    const sent = datesSent(page);
    const answer = await holdOne(page, DATE, { server: true });

    await goOnDate(page);
    await answer.reached;

    await expect(goKey(page)).toHaveClass(/pressed/);
    await expectDisabledStyle(noKey(page));
    await touch(noKey(page));
    await touch(goKey(page));
    await Promise.all(Array.from({ length: 6 }, () => page.keyboard.press('Escape')));
    await page.evaluate(() => history.back());
    await page.waitForTimeout(400);
    await expect(question(page)).toBeVisible();
    await expectNothingBehind(question(page));
    await expect(sceneMain(page), 'only once the server has answered').toHaveCount(0);
    expect(sent).toHaveLength(1);
    answer.release();

    await expectScene(page);
  });

  test('E07-REQ-28, E07-REQ-29 (R182, R188): a refresh does not change what was asked, and the scene has the names of the answer', async ({
    page,
  }) => {
    await visiting(page);
    await ask(page);
    changeNamed(BRISA, `name = '${ZARZA}'`);

    await refresh(page);
    await page.waitForTimeout(200);

    await expect(question(page)).toBeVisible();
    await letGo(page);
    await goKey(page).click();
    await expectScene(page, MUSGO, ZARZA);
  });
});

/** What the scene has, in its order, with `level` hearts of the pair (R188 to R191). */
async function expectWholeScene(page: Page, level: number, leveledUp: boolean) {
  const scene = sceneMain(page);
  await expectScene(page);
  await expect(scene.getByRole('heading').first()).toHaveAccessibleName(LABELS.dateScene);
  await expect(tabBar(page)).toHaveCount(0);
  await expect(back(page)).toHaveCount(0);
  await expect(visitMain(page, BRISA)).toHaveCount(0);

  const drawing = drawingOfDate(page);
  const sprites = drawing.getByTestId('pet-sprite');
  await expect(sprites).toHaveCount(2);
  for (const at of [0, 1]) {
    await expect(sprites.nth(at)).toHaveAttribute('data-animation', 'happy');
  }
  expect((await boxOf(sprites.first())).x, 'own on the left').toBeLessThan(
    (await boxOf(sprites.last())).x,
  );
  await expect(scene.locator('[data-layer]')).toHaveCount(1);
  await expect(drawing.locator('[data-layer="date-hearts"]')).toHaveCount(1);
  await expectFriendship(page, level);

  const parts = [
    drawing,
    meterIn(scene),
    scene.getByText(LABELS.closerFriends(MUSGO, BRISA), { exact: true }),
    ...(leveledUp ? [scene.getByText(LABELS.leveledUp(level), { exact: true })] : []),
    okayKey(page),
  ];
  let above = 0;
  for (const part of parts) {
    await expect(part).toBeVisible();
    const top = await part.evaluate(
      (element) => element.getBoundingClientRect().top + window.scrollY,
    );
    expect(top).toBeGreaterThan(above);
    above = top;
  }
  if (!leveledUp) await expect(scene.getByText(/¡Ya tienen/)).toHaveCount(0);
  const said = await scene.innerText();
  for (const never of ['Alegría', 'punto', 'huevo', 'malito', 'triste']) {
    expect(said.toLowerCase()).not.toContain(never.toLowerCase());
  }
}

test.describe('a date, from the first touch to the visit', () => {
  for (const [what, before, level, leveledUp] of [
    ['that fills a heart', 10, 3, true],
    ['that fills the first one', 2, 1, true],
    ['that fills none', 8, 2, false],
    ['that fills the fifth', 18, 5, true],
    ['the first, with no heart yet', 0, 0, false],
  ] as const) {
    test(`E07-REQ-29 (R184, R188 to R191): one ${what}: the request, the scene, its hearts one by one, the square and the card`, async ({
      page,
    }) => {
      seed();
      // With its first egg given: the one that the fifth heart brings is of story 7.2.
      if (before) giveFriendship(MUSGO, BRISA, before, 1);
      await atClan(page);
      await openBrisa(page);
      await expectDate(page);
      const sent = datesSent(page);
      const { posts, pages } = requestsOf(page);
      await ask(page, MUSGO, Math.floor(before / 4));
      await letGo(page);
      // Up to its first full stop, so that one said with fewer hearts counts too.
      const heard = await countArrivals(
        page,
        `${LABELS.dateScene} ${LABELS.closerFriends(MUSGO, BRISA)}.`,
      );
      const hearts = await watchHearts(page);
      const answer = await holdOne(page, DATE, { server: true });
      await goKey(page).click();
      await answer.reached;
      await page.waitForTimeout(300);
      await expect(sceneMain(page), 'only once the server has answered').toHaveCount(0);
      const read = pages().length;
      answer.release();

      await expectWholeScene(page, level, leveledUp);
      await page.waitForTimeout(level * 400 + 800);
      const told = await hearts();
      expect(told.map(({ full }) => full)).toEqual(
        Array.from({ length: level + 1 }, (_, at) => at),
      );
      expect(
        told.every((one) => one.level === String(level)),
        'the level from the start',
      ).toBe(true);
      for (const { full, at } of told) {
        const took = at - (told[0]?.at ?? 0);
        expect(took, `heart ${full}`).toBeGreaterThanOrEqual(full * 400 - 60);
        expect(took, `heart ${full}`).toBeLessThanOrEqual(full * 400 + 400);
      }
      await expectHeartsIn(meterIn(page), level);
      if (level) await expectHeartDrawing(meterIn(page), 0, true, 32);
      await expect.poll(() => running(sceneMain(page)), { message: 'then all is still' }).toBe(0);
      // On their first frame, with their feet on the ground, and not in the air of their last hop.
      for (const sprite of await drawingOfDate(page).getByTestId('pet-sprite').all()) {
        await expect(sprite).toHaveCSS('background-position-x', /^0(px|%)$/);
      }
      const spoken = page
        .locator(LIVE)
        .filter({ hasText: LABELS.dateHeard(MUSGO, BRISA, level, leveledUp) });
      await expect(spoken).toHaveCount(1);
      expect(await heard(), 'announced once, and not heart by heart').toBe(1);
      expect(pages().length, 'the visit is read again with the scene open').toBeGreaterThan(read);
      await expect(sceneMain(page), 'it does not close by itself').toBeVisible();

      await closeScene(page);
      await expect(visitMain(page, BRISA)).toBeVisible();
      await expect(dateKey(page, 0)).toBeFocused();
      await expectDateUses(page, 0);
      await expectFriendship(page, level);
      for (const text of [LABELS.comeBackTomorrow, LABELS.actionFailed, LABELS.hasChanged]) {
        await expect(page.getByText(text)).toHaveCount(0);
      }
      const id = petIdNamed(BRISA);
      expect(sent).toEqual([
        {
          id,
          commandId: expect.stringMatching(/^[0-9a-f-]{36}$/),
          memberId: memberIdOf(NOA),
          withCarogotchiId: petIdNamed(MUSGO),
        },
      ]);
      // Coming back to the visit may write it down again, which is nothing of the date.
      expect(
        posts()
          .map(({ path }) => path)
          .filter((path) => !path.endsWith('/visit')),
      ).toEqual([`/api/carogotchis/${id}/date`]);
      expect(datesWritten()).toEqual({ uses: 1, facts: 1 });
      expect(friendshipOf()).toMatchObject({ points: before + 2 });
    });
  }

  test('E07-REQ-29 (R189): own on the left and the visited one on the right, told apart by their stage', async ({
    page,
  }) => {
    await visiting(page, { own: [well(MUSGO, { stage: 'adult' })] });

    await goOnDate(page);

    await expectScene(page);
    const stages = await drawingOfDate(page)
      .getByTestId('pet-sprite')
      .evaluateAll((all) =>
        all
          .map((one) => ({ x: one.getBoundingClientRect().x, stage: one.dataset.stage }))
          .sort((one, other) => one.x - other.x)
          .map(({ stage }) => stage),
      );
    expect(stages).toEqual(['adult', 'baby']);
  });

  test('E07-REQ-29 (R189): with less motion: the hearts full from the start, both drawings and the layer still, and the hearts written', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    seed({ visited: sad(BRISA) });
    giveFriendship(MUSGO, BRISA, 11);
    await atClan(page);
    await openBrisa(page);
    await expectDate(page);
    await ask(page, MUSGO, 2);
    await letGo(page);
    const hearts = await watchHearts(page);

    await goKey(page).click();

    await expectWholeScene(page, 3, true);
    const written = sceneMain(page).getByText(LABELS.hearts(3), { exact: true });
    await expect(written).toBeVisible();
    expect((await boxOf(written)).width).toBeGreaterThan(10);
    await page.waitForTimeout(1500);
    expect((await hearts()).map(({ full }) => full)).toEqual([3]);
    expect(await running(sceneMain(page))).toBe(0);
    const frames = await sceneMain(page)
      .locator('[data-testid="pet-sprite"], [data-layer="date-hearts"]')
      .evaluateAll((all) => all.map((one) => getComputedStyle(one).backgroundPositionX));
    expect(frames).toHaveLength(3);
    for (const x of frames) expect(['0px', '0%'], 'the first frame').toContain(x);
  });

  test('E07-REQ-29 (R184): the square and the card are right before anything is read again, and Casa has what own gained', async ({
    page,
  }) => {
    seed();
    giveFriendship(MUSGO, BRISA, 6);
    await atClan(page);
    await openBrisa(page);
    await expectDate(page);
    await page.route(PAGE, () => {});
    await page.route(`**${LIST}`, () => {});

    await goOnDate(page, MUSGO, 1);
    await expectScene(page);
    await closeScene(page);

    await expectDateUses(page, 0);
    await expectFriendship(page, 2);
    await helpsReady(page);
    await homeTab(page).click();
    // 4000 and 1440 more: 4 segments of 5.
    await expect(statMeter(page, 'happiness')).toHaveAttribute('aria-valuenow', '4');
  });

  test('E07-REQ-29 (R184): an answer older than the screen still opens the scene', async ({
    page,
  }) => {
    seed();
    changeNamed(BRISA, 'food = 4000');
    await atClan(page);
    await openBrisa(page);
    await expectDate(page);
    await alterNext(page, DATE, (body) => ({
      ...body,
      serverNow: Number(body.serverNow) - 60_000,
      carogotchi: { ...(body.carogotchi as object), version: 1 },
    }));

    await goOnDate(page);

    await expectScene(page);
  });
});

test('E07-REQ-29 (R190): the scene of one that gains no Alegría is the same as any other', async ({
  page,
}) => {
  await visiting(page);
  const date = async () => {
    await goOnDate(page);
    await expectScene(page);
    await page.waitForTimeout(1500);
    const snapshot = await sceneMain(page).ariaSnapshot();
    await closeScene(page);
    await helpsReady(page);
    return snapshot;
  };
  const gaining = await date();

  localSql('DELETE FROM friendships');
  forgetUses(NOA);
  for (const name of [MUSGO, BRISA]) {
    changeNamed(name, `food = ${FULL.food}, happiness = ${FULL.happiness}`);
  }
  await refresh(page);
  await expectDateUses(page, 1);

  expect(await date()).toBe(gaining);
  for (const name of [MUSGO, BRISA]) {
    // A minute may have passed: what matters is that the date added nothing to a full one.
    const { happiness } = storedNamed(name) as { happiness: number };
    expect(happiness, name).toBeGreaterThan(7100);
    expect(happiness, name).toBeLessThanOrEqual(7200);
  }
});

test.describe('«¡Vale!»', () => {
  /** With the clock stopped just before the date is sent, so that the scene has just opened. */
  async function atSceneWithStoppedClock(page: Page) {
    await ask(page);
    await page.clock.runFor(HOLD_MS + 100);
    await stopTheClock(page);
    await goKey(page).click();
    await untilThere(page, sceneMain(page));
  }

  test('E07-REQ-29 (R192, R193): for its first 400 ms it takes neither a touch nor a key; after it, the bar and the six wait 400 ms', async ({
    page,
  }) => {
    await page.clock.install();
    await visiting(page);
    const { posts } = requestsOf(page);
    await atSceneWithStoppedClock(page);
    const okay = okayKey(page);
    const look = () =>
      okay.evaluate((element) => {
        const { borderTopStyle, backgroundColor, color } = getComputedStyle(element);
        return [borderTopStyle, backgroundColor, color].join(' ');
      });
    await expect(okay).toBeFocused();
    await expect(okay).toHaveAttribute('aria-disabled', 'true');
    const early = await look();

    const press = async () => {
      await touch(okay);
      await page.keyboard.press('Enter');
      await page.keyboard.press('Space');
    };
    await press();
    await page.clock.runFor(200);
    await press();
    await page.clock.runFor(20);
    await expect(sceneMain(page)).toBeVisible();
    await page.clock.runFor(HOLD_MS);

    await expect(okay).not.toHaveAttribute('aria-disabled', 'true');
    expect(await look(), 'it looked as always').toBe(early);
    await okay.click();
    await untilThere(page, visitMain(page, BRISA));
    await expect(dateKey(page, 0)).toBeFocused();

    for (const key of [sendOf(page, 'gift'), dateOf(page), sendOf(page, 'emote')]) {
      await touch(key);
    }
    await touch(helpOf(page, 'clean'));
    await homeTab(page).click();
    await page.clock.runFor(100);
    await expect(dialogs(page)).toHaveCount(0);
    await expect(visitMain(page, BRISA)).toBeVisible();
    await expect(page.getByText(LABELS.comeBackTomorrow)).toHaveCount(0);
    expect(
      posts().filter(({ path }) => !path.endsWith('/visit')),
      'only the date',
    ).toHaveLength(1);

    // The keyboard does not wait.
    await sendOf(page, 'emote').press('Enter');
    await untilThere(page, emoteSheet(page));
  });

  for (const [how, leave] of [
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E07-REQ-29 (R192): ${how} closes the scene from the start, and the visit is where it was, with the focus on «Cita»`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 480 });
      await page.clock.install();
      await visiting(page);
      await bringIntoView(dateOf(page));
      const scrolled = await page.evaluate(() => window.scrollY);
      await atSceneWithStoppedClock(page);

      await leave(page);

      await untilThere(page, visitMain(page, BRISA));
      await page.clock.runFor(100);
      await expect(sceneMain(page)).toHaveCount(0);
      await expect(dateKey(page, 0)).toBeFocused();
      expect(Math.abs((await page.evaluate(() => window.scrollY)) - scrolled)).toBeLessThanOrEqual(
        1,
      );
    });
  }
});

test.describe('a date that is refused', () => {
  /** What happens elsewhere once the question is open, and what is said after «¡A la cita!». */
  const CASES = [
    {
      what: 'asleep: it has fallen asleep',
      change: () => changeNamed(BRISA, 'asleep = 1, energy = 100'),
      answer: undefined,
      text: LABELS.isAsleep,
    },
    {
      what: 'egg, if the server says so',
      change: () => {},
      answer: failure(409, 'state_changed', { reason: 'egg' }),
      text: LABELS.isEgg,
    },
    {
      what: 'another reason',
      change: () => {},
      answer: failure(409, 'state_changed', { reason: 'too_tired' }),
      text: LABELS.hasChanged,
    },
  ];

  for (const { what, change, answer, text } of CASES) {
    test(`E07-REQ-30 (R183): ${what}: «${text}», without «Reintentar», and the visit is read again`, async ({
      page,
    }) => {
      await visiting(page);
      const ever = await watchFor(page, FAILURES);
      await ask(page);
      await letGo(page);
      change();
      if (answer) await refuseDate(page, answer);
      const { pages } = requestsOf(page);

      await goKey(page).click();

      await expectSaid(page, text);
      await expect(retry(page)).toHaveCount(0);
      await expect(sceneMain(page)).toHaveCount(0);
      await expect.poll(() => pages().length).toBeGreaterThan(0);
      expect(await ever()).toEqual([]);
      nothingWritten();
    });
  }

  for (const { what, change, after, focused } of [
    {
      what: 'own_unavailable: own has fallen asleep',
      change: () => changeNamed(MUSGO, 'asleep = 1, energy = 100'),
      after: 'asleep',
      focused: (page: Page) => dateRow(page, MUSGO, 0, LABELS.isAsleep),
    },
    {
      what: 'own_unavailable: own has gone to rest',
      change: () => sendAway(MUSGO),
      after: 'gone',
      focused: (page: Page) => dateRow(page, NUBE),
    },
    {
      what: 'validation_failed: own does not exist any more',
      change: () => givePets(NOA, [asleep(ZARZA), well(NUBE)]),
      after: 'gone',
      focused: (page: Page) => dateRow(page, NUBE),
    },
  ]) {
    test(`E07-REQ-30 (R185): ${what}: only the question closes, «Elige otro», and the list and the visit are read again`, async ({
      page,
    }) => {
      // The one beside it cannot go, so the focus has to pass it by.
      await visiting(page, { own: [well(MUSGO), asleep(ZARZA), well(NUBE)] });
      const ever = await watchFor(page, FAILURES);
      await ask(page);
      await letGo(page);
      change();
      const lists = readsOf(page, LIST);
      const { pages } = requestsOf(page);

      await goKey(page).click();

      await expect(question(page)).toHaveCount(0);
      await expect(dateSheet(page)).toBeVisible();
      await expect(
        dateSheet(page).locator(LIVE).filter({ hasText: LABELS.chooseAnother }),
      ).toHaveCount(1);
      await expect(dateSheet(page).getByText(LABELS.chooseAnother).first()).toBeVisible();
      await expect.poll(() => lists.length).toBeGreaterThan(0);
      await expect.poll(() => pages().length).toBeGreaterThan(0);
      await expect(dateRows(page)).toHaveCount(after === 'gone' ? 2 : 3);
      await expect(focused(page)).toBeFocused();
      await expect(retry(page)).toHaveCount(0);
      expect(await ever()).toEqual([]);
      expect(datesWritten()).toEqual({ uses: 0, facts: 0 });
    });
  }

  test('E07-REQ-30 (R185, PINNED): from «Reintentar», with no sheet, «Elige otro» is said on the page', async ({
    page,
  }) => {
    await visiting(page);
    await failedDate(page);
    await helpsReady(page);
    changeNamed(MUSGO, 'asleep = 1, energy = 100');

    await retry(page).click();

    await expectSaid(page, LABELS.chooseAnother);
    await expect(retry(page)).toHaveCount(0);
    nothingWritten();
  });

  test('E07-REQ-30 (R183): too many requests say so, with «Reintentar»', async ({ page }) => {
    await visiting(page);
    await refuseDate(page, failure(429, 'rate_limited', { retryAfterSeconds: 60 }));

    await goOnDate(page);

    await expect(page.getByText(LABELS.rateLimited)).toBeVisible();
    await expect(dialogs(page)).toHaveCount(0);
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    await retry(page).click();
    await expectScene(page);
  });
});

test.describe('«Reintentar»', () => {
  for (const [how, spoil, done] of [
    ['conflict', (page: Page) => refuseDate(page, failure(409, 'conflict')), 0],
    ['another failure', (page: Page) => refuseDate(page, failure(500, 'internal')), 0],
    ['an answer that is lost', (page: Page) => loseAnswer(page, DATE), 1],
  ] as const) {
    test(`E07-REQ-21, E07-REQ-29 (R183, R187): ${how}: the same request again, one use and one row, and then the scene`, async ({
      page,
    }) => {
      await visiting(page);
      const sent = datesSent(page);
      await spoil(page);

      await goOnDate(page);

      await expectSaid(page, LABELS.actionFailed);
      await expect(retry(page)).toBeVisible();
      await expect(sceneMain(page)).toHaveCount(0);
      expect(datesWritten()).toEqual({ uses: done, facts: done });
      await helpsReady(page);
      const held = await holdOne(page, DATE, { server: true });
      await retry(page).click();
      await held.reached;
      await expect(dialogs(page), 'the question does not come back').toHaveCount(0);
      await expect(dateOf(page)).toHaveClass(/pressed/);
      await expect(retry(page)).toHaveCount(0);
      held.release();

      await expectScene(page);
      expect(sent).toHaveLength(2);
      expect(sent[1]).toEqual(sent[0]);
      expect(datesWritten()).toEqual({ uses: 1, facts: 1 });
      expect(friendshipRows()).toBe(1);
      expect(friendshipOf()).toMatchObject({ points: 2 });
    });
  }

  test('E07-REQ-21, E07-REQ-29 (R186, R187): 10 s without an answer; one that comes late opens no scene, and «Reintentar» does', async ({
    page,
  }) => {
    await page.clock.install();
    await visiting(page);
    const sent = datesSent(page);
    const answer = await holdOne(page, DATE, { server: true });
    await ask(page);
    await page.clock.runFor(HOLD_MS + 100);
    await goKey(page).click();
    await answer.reached;

    await page.clock.runFor(9000);
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    await expect(question(page)).toBeVisible();
    await page.clock.runFor(1500);
    await expectSaid(page, LABELS.actionFailed);
    const late = dateAnswered(page);
    answer.release();
    await late;
    await page.clock.runFor(500);

    await expect(sceneMain(page)).toHaveCount(0);
    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await retry(page).click();
    await expectScene(page);
    expect(sent).toHaveLength(2);
    expect(sent[1]).toEqual(sent[0]);
    expect(datesWritten()).toEqual({ uses: 1, facts: 1 });
    expect(friendshipRows()).toBe(1);
  });
});

test.describe('one at a time, and one «Reintentar» for the six', () => {
  /** Nothing at all comes of any of the six, by touch or by keyboard. */
  async function expectAllWait(page: Page) {
    const { posts } = requestsOf(page);
    const ever = await watchFor(page, [
      LABELS.comeBackTomorrow,
      LABELS.isAsleep,
      LABELS.alreadyHappy,
    ]);
    const keys = [
      ...HELPS.map((help) => helpOf(page, help)),
      sendOf(page, 'gift'),
      dateOf(page),
      sendOf(page, 'emote'),
    ];
    for (const key of keys) {
      await touch(key);
      await key.press('Enter');
    }
    await page.waitForTimeout(300);
    await expect(dialogs(page)).toHaveCount(0);
    expect(posts()).toEqual([]);
    expect(await ever()).toEqual([]);
  }

  test('E07-REQ-26, E07-REQ-30 (R176): while a help, an Emote or a date waits, none of the six sends, opens nor says anything', async ({
    page,
  }) => {
    // «Animar» cannot be used, and would say why.
    const stats = { ...HUNGRY, happiness: 6500 };
    await visiting(page, { visited: well(BRISA, { stats }) });
    for (const [path, send] of [
      [HELP, () => helpKey(page, 'clean').click()],
      [EMOTE, () => sendEmote(page)],
    ] as const) {
      const held = await holdOne(page, path, { server: true });
      await send();
      await held.reached;
      await helpsReady(page);
      await expectAllWait(page);
      held.release();
      await helpsReady(page);
    }
    await failedDate(page);
    await helpsReady(page);
    const date = await holdOne(page, DATE, { server: true });
    await retry(page).click();
    await date.reached;
    await helpsReady(page);
    await expectAllWait(page);
    date.release();
    await expectScene(page);
  });

  test('E07-REQ-26, E07-REQ-30 (R176): opening a sheet leaves «Reintentar», and sending something else takes it away', async ({
    page,
  }) => {
    await visiting(page, { visited: well(BRISA, { stats: HUNGRY }) });
    const sent = datesSent(page);
    await refuseHelp(page, failure(409, 'conflict'));
    await helpKey(page, 'clean').click();
    await expect(retry(page)).toBeVisible();
    await helpsReady(page);

    await openDate(page);
    await closeSheet(page).click();
    await expect(retry(page), 'the sheet of the date leaves it').toHaveCount(1);

    await failedDate(page);
    await expect(retry(page)).toHaveCount(1);
    await helpsReady(page);
    for (const kind of ['gift', 'emote'] as const) {
      await sendOf(page, kind).click();
      await expect((kind === 'gift' ? giftSheet : emoteSheet)(page)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialogs(page)).toHaveCount(0);
    }
    await expect(retry(page)).toHaveCount(1);
    await helpKey(page, 'clean').click();
    await expect(said(page, LABELS.helped.clean(BRISA))).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    expect(sent).toHaveLength(1);
  });

  test('E07-REQ-26 (R176): a «Cita» that cannot be used takes away the «Reintentar» of a help', async ({
    page,
  }) => {
    await visiting(page, { visited: well(BRISA, { stats: HUNGRY }), used: 1 });
    await refuseHelp(page, failure(409, 'conflict'));
    await helpKey(page, 'clean').click();
    await expect(retry(page)).toBeVisible();
    await helpsReady(page);

    await touch(dateKey(page, 0));

    await expectSaid(page, LABELS.comeBackTomorrow);
    await expect(retry(page)).toHaveCount(0);
  });

  test('E07-REQ-26 (R193): after the answer to an Emote, «Cita» takes no touch for 400 ms', async ({
    page,
  }) => {
    await page.clock.install();
    await visiting(page);
    const answer = await holdOne(page, EMOTE, { server: true });
    await sendKey(page, 'emote').click();
    await page.clock.runFor(HOLD_MS + 100);
    await stopTheClock(page);
    await emoteOption(page, HOLA.name).click();
    await answer.reached;
    await page.clock.runFor(2000);
    answer.release();
    await expect
      .poll(async () => {
        await page.clock.runFor(20);
        return said(page, LABELS.emoteSent).isVisible();
      })
      .toBe(true);

    await touch(dateOf(page));
    await page.clock.runFor(100);
    await touch(dateOf(page));
    await expect(dialogs(page)).toHaveCount(0);
    await page.clock.runFor(HOLD_MS);
    await dateOf(page).click();
    await untilThere(page, dateSheet(page));
  });
});

test.describe('what happens elsewhere', () => {
  for (const [what, go] of [
    ['its owner is retired', () => retireProfile(IRIS)],
    ['it goes to rest', () => sendAway(BRISA)],
  ] as const) {
    test(`E07-REQ-30 (R183): ${what} before the date is sent: Clan, with «Ya no está»`, async ({
      page,
    }) => {
      await visiting(page);
      const ever = await watchFor(page, FAILURES);
      await ask(page);
      await letGo(page);
      go();

      await goKey(page).click();

      await expect(clanTitle(page)).toBeVisible();
      await expect(said(page, LABELS.gone)).toBeVisible();
      await expect(dialogs(page)).toHaveCount(0);
      expect(await ever()).toEqual([]);
      nothingWritten();
    });
  }

  test('E07-REQ-30 (R182): a refresh says that it is gone while the date waits: Clan, once it is answered', async ({
    page,
  }) => {
    await visiting(page);
    const answer = await holdOne(page, DATE, { server: true });
    await goOnDate(page);
    await answer.reached;
    retireProfile(IRIS);

    await comeBackToTheApp(page);
    await page.waitForTimeout(300);
    await expect(question(page)).toBeVisible();
    answer.release();

    await expect(clanTitle(page)).toBeVisible();
    await expect(said(page, LABELS.gone)).toBeVisible();
    await expect(dialogs(page)).toHaveCount(0);
    await expect(sceneMain(page)).toHaveCount(0);
    await expect(retry(page)).toHaveCount(0);
  });

  for (const [how, leave] of [
    ['«¡Vale!»', closeScene],
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E07-REQ-29 (R200, D-E07-19): gone while the scene is open: it stays, and ${how} goes to Clan with «Ya no está»`, async ({
      page,
    }) => {
      await visiting(page);
      const ever = await watchFor(page, FAILURES);
      await goOnDate(page);
      await expectScene(page);
      retireProfile(IRIS);

      // The read that goes with the scene may still be on its way: this is the one that says it.
      const gone = page.waitForResponse(
        (answer) => PAGE.test(new URL(answer.url()).pathname) && answer.status() === 404,
      );
      await comeBackToTheApp(page);
      await gone;
      await page.waitForTimeout(300);
      await expectScene(page);
      await expect(page.getByText(LABELS.gone)).toHaveCount(0);
      await leave(page);

      await expect(clanTitle(page)).toBeVisible();
      await expect(said(page, LABELS.gone)).toBeVisible();
      await expect(sceneMain(page)).toHaveCount(0);
      expect(await ever()).toEqual([]);
      expect(datesWritten()).toEqual({ uses: 1, facts: 1 });
    });
  }

  test('E07-REQ-30 (R183): with another profile in another tab: the web starts again, and nothing is done', async ({
    page,
  }) => {
    givePet(GIL, well(CARDO));
    await visiting(page);
    await ask(page);
    await gilEnters(page, GIL);
    await letGo(page);

    await goKey(page).click();

    await expect(dateOf(page)).toHaveCount(0);
    await expect(dialogs(page)).toHaveCount(0);
    await expect(sceneMain(page)).toHaveCount(0);
    for (const who of [NOA, GIL]) expect(datesWritten(who), who).toEqual({ uses: 0, facts: 0 });
    // `gilEnters` keeps «Yo» from the tab: that is what fails, and not what was sent.
    await page.unroute('**/api/me');
    await retry(page).click();
    await expect(shown(page, petNamed(CARDO))).toBeVisible();
  });

  test('E07-REQ-30 (R183): with the session ended: the PIN, and back to the visit', async ({
    page,
  }) => {
    await visiting(page);
    await ask(page);
    await letGo(page);
    closeSessionsOf(NOA);

    await goKey(page).click();

    await expect(button(page, LABELS.erase)).toBeVisible();
    await expect(dialogs(page)).toHaveCount(0);
    await typePin(page, PIN);
    await expect(visitMain(page, BRISA)).toBeVisible();
    await expectDateUses(page, 1);
    nothingWritten();
  });

  test('E07-REQ-30 (R186): the visit is closed before the answer: no scene, and the next read tells the use', async ({
    page,
  }) => {
    await visiting(page);
    await failedDate(page);
    await helpsReady(page);
    const answer = await holdOne(page, DATE, { server: true });
    await retry(page).click();
    await answer.reached;
    await back(page).click();
    await expect(clanTitle(page)).toBeVisible();
    const ever = await watchFor(page, [LABELS.dateScene, ...FAILURES]);
    const answered = dateAnswered(page);

    answer.release();
    await answered;
    await page.waitForTimeout(500);

    await expect(clanTitle(page)).toBeVisible();
    await expect(sceneMain(page)).toHaveCount(0);
    expect(await ever()).toEqual([]);
    await openVisit(page, families(page).getByRole('button', { name: BRISA }).first(), BRISA);
    await expectDateUses(page, 0);
    await expect(sceneMain(page)).toHaveCount(0);
  });

  // R174 is of the button. That nothing is sent from the question is R111 of 6.3 (R182: the rest is
  // that of R114 and R119).
  test('E07-REQ-30 (R174, R182, R199): the connection goes with the sheet or the question open: nothing is sent, and «No» and «Cerrar» work', async ({
    page,
  }) => {
    await visiting(page);
    const { posts } = requestsOf(page);
    const offline = async (off: boolean) => {
      await page.context().setOffline(off);
      if (off) await expectOfflineBand(page);
    };
    await ask(page);
    await letGo(page);

    await offline(true);
    await touch(goKey(page));
    await page.waitForTimeout(300);
    await noKey(page).click();
    await expect(dateSheet(page)).toBeVisible();
    await closeSheet(page).click();
    await expect(dialogs(page)).toHaveCount(0);

    expect(posts()).toEqual([]);
    await offline(false);
    nothingWritten();
  });
});

test('E07-REQ-24, E07-REQ-25 (R184): its owner sees the Alegría and, in their own visit, the hearts', async ({
  page,
  browser,
  baseURL,
}) => {
  seed();
  giveFriendship(MUSGO, BRISA, 6);
  await atClan(page);
  await openBrisa(page);
  await expectDate(page);
  await goOnDate(page, MUSGO, 1);
  await expectScene(page);

  const context = await browser.newContext({ baseURL: baseURL as string });
  try {
    await useOwnAddress(context, baseURL as string);
    const owner = await context.newPage();
    await enter(owner, IRIS, OTHER_FAMILY.code);
    // 4000 and 1440 more: 4 segments of 5.
    await expect(statMeter(owner, 'happiness')).toHaveAttribute('aria-valuenow', '4');
    await expect(newsTab(owner)).toHaveCount(0);
    await openClan(owner);
    await unfold(owner, FAMILY.name, NOA);
    await openVisit(owner, families(owner).getByRole('button', { name: MUSGO }).first(), MUSGO);
    await expectFriendship(owner, 2);
  } finally {
    await context.close();
  }
});
