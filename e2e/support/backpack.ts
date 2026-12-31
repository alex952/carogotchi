/** Steps and checks of the browser tests of story 4.1. Screens: `apps/api/test/CONTRACTS-4.1.md`. */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, type Locator, type Page } from '@playwright/test';
import { home } from './adoption';
import { MIDDLE, PET } from './care';
import { givePet, localRow, type PetSeed } from './database';
import { button, profile, redeemCode, typePin } from './entry';
import { headingOne } from './families';
import { LABELS } from './labels';

/** The Family that these tests create and remove, with its invented code and Members. */
export const FAMILY = { name: 'Olivo Diecinueve', code: '1919BACK19' };
export const NOA = 'Noa 19';
export const GIL = 'Gil 19';
export const PIN = '4071';

export const ITEMS_PATH = '/api/items';

export interface Item {
  readonly id: string;
  readonly name: string;
  readonly nameWithArticle: string;
  readonly kind: 'food' | 'toy' | 'medicine';
  readonly effect: Readonly<Record<string, number>>;
}

const content = <Shape>(file: string): Shape =>
  JSON.parse(
    readFileSync(path.resolve(import.meta.dirname, '../../packages/content/src', file), 'utf8'),
  ) as Shape;

/** In the order of the backpack. No test writes the name of an item: it takes it from here. */
export const ITEMS = content<readonly Item[]>('items.json');
export const DROPS = content<Record<string, readonly { itemId: string }[]>>('drops.json');

export function itemOf(id: string): Item {
  const found = ITEMS.find((item) => item.id === id);
  if (!found) throw new Error(`no item with the id «${id}»`);
  return found;
}

export const [FIRST, SECOND, THIRD] = ITEMS as [Item, Item, Item];

export const wonText = (item: Item) => LABELS.won(item.nameWithArticle);
/** What `granted` has for that item. */
export const granted = (item: Item) => ({ kind: 'item', itemId: item.id });

/* ---------- The tab bar ---------- */

export const tabBar = (page: Page) => page.getByRole('navigation');
export const homeTab = (page: Page) => button(tabBar(page), LABELS.home);
/** Without news: with them its name is `LABELS.backpackNews`. */
export const backpackTab = (page: Page) => button(tabBar(page), LABELS.backpack);
export const newsTab = (page: Page) => button(tabBar(page), LABELS.backpackNews);
const eitherTab = (page: Page) => backpackTab(page).or(newsTab(page));

/** For how long the bar takes no tap after a choice closes a sheet or a question. */
const TAB_HOLD_MS = 400;
/** After a choice, until the bar takes a tap again. Nothing on the page shows it. */
export const tabsReady = (page: Page) => page.waitForTimeout(TAB_HOLD_MS + 100);

export const carodexTab = (page: Page) => button(tabBar(page), LABELS.carodex);

export const clanTab = (page: Page) => button(tabBar(page), LABELS.clanTab);

/** The fourth one (story 8.1). It never has news nor a number: its name is only this. */
export const wallTab = (page: Page) => button(tabBar(page), LABELS.wall);

export type Tab = 'Casa' | 'Mochila' | 'Clan' | 'Muro' | 'Carodex';

/** Five tabs since story 8.1, and the one of the screen is told from the others. */
export async function expectBar(page: Page, current: Tab) {
  await expect(tabBar(page)).toHaveCount(1);
  await expect(tabBar(page)).toBeVisible();
  const tabs = tabBar(page).getByRole('button');
  await expect(tabs).toHaveCount(5);
  await expect(tabs.nth(0)).toHaveText(LABELS.home);
  await expect(tabs.nth(1)).toContainText(LABELS.backpack);
  await expect(tabs.nth(2)).toHaveText(LABELS.clanTab);
  await expect(tabs.nth(3)).toHaveText(LABELS.wall);
  await expect(tabs.nth(4)).toHaveText(LABELS.carodex);
  for (const [name, tab] of [
    [LABELS.home, homeTab(page)],
    [LABELS.backpack, eitherTab(page)],
    [LABELS.clanTab, clanTab(page)],
    [LABELS.wall, wallTab(page)],
    [LABELS.carodex, carodexTab(page)],
  ] as const) {
    if (name === current) await expect(tab).toHaveAttribute('aria-current', 'page');
    else await expect(tab).not.toHaveAttribute('aria-current', /./);
  }
}

