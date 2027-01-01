/**
 * Story 8.3: the friendly ranking of the Families. Screen and list of tests in
 * `apps/api/test/CONTRACTS-8.3.md`, whose rules go from R387 to R435; steps in `support/ranking.ts`; texts
 * in `support/labels.ts`. What each Family scores is in the tests of the API: most of these change the
 * answer on its way to the page, so that they do not depend on the day.
 */
import { announced, failure, isForScreenReadersOnly, retry, said } from '../support/adoption';
import {
  backpackTab,
  carodexTab,
  clanTab,
  expectApart,
  expectBar,
  homeTab,
  stopTheClock,
  tabBar,
  wallTab,
  watchFor,
} from '../support/backpack';
import { tokenColour } from '../support/care';
import { everyWord } from '../support/carodex';
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import { bringIntoView, touchTwice } from '../support/collection';
import {
  addFamily,
  addMembers,
  finishedDays,
  forgetFacts,
  givePlayedDays,
  removeFamily,
  retireProfile,
} from '../support/database';
import { button, profile, signOut, typePin } from '../support/entry';
import { expectOfflineBand, offlineBand } from '../support/entry-notices';
import {
  expectUncut,
  expectWholeWords,
  headingOne,
  meButton,
  scrollDown,
  scrollTop,
  sidewaysScroll,
} from '../support/families';
import { LABELS } from '../support/labels';
import { comeBackToTheApp, expectInSight } from '../support/pin-session';
import {
  barIn,
  cardOf,
  cards,
  chooseRanking,
  expectFamilies,
  expectRanking,
  familiesWith,
  filled,
  fillIn,
  foot,
  idsInOrder,
  list,
  nameIn,
  openRanking,
  positionIn,
  RANKING,
  type RankingFamily,
  rankingPanel,
  rankingReads,
  rankingTab,
  rankingTaken,
  readingRanking,
  type Served,
  sentence,
  serveRanking,
  todayLine,
  WEEKS,
  weekHeading,
  yoursIn,
} from '../support/ranking';
import { expectRoom } from '../support/scene-states';
import {
  boxOf,
  enter,
  FAMILY,
  GIL,
  HOLD_MS,
  IRIS,
  linesLeft,
  memberIdOf,
  NOA,
  OTHER_FAMILY,
  PIN,
  requestsOf,
  SIZES,
} from '../support/social';
import { expect, type Locator, type Page, test } from '../support/test';
import { closeSessionsOf, gilEnters } from '../support/use-items';
import {
  choose,
  expectSegment,
  hasShadow,
  nothingYet,
  openWall,
  seenText,
  segment,
  segments,
  WALL,
  wallMain,
  wallReads,
  wallReady,
} from '../support/wall';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

/** Two more Families, for the real answer: one of somebody who never plays and one without anybody. */
const QUIET_FAMILY = { name: 'Olivo Treinta y Dos', code: '3232HMES32' };
const EMPTY_FAMILY = { name: 'Olivo Treinta y Cuatro', code: '3434HMES34' };
const LIA = 'Lía 32';
const TEO = 'Teo 34';
const EVERY_FAMILY = [FAMILY, OTHER_FAMILY, QUIET_FAMILY, EMPTY_FAMILY];

test.beforeEach(async ({ request, baseURL }) => {
  // Starts the Clan on an empty database.
  await freshClanAdmin(request, baseURL as string);
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [NOA, GIL], PIN);
  forgetFacts();
});
test.afterEach(() => {
  for (const { name } of EVERY_FAMILY) removeFamily(name);
});

const THREE = familiesWith([
  ['Olivo Uno', 100],
  ['Olivo Dos', 85],
  ['Olivo Tres', 0],
]);
const TWO = familiesWith([
  ['Olivo Dos', 50],
  ['Olivo Uno', 5],
]);

/** What the page is served, which a test changes by `now`. */
async function serving(page: Page, first: Served) {
  let current = first;
  await serveRanking(page, () => current);
  return {
    now: (next: Served) => {
      current = next;
    },
  };
}

test('E08-REQ-56, E08-REQ-61, E08-REQ-62, E08-REQ-67: el ranking muestra todas las Familias', {
  tag: '@ci',
}, async ({ page }) => {
  // 100 with one of one, 50 with one of two and 0 with nobody: so it is on any day of the week.
  addFamily(OTHER_FAMILY.name, OTHER_FAMILY.code);
  addMembers(OTHER_FAMILY.name, [IRIS], PIN);
  addFamily(QUIET_FAMILY.name, QUIET_FAMILY.code);
  addMembers(QUIET_FAMILY.name, [LIA], PIN);
  addFamily(EMPTY_FAMILY.name, EMPTY_FAMILY.code);
  addMembers(EMPTY_FAMILY.name, [TEO], PIN);
  retireProfile(TEO);
  givePlayedDays(IRIS);
  givePlayedDays(NOA);
  givePlayedDays(GIL, 0);
  givePlayedDays(LIA, 0);
  await enter(page);

  const { families } = await openRanking(page);

  await expectBar(page, 'Muro');
  await expect(weekHeading(page)).toHaveText(
    finishedDays() === 7 ? LABELS.lastWeek : LABELS.thisWeek,
  );
  const told = families.map(({ name, score, position, own }) => ({ name, score, position, own }));
  expect(told.slice(0, 2)).toEqual([
    { name: OTHER_FAMILY.name, score: 100, position: 1, own: false },
    { name: FAMILY.name, score: 50, position: 2, own: true },
  ]);
  // There may be more than these, which other spec files have left.
  expect(told).toContainEqual({ name: QUIET_FAMILY.name, score: 0, position: 3, own: false });
  expect(told.map(({ name }) => name)).not.toContain(EMPTY_FAMILY.name);
  await expectFamilies(page, families);
  await expect(foot(page)).toBeVisible();
  await expect(todayLine(page)).toBeVisible();
});

