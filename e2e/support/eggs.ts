/**
 * Steps and checks of the browser tests of story 5.2. Screens: `apps/api/test/CONTRACTS-5.2.md`. Those of
 * the prize and of «Huevos esperando» are also of story 7.2.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, type Locator, type Page } from '@playwright/test';
import { home, LIST } from './adoption';
import { ITEMS_PATH } from './backpack';
import { allPets, allPetsButton, group } from './collection';
import { localRow, localSql } from './database';
import { button, profile, redeemCode, typePin } from './entry';
import { LABELS } from './labels';

/** The Family that these tests create and remove, with its invented code and Members. */
export const FAMILY = { name: 'Olivo Veintidós', code: '2222HMES22' };
export const NOA = 'Noa 22';
export const GIL = 'Gil 22';
export const PIN = '4071';

export const CLAIM = '/api/eggs/*/claim';

const CONTENT = path.resolve(import.meta.dirname, '../../packages/content/src');

/** The content is read as files: Node does not import JSON the way that the build does. */
const content = <Shape>(file: string): Shape =>
  JSON.parse(readFileSync(path.join(CONTENT, file), 'utf8')) as Shape;

interface CatalogueSpecies {
  readonly id: string;
  readonly name: string;
  readonly origin: 'normal' | 'friendship';
  readonly rarity?: 'common' | 'rare' | 'very_rare';
}

/** Every Species of the content. No test names one. */
export const CATALOGUE = readdirSync(path.join(CONTENT, 'species')).map((file) =>
  content<CatalogueSpecies>(`species/${file}`),
);

/** One that no adoption gives, so that its drawing is told from that of `SPECIES`. */
export const RARE = CATALOGUE.find(({ rarity }) => rarity === 'rare') as CatalogueSpecies;
export const VERY_RARE = CATALOGUE.find(({ rarity }) => rarity === 'very_rare') as CatalogueSpecies;

/* ---------- What the server holds ---------- */

const idOf = (member: string) => `(SELECT id FROM members WHERE display_name = '${member}')`;

export const eggRow = (grantId: string) =>
  localRow(`SELECT status, carogotchi_id, content_id FROM grants WHERE id = '${grantId}'`);

/** The newest egg that the Member has won and waits. */
export const lastEgg = (member = NOA) =>
  localRow(
    `SELECT id, content_id, reason FROM grants WHERE member_id = ${idOf(member)} ` +
      "AND kind = 'egg' AND status = 'pending' ORDER BY created_at DESC, id DESC LIMIT 1",
  );

export const waitingCount = (member = NOA) =>
  Number(
    localRow(
      `SELECT COUNT(*) AS n FROM grants WHERE member_id = ${idOf(member)} ` +
        "AND kind = 'egg' AND status = 'pending'",
    )?.n,
  );

export const petCount = (member = NOA) =>
  Number(localRow(`SELECT COUNT(*) AS n FROM carogotchis WHERE member_id = ${idOf(member)}`)?.n);

export const streakOf = (member: string) =>
  localRow(`SELECT current, best, last_day FROM streaks WHERE member_id = ${idOf(member)}`);

/** As if that Member had never cared for anybody. */
export const forgetStreak = (member: string) =>
  localSql(`DELETE FROM streaks WHERE member_id = ${idOf(member)}`);

/** As if their last care had been a day before: the next one is that of another day. */
export function aDayGoesBy(member: string) {
  const last = Date.parse(`${streakOf(member)?.last_day}T00:00:00Z`);
  const before = new Date(last - 86_400_000).toISOString().slice(0, 10);
  localSql(`UPDATE streaks SET last_day = '${before}' WHERE member_id = ${idOf(member)}`);
}

/** As if another device had brought home that egg, and what came out of it had not been read yet. */
export const claimElsewhere = (grantId: string) =>
  localSql(
    `UPDATE grants SET status = 'delivered', delivered_at = ${Date.now()}, version = version + 1 ` +
      `WHERE id = '${grantId}'`,
  );

/** As if it had never been granted: it is not there for anybody. */
export const eggGone = (grantId: string) => localSql(`DELETE FROM grants WHERE id = '${grantId}'`);

/** The answer of the API to that egg, with the session of the page. */
export const claimByApi = (page: Page, grantId: string) =>
  page.evaluate(
    async ([to, json]) => {
      const response = await fetch(to as string, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: json,
      });
      const { error } = (await response.json()) as {
        error?: { code: string; details?: { reason?: string } };
      };
      return { status: response.status, code: error?.code, reason: error?.details?.reason };
    },
    [`/api/eggs/${grantId}/claim`, JSON.stringify({ commandId: crypto.randomUUID() })],
  );

