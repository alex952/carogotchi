/**
 * Story 7.1: one of a Member goes on a date with that of another, and their friendship grows. Story 7.2,
 * from «the egg of a friendship» on: that of two Families gives eggs. Screens and the lists of tests in
 * `apps/api/test/CONTRACTS-7.1.md` and `CONTRACTS-7.2.md`; steps in `support/friendship.ts` and
 * `support/eggs.ts`; Families in `support/social.ts`; texts in `support/labels.ts`.
 */
import {
  announced,
  failure,
  hatchButton,
  LIST,
  loseAnswer,
  retry,
  said,
  warmKey,
} from '../support/adoption';
import {
  alterNext,
  drawingOf,
  homeTab,
  newsTab,
  stopTheClock,
  tabBar,
  watchFor,
} from '../support/backpack';
import { scene as careScene, statMeter } from '../support/care';
import {
  card,
  cards,
  hatchedOf,
  hatchNew,
  nameOfCard,
  ORDER,
  oneThatIs,
  openCarodex,
  type Species,
  seeInCarodex,
  TOTAL,
} from '../support/carodex';
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import {
  allPets,
  allPetsButton,
  bringIntoView,
  buttonsOf,
  closeAllPets,
  drawnInDesign,
  expectSaidInside,
  saidOutside,
  shown,
  thumbnail,
  touch,
} from '../support/collection';
import {
  addFamily,
  addMembers,
  almostHatch,
  giveEggs,
  giveFriendship,
  givePet,
  givePets,
  giveUses,
  localSql,
  reachDailyLimit,
  removeFamily,
  retireProfile,
} from '../support/database';
import {
  CLAIM,
  claimButton,
  claimElsewhere,
  claimsOf,
  eggGone,
  eitherAll,
  giftMark,
  lastEgg,
  newsButton,
  openWaiting,
  petCount,
  waitingCount,
  waitingGroup,
  waitingRows,
} from '../support/eggs';
import { button, typePin } from '../support/entry';
import { expectDisabledStyle, expectOfflineBand } from '../support/entry-notices';
import { expectUncut, expectWholeWords, scrollDown } from '../support/families';
import {
  aboutToWin,
  approvedDateIcon,
  ask,
  atFriendshipPrize,
  BRISA,
  CARDO,
  closeScene,
  closeSheet,
  DATES_TO_GO,
  dateAnswered,
  dateKey,
  dateOf,
  dateRow,
  dateRows,
  dateSheet,
  dateSquares,
  datesLeft,
  datesSent,
  datesWritten,
  dialogs,
  drawingOfDate,
  eggDrawing,
  eggIcon,
  eggRow,
  expectCardOf,
  expectDate,
  expectDateUses,
  expectFriendship,
  expectHeartDrawing,
  expectHeartsIn,
  expectScene,
  friendshipOf,
  friendshipPrize,
  friendshipRows,
  goKey,
  goOnDate,
  haveDate,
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
  PRIZE_HOLD_MS,
  question,
  refuseDate,
  running,
  sceneMain,
  seed,
  setFriendship,
  underTheButtons,
  visit,
  visiting,
  visitWithoutList,
  watchHearts,
  watchScreens,
  ZARZA,
} from '../support/friendship';
import { addPet } from '../support/growth-names';
import { LABELS } from '../support/labels';
import { comeBackToTheApp, expectInSight } from '../support/pin-session';
import { sprite } from '../support/scene';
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
  spentKeys,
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
  stopped,
  untilThere,
} from '../support/use-items';
import { comeIn, goThrough, okayAway } from '../support/while-away';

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

/** From Clan to that of Gil, of the same Family as Noa. */
async function openCardo(page: Page) {
  await unfold(page, GIL);
  await openVisit(page, families(page).getByRole('button', { name: CARDO }).first(), CARDO);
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

/** The three buttons are whole over the bar, with their squares, before anybody scrolls (R173, R257). */
async function expectWholeAsItOpens(page: Page) {
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  const bar = (await boxOf(tabBar(page))).y;
  for (const kind of ['gift', 'date', 'emote'] as const) {
    await expectInSight(sendOf(page, kind));
    const { y, height } = await boxOf(sendOf(page, kind));
    // Its shadow is 4 px more. One that is spent has none.
    const shadow = (await sendOf(page, kind).getAttribute('aria-disabled')) === 'true' ? 0 : 4;
    expect(y + height + shadow, `«${kind}» over the bar`).toBeLessThanOrEqual(bar);
  }
}

test.describe('a header of more than one line', () => {
  const lineCount = (one: Locator) =>
    one.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
    });
  const skyHeight = async (page: Page) => (await boxOf(page.locator('main .pet-screen'))).height;

  /** At 360×740: the lines of the name and of whose it is, and the height of the sky. */
  const HEADERS = [
    ['one line each', BRISA, 'Iris', 'Olivo Dos', [1, 1], 232],
    ['a long Family', BRISA, 'Iris', 'Olivo Cincuenta y Dos', [1, 2], 232],
    ['a long name and a long Family', 'WWWWWWWWWWWW', 'Iris', 'Olivo Cuatro', [2, 2], 200],
    [
      'a long owner and a long Family',
      BRISA,
      'Abuela Olivo',
      'Olivo Uno y el Olivo Dos',
      [1, 3],
      208,
    ],
  ] as const;
  /** What Noa has already done today. */
  const SPENT = [
    ['with every use left', {}],
    ['with the helps spent', { help: 3 }],
    ['with the helps and the sends spent', { help: 3, gift: 1, date: 1, emote: 5 }],
  ] as const;

  for (const [what, name, owner, family, lines, sky] of HEADERS) {
    for (const [when, uses] of SPENT) {
      test(`E07-REQ-26 (R173, R257): ${what}, ${when}: the three buttons are whole as the visit opens`, async ({
        page,
      }) => {
        removeFamily(OTHER_FAMILY.name);
        addFamily(family, OTHER_FAMILY.code);
        addMembers(family, [owner], PIN);
        try {
          givePet(owner, well(name));
          givePet(NOA, well(MUSGO));
          for (const [kind, count] of Object.entries(uses)) {
            giveUses(NOA, kind as keyof typeof uses, count);
          }
          await atClan(page);
          await unfold(page, family, owner);
          await openVisit(page, listed(page, petNamed(name)), name);

          const main = visitMain(page, name);
          expect(await lineCount(main.getByRole('heading', { level: 1 }))).toBe(lines[0]);
          expect(await lineCount(main.getByText(`de ${owner} – ${family}`))).toBe(lines[1]);
          await expect(spentKeys(page)).toHaveCount(
            Object.keys(uses).length && (Object.keys(uses).length === 1 ? 3 : 6),
          );
          await expectWholeAsItOpens(page);
          expect(await skyHeight(page)).toBe(sky);
          await expectRoom(page);
          if (Object.keys(uses).length) return;

          // Nor does a date change it: the visit is hidden meanwhile.
          await openDate(page);
          await dateRow(page).click();
          await letGo(page);
          await button(page, LABELS.goOnDate).click();
          await expectScene(page, MUSGO, name);
          await closeScene(page);
          await expectWholeAsItOpens(page);
          expect(await skyHeight(page)).toBe(sky);
        } finally {
          removeFamily(family);
        }
      });
    }
  }

  test('E07-REQ-26 (R257): nothing of the visit moves when the third help is spent', async ({
    page,
  }) => {
    await visiting(page);
    const places = async () => [
      await skyHeight(page),
      ...(await Promise.all(
        [helpOf(page, 'feed'), sendOf(page, 'gift'), meterIn(page)].map(boxOf),
      )),
    ];
    const before = await places();

    giveUses(NOA, 'help', 3);
    await refresh(page);
    await expect(spentKeys(page)).toHaveCount(3);

    expect(await places()).toEqual(before);
  });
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

/** By column and row: those of the line that enclose the drawing, and those that are inside it. */
function lineOf(map: readonly string[]) {
  const isEmpty = (x: number, y: number) => (map[y]?.[x] ?? '.') === '.';
  const isLine = (x: number, y: number) => map[y]?.[x] === 'K';
  const all = map.flatMap((row, y) => [...row].flatMap((_, x) => (isLine(x, y) ? [{ x, y }] : [])));
  const isOutline = ({ x, y }: { x: number; y: number }) =>
    [-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => isEmpty(x + dx, y + dy)));
  return {
    outline: all.filter(isOutline).map(({ x, y }) => `${x},${y}`),
    inside: all.filter((one) => !isOutline(one)).map(({ x, y }) => `${x},${y}`),
  };
}

