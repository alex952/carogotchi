/** Steps and checks of the browser tests of story 2.2. Screens: `CONTRACTS-2.2.md`. */
import { expect, type Locator, type Page } from '@playwright/test';
import { localRow } from './database';
import { button, profile, redeemCode, typePin } from './entry';
import { headingOne, notice } from './families';
import { LABELS } from './labels';

/** The Family that these tests create and remove, with its invented code and Members. */
export const FAMILY = { name: 'Olivo Ocho', code: '8888HATCH8' };
export const LEO = 'Leo Ocho';
export const SARA = 'Sara Ocho';
export const PIN = '4071';
/** Twelve characters: the widest letters, and figures. */
export const WIDE_NAME = 'WWWWWWWW 007';

export const LIST = '/api/carogotchis';
export const ADOPT = '/api/carogotchis/adopt';
export const CARE = '/api/carogotchis/*/care';
export const HATCH = '/api/carogotchis/*/hatch';

const image = (page: Page, name: string) => page.getByRole('img', { name, exact: true });
export const nest = (page: Page) => image(page, LABELS.nestAlt);
export const egg = (page: Page, warmth: number) => image(page, LABELS.eggAlt(warmth));
export const baby = (page: Page, name: string) => image(page, LABELS.babyAlt(name));
export const adoptButton = (page: Page) => button(page, LABELS.adopt);
export const warmKey = (page: Page) => button(page, LABELS.warmth);
export const meter = (page: Page) => page.getByRole('meter', { name: LABELS.warmth, exact: true });
export const hatchButton = (page: Page) => button(page, LABELS.aboutToHatch);
export const petName = (page: Page) =>
  page.getByRole('textbox', { name: LABELS.petName, exact: true });
export const readyButton = (page: Page) => button(page, LABELS.ready);
export const back = (page: Page) => button(page, LABELS.back);
export const retry = (page: Page) => button(page, LABELS.retry);
export const home = (page: Page) => headingOne(page, LABELS.home);
export const nameScreen = (page: Page) => headingOne(page, LABELS.nameIt);

/** A message on the screen. It may also be repeated for a screen reader. */
export const said = (page: Page, text: string) => notice(page, text).first();

/** Accessibility Floor: results, reasons and toasts go to a polite live region. */
export const announced = (page: Page, text: string) =>
  page
    .locator('[aria-live="polite"], [role="status"], [role="log"], output')
    .filter({ hasText: text })
    .first();

/** From a first visit to the PIN, without waiting for what comes after. */
export async function writePinOf(page: Page, name: string) {
  await page.goto('/');
  await redeemCode(page, FAMILY.code);
  await profile(page, name).click();
  await typePin(page, PIN);
}

/** From a first visit to Casa, with its first answer. */
export async function enterAs(page: Page, name: string) {
  await writePinOf(page, name);
  await expect(home(page)).toBeVisible();
}

export async function expectEgg(page: Page, warmth: number) {
  await expect(egg(page, warmth)).toBeVisible();
  const found = meter(page);
  await expect(found).toHaveAttribute('aria-valuenow', String(warmth));
  await expect(found).toHaveAttribute('aria-valuemin', '0');
  await expect(found).toHaveAttribute('aria-valuemax', '5');
  await expect(found).toHaveAttribute('aria-valuetext', `${warmth} de 5`);
}

export async function warm(page: Page, to: number) {
  await warmKey(page).click();
  await expectEgg(page, to);
}

export async function openNaming(page: Page) {
  await hatchButton(page).click();
  await expect(nameScreen(page)).toBeVisible();
}

export async function hatchAs(page: Page, name: string) {
  await openNaming(page);
  await petName(page).fill(name);
  await readyButton(page).click();
}

/** The screen of a Species that the Member did not have (story 5.3), after the birth. */
export const newSpeciesScreen = (page: Page) =>
  page.getByRole('main', { name: LABELS.newSpecies, exact: true });

/**
 * Closes «¡Nueva especie!» with «¡Vale!», for a test that is about something else. Casa comes next.
 * Its buttons take no touch at first, and nothing on the page shows it.
 */
export async function closeNewSpecies(page: Page) {
  await expect(newSpeciesScreen(page)).toBeVisible();
  await page.waitForTimeout(500);
  await button(newSpeciesScreen(page), LABELS.okay).click();
  await expect(home(page)).toBeVisible();
}

/** The Member had that Species already, as far as the page can tell: Casa follows the birth. */
export const answerNotNew = (page: Page) =>
  page.route(
    `**${HATCH}`,
    async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, json: notNew(await response.json()) });
    },
    { times: 1 },
  );

/** What that answer has then. */
export const notNew = (body: object) => ({ ...body, newSpecies: false });

export async function expectBorn(page: Page, name: string) {
  await expect(home(page)).toBeVisible();
  await expect(baby(page, name)).toBeVisible();
  await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
}