export const expectNoBar = (page: Page) => expect(tabBar(page)).toHaveCount(0);

/* ---------- Casa ---------- */

/** From a first visit to Casa of that Member of `FAMILY`. */
export async function enter(page: Page, name = NOA) {
  await page.goto('/');
  await redeemCode(page, FAMILY.code);
  await profile(page, name).click();
  await typePin(page, PIN);
  await expect(home(page)).toBeVisible();
  // Casa says nothing in its first 100 ms, so that a live region announces it.
  await page.waitForTimeout(150);
}

/** A baby whose keys «Comer», «Baño» and «Jugar» can all be used. */
export const give = (seed: PetSeed = {}, member = NOA) =>
  givePet(member, { name: PET, stats: MIDDLE, ...seed });

export async function atHome(page: Page, seed: PetSeed = {}) {
  give(seed);
  await enter(page);
  await expect(page.getByRole('meter')).toHaveCount(4);
}

/**
 * Changes the next answer to that path before the page reads it: the server does what it is asked.
 * `granted` cannot be chosen otherwise, because the draw of the server is not controlled.
 */
export const alterNext = (
  page: Page,
  to: string,
  change: (body: Record<string, unknown>) => unknown,
) =>
  page.route(
    `**${to}`,
    async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, json: change(await response.json()) });
    },
    { times: 1 },
  );

/** The next command to that path wins those items, as far as the page can tell. */
export const winNext = (page: Page, to: string, ...items: Item[]) =>
  alterNext(page, to, (body) => ({ ...body, granted: items.map(granted) }));

/* ---------- Mochila ---------- */

export const backpack = (page: Page) => headingOne(page, LABELS.backpack);
export const list = (page: Page) => page.getByRole('list', { name: LABELS.backpack, exact: true });
export const tiles = (page: Page) => list(page).getByRole('button');
export const tile = (page: Page, item: Item, quantity: number) =>
  button(list(page), LABELS.itemTile(item.name, quantity));
export const goHome = (page: Page) => button(page, LABELS.goHome);
export const empty = (page: Page) => page.getByText(LABELS.emptyBackpack, { exact: true });

/** Touches the tab, without waiting for the list. */
export async function openBackpack(page: Page) {
  await eitherTab(page).click();
  await expect(backpack(page)).toBeVisible();
}

export const itemSheet = (page: Page, item: Item) =>
  page.getByRole('dialog', { name: item.name, exact: true });
export const closeSheet = (page: Page, item: Item) => button(itemSheet(page, item), LABELS.close);

export async function openSheet(page: Page, item: Item, quantity: number) {
  await tile(page, item, quantity).click();
  await expect(itemSheet(page, item)).toBeVisible();
  return itemSheet(page, item);
}

/** What the server holds for that Member. */
export const storedItems = (member: string) =>
  localRow(
    'SELECT COUNT(*) AS kinds, SUM(s.quantity) AS units, MIN(s.item_id) AS first ' +
      'FROM item_stacks s JOIN members m ON m.id = s.member_id ' +
      `WHERE m.display_name = '${member}'`,
  );

/* ---------- What is said, and for how long ---------- */