test.describe('layout (R403, R416)', () => {
  /** 24 letters, without a space to break them. */
  const WIDE = 'W'.repeat(24);

  for (const [width, height] of SIZES) {
    test(`E08-REQ-61, E08-REQ-62: at ${width}×${height}: three segments, the longest names, ten Families and the foot over the bar`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const families = familiesWith(
        [
          [WIDE, 100],
          ['Olivo Uno', 95],
          ['MMMMMMMM MMMMMMM MMMMMMM', 50],
          ['Olivo Dos', 50],
          ['Olivo Tres', 45],
          ['Olivo Cuatro', 40],
          ['Olivo Cinco', 30],
          ['Olivo Seis', 20],
          ['Olivo Siete', 5],
          ['Olivo Ocho', 0],
        ],
        2,
      );
      // «12» in place of «9»: the widest position that there may be.
      const shown = families.map((one) => ({
        ...one,
        position: one.position === 9 ? 12 : one.position,
      }));
      await serving(page, { families: shown });
      await enter(page);
      const casa = await boxOf(page.getByRole('main'));
      await openRanking(page);
      await expectFamilies(page, shown);

      const tabs = [segment(page, 'family'), segment(page, 'clan'), rankingTab(page)];
      const boxes = [];
      for (const tab of tabs) {
        await expectUncut(tab);
        await expectWholeWords(tab);
        boxes.push(await boxOf(tab));
      }
      const widths = boxes.map((box) => box.width);
      expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
      expect(new Set(boxes.map(({ y }) => y)).size, 'in one line').toBe(1);
      for (const box of boxes) expect(box.height).toBeGreaterThanOrEqual(48);
      for (const [place, box] of boxes.slice(1).entries()) {
        const before = boxes[place] as (typeof boxes)[number];
        expect(box.x, 'in order').toBeGreaterThanOrEqual(before.x + before.width - 5);
      }

      const frame = await boxOf(wallMain(page));
      expect(frame.width, 'one column, as wide as the other screens').toBe(casa.width);
      expect(frame.x).toBe(casa.x);
      await expectRoom(page);
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);

      let bottom = 0;
      for (const { id } of shown) {
        const card = cardOf(page, id);
        await bringIntoView(card);
        await expectUncut(nameIn(card));
        const [whole, place, name, bar] = [
          await boxOf(card),
          await boxOf(positionIn(card)),
          await boxOf(nameIn(card)),
          await boxOf(barIn(card)),
        ];
        expect(whole.x).toBeGreaterThanOrEqual(frame.x);
        expect(whole.x + whole.width).toBeLessThanOrEqual(frame.x + frame.width);
        expect(place.x + place.width, 'the position is beside the name').toBeLessThanOrEqual(
          name.x + 1,
        );
        expect(name.x + name.width).toBeLessThanOrEqual(whole.x + whole.width);
        expect(bar.y, 'the bar is under the name').toBeGreaterThanOrEqual(name.y + name.height - 1);
        expect(bar.x + bar.width).toBeLessThanOrEqual(whole.x + whole.width);
        expect(bar.width, 'all the width that there is').toBeGreaterThan(0.6 * whole.width);
        const top = whole.y + (await scrollTop(page));
        expect(top, 'one under another').toBeGreaterThanOrEqual(bottom);
        bottom = top + whole.height;
      }
      // All the bars are as long as each other, whatever the position and the name are.
      const insides = [];
      for (const { id } of shown) insides.push((await filled(cardOf(page, id))).of);
      expect(Math.max(...insides) - Math.min(...insides)).toBeLessThanOrEqual(1);
      const least = await filled(cardOf(page, shown[8]?.id as string));
      expect(least.px, 'a 5 is seen').toBeGreaterThanOrEqual(8);

      for (const line of [foot(page), todayLine(page)]) {
        await expect(line).toHaveCSS('text-align', 'center');
      }
      await scrollDown(page);
      await expectInSight(foot(page));
      await expectApart(tabBar(page), [foot(page)]);
      if (height >= 560) for (const tab of tabs) await expectInSight(tab);
    });
  }
});

