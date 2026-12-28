/**
 * Steps and checks of the browser tests of story 3.1. Screens: `apps/api/test/CONTRACTS-3.1.md`.
 * Frames are read through `getAnimations()`: no test compares pixels.
 */
import { expect, type Locator, type Page } from '@playwright/test';
import { SPECIES } from './database';

/** The Family that these tests create and remove, with its invented code and Members. */
export const FAMILY = { name: 'Olivo Diecisiete', code: '1717SCNE17' };
export const KID = 'Noa 17';
export const TUTOR = 'Gil 17';
export const PIN = '4071';
export const PET = 'Brote';

/** A Species that the content does not have, so that no sheet of it can ever be drawn. */
export const NO_SHEET = 'sin-hoja';
/** The only Species that the content knows. */
export const ID = SPECIES.id;

export const screen = (page: Page) => page.locator('.pet-screen');
export const sprite = (scope: Page | Locator) => scope.getByTestId('pet-sprite');
export const layers = (page: Page) => screen(page).locator('[data-layer]');
export const layer = (page: Page, name: string) => screen(page).locator(`[data-layer="${name}"]`);

export const animationName = (target: Locator) =>
  target.evaluate((element) => getComputedStyle(element).animationName);

export const styleOf = (target: Locator, property: string) =>
  target.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);

/** The computed `background-position-x`, in per cent, at each of those instants of the animation. */
export const positionsAt = (target: Locator, instants: readonly number[]) =>
  target.evaluate(
    (element, times) => {
      const [animation] = element.getAnimations();
      if (!animation) return [];
      animation.pause();
      const found = times.map((time) => {
        animation.currentTime = time;
        return Math.round(Number.parseFloat(getComputedStyle(element).backgroundPositionX));
      });
      animation.play();
      return found;
    },
    [...instants],
  );

/** The middle of each of the first `frames` frames of `ms`, never an instant of change. */
export const middles = (frames: number, ms: number) =>
  Array.from({ length: frames }, (_, at) => (at + 0.5) * ms);

/** Where the columns of a sheet of 4 are, rounded. */
export const COLUMNS = [0, 33, 67, 100];

export const timingOf = (target: Locator) =>
  target.evaluate((element) => {
    const effect = element.getAnimations()[0]?.effect;
    const timing = effect?.getComputedTiming();
    return timing ? { duration: timing.duration, iterations: timing.iterations } : null;
  });

/** Each `GET` of `/sprites/` from now on, as file name and `v`. */
export function spriteRequests(page: Page) {
  const sent: { name: string; v: string | null }[] = [];
  page.on('request', (request) => {
    const { pathname, searchParams } = new URL(request.url());
    if (!pathname.startsWith('/sprites/')) return;
    sent.push({ name: pathname.slice('/sprites/'.length), v: searchParams.get('v') });
  });
  return {
    sent,
    pngs: () => [...new Set(sent.map(({ name }) => name).filter((n) => n.endsWith('.png')))].sort(),
  };
}

/** `GET /api/carogotchis` answers with another Species: no content has a second one (E02). */
export const withSpecies = (page: Page, speciesId: string) =>
  page.route('**/api/carogotchis', async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    const response = await route.fetch();
    const body = (await response.json()) as { carogotchis: { speciesId: string }[] };
    for (const pet of body.carogotchis) pet.speciesId = speciesId;
    await route.fulfill({ response, json: body });
  });

/** The boxes of the screen of the pet and of what is in it, in px of the window. */
export const measure = (page: Page) =>
  screen(page).evaluate((element) => {
    const rect = (target: Element | null) => {
      if (!target) return null;
      const { x, y, width, height } = target.getBoundingClientRect();
      return { x, y, width, height };
    };
    const style = getComputedStyle(element);
    const outer = element.getBoundingClientRect();
    return {
      window: window.innerWidth,
      inner: element.clientWidth,
      box: {
        x: outer.x + Number.parseFloat(style.borderLeftWidth),
        y: outer.y + Number.parseFloat(style.borderTopWidth),
        width: element.clientWidth,
        height: element.clientHeight,
      },
      sprite: rect(element.querySelector('[data-testid="pet-sprite"]')),
      scene: rect(element.querySelector('[data-scene], .scene')),
      layers: [...element.querySelectorAll('[data-layer]')].map(rect),
      shadow: rect(element.querySelector('.pet-shadow')),
      ground: rect(element.querySelector('.pet-screen__ground')),
    };
  });

