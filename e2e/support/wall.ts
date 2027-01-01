/**
 * Steps of the browser tests of story 8.1. Screens: `apps/api/test/CONTRACTS-8.1.md`, whose R317 says how
 * each thing is found. Families, who they have and the visit are in `social.ts`; the facts, in
 * `giveFacts` of `database.ts`.
 */
import { expect, type Locator, type Page } from '@playwright/test';
import type { WallEntry, WallResponse } from '../../packages/contracts/src/wall';
import { hold } from './adoption';
import { wallTab } from './backpack';
import { drawnInDesign } from './collection';
import type { FactSeed } from './database';
import { button } from './entry';
import { headingOne } from './families';
import { approvedDateIcon } from './friendship';
import { INVENTED_CLAN_NAME } from './invented-names';
import { LABELS } from './labels';
import { sprite } from './scene';
import { enter, FAMILY, HOLD_MS, IRIS, NOA } from './social';

export type { WallEntry };
export type Scope = 'family' | 'clan';
export type Segment = typeof LABELS.ofFamily | typeof LABELS.clanTab;

/** Every read of the Muro, whatever its query is. */
export const WALL = /\/api\/wall\?/;
export const FIRST_PAGE = /\/api\/wall\?(?!.*\bcursor=)/;
export const NEXT_PAGE = /\/api\/wall\?.*\bcursor=/;

/** Its segment, its `scope` and its title (R296). «Ranking», which has no `scope`, is in `ranking.ts`. */
export const SEGMENTS = [
  { name: LABELS.ofFamily, scope: 'family', title: LABELS.wall },
  { name: LABELS.clanTab, scope: 'clan', title: INVENTED_CLAN_NAME },
] as const satisfies readonly { name: Segment; scope: Scope; title: string }[];

const segmentOf = (scope: Scope) => SEGMENTS[scope === 'family' ? 0 : 1];
export const firstPageOf = (scope: Scope) =>
  new RegExp(`/api/wall\\?(?!.*\\bcursor=).*\\bscope=${scope}\\b`);

/* ---------- The screen ---------- */

export const wallTitle = (page: Page, scope: Scope = 'family') =>
  headingOne(page, segmentOf(scope).title);
export const wallMain = (page: Page, scope: Scope = 'family') =>
  page.getByRole('main', { name: segmentOf(scope).title, exact: true });
export const segments = (page: Page) =>
  page.getByRole('tablist', { name: LABELS.wall, exact: true });
export const segment = (page: Page, scope: Scope) =>
  segments(page).getByRole('tab', { name: segmentOf(scope).name, exact: true });
export const panel = (page: Page) => page.getByRole('tabpanel');
export const panelOf = (page: Page, scope: Scope) =>
  page.getByRole('tabpanel', { name: segmentOf(scope).name, exact: true });

/** That segment is chosen and no other one is, with its title and its panel. */
export async function expectSegment(page: Page, scope: Scope) {
  for (const { scope: one } of SEGMENTS) {
    await expect(segment(page, one)).toHaveAttribute('aria-selected', String(one === scope));
  }
  await expect(segments(page).getByRole('tab', { selected: true })).toHaveCount(1);
  await expect(panel(page)).toHaveCount(1);
  await expect(panelOf(page, scope)).toBeVisible();
  await expect(wallTitle(page, scope)).toBeVisible();
}

export const entries = (page: Page) => panel(page).locator('li[data-entry]');
export const entry = (page: Page, id: string) => panel(page).locator(`li[data-entry="${id}"]`);
/** The only button in it, if it can be visited. */
export const entryButton = (page: Page, id: string) => entry(page, id).getByRole('button');
export const day = (one: Locator) => one.locator('[data-day]');
export const wallIcon = (one: Locator) => one.locator('[data-wall-icon]');
/** Its drawing, which may be the element with `data-wall-icon` or be inside it. */
export const wallIconDrawing = (one: Locator) =>
  wallIcon(one).locator('xpath=descendant-or-self::*[local-name()="svg"]');
export const whose = (one: Locator) => one.locator('[data-avatar]');
export { sprite };

/** The map of an icon of the Muro. That of a date is the one that the product owner approved. */
export const wallDrawing = (icon: string) =>
  icon === 'date' ? approvedDateIcon() : drawnInDesign(icon);

export const idsShown = (page: Page) =>
  entries(page).evaluateAll((all) => all.map((one) => one.getAttribute('data-entry')));
