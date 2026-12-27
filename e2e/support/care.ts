/** Steps and checks of the browser tests of story 2.3. Screens: `CONTRACTS-2.3.md`. */
import { expect, type Locator, type Page } from '@playwright/test';
import { localRow, localSql } from './database';
import { button } from './entry';
import { LABELS } from './labels';

/** The Family that these tests create and remove, with its invented code and Members. */
export const FAMILY = { name: 'Olivo Diez', code: 'DDDDCARE10' };
export const NOA = 'Noa Diez';
export const IVO = 'Ivo Diez';
export const PIN = '4071';
export const PET = 'Brote';

export type PetState = Parameters<typeof LABELS.petAlt>[2];
export type Stat = keyof typeof LABELS.meters;
export const STATS = Object.keys(LABELS.meters) as Stat[];
export type KeyName = keyof typeof LABELS.keys;

/** Every stat at three segments: every key that needs room is available and nothing is low. */
export const MIDDLE = { food: 4000, hygiene: 4000, happiness: 4000, energy: 4000 };

export const petImage = (page: Page, state: PetState, stage: 'cría' | 'adulto' = 'cría') =>
  page.getByRole('img', { name: LABELS.petAlt(PET, stage, state), exact: true });
export const petButton = (page: Page, state: PetState, stage: 'cría' | 'adulto' = 'cría') =>
  button(page, LABELS.petAlt(PET, stage, state));
export const scene = (page: Page) => page.locator('.pet-screen');
export const careKey = (page: Page, key: KeyName) => button(page, LABELS.keys[key]);
export const statMeter = (page: Page, stat: Stat) =>
  page.getByRole('meter', { name: LABELS.meters[stat], exact: true });
export const raiseButton = (page: Page, stat: Stat) => button(page, LABELS.raiseWith[stat]);

export async function expectMeters(page: Page, segments: Partial<Record<Stat, number>>) {
  for (const [stat, count] of Object.entries(segments) as [Stat, number][]) {
    const meter = statMeter(page, stat);
    await expect(meter).toHaveAttribute('aria-valuenow', String(count));
    await expect(meter).toHaveAttribute('aria-valuetext', `${count} de 5`);
  }
}