for (const [width, height] of [
  [320, 568],
  [360, 740],
] as const) {
  test(`E08-REQ-63 (R424): at ${width}×${height}, that today is counted tomorrow is read without scrolling, clear of the segments and of the bar`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const families = familiesWith(
      Array.from({ length: 10 }, (_, place) => [`Olivo ${place + 31}`, 100 - 5 * place] as const),
    );
    await serving(page, { families });
    await enter(page);
    await openRanking(page);

    expect(await scrollTop(page)).toBe(0);
    await expectInSight(todayLine(page));
    await expectApart(todayLine(page), [
      weekHeading(page),
      segments(page),
      cards(page).first(),
      tabBar(page),
    ]);
    const [heading, line, first] = [
      await boxOf(weekHeading(page)),
      await boxOf(todayLine(page)),
      await boxOf(cards(page).first()),
    ];
    expect(line.y, 'right under the week').toBeGreaterThanOrEqual(heading.y + heading.height);
    expect(first.y, 'and over the Families').toBeGreaterThanOrEqual(line.y + line.height);
    // Half under the segments, these are still whole and over it.
    await page.evaluate((top) => window.scrollTo(0, top), line.y + line.height / 2 - 60);
    for (const tab of await segments(page).getByRole('tab').all()) await expectInSight(tab);
  });
}

test.describe('forced colours (R417)', () => {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`E08-REQ-62: on a ${colorScheme} system: the bars, the edges, the segment and one’s own`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await serving(page, { families: THREE });
      await enter(page);
      await openRanking(page);
      await page.emulateMedia({ forcedColors: 'active', colorScheme });

      const edgeOf = (target: Locator) =>
        target.evaluate((element) => {
          const { borderTopStyle, borderTopWidth, borderTopColor, backgroundColor } =
            getComputedStyle(element);
          const isDrawn = borderTopStyle !== 'none' && Number.parseFloat(borderTopWidth) > 0;
          return { isSeen: isDrawn && borderTopColor !== backgroundColor };
        });
      const painted = (target: Locator) =>
        target.evaluate((element) => getComputedStyle(element).backgroundColor);
      for (const { id } of THREE) {
        const card = cardOf(page, id);
        // The edge of the card may be of the `li` or of what fills it.
        const hasEdge = await card.evaluate((element) => {
          const { width } = element.getBoundingClientRect();
          return [element, ...element.querySelectorAll('*')].some((part) => {
            const { borderTopStyle, borderTopWidth } = getComputedStyle(part);
            return (
              part.getBoundingClientRect().width >= 0.95 * width &&
              borderTopStyle !== 'none' &&
              Number.parseFloat(borderTopWidth) > 0
            );
          });
        });
        expect(hasEdge, 'of the card').toBe(true);
        expect(await edgeOf(barIn(card)), 'of the bar').toEqual({ isSeen: true });
      }
      const half = cardOf(page, THREE[1]?.id as string);
      expect(await painted(fillIn(half)), 'what is filled').not.toBe(await painted(barIn(half)));
      expect(await painted(fillIn(half))).not.toBe('rgba(0, 0, 0, 0)');
      await expect(yoursIn(cardOf(page, THREE[0]?.id as string))).toBeVisible();
      const chosen = await linesLeft(rankingTab(page));
      for (const other of ['family', 'clan'] as const) {
        expect(await linesLeft(segment(page, other))).not.toBe(chosen);
      }
    });
  }
});

