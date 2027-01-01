/** Steps and checks of the browser tests of story 5.1. Screens: `apps/api/test/CONTRACTS-5.1.md`. */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, type Locator, type Page } from '@playwright/test';
import { home, LIST } from './adoption';
import { drawingOf, ITEMS_PATH } from './backpack';
import { MIDDLE, type PetState, scene } from './care';
import { dialog } from './clan-admin';
import { localRow, localSql, type PetSeed } from './database';
import { button, profile, redeemCode, typePin } from './entry';
import { LABELS } from './labels';
import { stopped } from './use-items';

/** The Family that these tests create and remove, with its invented code and Members. */
export const FAMILY = { name: 'Olivo Veintiuno', code: '2121HMES21' };
export const NOA = 'Noa 21';
export const GIL = 'Gil 21';
export const PIN = '4071';

export const REST = '/api/carogotchis/*/rest';
export const COME_HOME = '/api/carogotchis/*/come-home';

const MINUTES_A_DAY = 1440;

/* ---------- Who they have ---------- */

export const adult = (name: string, seed: PetSeed = {}): PetSeed => ({
  name,
  stage: 'adult',
  stats: MIDDLE,
  ...seed,
});
export const baby = (name: string, seed: PetSeed = {}): PetSeed => ({
  name,
  stats: MIDDLE,
  ...seed,
});
export const egg = (warmth: number): PetSeed => ({ warmth });
/** An adult that went to rest three days ago, unless `seed` says otherwise. */
export const resting = (name: string, seed: PetSeed = {}): PetSeed =>
  adult(name, { resting: true, minutesAlone: 3 * MINUTES_A_DAY, ...seed });

const idOf = (member: string) => `(SELECT id FROM members WHERE display_name = '${member}')`;
const petOf = (member: string, name: string) => `member_id = ${idOf(member)} AND name = '${name}'`;

/** What is stored of the Carogotchi of that name. */
export function stored(name: string, member = NOA) {
  const row = localRow(
    'SELECT id, food, hygiene, happiness, energy, resting, rested_at, version FROM carogotchis ' +
      `WHERE ${petOf(member, name)}`,
  );
  if (!row) throw new Error(`«${member}» has no «${name}»`);
  return row;
}

/** As if another device had sent it to rest, or had brought it home. */
export const restElsewhere = (name: string, member = NOA) =>
  localSql(
    `UPDATE carogotchis SET resting = 1, rested_at = ${Date.now()}, version = version + 1 ` +
      `WHERE ${petOf(member, name)}`,
  );
export const comeHomeElsewhere = (name: string, member = NOA) =>
  localSql(
    'UPDATE carogotchis SET resting = 0, rested_at = NULL, ' +
      `last_updated_at = ${Date.now()}, version = version + 1 WHERE ${petOf(member, name)}`,
  );

/* ---------- Casa and its strip ---------- */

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

export const alt = (
  name: string,
  state: PetState = 'está bien',
  stage: 'cría' | 'adulto' = 'adulto',
) => LABELS.petAlt(name, stage, state);

/** The strip of Casa. */
export const strip = (page: Page) => page.getByRole('list', { name: LABELS.myPets, exact: true });
export const allPetsButton = (page: Page) => button(page, LABELS.allPets);
export const thumbnails = (page: Page) => strip(page).getByRole('button');
/** By the alternative text of its drawing. */
export const thumbnail = (page: Page, name: string) => button(strip(page), name);

/** The names of those controls as a screen reader has them, in order. */
const accessibleNames = (controls: Locator) =>
  controls.evaluateAll((all) =>
    all.map((control) => {
      const nameOf = (element: Element): string => {
        if (element.getAttribute('aria-hidden') === 'true') return '';
        const label = element.getAttribute('aria-label');
        if (label !== null) return label;
        return [...element.childNodes]
          .map((node) => (node instanceof Element ? nameOf(node) : (node.nodeValue ?? '')))
          .join('');
      };
      return nameOf(control).trim();
    }),
  );

export const namesInStrip = (page: Page) => accessibleNames(thumbnails(page));

/** What Casa shows in the screen of the pet, by its alternative text. */
export const shown = (page: Page, name: string) =>
  scene(page).getByRole('img', { name, exact: true });

/** The same one as what is touched. An egg is not a button. */
export const petButton = (page: Page, name: string) => button(scene(page), name);

