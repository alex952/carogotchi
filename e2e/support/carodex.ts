/** Steps and checks of the browser tests of story 5.3. Screens: `apps/api/test/CONTRACTS-5.3.md`. */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, type Locator, type Page } from '@playwright/test';
import { answerNotNew, hatchAs, home, LIST, newSpeciesScreen } from './adoption';
import { carodexTab, ITEMS_PATH } from './backpack';
import { localRow, localSql, SPECIES } from './database';
import { CATALOGUE } from './eggs';
import { button, profile, redeemCode, typePin } from './entry';
import { headingOne } from './families';
import { LABELS } from './labels';
import { sprite } from './scene';
import { stopped } from './use-items';

/** The Family that these tests create and remove, with its invented code and Members. */
export const FAMILY = { name: 'Olivo Veintitrés', code: '2323CARD23' };
export const NOA = 'Noa 23';
export const GIL = 'Gil 23';
export const PIN = '4071';

export const MINE = '/api/carodex';
export const OF_FAMILY = '/api/carodex/family';

/* ---------- The content ---------- */

export type Species = (typeof CATALOGUE)[number];
export type Rarity = keyof typeof LABELS.rarities;

/** The list of `species.ts`, which Node cannot import because of its JSON. */
const LISTED = /species: Species\[\] = \[([^\]]*)\]/.exec(
  readFileSync(path.resolve(import.meta.dirname, '../../packages/content/src/species.ts'), 'utf8'),
)?.[1];

/** Every Species in the order of the content. No test names one. */
export const ORDER: readonly Species[] = [...(LISTED ?? '').matchAll(/(\w+)Json/g)].map(
  ([, id]) => {
    const found = CATALOGUE.find((one) => one.id === id);
    if (!found) throw new Error(`the content has no «${id}»`);
    return found;
  },
);
export const TOTAL = ORDER.length;

export const speciesAt = (place: number): Species => {
  const found = ORDER[place];
  if (!found) throw new Error(`the content has no Species ${place}`);
  return found;
};

export const rarityOf = ({ origin, rarity }: Species): Rarity =>
  origin === 'friendship' ? 'friendship' : (rarity as Rarity);
export const wordOf = (one: Species) => LABELS.rarities[rarityOf(one)];
/** The first one of the content with that rarity. */
export const oneThatIs = (rarity: Rarity): Species => {
  const found = ORDER.find((one) => rarityOf(one) === rarity);
  if (!found) throw new Error(`the content has no Species that is «${rarity}»`);
  return found;
};
/** How many drawings each rarity has: one of them holds the two hearts. */
export const SIGNS: Readonly<Record<Rarity, number>> = {
  common: 1,
  rare: 2,
  very_rare: 3,
  friendship: 1,
};

/* ---------- What the server holds ---------- */

const idOf = (member: string) => `(SELECT id FROM members WHERE display_name = '${member}')`;

/**
 * The only egg of that Member that waits brings that Species. No browser test chooses the seed of the
 * server, so this is how it knows what hatches.
 */
export const setWaitingSpecies = (member: string, speciesId: string) =>
  localSql(
    `UPDATE grants SET content_id = '${speciesId}' WHERE member_id = ${idOf(member)} ` +
      "AND kind = 'egg' AND status = 'pending'",
  );

/** The eggs of that Member at home have all their warmth: they are about to hatch. */
export const warmUp = (member: string) =>
  localSql(
    `UPDATE carogotchis SET warmth = ${SPECIES.egg.warmthToHatch}, version = version + 1 ` +
      `WHERE member_id = ${idOf(member)} AND stage = 'egg'`,
  );

/** How many of that Species have hatched for that Member, as the server counts them. */
export const hatchedOf = (member: string, speciesId: string) =>
  Number(
    localRow(
      `SELECT COUNT(*) AS n FROM carogotchis WHERE member_id = ${idOf(member)} ` +
        `AND species_id = '${speciesId}' AND hatched_at IS NOT NULL`,
    )?.n,
  );

/** The last care of that Member was three days ago: their streak is broken. */
export const breakStreak = (member: string) => {
  const last = new Date(Date.now() - 3 * 86_400_000).toISOString().slice(0, 10);
  localSql(`UPDATE streaks SET last_day = '${last}' WHERE member_id = ${idOf(member)}`);
};

/** Those that are invented have all the same avatar. */
export const setAvatar = (member: string, number: number) =>
  localSql(`UPDATE members SET avatar_id = 'avatar-${number}' WHERE display_name = '${member}'`);

/* ---------- Reading ---------- */

/** The next answer to that path, once the page has taken it in. */
export async function taken(page: Page, to: string) {
  const response = await page.waitForResponse((answer) => new URL(answer.url()).pathname === to);
  await response.finished();
}

/** Does it and waits for the answer to that path that it brings. */
export async function reading(page: Page, to: string, act: () => Promise<unknown>) {
  const read = taken(page, to);
  // If the act fails, that is what the test says.
  read.catch(() => {});
  await act();
  await read;
}

