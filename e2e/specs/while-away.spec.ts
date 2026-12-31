/**
 * Story 8.2: whoever comes back sees what has happened while they were away. Screens and the list of
 * tests in `apps/api/test/CONTRACTS-8.2.md`, whose rules go from R327 to R367; steps in
 * `support/while-away.ts`; texts in `support/labels.ts`. What the pure functions of the web decide is in
 * `apps/api/test/node/while-away.test.ts`, and here there is one case of each.
 */
import { announced, failure, loseAnswer, retry, said } from '../support/adoption';
import {
  backpack,
  backpackTab,
  expectBar,
  homeTab,
  stopTheClock,
  wallTab,
  watchFor,
} from '../support/backpack';
import { careKey } from '../support/care';
import { everyWord } from '../support/carodex';
import { type Credentials, freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import {
  bringIntoView,
  choose as choosePet,
  petButton,
  shown,
  thumbnail,
  touch,
  touchesInVain,
} from '../support/collection';
import {
  addFamily,
  addMembers,
  type FactSeed,
  forgetFacts,
  giveDateWithEgg,
  giveFacts,
  giveItems,
  givePet,
  givePets,
  giveUses,
  makeFamilyAdmin,
  markAsSeen,
  markOf,
  removeFamily,
} from '../support/database';
import { CATALOGUE, eggRow } from '../support/eggs';
import { button, chooseTwice, reachPinPad, tabTo, typePin } from '../support/entry';
import { expectOfflineBand } from '../support/entry-notices';
import {
  expectUncut,
  headingOne,
  join,
  FAMILY as NEW_FAMILY,
  openMe,
  reachProfiles,
  scrollTop,
  sidewaysScroll,
} from '../support/families';
import {
  drawingOfDate,
  expectFriendship,
  PRIZE_HOLD_MS,
  running,
  visit,
  watchHearts,
} from '../support/friendship';
import { LABELS } from '../support/labels';
import { comeBackToTheApp, expectInSight, RATE_LIMITED } from '../support/pin-session';
import { layer, layers, sprite } from '../support/scene';
import { holdOne } from '../support/scene-states';
import {
  asleep,
  boxOf,
  EMOTE,
  EMOTES,
  emoteOption,
  emoteSheet,
  FAMILY,
  families,
  GIL,
  HOLD_MS,
  helpAnswered,
  helpKey,
  helpsReady,
  IRIS,
  linesLeft,
  memberIdOf,
  NOA,
  OTHER_FAMILY,
  openClan,
  openVisit,
  PIN,
  petIdNamed,
  petNamed,
  refuseSend,
  requestsOf,
  SIZES,
  sendAway,
  sendsOf,
  sendsWritten,
  sick,
  unfold,
  visitMain,
  well,
} from '../support/social';
import { expect, type Locator, type Page, test } from '../support/test';
import {
  closeSessionsOf,
  expectFocusKept,
  FOOD,
  gilEnters,
  untilThere,
} from '../support/use-items';
import {
  choose as chooseSegment,
  coloursIn,
  expectSegment,
  lookAgain,
  openWall,
  seenText,
  segment,
  wallDrawing,
  wallIcon,
  wallIconDrawing,
  whose,
} from '../support/wall';
import {
  anyStep,
  atPin,
  awayReads,
  awayReady,
  awayTaken,
  backAway,
  comeIn,
  countIn,
  dateStep,
  eggStep,
  expectCasa,
  expectCounts,
  expectOverCasa,
  expectReply,
  goOnKey,
  goThrough,
  howTheyAre,
  marksSent,
  okayAway,
  people,
  peopleShown,
  personRow,
  replyKey,
  replyOf,
  SEEN,
  seeAllKey,
  seeEggKey,
  settled,
  skipKey,
  summary,
  summaryTitle,
  WHILE_AWAY,
  type WhileAwayResponse,
} from '../support/while-away';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

let credentials: Credentials;
test.beforeEach(async ({ request, baseURL }) => {
  // Starts the Clan on an empty database.
  credentials = await freshClanAdmin(request, baseURL as string);
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [NOA, GIL], PIN);
  addFamily(OTHER_FAMILY.name, OTHER_FAMILY.code);
  addMembers(OTHER_FAMILY.name, [IRIS], PIN);
  forgetFacts();
});
test.afterEach(() => {
  removeFamily(FAMILY.name);
  removeFamily(OTHER_FAMILY.name);
});

/** `BRISA` and `NUBE` are of Iris, who comes back; `MUSGO`, of Noa, and `ZARZA`, of Gil. */
const [BRISA, NUBE, MUSGO, ZARZA] = ['Brisa', 'Nube', 'Musgo', 'Zarza'] as const;
/** That of a friendship, whose drawing is told from that of the others. */
const FRIENDLY = CATALOGUE.find(
  ({ origin }) => origin === 'friendship',
) as (typeof CATALOGUE)[number];
const HOLA = EMOTES[0] as (typeof EMOTES)[number];
/** More than any Clan day lasts. */
const A_DAY_LATER = 26 * 3_600_000;

type Refusal = NonNullable<Parameters<typeof refuseSend>[2]>;

const toBrisa = { owner: IRIS, pet: BRISA } as const;
const visitOf = (actor: string): FactSeed => ({ type: 'visit.made', actor, ...toBrisa });
const giftOf = (actor: string): FactSeed => ({ type: 'interaction.gift', actor, ...toBrisa });
/** Of Musgo with Brisa, which left them with those hearts. */
const dateOf = (level: number): FactSeed => ({
  type: 'interaction.date',
  actor: NOA,
  other: MUSGO,
  payload: { points: 20, level },
  ...toBrisa,
});

/** Everybody has somebody. */
function pets() {
  givePet(IRIS, well(BRISA));
  givePet(NOA, well(MUSGO));
  givePet(GIL, well(ZARZA));
}

/** Two visits, of Gil and then of Noa: a summary with two rows, and no other step. */
function twoVisits() {
  pets();
  giveFacts([visitOf(GIL)]);
  giveFacts([visitOf(NOA)]);
}

/** A date that gives an egg and as many more dates as levels. Returns the grant of the egg. */
function eggAndDates(...levels: number[]) {
  pets();
  const grant = giveDateWithEgg(
    { actor: NOA, ...toBrisa, other: MUSGO, payload: { points: 20, level: 5 } },
    FRIENDLY.id,
  );
  for (const level of levels) giveFacts([dateOf(level)]);
  return grant;
}

/** With the summary on the screen, which takes a touch. Gives the answer that opened it. */
async function atSummary(page: Page): Promise<WhileAwayResponse> {
  const answer = awayTaken(page);
  answer.catch(() => {});
  await comeIn(page);
  await goThrough(page);
  return answer;
}

/** From the summary to the sheet of that person, and one touch that sends. */
async function reply(page: Page, name: string, left = 5) {
  await replyKey(page, name, left).click();
  await expect(emoteSheet(page)).toBeVisible();
  // Its six take no touch at first (R115).
  await awayReady(page);
  await emoteOption(page, HOLA.name).click();
  await expect(emoteSheet(page)).toHaveCount(0);
}

test('E08-REQ-41, E08-REQ-45, E08-REQ-48, E08-REQ-51: un Miembro que vuelve ve quién visitó y ayudó a su Carogotchi y, tras «¡Vale!», no vuelve a salir', {
  tag: '@ci',
}, async ({ page, browser, baseURL }) => {
  await visit(page, { visited: sick(BRISA) });
  const answer = helpAnswered(page);
  await helpKey(page, 'feed').click();
  await answer;

  const context = await browser.newContext({ baseURL: baseURL as string });
  try {
    await useOwnAddress(context, baseURL as string);
    const owner = await context.newPage();
    const { upToSeq } = await atSummary(owner);
    await expectOverCasa(owner);
    await expect(people(owner)).toHaveCount(1);
    await expect(personRow(owner, NOA).getByText(NOA, { exact: true })).toBeVisible();
    await expectCounts(personRow(owner, NOA), { visit: 1, help: 1 });
    await expect(
      howTheyAre(owner).getByRole('img', { name: petNamed(BRISA, 'está malito'), exact: true }),
    ).toBeVisible();
    expect(markOf(IRIS), 'opening it marks nothing').toBe(0);

    await okayAway(owner).click();

    await expectCasa(owner);
    expect(markOf(IRIS)).toBe(upToSeq);
    const again = awayTaken(owner);
    await owner.reload();
    expect((await again).people).toEqual([]);
    await expectCasa(owner);
    await expect(shown(owner, petNamed(BRISA, 'está malito'))).toBeVisible();
  } finally {
    await context.close();
  }
});