/** That one is pressed in the strip, and no other. */
export async function expectPressed(page: Page, name: string | null) {
  await expect(strip(page).locator('[aria-pressed="true"]')).toHaveCount(name === null ? 0 : 1);
  if (name !== null) await expect(thumbnail(page, name)).toHaveAttribute('aria-pressed', 'true');
}

export async function choose(page: Page, name: string) {
  await thumbnail(page, name).click();
  await expectPressed(page, name);
  await expect(shown(page, name)).toBeVisible();
}

/* ---------- The sheet «Todos» ---------- */

export const allPets = (page: Page) =>
  page.getByRole('dialog', { name: LABELS.myPets, exact: true });
export const closeAllPets = (page: Page) => button(allPets(page), LABELS.close);

export async function openAllPets(page: Page) {
  await allPetsButton(page).click();
  await expect(allPets(page)).toBeVisible();
  return allPets(page);
}

/** A group is a list with the name of its heading. */
export const group = (page: Page, heading: string) =>
  allPets(page).getByRole('list', { name: heading, exact: true });
export const homeGroup = (page: Page, count: number) => group(page, LABELS.atHome(count, 3));
export const restingGroup = (page: Page) => group(page, LABELS.resting);

/** The names of its buttons, one for each row, in order. */
export const buttonsOf = (list: Locator) => accessibleNames(list.getByRole('button'));

export const sendButton = (page: Page, name: string) =>
  button(allPets(page), LABELS.sendToRest(name));
export const bringButton = (page: Page, name: string) =>
  button(allPets(page), LABELS.bringHome(name));

/** A touch on something that Playwright takes for disabled, because of its `aria-disabled`. */
export async function touch(target: Locator) {
  // Forced, it does not wait for a sheet that is still coming up either.
  await stopped(target);
  await target.click({ force: true });
}

/**
 * The second touch of a double one, also where there is nothing: it does nothing, and the focus stays where
 * the screen has put it (R384).
 */
export async function touchesInVain(page: Page, targets: readonly Locator[]) {
  const focused = await page.evaluateHandle(() => document.activeElement);
  const isStillThere = () => focused.evaluate((element) => element === document.activeElement);
  for (const target of targets) {
    await touch(target);
    expect(await isStillThere(), `the focus after ${target}`).toBe(true);
  }
}

/**
 * Two touches in the same place of the window, as of a child, with the clock stopped: the second comes
 * 120 ms after the first one, on whatever is under the finger by then. Near the left edge of `target`,
 * which for the first segment is where «Yo» is with the page at its top.
 */
export async function touchTwice(page: Page, target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error('it is not on screen');
  const [x, y] = [box.x + 24, box.y + box.height / 2];
  await page.touchscreen.tap(x, y);
  await page.clock.runFor(120);
  await page.touchscreen.tap(x, y);
  await page.clock.runFor(50);
}

const LIVE = '[aria-live="polite"], [role="status"], [role="log"], output';

/** It is read inside the sheet, in its live region and in view, and not as a message of the page. */
export async function expectSaidInside(page: Page, text: string) {
  const sheet = allPets(page);
  await expect(sheet).toBeVisible();
  await expect(sheet.locator(LIVE).filter({ hasText: text }).first()).toBeAttached();
  await expect(sheet.getByText(text).first()).toBeInViewport({ ratio: 1 });
  expect(await saidOutside(page, text)).toBe(0);
}

/** How many times the page says it, out of any dialog. */
export const saidOutside = (page: Page, text: string) =>
  page.evaluate((wanted) => {
    let found = 0;
    const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      const { nodeValue, parentElement } = words.currentNode;
      if (nodeValue?.includes(wanted) && !parentElement?.closest('dialog, script')) found += 1;
    }
    return found;
  }, text);

/** The headings of the groups that an edge of the list cuts: each is whole or out of sight. */
export const cutHeadings = (sheet: Locator) =>
  sheet.getByRole('heading', { level: 3 }).evaluateAll((titles) =>
    titles
      .filter((title) => {
        const { top, bottom } = title.getBoundingClientRect();
        const list = title.closest('.sheet-body')?.getBoundingClientRect();
        if (!list) return false;
        // Half a pixel is not seen.
        return [list.top, list.bottom].some((edge) => top < edge - 0.5 && bottom > edge + 0.5);
      })
      .map(({ textContent }) => textContent),
  );

/* ---------- The question ---------- */

export const question = (page: Page, name: string) =>
  dialog(page).filter({ hasText: LABELS.restQuestion(name) });
export const confirmRest = (page: Page, name: string) =>
  button(question(page, name), LABELS.confirmRest);
