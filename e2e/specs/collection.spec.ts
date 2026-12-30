/**
 * Story 5.1: a Member has several Carogotchis, chooses the one of Casa and sends the adults to rest.
 * Screens and the list of tests in `apps/api/test/CONTRACTS-5.1.md`; steps in
 * `support/collection.ts`; texts in `support/labels.ts`. The 400 ms of a double touch are counted on
 * a stopped clock, and answers are held to look at what is in between.
 */
import {
  announced,
  CARE,
  commands,
  failure,
  HATCH,
  hatchAs,
  LIST,
  loseAnswer,
  retry,
  said,
  WIDE_NAME,
} from '../support/adoption';
import {
  drawingOf,
  expectApart,
  homeTab,
  itemSheet,
  openBackpack,
  openSheet,
  stopTheClock,
  tabBar,
  tabsReady,
  untilSaid,
  winNext,
  wonText,
} from '../support/backpack';
import {
  careKey,
  expectMeters,
  type KeyName,
  listenToAnnouncements,
  MIDDLE,
  markedKeys,
  paintOf,
  raiseButton,
  scene,
  thickKeys,
} from '../support/care';
import { freshClanAdmin } from '../support/clan';
import { dialog } from '../support/clan-admin';
import { useOwnAddress } from '../support/client';
import {
  adult,
  allPets,
  allPetsButton,
  alt,
  askToRest,
  baby,
  badgeBox,
  bringButton,
  bringIntoView,
  buttonsOf,
  COME_HOME,
  choose,
  closeAllPets,
  comeHomeElsewhere,
  confirmRest,
  drawnBadge,
  egg,
  enter,
  expectPressed,
  expectRestingBadge,
  expectSaidInside,
  FAMILY,
  GIL,
  homeGroup,
  linesOf,
  movesOf,
  movingIn,
  NOA,
  namesInStrip,
  openAllPets,
  PIN,
  pageHeight,
  question,
  REST,
  refuseRest,
  restElsewhere,
  resting,
  restingGroup,
  saidOutside,
  sendButton,
  sendToRest,
  shown,
  stored,
  strip,
  thumbnail,
  thumbnails,
  touch,
} from '../support/collection';
import {
  addFamily,
  addMembers,
  giveItems,
  givePet,
  givePets,
  MINUTES_TO_GROW,
  type PetSeed,
  reachDailyLimit,
  removeFamily,
} from '../support/database';
import { button, doubleTextSize, home, profile, signOut, tabTo, typePin } from '../support/entry';
import { expectDisabledStyle, expectOfflineBand } from '../support/entry-notices';
import { expectUncut, meButton, openMe, sidewaysScroll } from '../support/families';
import { EVOLVE, growButton, headerName } from '../support/growth-names';
import { LABELS } from '../support/labels';
import { comeBackToTheApp, expectInSight, expectNumericFigures } from '../support/pin-session';
import { measure, sprite } from '../support/scene';
import { answerOf, expectRoom, holdOne, STATES, watchScene } from '../support/scene-states';
import { expect, type Locator, type Page, test } from '../support/test';
import {
  ask as askToUse,
  closeSessionsOf,
  expectFocusKept,
  expectNothingBehind,
  FOOD,
  readsOf,
  stopped,
  untilThere,
  useButton,
  yes as useIt,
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
const KEYS: readonly KeyName[] = ['feed', 'clean', 'play', 'sleep', 'heal'];

/** Casa of Noa with those Carogotchis, in the order in which they arrived. */
async function atCasa(page: Page, ...pets: readonly PetSeed[]) {
  const [first, ...others] = pets;
  if (!first) throw new Error('nobody to seed');
  givePets(NOA, [first, ...others]);
  // `givePets` leaves the backpack empty. With food, «Comer» opens a sheet when it can be used.
  giveItems(NOA, { [FOOD.id]: 2 });
  await enter(page);
  await expect(strip(page)).toBeVisible();
}

/** The sheet «Todos», over Casa. */
async function atAllPets(page: Page, ...pets: readonly PetSeed[]) {
  await atCasa(page, ...pets);
  return openAllPets(page);
}

const failNext = (page: Page, path: string, answer: ReturnType<typeof failure> | null) =>
  page.route(`**${path}`, (route) => (answer ? route.fulfill(answer) : route.abort()), {
    times: 1,
  });

const refusal = (reason: string) => failure(409, 'state_changed', { reason });

/** In the window. */
const boxOf = async (target: Locator) => {
  const box = await target.boundingBox();
  if (!box) throw new Error('it is not on screen');
  return box;
};

/** The sheet has come up, and what does not ask takes a touch. */
const settled = (target: Locator) => expect(target).not.toHaveAttribute('aria-disabled', 'true');

test('E05-REQ-23, E05-REQ-08: mandar a descansar y traer a casa', { tag: '@ci' }, async ({
  page,
}) => {
  const asLeft = { food: 2000, hygiene: 3500, happiness: 6000, energy: 4000 };
  await atCasa(page, adult(BROTE), adult(MUSGO), egg(2), resting(NUBE, { stats: asLeft }));
  expect(await namesInStrip(page)).toEqual([alt(BROTE), alt(MUSGO), LABELS.eggAlt(2)]);
  await choose(page, alt(MUSGO));

  const sheet = await openAllPets(page);
  await expect(homeGroup(page, 3)).toBeVisible();
  expect(await buttonsOf(restingGroup(page))).toEqual([LABELS.bringHome(NUBE)]);
  await askToRest(page, MUSGO);
  await expect(question(page, MUSGO)).toContainText(LABELS.restWarning);
  await confirmRest(page, MUSGO).click();

  await expectSaidInside(page, LABELS.nowResting(MUSGO));
  await expect(homeGroup(page, 2)).toBeVisible();
  expect(await buttonsOf(restingGroup(page))).toEqual([
    LABELS.bringHome(MUSGO),
    LABELS.bringHome(NUBE),
  ]);

  await bringButton(page, NUBE).click();

  await expectSaidInside(page, LABELS.nowAtHome(NUBE));
  await expect(homeGroup(page, 3)).toBeVisible();
  await closeAllPets(page).click();
  await expect(sheet).toHaveCount(0);
  await expectPressed(page, alt(BROTE));
  expect(await namesInStrip(page)).toEqual([alt(BROTE), LABELS.eggAlt(2), alt(NUBE)]);
  // Three days at rest: its meters are as they were left.
  await choose(page, alt(NUBE));
  await expectMeters(page, { food: 2, hygiene: 3, happiness: 5, energy: 3 });
  expect(stored(NUBE)).toMatchObject({ ...asLeft, resting: 0, rested_at: null });
  expect(stored(MUSGO)).toMatchObject({ resting: 1 });
});

test.describe('the strip', () => {
  test('E05-REQ-16: the names, in the order of arrival whatever their state', async ({ page }) => {
    await atCasa(
      page,
      adult(BROTE),
      baby('Pipa', STATES.sad.seed),
      adult(MUSGO, STATES.sick.seed),
      resting('Lejos'),
      adult(NUBE, { asleep: true }),
      egg(2),
    );

    await expect
      .poll(() => namesInStrip(page))
      .toEqual([
        alt(BROTE),
        alt('Pipa', 'está triste', 'cría'),
        alt(MUSGO, 'está malito'),
        alt(NUBE, 'está dormido'),
        LABELS.eggAlt(2),
      ]);
    for (const [name, text] of [
      [alt(BROTE), BROTE],
      [LABELS.eggAlt(2), LABELS.egg],
    ] as const) {
      await expect(thumbnail(page, name).getByText(text, { exact: true })).toBeVisible();
    }
    await expectPressed(page, alt(BROTE));
    await expect(strip(page).getByRole('button', { name: LABELS.allPets })).toHaveCount(0);
    await expect(allPetsButton(page)).toBeVisible();
  });

  for (const [state, name, seed, badge] of [
    ['well', alt(MUSGO), adult(MUSGO), null],
    ['sad', alt(MUSGO, 'está triste'), adult(MUSGO, STATES.sad.seed), 'badge-sad'],
    ['sick', alt(MUSGO, 'está malito'), adult(MUSGO, STATES.sick.seed), 'badge-sick'],
    ['asleep', alt(MUSGO, 'está dormido'), adult(MUSGO, STATES.asleep.seed), 'badge-sleep'],
    ['an egg', LABELS.eggAlt(3), egg(3), 'badge-egg'],
  ] as const) {
    test(`E05-REQ-16: the badge and the drawing of one that is ${state}`, async ({ page }) => {
      await atCasa(page, adult(BROTE), seed);
      const one = thumbnail(page, name);
      await expect(one).toBeVisible();

      const badges = one.locator('svg');
      await expect(badges).toHaveCount(badge ? 1 : 0);
      if (badge) {
        expect(await drawingOf(badges, 16)).toEqual(drawnBadge(badge));
        expect(await badgeBox(badges)).toEqual({ width: 24, height: 24 });
      }
      expect(await sprite(one).boundingBox()).toMatchObject({ width: 64, height: 64 });
      expect(await movingIn(strip(page)), 'the drawings of the strip are still').toBe(0);
    });
  }

  test('E05-REQ-16 (D-E05-27): with one at home and one that rests, a single thumbnail', async ({
    page,
  }) => {
    await atCasa(page, adult(BROTE), resting(MUSGO));

    expect(await namesInStrip(page)).toEqual([alt(BROTE)]);
    await expect(allPetsButton(page)).toBeVisible();
  });

  test('E05-REQ-16: comes when another device brings a second one, and follows the server', async ({
    page,
  }) => {
    await atCasa(page, adult(BROTE), adult(MUSGO), resting(NUBE));
    expect(await namesInStrip(page)).toEqual([alt(BROTE), alt(MUSGO)]);
    comeHomeElsewhere(NUBE);

    await comeBackToTheApp(page);

    await expect(thumbnails(page)).toHaveCount(3);
    await expectPressed(page, alt(BROTE));
  });
});

test.describe('choosing', () => {
  const FED = { ...MIDDLE, food: 6000 };

  test('E05-REQ-17: shows that one, with its name, its meters and its keys', async ({ page }) => {
    await atCasa(page, adult(BROTE), adult(MUSGO, { stats: FED }));
    await expect(shown(page, alt(BROTE))).toBeVisible();
    await expectMeters(page, { food: 3 });
    const sent = commands(page);

    await choose(page, alt(MUSGO));

    await expect(headerName(page, MUSGO)).toBeVisible();
    await expect(headerName(page, BROTE)).toHaveCount(0);
    await expectMeters(page, { food: 5, hygiene: 3 });
    await careKey(page, 'clean').click();
    await expectMeters(page, { hygiene: 5 });
    expect(sent.map(({ path }) => path)).toEqual([`/api/carogotchis/${stored(MUSGO).id}/care`]);
    expect(stored(BROTE)).toMatchObject({ version: 1 });
    await expectPressed(page, alt(MUSGO));
  });

  test('E05-REQ-17: lasts through Mochila and «Yo», and a reload goes back to the first', async ({
    page,
  }) => {
    await atCasa(page, adult(BROTE), adult(MUSGO), adult(NUBE));
    await choose(page, alt(MUSGO));

    await openBackpack(page);
    await homeTab(page).click();
    await expect(shown(page, alt(MUSGO))).toBeVisible();
    await expectPressed(page, alt(MUSGO));

    await openMe(page);
    await page.goBack();
    await expect(shown(page, alt(MUSGO))).toBeVisible();
    // Nor does a new read of the list change it.
    const read = answerOf(page, LIST);
    await comeBackToTheApp(page);
    await read;
    await expectPressed(page, alt(MUSGO));

    await page.reload();
    await expect(home(page)).toBeVisible();
    await expect(shown(page, alt(BROTE))).toBeVisible();
    await expectPressed(page, alt(BROTE));
  });

  test('E05-REQ-17 (D-E05-46): is of the Member who chose, and not of the next one', async ({
    page,
  }) => {
    givePets(GIL, [adult('Pipa'), adult('Copo')]);
    await atCasa(page, adult(BROTE), adult(MUSGO));
    await choose(page, alt(MUSGO));

    await signOut(page);
    await profile(page, GIL).click();
    await typePin(page, PIN);
    await expect(home(page)).toBeVisible();

    await expect(shown(page, alt('Pipa'))).toBeVisible();
    await expectPressed(page, alt('Pipa'));
  });

  test('E05-REQ-17 (D-E05-46): «Usar» in Mochila is with the chosen one', async ({ page }) => {
    await atCasa(page, adult(BROTE), adult(MUSGO));
    await choose(page, alt(MUSGO));
    await openBackpack(page);
    await openSheet(page, FOOD, 2);

    await askToUse(page, FOOD, MUSGO);
    await useIt(page, FOOD, MUSGO).click();

    await expect(said(page, LABELS.results.feed)).toBeVisible();
    expect(stored(MUSGO).version).toBe(2);
    expect(stored(BROTE).version).toBe(1);
    await tabsReady(page);
    await homeTab(page).click();
    await expectPressed(page, alt(MUSGO));
    await expectMeters(page, { food: 5 });
  });

  test('E05-REQ-17: takes away what was said and a «Reintentar», and announces no meter', async ({
    page,
  }) => {
    await atCasa(page, adult(BROTE), adult(MUSGO, { stats: FED }));
    await careKey(page, 'heal').click({ force: true });
    await expect(said(page, LABELS.isHealthy)).toBeVisible();
    await choose(page, alt(MUSGO));
    await expect(page.getByText(LABELS.isHealthy)).toHaveCount(0);

    await failNext(page, CARE, null);
    await careKey(page, 'clean').click();
    await expect(retry(page)).toBeVisible();
    const heard = await listenToAnnouncements(page);
    await choose(page, alt(BROTE));

    await expect(retry(page)).toHaveCount(0);
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    await page.waitForTimeout(300);
    expect(await heard()).toBe('');
  });

  test('E05-REQ-17: with a command on its way neither the strip nor «Todos» does anything', async ({
    page,
  }) => {
    await atCasa(page, adult(BROTE), adult(MUSGO));
    const held = await holdOne(page, CARE);
    await careKey(page, 'clean').click();
    await held.reached;

    await touch(thumbnail(page, alt(MUSGO)));
    await touch(allPetsButton(page));

    await page.waitForTimeout(300);
    await expect(dialog(page)).toHaveCount(0);
    await expectPressed(page, alt(BROTE));
    held.release();
    await expectMeters(page, { hygiene: 5 });
    await choose(page, alt(MUSGO));
    await openAllPets(page);
  });
});

test.describe('the sheet «Todos»', () => {
  test('E05-REQ-18: its two groups, each a list with its heading, and a row for each one', async ({
    page,
  }) => {
    const sheet = await atAllPets(
      page,
      adult(BROTE),
      resting(MUSGO),
      baby(NUBE),
      resting('Copo', STATES.sick.seed),
    );

    await expect(sheet.getByRole('heading', { name: LABELS.myPets, exact: true })).toBeVisible();
    for (const heading of [LABELS.atHome(2, 3), LABELS.resting]) {
      await expect(sheet.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    }
    expect(await buttonsOf(homeGroup(page, 2))).toEqual([
      LABELS.sendToRest(BROTE),
      LABELS.sendToRest(NUBE),
    ]);
    expect(await buttonsOf(restingGroup(page))).toEqual([
      LABELS.bringHome(MUSGO),
      LABELS.bringHome('Copo'),
    ]);
    const rows = sheet.getByRole('listitem');
    await expect(rows).toHaveCount(4);
    for (const [at, name] of [BROTE, NUBE, MUSGO, 'Copo'].entries()) {
      const row = rows.nth(at);
      await expect(row.getByText(name, { exact: true })).toBeVisible();
      await expect(row.getByRole('button')).toHaveCount(1);
      await expect(row.getByRole('img'), 'the name says it').toHaveCount(0);
      expect(await sprite(row).boundingBox()).toMatchObject({ width: 64, height: 64 });
      const rests = at > 1;
      // Also the one that was sick when it went.
      if (rests) {
        await expectRestingBadge(row.locator('svg').first());
      }
      await expect(
        row.getByText(rests ? 'A casa' : 'A descansar', { exact: true }),
        'what the button says is short',
      ).toBeVisible();
    }
    expect(await movingIn(rows.first())).toBe(0);
    await expectNumericFigures(page);
  });

  test('E05-REQ-18 (D-E05-48): one that rests and one that is asleep have different badges', async ({
    page,
  }) => {
    const asleep = STATES.asleep.seed;
    const sheet = await atAllPets(
      page,
      adult(BROTE, asleep),
      resting(MUSGO),
      resting(NUBE, asleep),
    );
    const badgeOf = (name: string) =>
      sheet.getByRole('listitem').filter({ hasText: name }).locator('svg').first();

    expect(await drawingOf(badgeOf(BROTE), 16)).toEqual(drawnBadge('badge-sleep'));
    const rests = await expectRestingBadge(badgeOf(MUSGO));
    // Also one that was asleep when it went to rest.
    expect(await expectRestingBadge(badgeOf(NUBE))).toEqual(rests);
    // And in Casa, over the drawing of the one on the screen.
    const over = scene(page).locator('.badge svg');
    expect(await drawingOf(over, 16)).toEqual(drawnBadge('badge-sleep'));
  });

  test('E05-REQ-18: without anybody at rest there is no «Descansando»', async ({ page }) => {
    const sheet = await atAllPets(page, adult(BROTE), egg(1));

    await expect(homeGroup(page, 2)).toBeVisible();
    await expect(sheet.getByRole('list')).toHaveCount(1);
    await expect(sheet.getByText(LABELS.resting)).toHaveCount(0);
  });

  for (const [what, name, seed] of [
    ['an egg', LABELS.egg, egg(5)],
    ['a baby', MUSGO, baby(MUSGO)],
  ] as const) {
    test(`E05-REQ-78: «A descansar» of ${what} is disabled, says why and sends nothing`, async ({
      page,
    }) => {
      await atAllPets(page, adult(BROTE), adult(NUBE), seed);
      const sent = movesOf(page);
      const its = sendButton(page, name);
      await expectDisabledStyle(its);
      await settled(sendButton(page, BROTE));

      await touch(its);

      await expectSaidInside(page, LABELS.onlyAdultsRest);
      await expect(dialog(page), 'it does not ask').toHaveCount(1);
      // With the keyboard too: it keeps its place in the order of the focus.
      await tabTo(page, its);
      await page.keyboard.press('Enter');
      await expect(its).toBeFocused();
      await expectSaidInside(page, LABELS.onlyAdultsRest);
      expect(sent).toEqual([]);
    });
  }

  for (const [how, leave] of [
    ['«Cerrar»', (page: Page) => closeAllPets(page).click()],
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E05-REQ-18: ${how} closes it and gives the focus back to «Todos»`, async ({ page }) => {
      const sheet = await atAllPets(page, adult(BROTE), adult(MUSGO));
      await expect(closeAllPets(page)).toBeFocused();

      await leave(page);

      await expect(sheet).toHaveCount(0);
      await expect(home(page)).toBeVisible();
      await expect(allPetsButton(page)).toBeFocused();
    });
  }

  for (const [how, leave] of [
    ['«No»', (page: Page) => refuseRest(page, MUSGO).click()],
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E05-REQ-19: ${how} goes from the question back to the sheet, and nobody rests`, async ({
      page,
    }) => {
      const sheet = await atAllPets(page, adult(BROTE), adult(MUSGO));
      const sent = movesOf(page);
      await askToRest(page, MUSGO);
      await expect(sheet, 'the question takes its place').toHaveCount(0);
      await expect(refuseRest(page, MUSGO)).toBeFocused();
      await expect(dialog(page).getByRole('button')).toHaveCount(2);

      await leave(page);

      await expect(question(page, MUSGO)).toHaveCount(0);
      await expect(sheet).toBeVisible();
      await expect(sendButton(page, MUSGO)).toBeFocused();
      expect(sent).toEqual([]);
      // One step back for each one that was opened.
      await page.goBack();
      await expect(sheet).toHaveCount(0);
      await expect(home(page)).toBeVisible();
      expect(stored(MUSGO)).toMatchObject({ resting: 0, version: 1 });
    });
  }

  test('E05-REQ-19: the back of the browser from the question adds no entry to its history', async ({
    page,
  }) => {
    await atAllPets(page, adult(BROTE), adult(MUSGO));
    await askToRest(page, MUSGO);
    // Chrome skips on the way back an entry that a page added without a touch: the next back would
    // leave the app, and Playwright cannot show it.
    await page.evaluate(() => {
      const add = history.pushState.bind(history);
      history.pushState = (...entry) => {
        document.documentElement.dataset.added = 'yes';
        add(...entry);
      };
    });

    await page.goBack();
    await expect(allPets(page)).toBeVisible();
    await page.goBack();
    await expect(dialog(page)).toHaveCount(0);

    await expect(home(page)).toBeVisible();
    await expect(page.locator('html')).not.toHaveAttribute('data-added');
    // And the way in is still there.
    await openAllPets(page);
    await askToRest(page, MUSGO);
  });

  test('E05-REQ-19: forward, after back has closed the question, leaves the sheet as it is', async ({
    page,
  }) => {
    const sheet = await atAllPets(page, adult(BROTE), adult(MUSGO));
    await askToRest(page, MUSGO);
    await page.goBack();
    await expect(sheet).toBeVisible();

    await page.goForward();
    await page.waitForTimeout(300);

    await expect(sheet).toBeVisible();
    await expect(dialog(page)).toHaveCount(1);
    await page.goBack();
    await expect(dialog(page)).toHaveCount(0);
    await expect(home(page)).toBeVisible();
  });

  test('E05-REQ-19: the question has its text and its warning, and «No» is the main button', async ({
    page,
  }) => {
    await atAllPets(page, adult(BROTE), adult(MUSGO));

    await askToRest(page, MUSGO);

    const asked = question(page, MUSGO);
    for (const text of [`¿${MUSGO} se va a descansar?`, LABELS.restWarning]) {
      await expect(asked.getByText(text, { exact: true })).toBeVisible();
    }
    const paint = (target: Locator) =>
      target.evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(await paint(refuseRest(page, MUSGO))).not.toBe(await paint(confirmRest(page, MUSGO)));
  });

  test('E05-REQ-18 (D-E05-45): a message of the page waits while it is open', async ({ page }) => {
    await page.clock.install();
    await atCasa(page, adult(BROTE), adult(MUSGO));
    await stopTheClock(page);
    await winNext(page, CARE, FOOD);
    await careKey(page, 'clean').click();
    await untilSaid(page, wonText(FOOD));

    await allPetsButton(page).click();
    await untilThere(page, allPets(page));
    await page.clock.runFor(5000);
    await expect(page.getByText(wonText(FOOD))).toHaveCount(0);
    await closeAllPets(page).click();

    await untilSaid(page, wonText(FOOD));
  });
});

test.describe('what the page was saying when «Todos» opens', () => {
  test('E05-REQ-18 (D-E04-36): a plain result waits behind it too, and is said when it closes', async ({
    page,
  }) => {
    // With less motion Casa says «Está limpio».
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await atCasa(page, adult(BROTE), adult(MUSGO));
    await careKey(page, 'clean').click();
    await expect(said(page, LABELS.results.clean)).toBeVisible();

    await openAllPets(page);
    await expect(page.getByText(LABELS.results.clean)).toHaveCount(0);
    await askToRest(page, BROTE);
    await refuseRest(page, BROTE).click();
    await expect(page.getByText(LABELS.results.clean)).toHaveCount(0);
    await closeAllPets(page).click();

    await expect(said(page, LABELS.results.clean)).toBeVisible();
    await expect(announced(page, LABELS.results.clean)).toBeAttached();
  });

  test('E05-REQ-20: what was said of one that then goes to rest is not said of the next one', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await atCasa(page, adult(BROTE), adult(MUSGO));
    await careKey(page, 'clean').click();
    await expect(said(page, LABELS.results.clean)).toBeVisible();
    await openAllPets(page);

    await sendToRest(page, BROTE);
    await expectSaidInside(page, LABELS.nowResting(BROTE));
    await closeAllPets(page).click();

    await expect(shown(page, alt(MUSGO))).toBeVisible();
    await page.waitForTimeout(300);
    await expect(page.getByText(LABELS.results.clean)).toHaveCount(0);
  });

  test('E05-REQ-18: a «Reintentar» on offer waits behind it and still works', async ({ page }) => {
    await atCasa(page, adult(BROTE), adult(MUSGO));
    await failNext(page, CARE, null);
    await careKey(page, 'clean').click();
    await expect(retry(page)).toBeVisible();

    const sheet = await openAllPets(page);
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    await closeAllPets(page).click();
    await expect(sheet).toHaveCount(0);

    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await retry(page).click();
    await expectMeters(page, { hygiene: 5 });
  });
});

test.describe('what is said of a rest and of a coming home', () => {
  test('E05-REQ-20: once done, the sheet stays, says it and gives the focus to the way back', async ({
    page,
  }) => {
    await atAllPets(page, adult(BROTE), adult(MUSGO));
    const reads = readsOf(page, LIST);

    await sendToRest(page, MUSGO);

    await expectSaidInside(page, LABELS.nowResting(MUSGO));
    await expect(bringButton(page, MUSGO)).toBeFocused();
    await expect(homeGroup(page, 1)).toBeVisible();
    await expect.poll(() => reads.length, 'the list is read again').toBeGreaterThan(0);
    const before = reads.length;

    await bringButton(page, MUSGO).click();

    await expectSaidInside(page, LABELS.nowAtHome(MUSGO));
    await expect(allPets(page).getByText(LABELS.nowResting(MUSGO))).toHaveCount(0);
    await expect(sendButton(page, MUSGO)).toBeFocused();
    await expect(restingGroup(page)).toHaveCount(0);
    await expect.poll(() => reads.length).toBeGreaterThan(before);
    expect(new Set(reads), 'none renews the session').toEqual(new Set(['auto']));
    // What was said goes with the sheet.
    await closeAllPets(page).click();
    await page.waitForTimeout(300);
    expect(await saidOutside(page, LABELS.nowAtHome(MUSGO))).toBe(0);
  });

  test('E05-REQ-20: the last one that is not an egg looks ready, and the server refuses it', async ({
    page,
  }) => {
    await atAllPets(page, adult(BROTE), egg(1), resting(MUSGO));
    await settled(sendButton(page, BROTE));

    await sendToRest(page, BROTE);

    await expectSaidInside(page, LABELS.oneHasToStay);
    await expect(sendButton(page, BROTE)).toBeFocused();
    await expect(retry(page)).toHaveCount(0);
    expect(stored(BROTE)).toMatchObject({ resting: 0, version: 1 });
  });

  test('E05-REQ-20: with the house full «A casa» looks ready, and the server refuses it', async ({
    page,
  }) => {
    await atAllPets(page, adult(BROTE), baby(NUBE), egg(1), resting(MUSGO));
    const reads = readsOf(page, LIST);

    await bringButton(page, MUSGO).click();

    await expectSaidInside(page, LABELS.homeFull);
    await expect(bringButton(page, MUSGO)).toBeFocused();
    await expect(retry(page)).toHaveCount(0);
    await expect.poll(() => reads.length).toBeGreaterThan(0);
    expect(stored(MUSGO)).toMatchObject({ resting: 1, version: 1 });
  });

  test('E05-REQ-20: one that another device sent to rest: «Está descansando», and its row moves', async ({
    page,
  }) => {
    await atAllPets(page, adult(BROTE), adult(MUSGO), adult(NUBE));
    restElsewhere(MUSGO);

    await sendToRest(page, MUSGO);

    await expectSaidInside(page, LABELS.isResting);
    await expect(bringButton(page, MUSGO)).toBeVisible();
    // Its button has gone.
    await expect(closeAllPets(page)).toBeFocused();
  });

  test('E05-REQ-20: one that another device brought home: «Ya está en casa», and its row moves', async ({
    page,
  }) => {
    await atAllPets(page, adult(BROTE), resting(MUSGO));
    comeHomeElsewhere(MUSGO);

    await bringButton(page, MUSGO).click();

    await expectSaidInside(page, LABELS.alreadyAtHome);
    await expect(sendButton(page, MUSGO)).toBeVisible();
    await expect(closeAllPets(page)).toBeFocused();
  });

  /** What the server cannot be made to say, or that is the same whoever says it. */
  const OUTCOMES = [
    ['`not_adult`', refusal('not_adult'), LABELS.onlyAdultsRest, 'the button'],
    [
      'a reason that this web does not know',
      refusal('from_the_future'),
      LABELS.hasChanged,
      'the button',
    ],
    ['`not_found`', failure(404, 'not_found'), LABELS.hasChanged, '«Cerrar»'],
  ] as const;
  for (const [what, answer, text, focus] of OUTCOMES) {
    test(`E05-REQ-20: ${what}: «${text}» inside, without «Reintentar»`, async ({ page }) => {
      await atAllPets(page, adult(BROTE), adult(MUSGO));
      const reads = readsOf(page, LIST);
      await failNext(page, REST, answer);

      await sendToRest(page, MUSGO);

      await expectSaidInside(page, text);
      await expect(retry(page)).toHaveCount(0);
      const target = focus === '«Cerrar»' ? closeAllPets(page) : sendButton(page, MUSGO);
      await expect(target).toBeFocused();
      expect(reads.length, 'the list is read again').toBeGreaterThan(0);
    });
  }

  test('D-E05-21: at the limit of the day both say so, and nothing changes', async ({ page }) => {
    await atAllPets(page, adult(BROTE), adult(MUSGO), resting(NUBE));
    reachDailyLimit(NOA);

    await sendToRest(page, MUSGO);
    await expectSaidInside(page, LABELS.dailyLimit);
    await expect(sendButton(page, MUSGO)).toBeFocused();
    await bringButton(page, NUBE).click();

    await expect(bringButton(page, NUBE)).toBeFocused();
    await expectSaidInside(page, LABELS.dailyLimit);
    await expect(retry(page)).toHaveCount(0);
    expect(stored(MUSGO)).toMatchObject({ resting: 0, version: 1 });
    expect(stored(NUBE)).toMatchObject({ resting: 1, version: 1 });
  });

  test('E05-REQ-20: a session that is over asks for the PIN, and nobody rests', async ({
    page,
  }) => {
    await atAllPets(page, adult(BROTE), adult(MUSGO));
    closeSessionsOf(NOA);

    await sendToRest(page, MUSGO);

    await expect(page.getByText(LABELS.writePin).first()).toBeVisible();
    await expect(dialog(page)).toHaveCount(0);
    expect(stored(MUSGO)).toMatchObject({ resting: 0, version: 1 });
  });

  test('E05-REQ-20: if the one of Casa goes to rest, Casa shows the first at home; coming back does not choose it', async ({
    page,
  }) => {
    await atCasa(page, adult(BROTE), adult(MUSGO));
    await choose(page, alt(MUSGO));
    await openAllPets(page);

    await sendToRest(page, MUSGO);
    await expectSaidInside(page, LABELS.nowResting(MUSGO));
    await bringButton(page, MUSGO).click();
    await expectSaidInside(page, LABELS.nowAtHome(MUSGO));
    await closeAllPets(page).click();

    await expect(shown(page, alt(BROTE))).toBeVisible();
    await expectPressed(page, alt(BROTE));
  });
});

test.describe('coming home never changes the one on the screen', () => {
  for (const [how, bring] of [
    [
      'from «Todos»',
      async (page: Page) => {
        await openAllPets(page);
        await bringButton(page, BROTE).click();
        await expectSaidInside(page, LABELS.nowAtHome(BROTE));
        await closeAllPets(page).click();
      },
    ],
    [
      'from another device',
      async (page: Page) => {
        comeHomeElsewhere(BROTE);
        await comeBackToTheApp(page);
      },
    ],
  ] as const) {
    for (const chosen of [false, true]) {
      test(`E05-REQ-17: an older one that comes home ${how}, with the one shown ${chosen ? '' : 'not '}chosen`, async ({
        page,
      }) => {
        await atCasa(page, resting(BROTE), adult(MUSGO), adult(NUBE));
        const mine = chosen ? NUBE : MUSGO;
        if (chosen) await choose(page, alt(NUBE));
        await expectPressed(page, alt(mine));

        await bring(page);

        await expect(thumbnails(page)).toHaveCount(3);
        expect(await namesInStrip(page)).toEqual([alt(BROTE), alt(MUSGO), alt(NUBE)]);
        await expect(shown(page, alt(mine))).toBeVisible();
        await expectPressed(page, alt(mine));
        // Mochila is with the same one, and a reload goes back to the first.
        await openBackpack(page);
        await openSheet(page, FOOD, 2);
        await askToUse(page, FOOD, mine);
        await page.reload();
        await expectPressed(page, alt(BROTE));
      });
    }
  }
});

/** The two commands, each with what it says once it is done. */
const MOVES = [
  {
    name: 'A descansar',
    path: REST,
    pets: [adult(BROTE), adult(MUSGO)],
    start: (page: Page) => sendToRest(page, MUSGO),
    done: LABELS.nowResting(MUSGO),
    left: 1,
  },
  {
    name: 'A casa',
    path: COME_HOME,
    pets: [adult(BROTE), resting(MUSGO)],
    start: (page: Page) => bringButton(page, MUSGO).click(),
    done: LABELS.nowAtHome(MUSGO),
    left: 0,
  },
] as const;

/** The answers after which the same command can be sent again. */
const FAILURES = [
  ['the network fails', null],
  ['the server answers conflict', failure(409, 'conflict')],
  ['the server answers internal', failure(500, 'internal')],
] as const;

test.describe('when the answer is slow or does not come', () => {
  for (const { name, path, pets, start, done, left } of MOVES) {
    for (const [how, answer] of FAILURES) {
      test(`E05-REQ-20: «${name}», when ${how}: «Reintentar» inside sends the same command`, async ({
        page,
      }) => {
        await atAllPets(page, ...pets);
        const sent = movesOf(page);
        await failNext(page, path, answer);

        await start(page);

        await expectSaidInside(page, LABELS.actionFailed);
        const again = button(allPets(page), LABELS.retry);
        await expect(again).toBeFocused();
        await expectInSight(again);
        expect(stored(MUSGO).version).toBe(1);
        await again.click();

        await expectSaidInside(page, done);
        await expect(retry(page)).toHaveCount(0);
        expect(sent).toHaveLength(2);
        expect(sent[1]).toEqual(sent[0]);
        expect(stored(MUSGO)).toMatchObject({ resting: left, version: 2 });
      });
    }

    test(`E05-REQ-20: «${name}», with a lost answer: «Reintentar» does it once`, async ({
      page,
    }) => {
      await atAllPets(page, ...pets);
      await loseAnswer(page, path);
      await start(page);
      await expectSaidInside(page, LABELS.actionFailed);
      // The list has been read again, and says that it was done.
      const other = left ? bringButton(page, MUSGO) : sendButton(page, MUSGO);
      await expect(other).toBeVisible();

      await button(allPets(page), LABELS.retry).click();

      await expectSaidInside(page, done);
      expect(stored(MUSGO)).toMatchObject({ resting: left, version: 2 });
    });

    test(`E05-REQ-20: «${name}», without an answer for 10 s, offers «Reintentar»`, async ({
      page,
    }) => {
      await page.clock.install();
      await atAllPets(page, ...pets);
      const sent = movesOf(page);
      await page.route(`**${path}`, () => {}, { times: 1 });
      await start(page);
      await expect.poll(() => sent.length).toBe(1);

      await page.clock.runFor(10_500);

      await expectSaidInside(page, LABELS.actionFailed);
      await button(allPets(page), LABELS.retry).click();
      await expectSaidInside(page, done);
      expect(sent[1]).toEqual(sent[0]);
    });
  }

  test('E05-REQ-19: until the answer «A descansar» is sunken and «No» disabled, and nothing closes it', async ({
    page,
  }) => {
    await atAllPets(page, adult(BROTE), adult(MUSGO));
    const sent = movesOf(page);
    const held = await holdOne(page, REST);
    await sendToRest(page, MUSGO);
    await held.reached;

    const waiting = async () => {
      await expect(question(page, MUSGO)).toBeVisible();
      await expect(confirmRest(page, MUSGO)).toHaveCSS('box-shadow', 'none');
      await expectDisabledStyle(refuseRest(page, MUSGO));
    };
    await waiting();
    await touch(confirmRest(page, MUSGO));
    await touch(refuseRest(page, MUSGO));
    // The browser closes by force a dialog that has kept itself open once.
    for (let times = 0; times < 3; times += 1) await page.keyboard.press('Escape');
    await waiting();
    await page.goBack();
    await waiting();
    held.release();

    await expectSaidInside(page, LABELS.nowResting(MUSGO));
    expect(sent).toHaveLength(1);
    await page.goBack();
    await expect(dialog(page)).toHaveCount(0);
    await expect(home(page), 'no step is left behind').toBeVisible();
  });

  test('E05-REQ-20: until the answer «A casa» is sunken and the other rows disabled', async ({
    page,
  }) => {
    await atAllPets(page, adult(BROTE), adult(NUBE), resting(MUSGO), resting('Copo'));
    const sent = movesOf(page);
    const held = await holdOne(page, COME_HOME);
    await bringButton(page, MUSGO).click();
    await held.reached;

    await expect(bringButton(page, MUSGO)).toHaveCSS('box-shadow', 'none');
    for (const other of [
      sendButton(page, BROTE),
      sendButton(page, NUBE),
      bringButton(page, 'Copo'),
    ]) {
      await expectDisabledStyle(other);
      await touch(other);
    }
    await touch(bringButton(page, MUSGO));
    await expect(dialog(page)).toHaveCount(1);
    held.release();

    await expectSaidInside(page, LABELS.nowAtHome(MUSGO));
    expect(sent).toHaveLength(1);
    await settled(sendButton(page, BROTE));
  });

  test('E05-REQ-20: while «A casa» waits nothing closes the sheet, until it gives up at 10 s', async ({
    page,
  }) => {
    await page.clock.install();
    const sheet = await atAllPets(page, adult(BROTE), resting(MUSGO));
    const sent = movesOf(page);
    await page.route(`**${COME_HOME}`, () => {}, { times: 1 });
    await bringButton(page, MUSGO).click();
    await expect.poll(() => sent.length).toBe(1);

    await expectDisabledStyle(closeAllPets(page));
    await touch(closeAllPets(page));
    for (let times = 0; times < 3; times += 1) await page.keyboard.press('Escape');
    await page.goBack();
    await page.waitForTimeout(300);
    await expect(sheet).toBeVisible();
    await expect(retry(page)).toHaveCount(0);

    await page.clock.runFor(10_500);

    await expectSaidInside(page, LABELS.actionFailed);
    await settled(closeAllPets(page));
    await page.goBack();
    await expect(sheet).toHaveCount(0);
    await expect(home(page), 'the first back had left the history as it was').toBeVisible();
  });

  test('E05-REQ-20: without a connection the strip and «Todos» work, and nobody can be moved', async ({
    page,
  }) => {
    await atCasa(page, adult(BROTE), adult(MUSGO), egg(1), resting(NUBE));
    const sent = movesOf(page);
    await page.context().setOffline(true);
    await expectOfflineBand(page);

    await choose(page, alt(MUSGO));
    await openAllPets(page);
    for (const one of [
      sendButton(page, BROTE),
      sendButton(page, LABELS.egg),
      bringButton(page, NUBE),
    ]) {
      await expectDisabledStyle(one);
      await touch(one);
    }

    await expect(dialog(page)).toHaveCount(1);
    await expect(allPets(page).getByText(LABELS.onlyAdultsRest)).toHaveCount(0);
    await closeAllPets(page).click();
    await expect(dialog(page)).toHaveCount(0);
    await page.context().setOffline(false);
    await page.waitForTimeout(300);
    expect(sent, 'nothing waits in a queue').toEqual([]);
  });
});

test.describe('touches that come twice', () => {
  test('E05-REQ-18 (D-E05-31): two quick touches where «Todos» opens send nothing: 400 ms', async ({
    page,
  }) => {
    await page.clock.install();
    await atCasa(page, adult(BROTE), resting(MUSGO));
    const sent = movesOf(page);
    await stopTheClock(page);

    await allPetsButton(page).dblclick();
    await untilThere(page, allPets(page));
    const early = async () => {
      await touch(bringButton(page, MUSGO));
      await bringButton(page, MUSGO).focus();
      await page.keyboard.press('Enter');
      await expect(allPets(page)).toBeVisible();
    };
    await early();
    await page.clock.runFor(200);
    await early();
    expect(sent).toEqual([]);

    await page.clock.runFor(400);
    await bringButton(page, MUSGO).click();

    await expect.poll(() => sent.length).toBe(1);
  });

  test('E05-REQ-18 (D-E05-31): «Cerrar» works from the start', async ({ page }) => {
    await page.clock.install();
    await atCasa(page, adult(BROTE), resting(MUSGO));
    await stopTheClock(page);
    await allPetsButton(page).click();
    await untilThere(page, allPets(page));

    await closeAllPets(page).click();

    await expect(dialog(page)).toHaveCount(0);
  });

  test('E05-REQ-19 (D-E05-69): a double touch on «A descansar» sends nobody to rest: the question waits 400 ms', async ({
    page,
  }) => {
    await page.clock.install();
    // At this size «A descansar» of the question is over that of the second row.
    await page.setViewportSize({ width: 360, height: 740 });
    await atAllPets(
      page,
      adult(BROTE),
      adult(MUSGO),
      adult(NUBE),
      resting('Copo'),
      resting('Lino'),
    );
    const sent = movesOf(page);
    await stopped(sendButton(page, MUSGO));
    await stopTheClock(page);
    const { x, y, height } = await boxOf(sendButton(page, MUSGO));
    const again = () => page.mouse.click(x + 10, y + height / 2);

    await again();
    await untilThere(page, question(page, MUSGO));
    const target = await boxOf(confirmRest(page, MUSGO));
    expect(x + 10, 'control: it opens under the finger').toBeGreaterThan(target.x);
    expect(x + 10).toBeLessThan(target.x + target.width);
    expect(y + height / 2).toBeGreaterThan(target.y);
    expect(y + height / 2).toBeLessThan(target.y + target.height);
    const paint = await paintOf(confirmRest(page, MUSGO));
    await again();
    await page.clock.runFor(200);
    await again();
    expect(sent, 'the second touch sends nothing').toEqual([]);
    await touch(refuseRest(page, MUSGO));
    await page.clock.runFor(100);
    await expect(question(page, MUSGO), 'neither does «No»').toBeVisible();
    expect(await paintOf(confirmRest(page, MUSGO)), 'it looks as always').toBe(paint);
    expect(sent).toEqual([]);

    await page.clock.runFor(200);
    await again();

    await expect.poll(() => sent.length).toBe(1);
  });

  test('E05-REQ-19 (D-E05-69): the keyboard is not held by the question', async ({ page }) => {
    await page.clock.install();
    await atAllPets(page, adult(BROTE), adult(MUSGO));
    const sent = movesOf(page);
    await stopTheClock(page);
    const ask = async () => {
      await sendButton(page, MUSGO).focus();
      await page.keyboard.press('Enter');
      await untilThere(page, question(page, MUSGO));
    };

    await ask();
    await expect(refuseRest(page, MUSGO)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(question(page, MUSGO)).toHaveCount(0);

    await ask();
    await confirmRest(page, MUSGO).focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => sent.length).toBe(1);
  });

  for (const [what, pets, start, target] of [
    [
      'the «A descansar» of the question',
      [adult(BROTE), adult(MUSGO)],
      (page: Page) => askToRest(page, MUSGO),
      (page: Page) => confirmRest(page, MUSGO),
    ],
    [
      '«A casa»',
      [adult(BROTE), resting(MUSGO)],
      async () => {},
      (page: Page) => bringButton(page, MUSGO),
    ],
  ] as const) {
    test(`E05-REQ-20: two touches on ${what} send one command`, async ({ page }) => {
      await atAllPets(page, ...pets);
      const sent = movesOf(page);
      await start(page);
      await settled(target(page));

      // Both before the page can paint.
      await target(page).evaluate((element: HTMLElement) => {
        element.click();
        element.click();
      });

      await expect.poll(() => stored(MUSGO).version).toBe(2);
      await page.waitForTimeout(300);
      expect(sent).toHaveLength(1);
      expect(stored(MUSGO).version).toBe(2);
    });
  }
});

test.describe('the one on the screen, sent to rest from another device', () => {
  const RESTS = alt(MUSGO, 'está descansando');

  async function restsOnTheScreen(page: Page, seed: PetSeed = {}) {
    await atCasa(page, adult(BROTE), adult(MUSGO, seed));
    await thumbnails(page).nth(1).click();
    await expect(headerName(page, MUSGO)).toBeVisible();
    restElsewhere(MUSGO);
    await comeBackToTheApp(page);
    await expect(shown(page, RESTS)).toBeVisible();
  }

  test('E05-REQ-20: stays, with the resting badge, its meters and its keys, which say «Está descansando»', async ({
    page,
  }) => {
    await restsOnTheScreen(page);
    const sent = commands(page);

    expect(await namesInStrip(page)).toEqual([alt(BROTE)]);
    await expectPressed(page, null);
    await expectRestingBadge(scene(page).locator('.badge svg'));
    await expectMeters(page, { food: 3, hygiene: 3, happiness: 3, energy: 3 });
    for (const key of KEYS) {
      await expect(careKey(page, key)).toHaveAttribute('aria-disabled', 'true');
      await touch(careKey(page, key));
      await expect(said(page, LABELS.isResting)).toBeVisible();
      await expect(announced(page, LABELS.isResting)).toBeAttached();
    }
    await expect(dialog(page)).toHaveCount(0);
    expect(sent).toEqual([]);
    // No screen of E05 renames one that rests.
    await expect(headerName(page, MUSGO)).toHaveCount(0);
    await expect(page.getByText(MUSGO, { exact: true }).first()).toBeVisible();
  });

  test('E05-REQ-20: also when nobody had been chosen', async ({ page }) => {
    await atCasa(page, adult(MUSGO), adult(BROTE));
    await expectPressed(page, alt(MUSGO));
    restElsewhere(MUSGO);

    await comeBackToTheApp(page);

    await expect(shown(page, RESTS)).toBeVisible();
    await expectPressed(page, null);
    expect(await namesInStrip(page)).toEqual([alt(BROTE)]);
  });

  test('E05-REQ-20: also after this device had tried to and had been refused', async ({ page }) => {
    await atAllPets(page, adult(MUSGO), adult(BROTE));
    await failNext(page, REST, refusal('not_adult'));
    await sendToRest(page, MUSGO);
    await expectSaidInside(page, LABELS.onlyAdultsRest);
    await closeAllPets(page).click();
    restElsewhere(MUSGO);

    await comeBackToTheApp(page);

    await expect(shown(page, RESTS)).toBeVisible();
    await expectPressed(page, null);
  });

  for (const [state, { seed, words }] of Object.entries(STATES)) {
    test(`E05-REQ-05, E05-REQ-20: one that rests ${state} keeps its pose and its weather, and nothing moves`, async ({
      page,
    }) => {
      await atCasa(page, adult(BROTE), adult(MUSGO, seed));
      await choose(page, alt(MUSGO, words));
      const look = () =>
        scene(page).evaluate((screen) => ({
          sky: screen.querySelector('[data-scene]')?.getAttribute('data-scene'),
          drawn: [...screen.querySelectorAll('[data-layer], [data-animation]')].map((part) => [
            part.getAttribute('data-layer'),
            part.getAttribute('data-animation'),
          ]),
        }));
      const before = await look();
      expect(before.sky).toBeTruthy();
      expect(before.drawn.length).toBeGreaterThan(0);
      expect(await movingIn(scene(page)), 'control: it moves at home').toBeGreaterThan(0);
      restElsewhere(MUSGO);

      await comeBackToTheApp(page);

      await expect(shown(page, RESTS)).toBeVisible();
      expect(await look()).toEqual(before);
      expect(await movingIn(scene(page))).toBe(0);
    });
  }

  test('E05-REQ-20: what was playing stops when it rests', async ({ page }) => {
    await atCasa(page, adult(BROTE), adult(MUSGO));
    await choose(page, alt(MUSGO));
    const held = await holdOne(page, LIST);
    // The care plays for more than a second, and the news comes in the middle.
    await careKey(page, 'clean').click();
    await expect(scene(page).locator('[data-layer="bubbles"]')).toBeVisible();
    restElsewhere(MUSGO);
    await comeBackToTheApp(page);
    await held.reached;
    held.release();

    await expect(shown(page, RESTS)).toBeVisible();
    await expect(scene(page).locator('[data-layer="bubbles"]')).toHaveCount(0, { timeout: 300 });
    expect(await movingIn(scene(page))).toBe(0);
  });

  test('E05-REQ-06: a growth and a birth refused with `resting` say «Está descansando»', async ({
    page,
  }) => {
    await atCasa(page, baby(BROTE, { growthMinutes: MINUTES_TO_GROW }), egg(5));
    await failNext(page, EVOLVE, refusal('resting'));
    await growButton(page).click();
    await expect(said(page, LABELS.isResting)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);

    await choose(page, LABELS.eggAlt(5));
    await failNext(page, HATCH, refusal('resting'));
    await hatchAs(page, NUBE);
    await expect(home(page)).toBeVisible();
    await expect(said(page, LABELS.isResting)).toBeVisible();
  });

  test('E05-REQ-20: no key is marked, also if it was sick when it went', async ({ page }) => {
    await restsOnTheScreen(page, STATES.sick.seed);

    expect(await markedKeys(page)).toEqual([]);
    expect(await thickKeys(page)).toEqual([]);
    // Nor by the meter that it would raise.
    await raiseButton(page, 'food').click();
    await page.waitForTimeout(100);
    expect(await markedKeys(page)).toEqual([]);
    expect(await thickKeys(page)).toEqual([]);
    await expectRestingBadge(scene(page).locator('.badge svg'));
  });

  test('E05-REQ-20 (PINNED): touching its drawing plays nothing', async ({ page }) => {
    await restsOnTheScreen(page);
    const seen = await watchScene(page);

    await shown(page, RESTS).click({ force: true });
    await page.waitForTimeout(700);

    expect(await seen()).toHaveLength(1);
  });

  test('E05-REQ-17, E05-REQ-20: once another is chosen it is only in «Todos»', async ({ page }) => {
    await restsOnTheScreen(page);

    await choose(page, alt(BROTE));

    await expect(shown(page, RESTS)).toHaveCount(0);
    await openAllPets(page);
    await expect(bringButton(page, MUSGO)).toBeVisible();
  });

  test('E05-REQ-20 (D-E05-46): in Mochila the sheet of an item says it, and nothing is sent', async ({
    page,
  }) => {
    await restsOnTheScreen(page);
    const sent = commands(page);
    await openBackpack(page);
    await openSheet(page, FOOD, 2);

    await useButton(page, FOOD).click();

    await expect(itemSheet(page, FOOD).getByText(LABELS.isResting).first()).toBeVisible();
    await expect(dialog(page)).toHaveCount(1);
    expect(sent).toEqual([]);
  });
});

test.describe('layout', () => {
  for (const [what, pets] of [
    [
      'three at home and one that rests',
      [adult(BROTE), adult(MUSGO), adult(NUBE), resting('Copo')],
    ],
    ['one at home and one that rests', [adult(BROTE), resting(MUSGO)]],
    ['a sad one and an egg', [adult(BROTE, STATES.sad.seed), egg(3)]],
  ] as const) {
    test(`E05-REQ-16: at 360×740 with ${what} nothing scrolls, and every meter and key is whole over the bar`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await atCasa(page, ...pets);

      expect(await pageHeight(page)).toBe(740);
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
      const keys = KEYS.map((key) => careKey(page, key));
      for (const key of keys) await expectInSight(key);
      const meters = await page.getByRole('meter').all();
      expect(meters).toHaveLength(4);
      for (const one of meters) await expect(one).toBeInViewport({ ratio: 1 });
      await expectApart(tabBar(page), [...keys, ...meters]);

      const [frame, header, list, all, pet] = [
        await boxOf(page.locator('.device-frame')),
        await boxOf(headerName(page, BROTE)),
        await boxOf(strip(page)),
        await boxOf(allPetsButton(page)),
        await boxOf(scene(page)),
      ];
      // Between the header and the screen of the pet, inside the frame.
      for (const part of [list, all]) {
        expect(part.y).toBeGreaterThanOrEqual(header.y + header.height);
        expect(part.y + part.height).toBeLessThanOrEqual(pet.y);
        expect(part.x).toBeGreaterThanOrEqual(frame.x);
        expect(part.x + part.width).toBeLessThanOrEqual(frame.x + frame.width);
      }
      // 192 px of scene and its border: the scene keeps its scale.
      expect(Math.round(pet.height)).toBe(200);
      expect((await measure(page)).scene).toMatchObject({ width: 192, height: 192 });
      for (const one of await thumbnails(page).all()) {
        const { width, height } = await boxOf(one);
        expect(width).toBeGreaterThanOrEqual(76);
        expect(Math.round(height)).toBe(96);
      }
      expect(Math.min(all.width, all.height)).toBeGreaterThanOrEqual(48);
      await expectInSight(allPetsButton(page));
      await expectRoom(page);
    });
  }

  for (const [what, seed] of [
    ['one adult', adult(BROTE)],
    ['one egg', egg(2)],
    ['none', null],
  ] as const) {
    test(`E05-REQ-16 (D-E05-27): with ${what} Casa is as before: no strip, no «Todos», a square screen`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      if (seed) givePet(NOA, seed);
      await enter(page);
      await expect(scene(page)).toBeVisible();

      await expect(strip(page)).toHaveCount(0);
      await expect(allPetsButton(page)).toHaveCount(0);
      const { width, height } = await boxOf(scene(page));
      expect(Math.round(height)).toBe(Math.round(width));
      expect(await pageHeight(page)).toBe(740);
    });
  }

  const SIZES = [
    [360, 740, true],
    [320, 480, false],
    [320, 480, true],
  ] as const;
  for (const [width, height, doubled] of SIZES) {
    const where = `at ${width}×${height}${doubled ? ' with text at 200 %' : ''}`;

    test(`E05-REQ-16: ${where} the strip scrolls inside, with «Todos» in view and no name cut`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      if (doubled) await doubleTextSize(page);
      const [TWO_WORDS, LAST] = ['Mi Musgo', NUBE];
      await atCasa(page, adult(WIDE_NAME), adult(TWO_WORDS), adult(LAST), resting('Copo'));

      await bringIntoView(allPetsButton(page));
      await expectInSight(allPetsButton(page));
      const at = (await boxOf(allPetsButton(page))).x;
      for (const text of [WIDE_NAME, TWO_WORDS, LAST]) {
        const one = thumbnail(page, alt(text));
        await bringIntoView(one);
        // With text at 200 % one alone may be wider than what the strip has in view: then each of
        // its two sides can be brought there.
        if (doubled) {
          for (const inline of ['start', 'end'] as const) {
            await one.evaluate(
              (element, side) =>
                element.scrollIntoView({ block: 'center', inline: side, behavior: 'instant' }),
              inline,
            );
            const [room, its] = [await boxOf(strip(page)), await boxOf(one)];
            if (inline === 'start') expect(its.x).toBeGreaterThanOrEqual(room.x - 1);
            else expect(its.x + its.width).toBeLessThanOrEqual(room.x + room.width + 1);
          }
        } else {
          await expect(one).toBeInViewport({ ratio: 0.99 });
        }
        await expect(one.getByText(text, { exact: true })).toBeVisible();
        expect((await boxOf(allPetsButton(page))).x, '«Todos» does not move').toBeCloseTo(at, 0);
        expect(await page.evaluate(() => window.scrollX)).toBe(0);
      }
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
      await expectRoom(page);

      // The pressed one is in view on opening Casa.
      await choose(page, alt(LAST));
      await openBackpack(page);
      await homeTab(page).click();
      await expectPressed(page, alt(LAST));
      const [all, last] = [
        await boxOf(allPetsButton(page)),
        await boxOf(thumbnail(page, alt(LAST))),
      ];
      expect(last.x).toBeGreaterThanOrEqual(0);
      expect(last.x + last.width, 'before «Todos»').toBeLessThanOrEqual(all.x + 1);
    });

    test(`E05-REQ-18, E05-REQ-19: ${where} every row of the sheet, what it says and the question can be read and touched`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      if (doubled) await doubleTextSize(page);
      const sheet = await atAllPets(
        page,
        adult(BROTE),
        adult(WIDE_NAME),
        egg(1),
        resting(NUBE),
        resting('Copo'),
      );
      expect(await sheet.evaluate((one) => one.scrollWidth - one.clientWidth)).toBe(0);
      for (const [name, its] of [
        [BROTE, sendButton(page, BROTE)],
        [WIDE_NAME, sendButton(page, WIDE_NAME)],
        [LABELS.egg, sendButton(page, LABELS.egg)],
        [NUBE, bringButton(page, NUBE)],
        ['Copo', bringButton(page, 'Copo')],
      ] as const) {
        await bringIntoView(its);
        await expectInSight(its);
        const box = await boxOf(its);
        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(48);
        const text = sheet.getByRole('listitem').getByText(name, { exact: true });
        await bringIntoView(text);
        await expectUncut(text);
      }

      // Said from the last row, with the house full, it comes into view by itself.
      await bringButton(page, 'Copo').click();
      await expectSaidInside(page, LABELS.homeFull);
      await expectInSight(sheet.getByText(LABELS.homeFull).first());

      await askToRest(page, WIDE_NAME);
      const asked = question(page, WIDE_NAME);
      for (const text of [LABELS.restQuestion(WIDE_NAME), LABELS.restWarning]) {
        const line = asked.getByText(text, { exact: true });
        await bringIntoView(line);
        await expectUncut(line);
      }
      for (const one of [confirmRest(page, WIDE_NAME), refuseRest(page, WIDE_NAME)]) {
        await bringIntoView(one);
        await expectInSight(one);
      }
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
    });
  }

  /** Which rows are first and last in their group, and one in the middle. */
  const ROWS = [
    ['the first at home', BROTE, sendToRest, REST],
    ['the last at home', NUBE, sendToRest, REST],
    ['the first that rests', 'Copo', bringRow, COME_HOME],
    ['the last that rests', 'Pipa', bringRow, COME_HOME],
  ] as const;
  function bringRow(page: Page, name: string) {
    return bringButton(page, name).click();
  }

  for (const [width, height, doubled] of SIZES) {
    const where = `at ${width}×${height}${doubled ? ' with text at 200 %' : ''}`;
    // There the title, the message and its button take the whole sheet, which then scrolls.
    const tiny = height === 480 && doubled;

    for (const [which, name, start, path] of ROWS) {
      test(`E05-REQ-20 (D-E05-45): ${where} what is said of ${which} hides neither its row nor a heading`, {
        tag: '@desktop',
      }, async ({ page }) => {
        await page.setViewportSize({ width, height });
        if (doubled) await doubleTextSize(page);
        const sheet = await atAllPets(
          page,
          adult(BROTE),
          adult(MUSGO),
          adult(NUBE),
          resting('Copo'),
          resting('Lino'),
          resting('Pipa'),
        );
        const row = sheet.getByRole('listitem').filter({ hasText: name });

        const expectSeen = async (text: string, ...others: Locator[]) => {
          await expectSaidInside(page, text);
          const message = sheet.getByText(text).first();
          for (const one of [message, ...others]) await expectInSight(one);
          if (tiny) {
            await bringIntoView(row);
            await expectUncut(row.getByText(name, { exact: true }));
            return;
          }
          await expectInSight(row);
          const { y: end } = await boxOf(message);
          expect((await boxOf(row)).y + (await boxOf(row)).height).toBeLessThanOrEqual(end);
          for (const heading of await sheet.getByRole('heading', { level: 3 }).all()) {
            const cut = await heading.evaluate((title) => {
              const { top, bottom } = title.getBoundingClientRect();
              const list = title.closest('.sheet-body')?.getBoundingClientRect();
              return !!list && top < list.bottom && bottom > list.bottom;
            });
            expect(cut, 'no heading is half behind the message').toBe(false);
          }
        };

        await failNext(page, path, null);
        await start(page, name);
        await expectSeen(LABELS.actionFailed, retry(page));
        await failNext(page, path, refusal('from_the_future'));
        await retry(page).click();
        await expectSeen(LABELS.hasChanged);
      });
    }
  }

  test('E05-REQ-20 (D-E05-45): the message leaves whole a heading that would end behind it', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    const sheet = await atAllPets(page, adult(BROTE), adult(MUSGO), resting(NUBE), resting('Copo'));
    const heading = sheet.getByRole('heading', { name: LABELS.resting, exact: true });
    await failNext(page, REST, refusal('last_at_home'));

    await sendToRest(page, BROTE);

    await expectSaidInside(page, LABELS.oneHasToStay);
    await expectInSight(sheet.getByRole('listitem').filter({ hasText: BROTE }));
    await expect(heading).toBeInViewport({ ratio: 1 });
  });

  test('E05-REQ-78: at 320×480 with text at 200 % the same reason comes into view each time', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    await doubleTextSize(page);
    const sheet = await atAllPets(page, egg(1), adult(BROTE));

    for (const time of ['the first', 'the second']) {
      await sheet.evaluate((dialog) => dialog.scrollTo(0, 0));
      await bringIntoView(sendButton(page, LABELS.egg));
      await touch(sendButton(page, LABELS.egg));
      await expect(sheet.getByText(LABELS.onlyAdultsRest).first(), `${time} time`).toBeInViewport({
        ratio: 1,
      });
    }
  });

  test('E05-REQ-20 (D-E05-45): in a sheet that does not scroll, the message leaves the row it is about in view', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    const sheet = await atAllPets(page, adult(BROTE), adult(MUSGO), egg(1), resting(NUBE));
    await failNext(page, COME_HOME, null);

    await bringButton(page, NUBE).click();

    await expectSaidInside(page, LABELS.actionFailed);
    await expectInSight(retry(page));
    await expectInSight(sheet.getByRole('listitem').filter({ hasText: NUBE }));
  });

  for (const [width, height] of [
    [360, 740],
    [320, 480],
  ] as const) {
    test(`E05-REQ-20: at ${width}×${height}, from the last of a long list, «Reintentar» comes into view`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const many = Array.from({ length: 9 }, (_, index) => resting(`Copo ${index + 1}`));
      const sheet = await atAllPets(page, adult(BROTE), ...many);
      await failNext(page, COME_HOME, null);

      await bringButton(page, 'Copo 9').click();

      const again = button(sheet, LABELS.retry);
      await expect(again).toBeFocused();
      await expectInSight(again);
      await expect(sheet.getByText(LABELS.actionFailed).first()).toBeInViewport({ ratio: 1 });
      await again.click();
      await expectSaidInside(page, LABELS.nowAtHome('Copo 9'));
    });
  }
});