test.describe('when it is asked for (R346, R347)', () => {
  test('E08-REQ-41, E08-REQ-42: Casa is not painted before the answer, and without news it opens and marks nothing', async ({
    page,
  }) => {
    pets();
    const reads = awayReads(page);
    const marks = marksSent(page);
    const answer = await holdOne(page, WHILE_AWAY, { server: true });
    await comeIn(page);
    await answer.reached;
    await expect(page.getByText(LABELS.loading).first()).toBeVisible();
    await page.waitForTimeout(500);
    await expectOverCasa(page);
    await expect(page.getByText(BRISA)).toHaveCount(0);

    answer.release();

    await expectCasa(page);
    expect(reads, 'once, and it renews the session').toEqual([undefined]);
    expect(marks).toEqual([]);
    expect(markOf(IRIS)).toBe(0);
  });

  for (const [how, spoil] of [
    [
      'the server fails',
      (page: Page) =>
        page.route(`**${WHILE_AWAY}`, (route) => route.fulfill(failure(500, 'internal'))),
    ],
    ['the network fails', (page: Page) => page.route(`**${WHILE_AWAY}`, (route) => route.abort())],
    [
      'it is of another profile',
      (page: Page) =>
        page.route(`**${WHILE_AWAY}`, async (route) => {
          const response = await route.fetch();
          const json = { ...(await response.json()), memberId: memberIdOf(NOA) };
          await route.fulfill({ response, json });
        }),
    ],
  ] as const) {
    test(`E08-REQ-42 (R347, D-E08-34): when ${how}, Casa opens and says nothing; coming back asks again`, async ({
      page,
    }) => {
      twoVisits();
      await spoil(page);
      await comeIn(page);

      await expectCasa(page);
      await expect(shown(page, petNamed(BRISA))).toBeVisible();
      await page.waitForTimeout(300);
      await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
      await expect(retry(page)).toHaveCount(0);
      expect(markOf(IRIS)).toBe(0);

      // Without any answer it is as if the day had changed.
      await page.unroute(`**${WHILE_AWAY}`);
      await lookAgain(page);
      await expect(summary(page)).toBeVisible();
    });
  }

  test('E08-REQ-42 (R347): after 10 s Casa opens, and an answer that comes later is dropped', async ({
    page,
  }) => {
    await page.clock.install();
    twoVisits();
    const answer = await holdOne(page, WHILE_AWAY, { server: true });
    await comeIn(page);
    await answer.reached;
    await page.clock.runFor(8000);
    await expectOverCasa(page);

    await page.clock.runFor(2500);
    await expectCasa(page);
    answer.release();

    await page.waitForTimeout(500);
    await expectCasa(page);
    expect(markOf(IRIS)).toBe(0);
  });

  test('E08-REQ-69 (R346): going back to «Yo» after the session ended asks for nothing; to Casa, and a reload, do', async ({
    page,
  }) => {
    pets();
    const reads = awayReads(page);
    await comeIn(page);
    await expectCasa(page);
    await openMe(page);
    giveFacts([visitOf(NOA)]);
    closeSessionsOf(IRIS);
    await comeBackToTheApp(page);
    await expect(button(page, LABELS.erase)).toBeVisible();

    await typePin(page, PIN);

    await expect(headingOne(page, LABELS.me)).toBeVisible();
    await page.waitForTimeout(300);
    expect(reads).toHaveLength(1);

    await page.reload();
    await expect(summary(page)).toBeVisible();
    expect(reads).toHaveLength(2);
    await awayReady(page);
    await backAway(page).click();
    await expectCasa(page);
    closeSessionsOf(IRIS);
    await comeBackToTheApp(page);
    await expect(button(page, LABELS.erase)).toBeVisible();
    await typePin(page, PIN);
    await expect(summary(page)).toBeVisible();
    expect(reads).toEqual([undefined, undefined, undefined]);
  });

  test('E08-REQ-69 (R346, D-E08-40): after a new PIN it is asked for, and after «Aquí no se puede pasar», not', async ({
    page,
  }) => {
    const reads = awayReads(page);
    await reachPinPad(page, credentials);
    await typePin(page, credentials.temporaryPin);
    await expect(headingOne(page, LABELS.chooseNewPin)).toBeVisible();
    expect(reads, 'not with a temporary one').toEqual([]);
    await chooseTwice(page, PIN);
    await expectCasa(page);
    expect(reads).toEqual([undefined]);
    await page.route('**/api/admin/families', (route) => route.fulfill(failure(403, 'forbidden')));
    await openMe(page);
    await button(page, LABELS.administerClan).click();
    await expect(page.getByText(LABELS.noEntry)).toBeVisible();

    await button(page, LABELS.home).click();

    await expectCasa(page);
    await page.waitForTimeout(300);
    expect(reads).toHaveLength(1);
  });

  test('E08-REQ-69 (R346, D-E08-40): a new profile asks for it too, and has nothing to be told', async ({
    page,
  }) => {
    addFamily(NEW_FAMILY.name, NEW_FAMILY.code);
    try {
      const reads = awayReads(page);
      await reachProfiles(page);
      await join(page, 'Sol', PIN);

      await expectCasa(page);
      expect(reads).toEqual([undefined]);
    } finally {
      removeFamily(NEW_FAMILY.name);
    }
  });

  test('E08-REQ-69 (R346): going back to a tab, a visit or administration after the session ended asks for nothing', async ({
    page,
  }) => {
    pets();
    makeFamilyAdmin(IRIS);
    const reads = awayReads(page);
    await comeIn(page);
    await expectCasa(page);
    giveFacts([visitOf(NOA)]);
    const comeBack = async (place: Locator) => {
      await expect(place).toBeVisible();
      closeSessionsOf(IRIS);
      await comeBackToTheApp(page);
      await expect(button(page, LABELS.erase)).toBeVisible();
      await typePin(page, PIN);
      await expect(place).toBeVisible();
      await page.waitForTimeout(300);
      expect(reads).toHaveLength(1);
    };

    await backpackTab(page).click();
    await comeBack(backpack(page));

    await openClan(page);
    await unfold(page, FAMILY.name, NOA);
    await openVisit(page, families(page).getByRole('button', { name: MUSGO }).first(), MUSGO);
    await comeBack(visitMain(page, MUSGO));

    await helpsReady(page);
    await homeTab(page).click();
    await expectCasa(page);
    await openMe(page);
    await button(page, LABELS.myFamily).click();
    await comeBack(headingOne(page, LABELS.myFamily));
  });

  test('E08-REQ-69 (R346, D-E08-40): when the web starts again with another profile, it is asked for them', async ({
    page,
  }) => {
    pets();
    await comeIn(page, NOA, FAMILY.code);
    await expectCasa(page);
    await gilEnters(page, GIL);
    giveFacts([{ type: 'visit.made', actor: IRIS, owner: GIL, pet: ZARZA }]);
    const answer = awayTaken(page);
    answer.catch(() => {});
    await page.unroute('**/api/me');

    await comeBackToTheApp(page);

    expect((await answer).memberId).toBe(memberIdOf(GIL));
    await expect(summary(page)).toBeVisible();
    await expectCounts(personRow(page, IRIS), { visit: 1 });
  });
});