export const expectIds = (page: Page, ids: readonly string[], message?: string) =>
  expect.poll(() => idsShown(page), { message }).toEqual(ids);

export const seeMore = (page: Page) => button(panel(page), LABELS.seeMore);
export const nothingYet = (page: Page) => panel(page).getByText(LABELS.nothingYet, { exact: true });

/* ---------- Reading ---------- */

/** The next answer to a read of those, once the page has it. */
export async function answerTaken<Answer>(page: Page, which: RegExp): Promise<Answer> {
  const response = await page.waitForResponse((answer) => which.test(answer.url()));
  await response.finished();
  return (await response.json()) as Answer;
}

/** Does it, and gives the answer that `taken`, which has to be waiting already, takes from it. */
export async function reading<Answer>(
  taken: Promise<Answer>,
  act: () => Promise<unknown>,
): Promise<Answer> {
  // If the act fails, that is what the test says.
  taken.catch(() => {});
  await act();
  return taken;
}

/** The next answer to a read of the Muro, once the page has it. */
export const wallTaken = (page: Page, which: RegExp = WALL) =>
  answerTaken<WallResponse>(page, which);

/** Does it, and gives the answer of the read of the Muro that it brings. */
export const readingWall = (page: Page, act: () => Promise<unknown>, which: RegExp = FIRST_PAGE) =>
  reading(wallTaken(page, which), act);

export interface WallRead {
  readonly scope: string | null;
  /** The `id` of the entry where the page before ended: the cursor without its signature (R378). */
  readonly cursor: string | null;
  readonly refresh: string | undefined;
}

/** Each read of the Muro that the page makes from now on. */
export function wallReads(page: Page): WallRead[] {
  const reads: WallRead[] = [];
  page.on('request', (request) => {
    if (!WALL.test(request.url())) return;
    const { searchParams } = new URL(request.url());
    reads.push({
      scope: searchParams.get('scope'),
      cursor: searchParams.get('cursor')?.replace(/\.[\w-]{22}$/, '') ?? null,
      refresh: request.headers()['x-refresh'],
    });
  });
  return reads;
}

/** Holds those reads until `release` is called. */
export const holdWall = (page: Page, which: RegExp = WALL) => hold(page, which);

/** Changes the entries of every answer before the page reads them, until `unroute`. */
export const alterEntries = (page: Page, change: (entry: WallEntry) => object) =>
  page.route(WALL, async (route) => {
    const response = await route.fetch();
    const body = (await response.json()) as WallResponse;
    await route.fulfill({ response, json: { ...body, entries: body.entries.map(change) } });
  });

/** Touches the tab and waits for «Familia» with what it reads. */
export async function openWall(page: Page): Promise<WallResponse> {
  const read = await readingWall(page, () => wallTab(page).click());
  await expectSegment(page, 'family');
  return read;
}

/** Touches that segment, and waits for what it reads and until the page takes a touch again (R433). */
export async function choose(page: Page, scope: Scope): Promise<WallResponse> {
  const read = await readingWall(page, () => segment(page, scope).click(), firstPageOf(scope));
  await expectSegment(page, scope);
  await wallReady(page);
  return read;
}

/** The Muro of that segment, from the first visit of that Member. */
export async function atWall(
  page: Page,
  scope: Scope = 'clan',
  name = NOA,
  code = FAMILY.code,
): Promise<WallResponse> {
  await enter(page, name, code);
  const family = await openWall(page);
  return scope === 'family' ? family : choose(page, 'clan');
}

/** Until the entries and the bar take a touch again (R306, R433). Nothing on the page shows it. */
export const wallReady = (page: Page) => page.waitForTimeout(HOLD_MS + 100);

/**
 * As if the person came back to the app, without the blink of the connection of `comeBackToTheApp`: for
 * a test that has a read on its way.
 */
export async function lookAgain(page: Page) {
  for (const state of ['hidden', 'visible']) {
    await page.evaluate((value) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value });
      Object.defineProperty(document, 'hidden', {
        configurable: true,
        get: () => value === 'hidden',
      });
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event(value === 'hidden' ? 'blur' : 'focus'));
    }, state);
  }
}

/* ---------- What has happened ---------- */

/** So many visits of Noa to that one of Iris, from the newest to the oldest, all of them of that day. */
export const visitsTo = (pet: string, count: number, daysAgo = 0): FactSeed[] =>
  Array.from({ length: count }, () => ({
    type: 'visit.made',
    actor: NOA,
    owner: IRIS,
    pet,
    daysAgo,
  }));

