/**
 * Steps of the browser tests of story 8.3. Screen: `apps/api/test/CONTRACTS-8.3.md`, whose R418 says how
 * each thing is found. The Muro and its segments are in `wall.ts`; the days that somebody has played, in
 * `givePlayedDays` of `database.ts`.
 */
import { expect, type Locator, type Page } from '@playwright/test';
import type { RankingFamily, RankingResponse } from '../../packages/contracts/src/wall';
import { LABELS } from './labels';
import { expectSegment, openWall, panel, segments, wallReady, wallTitle } from './wall';

export type { RankingFamily, RankingResponse };

/** Every read of the ranking, whatever comes after it. */
export const RANKING = /\/api\/ranking(\?|$)/;

/* ---------- The screen ---------- */

export const rankingTab = (page: Page) =>
  segments(page).getByRole('tab', { name: LABELS.rankingTab, exact: true });
export const rankingPanel = (page: Page) =>
  page.getByRole('tabpanel', { name: LABELS.rankingTab, exact: true });

/** «Ranking» is chosen and no other is, under the title of the Muro (R404). */
export async function expectRanking(page: Page) {
  await expect(rankingTab(page)).toHaveAttribute('aria-selected', 'true');
  await expect(segments(page).getByRole('tab', { selected: true })).toHaveCount(1);
  await expect(panel(page)).toHaveCount(1);
  await expect(rankingPanel(page)).toBeVisible();
  await expect(wallTitle(page)).toBeVisible();
}

export const weekHeading = (page: Page) => rankingPanel(page).getByRole('heading', { level: 2 });
export const list = (page: Page) => rankingPanel(page).getByRole('list');
export const cards = (page: Page) => rankingPanel(page).locator('li[data-family]');
export const cardOf = (page: Page, id: string) =>
  rankingPanel(page).locator(`li[data-family="${id}"]`);
export const positionIn = (card: Locator) => card.locator('[data-position]');
export const nameIn = (card: Locator) => card.locator('[data-family-name]');
export const barIn = (card: Locator) => card.locator('[data-rank-bar]');
export const fillIn = (card: Locator) => card.locator('[data-rank-fill]');
export const yoursIn = (card: Locator) => card.getByText(LABELS.yourFamily, { exact: true });
export const foot = (page: Page) =>
  rankingPanel(page).getByText(LABELS.rankingFoot, { exact: true });
export const todayLine = (page: Page) =>
  rankingPanel(page).getByText(LABELS.todayCounts, { exact: true });
export const sentence = (page: Page) =>
  rankingPanel(page).getByText(LABELS.weekStarts, { exact: true });

export const idsInOrder = (page: Page) =>
  cards(page).evaluateAll((all) => all.map((one) => one.getAttribute('data-family')));

/** How much of the inside of its bar is filled, in px, and how wide that inside is. */
export const filled = (card: Locator) =>
  barIn(card).evaluate((bar) => {
    const fill = bar.querySelector('[data-rank-fill]');
    return { px: fill?.getBoundingClientRect().width ?? Number.NaN, of: bar.clientWidth };
  });

/**
 * Each Family of the answer in its card, in that order, and nothing else of it. Without anybody who has
 * played there are no positions, neither seen nor heard (R432).
 */
export async function expectFamilies(page: Page, families: readonly RankingFamily[]) {
  await expect.poll(() => idsInOrder(page)).toEqual(families.map(({ id }) => id));
  const isPlayed = families.some(({ score }) => score > 0);
  for (const { id, name, own, score, position } of families) {
    const card = cardOf(page, id);
    if (!isPlayed) {
      await expect(positionIn(card)).toHaveCount(0);
      await expect(nameIn(card)).toHaveText(LABELS.rankHeard(undefined, name));
      await expect(yoursIn(card)).toHaveCount(own ? 1 : 0);
      await expect(barIn(card)).toBeVisible();
      await expect(card.getByRole('img')).toHaveCount(0);
      expect((await filled(card)).px).toBe(0);
      continue;
    }
    await expect(positionIn(card)).toHaveText(String(position));
    await expect(nameIn(card)).toHaveText(LABELS.rankHeard(position, name));
    await expect(yoursIn(card)).toHaveCount(own ? 1 : 0);
    const shared = families.some((one) => one.id !== id && one.position === position);
    await expect(card.getByRole('img')).toHaveCount(1);
    await expect(
      card.getByRole('img', { name: LABELS.rankBar(position, shared), exact: true }),
    ).toHaveAttribute('data-rank-bar');
    const { px, of } = await filled(card);
    expect(of, 'the inside of the bar').toBeGreaterThan(50);
    expect(Math.abs(px - (of * score) / 100), `${name}: ${px} of ${of}`).toBeLessThanOrEqual(1);
  }
}

