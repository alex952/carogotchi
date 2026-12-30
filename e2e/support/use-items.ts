/** Steps and checks of the browser tests of story 4.2. Screens: `apps/api/test/CONTRACTS-4.2.md`. */
import { expect, type Locator, type Page } from '@playwright/test';
import { home } from './adoption';
import { ITEMS, ITEMS_PATH, type Item, itemSheet } from './backpack';
import { careKey, MIDDLE, PET } from './care';
import { dialog } from './clan-admin';
import { givePet, localRow, localSql, type PetSeed } from './database';
import { button, profile, redeemCode, signOut, typePin } from './entry';
import { LABELS } from './labels';

/** The Family that these tests create and remove, with its invented code and Members. */
export const FAMILY = { name: 'Olivo Veinte', code: '2020SPND20' };
export const NOA = 'Noa 20';
export const GIL = 'Gil 20';
export const PIN = '4071';

/** The keys that open a sheet, and the kind of item that goes with each one. */
export type ItemKey = keyof typeof LABELS.careSheets;
const KIND = { feed: 'food', play: 'toy', heal: 'medicine' } as const;
export const ITEM_KEYS = Object.keys(KIND) as ItemKey[];
export const itemsOf = (key: ItemKey) => ITEMS.filter(({ kind }) => kind === KIND[key]);
export const actionOf = (item: Item) => ITEM_KEYS.find((key) => KIND[key] === item.kind) as ItemKey;
export const [FOOD, OTHER_FOOD] = itemsOf('feed') as [Item, Item];
export const [TOY] = itemsOf('play') as [Item];
export const [MEDICINE] = itemsOf('heal') as [Item];

/** Every item, each with another quantity: 1 for the first one and 9 for the last one. */
export const ALL_NINE = Object.fromEntries(ITEMS.map(({ id }, at) => [id, at + 1]));

export const SICK: PetSeed = { stats: { ...MIDDLE, food: 0 }, wellbeing: 'sick' };
/** A state in which the basic care of that key can be done. */
export const seedFor = (key: ItemKey): PetSeed => (key === 'heal' ? SICK : { stats: MIDDLE });

export const give = (seed: PetSeed = {}, member = NOA) =>
  givePet(member, { name: PET, stats: MIDDLE, ...seed });

/* ---------- Reading the list ---------- */

/** Waits for the next answer of the list, and for the page to have taken it in. */
export async function listRead(page: Page) {
  const response = await page.waitForResponse(
    (answer) => new URL(answer.url()).pathname === ITEMS_PATH,
  );
  await response.finished();
  await page.waitForTimeout(100);
}

/** Each request to that path from now on, with its `X-Refresh`. */
export function readsOf(page: Page, path: string) {
  const reads: (string | undefined)[] = [];
  page.on('request', (request) => {
    if (request.method() === 'GET' && new URL(request.url()).pathname === path) {
      reads.push(request.headers()['x-refresh']);
    }
  });
  return reads;
}

/** From a first visit to Casa of that Member, which has already read the list if `read`. */
export async function enter(page: Page, { name = NOA, read = true } = {}) {
  await page.goto('/');
  await redeemCode(page, FAMILY.code);
  await profile(page, name).click();
  const list = read ? listRead(page) : undefined;
  // If the PIN is refused, what fails is the wait for Casa and not this one.
  list?.catch(() => {});
  await typePin(page, PIN);
  await expect(home(page)).toBeVisible();
  await list;
  // Casa says nothing in its first 100 ms, so that a live region announces it.
  await page.waitForTimeout(150);
}

/* ---------- The care sheet ---------- */

export const careSheet = (page: Page, key: ItemKey) =>
  page.getByRole('dialog', { name: LABELS.careSheets[key], exact: true });
export const anyCareSheet = (page: Page) =>
  page.getByRole('dialog', { name: /^¿(Qué le das|Con qué jugáis|Con qué lo curas)\?$/ });
export const closeCareSheet = (page: Page, key: ItemKey) =>
  button(careSheet(page, key), LABELS.close);
export const freeOption = (page: Page, key: ItemKey) =>
  button(careSheet(page, key), LABELS.freeCare[key]);
export const itemOption = (page: Page, key: ItemKey, item: Item, quantity: number) =>
  button(careSheet(page, key), LABELS.itemTile(item.name, quantity));
/** All its buttons but «Cerrar», in order. */
export const optionsOf = (page: Page, key: ItemKey) =>
  careSheet(page, key)
    .getByRole('button')
    .filter({ hasNotText: new RegExp(`^${LABELS.close}$`) });

export async function openCareSheet(page: Page, key: ItemKey) {
  await careKey(page, key).click();
  await expect(careSheet(page, key)).toBeVisible();
  return careSheet(page, key);
}

/** A sheet comes up in 200 ms: waits until what is in it, or the sheet itself, is in its place. */
export const stopped = (target: Locator) =>
  target.evaluate(async (element) => {
    const sheet = element.closest('dialog');
    await Promise.all((sheet?.getAnimations() ?? []).map(({ finished }) => finished));
  });

/* ---------- «Usar» ---------- */

export const useButton = (page: Page, item: Item) => button(itemSheet(page, item), LABELS.use);
export const questionFor = (item: Item, pet = PET) => LABELS.useQuestion(item.nameWithArticle, pet);
export const question = (page: Page, item: Item, pet = PET) =>
  dialog(page).filter({ hasText: questionFor(item, pet) });