/** The text of the page that only a screen reader finds is clipped: this is what the eye reads. */
export const seenText = (scope: Locator) =>
  scope.evaluate((element) => {
    const found: string[] = [];
    const words = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      const text = words.currentNode;
      if (!text.nodeValue?.trim() || !text.parentElement) continue;
      if (getComputedStyle(text.parentElement).visibility === 'hidden') continue;
      if (text.parentElement.closest('.visually-hidden')) continue;
      const range = document.createRange();
      range.selectNodeContents(text);
      const { width, height } = range.getBoundingClientRect();
      if (width > 1 && height > 1) found.push(text.nodeValue.trim());
    }
    return found.join('\n');
  });

/** The card has a shadow: what tells an entry that can be touched (R301, R303). Not what is in it. */
export const hasShadow = (one: Locator) =>
  one.evaluate((element) => {
    const { width } = element.getBoundingClientRect();
    return [element, ...element.querySelectorAll('*:not(svg, svg *)')]
      .filter((part) => part.getBoundingClientRect().width >= 0.9 * width)
      .some((part) =>
        [null, '::before', '::after'].some((pseudo) => {
          const style = getComputedStyle(part, pseudo);
          return !(pseudo && style.content === 'none') && style.boxShadow !== 'none';
        }),
      );
  });

/* ---------- Colours (R315) ---------- */

/** Which pixels of a map are its outline: `K`, and beside what is out of the drawing. */
function outlineOf(map: readonly string[]): boolean[][] {
  const side = map.length;
  const isEmpty = (row: number, column: number) => map[row]?.[column] === '.';
  const outside = map.map((line) => [...line].map(() => false));
  const next: [number, number][] = [];
  const visit = (row: number, column: number) => {
    const line = outside[row];
    if (!line || !isEmpty(row, column) || line[column]) return;
    line[column] = true;
    next.push([row, column]);
  };
  for (let place = 0; place < side; place += 1) {
    visit(0, place);
    visit(side - 1, place);
    visit(place, 0);
    visit(place, side - 1);
  }
  for (let one = next.pop(); one; one = next.pop()) {
    const [row, column] = one;
    visit(row - 1, column);
    visit(row + 1, column);
    visit(row, column - 1);
    visit(row, column + 1);
  }
  const isOut = (row: number, column: number) =>
    row < 0 || column < 0 || row >= side || column >= side || !!outside[row]?.[column];
  return map.map((line, row) =>
    [...line].map(
      (letter, column) =>
        letter === 'K' &&
        (isOut(row - 1, column) ||
          isOut(row + 1, column) ||
          isOut(row, column - 1) ||
          isOut(row, column + 1)),
    ),
  );
}

/** The `K` that touch nothing empty, not even in a corner: a window, or the eyes of a face. */
const innerInkOf = (map: readonly string[]): boolean[][] =>
  map.map((line, row) =>
    [...line].map(
      (letter, column) =>
        letter === 'K' &&
        [-1, 0, 1].every((down) =>
          [-1, 0, 1].every((right) => (map[row + down]?.[column + right] ?? '.') !== '.'),
        ),
    ),
  );

/** The colours of the outline of a drawing, those of the pixels that are not `K`, and of its inner ink. */
export const coloursIn = (drawing: Locator, map: readonly string[]) =>
  drawing.evaluate(
    (svg, [rows, outline, inner]) => {
      const [line, inside, ink] = [new Set<string>(), new Set<string>(), new Set<string>()];
      for (const pixel of svg.querySelectorAll('rect')) {
        const read = (name: string, other: number) => Number(pixel.getAttribute(name) ?? other);
        const [x, y] = [read('x', 0), read('y', 0)];
        for (let row = y; row < y + read('height', 1); row += 1) {
          for (let column = x; column < x + read('width', 1); column += 1) {
            const { fill } = getComputedStyle(pixel);
            if (inner[row]?.[column]) ink.add(fill);
            if (outline[row]?.[column]) line.add(fill);
            else if (rows[row]?.[column] !== 'K') inside.add(fill);
          }
        }
      }
      return { line: [...line], inside: [...inside].sort(), ink: [...ink] };
    },
    [map, outlineOf(map), innerInkOf(map)] as const,
  );