test.describe('coming back to the app (R349)', () => {
  test('E08-REQ-70, E08-REQ-71: not on the same day; on another one, once, over Casa and without a loading screen', async ({
    page,
  }) => {
    await page.clock.install();
    pets();
    const reads = awayReads(page);
    await comeIn(page);
    await expectCasa(page);
    giveFacts([visitOf(NOA)]);
    await lookAgain(page);
    await page.waitForTimeout(300);
    expect(reads, 'the same day').toHaveLength(1);
    const ever = await watchFor(page, [LABELS.loading]);

    await page.clock.fastForward(A_DAY_LATER);
    await lookAgain(page);

    await expect(summary(page)).toBeVisible();
    await expectOverCasa(page);
    expect(await ever()).toEqual([]);
    expect(reads).toEqual([undefined, 'auto']);

    await page.goBack();
    await expectCasa(page);
    await lookAgain(page);
    await page.waitForTimeout(300);
    expect(reads, 'that answer is of today').toHaveLength(2);
    await expectCasa(page);
  });

  test('E08-REQ-71: neither from another tab nor with a sheet open, and then yes', async ({
    page,
  }) => {
    await page.clock.install();
    pets();
    // With something to eat, «Comer» asks what: without it, it feeds at once.
    giveItems(IRIS, { [FOOD.id]: 1 });
    const reads = awayReads(page);
    await comeIn(page);
    await expectCasa(page);
    giveFacts([visitOf(NOA)]);
    await backpackTab(page).click();
    await expect(backpack(page)).toBeVisible();
    await page.clock.fastForward(A_DAY_LATER);
    await lookAgain(page);
    await page.waitForTimeout(300);
    expect(reads, 'in Mochila').toHaveLength(1);

    await homeTab(page).click();
    await expectCasa(page);
    await careKey(page, 'feed').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await lookAgain(page);
    await page.waitForTimeout(300);
    expect(reads, 'with a sheet').toHaveLength(1);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await lookAgain(page);

    await expect(summary(page)).toBeVisible();
    expect(reads).toHaveLength(2);
  });

  test('E08-REQ-71 (R349, PINNED): if something has been opened by the time it is answered, it is dropped, and still to be asked for', async ({
    page,
  }) => {
    await page.clock.install();
    pets();
    giveItems(IRIS, { [FOOD.id]: 1 });
    await comeIn(page);
    await expectCasa(page);
    giveFacts([visitOf(NOA)]);
    await page.clock.fastForward(A_DAY_LATER);
    const answer = await holdOne(page, WHILE_AWAY, { server: true });
    await lookAgain(page);
    await answer.reached;
    await expectCasa(page);
    await careKey(page, 'feed').click();
    await expect(page.getByRole('dialog')).toBeVisible();

    answer.release();

    await page.waitForTimeout(500);
    await expect(anyStep(page)).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await lookAgain(page);
    await expect(summary(page)).toBeVisible();
  });

  test('E08-REQ-70 (R349): not while a care waits for its answer, and then yes', async ({
    page,
  }) => {
    await page.clock.install();
    pets();
    const reads = awayReads(page);
    await comeIn(page);
    await expectCasa(page);
    giveFacts([visitOf(NOA)]);
    await page.clock.fastForward(A_DAY_LATER);
    const care = await holdOne(page, '/api/carogotchis/*/care');
    await careKey(page, 'clean').click();
    await care.reached;
    await lookAgain(page);
    await page.waitForTimeout(300);
    expect(reads).toHaveLength(1);

    care.release();
    await expect(layer(page, 'bubbles')).toBeVisible();
    await lookAgain(page);

    await expect(summary(page)).toBeVisible();
    expect(reads).toHaveLength(2);
  });

  test('E08-REQ-71 (R373): an answer without news counts as read, also if something has been opened meanwhile', async ({
    page,
  }) => {
    await page.clock.install();
    pets();
    giveItems(IRIS, { [FOOD.id]: 1 });
    const reads = awayReads(page);
    await comeIn(page);
    await expectCasa(page);
    await page.clock.fastForward(A_DAY_LATER);
    const answer = await holdOne(page, WHILE_AWAY, { server: true });
    await lookAgain(page);
    await answer.reached;
    await careKey(page, 'feed').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    answer.release();
    await page.waitForTimeout(500);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await lookAgain(page);

    await page.waitForTimeout(300);
    expect(reads).toEqual([undefined, 'auto']);
    await expectCasa(page);
  });
});