export const refuseRest = (page: Page, name: string) => button(question(page, name), LABELS.no);

/** From the open sheet to the question about that one, once it takes touches (D-E05-69). */
export async function askToRest(page: Page, name: string) {
  await sendButton(page, name).click();
  await expect(question(page, name)).toBeVisible();
  // Nothing on the page says when: its buttons are never disabled, because the keyboard works.
  await page.waitForTimeout(450);
}

export async function sendToRest(page: Page, name: string) {
  await askToRest(page, name);
  await confirmRest(page, name).click();
}

/* ---------- What goes to the server ---------- */

export interface Sent {
  readonly path: string;
  readonly body: Record<string, unknown>;
}

/** Each `rest` and `come-home` that the page sends from now on. */
export function movesOf(page: Page) {
  const sent: Sent[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (request.method() !== 'POST' || !/\/(rest|come-home)$/.test(pathname)) return;
    sent.push({ path: pathname, body: JSON.parse(request.postData() ?? '{}') });
  });
  return sent;
}

/* ---------- Drawings and layout ---------- */

const DESIGN = readFileSync(
  path.resolve(
    import.meta.dirname,
    '../../_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md',
  ),
  'utf8',
);

export type Badge = 'badge-sad' | 'badge-sick' | 'badge-sleep' | 'badge-egg';

/** The badges are of E02, whose own legend has another letter for two of the colours. */
const OF_ONE_LEGEND: Readonly<Record<string, string>> = { Y: 'S', R: 'B' };

/** The text art of a badge, as DESIGN.md draws it, in the letters of `drawingOf`. */
export const drawnBadge = (name: Badge): string[] =>
  drawnInDesign(name).map((row) =>
    row.replace(/[A-Z]/g, (letter) => OF_ONE_LEGEND[letter] ?? letter),
  );

/** That of any other drawing, whose letters are already those of `drawingOf`. */
export function drawnInDesign(name: string): string[] {
  const art = new RegExp(`\\*\\*\`${name}\`[^\\n]*\\n+\`\`\`text\\n([^\`]+)\`\`\``).exec(DESIGN);
  if (!art?.[1]) throw new Error(`DESIGN.md has no «${name}»`);
  return art[1].trim().split('\n');
}

/**
 * The badge of one that rests: a drawing of its own, and none of the others (D-E05-48). Which one is
 * not compared: a person approves it on the contact sheet.
 */
export async function expectRestingBadge(icon: Locator) {
  await expect(icon).toBeVisible();
  const drawn = await drawingOf(icon, 16);
  expect(drawn.join('').replaceAll('.', ''), 'it has a drawing').not.toBe('');
  for (const other of ['badge-sleep', 'badge-sad', 'badge-sick', 'badge-egg'] as const) {
    expect(drawn, `it is not «${other}»`).not.toEqual(drawnBadge(other));
  }
  return drawn;
}

/** The box that holds the icon of a badge: the nearest one with a border inside `within`. */
export const badgeBox = (icon: Locator) =>
  icon.evaluate((svg) => {
    for (let at = svg.parentElement; at && !at.matches('button, li'); at = at.parentElement) {
      if (Number.parseFloat(getComputedStyle(at).borderTopWidth) > 0) {
        const { width, height } = at.getBoundingClientRect();
        return { width, height };
      }
    }
    return null;
  });

/** How many animations run in what is inside. */
export const movingIn = (target: Locator) =>
  target.evaluate(
    (element) =>
      element.getAnimations({ subtree: true }).filter(({ playState }) => playState === 'running')
        .length,
  );

/** The lines of a control and of what it has, without a colour: what forced colours leave. */
export const linesOf = (control: Locator) =>
  control.evaluate((element) => {
    (document.activeElement as HTMLElement | null)?.blur();
    return [element, ...element.querySelectorAll('*:not(svg, svg *)')]
      .flatMap((part) =>
        [null, '::before', '::after'].map((pseudo) => {
          const style = getComputedStyle(part, pseudo);
          if (pseudo && style.content === 'none') return '';
          return [
            style.borderTopStyle,
            style.borderTopWidth,
            style.outlineStyle,
            style.outlineStyle === 'none' ? '' : style.outlineWidth,
          ].join(' ');
        }),
      )
      .join('|');
  });

/** In the middle of what scrolls: at an edge, half a pixel of it may be out. */
export const bringIntoView = (target: Locator) =>
  target.evaluate((element) =>
    element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }),
  );

export const pageHeight = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollHeight);