/** Only what a person sees: a text may be repeated for a screen reader, clipped to a pixel. */
const shownNow = (page: Page, texts: readonly string[]) =>
  page.evaluate((wanted) => {
    const isSeen = (element: Element | null) => {
      if (!element || getComputedStyle(element).visibility === 'hidden') return false;
      for (let at: Element | null = element; at && at !== document.body; at = at.parentElement) {
        const { width, height } = at.getBoundingClientRect();
        if (width <= 1 || height <= 1) return false;
      }
      return true;
    };
    const found: string[] = [];
    const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      const text = wanted.find((one) => words.currentNode.nodeValue?.includes(one));
      if (text && isSeen(words.currentNode.parentElement)) found.push(text);
    }
    return found;
  }, texts);

/** The time of the page stands still from now on: only `runFor` moves its timers. */
export async function stopTheClock(page: Page) {
  await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 1000));
}

const STEP = 100;

/** With the clock stopped, waits for the answer of the server and for what the page says of it. */
export const untilSaid = (page: Page, text: string) =>
  expect
    .poll(
      async () => {
        // Whatever the page does after a paint waits for its clock.
        await page.clock.runFor(20);
        return shownNow(page, [text]);
      },
      { intervals: [20] },
    )
    .toEqual([text]);

export interface Told {
  readonly text: string;
  /** For how long it was seen, in ms of the page, to the nearest step. */
  readonly ms: number;
}

/**
 * Moves the stopped clock by steps for `ms`, and gives which of those texts were seen, in order and
 * for how long. It fails if two are seen at once. The machine can be as slow as it likes.
 */
export async function listenFor(page: Page, ms: number, texts: readonly string[]): Promise<Told[]> {
  const told: { text: string; ms: number }[] = [];
  for (let passed = 0; passed < ms; passed += STEP) {
    const now = await shownNow(page, texts);
    expect(now.length, `at once: ${now.join(' / ')}`).toBeLessThanOrEqual(1);
    const text = now[0] ?? '';
    const last = told.at(-1);
    if (last?.text === text) last.ms += STEP;
    else told.push({ text, ms: STEP });
    await page.clock.runFor(STEP);
  }
  return told.filter(({ text }) => text !== '');
}

/**
 * Three seconds. A little less if `untilSaid` had already seen it, and a little more because the
 * paint and the effects of the page use its clock too.
 */
export function expectThreeSeconds(told: Told | undefined) {
  expect(told?.ms, `«${told?.text}» lasts 3 s`).toBeGreaterThanOrEqual(2700);
  expect(told?.ms, `«${told?.text}» lasts 3 s`).toBeLessThanOrEqual(3300);
}

/**
 * Notes if any of those texts comes to the page, from now on: in what is read or in the name of
 * something. For what must never be seen, not even for a moment.
 */
export async function watchFor(page: Page, texts: readonly string[]) {
  await page.evaluate((wanted) => {
    const seen = new Set<string>();
    Object.assign(window, { everSeen: seen });
    const look = () => {
      const names = [...document.querySelectorAll('[aria-label]')].map((element) =>
        element.getAttribute('aria-label'),
      );
      const all = [document.body.textContent, ...names].join('\n');
      for (const text of wanted) if (all.includes(text)) seen.add(text);
    };
    look();
    new MutationObserver(look).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    });
  }, texts);
  return () => page.evaluate(() => [...(window as unknown as { everSeen: Set<string> }).everSeen]);
}

/** Counts each element that comes to say that text: a second message is a new one. */
export async function countMessages(page: Page, text: string) {
  await page.evaluate((wanted) => {
    const known = new WeakSet<Element>();
    const counter = { count: 0 };
    Object.assign(window, { messagesOf: counter });
    const look = () => {
      const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (words.nextNode()) {
        const element = words.currentNode.parentElement;
        if (!element || !words.currentNode.nodeValue?.includes(wanted)) continue;
        if (known.has(element)) continue;
        known.add(element);
        counter.count += 1;
      }
    };
    new MutationObserver(look).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  }, text);
  return () =>
    page.evaluate(() => (window as unknown as { messagesOf: { count: number } }).messagesOf.count);
}

/* ---------- Drawings and layout ---------- */