test.describe('the steps (R351 to R354)', () => {
  test('E08-REQ-43, E08-REQ-44: an egg, its date, two more and the summary; nothing is sent, brought home nor said of a level', async ({
    page,
  }) => {
    const grant = eggAndDates(2, 3);
    const { posts } = requestsOf(page);
    await comeIn(page);

    await expect(eggStep(page)).toBeVisible();
    await expectOverCasa(page);
    const levels = [1, 2, 3, 4, 5].map((level) => LABELS.leveledUp(level));
    const ever = await watchFor(page, [...levels, LABELS.later, FRIENDLY.name]);
    await expect(
      eggStep(page).getByRole('heading', { level: 1, name: LABELS.friendshipEgg, exact: true }),
    ).toBeVisible();
    await expect(
      eggStep(page).getByRole('img', { name: LABELS.friendshipEggAlt, exact: true }),
    ).toBeVisible();
    await expect(sprite(eggStep(page))).toHaveAttribute('data-species', FRIENDLY.id);
    await expect(
      eggStep(page).getByText(LABELS.areFriends(BRISA, MUSGO), { exact: true }),
    ).toBeVisible();
    expect(await everyWord(page), 'no Species is heard either').not.toContain(FRIENDLY.name);
    await settled(seeEggKey(page));
    // None goes on by itself.
    await page.waitForTimeout(1500);
    const beforeDates = posts().filter(({ path }) => !/login|redeem/.test(path));
    await seeEggKey(page).click();

    for (const level of [5, 2, 3]) {
      await expect(announced(page, LABELS.dateHeard(BRISA, MUSGO, level))).toBeAttached();
      await expect(drawingOfDate(page, BRISA, MUSGO), 'one’s own goes first').toBeVisible();
      await expect(
        dateStep(page).getByText(LABELS.closerFriends(BRISA, MUSGO), { exact: true }).first(),
      ).toBeVisible();
      await expectFriendship(page, level);
      await expect(button(dateStep(page), LABELS.okay)).toHaveCount(0);
      const [back, title, next, skip] = [
        await boxOf(backAway(page)),
        await boxOf(headingOne(page, LABELS.dateScene)),
        await boxOf(goOnKey(page)),
        // Also in the last one.
        await boxOf(skipKey(page)),
      ];
      expect(back.y).toBeLessThan(title.y);
      expect(next.y).toBeGreaterThan(title.y);
      expect(skip.y).toBeGreaterThanOrEqual(next.y + next.height);
      await settled(goOnKey(page));
      await goOnKey(page).click();
    }

    await expect(summary(page)).toBeVisible();
    await expectCounts(personRow(page, NOA), { date: 3 });
    expect(await ever()).toEqual([]);
    expect(beforeDates).toEqual([]);
    expect(posts().filter(({ path }) => !/login|redeem/.test(path))).toEqual([]);
    expect(eggRow(grant)).toMatchObject({ status: 'pending' });
    expect(markOf(IRIS)).toBe(0);
  });

  test('E08-REQ-44 (R354): each date starts its hearts again, and «Saltar» leaves out all that are left', async ({
    page,
  }) => {
    pets();
    for (const level of [3, 3, 4]) giveFacts([dateOf(level)]);
    await comeIn(page);
    await expect(dateStep(page)).toBeVisible();
    await expectFriendship(page, 3);
    const hearts = await watchHearts(page);
    await settled(goOnKey(page));

    await goOnKey(page).click();

    // The same pair with the same hearts, from none of them once more.
    await expect
      .poll(async () => (await hearts()).map(({ full }) => full).slice(-4))
      .toEqual([0, 1, 2, 3]);
    await settled(skipKey(page));
    await skipKey(page).click();
    await expect(summary(page)).toBeVisible();
    await expectCounts(personRow(page, NOA), { date: 3 });
  });

  test('E08-REQ-44 (R353, R354, R366): with less motion the egg is still, and a date is its still image', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    eggAndDates();
    await comeIn(page);
    await expect(eggStep(page)).toBeVisible();
    expect(await running(eggStep(page))).toBe(0);
    await settled(seeEggKey(page));

    await seeEggKey(page).click();

    await expectFriendship(page, 5);
    expect(await running(dateStep(page))).toBe(0);
    await expect(dateStep(page).getByText(LABELS.hearts(5), { exact: true }).first()).toBeVisible();
    await settled(goOnKey(page));
    await goOnKey(page).click();
    await expect(summary(page)).toBeVisible();
    expect(await running(summary(page))).toBe(0);
  });

  test('E08-REQ-43 (R353): with one that is not seen now, the egg has only its title, and no date is shown', async ({
    page,
  }) => {
    eggAndDates();
    sendAway(MUSGO);
    await comeIn(page);
    await expect(eggStep(page)).toBeVisible();
    await expect(eggStep(page).getByText(/son amigos/)).toHaveCount(0);
    await expect(eggStep(page).getByText(/undefined|null/)).toHaveCount(0);
    await settled(seeEggKey(page));

    await seeEggKey(page).click();

    await expect(summary(page)).toBeVisible();
    await expectCounts(personRow(page, NOA), { date: 1 });
    await expect(replyOf(page, NOA)).toHaveCount(0);
  });

  test('E08-REQ-43, E08-REQ-44, E08-REQ-48 (R352, D-E08-38, R386): a second touch does nothing in any step, nor in Casa after them', async ({
    page,
  }) => {
    await page.clock.install();
    eggAndDates();
    const marks = marksSent(page);
    await atPin(page);
    await stopTheClock(page);
    await typePin(page, PIN);
    await untilThere(page, eggStep(page));
    // A date waits longer (R381).
    for (const [key, step, next, waits] of [
      [seeEggKey(page), eggStep(page), dateStep(page), [200, 400]],
      [goOnKey(page), dateStep(page), summary(page), [200, 700, 200]],
    ] as const) {
      for (const wait of waits) {
        await expect(key).toHaveAttribute('aria-disabled', 'true');
        await expect(key, 'it looks as always').toHaveCSS('border-top-style', 'solid');
        await touch(key);
        await key.press('Enter');
        await expect(step).toBeVisible();
        await page.clock.runFor(wait);
      }
      await settled(key);
      await key.click();
      await untilThere(page, next);
    }

    // The summary does not say that it waits, and the keyboard does not.
    expect(await okayAway(page).getAttribute('aria-disabled')).not.toBe('true');
    await touch(okayAway(page));
    await touch(replyKey(page, NOA));
    await page.clock.runFor(50);
    await expect(emoteSheet(page)).toHaveCount(0);
    expect(marks).toEqual([]);
    await replyKey(page, NOA).press('Enter');
    await untilThere(page, emoteSheet(page));
    await page.keyboard.press('Escape');
    await page.clock.runFor(PRIZE_HOLD_MS);
    await expect(emoteSheet(page)).toHaveCount(0);

    await okayAway(page).click();
    await untilThere(page, shown(page, petNamed(BRISA)));
    expect(marks).toHaveLength(1);
    await touch(backpackTab(page));
    // Its name opens the sheet to change it.
    await touch(button(page, BRISA));
    await page.clock.runFor(50);
    await expectCasa(page);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.clock.runFor(500);
    await backpackTab(page).click();
    await untilThere(page, backpack(page));
  });

  test('E08-REQ-43, E08-REQ-44 (R364, R384): a double touch moves no focus, so the next Enter skips and marks nothing', async ({
    page,
  }) => {
    await page.clock.install();
    eggAndDates(1, 2);
    const marks = marksSent(page);
    await atPin(page);
    await stopTheClock(page);
    await typePin(page, PIN);
    await untilThere(page, eggStep(page));
    await expect(seeEggKey(page)).toBeFocused();
    await touchesInVain(page, [backAway(page), headingOne(page, LABELS.friendshipEgg)]);
    await page.clock.runFor(HOLD_MS);
    await seeEggKey(page).click();
    await untilThere(page, dateStep(page));

    await expect(goOnKey(page)).toBeFocused();
    await touchesInVain(page, [
      skipKey(page),
      backAway(page),
      headingOne(page, LABELS.dateScene),
      goOnKey(page),
    ]);
    await page.clock.runFor(PRIZE_HOLD_MS);
    await skipKey(page).click();
    await untilThere(page, summary(page));

    await expect(summaryTitle(page)).toBeFocused();
    await touchesInVain(page, [okayAway(page), replyKey(page, NOA), backAway(page)]);
    await page.keyboard.press('Enter');
    await page.clock.runFor(PRIZE_HOLD_MS);
    await expect(summary(page)).toBeVisible();
    expect(marks).toEqual([]);

    await okayAway(page).click();
    await untilThere(page, shown(page, petNamed(BRISA)));
    await expect(petButton(page, petNamed(BRISA))).toBeFocused();
    await touchesInVain(page, [backpackTab(page), button(page, BRISA)]);
  });

  test('E08-REQ-44 (R352, R381): whoever touches again where «Ver huevo» was, slowly, still sees the dates', async ({
    page,
  }) => {
    await page.clock.install();
    eggAndDates(1, 2);
    await atPin(page);
    await stopTheClock(page);
    await typePin(page, PIN);
    await untilThere(page, eggStep(page));
    await page.clock.runFor(HOLD_MS);
    const { x, y, width, height } = await boxOf(seeEggKey(page));
    const finger = [x + width / 2, y + height / 2] as const;
    await seeEggKey(page).click();
    await untilThere(page, dateStep(page));
    const under = await boxOf(skipKey(page));
    expect(finger[1], 'control: «Saltar» is there').toBeGreaterThan(under.y);
    expect(finger[1]).toBeLessThan(under.y + under.height);

    for (const wait of [450, 450]) {
      await page.clock.runFor(wait);
      await page.mouse.click(...finger);
      await page.clock.runFor(20);
      await expect(dateStep(page)).toBeVisible();
    }

    await page.clock.runFor(100);
    await page.mouse.click(...finger);
    await untilThere(page, summary(page));
  });

  test('E08-REQ-48 (R352, R386): whoever touches again where «Saltar» was, slowly, marks nothing', async ({
    page,
  }) => {
    await page.clock.install();
    eggAndDates(1, 2);
    const marks = marksSent(page);
    await atPin(page);
    await stopTheClock(page);
    await typePin(page, PIN);
    await untilThere(page, eggStep(page));
    await page.clock.runFor(HOLD_MS);
    await seeEggKey(page).click();
    await untilThere(page, dateStep(page));
    await page.clock.runFor(PRIZE_HOLD_MS);
    const { x, y, width, height } = await boxOf(skipKey(page));
    const finger = [x + width / 2, y + height / 2] as const;
    await page.mouse.click(...finger);
    await untilThere(page, summary(page));
    const under = await boxOf(okayAway(page));
    expect(finger[1], 'control: «¡Vale!» is there').toBeGreaterThan(under.y);
    expect(finger[1]).toBeLessThan(under.y + under.height);

    for (const wait of [450, 450]) {
      await page.clock.runFor(wait);
      await page.mouse.click(...finger);
      await page.clock.runFor(20);
      await expect(summary(page)).toBeVisible();
      expect(marks).toEqual([]);
    }

    await page.clock.runFor(100);
    await page.mouse.click(...finger);
    await untilThere(page, shown(page, petNamed(BRISA)));
    expect(marks).toHaveLength(1);
  });

  test('E08-REQ-48 (R352, D-E08-38): with nothing before it, the summary takes no touch for its first 400 ms either', async ({
    page,
  }) => {
    await page.clock.install();
    twoVisits();
    const marks = marksSent(page);
    await atPin(page);
    await stopTheClock(page);
    await typePin(page, PIN);
    await untilThere(page, summary(page));

    await touch(okayAway(page));
    await touch(replyKey(page, NOA));
    await page.clock.runFor(50);

    await expect(emoteSheet(page)).toHaveCount(0);
    expect(marks).toEqual([]);
    await page.clock.runFor(400);
    await okayAway(page).click();
    await untilThere(page, shown(page, petNamed(BRISA)));
    expect(marks).toHaveLength(1);
  });

  for (const [how, leave] of [
    ['«Atrás»', (page: Page) => backAway(page).click()],
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E08-REQ-48, E08-REQ-69 (R350, D-E08-32): ${how} goes to Casa from each step and marks nothing; forward does not bring it back, and a reload does`, async ({
      page,
    }) => {
      eggAndDates();
      const marks = marksSent(page);
      await comeIn(page);
      for (const step of [eggStep, dateStep, summary]) {
        await expect(eggStep(page), 'it starts again').toBeVisible();
        if (step !== eggStep) {
          await settled(seeEggKey(page));
          await seeEggKey(page).click();
        }
        if (step === summary) {
          await settled(goOnKey(page));
          await goOnKey(page).click();
        }
        await expect(step(page)).toBeVisible();
        if (step === summary) await awayReady(page, { afterStep: true });
        else if (how === '«Atrás»') await settled(backAway(page));

        await leave(page);

        await expectCasa(page);
        await expect(petButton(page, petNamed(BRISA)), 'whichever way (R370)').toBeFocused();
        await page.goForward();
        await page.waitForTimeout(300);
        await expectCasa(page);
        await expect(layer(page, 'gift')).toHaveCount(0);
        await page.reload();
      }
      expect(marks).toEqual([]);
      expect(markOf(IRIS)).toBe(0);
    });
  }
});

test.describe('the summary (R355 to R358)', () => {
  test('E08-REQ-45, E08-REQ-46: a card for each person, in order, with what they did, and how one’s own are now', async ({
    page,
  }) => {
    givePets(IRIS, [well(BRISA), sick(NUBE), {}]);
    givePet(NOA, well(MUSGO));
    // Gil has nobody to answer to.
    giveFacts([visitOf(GIL), { ...giftOf(GIL), daysAgo: 3 }]);
    giveFacts([
      visitOf(NOA),
      { type: 'interaction.help', actor: NOA, ...toBrisa },
      { type: 'interaction.help', actor: NOA, ...toBrisa },
      giftOf(NOA),
      dateOf(1),
      { type: 'interaction.emote', actor: NOA, ...toBrisa },
      { type: 'interaction.emote', actor: NOA, ...toBrisa },
    ]);
    await atSummary(page);

    expect(await peopleShown(page)).toEqual([memberIdOf(NOA), memberIdOf(GIL)]);
    const noa = personRow(page, NOA);
    await expectCounts(noa, { visit: 1, help: 2, gift: 1, date: 1, emote: 2 });
    await expectCounts(personRow(page, GIL), { visit: 1, gift: 1 });
    for (const [what, icon] of [
      ['visit', 'wall-visit'],
      ['help', 'help-feed'],
      ['gift', 'gift'],
      ['date', 'date'],
      ['emote', 'emote'],
    ] as const) {
      const one = countIn(noa, what);
      await expect(wallIcon(one)).toHaveAttribute('data-wall-icon', icon);
      expect(await boxOf(wallIconDrawing(one))).toMatchObject({ width: 32, height: 32 });
    }
    expect(await boxOf(whose(noa).first())).toMatchObject({ width: 32, height: 32 });
    await expectReply(page, NOA, 5);
    await expect(replyOf(page, GIL)).toHaveCount(0);
    await expect(seeAllKey(page)).toHaveCount(0);

    const images = howTheyAre(page).getByRole('img');
    await expect(images).toHaveCount(3);
    for (const [at, name] of [
      petNamed(BRISA),
      petNamed(NUBE, 'está malito'),
      LABELS.egg,
    ].entries()) {
      await expect(images.nth(at)).toHaveAccessibleName(name);
    }
    await expect(sprite(howTheyAre(page))).toHaveCount(3);
    await expect(howTheyAre(page).getByRole('button')).toHaveCount(0);
    const words = await seenText(summary(page));
    for (const word of [BRISA, NUBE, LABELS.egg]) expect(words).toContain(word);
    expect(words, 'neither a day nor an hour').not.toMatch(/Hoy|Ayer|\d:\d|\bhace\b/i);

    const heights = [];
    for (const one of [
      backAway(page),
      summaryTitle(page),
      noa,
      personRow(page, GIL),
      howTheyAre(page),
      okayAway(page),
    ]) {
      heights.push((await boxOf(one)).y);
    }
    expect(heights).toEqual([...heights].sort((one, other) => one - other));
  });

  test('E08-REQ-46 (D-E08-36): with nobody at home there is no «Así están ahora»', async ({
    page,
  }) => {
    pets();
    giveFacts([visitOf(NOA)]);
    sendAway(BRISA);
    await atSummary(page);
    await expect(people(page)).toHaveCount(1);
    await expect(howTheyAre(page)).toHaveCount(0);
    await expect(summary(page).getByText(LABELS.howTheyAre)).toHaveCount(0);
  });

  test('E08-REQ-45 (R357): of six people, five rows; «Ver todo en el Muro» opens «Familia» at its top, in the place of this, and marks nothing', async ({
    page,
  }) => {
    await page.clock.install();
    const guests = ['Ana', 'Leo', 'Mar', 'Sol', 'Teo'].map((name) => `${name} 25`);
    addMembers(FAMILY.name, guests, PIN);
    pets();
    await comeIn(page);
    await expectCasa(page);
    // The Muro is left in «Clan».
    await openWall(page);
    await chooseSegment(page, 'clan');
    await homeTab(page).click();
    await expectBar(page, 'Casa');
    const everybody = [NOA, ...guests];
    for (const name of everybody) giveFacts([visitOf(name)]);
    await page.clock.fastForward(A_DAY_LATER);
    await lookAgain(page);
    await expect(summary(page)).toBeVisible();
    await awayReady(page);
    expect(await peopleShown(page)).toEqual([...guests].reverse().map(memberIdOf));
    expect(await seenText(summary(page)), 'nor how many are left').not.toMatch(/más/);

    await seeAllKey(page).click();

    await expectSegment(page, 'family');
    await expectBar(page, 'Muro');
    await expect(segment(page, 'family')).toBeFocused();
    expect(await scrollTop(page)).toBe(0);
    expect(markOf(IRIS)).toBe(0);
    await page.goBack();
    await expectCasa(page);
    await expect(layer(page, 'gift')).toHaveCount(0);
    await page.reload();
    await expect(summary(page)).toBeVisible();
  });
});

test.describe('«Responder» (R359, R360, R362)', () => {
  test('E08-REQ-47: one touch sends it to theirs and spends one use in every row, as many times as one likes', async ({
    page,
  }) => {
    twoVisits();
    giveUses(IRIS, 'emote', 1);
    await atSummary(page);
    for (const name of [NOA, GIL]) await expectReply(page, name, 4);
    const sent = sendsOf(page, 'emote');
    const reads = awayReads(page);

    for (const left of [4, 3]) {
      await reply(page, GIL, left);
      await expect(said(page, LABELS.emoteSent)).toBeVisible();
      for (const name of [NOA, GIL]) await expectReply(page, name, left - 1);
      await awayReady(page);
    }

    const [first, second] = sent;
    expect(first).toEqual({
      id: petIdNamed(ZARZA),
      commandId: expect.stringMatching(/^[0-9a-f-]{36}$/),
      memberId: memberIdOf(IRIS),
      emoteId: HOLA.id,
    });
    expect(second).toEqual({ ...first, commandId: expect.any(String) });
    expect(second?.commandId).not.toBe(first?.commandId);
    expect(sendsWritten(IRIS, 'emote')).toEqual({ uses: 3, facts: 2 });
    await expect(summary(page)).toBeVisible();
    expect(reads).toEqual([]);
    expect(markOf(IRIS), 'answering marks nothing').toBe(0);
  });

  test('E08-REQ-47: with none left it says «Vuelve mañana» and opens nothing', async ({ page }) => {
    twoVisits();
    giveUses(IRIS, 'emote', 5);
    await atSummary(page);
    const sent = sendsOf(page, 'emote');
    for (const name of [NOA, GIL]) await expectReply(page, name, 0);

    await touch(replyKey(page, NOA, 0));

    await expect(said(page, LABELS.comeBackTomorrow)).toBeVisible();
    await expect(announced(page, LABELS.comeBackTomorrow)).toBeAttached();
    await expect(emoteSheet(page)).toHaveCount(0);
    expect(sent).toEqual([]);
  });

  test('E08-REQ-47 (R360): spent on another device meanwhile: «Vuelve mañana», every row without uses, and nothing is read', async ({
    page,
  }) => {
    twoVisits();
    await atSummary(page);
    const reads = awayReads(page);
    giveUses(IRIS, 'emote', 5);

    await reply(page, NOA);

    await expect(said(page, LABELS.comeBackTomorrow)).toBeVisible();
    for (const name of [NOA, GIL]) await expectReply(page, name, 0);
    await expect(retry(page)).toHaveCount(0);
    expect(reads).toEqual([]);
  });

  test('E08-REQ-47 (R360, D-E08-33): theirs is gone: «Ha cambiado», the rows are read again without any date, and «¡Vale!» marks up to the first answer', async ({
    page,
  }) => {
    twoVisits();
    const { upToSeq } = await atSummary(page);
    const reads = awayReads(page);
    const marks = marksSent(page);
    sendAway(ZARZA);
    giveFacts([dateOf(2)]);
    const again = awayTaken(page);

    await reply(page, GIL);

    const newer = await again;
    expect(newer.upToSeq).toBeGreaterThan(upToSeq);
    await expect(said(page, LABELS.hasChanged)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    await expectCounts(personRow(page, NOA), { visit: 1, date: 1 });
    await expect(replyOf(page, GIL)).toHaveCount(0);
    // Its button is gone and its row is not (R369).
    await expect(personRow(page, GIL).getByRole('status')).toBeFocused();
    await expect(personRow(page, GIL).getByRole('status')).toContainText(LABELS.hasChanged);
    await expect(dateStep(page)).toHaveCount(0);
    await expectReply(page, NOA, 5);
    expect(reads).toEqual(['auto']);
    // What has been read again may have moved under the finger.
    await awayReady(page);

    await okayAway(page).click();
    await expectCasa(page);
    expect(marks).toEqual([{ memberId: memberIdOf(IRIS), upToSeq }]);
    expect(markOf(IRIS)).toBe(upToSeq);
    await page.reload();
    await expect(dateStep(page), 'the date is told the next time').toBeVisible();
  });

  test('E08-REQ-47 (R369, D-E08-42): if its whole row is gone, the focus goes to the title, and it is said all the same', async ({
    page,
  }) => {
    twoVisits();
    await atSummary(page);
    sendAway(ZARZA);
    // As when five others have done something since.
    await page.route(`**${WHILE_AWAY}`, async (route) => {
      const response = await route.fetch();
      const body = (await response.json()) as WhileAwayResponse;
      const left = body.people.filter(({ member }) => member.id !== memberIdOf(GIL));
      await route.fulfill({ response, json: { ...body, people: left } });
    });

    await reply(page, GIL);

    await expect(personRow(page, GIL)).toHaveCount(0);
    await expect(said(page, LABELS.hasChanged)).toBeVisible();
    await expect(summaryTitle(page)).toBeFocused();
  });

  test('E08-REQ-47 (R360): if it cannot be read again, all stays as it was, and there is nothing to try again', async ({
    page,
  }) => {
    twoVisits();
    await atSummary(page);
    sendAway(ZARZA);
    await page.route(`**${WHILE_AWAY}`, (route) => route.fulfill(failure(500, 'internal')));

    await reply(page, GIL);

    await expect(personRow(page, GIL).getByRole('status')).toContainText(LABELS.hasChanged);
    await expect(retry(page)).toHaveCount(0);
    await expect(summary(page).getByText(LABELS.actionFailed)).toHaveCount(0);
    for (const name of [NOA, GIL]) await expectReply(page, name, 5);
  });

  test('E08-REQ-47 (R352): with the sheet open, the back of the browser closes only it', async ({
    page,
  }) => {
    twoVisits();
    await atSummary(page);
    await replyKey(page, NOA).click();
    await expect(emoteSheet(page)).toBeVisible();

    await page.goBack();

    await expect(emoteSheet(page)).toHaveCount(0);
    await expect(summary(page)).toBeVisible();
    await expect(replyKey(page, NOA)).toBeFocused();
    await page.goBack();
    await expectCasa(page);
    expect(markOf(IRIS)).toBe(0);
  });

  test('E08-REQ-47 (R360, PINNED): if what is read again has no news, Casa opens', async ({
    page,
  }) => {
    twoVisits();
    await atSummary(page);
    sendAway(ZARZA);
    markAsSeen(IRIS);

    await reply(page, GIL);

    await expectCasa(page);
  });

  test('E08-REQ-47 (R360): an answer that is lost: «Reintentar» in that row sends the same one, and it is one use', async ({
    page,
  }) => {
    twoVisits();
    await atSummary(page);
    const sent = sendsOf(page, 'emote');
    await loseAnswer(page, EMOTE);

    await reply(page, GIL);

    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    const again = button(personRow(page, GIL), LABELS.retry);
    await expect(again).toBeVisible();
    await expect(retry(page), 'and in no other').toHaveCount(1);
    await expectReply(page, NOA, 5);
    await awayReady(page);
    await again.click();
    await expect(said(page, LABELS.emoteSent)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    for (const name of [NOA, GIL]) await expectReply(page, name, 4);
    expect(sent).toHaveLength(2);
    expect(sent[1]).toEqual(sent[0]);
    expect(sendsWritten(IRIS, 'emote')).toEqual({ uses: 1, facts: 1 });
  });

  test('E08-REQ-47 (R362, D-E08-37): while one waits, nothing else but «Atrás» does anything', async ({
    page,
  }) => {
    twoVisits();
    // As with six people, so that «Ver todo en el Muro» is there too.
    await page.route(`**${WHILE_AWAY}`, async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...(await response.json()), more: true } });
    });
    await atSummary(page);
    const sent = sendsOf(page, 'emote');
    const marks = marksSent(page);
    const answer = await holdOne(page, EMOTE);
    await reply(page, GIL);
    await answer.reached;
    await expect(replyOf(page, GIL)).toHaveClass(/pressed/);
    // Past the 400 ms after the sheet: from here on it is the Emote that nothing goes by.
    await awayReady(page);

    await touch(replyOf(page, NOA));
    await touch(replyOf(page, GIL));
    await touch(seeAllKey(page));
    await touch(okayAway(page));
    await page.waitForTimeout(300);

    await expect(emoteSheet(page)).toHaveCount(0);
    await expect(summary(page)).toBeVisible();
    expect(marks).toEqual([]);
    expect(sent).toHaveLength(1);
    await backAway(page).click();
    await expectCasa(page);
    answer.release();
    await page.waitForTimeout(300);
    await expectCasa(page);
  });
});

test.describe('what is refused to an Emote and to «¡Vale!» (R360, R361)', () => {
  const WAYS = [
    [
      'an Emote',
      async (page: Page, answer: Refusal) => {
        await refuseSend(page, 'emote', answer);
        await reply(page, GIL);
      },
    ],
    [
      '«¡Vale!»',
      async (page: Page, answer: Refusal) => {
        await page.route(`**${SEEN}`, (route) => route.fulfill(answer), { times: 1 });
        await okayAway(page).click();
      },
    ],
  ] as const;

  for (const [what, send] of WAYS) {
    test(`E08-REQ-47, E08-REQ-48: \`forbidden\` to ${what}: the web starts again, says nothing and marks nothing`, async ({
      page,
    }) => {
      twoVisits();
      await atSummary(page);
      const reads = awayReads(page);
      const ever = await watchFor(page, [LABELS.actionFailed, LABELS.hasChanged]);

      await send(page, failure(403, 'forbidden'));

      await expect.poll(() => reads).toEqual([undefined]);
      await expect(summary(page)).toBeVisible();
      expect(await ever()).toEqual([]);
      expect(markOf(IRIS)).toBe(0);
      expect(sendsWritten(IRIS, 'emote')).toEqual({ uses: 0, facts: 0 });
    });

    test(`E08-REQ-47, E08-REQ-48 (R374): \`rate_limited\` to ${what}: «Vas muy deprisa. Espera un minuto.», as everywhere else`, async ({
      page,
    }) => {
      twoVisits();
      await atSummary(page);

      await send(page, RATE_LIMITED);

      await expect(said(page, LABELS.rateLimited)).toBeVisible();
      await expect(summary(page).getByText(LABELS.actionFailed)).toHaveCount(0);
      expect(markOf(IRIS)).toBe(0);
    });
  }
});