for (const [what, media, isText] of [
  ['forced, on a dark system', { forcedColors: 'active', colorScheme: 'dark' }, true],
  ['forced, on a light system', { forcedColors: 'active', colorScheme: 'light' }, false],
  ['none, on a dark system', { forcedColors: 'none', colorScheme: 'dark' }, false],
] as const) {
  test(`E07-REQ-26 (R254): colours ${what}: the line of «Regalo» and the outline of the face of «Emote» are ${isText ? 'of the colour of the text, and its eyes and its mouth are ink' : 'ink'}`, async ({
    page,
  }) => {
    await page.emulateMedia(media);
    await visiting(page);
    const ink = 'rgb(43, 34, 51)';
    const fills = (kind: 'gift' | 'emote', wanted: readonly string[]) =>
      sendOf(page, kind).evaluate((button, places) => {
        const pixels = [...button.querySelectorAll('svg:first-of-type rect')].filter((pixel) =>
          places.includes(`${pixel.getAttribute('x')},${pixel.getAttribute('y')}`),
        );
        return [...new Set(pixels.map((pixel) => getComputedStyle(pixel).fill))];
      }, wanted);
    const text = await sendOf(page, 'emote').evaluate((button) => getComputedStyle(button).color);
    const line = isText ? text : ink;
    if (isText) expect(text).toBe('rgb(255, 255, 255)');

    const gift = lineOf(drawnInDesign('gift'));
    expect(await fills('gift', [...gift.outline, ...gift.inside])).toEqual([line]);
    const face = lineOf(drawnInDesign('emote'));
    expect(face.inside, 'two eyes of 4 and a mouth of 6').toHaveLength(14);
    expect(await fills('emote', face.outline)).toEqual([line]);
    expect(await fills('emote', face.inside), 'on `cream`').toEqual([ink]);
  });
}