test.describe('what is seen and heard', () => {
  test('E08-REQ-62, E08-REQ-63, E08-REQ-64 (R404 to R408, R424): the list, its names, a tie, the bars and nothing unfriendly', async ({
    page,
  }) => {
    const families = familiesWith(
      [
        ['Olivo Dos', 100],
        ['Olivo Uno', 100],
        ['Familia Olivo', 50],
        ['Familiares Olivo', 5],
        ['Olivo Tres', 0],
      ],
      1,
    );
    await serving(page, { families, week: WEEKS.sunday });
    await enter(page);
    const { sent } = requestsOf(page);
    await openRanking(page);

    await expect(weekHeading(page)).toHaveText(LABELS.thisWeek);
    await expect(list(page)).toHaveCount(1);
    expect(await list(page).evaluate((element) => element.tagName)).toBe('OL');
    await expect(list(page).getByRole('listitem')).toHaveCount(families.length);
    await expectFamilies(page, families);
    // The order of the whole panel: title, the line of today, list and foot.
    const tops = [];
    for (const one of [weekHeading(page), todayLine(page), list(page), foot(page)]) {
      tops.push((await boxOf(one)).y + (await scrollTop(page)));
    }
    expect(tops).toEqual([...tops].sort((one, other) => one - other));

    const [sun, cream, forest] = [
      await tokenColour(page, 'sun'),
      await tokenColour(page, 'cream'),
      await tokenColour(page, 'forest'),
    ];
    /** That of the card, which may be of the `li` or of what fills it. */
    const backgroundOf = (card: Locator) =>
      card.evaluate((element) => {
        const { width, height } = element.getBoundingClientRect();
        return [element, ...element.querySelectorAll('*')]
          .filter((part) => {
            const box = part.getBoundingClientRect();
            return box.width >= 0.95 * width && box.height >= 0.95 * height;
          })
          .map((part) => getComputedStyle(part).backgroundColor)
          .filter((colour) => colour !== 'rgba(0, 0, 0, 0)')
          .at(-1);
      });
    for (const { id, name, own, position } of families) {
      const card = cardOf(page, id);
      // Seen as it was saved, and its position once.
      expect(await seenText(nameIn(card))).toBe(name);
      expect((await seenText(card)).split('\n')).toEqual([
        String(position),
        name,
        ...(own ? [LABELS.yourFamily] : []),
      ]);
      await expect(
        positionIn(card).locator('xpath=ancestor-or-self::*[@aria-hidden="true"]').first(),
      ).toBeAttached();
      const hasNumber = await card.evaluate((element) => {
        const { display, listStyleType } = getComputedStyle(element);
        return display.includes('list-item') && listStyleType !== 'none';
      });
      expect(hasNumber, 'no number of the list itself').toBe(false);
      expect(await backgroundOf(card), name).toBe(own ? sun : cream);
      await expect(barIn(card), 'also over `sun`').toHaveCSS('background-color', cream);
      await expect(fillIn(card)).toHaveCSS('background-color', forest);
      expect(await hasShadow(card), 'it is no button').toBe(false);
    }

    // Never a figure, a red, a word about the last one or about who has won, nor anything to touch.
    const words = await rankingPanel(page).evaluate((element) => {
      const said = ['aria-label', 'aria-description', 'aria-valuetext', 'title', 'alt'];
      const parts = [element, ...element.querySelectorAll('*')];
      return [
        element.textContent,
        ...parts.flatMap((part) => said.map((name) => part.getAttribute(name) ?? '')),
      ].join('\n');
    });
    expect(words).not.toMatch(
      /%|\b(100|50|5|0)\b|punto|[úu]ltim|gana|pierd|sub(e|id)|baja|premio/i,
    );
    expect(words).not.toMatch(/miembro|persona|\bd[ií]as\b|jugado/i);
    await expect(rankingPanel(page).locator('[title], svg, button, a')).toHaveCount(0);
    const reds = [await tokenColour(page, 'coral'), await tokenColour(page, 'brick')];
    const painted = await rankingPanel(page).evaluate((element) =>
      [element, ...element.querySelectorAll('*')].flatMap((part) => {
        const { color, backgroundColor, borderTopColor } = getComputedStyle(part);
        return [color, backgroundColor, borderTopColor];
      }),
    );
    for (const red of reds) expect(painted).not.toContain(red);

    const asked = sent.length;
    for (const { id } of families) await cardOf(page, id).click();
    await expectRanking(page);
    expect(sent.slice(asked), 'touching a card does nothing').toEqual([]);
  });

  test('E08-REQ-62, E08-REQ-63 (R413, R432): when nobody has played, no position is seen or heard, the bars are empty, and nothing says why', async ({
    page,
  }) => {
    const families = familiesWith([
      ['Olivo Dos', 0],
      ['Olivo Tres', 0],
      ['Olivo Uno', 0],
    ]);
    const served = await serving(page, { families });
    await enter(page);
    await openRanking(page);

    await expectFamilies(page, families);
    expect(await everyWord(page)).not.toMatch(/puesto|\d\./i);
    await expect(nothingYet(page)).toHaveCount(0);
    await expect(sentence(page)).toHaveCount(0);
    expect((await seenText(rankingPanel(page))).split('\n').slice(1)).toEqual([
      LABELS.todayCounts,
      ...['Olivo Dos', LABELS.yourFamily, 'Olivo Tres', 'Olivo Uno'],
      LABELS.rankingFoot,
    ]);

    // With one played day in the whole Clan they are all there again, and go with it.
    const played = familiesWith([
      ['Olivo Tres', 5],
      ['Olivo Dos', 0],
      ['Olivo Uno', 0],
    ]);
    served.now({ families: played, later: 60_000 });
    await readingRanking(page, () => comeBackToTheApp(page));
    await expectFamilies(page, played);
    served.now({ families, later: 120_000 });
    await readingRanking(page, () => comeBackToTheApp(page));
    await expectFamilies(page, families);
  });

  for (const [day, week] of [
    ['a Tuesday', WEEKS.tuesday],
    ['a Monday', WEEKS.monday],
  ] as const) {
    test(`E08-REQ-56 (R413, D-E08-70): without Families, on ${day}: «Esta semana» and the sentence, and nothing else`, async ({
      page,
    }) => {
      const served = await serving(page, { families: [], week });
      await enter(page);
      await openRanking(page);

      await expect(sentence(page)).toBeVisible();
      await expect(sentence(page)).toHaveCSS('text-align', 'center');
      await expect(rankingTab(page)).toBeFocused();
      expect((await seenText(rankingPanel(page))).split('\n')).toEqual([
        LABELS.thisWeek,
        LABELS.weekStarts,
      ]);
      await expect(rankingPanel(page).locator('ol, ul, img, svg, button')).toHaveCount(0);
      await expect(rankingPanel(page).getByRole('img')).toHaveCount(0);

      served.now({ families: THREE, week, later: 60_000 });
      await readingRanking(page, () => comeBackToTheApp(page));

      await expectFamilies(page, THREE);
      await expect(sentence(page)).toHaveCount(0);
      await expect(todayLine(page)).toBeVisible();
    });
  }

  test('E08-REQ-62 (R417): with less motion, and without it, no bar moves', async ({ page }) => {
    const served = await serving(page, { families: THREE });
    await enter(page);
    for (const reducedMotion of ['no-preference', 'reduce'] as const) {
      await page.emulateMedia({ reducedMotion });
      if (reducedMotion === 'reduce') await homeTab(page).click();
      await (reducedMotion === 'reduce'
        ? readingRanking(page, () => wallTab(page).click())
        : openRanking(page));
      await expect(cards(page)).toHaveCount(3);
      const moving = await rankingPanel(page).evaluate((element) => {
        const parts = [element, ...element.querySelectorAll('*')];
        const isTimed = (times: string) =>
          times.split(',').some((time) => Number.parseFloat(time) > 0.001);
        return parts.filter((part) => {
          const { transitionDuration, animationName } = getComputedStyle(part);
          return isTimed(transitionDuration) || animationName !== 'none';
        }).length;
      });
      expect(moving, reducedMotion).toBe(0);
    }
    served.now({ families: TWO, later: 60_000 });
    await readingRanking(page, () => comeBackToTheApp(page));
    await expectFamilies(page, TWO);
  });
});

