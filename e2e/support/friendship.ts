/**
 * Steps of the browser tests of stories 7.1 and 7.2. Screens: `apps/api/test/CONTRACTS-7.1.md`, whose R194
 * says how each thing is found, and `CONTRACTS-7.2.md`, whose R248 does so for what it adds. Families and
 * the rest of a visit are in `social.ts`.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, type Locator, type Page, type Route } from '@playwright/test';
import { failure, LIST } from './adoption';
import { drawingOf } from './backpack';
import { drawnInDesign } from './collection';
import {
  giveFriendship,
  givePet,
  givePets,
  giveUses,
  localRow,
  localSql,
  type PetSeed,
} from './database';
import { prizeNamed } from './eggs';
import { button, typePin } from './entry';
import { LABELS } from './labels';
import { comeBackToTheApp } from './pin-session';
import {
  atClan,
  DATE,
  families,
  HOLD_MS,
  IRIS,
  NOA,
  OTHER_FAMILY,
  openVisit,
  PIN,
  petIdNamed,
  unfold,
  well,
} from './social';
import { closeSessionsOf } from './use-items';

/** Own: it goes. Of Noa. */
export const MUSGO = 'Musgo';
/** Visited. Of Iris, of the other Family. */
export const BRISA = 'Brisa';
export const NUBE = 'Nube';
export const ZARZA = 'Zarza';
export const CARDO = 'Cardo';

export const LIVE = '[aria-live="polite"], [role="status"], [role="log"], output';

/* ---------- The visit ---------- */

export interface Scenario {
  /** Without it, one that is well. */
  readonly visited?: PetSeed;
  /** Those of Noa, in the order of the strip. Without it, Musgo, which is well. */
  readonly own?: readonly PetSeed[];
  /** The dates that Noa has already had today. */
  readonly used?: number;
}

/** What Noa and Iris have. Before anybody enters. */
export function seed({ visited = well(BRISA), own = [well(MUSGO)], used = 0 }: Scenario = {}) {
  givePet(IRIS, visited);
  const [first, ...others] = own;
  if (first) givePets(NOA, [first, ...others]);
  // After them, because giving a Carogotchi forgets the uses of its owner.
  if (used) giveUses(NOA, 'date', used);
}

/** From Clan to the visit of the only one that Iris has. */
export async function openBrisa(page: Page, name = BRISA) {
  await unfold(page, OTHER_FAMILY.name, IRIS);
  await openVisit(page, families(page).getByRole('button', { name }).first(), name);
}

/** The visit by Noa, without a word about what story 7.1 puts in it. */
export async function visit(page: Page, scenario: Scenario = {}, name = BRISA) {
  seed(scenario);
  await atClan(page);
  await openBrisa(page, name);
}

/**
 * As `visit`, with nothing known of the list of Carogotchis of Noa (R180). Casa lets nobody leave
 * before its first read, so the session ends with the visit open: the PIN leads back to it, with
 * what was read forgotten, and no later read of the list is answered.
 */
export async function visitWithoutList(page: Page, scenario: Scenario = {}) {
  await visit(page, scenario);
  closeSessionsOf(NOA);
  await page.route(`**${LIST}`, (route) => route.fulfill(failure(500, 'internal')));
  await comeBackToTheApp(page);
  await typePin(page, PIN);
  await expect(page.getByRole('main', { name: BRISA, exact: true })).toBeVisible();
}

/** The same, and «Cita» is there: what every step after it needs. */
export async function visiting(page: Page, scenario: Scenario = {}) {
  await visit(page, scenario);
  await expectDate(page);
}

export const expectDate = (page: Page) =>
  expect(dateOf(page), 'story 7.1: «Cita» is in the visit').toBeVisible();

/* ---------- «Cita» and the card ---------- */

/** The button whatever its name is by now. */
export const dateOf = (page: Page) => page.locator('button[data-interaction="date"]');
/** Found by its name, which says how many are left today. */
export const dateKey = (page: Page, left = 1) =>
  button(page, LABELS.sendButton(LABELS.dateRow as 'Cita', left));
export const dateSquares = (page: Page) => page.locator('[data-limit="date"] [data-full]');

/** With a use left, its square is in it; without, «Mañana» is (R174). */
export async function expectDateUses(page: Page, left: 0 | 1) {
  const key = dateKey(page, left);
  await expect(key).toBeVisible();
  await expect(key).toHaveAttribute('data-interaction', 'date');
  await expect(dateSquares(page)).toHaveCount(left);
  await expect(key.locator('[data-full]')).toHaveCount(left);
  await expect(key.getByText(LABELS.tomorrow, { exact: true })).toHaveCount(1 - left);
}

export const meterIn = (scope: Page | Locator) =>
  scope.getByRole('meter', { name: LABELS.friendship, exact: true });