/** The single legend of DESIGN.md, «Fuente en texto y leyenda». */
const LEGEND: Readonly<Record<string, string>> = {
  K: 'ink',
  N: 'night',
  T: 'stone',
  M: 'mist',
  C: 'cream',
  P: 'paper',
  R: 'coral',
  B: 'brick',
  G: 'tangerine',
  Y: 'sun',
  L: 'leaf',
  F: 'forest',
  S: 'sky',
  E: 'sea',
  H: 'blush',
  V: 'grape',
};

/** The drawing of an `svg` of `side`×`side`, one letter per pixel as in DESIGN.md. */
export const drawingOf = (icon: Locator, side: number) =>
  icon.evaluate(
    (svg, [legend, size]) => {
      const root = getComputedStyle(document.documentElement);
      const probe = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
      const asHex = (colour: string) => {
        probe.fillStyle = colour;
        return String(probe.fillStyle);
      };
      const letters = new Map(
        Object.entries(legend).map(([letter, token]) => [
          asHex(root.getPropertyValue(`--${token}`).trim()),
          letter,
        ]),
      );
      const grid = Array.from({ length: size }, () => Array<string>(size).fill('.'));
      for (const rect of svg.querySelectorAll('rect')) {
        const [x, y, width, height] = ['x', 'y', 'width', 'height'].map((name) =>
          Number(rect.getAttribute(name) ?? (name.length === 1 ? 0 : 1)),
        ) as [number, number, number, number];
        const letter = letters.get(asHex(getComputedStyle(rect).fill)) ?? '?';
        for (let row = y; row < y + height; row += 1) {
          for (let column = x; column < x + width; column += 1) {
            const line = grid[row];
            if (line) line[column] = letter;
          }
        }
      }
      return grid.map((line) => line.join(''));
    },
    [LEGEND, side] as const,
  );

/** What tells a control apart apart from its words and its colours: lines, borders and shadows. */
export const marksOf = (control: Locator) =>
  control.evaluate((element) =>
    [element, ...element.querySelectorAll('*:not(svg, svg *)')]
      .flatMap((part) =>
        [null, '::before', '::after'].map((pseudo) => {
          const style = getComputedStyle(part, pseudo);
          if (pseudo && style.content === 'none') return '';
          return [
            style.borderTopWidth,
            style.borderBottomWidth,
            style.borderTopStyle,
            style.borderBottomStyle,
            style.textDecorationLine,
            style.boxShadow.replace(/rgba?\([^)]*\)/g, ''),
            pseudo && style.height,
          ].join('|');
        }),
      )
      .join('#'),
  );

/** How many tiles are in each row, from top to bottom. */
export async function rowsOfTiles(page: Page): Promise<number[]> {
  const tops = await tiles(page).evaluateAll((all) =>
    all.map((one) => Math.round(one.getBoundingClientRect().top)),
  );
  return [...new Set(tops)].map((top) => tops.filter((other) => other === top).length);
}

/** Where the bar is in the window. */
export const placeOfBar = (page: Page) =>
  tabBar(page).evaluate((element) => {
    const { top, bottom, height } = element.getBoundingClientRect();
    return {
      height,
      top,
      /** What is left under it in the window: negative when it is further down the page. */
      under: Math.round(window.innerHeight - bottom),
    };
  });

/** No two of those boxes share a pixel. */
export async function expectApart(one: Locator, others: readonly Locator[]) {
  const box = await one.boundingBox();
  if (!box) throw new Error('it is not on screen');
  for (const other of others) {
    const found = await other.boundingBox();
    if (!found) throw new Error('one of them is not on screen');
    const apart =
      box.y + box.height <= found.y ||
      found.y + found.height <= box.y ||
      box.x + box.width <= found.x ||
      found.x + found.width <= box.x;
    expect(apart, `${JSON.stringify(box)} over ${JSON.stringify(found)}`).toBe(true);
  }
}