test.describe('when it is read (R409, R410)', () => {
  test('E08-REQ-65: on opening and on coming back, never by itself nor from elsewhere', async ({
    page,
  }) => {
    await page.clock.install();
    await serving(page, { families: THREE });
    await enter(page);
    const reads = rankingReads(page);
    await openWall(page);
    await page.clock.runFor(130_000);
    await comeBackToTheApp(page);
    await choose(page, 'clan');
    await page.clock.runFor(130_000);
    expect(reads, 'not from the other segments').toEqual([]);

    await chooseRanking(page);
    expect(reads).toEqual([{ refresh: undefined, search: '' }]);
    const ofWall = wallReads(page);
    await page.clock.runFor(200_000);
    expect(reads, 'not after 60 s').toHaveLength(1);

    await readingRanking(page, () => comeBackToTheApp(page));
    expect(reads.length).toBeGreaterThan(1);
    for (const read of reads.slice(1)) expect(read).toEqual({ refresh: 'auto', search: '' });
    expect(ofWall, 'nothing of the Muro meanwhile').toEqual([]);

    await homeTab(page).click();
    await expectBar(page, 'Casa');
    const before = reads.length;
    await comeBackToTheApp(page);
    await page.clock.runFor(130_000);
    expect(reads, 'not from another tab').toHaveLength(before);

    await readingRanking(page, () => wallTab(page).click());
    await expectRanking(page);
    expect(reads.slice(before), 'on coming to the Muro with it chosen').toEqual([
      { refresh: undefined, search: '' },
    ]);
  });

  test('E08-REQ-56, E08-REQ-65 (R410, R423): from Sunday to Monday and to Tuesday, the title and the whole of it', async ({
    page,
  }) => {
    await page.clock.install();
    const served = await serving(page, { families: THREE, week: WEEKS.sunday });
    await enter(page);
    await openRanking(page);
    await expect(weekHeading(page)).toHaveText(LABELS.thisWeek);
    await expectFamilies(page, THREE);

    served.now({ families: TWO, week: WEEKS.monday, later: 86_400_000 });
    // A day goes by, and nothing says so until it is read again.
    await page.clock.runFor(120_000);
    await expect(weekHeading(page)).toHaveText(LABELS.thisWeek);
    await expectFamilies(page, THREE);
    await readingRanking(page, () => comeBackToTheApp(page));
    await expect(weekHeading(page)).toHaveText(LABELS.lastWeek);
    await expectFamilies(page, TWO);
    await expect(foot(page)).toBeVisible();
    await expect(todayLine(page), 'also on a Monday').toBeVisible();

    const fresh = familiesWith([['Olivo Tres', 100]]);
    served.now({ families: fresh, week: WEEKS.tuesday, later: 2 * 86_400_000 });
    await readingRanking(page, () => comeBackToTheApp(page));
    await expect(weekHeading(page)).toHaveText(LABELS.thisWeek);
    await expectFamilies(page, fresh);

    // One of before, late, is dropped.
    served.now({ families: TWO, week: WEEKS.monday, later: 86_400_000 });
    await readingRanking(page, () => comeBackToTheApp(page));
    await page.waitForTimeout(300);
    await expect(weekHeading(page)).toHaveText(LABELS.thisWeek);
    await expectFamilies(page, fresh);
  });

  test('E08-REQ-65 (R410): a refresh moves neither the focus nor the page and says nothing, and a failure is not told', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    const served = await serving(page, { families: THREE });
    await enter(page);
    await openRanking(page);
    await expect(rankingTab(page)).toBeFocused();
    await page.evaluate(() => window.scrollTo(0, 120));
    const top = await scrollTop(page);
    expect(top, 'control: it scrolls').toBeGreaterThan(50);
    const ever = await watchFor(page, [LABELS.loading, LABELS.actionFailed, LABELS.retry]);

    const swapped = familiesWith([
      ['Olivo Dos', 100],
      ['Olivo Uno', 85],
      ['Olivo Tres', 5],
    ]);
    served.now({ families: swapped, later: 60_000 });
    await readingRanking(page, () => comeBackToTheApp(page));

    await expectFamilies(page, swapped);
    await expect(rankingTab(page)).toBeFocused();
    expect(await scrollTop(page)).toBe(top);

    for (const answer of [failure(500, 'internal'), null]) {
      await page.route(RANKING, (route) => (answer ? route.fulfill(answer) : route.abort()), {
        times: 1,
      });
      const asked = page.waitForRequest(RANKING);
      await comeBackToTheApp(page);
      await asked;
      await page.waitForTimeout(300);
      await expectFamilies(page, swapped);
    }
    expect(await ever()).toEqual([]);
  });
});