test.describe('keyboard and colours', () => {
  test('E05-REQ-18, E05-REQ-19, E05-REQ-20: the whole journey with the keyboard', {
    tag: '@desktop',
  }, async ({ page }) => {
    await atCasa(page, adult(BROTE), adult(MUSGO));
    await tabTo(page, meButton(page));
    for (const next of [
      headerName(page, BROTE),
      thumbnail(page, alt(BROTE)),
      thumbnail(page, alt(MUSGO)),
      allPetsButton(page),
    ]) {
      await page.keyboard.press('Tab');
      await expect(next).toBeFocused();
    }
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Space');
    await expectPressed(page, alt(MUSGO));
    await expect(thumbnail(page, alt(MUSGO)), 'choosing keeps the focus').toBeFocused();

    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(closeAllPets(page)).toBeFocused();
    await expectNothingBehind(allPets(page));
    await expectFocusKept(page, allPets(page), 4);

    await tabTo(page, sendButton(page, MUSGO));
    await page.keyboard.press('Enter');
    await expect(refuseRest(page, MUSGO)).toBeFocused();
    await expectNothingBehind(question(page, MUSGO));
    await expectFocusKept(page, question(page, MUSGO), 3);
    await tabTo(page, refuseRest(page, MUSGO));
    await page.keyboard.press('Enter');
    await expect(sendButton(page, MUSGO)).toBeFocused();

    await page.keyboard.press('Space');
    await expect(refuseRest(page, MUSGO)).toBeFocused();
    await tabTo(page, confirmRest(page, MUSGO));
    await page.keyboard.press('Enter');
    await expect(bringButton(page, MUSGO)).toBeFocused();
    await expectSaidInside(page, LABELS.nowResting(MUSGO));

    await settled(bringButton(page, MUSGO));
    await page.keyboard.press('Enter');
    await expect(sendButton(page, MUSGO)).toBeFocused();
    await expectSaidInside(page, LABELS.nowAtHome(MUSGO));

    await page.keyboard.press('Escape');
    await expect(allPetsButton(page)).toBeFocused();
  });

  test('E05-REQ-16: with forced colours the pressed one and the badges are told apart', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await atCasa(
      page,
      adult(BROTE),
      adult(MUSGO),
      adult(NUBE, STATES.sad.seed),
      egg(1),
      resting('Copo'),
    );
    const [one, two] = [thumbnail(page, alt(BROTE)), thumbnail(page, alt(MUSGO))];
    const [pressed, loose] = [await linesOf(one), await linesOf(two)];
    expect(pressed).not.toBe(loose);
    await choose(page, alt(MUSGO));
    expect([await linesOf(one), await linesOf(two)]).toEqual([loose, pressed]);

    const shapes = [];
    for (const name of [alt(NUBE, 'está triste'), LABELS.eggAlt(1)]) {
      const badge = thumbnail(page, name).locator('svg');
      await expect(badge).toBeVisible();
      expect(await badgeBox(badge), 'the badge has a line of its own').not.toBeNull();
      shapes.push(await badge.evaluate((svg) => svg.innerHTML));
    }
    expect(shapes[0]).not.toBe(shapes[1]);
  });
});