test.describe('«¡Vale!» (R361, R362)', () => {
  test('E08-REQ-48: it fails and stays, itself tries again, and what came after the read opens it once more', async ({
    page,
  }) => {
    twoVisits();
    const { upToSeq } = await atSummary(page);
    const marks = marksSent(page);
    giveFacts([giftOf(GIL)]);
    await page.route(`**${SEEN}`, (route) => route.fulfill(failure(500, 'internal')), { times: 1 });

    await okayAway(page).click();

    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await expect(announced(page, LABELS.actionFailed)).toBeAttached();
    await expect(summary(page)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    await expect(okayAway(page)).toBeFocused();
    expect(markOf(IRIS)).toBe(0);

    await okayAway(page).click();
    await expectCasa(page);
    const body = { memberId: memberIdOf(IRIS), upToSeq };
    expect(marks).toEqual([body, body]);
    await expect(layer(page, 'gift'), 'that gift has not been told').toHaveCount(0);
    await page.reload();
    await expect(summary(page)).toBeVisible();
    await expect(people(page)).toHaveCount(1);
    await expectCounts(personRow(page, GIL), { gift: 1 });
  });

  test('E08-REQ-48 (R362): while it waits nothing leaves the screen, and after 10 s it can be tried again', async ({
    page,
  }) => {
    await page.clock.install();
    twoVisits();
    await comeIn(page);
    await expect(summary(page)).toBeVisible();
    await page.clock.runFor(500);
    const marks = marksSent(page);
    const answer = await holdOne(page, SEEN);
    await okayAway(page).click();
    await answer.reached;
    await expect(okayAway(page)).toHaveClass(/pressed/);

    await touch(okayAway(page));
    await touch(replyOf(page, NOA));
    await touch(backAway(page));
    await page.keyboard.press('Escape');
    await page.goBack();
    await page.waitForTimeout(300);
    await expect(summary(page)).toBeVisible();
    await expect(emoteSheet(page)).toHaveCount(0);
    expect(marks).toHaveLength(1);

    await page.clock.runFor(10_500);
    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await expect(okayAway(page)).not.toHaveClass(/pressed/);
    await okayAway(page).click();
    await expectCasa(page);
    expect(marks).toHaveLength(2);
    answer.release();
  });

  test('E08-REQ-48 (R362): an Esc while it waits does nothing, and «Atrás» still works once it has failed', async ({
    page,
  }) => {
    twoVisits();
    await atSummary(page);
    const answer = Promise.withResolvers<void>();
    await page.route(
      `**${SEEN}`,
      async (route) => {
        await answer.promise;
        await route.fulfill(failure(500, 'internal'));
      },
      { times: 1 },
    );
    await okayAway(page).click();
    await expect(okayAway(page)).toHaveClass(/pressed/);
    await page.keyboard.press('Escape');
    answer.resolve();
    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await expect(summary(page)).toBeVisible();

    await backAway(page).click();

    await expectCasa(page);
    expect(markOf(IRIS)).toBe(0);
  });

  test('E08-REQ-48 (R361): the session has ended: the PIN, and it opens again', async ({
    page,
  }) => {
    twoVisits();
    await atSummary(page);
    closeSessionsOf(IRIS);

    await okayAway(page).click();

    await expect(button(page, LABELS.erase)).toBeVisible();
    await expect(page.getByText(NOA)).toHaveCount(0);
    giveFacts([giftOf(NOA)]);
    await typePin(page, PIN);
    await expect(summary(page)).toBeVisible();
    // Asked for again: it is not the one that was on the screen.
    await expectCounts(personRow(page, NOA), { visit: 1, gift: 1 });
    expect(markOf(IRIS)).toBe(0);
  });

  test('E08-REQ-43, E08-REQ-44, E08-REQ-48 (R362): without a connection the steps go on, and in the summary only «Atrás» works', async ({
    page,
  }) => {
    eggAndDates();
    const marks = marksSent(page);
    await comeIn(page);
    await expect(eggStep(page)).toBeVisible();
    await page.context().setOffline(true);
    await expectOfflineBand(page);
    await goThrough(page);

    await expectOfflineBand(page);
    for (const one of [replyOf(page, NOA), okayAway(page)]) {
      await expect(one).toBeDisabled();
      await touch(one);
    }
    await expect(emoteSheet(page)).toHaveCount(0);
    expect(marks).toEqual([]);
    await backAway(page).click();
    await expect(anyStep(page)).toHaveCount(0);
    // Casa has never been read, so it waits for the connection, as ever.
    await page.context().setOffline(false);
    await expectCasa(page);
    expect(markOf(IRIS)).toBe(0);
  });
});

test('E08-REQ-49 (R363, D-E08-39): after «¡Vale!» the one that got a gift has its layer, which gives way to a care, and is gone with a reload', async ({
  page,
}) => {
  givePets(IRIS, [well(BRISA), sick(NUBE)]);
  givePet(NOA, well(MUSGO));
  giveFacts([giftOf(NOA)]);
  await atSummary(page);
  await backAway(page).click();
  await expectCasa(page);
  await expect(shown(page, petNamed(BRISA))).toBeVisible();
  await expect(layer(page, 'gift'), 'not after «Atrás»').toHaveCount(0);
  await page.reload();
  await expect(summary(page)).toBeVisible();
  await awayReady(page);

  await okayAway(page).click();

  await expect(shown(page, petNamed(BRISA))).toBeVisible();
  await expect(layer(page, 'gift')).toHaveCount(1);
  expect(await running(layer(page, 'gift')), 'still').toBe(0);
  await expect(petButton(page, petNamed(BRISA))).toBeFocused();
  await awayReady(page);
  await careKey(page, 'clean').click();
  await expect(layer(page, 'bubbles')).toBeVisible();
  await expect(layer(page, 'gift')).toHaveCount(0);
  await expect(layer(page, 'bubbles')).toHaveCount(0);
  await expect(layer(page, 'gift')).toHaveCount(1);

  await choosePet(page, petNamed(NUBE, 'está malito'));
  await expect(layer(page, 'gift'), 'it got none').toHaveCount(0);
  await thumbnail(page, petNamed(BRISA)).click();
  await expect(shown(page, petNamed(BRISA))).toBeVisible();
  await expect(layer(page, 'gift')).toHaveCount(1);
  await page.reload();
  await expectCasa(page);
  await expect(shown(page, petNamed(BRISA))).toBeVisible();
  await expect(layer(page, 'gift')).toHaveCount(0);
});

test('E08-REQ-49 (R363): the layer is over the state of one that is sick and of one that is asleep', async ({
  page,
}) => {
  givePets(IRIS, [sick(NUBE), asleep(BRISA)]);
  givePet(NOA, well(MUSGO));
  giveFacts([giftOf(NOA), { ...giftOf(NOA), pet: NUBE }]);
  await atSummary(page);

  await okayAway(page).click();

  const [ill, sleeping] = [
    petNamed(NUBE, 'está malito'),
    petNamed(BRISA, 'está dormido', 'adulto'),
  ];
  await expect(shown(page, ill)).toBeVisible();
  for (const name of ['blanket', 'thermometer', 'gift']) {
    await expect(layer(page, name)).toHaveCount(1);
  }
  await awayReady(page);
  await choosePet(page, sleeping);
  await expect(shown(page, sleeping)).toBeVisible();
  for (const name of ['zzz', 'gift']) await expect(layer(page, name)).toHaveCount(1);
  await expect(layers(page).last(), 'over all that says how it is').toHaveAttribute(
    'data-layer',
    'gift',
  );

  // It lasts as long as the session.
  closeSessionsOf(IRIS);
  await comeBackToTheApp(page);
  await expect(button(page, LABELS.erase)).toBeVisible();
  await typePin(page, PIN);
  await expect(shown(page, ill)).toBeVisible();
  await expect(layer(page, 'gift')).toHaveCount(0);
});

/* ---------- Layout, keyboard and colours ---------- */

test.describe('layout (R365)', () => {
  const WIDE = ['M', 'W', 'A', 'O', 'G'].map((last) => `MMMMMMMMMMM${last}`);
  const [WIDE_PET, WIDER_PET] = ['WWWWWWWW 007', 'WWWWWWWW 008'];
  const FULL = { visit: 200, help: 200, gift: 200, date: 200, emote: 200 };

  for (const [width, height] of SIZES) {
    test(`E08-REQ-43 to E08-REQ-46: at ${width}×${height}: the three kinds of step, five people with the longest names and every count`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      addMembers(FAMILY.name, WIDE, PIN);
      givePets(IRIS, [well(WIDE_PET), sick(NUBE), {}]);
      const theirs = { owner: IRIS, pet: WIDE_PET } as const;
      for (const name of WIDE) {
        givePet(name, well(name === WIDE[0] ? WIDER_PET : `Mora ${name.at(-1)}`));
      }
      const [first, ...others] = WIDE as [string, ...string[]];
      giveFacts([{ type: 'visit.made', actor: GIL, ...theirs }]);
      giveDateWithEgg({ actor: first, ...theirs, other: WIDER_PET }, FRIENDLY.id);
      for (const actor of others) giveFacts([{ type: 'visit.made', actor, ...theirs }]);
      // Nobody can have so many of each among 200 facts: the screen has to hold them all the same.
      await page.route(`**${WHILE_AWAY}`, async (route) => {
        const response = await route.fetch();
        const body = (await response.json()) as WhileAwayResponse;
        const json = { ...body, people: body.people.map((one) => ({ ...one, counts: FULL })) };
        await route.fulfill({ response, json });
      });
      const isInView = height >= 740;
      const expectStep = async (step: Locator, texts: readonly Locator[], keys: Locator[]) => {
        await expect(step).toBeVisible();
        expect(await scrollTop(page), 'it opens at its top').toBe(0);
        expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
        for (const text of texts) await expectUncut(text);
        for (const key of keys) {
          if (!isInView) await bringIntoView(key);
          await expectInSight(key);
          expect((await boxOf(key)).height).toBeGreaterThanOrEqual(48);
        }
      };
      await comeIn(page);

      const egg = eggStep(page);
      await expectStep(
        egg,
        [
          headingOne(page, LABELS.friendshipEgg),
          egg.getByText(LABELS.areFriends(WIDE_PET, WIDER_PET)),
        ],
        [backAway(page), seeEggKey(page)],
      );
      await settled(seeEggKey(page));
      await seeEggKey(page).click();
      await expectStep(
        dateStep(page),
        [
          headingOne(page, LABELS.dateScene),
          dateStep(page)
            .getByText(LABELS.closerFriends(WIDE_PET, WIDER_PET), { exact: true })
            .first(),
        ],
        [backAway(page), goOnKey(page), skipKey(page)],
      );
      await settled(goOnKey(page));
      await goOnKey(page).click();

      await expect(summary(page)).toBeVisible();
      expect(await scrollTop(page)).toBe(0);
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
      await expectUncut(summaryTitle(page));
      expect(await peopleShown(page)).toEqual([...others].reverse().concat(first).map(memberIdOf));
      const frame = await boxOf(summary(page));
      for (const name of WIDE) {
        const row = personRow(page, name);
        await bringIntoView(row);
        await expectUncut(row.getByText(name, { exact: true }));
        await expectCounts(row, FULL);
        const card = await boxOf(row);
        for (const count of await row.locator('[data-count]').all()) {
          await expectUncut(count);
          const box = await boxOf(count);
          expect(box.x + box.width).toBeLessThanOrEqual(card.x + card.width);
        }
        const key = replyOf(page, name);
        await expectUncut(key.getByText(LABELS.reply, { exact: true }));
        const box = await boxOf(key);
        expect(box.height).toBeGreaterThanOrEqual(48);
        expect(box.x + box.width).toBeLessThanOrEqual(card.x + card.width);
      }
      for (const word of [WIDE_PET, NUBE, LABELS.egg]) {
        await expectUncut(howTheyAre(page).getByText(word, { exact: true }).first());
      }
      for (const key of [seeAllKey(page), okayAway(page)]) {
        await bringIntoView(key);
        await expectInSight(key);
        expect((await boxOf(key)).height).toBeGreaterThanOrEqual(48);
      }
      expect((await boxOf(okayAway(page))).width).toBeGreaterThanOrEqual(frame.width - 64);
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
    });
  }
});