/** Five hearts in their order, the first `level` of them full, and none of them heard (R194). */
export async function expectHeartsIn(scope: Locator, level: number) {
  const hearts = scope.locator('[data-heart]');
  await expect(hearts).toHaveCount(5);
  await expect
    .poll(() => hearts.evaluateAll((all) => all.map((one) => one.getAttribute('data-heart'))))
    .toEqual(Array.from({ length: 5 }, (_, at) => (at < level ? 'full' : 'empty')));
  const hidden = await hearts.evaluateAll((all) =>
    // The children of a meter are presentational for a screen reader as they are.
    all.every((one) => !!one.closest('[aria-hidden="true"], [role="meter"]')),
  );
  expect(hidden, 'no heart is heard').toBe(true);
}

/** The one meter of the screen, with that level (R194). */
export async function expectFriendship(page: Page, level: number) {
  const meter = meterIn(page);
  await expect(meter).toHaveCount(1);
  await expect(meter).toHaveAttribute('aria-valuemin', '0');
  await expect(meter).toHaveAttribute('aria-valuemax', '5');
  await expect(meter).toHaveAttribute('aria-valuenow', String(level));
  await expect(meter).toHaveAttribute('aria-valuetext', LABELS.hearts(level));
  await expectHeartsIn(meter, level);
}

