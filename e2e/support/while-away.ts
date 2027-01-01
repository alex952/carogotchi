/**
 * Steps of the browser tests of story 8.2. Screens: `apps/api/test/CONTRACTS-8.2.md`, whose R367 says how
 * each thing is found. Families and who they have are in `social.ts`; what has happened, in `giveFacts`
 * and `giveDateWithEgg` of `database.ts`.
 */
import { expect, type Locator, type Page } from '@playwright/test';
import type { WhileAwayCounts, WhileAwayResponse } from '../../packages/contracts/src/wall';
import { home } from './adoption';
import { expectNoBar } from './backpack';
import { button, profile, redeemCode, typePin } from './entry';
import { PRIZE_HOLD_MS, sceneMain } from './friendship';
import { LABELS } from './labels';
import { HOLD_MS, IRIS, memberIdOf, OTHER_FAMILY, PIN } from './social';

export type { WhileAwayCounts, WhileAwayResponse };

export const WHILE_AWAY = '/api/while-away';
export const SEEN = '/api/while-away/seen';

/* ---------- Coming in ---------- */

/** From a first visit to the PIN pad of that Member. */
export async function atPin(page: Page, name = IRIS, code = OTHER_FAMILY.code) {
  await page.goto('/');
  await redeemCode(page, code);
  await profile(page, name).click();
  await expect(button(page, LABELS.erase)).toBeVisible();
}

/** The same and the PIN, without waiting for what comes after it. */
export async function comeIn(page: Page, name = IRIS, code = OTHER_FAMILY.code) {
  await atPin(page, name, code);
  await typePin(page, PIN);
}

/** The `X-Refresh` of each read of the summary from now on. */
export function awayReads(page: Page) {
  const reads: (string | undefined)[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === WHILE_AWAY) reads.push(request.headers()['x-refresh']);
  });
  return reads;
}

/** The body of each «¡Vale!» that the page sends from now on. */
export function marksSent(page: Page) {
  const sent: { memberId: string; upToSeq: number }[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === SEEN) sent.push(request.postDataJSON());
  });
  return sent;
}

/** The next answer of the summary, once the page has it. */
export async function awayTaken(page: Page): Promise<WhileAwayResponse> {
  const response = await page.waitForResponse(
    (answer) => new URL(answer.url()).pathname === WHILE_AWAY,
  );
  await response.finished();
  return (await response.json()) as WhileAwayResponse;
}

/* ---------- The steps ---------- */

const mainNamed = (page: Page, name: string) => page.getByRole('main', { name, exact: true });
export const eggStep = (page: Page) => mainNamed(page, LABELS.friendshipEgg);
export const dateStep = sceneMain;
export const summary = (page: Page) => mainNamed(page, LABELS.whileAway);
export const anyStep = (page: Page) => eggStep(page).or(dateStep(page)).or(summary(page));

export const seeEggKey = (page: Page) => button(eggStep(page), LABELS.seeEgg);
export const goOnKey = (page: Page) => button(dateStep(page), LABELS.goOn);
export const skipKey = (page: Page) => button(dateStep(page), LABELS.skip);
export const backAway = (page: Page) => button(anyStep(page), LABELS.back);
export const okayAway = (page: Page) => button(summary(page), LABELS.okay);
export const summaryTitle = (page: Page) =>
  summary(page).getByRole('heading', { level: 1, name: LABELS.whileAway, exact: true });

/** The button of an egg or of a date takes a touch and a key (R352). */
export const settled = (key: Locator) => expect(key).not.toHaveAttribute('aria-disabled', 'true');
/**
 * Until the summary, or Casa after it, takes a touch. Nothing on the page shows it. After an egg or a
 * date the summary waits longer (R386).
 */
export const awayReady = (page: Page, { afterStep = false } = {}) =>
  page.waitForTimeout((afterStep ? PRIZE_HOLD_MS : HOLD_MS) + 100);

