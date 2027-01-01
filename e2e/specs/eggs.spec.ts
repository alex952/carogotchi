/**
 * Story 5.2: a streak of care and a growth give an egg, which waits until its Member brings it home.
 * Screens and the list of tests in `apps/api/test/CONTRACTS-5.2.md`; steps in `support/eggs.ts`; texts
 * in `support/labels.ts`. The 400 ms and the 3 s are counted on a stopped clock, and answers are held
 * to look at what is in between.
 */
import {
  CARE,
  commands,
  failure,
  hatchButton,
  LIST,
  loseAnswer,
  retry,
  said,
} from '../support/adoption';
import {
  alterNext,
  backpack,
  expectApart,
  expectNoBar,
  expectThreeSeconds,
  granted,
  homeTab,
  listenFor,
  newsTab,
  openBackpack,
  openSheet,
  stopTheClock,
  tabBar,
  tabsReady,
  untilSaid,
  watchFor,
  wonText,
} from '../support/backpack';
import { careKey, expectMeters, MIDDLE, markedKeys, raiseButton, scene } from '../support/care';
import { freshClanAdmin } from '../support/clan';
import { dialog } from '../support/clan-admin';
import { useOwnAddress } from '../support/client';
import {
  adult,
  allPets,
  allPetsButton,
  alt,
  baby,
  bringIntoView,
  buttonsOf,
  choose,
  closeAllPets,
  cutHeadings,
  egg,
  expectPressed,
  expectSaidInside,
  homeGroup,
  namesInStrip,
  pageHeight,
  petButton,
  resting,
  sendButton,
  sendToRest,
  shown,
  strip,
  thumbnail,
  touch,
  touchesInVain,
} from '../support/collection';
import {
  addFamily,
  addMembers,
  giveEggs,
  giveItems,
  givePet,
  givePets,
  giveStreak,
  MINUTES_TO_GROW,
  type PetSeed,
  reachDailyLimit,
  removeFamily,
  SPECIES,
} from '../support/database';
import {
  aDayGoesBy,
  CATALOGUE,
  CLAIM,
  claimButton,
  claimByApi,
  claimElsewhere,
  claimsOf,
  eggGone,
  eggRow,
  eitherAll,
  enter,
  FAMILY,
  forgetStreak,
  GIL,
  giftMark,
  lastEgg,
  later,
  myPets,
  NOA,
  newsButton,
  openWaiting,
  PIN,
  petCount,
  prize,
  prizeEgg,
  prizeReady,
  prizeTitle,
  RARE,
  READY_MS,
  seeEgg,
  streakOf,
  VERY_RARE,
  waitingCount,
  waitingGroup,
  waitingRows,
  watchPrize,
} from '../support/eggs';
import { button, home, profile, signOut, tabTo, typePin } from '../support/entry';
import { expectDisabledStyle, expectOfflineBand } from '../support/entry-notices';
import { expectUncut, meButton, openMe, sidewaysScroll } from '../support/families';
import {
  addPet,
  closeButton as closeNaming,
  EVOLVE,
  growButton,
  grownHeading,
  headerName,
  sheet as nameSheet,
  okayButton,
} from '../support/growth-names';
import { LABELS } from '../support/labels';
import { comeBackToTheApp, expectInSight, expectNumericFigures } from '../support/pin-session';
import { sprite } from '../support/scene';
import {
  answerOf,
  expectRoom,
  holdOne,
  placesOfControls,
  watchScene,
} from '../support/scene-states';
import { expect, type Locator, type Page, test } from '../support/test';
import {
  ask as askToUse,
  closeSessionsOf,
  expectFocusKept,
  expectNothingBehind,
  FOOD,
  MEDICINE,
  OTHER_FOOD,
  readsOf,
  SICK,
  TOY,
  untilThere,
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
/** What a new egg is called in Casa. */
const NEW_EGG = LABELS.eggAlt(0);

/** Casa of Noa with those Carogotchis, whose next care is the third day in a row. */
async function aboutToWin(page: Page, ...pets: readonly PetSeed[]) {
  const [first = adult(BROTE), ...others] = pets;
  givePets(NOA, [first, ...others]);
  giveStreak(NOA, 2);
  await enter(page);
}

/** From Casa to the prize of the streak, by «Baño», whose buttons take a touch already. */
async function atPrize(page: Page, ...pets: readonly PetSeed[]) {
  await aboutToWin(page, ...pets);
  await careKey(page, 'clean').click();
  await prizeReady(page, pets.length >= 3 ? myPets : seeEgg);
}

/** Casa of Noa with those Carogotchis and those eggs that wait. Returns the ids of their grants. */
async function withEggs(
  page: Page,
  pets: readonly [PetSeed, ...PetSeed[]],
  eggs: Parameters<typeof giveEggs>[1] = [{}],
) {
  givePets(NOA, pets);
  const ids = giveEggs(NOA, eggs);
  await enter(page);
  await expect(newsButton(page)).toBeVisible();
  return ids as [string, ...string[]];
}

const failNext = (page: Page, path: string, answer: ReturnType<typeof failure> | null) =>
  page.route(`**${path}`, (route) => (answer ? route.fulfill(answer) : route.abort()), {
    times: 1,
  });

const refusal = (reason: string) => failure(409, 'state_changed', { reason });

/** The next command to that path gives those items before its egg, as far as the page can tell. */
const winItemsToo = (page: Page, to: string, ...items: Parameters<typeof granted>[0][]) =>
  alterNext(page, to, (body) => ({
    ...body,
    granted: [...items.map(granted), ...(body.granted as unknown[])],
  }));

/** The sheet or the prize has been there for a moment: what does not ask takes a touch. */
const settled = (target: Locator) => expect(target).not.toHaveAttribute('aria-disabled', 'true');

test('E05-REQ-52, E05-REQ-44: traer a casa el Huevo de otro Miembro por la API responde `not_found`', {
  tag: '@ci',
}, async ({ page }) => {
  givePet(NOA, adult(BROTE));
  givePet(GIL, adult(MUSGO));
  const [grantId] = giveEggs(NOA, [{}]) as [string];
  await enter(page, GIL);
  await expect(allPetsButton(page), 'Gil hears nothing of it').toHaveCount(0);

  expect(await claimByApi(page, grantId)).toEqual({ status: 404, code: 'not_found' });

  expect(eggRow(grantId)).toMatchObject({ status: 'pending', carogotchi_id: null });
  expect([petCount(NOA), petCount(GIL)]).toEqual([1, 1]);
  // Control: it is there for whoever won it.
  await signOut(page);
  await profile(page, NOA).click();
  await typePin(page, PIN);
  await expect(newsButton(page)).toBeVisible();
  expect(await claimByApi(page, grantId)).toEqual({ status: 201 });
});

test.describe('the prize of a streak', () => {
  test('E05-REQ-47: the third day in a row opens it after the animation, and «Ver huevo» shows the egg in Casa', async ({
    page,
  }) => {
    await aboutToWin(page);
    const sent = claimsOf(page);
    const reads = readsOf(page, LIST);
    const answered = answerOf(page, '/care');

    await careKey(page, 'clean').click();
    const { granted: won } = (await (await answered).json()) as {
      granted: { kind: string; grantId: string; speciesId: string; reason: string }[];
    };
    await expect(scene(page).locator('[data-layer="bubbles"]')).toBeVisible();
    await expect(prize(page), 'the animation goes first').toHaveCount(0);

    await prizeReady(page);
    await expect(prizeTitle(page)).toBeVisible();
    await expectNoBar(page);
    expect(won).toMatchObject([{ kind: 'egg', reason: 'streak' }]);
    await expect(prizeEgg(page)).toBeVisible();
    await expect(sprite(prize(page))).toHaveAttribute('data-species', String(won[0]?.speciesId));
    await expect(sprite(prize(page))).toHaveAttribute('data-stage', 'egg');
    await expect(sprite(prize(page))).toHaveAttribute('data-animation', 'wobble');
    await expect(prize(page).locator('[data-scene="sky-day"]')).toHaveCount(1);
    await expect(prize(page).getByText(LABELS.becauseStreak, { exact: true })).toBeVisible();
    await expect(prize(page).getByText(LABELS.becauseGrown)).toHaveCount(0);
    await expect(prize(page).getByRole('button')).toHaveCount(2);
    expect(await buttonsOf(prize(page))).toEqual([LABELS.seeEgg, LABELS.later]);
    await expect(seeEgg(page)).toBeFocused();
    // Neither the Species nor how long the streak is.
    const text = await prize(page).innerText();
    for (const { name } of CATALOGUE) expect(text).not.toContain(name);
    expect(text).not.toMatch(/\d/);
    await expect.poll(() => reads.length, 'the list is read again').toBeGreaterThan(0);
    expect(new Set(reads), 'none renews the session').toEqual(new Set(['auto']));
    const before = reads.length;

    await seeEgg(page).click();

    await expect(home(page)).toBeVisible();
    await expect(shown(page, NEW_EGG)).toBeVisible();
    await expect(page.getByRole('main'), 'an egg is not a control').toBeFocused();
    await expectPressed(page, NEW_EGG);
    expect(await namesInStrip(page)).toEqual([alt(BROTE), NEW_EGG]);
    await expect(sprite(scene(page))).toHaveAttribute('data-species', String(won[0]?.speciesId));
    await expect(allPetsButton(page), 'no egg waits').toBeVisible();
    await expect(giftMark(page)).toHaveCount(0);
    await expect(page.getByText(LABELS.eggAtHome)).toHaveCount(0);
    // Casa reads it too as it opens, which does renew the session.
    await expect.poll(() => reads.slice(before), 'and again after the claim').toContain('auto');
    expect(sent.map(({ path }) => path)).toEqual([`/api/eggs/${won[0]?.grantId}/claim`]);
    expect(Object.keys(sent[0]?.body ?? {})).toEqual(['commandId']);
    expect(await claimByApi(page, String(won[0]?.grantId))).toEqual({
      status: 409,
      code: 'state_changed',
      reason: 'already_claimed',
    });
  });

  test('E05-REQ-34, E05-REQ-37, E05-REQ-47: a care on each of three days in a row: the third opens it', async ({
    page,
  }) => {
    givePet(NOA, adult(BROTE));
    forgetStreak(NOA);
    await enter(page);
    const prizes = await watchPrize(page);

    for (const key of ['clean', 'play'] as const) {
      const answered = answerOf(page, '/care');
      await careKey(page, key).click();
      expect((await (await answered).json()).granted).toEqual([]);
      await page.waitForTimeout(2000);
      expect(await prizes()).toBe(0);
      aDayGoesBy(NOA);
    }
    expect(streakOf(NOA)).toMatchObject({ current: 2, best: 2 });
    await careKey(page, 'feed').click();

    await prizeReady(page);
    await expect(prize(page).getByText(LABELS.becauseStreak, { exact: true })).toBeVisible();
    expect(streakOf(NOA)).toMatchObject({ current: 3, best: 3 });
    expect(waitingCount()).toBe(1);
  });

  for (const [days, best, opens] of [
    [2, 2, true],
    [6, 6, true],
    [2, 9, false],
    [3, 3, false],
  ] as const) {
    test(`E05-REQ-47, E05-REQ-53: after ${days} days in a row, with a best of ${best}, a care ${opens ? 'opens it' : 'opens none'}`, async ({
      page,
    }) => {
      givePet(NOA, adult(BROTE));
      giveStreak(NOA, days, best);
      await enter(page);
      const prizes = await watchPrize(page);

      await careKey(page, 'clean').click();
      await expectMetersOrPrize(page, opens);

      expect(await prizes()).toBe(opens ? 1 : 0);
      await expect(newsButton(page)).toHaveCount(0);
      expect(waitingCount()).toBe(opens ? 1 : 0);
    });
  }

  async function expectMetersOrPrize(page: Page, opens: boolean) {
    if (opens) return prizeReady(page);
    await expectMeters(page, { hygiene: 5 });
    // Longer than any animation.
    await page.waitForTimeout(2000);
    await expect(home(page)).toBeVisible();
  }

  test('E05-REQ-47: a second care of the day opens no other, and no screen says the streak', async ({
    page,
  }) => {
    await atPrize(page);
    await later(page).click();
    await expect(home(page)).toBeVisible();
    const prizes = await watchPrize(page);

    await careKey(page, 'play').click();
    await expectMeters(page, { happiness: 5 });
    await page.waitForTimeout(2000);

    expect(await prizes()).toBe(0);
    expect(waitingCount()).toBe(1);
    // D-E05-03: nor that there is one to lose.
    await expect(page.getByText(/racha|seguidos/i)).toHaveCount(0);
  });

  test('E05-REQ-53: a cut says nothing, not even with its first care', async ({ page }) => {
    givePet(NOA, adult(BROTE));
    await enter(page);
    const prizes = await watchPrize(page);

    await careKey(page, 'clean').click();
    await expectMeters(page, { hygiene: 5 });
    await page.waitForTimeout(1500);

    expect(await prizes()).toBe(0);
    await expect(page.getByText(/racha|seguidos/i)).toHaveCount(0);
  });

  test('E05-REQ-47: «Dormir», which plays nothing, opens it too, and so does an egg by its fifth touch', async ({
    page,
  }) => {
    await aboutToWin(page, adult(BROTE, { stats: { ...MIDDLE, energy: 3000 } }));

    await careKey(page, 'sleep').click();
    await prizeReady(page);
    await later(page).click();

    givePets(NOA, [egg(4)]);
    giveStreak(NOA, 2);
    await page.reload();
    await expect(shown(page, LABELS.eggAlt(4))).toBeVisible();
    await button(page, LABELS.warmth).click();
    await prizeReady(page);
    await later(page).click();
    await expect(button(page, LABELS.aboutToHatch)).toBeVisible();
  });

  for (const [how, leave] of [
    ['«Luego»', (page: Page) => later(page).click()],
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E05-REQ-47: ${how} goes back to Casa, the egg waits, and nothing brings the prize back`, async ({
      page,
    }) => {
      await atPrize(page);
      const sent = claimsOf(page);
      const prizes = await watchPrize(page);

      await leave(page);

      await expect(home(page)).toBeVisible();
      await expect(petButton(page, alt(BROTE))).toBeFocused();
      await expect(newsButton(page)).toBeVisible();
      expect(waitingCount()).toBe(1);
      expect(sent).toEqual([]);
      await page.goForward();
      await page.waitForTimeout(500);
      await expect(home(page)).toBeVisible();
      await expect(prize(page)).toHaveCount(0);
      expect(await prizes(), 'only the one that was there').toBe(1);
      await page.reload();
      await expect(home(page)).toBeVisible();
      await expect(newsButton(page)).toBeVisible();
      await expect(prize(page)).toHaveCount(0);
    });
  }

  test('E05-REQ-47: a reload of the prize goes to Casa, where the egg waits', async ({ page }) => {
    await atPrize(page);

    await page.reload();

    await expect(home(page)).toBeVisible();
    await expect(newsButton(page)).toBeVisible();
    await expect(prize(page)).toHaveCount(0);
  });

  test('E05-REQ-47: after «Ver huevo» back does not go to the prize', async ({ page }) => {
    await atPrize(page);
    await seeEgg(page).click();
    await expect(shown(page, NEW_EGG)).toBeVisible();
    const prizes = await watchPrize(page);

    await page.goForward();
    await page.waitForTimeout(300);

    await expect(shown(page, NEW_EGG)).toBeVisible();
    expect(await prizes()).toBe(0);
  });

  test('E05-REQ-47: there is no «Atrás» on the screen, and the title is the name of the window', async ({
    page,
  }) => {
    await atPrize(page);

    await expect(button(page, LABELS.back)).toHaveCount(0);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expectNumericFigures(page);
  });
});

test.describe('the prize of a growth', () => {
  const GROWN: PetSeed = { ...baby(BROTE), growthMinutes: MINUTES_TO_GROW, givesEgg: true };

  for (const [how, goOn] of [
    ['«¡Vale!»', (page: Page) => okayButton(page).click()],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E05-REQ-47 (D-E05-30, D-E05-51): it comes after «¡Brote ha crecido!», by ${how}`, async ({
      page,
    }) => {
      givePet(NOA, GROWN);
      await enter(page);
      await winItemsToo(page, EVOLVE, FOOD);
      await growButton(page).click();
      await expect(grownHeading(page)).toBeVisible();
      await expect(prize(page)).toHaveCount(0);
      await expect(page.getByText(wonText(FOOD))).toHaveCount(0);

      await goOn(page);

      await prizeReady(page);
      await expect(prize(page).getByText(LABELS.becauseGrown, { exact: true })).toBeVisible();
      await expect(prize(page).getByText(LABELS.becauseStreak)).toHaveCount(0);
      await expect(page.getByText(wonText(FOOD))).toHaveCount(0);
      const { id, reason } = lastEgg() ?? {};
      expect(reason).toBe('evolve');
      await seeEgg(page).click();
      await expect(shown(page, NEW_EGG)).toBeVisible();
      await expect(said(page, wonText(FOOD)), 'the items go last').toBeVisible();
      expect(eggRow(String(id))).toMatchObject({ status: 'delivered' });
    });
  }

  test('E05-REQ-47: «Luego» goes to Casa with the adult, and neither back nor forward reopens anything', async ({
    page,
  }) => {
    givePet(NOA, GROWN);
    await enter(page);
    await growButton(page).click();
    await okayButton(page).click();
    await prizeReady(page);

    await later(page).click();

    await expect(petButton(page, alt(BROTE))).toBeFocused();
    await expect(newsButton(page)).toBeVisible();
    await page.goForward();
    await page.waitForTimeout(300);
    await expect(home(page)).toBeVisible();
    await expect(prize(page)).toHaveCount(0);
    await expect(grownHeading(page)).toHaveCount(0);
  });
});

test.describe('the prize from Mochila', () => {
  /** Mochila of Noa, who uses the first food with `Brote`, which wins the egg and an item. */
  async function wonInBackpack(page: Page, ...others: readonly PetSeed[]) {
    givePets(NOA, [adult(BROTE), ...others]);
    giveStreak(NOA, 2);
    giveItems(NOA, { [FOOD.id]: 2 });
    await enter(page);
    await openBackpack(page);
    await openSheet(page, FOOD, 2);
    await askToUse(page, FOOD, BROTE);
    await winItemsToo(page, CARE, MEDICINE);
    await useIt(page, FOOD, BROTE).click();
    await prizeReady(page, others.length >= 2 ? myPets : seeEgg);
    await expect(dialog(page), 'the question and the sheet have closed').toHaveCount(0);
    for (const text of [LABELS.results.feed, wonText(MEDICINE)]) {
      await expect(page.getByText(text)).toHaveCount(0);
    }
  }

  for (const [how, leave] of [
    ['«Luego»', (page: Page) => later(page).click()],
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E05-REQ-47 (D-E05-28, D-E05-49): ${how} goes back there, which says the result and then the item`, async ({
      page,
    }) => {
      await page.clock.install();
      await wonInBackpack(page);
      await stopTheClock(page);

      await leave(page);

      await untilThere(page, backpack(page));
      const texts = [LABELS.results.feed, wonText(MEDICINE)];
      await untilSaid(page, texts[0] as string);
      const told = await listenFor(page, 7000, texts);
      expect(told.map(({ text }) => text)).toEqual(texts);
      for (const one of told) expectThreeSeconds(one);
      expect(waitingCount()).toBe(1);
      await homeTab(page).click();
      await untilThere(page, newsButton(page));
      await expect(newsTab(page)).toHaveCount(0);
    });
  }

  test('E05-REQ-47 (D-E05-28, D-E05-49): «Ver huevo» goes to Casa and says only the item', async ({
    page,
  }) => {
    await page.clock.install();
    await wonInBackpack(page);
    await stopTheClock(page);
    const ever = await watchFor(page, [LABELS.results.feed]);

    await seeEgg(page).click();

    await untilThere(page, shown(page, NEW_EGG));
    await expectPressed(page, NEW_EGG);
    await untilSaid(page, wonText(MEDICINE));
    const told = await listenFor(page, 5000, [LABELS.results.feed, wonText(MEDICINE)]);
    expect(told.map(({ text }) => text)).toEqual([wonText(MEDICINE)]);
    expectThreeSeconds(told[0]);
    expect(await ever(), 'the result was about another one').toEqual([]);
    // Won with Mochila open: nothing of it is news, as in E04.
    await expect(button(tabBar(page), LABELS.backpack)).toBeVisible();
    await expect(newsTab(page)).toHaveCount(0);
  });

  test('E05-REQ-48: with the house full, «Mis Carogotchis» goes to Casa with «Todos» open', async ({
    page,
  }) => {
    await wonInBackpack(page, adult(MUSGO), adult(NUBE));

    await myPets(page).click();

    await expect(allPets(page)).toBeVisible();
    await expect(waitingRows(page)).toHaveCount(1);
    await closeAllPets(page).click();
    await expect(home(page)).toBeVisible();
    await expect(said(page, wonText(MEDICINE))).toBeVisible();
    await expect(page.getByText(LABELS.results.feed)).toHaveCount(0);
  });
});

test.describe('a reason that this web does not know', () => {
  test('E05-REQ-47: the prize has no line, and no gap', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    /** From the end of the picture to the button. */
    const gap = async () => {
      const [screen, main] = [
        await prize(page).locator('.pet-screen').boundingBox(),
        await seeEgg(page).boundingBox(),
      ];
      return (main?.y ?? 0) - (screen?.y ?? 0) - (screen?.height ?? 0);
    };
    await atPrize(page);
    const withLine = await gap();
    await later(page).click();
    givePet(NOA, adult(BROTE));
    giveStreak(NOA, 2);
    await page.reload();
    await expect(home(page)).toBeVisible();
    await alterNext(page, CARE, (body) => ({
      ...body,
      granted: (body.granted as object[]).map((one) => ({ ...one, reason: 'from_the_future' })),
    }));

    await careKey(page, 'clean').click();

    await prizeReady(page);
    for (const text of [LABELS.becauseStreak, LABELS.becauseGrown, 'from_the_future']) {
      await expect(prize(page).getByText(text)).toHaveCount(0);
    }
    // The room that the line had goes to what is left, around the picture or to it.
    expect(await gap()).toBeLessThan(withLine);
    expect(await prize(page).locator('p:empty').count()).toBe(0);
  });

  test('E05-REQ-49: neither has its row in «Todos», which works as any other', async ({ page }) => {
    await withEggs(page, [adult(BROTE)], [{ reason: 'from_the_future' }]);
    await openWaiting(page);

    expect((await waitingRows(page).innerText()).split('\n').filter(Boolean)).toEqual([
      LABELS.egg,
      'Traer a casa',
    ]);
    await settled(claimButton(page, 1, 1));
    await claimButton(page, 1, 1).click();
    await expectSaidInside(page, LABELS.eggAtHome);
  });
});

/** The three of E05-REQ-48, and what each one says. The first one takes the care. */
const FULL_HOUSES = [
  ['an adult, a baby and an egg', [adult(BROTE), baby(MUSGO), egg(1)], LABELS.sendOneToRest],
  ['an adult and two eggs', [adult(BROTE), egg(1), egg(2)], LABELS.waitUntilGrown],
  ['three without an adult', [baby(BROTE), baby(MUSGO), egg(1)], LABELS.waitUntilGrown],
] as const;

test.describe('with the house full', () => {
  for (const [what, pets, text] of FULL_HOUSES) {
    test(`E05-REQ-48: ${what}: the prize says «${text}», with «Mis Carogotchis»`, async ({
      page,
    }) => {
      await atPrize(page, ...pets);

      await expect(prize(page).getByText(text, { exact: true })).toBeVisible();
      expect(await buttonsOf(prize(page))).toEqual([LABELS.myPets, LABELS.later]);
      await expect(myPets(page)).toBeFocused();
      const sent = claimsOf(page);

      await myPets(page).click();

      await expect(allPets(page)).toBeVisible();
      await expect(closeAllPets(page)).toBeFocused();
      await expect(waitingRows(page)).toHaveCount(1);
      expect(sent).toEqual([]);
      await closeAllPets(page).click();
      await expect(home(page)).toBeVisible();
      await expect(newsButton(page)).toBeFocused();
    });

    test(`E05-REQ-49: ${what}: «Traer a casa» looks ready and says «${text}»`, async ({ page }) => {
      const [grantId] = await withEggs(page, [...pets]);
      await openWaiting(page);
      await settled(claimButton(page, 1, 1));

      await claimButton(page, 1, 1).click();

      await expectSaidInside(page, text);
      await expect(claimButton(page, 1, 1)).toBeFocused();
      await expect(retry(page)).toHaveCount(0);
      expect(eggRow(grantId)).toMatchObject({ status: 'pending' });
    });
  }

  test('E05-REQ-48: back closes the «Todos» that «Mis Carogotchis» opened, and stays in Casa', async ({
    page,
  }) => {
    await atPrize(page, adult(BROTE), adult(MUSGO), adult(NUBE));
    await myPets(page).click();
    await expect(allPets(page)).toBeVisible();

    await page.goBack();

    await expect(allPets(page)).toHaveCount(0);
    await expect(home(page)).toBeVisible();
    await expect(newsButton(page)).toBeVisible();
    await expect(prize(page)).toHaveCount(0);
  });

  test('E05-REQ-48, E05-REQ-49: from there one goes to rest and the egg comes home', async ({
    page,
  }) => {
    await atPrize(page, adult(BROTE), adult(MUSGO), adult(NUBE));
    await myPets(page).click();
    await sendToRest(page, NUBE);
    await expectSaidInside(page, LABELS.nowResting(NUBE));

    await claimButton(page, 1, 1).click();

    await expectSaidInside(page, LABELS.eggAtHome);
    await expect(homeGroup(page, 3)).toBeVisible();
    await expect(waitingGroup(page)).toHaveCount(0);
  });

  test('E05-REQ-48: those that rest take no place', async ({ page }) => {
    await aboutToWin(page, adult(BROTE), adult(MUSGO), resting(NUBE), resting('Copo'));

    await careKey(page, 'clean').click();

    await prizeReady(page);
    await expect(prize(page).locator('.card')).toHaveCount(0);
  });

  test('E05-REQ-48: it fills from another device before «Ver huevo»: the screen changes, and the egg waits', async ({
    page,
  }) => {
    await page.clock.install();
    await aboutToWin(page, adult(BROTE), baby(MUSGO));
    const read = answerOf(page, LIST);
    await careKey(page, 'clean').click();
    await prizeReady(page);
    await read;
    addPet(NOA);
    await stopTheClock(page);

    await seeEgg(page).click();

    await untilThere(page, myPets(page));
    await expect(prize(page).getByText(LABELS.sendOneToRest, { exact: true })).toBeVisible();
    await expect(seeEgg(page)).toHaveCount(0);
    await expect(myPets(page)).toBeFocused();
    expect(waitingCount()).toBe(1);
    expect(petCount()).toBe(3);
    // D-E05-31: the button has changed under the finger.
    await touch(myPets(page));
    await touch(later(page));
    await expect(prize(page)).toBeVisible();
    await page.clock.runFor(READY_MS + 100);
    await myPets(page).click();
    await untilThere(page, allPets(page));
    await expect(waitingRows(page)).toHaveCount(1);
  });
});

test.describe('«Ver huevo» that the server refuses', () => {
  for (const [what, prepare, text] of [
    [
      'another device has brought it: «Ya lo has traído»',
      async () => claimElsewhere(String(lastEgg()?.id)),
      LABELS.alreadyClaimed,
    ],
    [
      'it is not there: «Ha cambiado»',
      async () => eggGone(String(lastEgg()?.id)),
      LABELS.hasChanged,
    ],
    [
      'a reason that this web does not know: «Ha cambiado»',
      async (page: Page) => failNext(page, CLAIM, refusal('from_the_future')),
      LABELS.hasChanged,
    ],
  ] as const) {
    test(`E05-REQ-47 (D-E05-38): ${what}, in Casa, with the one of before`, async ({ page }) => {
      await aboutToWin(page, adult(BROTE), adult(MUSGO));
      await choose(page, alt(MUSGO));
      await careKey(page, 'clean').click();
      await prizeReady(page);
      await prepare(page);

      await seeEgg(page).click();

      await expect(home(page)).toBeVisible();
      await expect(said(page, text)).toBeVisible();
      await expect(petButton(page, alt(MUSGO))).toBeFocused();
      await expectPressed(page, alt(MUSGO));
      await expect(retry(page)).toHaveCount(0);
      expect(petCount()).toBe(2);
    });
  }

  test('E05-REQ-47 (D-E05-52): at the limit of the day it says so and stays, and the egg waits', async ({
    page,
  }) => {
    await atPrize(page);
    reachDailyLimit(NOA);

    await seeEgg(page).click();

    await expect(prize(page).getByText(LABELS.dailyLimit)).toBeVisible();
    await expectInSight(prize(page).getByText(LABELS.dailyLimit).first());
    await expect(later(page)).toBeFocused();
    await expect(retry(page)).toHaveCount(0);
    await expect(seeEgg(page)).toBeVisible();
    await later(page).click();
    await expect(newsButton(page)).toBeVisible();
    await expect(page.getByText(LABELS.dailyLimit)).toHaveCount(0);
    expect(waitingCount()).toBe(1);
  });

  test('E05-REQ-44: a session that is over asks for the PIN, and the egg waits', async ({
    page,
  }) => {
    await atPrize(page);
    closeSessionsOf(NOA);

    await seeEgg(page).click();

    await expect(page.getByText(LABELS.writePin).first()).toBeVisible();
    await expect(prize(page)).toHaveCount(0);
    expect(waitingCount()).toBe(1);
  });

  test('E05-REQ-44 (D-E05-38): if another tab entered with another profile, the web starts again', async ({
    page,
  }) => {
    givePet(GIL, adult('Pipa'));
    await atPrize(page);
    const other = await page.context().newPage();
    // Without this answer the first tab cannot learn whose session it is.
    await page.route('**/api/me', (route) => route.abort());
    await other.goto('/');
    await expect(home(other)).toBeVisible();
    await signOut(other);
    await profile(other, GIL).click();
    await typePin(other, PIN);
    await expect(home(other)).toBeVisible();
    await page.unroute('**/api/me');

    await seeEgg(page).click();

    await expect(home(page)).toBeVisible();
    await expect(shown(page, alt('Pipa'))).toBeVisible();
    await expect(page.getByText(LABELS.hasChanged)).toHaveCount(0);
    expect([waitingCount(NOA), petCount(GIL)]).toEqual([1, 1]);
  });
});

/** The answers after which the same command can be sent again. */
const FAILURES = [
  ['the network fails', null],
  ['the server answers conflict', failure(409, 'conflict')],
  ['the server answers internal', failure(500, 'internal')],
] as const;

test.describe('«Ver huevo» whose answer is slow or does not come', () => {
  for (const [how, answer] of FAILURES) {
    test(`E05-REQ-47: when ${how}, «Reintentar» in view sends the same command`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await atPrize(page);
      const sent = claimsOf(page);
      await failNext(page, CLAIM, answer);

      await seeEgg(page).click();

      await expect(prize(page).getByText(LABELS.actionFailed)).toBeVisible();
      await expect(retry(page)).toBeFocused();
      await expectInSight(retry(page));
      await settled(later(page));
      expect(petCount()).toBe(1);
      await retry(page).click();

      await expect(shown(page, NEW_EGG)).toBeVisible();
      expect(sent).toHaveLength(2);
      expect(sent[1]).toEqual(sent[0]);
      expect(petCount()).toBe(2);
    });
  }

  test('E05-REQ-47: with a lost answer «Reintentar» does it once', async ({ page }) => {
    await atPrize(page);
    await loseAnswer(page, CLAIM);
    await seeEgg(page).click();
    await expect(retry(page)).toBeFocused();

    await retry(page).click();

    await expect(shown(page, NEW_EGG)).toBeVisible();
    await expect(giftMark(page)).toHaveCount(0);
    expect([petCount(), waitingCount()]).toEqual([2, 0]);
  });

  test('E05-REQ-47: «Luego» after a failure goes back, and the egg waits', async ({ page }) => {
    await atPrize(page);
    await failNext(page, CLAIM, null);
    await seeEgg(page).click();
    await expect(retry(page)).toBeVisible();

    await later(page).click();

    await expect(newsButton(page)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
  });

  test('E05-REQ-47: until the answer «Ver huevo» is sunken, «Luego» disabled, and nothing leaves it; at 10 s it gives up', async ({
    page,
  }) => {
    await page.clock.install();
    await atPrize(page);
    const sent = claimsOf(page);
    await page.route(`**${CLAIM}`, () => {}, { times: 1 });
    await seeEgg(page).click();
    await expect.poll(() => sent.length).toBe(1);

    await expect(seeEgg(page)).toHaveCSS('box-shadow', 'none');
    await expectDisabledStyle(later(page));
    await touch(later(page));
    await touch(seeEgg(page));
    await page.keyboard.press('Escape');
    await page.goBack();
    await page.waitForTimeout(300);
    await expect(prize(page)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    expect(sent).toHaveLength(1);

    await page.clock.runFor(10_500);

    await expect(prize(page).getByText(LABELS.actionFailed)).toBeVisible();
    await expect(retry(page)).toBeFocused();
    await settled(later(page));
    await retry(page).click();
    await expect(shown(page, NEW_EGG)).toBeVisible();
    expect(sent[1]).toEqual(sent[0]);
  });

  test('E05-REQ-47: who tried to leave while it waited can leave once it has failed', async ({
    page,
  }) => {
    await atPrize(page);
    let fail = () => {};
    const failing = new Promise<void>((resolve) => {
      fail = resolve;
    });
    await page.route(`**${CLAIM}`, (route) => failing.then(() => route.abort()), { times: 1 });
    const sent = claimsOf(page);
    await seeEgg(page).click();
    await expect.poll(() => sent.length).toBe(1);
    await page.keyboard.press('Escape');
    await expect(prize(page)).toBeVisible();
    fail();
    await expect(retry(page)).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(home(page)).toBeVisible();
    await expect(newsButton(page)).toBeVisible();
  });

  test('E05-REQ-47: without a connection «Ver huevo» is disabled, with the band, and «Luego» works', async ({
    page,
  }) => {
    await atPrize(page);
    const sent = claimsOf(page);
    await page.context().setOffline(true);
    await expectOfflineBand(page);

    await expectDisabledStyle(seeEgg(page));
    await touch(seeEgg(page));
    await later(page).click();

    await expect(home(page)).toBeVisible();
    await expect(newsButton(page)).toBeVisible();
    await page.context().setOffline(false);
    await page.waitForTimeout(300);
    expect(sent, 'nothing waits in a queue').toEqual([]);
  });

  test('E05-REQ-48: without a connection «Mis Carogotchis» works too', async ({ page }) => {
    await atPrize(page, adult(BROTE), adult(MUSGO), adult(NUBE));
    await page.context().setOffline(true);
    await expectOfflineBand(page);

    await myPets(page).click();

    await expect(allPets(page)).toBeVisible();
    await expectDisabledStyle(claimButton(page, 1, 1));
    await page.context().setOffline(false);
  });
});

test.describe('from the care to its prize', () => {
  test('E05-REQ-47 (D-E05-50): during the animation neither the keys nor the rest of Casa do anything', async ({
    page,
  }) => {
    await page.clock.install();
    await aboutToWin(page, adult(BROTE), adult(MUSGO));
    const sent = commands(page);
    await stopTheClock(page);
    await careKey(page, 'clean').click();
    // The answer is there, and the animation does not move with the clock.
    await untilThere(page, scene(page).locator('[data-layer="bubbles"]'));

    for (const target of [
      careKey(page, 'play'),
      careKey(page, 'heal'),
      raiseButton(page, 'food'),
      headerName(page, BROTE),
      thumbnail(page, alt(MUSGO)),
      eitherAll(page),
    ]) {
      await touch(target);
      await page.clock.runFor(10);
    }

    await expect(dialog(page)).toHaveCount(0);
    await expectPressed(page, alt(BROTE));
    await expect(page.getByText(LABELS.isHealthy)).toHaveCount(0);
    expect(await markedKeys(page), 'the meter points at no key').toEqual([]);
    expect(sent.map(({ path }) => path.split('/').at(-1))).toEqual(['care']);
    await expect(prize(page)).toHaveCount(0);
    await page.clock.runFor(3000);
    await untilThere(page, prize(page));
    expect(sent).toHaveLength(1);
  });

  for (const [what, pet, key, isPlaying, target] of [
    [
      'the drawing',
      adult(BROTE),
      LABELS.keys.clean,
      (page: Page) => scene(page).locator('[data-layer="bubbles"]'),
      (page: Page) => shown(page, alt(BROTE)),
    ],
    [
      '«¡Está creciendo!»',
      { ...baby(BROTE), growthMinutes: MINUTES_TO_GROW },
      LABELS.keys.clean,
      (page: Page) => scene(page).locator('[data-layer="bubbles"]'),
      growButton,
    ],
    ['«¡Va a nacer!»', egg(4), LABELS.warmth, hatchButton, hatchButton],
  ] as const) {
    test(`E05-REQ-47 (D-E05-50): during the animation ${what} takes no touch either`, async ({
      page,
    }) => {
      await page.clock.install();
      await aboutToWin(page, pet);
      const sent = commands(page);
      await stopTheClock(page);
      await button(page, key).click();
      await untilThere(page, isPlaying(page));
      await expect(prize(page), 'control: it is not there yet').toHaveCount(0);
      const played = await watchScene(page);

      await touch(target(page));
      await page.clock.runFor(10);

      await expect(home(page)).toBeVisible();
      expect(await played(), 'nothing else is played').toHaveLength(1);
      await page.clock.runFor(3000);
      await untilThere(page, prize(page));
      expect(sent.map(({ path }) => path.split('/').at(-1))).toEqual(['care']);
      await expect(grownHeading(page)).toHaveCount(0);
    });
  }

  test('E05-REQ-47 (D-E05-50): during the animation the keys look as ready as before', async ({
    page,
  }) => {
    await page.clock.install();
    await aboutToWin(page);
    // The marks of what is needed change with the care: the look of one that can be used does not.
    const lookOf = (key: Locator) =>
      key.evaluate((element) => {
        const { borderTopStyle, backgroundColor, boxShadow } = getComputedStyle(element);
        return { borderTopStyle, backgroundColor, boxShadow };
      });
    const before = await lookOf(careKey(page, 'play'));
    await stopTheClock(page);
    await careKey(page, 'clean').click();
    await untilThere(page, scene(page).locator('[data-layer="bubbles"]'));

    for (const key of ['feed', 'play', 'sleep'] as const) {
      await expect(careKey(page, key)).toHaveAttribute('aria-disabled', 'false');
    }
    expect(await lookOf(careKey(page, 'play'))).toEqual(before);
    await expect(prize(page)).toHaveCount(0);
  });

  /** «Baño» on a stopped clock, up to its animation, with the list that has the egg already read. */
  async function winAndHold(page: Page) {
    const listed = answerOf(page, LIST);
    await careKey(page, 'clean').click();
    await untilThere(page, scene(page).locator('[data-layer="bubbles"]'));
    const { pendingEggs } = (await (await listed).json()) as { pendingEggs: unknown[] };
    // The page takes the list in, and paints it if it is going to.
    await page.clock.runFor(200);
    await expect(prize(page), 'control: it is not there yet').toHaveCount(0);
    return pendingEggs.length;
  }

  test('E05-REQ-47 (D-E05-56): with one Carogotchi nothing moves until the prize, and the strip comes after it', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.clock.install();
    await aboutToWin(page);
    const sceneBox = () => scene(page).boundingBox();
    const [controls, drawing] = [await placesOfControls(page), await sceneBox()];
    await stopTheClock(page);

    expect(await winAndHold(page), 'control: the page knows of the egg').toBe(1);

    await expect(strip(page)).toHaveCount(0);
    await expect(eitherAll(page)).toHaveCount(0);
    expect(await sceneBox()).toEqual(drawing);
    expect(await placesOfControls(page)).toEqual(controls);
    await page.clock.runFor(3000);
    await untilThere(page, prize(page));
    await page.clock.runFor(READY_MS + 100);
    await later(page).click();
    await untilThere(page, newsButton(page));
    await expect(giftMark(page)).toBeVisible();
    expect(await namesInStrip(page)).toEqual([alt(BROTE)]);
  });

  test('E05-REQ-49 (D-E05-56): with several the mark comes on «Todos» only after the prize', async ({
    page,
  }) => {
    await page.clock.install();
    await aboutToWin(page, adult(BROTE), adult(MUSGO));
    await stopTheClock(page);

    expect(await winAndHold(page), 'control: the page knows of the egg').toBe(1);

    await expect(allPetsButton(page), 'nor is it in its name').toBeVisible();
    await expect(giftMark(page)).toHaveCount(0);
    await page.clock.runFor(3000);
    await untilThere(page, prize(page));
    await page.clock.runFor(READY_MS + 100);
    await later(page).click();
    await untilThere(page, newsButton(page));
    await expect(giftMark(page)).toBeVisible();
  });

  test('E05-REQ-49 (D-E05-56): the mark of an egg that waited already stays until the prize', async ({
    page,
  }) => {
    await page.clock.install();
    givePet(NOA, adult(BROTE));
    giveStreak(NOA, 2);
    giveEggs(NOA, [{}]);
    await enter(page);
    await stopTheClock(page);

    expect(await winAndHold(page)).toBe(2);

    await expect(newsButton(page)).toBeVisible();
    await expect(giftMark(page)).toBeVisible();
  });

  test('E05-REQ-47 (D-E05-29, D-E05-50): whoever leaves Casa meanwhile gets no prize, and the egg waits', async ({
    page,
  }) => {
    await aboutToWin(page);
    const prizes = await watchPrize(page);
    await careKey(page, 'clean').click();
    await expect(scene(page).locator('[data-layer="bubbles"]')).toBeVisible();

    await meButton(page).click();

    await page.waitForTimeout(2500);
    expect(await prizes()).toBe(0);
    await page.goBack();
    await expect(newsButton(page)).toBeVisible();
    await page.waitForTimeout(500);
    expect(await prizes()).toBe(0);
    expect(waitingCount()).toBe(1);
  });

  for (const [where, leave, comeBack] of [
    ['«Yo»', (page: Page) => openMe(page), (page: Page) => page.goBack()],
    ['Mochila', (page: Page) => openBackpack(page), (page: Page) => homeTab(page).click()],
  ] as const) {
    test(`E05-REQ-47 (D-E05-29): an answer that comes with ${where} open brings no prize, and the mark in Casa`, async ({
      page,
    }) => {
      await aboutToWin(page);
      const prizes = await watchPrize(page);
      const held = await holdOne(page, CARE);
      await careKey(page, 'clean').click();
      await held.reached;
      await leave(page);
      const answered = answerOf(page, '/care');

      held.release();
      await answered;

      await page.waitForTimeout(300);
      await comeBack(page);
      await expect(newsButton(page)).toBeVisible();
      expect(await prizes()).toBe(0);
    });
  }

  test('E05-REQ-47 (D-E05-29): the mark comes also to a Casa that opened before that answer', async ({
    page,
  }) => {
    await aboutToWin(page);
    const prizes = await watchPrize(page);
    const held = await holdOne(page, CARE);
    await careKey(page, 'clean').click();
    await held.reached;
    await openMe(page);
    const read = answerOf(page, LIST);
    await page.goBack();
    await read;
    await expect(home(page)).toBeVisible();
    await expect(newsButton(page)).toHaveCount(0);

    held.release();

    await expect(newsButton(page)).toBeVisible();
    await page.waitForTimeout(2000);
    expect(await prizes()).toBe(0);
  });

  test('E05-REQ-47 (D-E05-29): nor does that of a use from Mochila that comes once Casa is open', async ({
    page,
  }) => {
    givePet(NOA, adult(BROTE));
    giveStreak(NOA, 2);
    giveItems(NOA, { [FOOD.id]: 1 });
    await enter(page);
    await openBackpack(page);
    await openSheet(page, FOOD, 1);
    await askToUse(page, FOOD, BROTE);
    // While its question is open nobody can leave, and during «Reintentar» they can.
    await failNext(page, CARE, null);
    await useIt(page, FOOD, BROTE).click();
    await expect(retry(page)).toBeVisible();
    const prizes = await watchPrize(page);
    const held = await holdOne(page, CARE);
    await retry(page).click();
    await held.reached;
    await tabsReady(page);
    await homeTab(page).click();
    await expect(home(page)).toBeVisible();
    await expect(newsButton(page)).toHaveCount(0);

    held.release();

    await expect(newsButton(page)).toBeVisible();
    await page.waitForTimeout(500);
    expect(await prizes()).toBe(0);
    expect(waitingCount()).toBe(1);
  });

  test('E05-REQ-47 (D-E05-54): after 10 s without an answer it only brings the mark, and the prize comes with «Reintentar»', async ({
    page,
  }) => {
    await page.clock.install();
    await aboutToWin(page);
    const prizes = await watchPrize(page);
    const sent = commands(page);
    const held = await holdOne(page, CARE, { server: true });
    await careKey(page, 'clean').click();
    await held.reached;
    await page.clock.runFor(10_500);
    await expect(retry(page)).toBeVisible();

    held.release();

    await expect(newsButton(page)).toBeVisible();
    await page.waitForTimeout(2500);
    await expect(retry(page)).toBeVisible();
    expect(await prizes()).toBe(0);
    await retry(page).click();
    await prizeReady(page);
    expect(sent).toHaveLength(2);
    expect(sent[1]).toEqual(sent[0]);
    expect(waitingCount()).toBe(1);
  });

  test('E05-REQ-47: with «Cambiar nombre» open it waits until that closes', async ({ page }) => {
    await aboutToWin(page);
    const held = await holdOne(page, CARE);
    await careKey(page, 'clean').click();
    await held.reached;
    await headerName(page, BROTE).click();
    await expect(nameSheet(page)).toBeVisible();
    held.release();
    await answerOf(page, LIST);

    await page.waitForTimeout(2000);
    await expect(nameSheet(page)).toBeVisible();
    await expect(prize(page)).toHaveCount(0);

    await closeNaming(page).click();
    await prizeReady(page);
  });

  test('E05-REQ-47: with less motion it opens at once, with the egg still, and Casa then says the result', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.install();
    await aboutToWin(page);
    await stopTheClock(page);

    const answered = answerOf(page, '/care');
    await careKey(page, 'clean').click();
    await answered;
    const now = () => page.evaluate(() => Date.now());
    const before = await now();
    await untilThere(page, prize(page));

    // The still layer of the care stays for 2 s, and the prize does not wait for it.
    expect((await now()) - before).toBeLessThan(1000);
    await expect(prizeEgg(page)).toBeVisible();
    expect(
      await sprite(prize(page)).evaluate(
        (element) =>
          element.getAnimations().filter(({ playState }) => playState === 'running').length,
      ),
    ).toBe(0);
    await expect(sprite(prize(page))).toHaveAttribute('data-animation', 'wobble');
    await expect(page.getByText(LABELS.results.clean)).toHaveCount(0);
    await page.clock.runFor(READY_MS + 100);
    await later(page).click();
    await untilSaid(page, LABELS.results.clean);
  });

  test('E05-REQ-47: with motion the egg moves', async ({ page }) => {
    await atPrize(page);

    expect(
      await sprite(prize(page)).evaluate((element) => element.getAnimations().length),
    ).toBeGreaterThan(0);
  });
});

test.describe('what waits behind the prize (D-E05-30, D-E05-49)', () => {
  /** A sick one that is healed on the day of the egg, with two items won too. */
  async function healed(page: Page) {
    await page.clock.install();
    givePets(NOA, [adult(BROTE, SICK)]);
    giveStreak(NOA, 2);
    await enter(page);
    await stopTheClock(page);
    await winItemsToo(page, CARE, FOOD, MEDICINE);
    const ever = await watchFor(page, ALL);
    await careKey(page, 'heal').click();
    await untilThere(page, prize(page));
    await page.clock.runFor(4000);
    expect(await ever(), 'neither before the prize nor over it').toEqual([]);
    return ever;
  }
  const ALL = [LABELS.healed, wonText(FOOD), wonText(MEDICINE)];

  test('E05-REQ-47: with «Luego» Casa says the result and then each item, 3 s each', async ({
    page,
  }) => {
    await healed(page);

    await later(page).click();

    await untilSaid(page, LABELS.healed);
    const told = await listenFor(page, 10_000, ALL);
    expect(told.map(({ text }) => text)).toEqual(ALL);
    for (const one of told) expectThreeSeconds(one);
    await expect(newsTab(page), 'the mark of Mochila too').toBeVisible();
  });

  test('E05-REQ-47: with «Ver huevo» only the items: the result was about another one', async ({
    page,
  }) => {
    const ever = await healed(page);

    await seeEgg(page).click();

    await untilThere(page, shown(page, NEW_EGG));
    await untilSaid(page, wonText(FOOD));
    const told = await listenFor(page, 8000, ALL);
    expect(told.map(({ text }) => text)).toEqual(ALL.slice(1));
    expect((await ever()).sort()).toEqual(ALL.slice(1).sort());
  });

  test('E05-REQ-48: with «Mis Carogotchis» the items wait behind «Todos» too', async ({ page }) => {
    await page.clock.install();
    givePets(NOA, [adult(BROTE, SICK), adult(MUSGO), adult(NUBE)]);
    giveStreak(NOA, 2);
    await enter(page);
    await stopTheClock(page);
    await winItemsToo(page, CARE, FOOD);
    const ever = await watchFor(page, [LABELS.healed]);
    await careKey(page, 'heal').click();
    await untilThere(page, prize(page));
    await page.clock.runFor(READY_MS + 100);

    await myPets(page).click();
    await untilThere(page, allPets(page));
    await page.clock.runFor(5000);
    await expect(page.getByText(wonText(FOOD))).toHaveCount(0);
    await closeAllPets(page).click();

    await untilSaid(page, wonText(FOOD));
    const told = await listenFor(page, 5000, [LABELS.healed, wonText(FOOD)]);
    expect(told.map(({ text }) => text)).toEqual([wonText(FOOD)]);
    expect(await ever()).toEqual([]);
  });
});

test.describe('an item of an earlier care that was still to be told', () => {
  /** With less motion every care has a result, and its prize comes with its answer. */
  async function wonBefore(page: Page, pet: PetSeed, items: Record<string, number> = {}) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.install();
    givePet(NOA, pet);
    giveItems(NOA, items);
    await enter(page);
    await stopTheClock(page);
    await winItemsToo(page, CARE, FOOD);
  }

  test('E05-REQ-47 (D-E05-30): in Casa it is told after the prize: the result, that one and the new one', async ({
    page,
  }) => {
    await wonBefore(page, adult(BROTE));
    await careKey(page, 'clean').click();
    await untilSaid(page, LABELS.results.clean);
    // The next care is that of the third day in a row.
    giveStreak(NOA, 2);
    await winItemsToo(page, CARE, MEDICINE);
    await careKey(page, 'play').click();
    await untilThere(page, prize(page));
    await page.clock.runFor(READY_MS + 100);
    for (const item of [FOOD, MEDICINE]) {
      await expect(page.getByText(wonText(item)), 'not over the prize').toHaveCount(0);
    }

    await later(page).click();

    const texts = [LABELS.results.play, wonText(FOOD), wonText(MEDICINE)];
    await untilSaid(page, LABELS.results.play);
    const told = await listenFor(page, 10_000, [LABELS.results.clean, ...texts]);
    expect(told.map(({ text }) => text)).toEqual(texts);
    for (const one of told) expectThreeSeconds(one);
  });

  test('E05-REQ-47 (D-E05-30): in Mochila too, and with «Ver huevo» in Casa', async ({ page }) => {
    await wonBefore(page, adult(BROTE), { [OTHER_FOOD.id]: 1, [TOY.id]: 1 });
    await openBackpack(page);
    const use = async (item: typeof TOY) => {
      await openSheet(page, item, 1);
      // Neither «Usar» takes a touch at first (D-E04-34).
      await page.clock.runFor(READY_MS + 100);
      await askToUse(page, item, BROTE);
      await page.clock.runFor(READY_MS + 100);
      await useIt(page, item, BROTE).click();
    };
    await use(OTHER_FOOD);
    await untilSaid(page, LABELS.results.feed);
    giveStreak(NOA, 2);
    await winItemsToo(page, CARE, MEDICINE);
    await use(TOY);
    await untilThere(page, prize(page));
    await page.clock.runFor(READY_MS + 100);

    await seeEgg(page).click();

    await untilThere(page, shown(page, NEW_EGG));
    const texts = [wonText(FOOD), wonText(MEDICINE)];
    await untilSaid(page, wonText(FOOD));
    const told = await listenFor(page, 7000, [LABELS.results.feed, LABELS.results.play, ...texts]);
    expect(told.map(({ text }) => text)).toEqual(texts);
  });

  test('E05-REQ-47 (D-E05-30): after a growth too', async ({ page }) => {
    await wonBefore(page, { ...baby(BROTE), growthMinutes: MINUTES_TO_GROW, givesEgg: true });
    await careKey(page, 'clean').click();
    await untilSaid(page, LABELS.results.clean);
    await winItemsToo(page, EVOLVE, MEDICINE);
    await growButton(page).click();
    await untilThere(page, grownHeading(page));
    await okayButton(page).click();
    await untilThere(page, prize(page));
    await page.clock.runFor(READY_MS + 100);

    await later(page).click();

    const texts = [wonText(FOOD), wonText(MEDICINE)];
    await untilSaid(page, wonText(FOOD));
    const told = await listenFor(page, 7000, [LABELS.results.clean, ...texts]);
    expect(told.map(({ text }) => text)).toEqual(texts);
  });
});

test.describe('the mark of «Todos» and the strip', () => {
  test('E05-REQ-49 (D-E05-27): with one Carogotchi the strip comes with an egg that waits and goes with it', async ({
    page,
  }) => {
    givePet(NOA, adult(BROTE));
    await enter(page);
    await expect(strip(page)).toHaveCount(0);
    const [grantId] = giveEggs(NOA, [{}]) as [string];

    await comeBackToTheApp(page);

    await expect(newsButton(page)).toBeVisible();
    await expect(eitherAll(page)).toHaveText(LABELS.allPets);
    expect(await namesInStrip(page)).toEqual([alt(BROTE)]);
    await expect(giftMark(page)).toBeVisible();
    // Neither seeing the sheet nor time turn it off.
    await openWaiting(page);
    await closeAllPets(page).click();
    await expect(giftMark(page)).toBeVisible();
    claimElsewhere(grantId);

    await comeBackToTheApp(page);

    await expect(strip(page)).toHaveCount(0);
    await expect(giftMark(page)).toHaveCount(0);
  });

  test('E05-REQ-49 (D-E05-29): is a still gift over the upper right corner, and only the last egg takes it away', async ({
    page,
  }) => {
    await withEggs(page, [adult(BROTE)], [{}, {}]);

    const [gift, all] = [await giftMark(page).boundingBox(), await newsButton(page).boundingBox()];
    if (!gift || !all) throw new Error('the mark or the button is not on screen');
    expect(gift).toMatchObject({ width: 16, height: 16 });
    const [x, y] = [gift.x + gift.width / 2, gift.y + gift.height / 2];
    expect(Math.abs(x - (all.x + all.width)), 'at its right side').toBeLessThanOrEqual(16);
    expect(Math.abs(y - all.y), 'at its upper side').toBeLessThanOrEqual(16);
    expect(await giftMark(page).evaluate((mark) => mark.getAnimations().length)).toBe(0);
    await expect(giftMark(page)).toHaveAttribute('aria-hidden', 'true');
    await expect(tabBar(page).locator('.news-dot'), 'it is not that of Mochila').toHaveCount(0);

    await openWaiting(page);
    await settled(claimButton(page, 1, 2));
    await claimButton(page, 1, 2).click();
    await expectSaidInside(page, LABELS.eggAtHome);
    await closeAllPets(page).click();
    await expect(newsButton(page)).toBeVisible();
    await openWaiting(page);
    await settled(claimButton(page, 1, 1));
    await claimButton(page, 1, 1).click();
    await expect(waitingGroup(page)).toHaveCount(0);
    await closeAllPets(page).click();

    await expect(allPetsButton(page)).toBeVisible();
    await expect(giftMark(page)).toHaveCount(0);
  });

  test('E05-REQ-49: at 360×740 it moves neither «Todos» nor a key, with one Carogotchi and an egg that waits', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    // The strip is there with and without the mark, because of the one that rests.
    const [grantId] = await withEggs(page, [adult(BROTE), resting(MUSGO)]);
    const withMark = await placesOfControls(page);
    expect(await pageHeight(page)).toBe(740);
    claimElsewhere(grantId);
    await comeBackToTheApp(page);
    await expect(allPetsButton(page)).toBeVisible();
    await expect(giftMark(page)).toHaveCount(0);
    expect(await placesOfControls(page)).toEqual(withMark);

    givePet(NOA, adult(BROTE));
    giveEggs(NOA, [{}]);
    await page.reload();
    await expect(newsButton(page)).toBeVisible();
    expect(await pageHeight(page)).toBe(740);
    expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
    const keys = (['feed', 'clean', 'play', 'sleep', 'heal'] as const).map((key) =>
      careKey(page, key),
    );
    for (const one of [...keys, newsButton(page)]) await expectInSight(one);
    await expect(giftMark(page)).toBeInViewport({ ratio: 1 });
    await expectApart(tabBar(page), keys);
    await expectRoom(page);
  });
});

test.describe('«Huevos esperando»', () => {
  test('E05-REQ-49 (D-E05-37): the third group, from the oldest to the newest, with their reasons and never the Species', async ({
    page,
  }) => {
    await withEggs(
      page,
      [adult(BROTE), resting(MUSGO)],
      [
        { reason: 'streak', speciesId: VERY_RARE.id },
        { reason: 'evolve', speciesId: RARE.id },
        { reason: 'streak' },
      ],
    );
    const sheet = await openWaiting(page);

    await expect(
      sheet.getByRole('heading', { name: LABELS.waitingEggs, exact: true }),
    ).toBeVisible();
    expect(await sheet.getByRole('heading', { level: 3 }).allTextContents()).toEqual([
      LABELS.atHome(1, 3),
      LABELS.resting,
      LABELS.waitingEggs,
    ]);
    expect(await buttonsOf(waitingGroup(page))).toEqual(
      [1, 2, 3].map((n) => LABELS.claimEgg(n, 3)),
    );
    const rows = waitingRows(page);
    await expect(rows).toHaveCount(3);
    for (const [at, [because, speciesId]] of [
      [LABELS.becauseStreak, VERY_RARE.id],
      [LABELS.becauseGrown, RARE.id],
      [LABELS.becauseStreak, SPECIES.id],
    ].entries()) {
      const row = rows.nth(at);
      expect((await row.innerText()).split('\n').filter(Boolean)).toEqual([
        LABELS.egg,
        because,
        'Traer a casa',
      ]);
      await expect(sprite(row)).toHaveAttribute('data-species', String(speciesId));
      await expect(sprite(row)).toHaveAttribute('data-stage', 'egg');
      expect(await sprite(row).boundingBox()).toMatchObject({ width: 64, height: 64 });
      expect(await sprite(row).evaluate((one) => one.getAnimations().length), 'still').toBe(0);
      await expect(row.locator('svg'), 'without a badge').toHaveCount(0);
      await expect(row.getByRole('img'), 'hidden from a screen reader').toHaveCount(0);
    }
    const heard = await sheet.evaluate((element) => element.outerHTML);
    for (const { name } of CATALOGUE) expect(heard).not.toContain(name);
  });

  test('E05-REQ-49: without an egg that waits there is no such group', async ({ page }) => {
    givePets(NOA, [adult(BROTE), adult(MUSGO)]);
    await enter(page);
    await allPetsButton(page).click();

    await expect(homeGroup(page, 2)).toBeVisible();
    await expect(allPets(page).getByText(LABELS.waitingEggs)).toHaveCount(0);
  });

  test('E05-REQ-49: one of two comes home: it is said, the focus goes to its row, and Casa shows the same', async ({
    page,
  }) => {
    const [first, second] = await withEggs(page, [adult(BROTE)], [{ speciesId: RARE.id }, {}]);
    const sent = claimsOf(page);
    const reads = readsOf(page, LIST);
    await openWaiting(page);
    await settled(claimButton(page, 1, 2));

    await claimButton(page, 1, 2).click();

    await expectSaidInside(page, LABELS.eggAtHome);
    await expect(homeGroup(page, 2)).toBeVisible();
    await expect(sendButton(page, LABELS.egg)).toBeFocused();
    expect(await buttonsOf(waitingGroup(page))).toEqual([LABELS.claimEgg(1, 1)]);
    await expect(sprite(homeGroup(page, 2).getByRole('listitem').nth(1))).toHaveAttribute(
      'data-species',
      RARE.id,
    );
    expect(sent.map(({ path }) => path)).toEqual([`/api/eggs/${first}/claim`]);
    expect([eggRow(first)?.status, eggRow(String(second))?.status]).toEqual([
      'delivered',
      'pending',
    ]);
    await expect.poll(() => reads.length, 'the list is read again').toBeGreaterThan(0);
    expect(new Set(reads)).toEqual(new Set(['auto']));
    await closeAllPets(page).click();
    await expect(shown(page, alt(BROTE)), 'it is not chosen').toBeVisible();
    await expectPressed(page, alt(BROTE));
    expect(await namesInStrip(page)).toEqual([alt(BROTE), NEW_EGG]);
  });

  test('E05-REQ-49: a list that comes late does not take away an egg of a newer one', async ({
    page,
  }) => {
    givePet(NOA, adult(BROTE));
    await enter(page);
    const old = await holdOne(page, LIST, { server: true });
    await comeBackToTheApp(page);
    await old.reached;
    giveEggs(NOA, [{}]);
    await comeBackToTheApp(page);
    await expect(newsButton(page)).toBeVisible();
    const late = answerOf(page, LIST);

    old.release();
    await late;
    await page.waitForTimeout(300);

    await expect(newsButton(page)).toBeVisible();
  });

  test('E05-REQ-49: a list read before it came home does not bring the row back', async ({
    page,
  }) => {
    await withEggs(page, [adult(BROTE)]);
    await openWaiting(page);
    await settled(claimButton(page, 1, 1));
    // These leave the server before the claim, and come after its answer.
    const old: (() => Promise<void>)[] = [];
    await page.route(`**${LIST}`, async (route) => {
      const response = await route.fetch().catch(() => null);
      if (response) old.push(() => route.fulfill({ response }).catch(() => {}));
    });
    await comeBackToTheApp(page);
    await expect.poll(() => old.length).toBeGreaterThan(0);
    // Nor does a newer one come to put it right.
    await page.route(`**${LIST}`, (route) => route.abort());

    await claimButton(page, 1, 1).click();
    await expectSaidInside(page, LABELS.eggAtHome);
    for (const answer of old) await answer();
    await page.waitForTimeout(500);

    await expect(waitingGroup(page)).toHaveCount(0);
    await expect(homeGroup(page, 2)).toBeVisible();
  });

  /** What the server says of one that cannot come, and where the focus goes. */
  const OUTCOMES = [
    [
      '`already_claimed`',
      async (_: Page, id: string) => claimElsewhere(id),
      LABELS.alreadyClaimed,
      '«Cerrar»',
    ],
    ['`not_found`', async (_: Page, id: string) => eggGone(id), LABELS.hasChanged, '«Cerrar»'],
    [
      'a reason that this web does not know',
      async (page: Page) => failNext(page, CLAIM, refusal('from_the_future')),
      LABELS.hasChanged,
      'the button',
    ],
    [
      'an unknown reason, of one that is gone',
      async (page: Page, id: string) => {
        eggGone(id);
        await failNext(page, CLAIM, refusal('from_the_future'));
      },
      LABELS.hasChanged,
      '«Cerrar»',
    ],
    ['the limit of the day', async () => reachDailyLimit(NOA), LABELS.dailyLimit, 'the button'],
  ] as const;
  for (const [what, prepare, text, focus] of OUTCOMES) {
    test(`E05-REQ-49 (D-E05-38): ${what}: «${text}» inside, with the focus on ${focus}`, async ({
      page,
    }) => {
      const [grantId] = await withEggs(page, [adult(BROTE)]);
      const sheet = await openWaiting(page);
      await settled(claimButton(page, 1, 1));
      await prepare(page, grantId);

      await claimButton(page, 1, 1).click();

      await expectSaidInside(page, text);
      await expect(retry(page)).toHaveCount(0);
      if (focus === 'the button') await expect(claimButton(page, 1, 1)).toBeFocused();
      else {
        await expect(closeAllPets(page)).toBeFocused();
        await expect(waitingGroup(page)).toHaveCount(0);
      }
      await expect(sheet).toBeVisible();
      expect(petCount()).toBe(1);
    });
  }

  for (const [how, answer] of FAILURES) {
    test(`E05-REQ-49: when ${how}, «Reintentar» inside sends the same command`, async ({
      page,
    }) => {
      await withEggs(page, [adult(BROTE)]);
      await openWaiting(page);
      await settled(claimButton(page, 1, 1));
      const sent = claimsOf(page);
      await failNext(page, CLAIM, answer);

      await claimButton(page, 1, 1).click();

      await expectSaidInside(page, LABELS.actionFailed);
      const again = button(allPets(page), LABELS.retry);
      await expect(again).toBeFocused();
      await expectInSight(again);
      await again.click();
      await expectSaidInside(page, LABELS.eggAtHome);
      expect(sent).toHaveLength(2);
      expect(sent[1]).toEqual(sent[0]);
      expect(petCount()).toBe(2);
    });
  }

  test('E05-REQ-49: with a lost answer «Reintentar» does it once', async ({ page }) => {
    await withEggs(page, [adult(BROTE)]);
    await openWaiting(page);
    await settled(claimButton(page, 1, 1));
    await loseAnswer(page, CLAIM);
    await claimButton(page, 1, 1).click();
    await expectSaidInside(page, LABELS.actionFailed);

    await button(allPets(page), LABELS.retry).click();

    await expectSaidInside(page, LABELS.eggAtHome);
    expect([petCount(), waitingCount()]).toEqual([2, 0]);
  });

  test('E05-REQ-49: until the answer its button is sunken, the others disabled, and the sheet stays; at 10 s it gives up', async ({
    page,
  }) => {
    await page.clock.install();
    await withEggs(page, [adult(BROTE)], [{}, {}]);
    const sheet = await openWaiting(page);
    await settled(claimButton(page, 1, 2));
    const sent = claimsOf(page);
    await page.route(`**${CLAIM}`, () => {}, { times: 1 });
    await claimButton(page, 1, 2).click();
    await expect.poll(() => sent.length).toBe(1);

    await expect(claimButton(page, 1, 2)).toHaveCSS('box-shadow', 'none');
    for (const other of [claimButton(page, 2, 2), sendButton(page, BROTE), closeAllPets(page)]) {
      await expectDisabledStyle(other);
      await touch(other);
    }
    for (let times = 0; times < 3; times += 1) await page.keyboard.press('Escape');
    await page.goBack();
    await page.waitForTimeout(300);
    await expect(sheet).toBeVisible();
    await expect(retry(page)).toHaveCount(0);

    await page.clock.runFor(10_500);

    await expectSaidInside(page, LABELS.actionFailed);
    await button(allPets(page), LABELS.retry).click();
    await expectSaidInside(page, LABELS.eggAtHome);
    expect(sent[1]).toEqual(sent[0]);
  });

  test('E05-REQ-49: without a connection «Traer a casa» is disabled and sends nothing', async ({
    page,
  }) => {
    await withEggs(page, [adult(BROTE)]);
    const sent = claimsOf(page);
    await page.context().setOffline(true);
    await expectOfflineBand(page);

    await openWaiting(page);
    await expectDisabledStyle(claimButton(page, 1, 1));
    await touch(claimButton(page, 1, 1));

    await page.context().setOffline(false);
    await page.waitForTimeout(300);
    expect(sent).toEqual([]);
  });

  test('E05-REQ-49: «A casa» of one that rests goes on saying its own text with the house full', async ({
    page,
  }) => {
    await withEggs(page, [adult(BROTE), adult(MUSGO), egg(1), resting(NUBE)]);
    await openWaiting(page);
    const bring = button(allPets(page), LABELS.bringHome(NUBE));
    await settled(bring);

    await bring.click();

    await expectSaidInside(page, LABELS.homeFull);
    await expect(allPets(page).getByText(LABELS.sendOneToRest)).toHaveCount(0);
  });
});

test.describe('touches that come twice (D-E05-31, D-E05-53)', () => {
  test('E05-REQ-47: the prize takes no touch in its first 400 ms, and looks as always', async ({
    page,
  }) => {
    await page.clock.install();
    await aboutToWin(page);
    const sent = claimsOf(page);
    await stopTheClock(page);
    await careKey(page, 'clean').click();
    await untilThere(page, prize(page));

    const early = async () => {
      for (const one of [seeEgg(page), later(page)]) {
        await expect(one).toHaveCSS('border-top-style', 'solid');
        await expect(one).not.toHaveCSS('box-shadow', 'none');
      }
      await expect(seeEgg(page)).toBeFocused();
      await touchesInVain(page, [seeEgg(page), later(page), prize(page).getByRole('heading')]);
      await expect(prize(page)).toBeVisible();
    };
    await early();
    await page.clock.runFor(200);
    await early();
    expect(sent).toEqual([]);

    await page.clock.runFor(READY_MS);
    await seeEgg(page).click();
    await expect.poll(() => sent.length).toBe(1);
  });

  for (const [how, close, after] of [
    ['«Luego»', (page: Page) => later(page).click(), alt(BROTE)],
    ['«Ver huevo»', (page: Page) => seeEgg(page).click(), NEW_EGG],
    ['back', (page: Page) => page.goBack(), alt(BROTE)],
  ] as const) {
    test(`E05-REQ-47: once ${how} closes it, the bar takes no touch for 400 ms`, async ({
      page,
    }) => {
      await page.clock.install();
      await atPrize(page);
      await stopTheClock(page);

      await close(page);
      await untilThere(page, shown(page, after));
      await button(tabBar(page), LABELS.backpack).click();
      await page.clock.runFor(50);
      await expect(backpack(page)).toHaveCount(0);
      await expect(home(page)).toBeVisible();

      await page.clock.runFor(READY_MS);
      await button(tabBar(page), LABELS.backpack).click();
      await untilThere(page, backpack(page));
    });
  }

  test('E05-REQ-47: the keyboard is not held by the bar', async ({ page }) => {
    await page.clock.install();
    await atPrize(page);
    await stopTheClock(page);
    await later(page).click();
    await untilThere(page, home(page));

    await button(tabBar(page), LABELS.backpack).focus();
    await page.keyboard.press('Enter');

    await untilThere(page, backpack(page));
  });

  test('E05-REQ-49: «Traer a casa» takes no touch in the first 400 ms of the sheet', async ({
    page,
  }) => {
    await page.clock.install();
    await withEggs(page, [adult(BROTE)]);
    const sent = claimsOf(page);
    await stopTheClock(page);

    await newsButton(page).dblclick();
    await untilThere(page, allPets(page));
    await touch(claimButton(page, 1, 1));
    await page.clock.runFor(200);
    await touch(claimButton(page, 1, 1));
    expect(sent).toEqual([]);
    await expect(claimButton(page, 1, 1)).toHaveCSS('border-top-style', 'solid');

    await page.clock.runFor(READY_MS);
    await claimButton(page, 1, 1).click();
    await expect.poll(() => sent.length).toBe(1);
  });

  test('E05-REQ-49 (D-E05-53): nor the next one in the 400 ms after another has come home', async ({
    page,
  }) => {
    await page.clock.install();
    await withEggs(page, [adult(BROTE)], [{}, {}]);
    const sent = claimsOf(page);
    await openWaiting(page);
    await settled(claimButton(page, 1, 2));
    await stopTheClock(page);
    await claimButton(page, 1, 2).click();
    await untilThere(page, claimButton(page, 1, 1));

    await touch(claimButton(page, 1, 1));
    await page.clock.runFor(200);
    await touch(claimButton(page, 1, 1));
    await page.clock.runFor(50);
    expect(sent).toHaveLength(1);

    await page.clock.runFor(READY_MS);
    await claimButton(page, 1, 1).click();
    await expect.poll(() => sent.length).toBe(2);
    expect(sent[1]?.path).not.toBe(sent[0]?.path);
  });

  for (const [what, gone, text] of [
    ['`already_claimed`', claimElsewhere, LABELS.alreadyClaimed],
    ['`not_found`', eggGone, LABELS.hasChanged],
  ] as const) {
    test(`E05-REQ-49 (D-E05-53): nor the next one in the 400 ms after ${what} has taken a row away`, async ({
      page,
    }) => {
      await page.clock.install();
      const [first] = await withEggs(page, [adult(BROTE)], [{}, {}]);
      const sent = claimsOf(page);
      await openWaiting(page);
      await settled(claimButton(page, 1, 2));
      await stopTheClock(page);
      gone(first);
      await claimButton(page, 1, 2).click();
      await untilThere(page, allPets(page).getByText(text).first());

      await touch(claimButton(page, 1, 1));
      await page.clock.runFor(150);
      await touch(claimButton(page, 1, 1));
      await page.clock.runFor(50);
      expect(sent).toHaveLength(1);

      await page.clock.runFor(READY_MS);
      await claimButton(page, 1, 1).click();
      await expect.poll(() => sent.length).toBe(2);
    });
  }

  for (const [what, open, target] of [
    ['«Ver huevo»', (page: Page) => atPrize(page), seeEgg],
    [
      '«Traer a casa»',
      async (page: Page) => {
        await withEggs(page, [adult(BROTE)]);
        await openWaiting(page);
      },
      (page: Page) => claimButton(page, 1, 1),
    ],
  ] as const) {
    test(`E05-REQ-47, E05-REQ-49: two touches on ${what} send one command`, async ({ page }) => {
      await open(page);
      await settled(target(page));
      const sent = claimsOf(page);

      // Both before the page can paint.
      await target(page).evaluate((element: HTMLElement) => {
        element.click();
        element.click();
      });

      await expect.poll(() => petCount()).toBe(2);
      await page.waitForTimeout(300);
      expect(sent).toHaveLength(1);
      expect(petCount()).toBe(2);
    });
  }
});

test.describe('layout', () => {
  const boxOf = async (target: Locator) => {
    const box = await target.boundingBox();
    if (!box) throw new Error('it is not on screen');
    return box;
  };

  for (const [width, height] of [
    [360, 740],
    [320, 480],
    [1280, 800],
  ] as const) {
    for (const [what, pets, main, text] of [
      ['with room', [adult(BROTE)], seeEgg, null],
      [
        'with the house full',
        [adult(BROTE), adult(MUSGO), adult(NUBE)],
        myPets,
        LABELS.sendOneToRest,
      ],
    ] as const) {
      test(`E05-REQ-47, E05-REQ-48: at ${width}×${height}, the prize ${what}`, {
        tag: '@desktop',
      }, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await atPrize(page, ...pets);
        const frame = await boxOf(prize(page));

        // It opens with its title in view, although the focus is further down.
        await expect(prizeTitle(page)).toBeInViewport({ ratio: 1 });
        await expect(main(page)).toBeFocused();
        expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);

        const parts = [
          prizeTitle(page),
          prizeEgg(page),
          prize(page).getByText(LABELS.becauseStreak, { exact: true }),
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
        expect(await pageHeight(page), 'nothing scrolls').toBe(height);
        for (const part of parts) await expect(part).toBeInViewport({ ratio: 1 });
        for (const one of [main(page), later(page)]) await expectInSight(one);
        for (const part of parts.filter((_, at) => at !== 1)) {
          await bringIntoView(part);
          await expectUncut(part);
        }
        for (const one of [main(page), later(page)]) {
          await bringIntoView(one);
          await expectInSight(one);
          const box = await boxOf(one);
          expect(box.height).toBeGreaterThanOrEqual(48);
          const room = await prize(page).evaluate((element) => {
            const { paddingLeft, paddingRight } = getComputedStyle(element);
            return (
              element.clientWidth - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight)
            );
          });
          expect(Math.abs(box.width - room), 'it takes the whole width').toBeLessThanOrEqual(1);
        }
        await expectRoom(page);

        // As wide as the other screens, and centred.
        const middle = await page.evaluate(() => document.documentElement.clientWidth / 2);
        expect(Math.abs(frame.x + frame.width / 2 - middle)).toBeLessThanOrEqual(1);
        await later(page).click();
        await expect(home(page)).toBeVisible();
        expect((await boxOf(page.getByRole('main'))).width).toBe(frame.width);
      });
    }

    test(`E05-REQ-47: at ${width}×${height}, «Reintentar» of the prize comes whole into view with its message`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await atPrize(page);
      await failNext(page, CLAIM, null);

      await seeEgg(page).click();

      await expect(retry(page)).toBeFocused();
      await expectInSight(retry(page));
      await expectInSight(prize(page).getByText(LABELS.actionFailed).first());
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
    });

    test(`E05-REQ-49: at ${width}×${height}, «Traer a casa» with the house full leaves no heading half hidden`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await withEggs(page, [adult(BROTE), egg(1), egg(2)]);
      const sheet = await openWaiting(page);
      await settled(claimButton(page, 1, 1));

      await claimButton(page, 1, 1).click();

      await expectSaidInside(page, LABELS.waitUntilGrown);
      await expectInSight(waitingRows(page).first());
      expect(await cutHeadings(sheet)).toEqual([]);
    });

    test(`E05-REQ-49: at ${width}×${height}, what is said of an egg that waits hides neither its row nor «Reintentar»`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await withEggs(
        page,
        [adult(BROTE), adult(MUSGO), egg(1), resting(NUBE), resting('Copo')],
        [{}, { reason: 'evolve' }, {}],
      );
      const sheet = await openWaiting(page);
      expect(await sheet.evaluate((one) => one.scrollWidth - one.clientWidth)).toBe(0);
      const row = waitingRows(page).nth(2);
      for (const text of [LABELS.egg, LABELS.becauseStreak]) {
        const line = row.getByText(text, { exact: true });
        await bringIntoView(line);
        await expectUncut(line);
      }
      const its = await boxOf(claimButton(page, 3, 3));
      expect(Math.min(its.width, its.height)).toBeGreaterThanOrEqual(48);
      await failNext(page, CLAIM, null);

      await claimButton(page, 3, 3).click();

      await expectSaidInside(page, LABELS.actionFailed);
      for (const one of [retry(page), sheet.getByText(LABELS.actionFailed).first(), row]) {
        await expectInSight(one);
      }
      await retry(page).click();
      await expectSaidInside(page, LABELS.sendOneToRest);
      await expectInSight(sheet.getByText(LABELS.sendOneToRest).first());
      await expectInSight(row);
    });
  }
});

test.describe('keyboard and colours', () => {
  test('E05-REQ-47, E05-REQ-49: the whole journey with the keyboard', { tag: '@desktop' }, async ({
    page,
  }) => {
    await aboutToWin(page, adult(BROTE), baby(MUSGO), egg(1));
    await careKey(page, 'clean').focus();
    await page.keyboard.press('Enter');
    await prizeReady(page, myPets);
    await expect(myPets(page)).toBeFocused();
    await expect(myPets(page), 'its ring is seen').toHaveCSS('outline-style', 'solid');
    await page.keyboard.press('Tab');
    await expect(later(page)).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Enter');

    await expect(closeAllPets(page)).toBeFocused();
    await expectNothingBehind(allPets(page));
    await expectFocusKept(page, allPets(page), 6);
    await tabTo(page, claimButton(page, 1, 1));
    await settled(claimButton(page, 1, 1));
    await page.keyboard.press('Enter');
    await expectSaidInside(page, LABELS.sendOneToRest);
    await expect(claimButton(page, 1, 1)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(newsButton(page)).toBeFocused();
  });

  test('E05-REQ-47: with room, Enter shows the egg and Esc leaves it waiting', {
    tag: '@desktop',
  }, async ({ page }) => {
    await atPrize(page);
    await expect(seeEgg(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(newsButton(page)).toBeVisible();

    await tabTo(page, newsButton(page));
    await page.keyboard.press('Enter');
    await tabTo(page, claimButton(page, 1, 1));
    await settled(claimButton(page, 1, 1));
    await page.keyboard.press('Space');
    await expect(sendButton(page, LABELS.egg)).toBeFocused();
    await expectSaidInside(page, LABELS.eggAtHome);
  });

  test('E05-REQ-47, E05-REQ-49: with forced colours the buttons, the card and the mark are told apart', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await atPrize(page, adult(BROTE), adult(MUSGO), adult(NUBE));

    const card = prize(page).getByText(LABELS.sendOneToRest, { exact: true });
    for (const [what, target] of [
      ['«Mis Carogotchis»', myPets(page)],
      ['«Luego»', later(page)],
      ['the card', card.locator('xpath=ancestor-or-self::*[contains(@class, "card")]')],
    ] as const) {
      const line = await target.evaluate((element) => {
        const { borderTopStyle, borderTopWidth } = getComputedStyle(element);
        return borderTopStyle !== 'none' && Number.parseFloat(borderTopWidth) > 0;
      });
      expect(line, `${what} has a line of its own`).toBe(true);
    }
    await later(page).click();
    await expect(giftMark(page)).toBeVisible();
    const paint = await giftMark(page).evaluate((mark) => {
      const fills = [...mark.querySelectorAll('rect')].map((rect) => getComputedStyle(rect).fill);
      const button = mark.closest('button') as HTMLElement;
      return { fills: [...new Set(fills)], behind: getComputedStyle(button).backgroundColor };
    });
    expect(paint.fills.length, 'the mark keeps its drawing').toBeGreaterThan(1);
    expect(paint.fills.some((fill) => fill !== paint.behind)).toBe(true);
    await expect(newsButton(page)).toBeVisible();
  });
});