/** The colour of a token of DESIGN.md as computed styles write it. */
export const tokenColour = (page: Page, token: string) =>
  page.evaluate((name) => {
    const probe = document.body.appendChild(document.createElement('span'));
    probe.style.color = `var(--${name})`;
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, token);

/** What marks a key as needed: `sun` behind and a border of 4 px. */
export const isMarked = (key: Locator) =>
  key.evaluate((element) => {
    const probe = document.body.appendChild(document.createElement('span'));
    probe.style.color = 'var(--sun)';
    const sun = getComputedStyle(probe).color;
    probe.remove();
    const style = getComputedStyle(element);
    return style.backgroundColor === sun && style.borderTopWidth === '4px';
  });

export async function markedKeys(page: Page): Promise<KeyName[]> {
  const found: KeyName[] = [];
  for (const name of Object.keys(LABELS.keys) as KeyName[]) {
    const key = careKey(page, name);
    if ((await key.count()) && (await isMarked(key))) found.push(name);
  }
  return found;
}

/** How a control is painted, to see that a mark comes and goes. */
export const paintOf = (control: Locator) =>
  control.evaluate((element) => {
    const style = getComputedStyle(element);
    return [
      style.backgroundColor,
      style.borderTopWidth,
      style.borderTopColor,
      style.outlineStyle,
      style.boxShadow,
    ].join('|');
  });

/** The colours behind a control during `ms` from now, each time that it changes. */
export const watchBackground = (control: Locator, ms: number) =>
  control.evaluate(
    (element, duration) =>
      new Promise<string[]>((resolve) => {
        const seen: string[] = [];
        const start = performance.now();
        const look = () => {
          const colour = getComputedStyle(element).backgroundColor;
          if (seen.at(-1) !== colour) seen.push(colour);
          if (performance.now() - start < duration) requestAnimationFrame(look);
          else resolve(seen);
        };
        look();
      }),
    ms,
  );

/** The pixels of a shot, as the positions of those with exactly the colour of the token. */
export async function pixelsOf(page: Page, png: Buffer, token: string): Promise<number[]> {
  const colour = await tokenColour(page, token);
  // A blank page, which the CSP of the game does not bind.
  const blank = await page.context().newPage();
  const found = await blank.evaluate(
    async ([data, wanted]) => {
      const bytes = Uint8Array.from(atob(data as string), (c) => c.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D;
      context.drawImage(bitmap, 0, 0);
      const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
      const [r, g, b] = (wanted as string).match(/\d+/g)?.map(Number) ?? [];
      const at: number[] = [];
      for (let index = 0; index < pixels.length; index += 4) {
        if (pixels[index] === r && pixels[index + 1] === g && pixels[index + 2] === b) {
          at.push(index / 4);
        }
      }
      return at;
    },
    [png.toString('base64'), colour],
  );
  await blank.close();
  return found;
}

export const countOf = async (page: Page, target: Locator, token: string) =>
  (await pixelsOf(page, await target.screenshot({ animations: 'disabled' }), token)).length;

/**
 * How many pixels of that colour a `stat-meter` has: all that is of this meter only, because no
 * document says which of its elements paints the segments. No icon has `brick` or `forest`.
 */
export async function countInMeter(page: Page, stat: Stat, token: string) {
  const whole = statMeter(page, stat).locator(
    'xpath=ancestor-or-self::*[count(descendant-or-self::*[@role="meter"]) = 1][last()]',
  );
  return countOf(page, whole, token);
}

/**
 * DESIGN.md, `badge`: 40 px at the top left of the screen of the pet. These are the `ink` pixels of
 * that corner, inside the frame: the shape of the badge, whatever its colours.
 */
export async function badgeShape(page: Page): Promise<string> {
  await scene(page).scrollIntoViewIfNeeded();
  const box = await scene(page).evaluate((element) => {
    const { x, y } = element.getBoundingClientRect();
    const border = Number.parseFloat(getComputedStyle(element).borderLeftWidth);
    return { x: x + border + 1, y: y + border + 1 };
  });
  const png = await page.screenshot({
    animations: 'disabled',
    clip: { ...box, width: 48, height: 48 },
  });
  return (await pixelsOf(page, png, 'ink')).join(',');
}

/**
 * Follows the drawing for `ms` from now and says what it did: how many times it went up from where
 * it ends, and when it last moved. Start it before the touch that should move it.
 */
export async function followDrawing(page: Page, ms = 3000) {
  await expect(scene(page).getByRole('img')).toHaveCount(1);
  const seen = page.evaluate(
    (duration) =>
      new Promise<{ rises: number; movedFor: number }>((resolve) => {
        const tops: [number, number][] = [];
        const start = performance.now();
        const look = () => {
          const at = performance.now() - start;
          // Looked up each time: a hop may put a new element in the place of the drawing.
          const drawing = document.querySelector('.pet-screen [role="img"]');
          if (drawing) tops.push([at, drawing.getBoundingClientRect().top]);
          if (at < duration) return requestAnimationFrame(look);
          const rest = tops.at(-1)?.[1] ?? 0;
          let rises = 0;
          let up = false;
          let first: number | undefined;
          let last = 0;
          for (const [time, top] of tops) {
            const high = top < rest - 1;
            if (high && !up) rises += 1;
            up = high;
            if (Math.abs(top - rest) > 1) {
              first ??= time;
              last = time;
            }
          }
          resolve({ rises, movedFor: first === undefined ? 0 : last - first });
        };
        requestAnimationFrame(look);
      }),
    ms,
  );
  return () => seen;
}

/** The list as the server gives it now, to answer it again later or changed. */
export const readList = (page: Page) =>
  page.evaluate(async (path) => {
    const response = await fetch(path, { headers: { 'x-refresh': 'auto' } });
    return response.json();
  }, '/api/carogotchis');

/** The keys with the border of a mark, also those that cannot be used, which have no `sun`. */
export async function thickKeys(page: Page): Promise<KeyName[]> {
  const found: KeyName[] = [];
  for (const name of Object.keys(LABELS.keys) as KeyName[]) {
    const key = careKey(page, name);
    if (!(await key.count())) continue;
    const width = await key.evaluate((element) => getComputedStyle(element).borderTopWidth);
    if (width === '4px') found.push(name);
  }
  return found;
}

/** Whether the drawing of the icon of that key is also on the screen of the pet. */
export async function hasIconOf(page: Page, key: Locator): Promise<boolean> {
  const pixels = (svg: Element) =>
    [...svg.querySelectorAll('rect')]
      .map((rect) => ['x', 'y', 'width', 'height', 'fill'].map((name) => rect.getAttribute(name)))
      .join(';');
  const wanted = await key.locator('svg').evaluate(pixels);
  const shown = await scene(page).locator('svg').all();
  const found = await Promise.all(shown.map((svg) => svg.evaluate(pixels).catch(() => '')));
  return found.includes(wanted);
}

/** Every key whose label does not fit in one line inside its border. */
export const labelsOut = (page: Page, keys: readonly KeyName[]) =>
  Promise.all(
    keys.map((name) =>
      careKey(page, name).evaluate((key) => {
        const words = document.createTreeWalker(key, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        while (words.nextNode())
          if (words.currentNode.nodeValue?.trim()) range.selectNode(words.currentNode);
        const [label, box, style] = [
          range.getBoundingClientRect(),
          key.getBoundingClientRect(),
          getComputedStyle(key),
        ];
        const fits =
          range.getClientRects().length === 1 &&
          label.left >= box.left + Number.parseFloat(style.borderLeftWidth) &&
          label.right <= box.right - Number.parseFloat(style.borderRightWidth);
        const size = Number.parseFloat(style.fontSize);
        return fits && size >= 14 ? [] : [`${key.textContent}, ${size} px`];
      }),
    ),
  ).then((found) => found.flat());

/** Keeps what the live regions have said, in order, from now on. */
export async function listenToAnnouncements(page: Page) {
  await page.evaluate(() => {
    const heard: string[] = [];
    Object.assign(window, { heard });
    const last = new Map<Element, string>();
    const look = () => {
      for (const region of document.querySelectorAll(
        '[aria-live="polite"], [role="status"], [role="log"], output',
      )) {
        const text = region.textContent ?? '';
        if (text && last.get(region) !== text) heard.push(text);
        last.set(region, text);
      }
    };
    look();
    heard.length = 0;
    new MutationObserver(look).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  });
  return () => page.evaluate(() => (window as unknown as { heard: string[] }).heard.join(' / '));
}

export const storedCare = (member: string) =>
  localRow(
    'SELECT c.food, c.hygiene, c.happiness, c.energy, c.asleep, c.wellbeing, c.version ' +
      `FROM carogotchis c JOIN members m ON m.id = c.member_id WHERE m.display_name = '${member}'`,
  );

/** As if another device had changed the Carogotchi since the screen read it. */
export const changePet = (member: string, assignments: string) =>
  localSql(
    `UPDATE carogotchis SET ${assignments}, version = version + 1 WHERE member_id IN ` +
      `(SELECT id FROM members WHERE display_name = '${member}')`,
  );