/** From the first step to the summary, which takes a touch: every egg and every date, one by one. */
export async function goThrough(page: Page) {
  await expect(anyStep(page)).toBeVisible();
  let steps = 0;
  for (; (await summary(page).count()) === 0; steps += 1) {
    expect(steps, 'the steps come to an end').toBeLessThan(20);
    const key = seeEggKey(page).or(goOnKey(page));
    await settled(key);
    await key.click();
    // The next one, whose button waits again, or the summary.
    await expect(summary(page).or(key.and(page.locator('[aria-disabled="true"]')))).toBeVisible();
  }
  await expect(summary(page)).toBeVisible();
  await awayReady(page, { afterStep: steps > 0 });
}

/** Casa, without any step of this over it. */
export async function expectCasa(page: Page) {
  await expect(home(page)).toBeVisible();
  await expect(anyStep(page)).toHaveCount(0);
}

/** A full screen: neither Casa nor its bar can be reached. */
export async function expectOverCasa(page: Page) {
  await expect(home(page)).toHaveCount(0);
  await expect(button(page, LABELS.me)).toHaveCount(0);
  await expectNoBar(page);
}

/* ---------- The summary ---------- */

export const people = (page: Page) => summary(page).locator('li[data-person]');
export const personRow = (page: Page, name: string) =>
  summary(page).locator(`li[data-person="${memberIdOf(name)}"]`);
export const peopleShown = (page: Page) =>
  people(page).evaluateAll((all) => all.map((one) => one.getAttribute('data-person')));
export const countIn = (row: Locator, what: keyof WhileAwayCounts) =>
  row.locator(`[data-count="${what}"]`);

/** That row counts those things, in the order of the screen, and no other. */
export async function expectCounts(row: Locator, counts: Partial<WhileAwayCounts>) {
  const order = ['visit', 'help', 'gift', 'date', 'emote'] as const;
  const told = order.filter((what) => counts[what]);
  await expect(row.locator('[data-count]')).toHaveCount(told.length);
  for (const [at, what] of told.entries()) {
    await expect(row.locator('[data-count]').nth(at)).toHaveAttribute('data-count', what);
    await expect(countIn(row, what)).toHaveText(LABELS.didCount(what, counts[what] as number));
  }
}

/** «Responder» of that person, found by its name, which says how many Emotes are left. */
export const replyKey = (page: Page, name: string, left = 5) =>
  button(personRow(page, name), LABELS.replyTo(name, left));
/** The same one whatever its name is by now. */
export const replyOf = (page: Page, name: string) =>
  personRow(page, name).getByRole('button', { name: new RegExp(`^${LABELS.reply} a `) });

/** With uses left, its squares; without, the moon and «Mañana» (R359). */
export async function expectReply(page: Page, name: string, left: number, max = 5) {
  const key = replyKey(page, name, left);
  await expect(key).toBeVisible();
  await expect(key.getByText(LABELS.reply, { exact: true })).toBeVisible();
  const squares = key.locator('.limit-square[data-full]');
  if (left === 0) {
    await expect(squares).toHaveCount(0);
    await expect(key).toHaveAttribute('aria-disabled', 'true');
    await expect(key.getByText(LABELS.tomorrow, { exact: true })).toBeVisible();
    await expect(key.locator('svg').first()).toBeVisible();
    return;
  }
  await expect(key.locator('[data-limit="emote"]')).toHaveCount(1);
  await expect(key.getByText(LABELS.tomorrow)).toHaveCount(0);
  await expect
    .poll(() => squares.evaluateAll((all) => all.map((one) => one.getAttribute('data-full'))))
    .toEqual(Array.from({ length: max }, (_, at) => String(at < left)));
}

export const seeAllKey = (page: Page) => button(summary(page), LABELS.seeAllInWall);
export const howTheyAre = (page: Page) =>
  summary(page).getByRole('list', { name: LABELS.howTheyAre, exact: true });