/* ---------- Entering ---------- */

/** The next answer to that path, once the page has taken it in. */
async function taken(page: Page, to: string) {
  const response = await page.waitForResponse((answer) => new URL(answer.url()).pathname === to);
  await response.finished();
}

/**
 * From a first visit to Casa of that Member, with its two reads answered: what a test changes in the
 * database after it does not reach them.
 */
export async function enter(page: Page, name = NOA) {
  await page.goto('/');
  await redeemCode(page, FAMILY.code);
  await profile(page, name).click();
  const reads = Promise.all([taken(page, LIST), taken(page, ITEMS_PATH)]);
  // If the PIN is refused, what fails is the wait for Casa and not this one.
  reads.catch(() => {});
  await typePin(page, PIN);
  await expect(home(page)).toBeVisible();
  await reads;
  // Casa says nothing in its first 100 ms, so that a live region announces it.
  await page.waitForTimeout(150);
}

/* ---------- The prize ---------- */

/** Nothing on the page shows when its buttons begin to take a touch. */
export const READY_MS = 400;

/** The screen of an egg that has just been won, whose name is its title: story 7.2 has another one. */
export function prizeNamed(title: string) {
  const prize = (page: Page) => page.getByRole('main', { name: title, exact: true });
  const seeEgg = (page: Page) => button(prize(page), LABELS.seeEgg);
  return {
    prize,
    seeEgg,
    later: (page: Page) => button(prize(page), LABELS.later),
    myPets: (page: Page) => button(prize(page), LABELS.myPets),
    prizeTitle: (page: Page) => page.getByRole('heading', { level: 1, name: title, exact: true }),
    prizeEgg: (page: Page) => prize(page).getByRole('img', { name: LABELS.egg, exact: true }),

    /** The prize is on the screen, and its buttons take a touch. */
    async prizeReady(page: Page, main: (page: Page) => Locator = seeEgg) {
      await expect(prize(page)).toBeVisible();
      await expect(main(page)).toBeVisible();
      await expect(main(page)).not.toHaveAttribute('aria-disabled', 'true');
    },

    /** Notes, from now on, if the prize comes to the page, even for a moment, and when. */
    async watchPrize(page: Page) {
      await page.evaluate((wanted) => {
        const seen = { count: 0, there: false };
        Object.assign(window, { prizeSeen: seen });
        const look = () => {
          const there = [...document.querySelectorAll('h1')].some(
            (one) => one.textContent === wanted,
          );
          if (there && !seen.there) seen.count += 1;
          seen.there = there;
        };
        look();
        new MutationObserver(look).observe(document.body, {
          subtree: true,
          childList: true,
          characterData: true,
        });
      }, title);
      return () =>
        page.evaluate(
          () => (window as unknown as { prizeSeen: { count: number } }).prizeSeen.count,
        );
    },
  };
}

export const { prize, prizeTitle, prizeEgg, seeEgg, later, myPets, prizeReady, watchPrize } =
  prizeNamed(LABELS.newEgg);

/* ---------- The mark, and «Huevos esperando» ---------- */

/** «Todos» while an egg waits. */
export const newsButton = (page: Page) => button(page, LABELS.allPetsNews);
export const eitherAll = (page: Page) => allPetsButton(page).or(newsButton(page));
export const giftMark = (page: Page) => eitherAll(page).locator('.news-dot');

export async function openWaiting(page: Page) {
  await newsButton(page).click();
  await expect(allPets(page)).toBeVisible();
  return allPets(page);
}

export const waitingGroup = (page: Page) => group(page, LABELS.waitingEggs);
export const waitingRows = (page: Page) => waitingGroup(page).getByRole('listitem');
export const claimButton = (page: Page, number: number, total: number) =>
  button(allPets(page), LABELS.claimEgg(number, total));

/* ---------- What goes to the server ---------- */

export interface Claim {
  readonly path: string;
  readonly body: Record<string, unknown>;
}

/** Each `claim` that the page sends from now on. */
export function claimsOf(page: Page) {
  const sent: Claim[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (request.method() !== 'POST' || !/^\/api\/eggs\/[^/]+\/claim$/.test(pathname)) return;
    sent.push({ path: pathname, body: JSON.parse(request.postData() ?? '{}') });
  });
  return sent;
}