/** The icon of «Cita» that the product owner approved, in place of that of DESIGN.md (R202). */
export function approvedDateIcon(): string[] {
  const file = path.resolve(import.meta.dirname, '../../apps/api/test/CONTRACTS-7.1.md');
  const map = /^\*\*`date`\*\*.*\n\n```text\n([^`]+)\n```/m.exec(readFileSync(file, 'utf8'))?.[1];
  if (!map) throw new Error('CONTRACTS-7.1.md has no icon of «Cita»');
  return map.split('\n');
}

/** The drawing of a heart, which may be the element with `data-heart` or be inside it. */
export const heartIcon = (scope: Locator, at: number) =>
  scope.locator('[data-heart]').nth(at).locator('xpath=descendant-or-self::*[local-name()="svg"]');

export async function expectHeartDrawing(scope: Locator, at: number, full: boolean, side: number) {
  const icon = heartIcon(scope, at);
  expect(await drawingOf(icon, 16)).toEqual(drawnInDesign(full ? 'heart-full' : 'heart-empty'));
  expect(await icon.boundingBox()).toMatchObject({ width: side, height: side });
}

/** Every text that is seen, and every drawing, from the bottom of the send buttons down. */
export const underTheButtons = (page: Page) =>
  page.evaluate(() => {
    const keys = [...document.querySelectorAll('button[data-interaction]')];
    const bottom = Math.max(...keys.map((key) => key.getBoundingClientRect().bottom));
    const main = keys[0]?.closest('main') ?? document.body;
    const texts: string[] = [];
    const words = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      const text = words.currentNode;
      if (!text.nodeValue?.trim() || text.parentElement?.closest('.visually-hidden')) continue;
      const range = document.createRange();
      range.selectNodeContents(text);
      const box = range.getBoundingClientRect();
      if (box.width > 1 && box.top >= bottom - 1) texts.push(text.nodeValue.trim());
    }
    const drawings = [...main.querySelectorAll('svg, img')].filter((one) => {
      const box = one.getBoundingClientRect();
      return box.width > 0 && box.top >= bottom - 1 && !one.closest('nav');
    }).length;
    return { texts, drawings };
  });

/* ---------- The sheet and the question ---------- */

export const dateSheet = (page: Page) =>
  page.getByRole('dialog', { name: LABELS.dateSheet, exact: true });
export const dateRows = (page: Page) => dateSheet(page).getByRole('listitem').getByRole('button');
/** A row by its name: with the reason, if that one cannot go. */
export const dateRow = (page: Page, name = MUSGO, level = 0, reason?: string) =>
  button(dateSheet(page), LABELS.dateOption(name, level, reason));
export const eggRow = (page: Page) => button(dateSheet(page), LABELS.dateEgg);
export const closeSheet = (page: Page) => button(dateSheet(page), LABELS.close);
export const dialogs = (page: Page) => page.getByRole('dialog').or(page.getByRole('alertdialog'));

export async function openDate(page: Page, left = 1) {
  await dateKey(page, left).click();
  await expect(dateSheet(page)).toBeVisible();
  return dateSheet(page);
}

export const question = (page: Page, own = MUSGO, visited = BRISA) => {
  const name = LABELS.dateQuestion(own, visited);
  return page
    .getByRole('dialog', { name, exact: true })
    .or(page.getByRole('alertdialog', { name, exact: true }));
};
export const goKey = (page: Page, own = MUSGO) => button(question(page, own), LABELS.goOnDate);
export const noKey = (page: Page, own = MUSGO) => button(question(page, own), LABELS.no);

/** From the visit to the question about that one. */
export async function ask(page: Page, own = MUSGO, level = 0) {
  await openDate(page);
  await dateRow(page, own, level).click();
  await expect(question(page, own)).toBeVisible();
}

/** Until what has just opened takes a touch. Nothing on the page shows it. */
export const letGo = (page: Page) => page.waitForTimeout(HOLD_MS + 100);

/** From the visit until the date is on its way. */
export async function goOnDate(page: Page, own = MUSGO, level = 0) {
  await ask(page, own, level);
  await letGo(page);
  await goKey(page, own).click();
}

/* ---------- The scene ---------- */

export const sceneMain = (page: Page) =>
  page.getByRole('main', { name: LABELS.dateScene, exact: true });
export const okayKey = (page: Page) => button(sceneMain(page), LABELS.okay);
export const drawingOfDate = (page: Page, own = MUSGO, visited = BRISA) =>
  sceneMain(page).getByRole('img', { name: LABELS.onADate(own, visited), exact: true });

export async function expectScene(page: Page, own = MUSGO, visited = BRISA) {
  await expect(sceneMain(page)).toBeVisible();
  await expect(drawingOfDate(page, own, visited)).toBeVisible();
  await expect(sceneMain(page).getByText(LABELS.closerFriends(own, visited))).not.toHaveCount(0);
  await expect(dialogs(page)).toHaveCount(0);
}

/** «¡Vale!», once it takes a touch (R192). */
export async function closeScene(page: Page) {
  await expect(okayKey(page)).not.toHaveAttribute('aria-disabled', 'true');
  await okayKey(page).click();
  await expect(sceneMain(page)).toHaveCount(0);
}

/**
 * Notes, from now on, how many hearts of the scene are full and when. Call it before the date is
 * sent. The scene is told from the visit by its layer.
 */
export async function watchHearts(page: Page) {
  await page.evaluate(() => {
    const seen: { full: number; at: number; level: string | null }[] = [];
    Object.assign(window, { heartsSeen: seen });
    const look = () => {
      // The one of the visit is still behind, hidden.
      const scene = document.querySelector('[data-layer="date-hearts"]')?.closest('main');
      const meter = scene?.querySelector('[role="meter"]');
      if (!meter) return;
      const full = meter.querySelectorAll('[data-heart="full"]').length;
      if (seen.at(-1)?.full === full) return;
      seen.push({ full, at: performance.now(), level: meter.getAttribute('aria-valuenow') });
    };
    new MutationObserver(look).observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
    });
  });
  return () =>
    page.evaluate(
      () =>
        (
          window as unknown as {
            heartsSeen: { full: number; at: number; level: string | null }[];
          }
        ).heartsSeen,
    );
}

export const running = (scope: Locator) =>
  scope.evaluate(
    (element) =>
      element.getAnimations({ subtree: true }).filter(({ playState }) => playState === 'running')
        .length,
  );

/* ---------- What goes to the server and what it holds ---------- */

/** The body of each date that the page sends from now on, and the id in its path. */
export function datesSent(page: Page) {
  const sent: Record<string, string>[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    const id = /^\/api\/carogotchis\/([^/]+)\/date$/.exec(pathname)?.[1];
    if (request.method() !== 'POST' || !id) return;
    sent.push({ id, ...JSON.parse(request.postData() ?? '{}') });
  });
  return sent;
}

/** The next one gets that answer, or none, and the server is not asked. */
export const refuseDate = (page: Page, answer: Parameters<Route['fulfill']>[0] | null) =>
  page.route(`**${DATE}`, (route) => (answer ? route.fulfill(answer) : route.abort()), {
    times: 1,
  });

/** The next answer to a date, once the page has it. */
export async function dateAnswered(page: Page) {
  const response = await page.waitForResponse((answer) =>
    new URL(answer.url()).pathname.endsWith('/date'),
  );
  await response.finished();
}

const count = (query: string) => Number(localRow(query)?.n ?? 0);

/** What the server has of the dates of that Member: the uses of today and the facts. */
export function datesWritten(member = NOA) {
  const id = `(SELECT id FROM members WHERE display_name = '${member}')`;
  return {
    uses: count(
      `SELECT SUM(count) AS n FROM daily_usage WHERE usage_type = 'date' AND member_id = ${id}`,
    ),
    facts: count(
      `SELECT COUNT(*) AS n FROM activity WHERE type = 'interaction.date' AND actor_member_id = ${id}`,
    ),
  };
}

export const friendshipRows = () => count('SELECT COUNT(*) AS n FROM friendships');

export function friendshipOf(one = MUSGO, other = BRISA) {
  const ids = [petIdNamed(one), petIdNamed(other)].map((id) => `'${id}'`).join(', ');
  return localRow(
    'SELECT points, level, milestones_granted, version FROM friendships ' +
      `WHERE carogotchi_a_id IN (${ids}) AND carogotchi_b_id IN (${ids})`,
  );
}

/* ---------- The egg of a friendship (story 7.2) ---------- */

/** The prize of 5.2 with its title (R240). */
export const friendshipPrize = prizeNamed(LABELS.friendshipEgg);

/** For how long its buttons take nothing: more than those of 5.2, because it comes after a scene (R256). */
export const PRIZE_HOLD_MS = 1000;

/** The visit to Brisa by Noa, whose next date gives an egg unless `milestones` were given already. */
export async function aboutToWin(
  page: Page,
  {
    points = 19,
    milestones,
    ...scenario
  }: Scenario & { points?: number; milestones?: number } = {},
) {
  seed(scenario);
  giveFriendship(MUSGO, BRISA, points, milestones);
  await atClan(page);
  await openBrisa(page);
  await expectDate(page);
}

/** From that visit until the scene is there, with the fifth heart. */
export async function haveDate(page: Page, level = 4) {
  await goOnDate(page, MUSGO, level);
  await expectScene(page);
}

/** From the visit to the prize, whose buttons take a touch already. */
export async function atFriendshipPrize(
  page: Page,
  scenario: Parameters<typeof aboutToWin>[1] = {},
  main: (page: Page) => Locator = friendshipPrize.seeEgg,
) {
  await aboutToWin(page, scenario);
  await haveDate(page);
  await closeScene(page);
  await friendshipPrize.prizeReady(page, main);
}

/** The pair, as if its dates had left it there. Every egg that waits stays. */
export const setFriendship = (points: number, milestones: number) =>
  localSql(
    `UPDATE friendships SET points = ${points}, level = ${Math.min(5, Math.floor(points / 4))}, ` +
      `milestones_granted = ${milestones}, version = version + 1`,
  );

/** The icon at the end of the hearts of the card. */
export const eggIcon = (scope: Page | Locator) => scope.locator('[data-friendship-egg]');
/** Its drawing, which may be the element itself or be inside it. */
export const eggDrawing = (scope: Page | Locator) =>
  eggIcon(scope).locator('xpath=descendant-or-self::*[local-name()="svg"]');

/** The content is read as a file, as in `eggs.ts`. */
const RULES: Record<'pointsWell' | 'pointsUnwell' | 'firstEggAt' | 'eggEvery', number> = JSON.parse(
  readFileSync(
    path.resolve(import.meta.dirname, '../../packages/content/src/friendship.json'),
    'utf8',
  ),
);

/** The dates that are left with these points if each one is with one that is well (R255). */
export function datesLeft(points: number) {
  let egg = RULES.firstEggAt;
  while (egg <= points) egg += RULES.eggEvery;
  return Math.ceil((egg - points) / Math.max(RULES.pointsWell, RULES.pointsUnwell));
}

/** The line under the hearts, whatever its number is. */
export const DATES_TO_GO = /Falta 1 cita para el huevo|Faltan \d+ citas para el huevo/;

/** What the card has besides its hearts: with one of another Family and these points, or of the same. */
export async function expectCardOf(page: Page, family: 'another' | 'the same', points = 0) {
  const [line, other] =
    family === 'another'
      ? [LABELS.datesToGo(datesLeft(points)), LABELS.onlyAcrossFamilies]
      : [LABELS.onlyAcrossFamilies, /Faltan? /];
  await expect(page.getByText(line, { exact: true })).toHaveCount(1);
  await expect(page.getByText(line, { exact: true })).toBeVisible();
  await expect(page.getByText(other)).toHaveCount(0);
  await expect(eggIcon(page)).toHaveCount(family === 'another' ? 1 : 0);
  if (family !== 'another') return;
  await expect(eggIcon(meterIn(page)), 'out of the meter').toHaveCount(0);
  expect(await eggIcon(page).evaluate((one) => !!one.closest('[aria-hidden="true"]'))).toBe(true);
  expect(await drawingOf(eggDrawing(page), 16)).toEqual(drawnInDesign('friendship-egg'));
  expect(await eggDrawing(page).boundingBox()).toMatchObject({ width: 32, height: 32 });
}

/**
 * Notes, from now on, the title of the screen in each frame that is painted: a screen that is only
 * there between two of them is not seen by anybody.
 */
export async function watchScreens(page: Page) {
  await page.evaluate(() => {
    const seen: string[] = [];
    Object.assign(window, { screensSeen: seen });
    const look = () => {
      const main = [...document.querySelectorAll('main')].find((one) => one.checkVisibility());
      const title = main?.querySelector('h1')?.textContent;
      if (title && seen.at(-1) !== title) seen.push(title);
      requestAnimationFrame(look);
    };
    look();
  });
  return () =>
    page.evaluate(() => (window as unknown as { screensSeen: readonly string[] }).screensSeen);
}