/** The drawing of each avatar of «Elegir perfil», by the name of its Member. */
export type Faces = Readonly<Record<string, string>>;

/** The pixels of an avatar, whatever its size on the screen. */
const faceOf = (avatar: Locator) =>
  avatar.evaluate((element) => element.querySelector('svg')?.innerHTML ?? '');
export const facesIn = async (scope: Locator) =>
  Promise.all((await scope.locator('.avatar').all()).map(faceOf));

/**
 * From a first visit to Casa of that Member, with its two reads answered: what a test changes in the
 * database after it does not reach them. Gives the faces of the Members of `who`.
 */
export async function enter(page: Page, name = NOA, who: readonly string[] = []): Promise<Faces> {
  await page.goto('/');
  await redeemCode(page, FAMILY.code);
  await expect(profile(page, name)).toBeVisible();
  const faces: Record<string, string> = {};
  for (const one of who) faces[one] = await faceOf(profile(page, one).locator('.avatar'));
  await profile(page, name).click();
  const reads = Promise.all([taken(page, LIST), taken(page, ITEMS_PATH)]);
  // If the PIN is refused, what fails is the wait for Casa and not this one.
  reads.catch(() => {});
  await typePin(page, PIN);
  await expect(home(page)).toBeVisible();
  await reads;
  // Casa says nothing in its first 100 ms, so that a live region announces it.
  await page.waitForTimeout(150);
  return faces;
}

/* ---------- The screen ---------- */

export const carodex = (page: Page) => headingOne(page, LABELS.carodex);
export const main = (page: Page) => page.getByRole('main', { name: LABELS.carodex, exact: true });
export const segments = (page: Page) =>
  page.getByRole('tablist', { name: LABELS.carodex, exact: true });
type Segment = typeof LABELS.mine | typeof LABELS.ofFamily;
export const segment = (page: Page, name: Segment) =>
  segments(page).getByRole('tab', { name, exact: true });
export const panel = (page: Page) => page.getByRole('tabpanel');
export const panelOf = (page: Page, name: Segment) =>
  page.getByRole('tabpanel', { name, exact: true });

export const cards = (page: Page) => panel(page).getByRole('listitem').getByRole('button');
export const cardAt = (page: Page, place: number) => cards(page).nth(place);
export const card = (page: Page, one: Species) => cardAt(page, ORDER.indexOf(one));
export const nameOfCard = (one: Species, discovered: boolean) =>
  discovered ? LABELS.discoveredCard(one.name, wordOf(one)) : LABELS.undiscoveredCard(wordOf(one));
/** Of all its cards, in order, those of `discovered` as such and the others to be discovered. */
export async function expectCards(page: Page, discovered: readonly Species[]) {
  await expect(cards(page)).toHaveCount(TOTAL);
  for (const [place, one] of ORDER.entries()) {
    await expect(cardAt(page, place)).toHaveAccessibleName(
      nameOfCard(one, discovered.includes(one)),
    );
  }
}

export const counter = (page: Page, count: number) =>
  panel(page).getByText(LABELS.discovered(count, TOTAL), { exact: true });
export const signsOf = (scope: Locator) => scope.locator('[data-rarity]');

/** The signs of that rarity, hidden from a screen reader, and its word. */
export async function expectRarity(scope: Locator, one: Species) {
  const signs = signsOf(scope);
  await expect(signs).toHaveCount(1);
  await expect(signs).toHaveAttribute('data-rarity', rarityOf(one));
  const drawings = signs.locator('svg');
  await expect(drawings).toHaveCount(SIGNS[rarityOf(one)]);
  for (const drawing of await drawings.all()) {
    expect(await drawing.boundingBox()).toMatchObject({ width: 16, height: 16 });
    expect(await drawing.evaluate((svg) => !!svg.closest('[aria-hidden="true"]'))).toBe(true);
  }
  await expect(scope.getByText(wordOf(one), { exact: true })).toBeVisible();
}

/** Touches the tab and waits for «Mío» with what it reads. */
export async function openCarodex(page: Page) {
  await reading(page, MINE, () => carodexTab(page).click());
  await expect(carodex(page)).toBeVisible();
  await expect(cards(page)).toHaveCount(TOTAL);
}

/** Touches it, and waits until what comes under the finger takes a touch again (R433 of story 8.3). */
export async function touchSegment(page: Page, name: Segment) {
  await segment(page, name).click();
  await page.waitForTimeout(READY_MS + 100);
}

/** Touches «Familia» and waits for its cards with what it reads. */
export async function openFamily(page: Page) {
  await reading(page, OF_FAMILY, () => touchSegment(page, LABELS.ofFamily));
  await expect(panelOf(page, LABELS.ofFamily)).toBeVisible();
  await expect(cards(page)).toHaveCount(TOTAL);
}