/** Whether there is a badge, and the layers of the screen of the pet whose box touches it. */
export const overBadge = (page: Page) =>
  screen(page).evaluate((element) => {
    const badge = element.querySelector('.badge')?.getBoundingClientRect();
    const touches = (layer: Element) => {
      const box = layer.getBoundingClientRect();
      return (
        !!badge &&
        box.left < badge.right &&
        badge.left < box.right &&
        box.top < badge.bottom &&
        badge.top < box.bottom
      );
    };
    const over = [...element.querySelectorAll<HTMLElement>('[data-layer]')].filter(touches);
    return { badge: !!badge, over: over.map(({ dataset }) => dataset.layer) };
  });

/** E03-REQ-25, E03-REQ-26: the side that an inner width and a window give. */
export function sideFor(inner: number, window: number): number {
  if (window >= 600 && inner >= 320) return 256;
  if (inner >= 288) return 192;
  return inner >= 240 ? 160 : 128;
}

/** Notes each image of the screen of the pet from now on: stage, animation and whether it moves. */
export async function watchImages(page: Page) {
  await page.evaluate(() => {
    const seen: { image: string; animationName: string }[] = [];
    Object.assign(window, { imagesSeen: seen });
    const look = () => {
      const found = document.querySelector('.pet-screen [data-testid="pet-sprite"]');
      if (!found) return;
      const { stage, animation } = (found as HTMLElement).dataset;
      const moving = found.classList.contains('sprite-still') ? 'still' : 'free';
      const image = `${stage}:${animation}:${moving}`;
      if (seen.at(-1)?.image === image) return;
      seen.push({ image, animationName: getComputedStyle(found).animationName });
    };
    look();
    new MutationObserver(look).observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
    });
  });
  return () =>
    page.evaluate(
      () =>
        (window as unknown as { imagesSeen: { image: string; animationName: string }[] })
          .imagesSeen,
    );
}

/** Tabs through the screen from where the focus is and says whether it ever got into the scene. */
export async function tabsIntoScene(page: Page, presses = 15): Promise<boolean> {
  let inside = false;
  for (let press = 0; press < presses; press += 1) {
    await page.keyboard.press('Tab');
    inside ||= await page.evaluate(() => !!document.activeElement?.closest('.pet-screen'));
  }
  return inside;
}

/** A sprite, a layer or a background with those classes, outside any screen: only the sheet acts. */
export async function classed(page: Page, classes: string): Promise<Locator> {
  const id = `probe-${classes.replaceAll(' ', '-')}`;
  await page.evaluate(
    ([name, classList]) => {
      const probe = document.body.appendChild(document.createElement('span'));
      probe.id = name as string;
      probe.className = classList as string;
    },
    [id, classes],
  );
  return page.locator(`#${id}`);
}

/** The computed image of an element, asked for again and decoded: its size, or 0 if it fails. */
export const paintedImage = (target: Locator) =>
  target.evaluate(async (element) => {
    const address = /url\("([^"]+)"\)/.exec(getComputedStyle(element).backgroundImage)?.[1] ?? '';
    const image = new Image();
    image.src = address;
    await image.decode().catch(() => {});
    const { pathname, search } = new URL(address, location.href);
    return { pathname, search, width: image.naturalWidth, height: image.naturalHeight };
  });

export async function expectSprite(
  target: Locator,
  species: string,
  stage: string,
  animation: string,
  sheet = `sheet-${species}-${stage}`,
) {
  await expect(target).toHaveAttribute('data-species', species);
  await expect(target).toHaveAttribute('data-stage', stage);
  await expect(target).toHaveAttribute('data-animation', animation);
  await expect(target).toContainClass(`sprite stage-${stage} ${sheet} anim-${animation}`);
}