test.describe('the first time, and what is kept (R411 to R415)', () => {
  /** Boxes with the shape of what comes, which nobody hears. */
  async function boxesIn(page: Page) {
    const mist = await tokenColour(page, 'mist');
    return rankingPanel(page).evaluate(
      (element, colour) =>
        [...element.querySelectorAll('*')].filter((one) => {
          const { width, height } = one.getBoundingClientRect();
          const isHidden = !!one.closest('[aria-hidden="true"]');
          const isIts = getComputedStyle(one).backgroundColor === colour;
          return isIts && isHidden && width > 80 && height >= 16;
        }).length,
      mist,
    );
  }

  const OF_AN_ANSWER = [
    LABELS.thisWeek,
    LABELS.lastWeek,
    LABELS.rankingFoot,
    LABELS.todayCounts,
    LABELS.weekStarts,
    LABELS.nothingYet,
  ];

  /** Until there is an answer, nothing of one. */
  async function expectNoAnswer(page: Page) {
    const words = await everyWord(page);
    for (const text of OF_AN_ANSWER) expect(words).not.toContain(text);
    await expect(cards(page)).toHaveCount(0);
  }

  test('E08-REQ-65 (R412, R414): slow: boxes and «Un momento…» only for the reader; after 10 s, «Reintentar», which leaves the focus in the tab', async ({
    page,
  }) => {
    await page.clock.install();
    await enter(page);
    await openWall(page);
    let slow = true;
    await page.route(RANKING, async (route) => {
      if (slow) return;
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...(await response.json()), families: THREE } });
    });
    await rankingTab(page).click();
    await expectRanking(page);

    await expect(announced(page, LABELS.loading)).toBeAttached();
    expect(await isForScreenReadersOnly(announced(page, LABELS.loading))).toBe(true);
    expect(await boxesIn(page), 'the shape of what comes').toBeGreaterThanOrEqual(2);
    await expectNoAnswer(page);
    await page.clock.runFor(9000);
    await expect(retry(page)).toHaveCount(0);
    await page.clock.runFor(1500);
    await expect(retry(page)).toBeVisible();
    await expectNoAnswer(page);

    slow = false;
    await retry(page).focus();
    await page.keyboard.press('Enter');

    await expectFamilies(page, THREE);
    await expect(retry(page)).toHaveCount(0);
    await expect(page.getByText(LABELS.loading)).toHaveCount(0);
    await expect(rankingTab(page)).toBeFocused();
    // Nothing in the panel takes the focus: after the segments comes the bar.
    await page.keyboard.press('Tab');
    await expect(homeTab(page)).toBeFocused();
  });

  for (const [how, answer] of [
    ['the network fails', null],
    ['the server fails', failure(500, 'internal')],
  ] as const) {
    test(`E08-REQ-65 (R412): when ${how}: «No ha podido ser» and «Reintentar», in this segment only`, async ({
      page,
    }) => {
      await serving(page, { families: THREE });
      await enter(page);
      await openWall(page);
      let fails = true;
      await page.route(RANKING, (route) => {
        if (!fails) return route.fallback();
        return answer ? route.fulfill(answer) : route.abort();
      });
      await rankingTab(page).click();

      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await expect(retry(page)).toBeVisible();
      expect(await boxesIn(page), 'nothing is on its way any more').toBe(0);
      await expectNoAnswer(page);
      await wallReady(page);
      await choose(page, 'clan');
      await expect(retry(page)).toHaveCount(0);
      await rankingTab(page).click();
      await expect(retry(page)).toBeVisible();
      await wallReady(page);

      fails = false;
      await retry(page).click();
      await expectFamilies(page, THREE);
      await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
      await expect(rankingTab(page)).toBeFocused();
    });
  }

  test('E08-REQ-61, E08-REQ-65 (R403, R411, R415): kept on changing segment and tab, with its scroll, also offline, and no step of the history', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    const families: RankingFamily[] = familiesWith(
      Array.from({ length: 10 }, (_, place) => [`Olivo ${place + 31}`, 100 - 5 * place] as const),
    );
    await serving(page, { families });
    await enter(page);
    await openWall(page);
    const start = await page.evaluate(() => history.length);
    await chooseRanking(page);
    await expectFamilies(page, families);
    /** By the page itself: Playwright would scroll to touch it. */
    const touchIt = (target: Locator) => target.evaluate((one: HTMLElement) => one.click());
    let top = 300;
    const expectKept = async () => {
      await expectRanking(page);
      expect(await idsInOrder(page)).toEqual(families.map(({ id }) => id));
      await expect.poll(() => scrollTop(page)).toBe(top);
    };
    await page.evaluate(() => window.scrollTo(0, 300));

    // What was there is seen before anything is read.
    let isHeld = true;
    await page.route(RANKING, (route) => (isHeld ? undefined : route.fallback()));
    await touchIt(segment(page, 'family'));
    await expectSegment(page, 'family');
    await touchIt(rankingTab(page));
    await expectKept();
    expect(await page.evaluate(() => history.length)).toBe(start);
    for (const [name, tab] of [
      ['Mochila', backpackTab],
      ['Clan', clanTab],
      ['Casa', homeTab],
    ] as const) {
      await touchIt(tab(page));
      await expectBar(page, name);
      await touchIt(wallTab(page));
      await expectKept();
    }
    isHeld = false;

    const looked = cardOf(page, families[4]?.id as string);
    const before = await boxOf(looked);
    await page.context().setOffline(true);
    await expectOfflineBand(page);
    await expectInSight(offlineBand(page));
    // The band comes over the page, which scrolls as much as that: what is looked at does not move.
    await expect.poll(async () => (await boxOf(looked)).y).toBe(before.y);
    top = await scrollTop(page);
    await touchIt(segment(page, 'clan'));
    await touchIt(rankingTab(page));
    await expectKept();
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    await expect(retry(page)).toHaveCount(0);
    await page.context().setOffline(false);

    await page.goBack();
    await expectBar(page, 'Casa');
  });

  test('E08-REQ-65 (R411): a reload and «Salir» forget it, also for the same one', async ({
    page,
  }) => {
    await serving(page, { families: THREE });
    await enter(page);
    await openRanking(page);
    await expectFamilies(page, THREE);

    await page.reload();
    await expect(tabBar(page)).toBeVisible();
    await homeTab(page).click();
    await openWall(page);
    await expectSegment(page, 'family');
    await chooseRanking(page);
    await homeTab(page).click();
    await signOut(page);
    await profile(page, NOA).click();
    await typePin(page, PIN);
    await expectBar(page, 'Casa');
    await openWall(page);
    await expectSegment(page, 'family');

    await page.route(RANKING, () => undefined);
    await rankingTab(page).click();
    await expect(announced(page, LABELS.loading)).toBeAttached();
    await expectNoAnswer(page);
  });

  test('E08-REQ-55, E08-REQ-65 (R410): a session that ends asks for the PIN and comes back to it', async ({
    page,
  }) => {
    await serving(page, { families: THREE });
    await enter(page);
    await openRanking(page);
    closeSessionsOf(NOA);

    await comeBackToTheApp(page);

    await expect(button(page, LABELS.erase)).toBeVisible();
    await expect(page.getByText(LABELS.rankingFoot)).toHaveCount(0);
    const read = rankingTaken(page);
    read.catch(() => {});
    await typePin(page, PIN);
    await expectBar(page, 'Muro');
    await expectRanking(page);
    await read;
    await expectFamilies(page, THREE);
  });

  test('E08-REQ-65 (R410): with the `memberId` of another one, the web starts again', async ({
    page,
  }) => {
    await serving(page, { families: THREE });
    await enter(page);
    await openRanking(page);
    await gilEnters(page, GIL);

    await comeBackToTheApp(page);

    // `gilEnters` keeps «Yo» from the tab: it cannot tell yet who is there.
    await expect(retry(page)).toBeVisible();
    await expect(cards(page)).toHaveCount(0);
  });

  test('E08-REQ-65 (R410, R411): another profile finds nothing of what was there, and nor does the first one after it', async ({
    page,
  }) => {
    await serving(page, { families: THREE });
    await enter(page);
    await openRanking(page);
    await expectFamilies(page, THREE);
    /** From another tab, so that «Salir» is never touched in this one. */
    const nowIs = async (who: string) => {
      await gilEnters(page, who);
      await page.unroute('**/api/me');
      const answer = rankingTaken(page);
      answer.catch(() => {});
      await comeBackToTheApp(page);
      expect((await answer).memberId, 'control').toBe(memberIdOf(who));
      await expectBar(page, 'Casa');
      await expect(cards(page)).toHaveCount(0);
    };
    await nowIs(GIL);
    /** The Muro opens as the first time, and the ranking has nothing until it is answered. */
    const expectForgotten = async () => {
      await openWall(page);
      await expectSegment(page, 'family');
      await page.route(RANKING, () => undefined);
      await rankingTab(page).click();
      await expect(announced(page, LABELS.loading)).toBeAttached();
      await expectNoAnswer(page);
      await page.unroute(RANKING);
    };
    await expectForgotten();
    await nowIs(NOA);
    await expectForgotten();
  });

  for (const [when, act] of [
    ['on opening it', (page: Page) => rankingTab(page).click()],
    ['on coming back to it', comeBackToTheApp],
  ] as const) {
    test(`E08-REQ-55, E08-REQ-65 (R410): \`forbidden\` ${when}: the web starts again and says nothing`, async ({
      page,
    }) => {
      await serving(page, { families: THREE });
      await enter(page);
      await openWall(page);
      if (act === comeBackToTheApp) await chooseRanking(page);
      const ever = await watchFor(page, [LABELS.actionFailed, LABELS.retry]);
      await page.route(RANKING, (route) => route.fulfill(failure(403, 'forbidden')), { times: 1 });

      await act(page);

      await expectBar(page, 'Casa');
      await expect(rankingPanel(page)).toHaveCount(0);
      expect(await ever()).toEqual([]);
      // The same Member is still there, and it is read as ever.
      await wallReady(page);
      await wallTab(page).click();
      await expectRanking(page);
      await expectFamilies(page, THREE);
    });
  }
});