test('E08-REQ-47, E08-REQ-69 (R364): with the keyboard, from the egg to Casa: the focus of each step, the order, the sheet and Esc', {
  tag: '@desktop',
}, async ({ page }) => {
  eggAndDates();
  giveFacts([visitOf(GIL)]);
  await comeIn(page);
  await expect(seeEggKey(page)).toBeFocused();
  await settled(seeEggKey(page));
  await page.keyboard.press('Enter');
  await expect(goOnKey(page)).toBeFocused();
  await settled(goOnKey(page));
  await page.keyboard.press('Space');
  await expect(summaryTitle(page)).toBeFocused();

  await page.keyboard.press('Shift+Tab');
  await expect(backAway(page)).toBeFocused();
  // Gil was the last one: his row is the first.
  for (const next of [replyKey(page, GIL), replyKey(page, NOA), okayAway(page)]) {
    await page.keyboard.press('Tab');
    await expect(next).toBeFocused();
    await expect(next, 'its ring is seen').toHaveCSS('outline-style', 'solid');
    await expectInSight(next);
  }

  await replyKey(page, NOA).focus();
  await page.keyboard.press('Enter');
  await expect(emoteOption(page, HOLA.name)).toBeFocused();
  await expectFocusKept(page, emoteSheet(page));
  await page.keyboard.press('Escape');
  await expect(emoteSheet(page)).toHaveCount(0);
  await expect(summary(page), 'Esc closes only the sheet').toBeVisible();
  await expect(replyKey(page, NOA)).toBeFocused();

  await refuseSend(page, 'emote', failure(409, 'conflict'));
  await page.keyboard.press('Space');
  await expect(emoteOption(page, HOLA.name)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(retry(page)).toBeVisible();
  await replyOf(page, NOA).focus();
  await page.keyboard.press('Tab');
  await expect(retry(page), 'after its «Responder»').toBeFocused();
  await page.keyboard.press('Enter');
  await expect(said(page, LABELS.emoteSent)).toBeVisible();
  await expect(announced(page, LABELS.emoteSent)).toBeAttached();

  await tabTo(page, okayAway(page));
  await page.keyboard.press('Enter');
  await expectCasa(page);
  await expect(petButton(page, petNamed(BRISA))).toBeFocused();
  // The keyboard does not wait for the bar either.
  await wallTab(page).focus();
  await page.keyboard.press('Enter');
  await expectBar(page, 'Muro');
});

test.describe('forced colours (R366)', () => {
  for (const [what, media, isText] of [
    ['a light system', { forcedColors: 'active', colorScheme: 'light' }, false],
    ['a dark system', { forcedColors: 'active', colorScheme: 'dark' }, true],
  ] as const) {
    test(`E08-REQ-45, E08-REQ-47: on ${what}: the counts, the squares, the moon and the edge of each card`, {
      tag: '@desktop',
    }, async ({ page }) => {
      twoVisits();
      giveFacts([
        { type: 'interaction.help', actor: NOA, ...toBrisa },
        giftOf(NOA),
        { type: 'interaction.emote', actor: NOA, ...toBrisa },
      ]);
      giveUses(IRIS, 'emote', 2);
      await page.emulateMedia(media);
      await atSummary(page);

      const row = personRow(page, NOA);
      const text = await row
        .getByText(NOA, { exact: true })
        .evaluate((element) => getComputedStyle(element).color);
      const { line } = await coloursIn(
        wallIconDrawing(countIn(row, 'visit')),
        wallDrawing('wall-visit'),
      );
      expect(line).toEqual([isText ? text : 'rgb(43, 34, 51)']);
      for (const icon of ['visit', 'help', 'gift', 'emote'] as const) {
        const background = await wallIconDrawing(countIn(row, icon)).evaluate((svg) => {
          const fills = [...svg.querySelectorAll('rect')].map((one) => getComputedStyle(one).fill);
          return new Set(fills).size;
        });
        expect(background, `${icon} is more than a blot`).toBeGreaterThan(1);
      }
      const border = (target: Locator) =>
        target.evaluate((element) => {
          const { borderTopStyle, borderTopWidth } = getComputedStyle(element);
          return Number.parseFloat(borderTopWidth) > 0 ? borderTopStyle : 'none';
        });
      for (const name of [NOA, GIL]) {
        expect(await border(personRow(page, name)), 'the edge of the card').toBe('solid');
      }
      const painted = (square: Locator) =>
        square.evaluate((element) => {
          const style = getComputedStyle(element);
          const keeps = style.getPropertyValue('forced-color-adjust') === 'none';
          return [
            keeps ? style.backgroundColor : 'of the system',
            style.borderTopWidth,
            style.borderTopStyle,
            element.innerHTML,
          ].join(' ');
        });
      const squares = replyOf(page, NOA).locator('.limit-square');
      expect(await painted(squares.first())).not.toBe(await painted(squares.last()));
      expect(await border(replyOf(page, NOA))).toBe('solid');
      const usable = await linesLeft(replyOf(page, NOA));

      giveUses(IRIS, 'emote', 5);
      await page.reload();
      await expect(summary(page)).toBeVisible();

      await expectReply(page, NOA, 0);
      expect(await border(replyOf(page, NOA))).toBe('dashed');
      expect(await linesLeft(replyOf(page, NOA))).not.toBe(usable);
    });
  }
});