/* ---------- Reading ---------- */

/** The next answer to a read of the ranking, once the page has it. */
export async function rankingTaken(page: Page): Promise<RankingResponse> {
  const response = await page.waitForResponse((answer) => RANKING.test(answer.url()));
  await response.finished();
  return (await response.json()) as RankingResponse;
}

/** Does it, and gives the answer of the read of the ranking that it brings. */
export async function readingRanking(page: Page, act: () => Promise<unknown>) {
  const read = rankingTaken(page);
  // If the act fails, that is what the test says.
  read.catch(() => {});
  await act();
  return read;
}

/** The `X-Refresh` and the query of each read from now on. */
export function rankingReads(page: Page) {
  const reads: { refresh: string | undefined; search: string }[] = [];
  page.on('request', (request) => {
    if (!RANKING.test(request.url())) return;
    reads.push({
      refresh: request.headers()['x-refresh'],
      search: new URL(request.url()).search,
    });
  });
  return reads;
}

/** Touches the segment, and waits for what it reads and until the page takes a touch again (R433). */
export async function chooseRanking(page: Page) {
  const read = await readingRanking(page, () => rankingTab(page).click());
  await expectRanking(page);
  await wallReady(page);
  return read;
}

/** From Casa to the segment. */
export async function openRanking(page: Page) {
  await openWall(page);
  await expectSegment(page, 'family');
  return chooseRanking(page);
}

/* ---------- Other answers ---------- */

const inventedId = (place: number) => `00000000-0000-4000-8000-${String(place).padStart(12, '0')}`;

/**
 * Families in the order of the answer, with the positions that go with their scores. One's own is the
 * first, or the one in the place `own`.
 */
export function familiesWith(
  seeds: readonly (readonly [name: string, score: number])[],
  own = 0,
): RankingFamily[] {
  const scores = [...new Set(seeds.map(([, score]) => score))];
  return seeds.map(([name, score], place) => ({
    id: inventedId(place + 1),
    name,
    own: place === own,
    score,
    position: scores.indexOf(score) + 1,
  }));
}

/** The same invented week whatever day it is: its Sunday, the Monday after it and the Tuesday after that. */
export const WEEKS = {
  sunday: { kind: 'current', firstDay: '2027-01-04', lastDay: '2027-01-10', finishedDays: 6 },
  monday: { kind: 'previous', firstDay: '2027-01-04', lastDay: '2027-01-10', finishedDays: 7 },
  tuesday: { kind: 'current', firstDay: '2027-01-11', lastDay: '2027-01-17', finishedDays: 1 },
} as const satisfies Record<string, RankingResponse['week']>;

/** What the real answer is changed to. `later` is added to its `serverNow`, in ms. */
export interface Served {
  readonly families?: readonly RankingFamily[];
  readonly week?: RankingResponse['week'];
  readonly later?: number;
}

/** Changes every answer before the page reads it, as `current` says at that moment. */
export const serveRanking = (page: Page, current: () => Served) =>
  page.route(RANKING, async (route) => {
    const response = await route.fetch();
    const body = (await response.json()) as RankingResponse;
    const { later = 0, ...changes } = current();
    await route.fulfill({
      response,
      json: { ...body, ...changes, serverNow: body.serverNow + later },
    });
  });