test.describe('touches and keys on a page that is scrolled', () => {
  const TEN = familiesWith(
    Array.from({ length: 10 }, (_, place) => [`Olivo ${place + 31}`, 100 - 5 * place] as const),
  );

  for (const [width, height] of [
    [320, 568],
    [360, 740],
  ] as const) {
    test(`E08-REQ-61 (R433): at ${width}×${height}, the second touch of a double one on «Familia» does nothing`, async ({
      page,
    }) => {
      await page.clock.install();
      await page.setViewportSize({ width, height });
      await serving(page, { families: TEN });
      await enter(page);
      await openRanking(page);
      await expectFamilies(page, TEN);
      await stopTheClock(page);
      await page.evaluate(() => window.scrollTo(0, 300));

      await touchTwice(page, segment(page, 'family'));

      await expectSegment(page, 'family');
      await expectBar(page, 'Muro');
      expect(await scrollTop(page), 'control: the page has moved under the finger').toBe(0);
      await expect(segment(page, 'family'), 'and the focus has not').toBeFocused();
      // The keyboard does not wait.
      await page.keyboard.press('End');
      await expectRanking(page);
      // Nor does the finger, once the time is over.
      await page.clock.runFor(HOLD_MS);
      await segment(page, 'family').click();
      await expectSegment(page, 'family');
      await page.clock.runFor(HOLD_MS);
      await meButton(page).click();
      await expect(headingOne(page, LABELS.me)).toBeVisible();
    });

    test(`E08-REQ-61, E08-REQ-65 (R411, R434): at ${width}×${height}, the keyboard on the bar does not move the page, which comes back where it was`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await serving(page, { families: TEN });
      await enter(page);
      await openRanking(page);
      await expectFamilies(page, TEN);
      for (const top of [0, 150]) {
        await page.evaluate((to) => window.scrollTo(0, to), top);
        await rankingTab(page).evaluate((tab: HTMLElement) => tab.focus({ preventScroll: true }));
        for (const tab of [homeTab, backpackTab, clanTab, wallTab, carodexTab]) {
          await page.keyboard.press('Tab');
          await expect(tab(page)).toBeFocused();
          await expectInSight(tab(page));
          expect(await scrollTop(page)).toBe(top);
        }
        await homeTab(page).focus();
        await page.keyboard.press('Enter');
        await expectBar(page, 'Casa');
        await wallTab(page).focus();
        await readingRanking(page, () => page.keyboard.press('Enter'));
        await expectRanking(page);
        await expect.poll(() => scrollTop(page)).toBe(top);
      }
    });
  }
});

test('E08-REQ-61 (R403): the Muro opens in «Familia», with the three segments in order', async ({
  page,
}) => {
  await serving(page, { families: THREE });
  await enter(page);
  const ofWall = page.waitForResponse((answer) => WALL.test(answer.url()));
  await wallTab(page).click();
  await ofWall;

  await expectSegment(page, 'family');
  await expect(segments(page).getByRole('tab')).toHaveText([
    LABELS.ofFamily,
    LABELS.clanTab,
    LABELS.rankingTab,
  ]);
  // Neither a mark nor a number in the bar because of it.
  const name = await wallTab(page).evaluate((tab) => tab.textContent);
  await chooseRanking(page);
  expect(await wallTab(page).evaluate((tab) => tab.textContent)).toBe(name);
});