export async function atCarodex(page: Page, name = NOA, who: readonly string[] = []) {
  const faces = await enter(page, name, who);
  await openCarodex(page);
  return faces;
}

/** Which segment is chosen, that the other one is not, and which panel is there. */
export async function expectSegment(page: Page, name: Segment) {
  for (const one of [LABELS.mine, LABELS.ofFamily] as const) {
    await expect(segment(page, one)).toHaveAttribute('aria-selected', String(one === name));
  }
  await expect(panel(page)).toHaveCount(1);
  await expect(panelOf(page, name)).toBeVisible();
}

/* ---------- The sheet of a Species ---------- */

export const sheet = (page: Page, one: Species) =>
  page.getByRole('dialog', { name: one.name, exact: true });
export const anySheet = (page: Page) => page.getByRole('dialog');
export const closeSheet = (page: Page, one: Species) => button(sheet(page, one), LABELS.close);
export const drawingIn = (scope: Locator, name: string) =>
  scope.getByRole('img', { name, exact: true });
export const membersWithIt = (page: Page, one: Species) =>
  sheet(page, one).getByRole('list', { name: LABELS.membersWithIt, exact: true });

export async function openSheet(page: Page, one: Species) {
  await card(page, one).click();
  await expect(sheet(page, one)).toBeVisible();
  // It is still coming up: nothing in it is in its place yet.
  await stopped(sheet(page, one));
  return sheet(page, one);
}

/* ---------- «¡Nueva especie!» ---------- */

export { newSpeciesScreen };
export const seeInCarodex = (page: Page) => button(newSpeciesScreen(page), LABELS.seeInCarodex);
export const okay = (page: Page) => button(newSpeciesScreen(page), LABELS.okay);
/** Nothing on the page shows when its buttons begin to take a touch. */
export const READY_MS = 400;

/** From Casa with an egg about to hatch to «¡Nueva especie!», whose buttons take a touch already. */
export async function hatchNew(page: Page, name: string) {
  await hatchAs(page, name);
  await expect(newSpeciesScreen(page)).toBeVisible();
  await page.waitForTimeout(READY_MS + 100);
}

/** The same with one of a Species that the page is told that it is not new: straight to Casa. */
export async function hatchKnown(page: Page, name: string) {
  await answerNotNew(page);
  await hatchAs(page, name);
  await expect(home(page)).toBeVisible();
}

/** The drawing of a card, or of the only one inside `scope`. */
export const drawing = (scope: Locator) => sprite(scope);

/** Notes, from now on, if «¡Nueva especie!» comes to the page, even for a moment. */
export async function watchNewSpecies(page: Page) {
  await page.evaluate((title) => {
    const seen = { ever: false };
    Object.assign(window, { newSpeciesSeen: seen });
    const look = () => {
      seen.ever ||= [...document.querySelectorAll('h1')].some((one) => one.textContent === title);
    };
    look();
    new MutationObserver(look).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  }, LABELS.newSpecies);
  return () =>
    page.evaluate(
      () => (window as unknown as { newSpeciesSeen: { ever: boolean } }).newSpeciesSeen.ever,
    );
}

/* ---------- What is on the page ---------- */

/** All that can be read or heard on the page, without what only a test looks at. */
export const everyWord = (page: Page) =>
  page.evaluate(() => {
    const said = ['aria-label', 'aria-description', 'aria-valuetext', 'title', 'alt'];
    return [
      document.body.textContent,
      ...[...document.querySelectorAll('*')].flatMap((element) =>
        said.map((name) => element.getAttribute(name) ?? ''),
      ),
    ].join('\n');
  });

/** The colours of every text and line of what is inside, as the page computes them. */
export const coloursOf = (scope: Locator) =>
  scope.evaluate((element) => {
    const found = new Set<string>();
    for (const part of [element, ...element.querySelectorAll('*:not(svg, svg *)')]) {
      const style = getComputedStyle(part);
      found.add(style.color);
      found.add(style.backgroundColor);
      if (style.borderTopStyle !== 'none') found.add(style.borderTopColor);
    }
    return [...found];
  });

/** The row and the column of each of those boxes, and how far apart two neighbours are. */
export const gridOf = (all: Locator) =>
  all.evaluateAll((found) => {
    const boxes = found.map((one) => one.getBoundingClientRect());
    const lefts = [...new Set(boxes.map(({ left }) => Math.round(left)))].sort((a, b) => a - b);
    const tops = [...new Set(boxes.map(({ top }) => Math.round(top)))].sort((a, b) => a - b);
    const [one, two, below] = [boxes[0], boxes[1], boxes[lefts.length]];
    return {
      places: boxes.map(({ left, top }) => [
        tops.indexOf(Math.round(top)),
        lefts.indexOf(Math.round(left)),
      ]),
      columns: lefts.length,
      across: one && two ? two.left - one.right : 0,
      down: one && below ? below.top - one.bottom : 0,
      widths: boxes.map(({ width }) => width),
      heights: boxes.map(({ height }) => height),
    };
  });