for (const [what, media, isText] of [
  ['forced, on a dark system', { forcedColors: 'active', colorScheme: 'dark' }, true],
  ['forced, on a light system', { forcedColors: 'active', colorScheme: 'light' }, false],
  ['none, on a dark system', { forcedColors: 'none', colorScheme: 'dark' }, false],
] as const) {
  test(`E06-REQ-86 (R259): colours ${what}: the outline of each icon of the sheet of Emotes is ${isText ? 'of the colour of the text, and what is inside it is ink' : 'ink'}`, async ({
    page,
  }) => {
    await page.emulateMedia(media);
    await visiting(page);
    await sendOf(page, 'emote').click();
    await expect(emoteSheet(page)).toBeVisible();
    const ink = 'rgb(43, 34, 51)';

    for (const { id, name } of EMOTES) {
      const option = emoteOption(page, name);
      const text = await option.evaluate((button) => getComputedStyle(button).color);
      if (isText) expect(text).toBe('rgb(255, 255, 255)');
      const fills = (places: readonly string[]) =>
        option.evaluate((button, wanted) => {
          const pixels = [...button.querySelectorAll('svg rect')].filter((pixel) =>
            wanted.includes(`${pixel.getAttribute('x')},${pixel.getAttribute('y')}`),
          );
          return [...new Set(pixels.map((pixel) => getComputedStyle(pixel).fill))];
        }, places);
      const line = lineOf(drawnInDesign(`emote-${id}`));
      expect(await fills(line.outline), `the outline of «${name}»`).toEqual([isText ? text : ink]);
      if (line.inside.length) {
        expect(await fills(line.inside), `inside «${name}»`).toEqual([ink]);
      }
    }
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
    test(`E07-REQ-25, E07-REQ-31, E07-REQ-48 (R170, R171, R233, R235, R255): ${what}: under the buttons, its word, its hearts, the egg, its line with the dates that are left, and no other figure`, async ({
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
        texts: [LABELS.friendship, LABELS.datesToGo(datesLeft(points))],
        drawings: 6,
      });
      await expectCardOf(page, 'another', points);
      await expect(page.getByRole('button').filter({ has: meterIn(page) })).toHaveCount(0);
      await scrollDown(page);
      await touch(meterIn(page));
      await expect(dialogs(page)).toHaveCount(0);
      expect(posts()).toEqual([]);
    });
  }

  test('E07-REQ-25, E07-REQ-48 (R171, R255): without any of their own, the five are empty, and the dates are those of a pair without points', async ({
    page,
  }) => {
    await visit(page, { own: [] });

    await expectFriendship(page, 0);
    await expectCardOf(page, 'another');
  });

  test('E07-REQ-48, E07-REQ-49 (R235): only `crossFamily` decides, and never `nextEggAt`, which without a number leaves the line without its own', async ({
    page,
  }) => {
    seed();
    await atClan(page);
    const answers = [
      { crossFamily: true, nextEggAt: null },
      { crossFamily: false, nextEggAt: 20 },
    ];
    for (const [at, { crossFamily, nextEggAt }] of answers.entries()) {
      await alterNext(page, '/api/carogotchis/*', (body) => ({
        ...body,
        crossFamily,
        friendships: (body.friendships as object[]).map((one) => ({ ...one, nextEggAt })),
      }));
      if (at === 0) await openBrisa(page);
      else
        await openVisit(page, families(page).getByRole('button', { name: BRISA }).first(), BRISA);
      await expect(eggIcon(page)).toHaveCount(crossFamily ? 1 : 0);
      const line = crossFamily ? 'Faltan citas para el huevo' : LABELS.onlyAcrossFamilies;
      await expect(page.getByText(line, { exact: true })).toBeVisible();
      await expect(page.getByText(/huevo/), 'one line').toHaveCount(1);
      await back(page).click();
      await page.waitForTimeout(HOLD_MS + 100);
    }
  });

  for (const [what, points, level] of [
    ['without a date yet', 0, 0],
    ['with five hearts', 50, 5],
  ] as const) {
    test(`E07-REQ-49 (R234, R235): with one of the same Family, ${what}: no egg, and where they are born`, async ({
      page,
    }) => {
      givePet(GIL, well(CARDO));
      seed();
      if (points) giveFriendship(MUSGO, CARDO, points);
      await atClan(page);
      await openCardo(page);

      await expectFriendship(page, level);
      expect(await underTheButtons(page)).toEqual({
        texts: [LABELS.friendship, LABELS.onlyAcrossFamilies],
        drawings: 5,
      });
      await expectCardOf(page, 'the same');
    });
  }

  for (const [points, line] of [
    [0, 'Faltan 10 citas para el huevo'],
    [16, 'Faltan 2 citas para el huevo'],
    [18, 'Falta 1 cita para el huevo'],
    [19, 'Falta 1 cita para el huevo'],
    [20, 'Faltan 15 citas para el huevo'],
    [49, 'Falta 1 cita para el huevo'],
  ] as const) {
    test(`E07-REQ-48 (R255, D-E07-29): with ${points} points: «${line}», seen and heard`, async ({
      page,
    }) => {
      seed();
      if (points) giveFriendship(MUSGO, BRISA, points);
      await atClan(page);
      await openBrisa(page);

      await expect(page.getByText(line, { exact: true })).toBeVisible();
      await expect(page.getByText(/huevo/), 'one line').toHaveCount(1);
      expect(await visitMain(page, BRISA).ariaSnapshot()).toContain(line);
    });
  }

  test('E07-REQ-48 (R255): of two of their own, the dates are those of the pair whose hearts are seen', async ({
    page,
  }) => {
    seed({ own: [well(MUSGO), well(NUBE)] });
    giveFriendship(MUSGO, BRISA, 19);
    giveFriendship(NUBE, BRISA, 24);
    await atClan(page);
    await openBrisa(page);

    await expectCardOf(page, 'another', 24);
  });

  // From 6 points 14 are left, and the 13 that one that is sad leaves still take 7 dates.
  for (const [what, visited, gains, before, after] of [
    ['well', well(BRISA), 2, 7, 6],
    ['sad', sad(BRISA), 1, 7, 7],
  ] as const) {
    test(`E07-REQ-48 (R255): after a date with one that is ${what}, from ${before} dates to ${after}, before the visit is read again`, async ({
      page,
    }) => {
      seed({ visited });
      giveFriendship(MUSGO, BRISA, 6);
      await atClan(page);
      await openBrisa(page);
      await expect(page.getByText(LABELS.datesToGo(before), { exact: true })).toBeVisible();
      await page.route('**/api/carogotchis/*', (route) => route.fulfill(failure(500, 'internal')));

      await goOnDate(page, MUSGO, 1);
      await expectScene(page);
      await closeScene(page);

      await expectCardOf(page, 'another', 6 + gains);
      await expect(page.getByText(LABELS.datesToGo(after), { exact: true })).toBeVisible();
      await page.unrouteAll({ behavior: 'ignoreErrors' });
    });
  }

  test('E07-REQ-48 (R235, R255): a screen reader has the hearts and the line, and nothing of the icon', async ({
    page,
  }) => {
    await visit(page);

    await expectCardOf(page, 'another');
    const heard = await visitMain(page, BRISA).ariaSnapshot();
    expect(heard).toContain(LABELS.friendship);
    const line = LABELS.datesToGo(datesLeft(0));
    expect(heard.split(line)).toHaveLength(2);
    // The only word about an egg is that of the line.
    expect(heard.replace(line, '').toLowerCase()).not.toContain('huevo');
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
    await expect(eggIcon(page)).toHaveCount(0);
    for (const line of [/Faltan? .*huevo/, LABELS.onlyAcrossFamilies]) {
      await expect(page.getByText(line), 'nor the line').toHaveCount(0);
    }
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
    await stopped(nobody);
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

  test('E07-REQ-29 (R192, R375): an Esc that comes as soon as the scene is on the page is not lost', async ({
    page,
  }) => {
    await visiting(page);
    // In the same turn as the scene comes, before anything of it has been painted.
    await page.evaluate((title) => {
      const pressed = { times: 0 };
      Object.assign(window, { pressed });
      const observer = new MutationObserver(() => {
        const titles = [...document.querySelectorAll('h1')].map(({ textContent }) => textContent);
        if (!titles.includes(title)) return;
        observer.disconnect();
        pressed.times += 1;
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }, LABELS.dateScene);

    await goOnDate(page);

    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as { pressed: { times: number } }).pressed.times),
      )
      .toBe(1);
    await expect(sceneMain(page)).toHaveCount(0);
    await expect(visitMain(page, BRISA)).toBeVisible();
    await expect(dateKey(page, 0)).toBeFocused();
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

  /** With nobody else to choose, only why the one that was asked about does not go (R258). */
  for (const { what, own, change, text, list } of [
    {
      what: 'the only one has fallen asleep',
      own: [well(MUSGO)],
      change: () => changeNamed(MUSGO, 'asleep = 1, energy = 100'),
      text: LABELS.isAsleep,
      list: LABELS.nobodyCanGo,
    },
    {
      what: 'it is sick, and the other one is asleep',
      own: [well(MUSGO), asleep(ZARZA)],
      change: () => changeNamed(MUSGO, "food = 0, wellbeing = 'sick'"),
      text: LABELS.unwell,
      list: LABELS.nobodyCanGo,
    },
    {
      what: 'the only one has gone to rest',
      own: [well(MUSGO)],
      change: () => sendAway(MUSGO),
      text: LABELS.isResting,
      list: LABELS.noPetYet,
    },
    {
      what: 'it does not exist any more, and the other one is asleep',
      own: [well(MUSGO), asleep(ZARZA)],
      change: () => givePets(NOA, [asleep(ZARZA)]),
      text: LABELS.hasChanged,
      list: LABELS.nobodyCanGo,
    },
    {
      what: 'both have fallen asleep, and the other one was seen awake',
      own: [well(MUSGO), well(NUBE)],
      change: () => {
        changeNamed(MUSGO, 'asleep = 1, energy = 100');
        changeNamed(NUBE, 'asleep = 1, energy = 100');
      },
      text: LABELS.isAsleep,
      list: LABELS.nobodyCanGo,
    },
  ]) {
    test(`E07-REQ-30 (R258): ${what}: «${text}», and never «Elige otro»`, async ({ page }) => {
      await visiting(page, { own });
      const ever = await watchFor(page, [...FAILURES, LABELS.chooseAnother]);
      await ask(page);
      await letGo(page);
      change();

      await goKey(page).click();

      await expect(question(page)).toHaveCount(0);
      const told = dateSheet(page).locator(LIVE).filter({ hasText: text });
      await expect(told).toHaveCount(1);
      await expectInSight(told.getByText(text).first());
      await expect(dateSheet(page).getByText(list, { exact: true })).toBeVisible();
      expect(await ever()).toEqual([]);
      expect(datesWritten()).toEqual({ uses: 0, facts: 0 });
    });
  }

  for (const [what, own, text] of [
    ['another one known to be awake', [well(MUSGO), well(NUBE)], LABELS.chooseAnother],
    ['no other one', [well(MUSGO)], LABELS.hasChanged],
  ] as const) {
    test(`E07-REQ-30 (R258): the list cannot be read again, with ${what}: «${text}»`, async ({
      page,
    }) => {
      await visiting(page, { own });
      await ask(page);
      await letGo(page);
      changeNamed(MUSGO, 'asleep = 1, energy = 100');
      await page.route(`**${LIST}`, (route) => route.fulfill(failure(500, 'internal')));

      await goKey(page).click();

      await expect(dateSheet(page).locator(LIVE).filter({ hasText: text })).toHaveCount(1);
      await expect(retry(page)).toHaveCount(0);
      await expect(dateSheet(page)).toBeVisible();
      nothingWritten();
    });
  }

  for (const [what, own, text] of [
    ['another one that can go', [well(MUSGO), well(NUBE)], LABELS.chooseAnother],
    ['no other one', [well(MUSGO)], LABELS.isAsleep],
  ] as const) {
    test(`E07-REQ-30 (R185, R258): from «Reintentar», with no sheet and ${what}: «${text}» is said on the page`, async ({
      page,
    }) => {
      await visiting(page, { own });
      await failedDate(page);
      await helpsReady(page);
      changeNamed(MUSGO, 'asleep = 1, energy = 100');

      await retry(page).click();

      await expectSaid(page, text);
      await expect(retry(page)).toHaveCount(0);
      nothingWritten();
    });
  }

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

/* ---------- Story 7.2 ---------- */

const { prize, prizeTitle, prizeEgg, seeEgg, later, myPets, prizeReady, watchPrize } =
  friendshipPrize;

/** What a new egg is called in Casa. */
const NEW_EGG = LABELS.eggAlt(0);

/** Every way of leaving a screen that its first button also closes. */
const LEAVE = [
  ['Esc', (page: Page) => page.keyboard.press('Escape')],
  ['the back of the browser', (page: Page) => page.goBack()],
] as const;
const CLOSE_SCENE = [['«¡Vale!»', closeScene], ...LEAVE] as const;
const LEAVE_PRIZE = [['«Luego»', (page: Page) => later(page).click()], ...LEAVE] as const;

/** Of the only egg that waits for them: which Species it brings, by its row. */
function speciesWon(member: string) {
  const id = lastEgg(member)?.content_id;
  const found = ORDER.find((one) => one.id === id);
  if (!found) throw new Error(`«${member}» has no egg that waits`);
  return found;
}

/** The visit after the date: its use is spent, and nothing is said, waited for or open. It takes touches. */
async function expectBackInVisit(page: Page) {
  await expect(visitMain(page, BRISA)).toBeVisible();
  await expect(prize(page)).toHaveCount(0);
  await expect(dateKey(page, 0)).toBeFocused();
  await expectDateUses(page, 0);
  await expectFriendship(page, 5);
  await expect(dialogs(page)).toHaveCount(0);
  await expect(page.locator('.skeleton')).toHaveCount(0);
  for (const text of [...FAILURES, LABELS.gone, LABELS.hasChanged, LABELS.comeBackTomorrow]) {
    await expect(page.getByText(text)).toHaveCount(0);
  }
  // «Cita» takes no touch for a moment, and another date may come next.
  await helpsReady(page);
}

/** Casa, with «Todos» that says that an egg waits; then its rows, each with what it says. */
async function expectWaitingInCasa(page: Page, rows: readonly string[]) {
  await expect(newsButton(page)).toBeVisible();
  await expect(giftMark(page)).toHaveCount(1);
  await openWaiting(page);
  await expect(waitingRows(page)).toHaveCount(rows.length);
  for (const [at, because] of rows.entries()) {
    expect((await waitingRows(page).nth(at).innerText()).split('\n').filter(Boolean)).toEqual([
      LABELS.egg,
      because,
      'Traer a casa',
    ]);
  }
  expect(await buttonsOf(waitingGroup(page))).toEqual(
    rows.map((_, at) => LABELS.claimEgg(at + 1, rows.length)),
  );
}

const goHomeTo = async (page: Page) => {
  await helpsReady(page);
  await homeTab(page).click();
  await expect(shown(page, petNamed(MUSGO))).toBeVisible();
};

/** The page is loaded again, and Noa goes back to that visit from Casa. */
async function comeBackToVisit(page: Page) {
  await page.reload();
  await homeTab(page).click();
  await expect(shown(page, petNamed(MUSGO))).toBeVisible();
  await openClan(page);
  await openBrisaAgain(page);
}

/** From Clan once more, whichever of its lists is still unfolded. */
async function openBrisaAgain(page: Page) {
  for (const name of [OTHER_FAMILY.name, IRIS]) {
    if ((await listed(page, name).getAttribute('aria-expanded')) !== 'true') {
      await unfold(page, name);
    }
  }
  await openVisit(page, families(page).getByRole('button', { name: BRISA }).first(), BRISA);
}

/** From Casa with that egg at home: its last touch of warmth, its birth, and its card. */
async function hatchAndFind(page: Page, member: string, name: string, species: Species) {
  almostHatch(member);
  await page.reload();
  await thumbnail(page, LABELS.eggAlt(4)).click();
  await expect(shown(page, LABELS.eggAlt(4))).toBeVisible();
  await warmKey(page).click();
  await expect(hatchButton(page)).toBeVisible();
  await hatchNew(page, name);
  await seeInCarodex(page).click();
  await expect(cards(page)).toHaveCount(TOTAL);
  await expect(card(page, species)).toHaveAccessibleName(nameOfCard(species, true));
  await expect(card(page, species).getByText(LABELS.bornOfFriendship)).toHaveCount(0);
}

test('E07-REQ-42, E07-REQ-50, E07-REQ-52, E07-REQ-55: dos Miembros de Familias distintas llegan al hito y cada uno recibe y hace nacer un huevo de amistad que aparece en su Carodex', {
  tag: '@ci',
}, async ({ page, browser, baseURL }) => {
  await atFriendshipPrize(page);
  const [mine, theirs] = [speciesWon(NOA), speciesWon(IRIS)];
  expect(mine.id, 'two different ones').not.toBe(theirs.id);

  await seeEgg(page).click();
  await expect(shown(page, NEW_EGG)).toBeVisible();
  await hatchAndFind(page, NOA, ZARZA, mine);

  const context = await browser.newContext({ baseURL: baseURL as string });
  try {
    await useOwnAddress(context, baseURL as string);
    const owner = await context.newPage();
    // «Mientras no estabas» (E08) tells of the egg and of its date before Casa.
    await comeIn(owner);
    await goThrough(owner);
    await okayAway(owner).click();
    await expect(shown(owner, petNamed(BRISA))).toBeVisible();
    await letGo(owner);
    await expectWaitingInCasa(owner, [LABELS.becauseFriendship]);
    await expect(claimButton(owner, 1, 1)).not.toHaveAttribute('aria-disabled', 'true');
    await letGo(owner);
    await claimButton(owner, 1, 1).click();
    await expectSaidInside(owner, LABELS.eggAtHome);
    await hatchAndFind(owner, IRIS, NUBE, theirs);
  } finally {
    await context.close();
  }
  expect([waitingCount(NOA), waitingCount(IRIS)]).toEqual([0, 0]);
  expect([hatchedOf(NOA, mine.id), hatchedOf(IRIS, theirs.id)]).toEqual([1, 1]);
  expect(friendshipOf()).toMatchObject({ points: 21, milestones_granted: 1 });
});

test.describe('layout of the egg of a friendship', () => {
  for (const [width, height] of SIZES) {
    for (const family of ['another', 'the same'] as const) {
      test(`E07-REQ-48, E07-REQ-49 (R233, R234, R248): at ${width}×${height}: the card with one of ${family} Family`, {
        tag: '@desktop',
      }, async ({ page }) => {
        await page.setViewportSize({ width, height });
        givePet(GIL, well(CARDO));
        seed();
        await atClan(page);
        await (family === 'another' ? openBrisa(page) : openCardo(page));
        await expectCardOf(page, family);
        if (height >= 560) {
          expect(await page.evaluate(() => window.scrollY)).toBe(0);
          for (const kind of ['gift', 'date', 'emote'] as const) {
            await expectInSight(sendOf(page, kind));
          }
        }

        await scrollDown(page);
        const line = page.getByText(
          family === 'another' ? LABELS.datesToGo(datesLeft(0)) : LABELS.onlyAcrossFamilies,
          { exact: true },
        );
        await expectInSight(line);
        await expectInSight(meterIn(page));
        await expectUncut(line);
        await expectWholeWords(line);
        if (family === 'another') {
          expect(await line.innerText(), 'the longest number that there is').toMatch(/ \d\d /);
          const lines = await line.evaluate((element) => {
            const range = document.createRange();
            range.selectNodeContents(element);
            return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
          });
          expect(lines).toBeLessThanOrEqual(2);
        }
        await expectRoom(page);
        const last = await boxOf(heartIcon(meterIn(page), 4));
        const first = await boxOf(heartIcon(meterIn(page), 0));
        expect(last.y, 'the five in one line').toBe(first.y);
        const under = await boxOf(line);
        expect(under.y, 'under the hearts').toBeGreaterThanOrEqual(last.y + last.height);
        expect(under.y + under.height).toBeLessThanOrEqual((await boxOf(tabBar(page))).y);
        if (family !== 'another') return;
        await expectInSight(eggDrawing(page));
        const egg = await boxOf(eggDrawing(page));
        expect(Math.abs(egg.y - last.y), 'in the line of its hearts').toBeLessThanOrEqual(1);
        expect(Math.abs(egg.x - last.x - last.width - 8), 'a gap of 8 px').toBeLessThanOrEqual(1);
      });
    }

    for (const [what, own, main, text] of [
      ['with room', [well(MUSGO)], seeEgg, null],
      [
        'with the house full',
        [well(MUSGO, { stage: 'adult' }), well(NUBE), EGG],
        myPets,
        LABELS.sendOneToRest,
      ],
    ] as const) {
      test(`E07-REQ-50, E07-REQ-51 (R240, R241, R248): at ${width}×${height}: the prize ${what}`, {
        tag: '@desktop',
      }, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await atFriendshipPrize(page, { own }, main);

        await expect(prizeTitle(page)).toBeInViewport({ ratio: 1 });
        await expect(main(page)).toBeFocused();
        const parts = [
          prizeTitle(page),
          prizeEgg(page),
          ...(text ? [prize(page).getByText(text, { exact: true })] : []),
          main(page),
          later(page),
        ];
        let end = 0;
        for (const part of parts) {
          const { y, height: tall } = await boxOf(part);
          expect(y, 'from top to bottom').toBeGreaterThanOrEqual(end - 1);
          end = y + tall;
        }
        for (const one of [main(page), later(page)]) {
          await expectInSight(one);
          expect((await boxOf(one)).height).toBeGreaterThanOrEqual(48);
        }
        await expectUncut(prizeTitle(page));
        await expectWholeWords(prizeTitle(page));
        if (text) await expectUncut(prize(page).getByText(text, { exact: true }));
        await expectRoom(page);
      });
    }
  }
});

test('E07-REQ-50 (R238, R240, R242): with the keyboard: from the scene to the prize, «Luego» and the focus on «Cita»; and Esc in both', {
  tag: '@desktop',
}, async ({ page }) => {
  await aboutToWin(page);
  await haveDate(page);
  await expect(okayKey(page)).toBeFocused();
  await expect(okayKey(page)).not.toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('Enter');

  await prizeReady(page);
  await expect(seeEgg(page)).toBeFocused();
  await expect(seeEgg(page), 'its ring is seen').toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Tab');
  await expect(later(page)).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(seeEgg(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expectBackInVisit(page);
  await expect(dateKey(page, 0)).toHaveCSS('outline-style', 'solid');

  setFriendship(48, 1);
  forgetUses(NOA);
  await refresh(page);
  await expectDateUses(page, 1);
  await haveDate(page, 5);
  await page.keyboard.press('Escape');
  await prizeReady(page);
  await page.keyboard.press('Escape');
  await expectBackInVisit(page);
  expect(waitingCount(NOA)).toBe(2);
});

for (const [what, media, isText] of [
  ['forced, on a light system', { forcedColors: 'active', colorScheme: 'light' }, false],
  ['forced, on a dark system', { forcedColors: 'active', colorScheme: 'dark' }, true],
  ['none, on a dark system', { forcedColors: 'none', colorScheme: 'dark' }, false],
] as const) {
  test(`E07-REQ-48 (R248, R254): colours ${what}: the egg beside the hearts, with a line ${isText ? 'of the colour of the text' : 'of ink'}`, {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.emulateMedia(media);
    await visiting(page);
    await expect(eggIcon(page)).toHaveCount(1);

    /** The colours of the line of a drawing, whose pixels are `K` in its map. */
    const lineOf = (drawing: Locator, name: string) =>
      drawing.evaluate((svg, rows) => {
        const isLine = (pixel: Element) =>
          rows[Number(pixel.getAttribute('y'))]?.[Number(pixel.getAttribute('x'))] === 'K';
        const pixels = [...svg.querySelectorAll('rect')].filter(isLine);
        return [...new Set(pixels.map((pixel) => getComputedStyle(pixel).fill))];
      }, drawnInDesign(name));
    const line = await lineOf(eggDrawing(page), 'friendship-egg');
    const text = await page
      .getByText(DATES_TO_GO)
      .evaluate((element) => getComputedStyle(element).color);

    expect(line).toEqual([isText ? text : 'rgb(43, 34, 51)']);
    expect(line, 'as that of the hearts').toEqual(
      await lineOf(heartIcon(meterIn(page), 0), 'heart-empty'),
    );
    await bringIntoView(eggDrawing(page));
    await expectInSight(eggDrawing(page));
  });
}

test.describe('from the scene to the prize', () => {
  test('E07-REQ-50 (R236, R237): the scene with an egg on its way is letter by letter that of any other, and neither it nor the sheet has the icon', async ({
    page,
  }) => {
    await aboutToWin(page);
    const scene = async (won: number) => {
      const ever = await watchFor(page, [LABELS.friendshipEgg, LABELS.newEgg]);
      await openDate(page);
      await expect(eggIcon(dateSheet(page))).toHaveCount(0);
      for (const text of [/Faltan? .*huevo/, LABELS.onlyAcrossFamilies]) {
        await expect(dateSheet(page).getByText(text)).toHaveCount(0);
      }
      await dateRow(page, MUSGO, 4).click();
      await letGo(page);
      const answered = page.waitForResponse((answer) => /\/date$/.test(answer.url()));
      await goKey(page).click();
      expect((await (await answered).json()).granted).toHaveLength(won);
      await expectWholeScene(page, 5, true);
      await page.waitForTimeout(2800);
      await expect(eggIcon(sceneMain(page))).toHaveCount(0);
      const found = {
        heard: await sceneMain(page).ariaSnapshot(),
        text: await sceneMain(page).innerText(),
        drawings: await sceneMain(page).locator('svg, img').count(),
        // What a screen reader hears as it opens. The messages of the page are of before.
        live: (await page.locator(LIVE).allTextContents()).filter((text) =>
          text.includes(LABELS.dateScene),
        ),
      };
      expect(await ever()).toEqual([]);
      await closeScene(page);
      return found;
    };
    const withEgg = await scene(1);
    await prizeReady(page);
    await later(page).click();
    await expectBackInVisit(page);
    setFriendship(19, 1);
    forgetUses(NOA);
    await refresh(page);
    await expectDateUses(page, 1);

    expect(await scene(0)).toEqual(withEgg);
    await expect(visitMain(page, BRISA)).toBeVisible();
    await expect(prize(page)).toHaveCount(0);
  });

  for (const [at, [how, close]] of CLOSE_SCENE.entries()) {
    const [howThen, leave] = LEAVE_PRIZE[at] as (typeof LEAVE_PRIZE)[number];
    test(`E07-REQ-50 (R238, R240, R242): ${how} leads to the prize without the visit between them, and ${howThen}, to the visit where it was; another back, to Clan`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 480 });
      await aboutToWin(page);
      await bringIntoView(dateOf(page));
      const scrolled = await page.evaluate(() => window.scrollY);
      const sent = claimsOf(page);
      await haveDate(page);
      const screens = await watchScreens(page);

      await close(page);

      await prizeReady(page);
      expect(await screens()).toEqual([LABELS.dateScene, LABELS.friendshipEgg]);
      await expect(sceneMain(page)).toHaveCount(0);
      await expect(visitMain(page, BRISA), 'it cannot be reached').toHaveCount(0);
      await expect(tabBar(page)).toHaveCount(0);
      await expect(prize(page).getByRole('heading').first()).toHaveAccessibleName(
        LABELS.friendshipEgg,
      );
      await expect(seeEgg(page)).toBeFocused();
      expect(await buttonsOf(prize(page))).toEqual([LABELS.seeEgg, LABELS.later]);
      await expect(prizeEgg(page)).toBeVisible();
      const egg = sprite(prize(page));
      await expect(egg).toHaveAttribute('data-species', speciesWon(NOA).id);
      await expect(egg).toHaveAttribute('data-stage', 'egg');
      await expect(egg).toHaveAttribute('data-animation', 'wobble');
      // No line of a reason, nor a gap in its place, and not which Species it is.
      const words = (await prize(page).innerText()).split('\n').filter(Boolean);
      expect(words).toEqual([LABELS.friendshipEgg, LABELS.seeEgg, LABELS.later]);
      await expect(prize(page).locator('p:empty')).toHaveCount(0);

      await leave(page);

      await expectBackInVisit(page);
      const now = await page.evaluate(() => window.scrollY);
      expect(Math.abs(now - scrolled), 'the same scroll').toBeLessThanOrEqual(1);
      expect(sent).toEqual([]);
      expect(waitingCount(NOA)).toBe(1);
      await helpsReady(page);
      await page.goBack();
      await expect(clanTitle(page)).toBeVisible();
      await expect(prize(page)).toHaveCount(0);
    });
  }

  test('E07-REQ-50 (R248, R252): it opens at its top, also from a scene that was scrolled', async ({
    page,
  }) => {
    // Lower than any of the three sizes, where the prize fits and nothing could be left scrolled.
    await page.setViewportSize({ width: 320, height: 400 });
    await aboutToWin(page, { own: [well(MUSGO, { stage: 'adult' }), well(NUBE), EGG] });
    await haveDate(page);
    await expect(okayKey(page)).not.toHaveAttribute('aria-disabled', 'true');
    await scrollDown(page);
    expect(await page.evaluate(() => window.scrollY), 'the scene is scrolled').toBeGreaterThan(0);

    await page.keyboard.press('Escape');

    await expect(prizeTitle(page)).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await prizeReady(page, myPets);
    for (const one of [later(page), myPets(page)]) {
      await one.scrollIntoViewIfNeeded();
      await expect(one, 'it can be reached').toBeInViewport({ ratio: 1 });
    }
  });

  test('E07-REQ-50 (R238): it opens once: neither forward in the history nor a reload brings it back, and the egg waits', async ({
    page,
  }) => {
    await atFriendshipPrize(page);
    await page.goBack();
    await expectBackInVisit(page);
    const prizes = await watchPrize(page);
    await page.goForward();
    await page.waitForTimeout(500);
    expect(await prizes()).toBe(0);
    await expect(prize(page)).toHaveCount(0);

    setFriendship(48, 1);
    forgetUses(NOA);
    await comeBackToVisit(page);
    await haveDate(page, 5);
    await closeScene(page);
    await prizeReady(page);

    await page.reload();

    await expect(tabBar(page)).toBeVisible();
    await page.waitForTimeout(500);
    await expect(prize(page)).toHaveCount(0);
    expect(waitingCount(NOA)).toBe(2);
  });

  test('E07-REQ-50 (R239, R242): «Ver huevo» goes to Casa with the new egg, and nothing says so; the list was read with the scene', async ({
    page,
  }) => {
    await aboutToWin(page);
    const { sent } = requestsOf(page);
    await ask(page, MUSGO, 4);
    await letGo(page);
    const before = sent.length;
    await goKey(page).click();
    await expectScene(page);
    const lists = () =>
      sent.slice(before).filter((one) => one.method === 'GET' && one.path === LIST);
    await expect.poll(() => lists().length, 'with the scene open').toBeGreaterThan(0);
    expect(new Set(lists().map(({ refresh: how }) => how))).toEqual(new Set(['auto']));
    await closeScene(page);
    await prizeReady(page);
    const species = speciesWon(NOA);
    const grantId = String(lastEgg(NOA)?.id);
    const claims = claimsOf(page);
    const ever = await watchFor(page, [LABELS.eggAtHome, LABELS.gone, ...FAILURES]);

    await seeEgg(page).click();

    await expect(shown(page, NEW_EGG)).toBeVisible();
    await expect(sprite(careScene(page))).toHaveAttribute('data-species', species.id);
    await expect(allPetsButton(page), 'no egg waits').toBeVisible();
    await expect(giftMark(page)).toHaveCount(0);
    expect(claims.map(({ path }) => path)).toEqual([`/api/eggs/${grantId}/claim`]);
    expect(await ever()).toEqual([]);
    expect(petCount(NOA)).toBe(2);
    await page.goBack();
    await page.waitForTimeout(300);
    await expect(prize(page)).toHaveCount(0);
  });
});

test.describe('touches that come twice, on the way to the prize and back', () => {
  /** With the clock stopped, from the visit to a prize that has just opened. */
  async function atPrizeWithStoppedClock(page: Page) {
    await page.clock.install();
    await aboutToWin(page);
    await ask(page, MUSGO, 4);
    await page.clock.runFor(HOLD_MS + 100);
    await stopTheClock(page);
    await goKey(page).click();
    await untilThere(page, sceneMain(page));
    await page.clock.runFor(HOLD_MS + 100);
    await okayKey(page).click();
    await untilThere(page, prize(page));
  }

  test('E07-REQ-50 (R256): the prize takes neither a touch nor a key for its first second, and looks as always', async ({
    page,
  }) => {
    await atPrizeWithStoppedClock(page);
    const sent = claimsOf(page);
    const keys = [seeEgg(page), later(page)];
    await expect(seeEgg(page)).toBeFocused();

    const press = async () => {
      for (const one of keys) await touch(one);
      for (const one of keys) {
        await one.focus();
        await page.keyboard.press('Enter');
        await page.keyboard.press('Space');
      }
    };
    // What the first frame took, and what is left for the last ones.
    for (const pause of [HOLD_MS, PRIZE_HOLD_MS - HOLD_MS - 200]) {
      await press();
      await page.clock.runFor(pause);
      for (const one of keys) {
        await expect(one).toHaveAttribute('aria-disabled', 'true');
        await expect(one).toHaveClass(/button-settling/);
      }
    }
    await press();
    await expect(prize(page)).toBeVisible();
    expect(sent).toEqual([]);

    await page.clock.runFor(300);
    for (const one of keys) await expect(one).not.toHaveAttribute('aria-disabled', 'true');
    await seeEgg(page).click();
    await expect.poll(() => sent.length).toBe(1);
  });

  test('E07-REQ-50 (R256): whoever goes on touching where «¡Vale!» was, twice a second, still has the prize', async ({
    page,
  }) => {
    await aboutToWin(page);
    await haveDate(page);
    await expect(okayKey(page)).not.toHaveAttribute('aria-disabled', 'true');
    const box = await boxOf(okayKey(page));
    const tap = () => page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);

    await tap();
    await expect(prize(page)).toBeVisible();
    await page.waitForTimeout(500);
    await tap();
    await page.waitForTimeout(200);

    await expect(prize(page)).toBeVisible();
    await expect(later(page)).toBeVisible();
  });

  test('E07-REQ-51 (R256): if the list says in that second that the house is full, «Mis Carogotchis» does not come before it', async ({
    page,
  }) => {
    await page.clock.install();
    await aboutToWin(page, { own: [well(MUSGO, { stage: 'adult' }), well(NUBE)] });
    await ask(page, MUSGO, 4);
    await page.clock.runFor(HOLD_MS + 100);
    addPet(NOA);
    const list = await holdOne(page, LIST, { server: true });
    await stopTheClock(page);
    await goKey(page).click();
    await untilThere(page, sceneMain(page));
    await list.reached;
    await page.clock.runFor(HOLD_MS + 100);
    await okayKey(page).click();
    await untilThere(page, prize(page));
    await expect(seeEgg(page)).toBeVisible();

    list.release();
    await untilThere(page, myPets(page));
    await page.clock.runFor(HOLD_MS + 100);
    await expect(myPets(page)).toHaveAttribute('aria-disabled', 'true');
    await expect(later(page)).toHaveAttribute('aria-disabled', 'true');

    await page.clock.runFor(PRIZE_HOLD_MS - HOLD_MS);
    await expect(myPets(page)).not.toHaveAttribute('aria-disabled', 'true');
    await expect(later(page)).not.toHaveAttribute('aria-disabled', 'true');
  });

  for (const [how, leave] of LEAVE_PRIZE) {
    test(`E07-REQ-50 (R242): once ${how} closes it, neither the bar nor any of the six takes a touch for 400 ms, and the keyboard does not wait`, async ({
      page,
    }) => {
      await atPrizeWithStoppedClock(page);
      await page.clock.runFor(PRIZE_HOLD_MS + 100);
      const { posts } = requestsOf(page);

      await leave(page);
      await untilThere(page, visitMain(page, BRISA));
      for (const kind of ['gift', 'date', 'emote'] as const) await touch(sendOf(page, kind));
      for (const help of HELPS) await touch(helpOf(page, help));
      await homeTab(page).click();
      await page.clock.runFor(50);

      await expect(visitMain(page, BRISA)).toBeVisible();
      await expect(dialogs(page)).toHaveCount(0);
      await expect(page.getByText(LABELS.comeBackTomorrow)).toHaveCount(0);
      expect(posts().filter(({ path }) => !path.endsWith('/visit'))).toEqual([]);
      await sendOf(page, 'emote').press('Enter');
      await untilThere(page, emoteSheet(page));
    });
  }

  test('E07-REQ-50 (R242): once «Ver huevo» closes it, the bar takes no touch for 400 ms', async ({
    page,
  }) => {
    await atPrizeWithStoppedClock(page);
    await page.clock.runFor(PRIZE_HOLD_MS + 100);

    await seeEgg(page).click();
    await untilThere(page, shown(page, NEW_EGG));
    await button(tabBar(page), LABELS.clanTab).click();
    await page.clock.runFor(50);
    await expect(shown(page, NEW_EGG)).toBeVisible();

    await page.clock.runFor(HOLD_MS);
    await button(tabBar(page), LABELS.clanTab).click();
    await untilThere(page, clanTitle(page));
  });
});

test.describe('the egg with the house full', () => {
  for (const [what, own, text] of [
    [
      'an adult, a baby and an egg',
      [well(MUSGO, { stage: 'adult' }), well(NUBE), EGG],
      LABELS.sendOneToRest,
    ],
    ['an adult and two eggs', [well(MUSGO, { stage: 'adult' }), EGG, EGG], LABELS.waitUntilGrown],
    ['three without an adult', [well(MUSGO), well(NUBE), EGG], LABELS.waitUntilGrown],
  ] as const) {
    test(`E07-REQ-51 (R241, R242): ${what}: «${text}», and «Mis Carogotchis» goes to Casa with «Todos» open`, async ({
      page,
    }) => {
      await atFriendshipPrize(page, { own }, myPets);

      await expect(prize(page).getByText(text, { exact: true })).toBeVisible();
      expect(await buttonsOf(prize(page))).toEqual([LABELS.myPets, LABELS.later]);
      await expect(myPets(page)).toBeFocused();
      const sent = claimsOf(page);

      await myPets(page).click();

      await expect(allPets(page)).toBeVisible();
      await expect(closeAllPets(page)).toBeFocused();
      await expect(waitingRows(page)).toHaveCount(1);
      await expect(waitingRows(page).getByText(LABELS.becauseFriendship)).toBeVisible();
      expect(sent).toEqual([]);
      expect(waitingCount(NOA)).toBe(1);
      await closeAllPets(page).click();
      await expect(newsButton(page)).toBeFocused();
    });
  }

  test('E07-REQ-51 (R239): it fills from another device while the question is open: the list that is read with the scene tells it', async ({
    page,
  }) => {
    await aboutToWin(page, { own: [well(MUSGO, { stage: 'adult' }), well(NUBE)] });
    await ask(page, MUSGO, 4);
    await letGo(page);
    addPet(NOA);
    const read = page.waitForResponse((answer) => new URL(answer.url()).pathname === LIST);
    await goKey(page).click();
    await expectScene(page);
    await (await read).finished();

    await closeScene(page);

    await prizeReady(page, myPets);
    await expect(prize(page).getByText(LABELS.sendOneToRest, { exact: true })).toBeVisible();
    await expect(seeEgg(page)).toHaveCount(0);
  });

  test('E07-REQ-51 (R239, R241): that read fails and the house is full: nothing is said, and the server decides', async ({
    page,
  }) => {
    await aboutToWin(page, { own: [well(MUSGO, { stage: 'adult' }), well(NUBE)] });
    await ask(page, MUSGO, 4);
    await letGo(page);
    addPet(NOA);
    await page.route(`**${LIST}`, (route) => route.fulfill(failure(500, 'internal')));
    const ever = await watchFor(page, FAILURES);
    await goKey(page).click();
    await expectScene(page);
    await closeScene(page);
    await prizeReady(page);

    await seeEgg(page).click();

    await expect(myPets(page)).toBeVisible();
    await expect(seeEgg(page)).toHaveCount(0);
    await expect(prize(page).locator('.card')).toHaveCount(1);
    await expect(prizeTitle(page)).toBeVisible();
    expect(await ever()).toEqual([]);
    expect(waitingCount(NOA)).toBe(1);
    expect(petCount(NOA)).toBe(3);
  });

  test('E07-REQ-51 (R241): it fills from another device before «Ver huevo»: the screen changes, and the egg waits', async ({
    page,
  }) => {
    await atFriendshipPrize(page, { own: [well(MUSGO, { stage: 'adult' }), well(NUBE)] });
    // Nothing that is still being read tells it before the server does.
    await page.waitForLoadState('networkidle');
    addPet(NOA);

    await seeEgg(page).click();

    await expect(myPets(page)).toBeVisible();
    await expect(prize(page).getByText(LABELS.sendOneToRest, { exact: true })).toBeVisible();
    await expect(seeEgg(page)).toHaveCount(0);
    await expect(myPets(page)).toBeFocused();
    expect(waitingCount(NOA)).toBe(1);
    await expect(myPets(page)).not.toHaveAttribute('aria-disabled', 'true');
    await later(page).click();
    await expectBackInVisit(page);
  });
});

test.describe('«Ver huevo» of a friendship that the server refuses', () => {
  for (const [what, prepare, text] of [
    [
      'brought home from another device',
      () => claimElsewhere(String(lastEgg(NOA)?.id)),
      LABELS.alreadyClaimed,
    ],
    ['not there any more', () => eggGone(String(lastEgg(NOA)?.id)), LABELS.hasChanged],
  ] as const) {
    test(`E07-REQ-50 (R242): ${what}: Casa, with «${text}»`, async ({ page }) => {
      await atFriendshipPrize(page);
      prepare();

      await seeEgg(page).click();

      await expect(shown(page, petNamed(MUSGO))).toBeVisible();
      await expect(said(page, text)).toBeVisible();
      await expect(retry(page)).toHaveCount(0);
      expect(petCount(NOA)).toBe(1);
    });
  }

  test('E07-REQ-50 (R242): at the limit of the day it says so and stays, and «Luego» goes to the visit', async ({
    page,
  }) => {
    await atFriendshipPrize(page);
    reachDailyLimit(NOA);

    await seeEgg(page).click();

    await expect(prize(page).getByText(LABELS.dailyLimit).first()).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    await later(page).click();
    await expectBackInVisit(page);
    await expect(page.getByText(LABELS.dailyLimit)).toHaveCount(0);
    expect(waitingCount(NOA)).toBe(1);
  });

  test('E07-REQ-50 (R242): forbidden: the web starts again; and with the session ended, the PIN', async ({
    page,
  }) => {
    await atFriendshipPrize(page);
    await page.route(`**${CLAIM}`, (route) => route.fulfill(failure(403, 'forbidden')), {
      times: 1,
    });
    const ever = await watchFor(page, [LABELS.hasChanged, ...FAILURES]);
    await seeEgg(page).click();
    await expect(shown(page, petNamed(MUSGO))).toBeVisible();
    await expect(prize(page)).toHaveCount(0);
    expect(await ever()).toEqual([]);

    setFriendship(48, 1);
    forgetUses(NOA);
    await comeBackToVisit(page);
    await haveDate(page, 5);
    await closeScene(page);
    await prizeReady(page);
    closeSessionsOf(NOA);
    await seeEgg(page).click();
    await expect(button(page, LABELS.erase)).toBeVisible();
    await expect(prize(page)).toHaveCount(0);
    expect(waitingCount(NOA)).toBe(2);
  });

  for (const [how, answer] of [
    ['the network fails', null],
    ['the server answers conflict', failure(409, 'conflict')],
  ] as const) {
    test(`E07-REQ-50 (R240): when ${how}, «Reintentar» sends the same command`, async ({
      page,
    }) => {
      await atFriendshipPrize(page);
      const sent = claimsOf(page);
      await page.route(`**${CLAIM}`, (route) => (answer ? route.fulfill(answer) : route.abort()), {
        times: 1,
      });

      await seeEgg(page).click();
      await expect(prize(page).getByText(LABELS.actionFailed).first()).toBeVisible();
      await expect(retry(page)).toBeVisible();
      await expect(retry(page)).not.toHaveAttribute('aria-disabled', 'true');
      await letGo(page);
      await retry(page).click();

      await expect(shown(page, NEW_EGG)).toBeVisible();
      expect(sent).toHaveLength(2);
      expect(sent[1]).toEqual(sent[0]);
    });
  }
});

test('E07-REQ-50 (R240, R242): without a connection «Ver huevo» is disabled, with the band, and «Luego» goes back to the visit', async ({
  page,
}) => {
  await atFriendshipPrize(page);
  const sent = claimsOf(page);

  await page.context().setOffline(true);
  await expectOfflineBand(page);
  await expectDisabledStyle(seeEgg(page));
  await touch(seeEgg(page));
  await later(page).click();

  await expect(visitMain(page, BRISA)).toBeVisible();
  await expect(prize(page)).toHaveCount(0);
  expect(sent).toEqual([]);
  await page.context().setOffline(false);
  expect(waitingCount(NOA)).toBe(1);
});

test.describe('the list that is read is of another Member', () => {
  const ofAnother = (page: Page) =>
    alterNext(page, LIST, (body) => ({ ...body, memberId: crypto.randomUUID() }));

  test('E07-REQ-50 (R242, R249): with the scene: the web starts again, without the prize, and nothing is sent', async ({
    page,
  }) => {
    await aboutToWin(page);
    const sent = claimsOf(page);
    const prizes = await watchPrize(page);
    await ask(page, MUSGO, 4);
    await letGo(page);
    await ofAnother(page);

    await goKey(page).click();

    await expect(shown(page, petNamed(MUSGO))).toBeVisible();
    await expect(sceneMain(page)).toHaveCount(0);
    expect(await prizes()).toBe(0);
    expect(sent).toEqual([]);
    expect(waitingCount(NOA)).toBe(1);
  });

  test('E07-REQ-50 (R242, R249): with the prize: the web starts again, and nothing is brought home', async ({
    page,
  }) => {
    await atFriendshipPrize(page);
    await page.waitForLoadState('networkidle');
    const ever = await watchFor(page, [LABELS.hasChanged, LABELS.alreadyClaimed, ...FAILURES]);
    // What has the list read again: the egg is not there for whoever has the session.
    await page.route(`**${CLAIM}`, (route) => route.fulfill(failure(404, 'not_found')), {
      times: 1,
    });
    await ofAnother(page);

    await seeEgg(page).click();

    await expect(shown(page, petNamed(MUSGO))).toBeVisible();
    await expect(prize(page)).toHaveCount(0);
    expect(await ever()).toEqual([]);
    expect(waitingCount(NOA)).toBe(1);
  });
});

test.describe('the visited one is gone meanwhile, and there is an egg', () => {
  /** The page has read that it is gone, and shows nothing of it. */
  async function goneBehind(page: Page) {
    retireProfile(IRIS);
    // The read that goes with the scene may still be on its way: this is the one that says it.
    const gone = page.waitForResponse(
      (answer) => PAGE.test(new URL(answer.url()).pathname) && answer.status() === 404,
    );
    await comeBackToTheApp(page);
    await gone;
    await page.waitForTimeout(300);
    await expect(page.getByText(LABELS.gone)).toHaveCount(0);
  }

  test('E07-REQ-42, E07-REQ-50 (R253, D-E07-24): while the date waits for its answer: straight to Clan, and the egg waits in Casa', async ({
    page,
  }) => {
    await aboutToWin(page);
    const answer = await holdOne(page, DATE, { server: true });
    await goOnDate(page, MUSGO, 4);
    await answer.reached;
    await goneBehind(page);
    const prizes = await watchPrize(page);
    const ever = await watchFor(page, [LABELS.dateScene, ...FAILURES]);

    answer.release();

    await expect(clanTitle(page)).toBeVisible();
    await expect(said(page, LABELS.gone)).toBeVisible();
    await expect(dialogs(page)).toHaveCount(0);
    expect(await ever()).toEqual([]);
    await goHomeTo(page);
    await expectWaitingInCasa(page, [LABELS.becauseFriendship]);
    expect(await prizes()).toBe(0);
  });

  for (const [how, leave] of LEAVE_PRIZE) {
    test(`E07-REQ-50 (R243, D-E07-22): with the scene open: it stays, then the prize, and ${how} goes to Clan with «Ya no está»`, async ({
      page,
    }) => {
      await aboutToWin(page);
      const ever = await watchFor(page, FAILURES);
      await haveDate(page);
      await goneBehind(page);
      await expectScene(page);

      await closeScene(page);
      await prizeReady(page);
      await expect(page.getByText(LABELS.gone)).toHaveCount(0);
      await leave(page);

      await expect(clanTitle(page)).toBeVisible();
      await expect(said(page, LABELS.gone)).toBeVisible();
      await expect(prize(page)).toHaveCount(0);
      expect(await ever()).toEqual([]);
      expect(waitingCount(NOA)).toBe(1);
    });
  }

  test('E07-REQ-50 (R243, D-E07-22): «Ver huevo» goes to Casa, where nothing is said of it', async ({
    page,
  }) => {
    await aboutToWin(page);
    await haveDate(page);
    await goneBehind(page);
    await closeScene(page);
    await prizeReady(page);
    const ever = await watchFor(page, [LABELS.gone, ...FAILURES]);

    await seeEgg(page).click();

    await expect(shown(page, NEW_EGG)).toBeVisible();
    await page.waitForTimeout(500);
    expect(await ever()).toEqual([]);
  });

  test('E07-REQ-50, E07-REQ-51 (R243, D-E07-22): it goes with the prize open, and «Mis Carogotchis» goes to Casa', async ({
    page,
  }) => {
    await atFriendshipPrize(page, { own: [well(MUSGO), well(NUBE), EGG] }, myPets);
    // Whether the visit is read again behind the prize is not said: nothing is seen of it either way.
    retireProfile(IRIS);
    await comeBackToTheApp(page);
    await page.waitForTimeout(500);
    await expect(prize(page)).toBeVisible();
    const ever = await watchFor(page, [LABELS.gone, ...FAILURES]);

    await myPets(page).click();

    await expect(allPets(page)).toBeVisible();
    await expect(waitingRows(page)).toHaveCount(1);
    await page.waitForTimeout(500);
    expect(await ever()).toEqual([]);
  });
});

test.describe('an answer with an egg that is lost or late', () => {
  test('E07-REQ-43, E07-REQ-50 (R246): lost: «Reintentar» sends the same request, and then come the scene and the prize, with one egg', async ({
    page,
  }) => {
    await aboutToWin(page);
    const sent = datesSent(page);
    await loseAnswer(page, DATE);
    await goOnDate(page, MUSGO, 4);
    await expectSaid(page, LABELS.actionFailed);
    const prizes = await watchPrize(page);
    await helpsReady(page);

    await retry(page).click();

    await expectScene(page);
    expect(await prizes()).toBe(0);
    await closeScene(page);
    await prizeReady(page);
    expect(sent).toHaveLength(2);
    expect(sent[1]).toEqual(sent[0]);
    expect([waitingCount(NOA), waitingCount(IRIS)]).toEqual([1, 1]);
    expect(friendshipOf()).toMatchObject({ points: 21, milestones_granted: 1 });
  });

  test('E07-REQ-50 (R246): after 10 s, neither the scene nor the prize, until «Reintentar»', async ({
    page,
  }) => {
    await page.clock.install();
    await aboutToWin(page);
    const answer = await holdOne(page, DATE, { server: true });
    await ask(page, MUSGO, 4);
    await page.clock.runFor(HOLD_MS + 100);
    await goKey(page).click();
    await answer.reached;
    await page.clock.runFor(10_500);
    await expectSaid(page, LABELS.actionFailed);
    const prizes = await watchPrize(page);
    const late = dateAnswered(page);
    answer.release();
    await late;
    await page.clock.runFor(1000);
    await expect(sceneMain(page)).toHaveCount(0);
    expect(await prizes()).toBe(0);

    await retry(page).click();
    await expectScene(page);
    await closeScene(page);
    await prizeReady(page);
    expect(waitingCount(NOA)).toBe(1);
  });

  test('E07-REQ-42, E07-REQ-50 (R245, R246): the visit was closed before it: neither, and the mark in Casa', async ({
    page,
  }) => {
    await aboutToWin(page);
    await refuseDate(page, failure(409, 'conflict'));
    await goOnDate(page, MUSGO, 4);
    await expect(retry(page)).toBeVisible();
    await helpsReady(page);
    const answer = await holdOne(page, DATE, { server: true });
    await retry(page).click();
    await answer.reached;
    await back(page).click();
    await expect(clanTitle(page)).toBeVisible();
    const prizes = await watchPrize(page);
    const ever = await watchFor(page, [LABELS.dateScene, ...FAILURES]);
    const answered = dateAnswered(page);
    answer.release();
    await answered;
    await page.waitForTimeout(500);
    await expect(clanTitle(page)).toBeVisible();
    expect(await ever()).toEqual([]);

    await goHomeTo(page);
    await expectWaitingInCasa(page, [LABELS.becauseFriendship]);
    expect(await prizes()).toBe(0);
  });

  test('E07-REQ-42 (R245, R246): it comes with Casa already open: the mark, without another read by the person', async ({
    page,
  }) => {
    await aboutToWin(page);
    await refuseDate(page, failure(409, 'conflict'));
    await goOnDate(page, MUSGO, 4);
    await expect(retry(page)).toBeVisible();
    await helpsReady(page);
    const answer = await holdOne(page, DATE);
    await retry(page).click();
    await answer.reached;
    // The date has not reached the server, so the list that Casa reads has no egg.
    const listRead = page.waitForResponse((one) => new URL(one.url()).pathname === LIST);
    await homeTab(page).click();
    await expect(shown(page, petNamed(MUSGO))).toBeVisible();
    await (await listRead).finished();
    await expect(newsButton(page)).toHaveCount(0);
    const prizes = await watchPrize(page);

    answer.release();

    await expect(newsButton(page)).toBeVisible();
    expect(await prizes()).toBe(0);
  });

  test('E07-REQ-50 (R246): the egg was brought home from another device meanwhile: the prize all the same, and «Ya lo has traído» in Casa', async ({
    page,
  }) => {
    await aboutToWin(page);
    await loseAnswer(page, DATE);
    await goOnDate(page, MUSGO, 4);
    await expect(retry(page)).toBeVisible();
    claimElsewhere(String(lastEgg(NOA)?.id));
    await helpsReady(page);
    await retry(page).click();
    await expectScene(page);
    await closeScene(page);
    await prizeReady(page);

    await seeEgg(page).click();

    await expect(shown(page, petNamed(MUSGO))).toBeVisible();
    await expect(said(page, LABELS.alreadyClaimed)).toBeVisible();
  });
});

test.describe('whoever got no prize', () => {
  test('E07-REQ-42 (R244, R245): the other owner has the mark on «Todos», also with one Carogotchi, and «Por una amistad» in its row; no prize opens', async ({
    page,
    browser,
    baseURL,
  }) => {
    await aboutToWin(page);
    const context = await browser.newContext({ baseURL: baseURL as string });
    try {
      await useOwnAddress(context, baseURL as string);
      const owner = await context.newPage();
      await enter(owner, IRIS, OTHER_FAMILY.code);
      await expect(eitherAll(owner), 'one, and no egg: no strip').toHaveCount(0);
      const prizes = await watchPrize(owner);
      const ever = await watchFor(owner, [LABELS.newEgg, LABELS.dateScene]);

      await haveDate(page);

      // On their next read, and not before.
      await owner.waitForTimeout(500);
      await expect(newsButton(owner)).toHaveCount(0);
      await comeBackToTheApp(owner);
      await expectWaitingInCasa(owner, [LABELS.becauseFriendship]);
      await expect(sprite(waitingRows(owner))).toHaveAttribute('data-species', speciesWon(IRIS).id);
      expect(await prizes()).toBe(0);
      expect(await ever()).toEqual([]);
    } finally {
      await context.close();
    }
  });

  test('E07-REQ-42 (R221, R245): an actor whose answer has no egg, because the other owner was first: the visit, and theirs waits in Casa', async ({
    page,
  }) => {
    await aboutToWin(page);
    await ask(page, MUSGO, 4);
    await letGo(page);
    // As if Iris had just had the date that gave both.
    setFriendship(21, 1);
    giveEggs(NOA, [{ reason: 'friendship', speciesId: oneThatIs('friendship').id }]);
    const prizes = await watchPrize(page);

    await goKey(page).click();
    await expectScene(page);
    await closeScene(page);

    await expectBackInVisit(page);
    expect(friendshipOf()).toMatchObject({ points: 23, milestones_granted: 1 });
    await goHomeTo(page);
    await expectWaitingInCasa(page, [LABELS.becauseFriendship]);
    expect(await prizes()).toBe(0);
  });

  test('E07-REQ-42 (R244, D-E07-21): among eggs of other reasons, each says its own, and none its Species', async ({
    page,
  }) => {
    seed();
    const friendly = oneThatIs('friendship');
    giveEggs(NOA, [
      { reason: 'streak' },
      { reason: 'friendship', speciesId: friendly.id },
      { reason: 'evolve' },
    ]);
    await enter(page);

    await expectWaitingInCasa(page, [
      LABELS.becauseStreak,
      LABELS.becauseFriendship,
      LABELS.becauseGrown,
    ]);
    const words = await waitingGroup(page).evaluate((element) => element.outerHTML);
    for (const { name } of ORDER) expect(words).not.toContain(name);
    await expect(claimButton(page, 2, 3)).not.toHaveAttribute('aria-disabled', 'true');
    await letGo(page);
    await claimButton(page, 2, 3).click();
    await expectSaidInside(page, LABELS.eggAtHome);
    expect(waitingCount(NOA)).toBe(2);
  });
});

test('E07-REQ-37, E07-REQ-49 (R205, R234): 50 points of the same Family: the scene, the visit, no prize, and no egg for either', async ({
  page,
}) => {
  givePet(GIL, well(CARDO));
  seed();
  giveFriendship(MUSGO, CARDO, 48);
  await atClan(page);
  await openCardo(page);
  await expectDate(page);
  const prizes = await watchPrize(page);
  await openDate(page);
  await dateRow(page, MUSGO, 5).click();
  await expect(question(page, MUSGO, CARDO)).toBeVisible();
  await letGo(page);
  await button(question(page, MUSGO, CARDO), LABELS.goOnDate).click();
  await expectScene(page, MUSGO, CARDO);
  await closeScene(page);

  await expect(visitMain(page, CARDO)).toBeVisible();
  await expect(dateKey(page, 0)).toBeFocused();
  await expectCardOf(page, 'the same');
  expect(friendshipOf(MUSGO, CARDO)).toMatchObject({ points: 50, milestones_granted: 0 });
  expect([waitingCount(NOA), waitingCount(GIL)]).toEqual([0, 0]);
  await goHomeTo(page);
  await expect(eitherAll(page)).toHaveCount(0);
  expect(await prizes()).toBe(0);
});

test('E07-REQ-52 (R247): its card says «Nace de una amistad» while the egg waits and while it is at home, and is discovered once it hatches', async ({
  page,
}) => {
  await atFriendshipPrize(page);
  const species = speciesWon(NOA);
  await later(page).click();
  await expectBackInVisit(page);
  const stillToFind = async () => {
    await openCarodex(page);
    await expect(card(page, species)).toHaveAccessibleName(nameOfCard(species, false));
    await expect(
      card(page, species).getByText(LABELS.bornOfFriendship, { exact: true }),
    ).toBeVisible();
  };
  await helpsReady(page);
  await stillToFind();

  await goHomeTo(page);
  await openWaiting(page);
  await expect(claimButton(page, 1, 1)).not.toHaveAttribute('aria-disabled', 'true');
  await letGo(page);
  await claimButton(page, 1, 1).click();
  await expectSaidInside(page, LABELS.eggAtHome);
  await closeAllPets(page).click();
  await stillToFind();

  await goHomeTo(page);
  await hatchAndFind(page, NOA, ZARZA, species);
});