export const yes = (page: Page, item: Item, pet = PET) =>
  button(question(page, item, pet), LABELS.use);
export const no = (page: Page, item: Item, pet = PET) =>
  button(question(page, item, pet), LABELS.no);

/** From the open sheet of that item to the question. */
export async function ask(page: Page, item: Item, pet = PET) {
  await useButton(page, item).click();
  await expect(question(page, item, pet)).toBeVisible();
}

/* ---------- With the clock of the page stopped ---------- */

/** What the page does after a paint waits for its clock: moves it a little until that is there. */
export const untilThere = (page: Page, target: Locator) =>
  expect
    .poll(
      async () => {
        await page.clock.runFor(20);
        return target.isVisible();
      },
      { intervals: [20] },
    )
    .toBe(true);

/* ---------- What goes to the server and what it holds ---------- */

export interface Care {
  readonly commandId: string;
  readonly action: string;
  readonly itemId?: string;
}

/** The body of each care that the page sends from now on. */
export function caresOf(page: Page) {
  const sent: Care[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (request.method() !== 'POST' || !/^\/api\/carogotchis\/[^/]+\/care$/.test(pathname)) return;
    sent.push(JSON.parse(request.postData() ?? '{}') as Care);
  });
  return sent;
}

/** A care sent to the API with the session of the page. */
export const careWith = (page: Page, petId: string, body: Care) =>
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
    [`/api/carogotchis/${petId}/care`, JSON.stringify(body)],
  );

const idOf = (member: string) => `(SELECT id FROM members WHERE display_name = '${member}')`;

export const petIdOf = (member: string) =>
  String(
    localRow(
      `SELECT id FROM carogotchis WHERE member_id = ${idOf(member)} ORDER BY created_at LIMIT 1`,
    )?.id,
  );

export const storedStack = (member: string, item: Item) =>
  localRow(
    `SELECT quantity, version FROM item_stacks WHERE member_id = ${idOf(member)} ` +
      `AND item_id = '${item.id}'`,
  );

/** How many items that Member has used, by the Activity. */
export const usesOf = (member: string) =>
  Number(
    localRow(
      "SELECT COUNT(*) AS n FROM activity WHERE type = 'item.used' " +
        `AND owner_member_id = ${idOf(member)}`,
    )?.n,
  );

/** In another tab, Noa leaves and Gil enters: the session of `page` is now of Gil, or of `who`. */
export async function gilEnters(page: Page, who = GIL) {
  // Without this answer the tab cannot learn from «Yo» whose session it is.
  await page.route('**/api/me', (route) => route.abort());
  const other = await page.context().newPage();
  await other.goto('/');
  await expect(home(other)).toBeVisible();
  await signOut(other);
  await profile(other, who).click();
  await typePin(other, PIN);
  await expect(home(other)).toBeVisible();
}

/** As if somebody had closed the sessions of that Member: the browser keeps its cookie. */
export const closeSessionsOf = (member: string) =>
  localSql(`DELETE FROM sessions WHERE member_id = ${idOf(member)}`);

/* ---------- What is heard ---------- */

/**
 * Counts how many times that text comes to the page from now on, in a new element or in one that
 * was there: a screen reader hears each of them.
 */
export async function countArrivals(page: Page, text: string) {
  await page.evaluate((wanted) => {
    const counter = { count: 0 };
    Object.assign(window, { arrivals: counter });
    const has = (node: Node) => !!node.textContent?.includes(wanted);
    new MutationObserver((changes) => {
      const came = changes.some(({ type, target, addedNodes }) =>
        type === 'characterData' ? has(target) : [...addedNodes].some(has),
      );
      if (came) counter.count += 1;
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
  }, text);
  return () =>
    page.evaluate(() => (window as unknown as { arrivals: { count: number } }).arrivals.count);
}

/* ---------- What is over the page ---------- */

/** With a dialog open, nothing that is behind it takes a touch or the focus. */
export async function expectNothingBehind(open: Locator) {
  await expect(open).toBeVisible();
  const reached = await open.evaluate((element) => {
    const found: string[] = [];
    for (const target of document.querySelectorAll<HTMLElement>('button, a, input')) {
      if (element.contains(target)) continue;
      const { left, top, width, height } = target.getBoundingClientRect();
      if (!width || !height) continue;
      const name = target.getAttribute('aria-label') ?? target.textContent;
      const hit = document.elementFromPoint(left + width / 2, top + height / 2);
      if (hit && target.contains(hit)) found.push(`«${name}» takes a touch`);
      const before = document.activeElement;
      target.focus();
      if (document.activeElement === target) found.push(`«${name}» takes the focus`);
      (before as HTMLElement | null)?.focus();
    }
    return found;
  });
  expect(reached).toEqual([]);
}

/** Tab goes round what is open, in both directions, and never to the page. */
export async function expectFocusKept(page: Page, open: Locator, presses = 6) {
  for (const pressed of [
    ...Array<string>(presses).fill('Tab'),
    ...Array<string>(presses).fill('Shift+Tab'),
  ]) {
    await page.keyboard.press(pressed);
    // The browser itself may take a turn between the last and the first.
    const outside = await open.evaluate((element) => {
      const { activeElement } = document;
      return !!activeElement && activeElement !== document.body && !element.contains(activeElement);
    });
    expect(outside, `after ${pressed}`).toBe(false);
  }
}