/** The `commandId` of each `POST` of the game that the page sends from now on, with its path. */
export function commands(page: Page) {
  const sent: { path: string; commandId: string }[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (request.method() !== 'POST' || !pathname.startsWith(LIST)) return;
    const { commandId } = JSON.parse(request.postData() ?? '{}') as { commandId: string };
    sent.push({ path: pathname, commandId });
  });
  return sent;
}

/** The server does what it is asked and the page never learns the answer. */
export const loseAnswer = (page: Page, path: string) =>
  page.route(
    `**${path}`,
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 },
  );

/** Holds the requests to that path, or that match it, until `release` is called. */
export async function hold(page: Page, path: string | RegExp) {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(typeof path === 'string' ? `**${path}` : path, async (route) => {
    await released;
    await route.continue();
  });
  return release;
}

export const failure = (status: number, code: string, details?: object) => ({
  status,
  json: { error: { code, requestId: 'invented', details } },
});

/** Clipped to nothing, a single pixel or out of the window: there, and not seen. */
export const isForScreenReadersOnly = (target: Locator) =>
  target.evaluate((element) => {
    const { width, height, right, bottom } = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const clipped = style.clipPath !== 'none' || style.clip !== 'auto';
    return width <= 1 || height <= 1 || right <= 0 || bottom <= 0 || clipped;
  });

/** Notes when the drawing of the baby and then the heading of Casa come to the page. */
export const watchBirth = (page: Page, babyName: string, casa: string) =>
  page.evaluate(
    ([drawing, heading]) => {
      const seen: Record<string, number> = {};
      Object.assign(window, { birthSeen: seen });
      new MutationObserver(() => {
        const now = performance.now();
        if (document.querySelector(`[role="img"][aria-label="${drawing}"]`)) seen.born ??= now;
        if (document.querySelector('h1')?.textContent === heading) seen.atHome ??= now;
      }).observe(document.body, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      });
    },
    [babyName, casa] as const,
  );

/** In ms of the page: the answer of the server, the first sight of the baby and Casa. */
export const birthTimes = (page: Page) =>
  page.evaluate(() => {
    const { birthSeen } = window as unknown as { birthSeen: { born: number; atHome: number } };
    const [answer] = performance
      .getEntriesByType('resource')
      .filter(({ name }) => name.endsWith('/hatch')) as PerformanceResourceTiming[];
    return { answered: answer?.responseEnd ?? Number.NaN, ...birthSeen };
  });

/** The stored Carogotchi of the only Member of that name. */
export const storedPet = (member: string) =>
  localRow(
    'SELECT c.id, c.stage, c.name, c.warmth, c.version FROM carogotchis c ' +
      `JOIN members m ON m.id = c.member_id WHERE m.display_name = '${member}'`,
  );

export const storedPets = (member: string) =>
  localRow(
    'SELECT COUNT(*) AS n FROM carogotchis c JOIN members m ON m.id = c.member_id ' +
      `WHERE m.display_name = '${member}'`,
  )?.n;

/** A `POST` to the API with the session of the page, as status and error code. */
export const post = (page: Page, path: string, body: object) =>
  page.evaluate(
    async ([to, json]) => {
      const response = await fetch(to as string, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: json,
      });
      const answer = (await response.json()) as { error?: { code: string } };
      return { status: response.status, code: answer.error?.code };
    },
    [path, JSON.stringify(body)],
  );

/** How many pixels of the element have exactly the colour of `--ink`. */
export async function inkPixels(page: Page, target: Locator): Promise<number> {
  const png = (await target.screenshot({ animations: 'disabled' })).toString('base64');
  const ink = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--ink').trim(),
  );
  // A blank page, which the CSP of the game does not bind.
  const blank = await page.context().newPage();
  const count = await blank.evaluate(
    async ([data, colour]) => {
      const bytes = Uint8Array.from(atob(data as string), (c) => c.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D;
      context.fillStyle = colour as string;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
      context.drawImage(bitmap, 0, 0);
      const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
      let found = 0;
      for (let at = 0; at < pixels.length; at += 4) {
        if (pixels[at] === r && pixels[at + 1] === g && pixels[at + 2] === b) found += 1;
      }
      return found;
    },
    [png, ink],
  );
  await blank.close();
  return count;
}

/** The colour token of every `<rect>` of a provisional drawing, with its row. */
export const rectsOf = (drawing: Locator) =>
  drawing.evaluate((element) => {
    const root = getComputedStyle(document.documentElement);
    const probe = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
    const asHex = (colour: string) => {
      probe.fillStyle = colour;
      return String(probe.fillStyle);
    };
    const tokens = new Map(
      ['ink', 'cream', 'leaf', 'forest', 'tangerine'].map((name) => [
        asHex(root.getPropertyValue(`--${name}`).trim()),
        name,
      ]),
    );
    return [...element.querySelectorAll('rect')].map((rect) => {
      const fill = asHex(getComputedStyle(rect).fill);
      return { token: tokens.get(fill) ?? fill, y: Number(rect.getAttribute('y') ?? 0) };
    });
  });
