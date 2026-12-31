/**
 * Steps and checks of the browser tests of story 3.2. Screens: `apps/api/test/CONTRACTS-3.2.md`.
 * What is played lasts under 2 s, so a `MutationObserver` set before the touch notes each scene.
 * No test compares pixels.
 */
import { expect, type Page } from '@playwright/test';
import { LIST } from './adoption';
import { MIDDLE, PET, type PetState } from './care';
import type { PetSeed } from './database';
import { comeBackToTheApp } from './pin-session';

export { PET };

/** The Family that these tests create and remove, with its invented code and Members. */
export const FAMILY = { name: 'Olivo Dieciocho', code: '1818STATE8' };
export const KID = 'Noa 18';
export const TUTOR = 'Gil 18';
export const PIN = '4071';

/** A row of «The scene at rest», with a seed whose stats agree with it. */
export interface RestState {
  readonly seed: PetSeed;
  readonly words: PetState;
  readonly animation: 'idle' | 'sleep' | 'ill' | 'sad';
  readonly scene: 'sky-day' | 'sky-rain' | 'sky-night';
  readonly layers: readonly string[];
  /** Colour tokens: the sky, the ground and the shadow. */
  readonly colours: readonly [string, string, string];
  /** `pet-screen--{weather}`, none by day. */
  readonly weather: 'rain' | 'night' | null;
  /** The loop of the sprite: frames × ms. */
  readonly loop: number;
}

const DAY = {
  scene: 'sky-day',
  colours: ['sky', 'leaf', 'forest'],
  weather: null,
} as const;
const ASLEEP = {
  words: 'está dormido',
  animation: 'sleep',
  scene: 'sky-night',
  layers: ['zzz'],
  colours: ['night', 'forest', 'ink'],
  weather: 'night',
  loop: 1600,
} as const;

const LOW_FOOD = { ...MIDDLE, food: 1000 };
const NO_FOOD = { ...MIDDLE, food: 0 };

export const STATES = {
  well: {
    ...DAY,
    seed: { stats: MIDDLE },
    words: 'está bien',
    animation: 'idle',
    layers: [],
    loop: 1000,
  },
  sad: {
    seed: { stats: LOW_FOOD, wellbeing: 'sad' },
    words: 'está triste',
    animation: 'sad',
    scene: 'sky-rain',
    layers: ['rain'],
    colours: ['mist', 'leaf', 'forest'],
    weather: 'rain',
    loop: 1400,
  },
  sick: {
    ...DAY,
    seed: { stats: NO_FOOD, wellbeing: 'sick' },
    words: 'está malito',
    animation: 'ill',
    layers: ['blanket', 'thermometer'],
    loop: 1200,
  },
  asleep: { ...ASLEEP, seed: { stats: MIDDLE, asleep: true } },
  'asleep and sick': {
    ...ASLEEP,
    seed: { stats: NO_FOOD, asleep: true, wellbeing: 'sick' },
  },
  'asleep and sad': {
    ...ASLEEP,
    seed: { stats: LOW_FOOD, asleep: true, wellbeing: 'sad' },
  },
} as const satisfies Record<string, RestState>;

/** How one element moves, as computed at the instant when it is noted. */
export interface Motion {
  readonly name: string;
  readonly duration: number;
  readonly iterations: number;
  readonly running: number;
  readonly x: string;
}

/** What the screen of the pet shows at one instant. */
export interface Moment {
  readonly at: number;
  readonly stage: string | undefined;
  readonly animation: string | undefined;
  readonly still: boolean;
  readonly scene: string | undefined;
  readonly layers: string[];
  readonly heading: string;
  /** The name of the image. */
  readonly name: string;
  /** Which of the watched texts are on the page. */
  readonly said: string[];
  /** Which of the watched buttons are off. */
  readonly off: string[];
  readonly sprite: Motion;
  readonly layerMotion: Motion[];
  /** A number for each element, to tell a new one from the same one. */
  readonly ids: {
    sprite: number;
    layers: number[];
    scene: number;
    image: number;
    button: number;
  };
  /** The drawing has the focus. */
  readonly focused: boolean;
  /** The parts inside the image, back to front. */
  readonly order: string[];
  /** Whether every part is hidden from a screen reader. */
  readonly hidden: boolean;
  /** Images, sprites and backgrounds on the screen. */
  readonly counts: [number, number, number];
}

/** A stretch of time with one scene: its first moment, and the texts and names seen in it. */
export interface Segment extends Moment {
  readonly names: string[];
}

/** `stage:animation[:still] background [layers]`. */
export const shape = (moment: Moment) =>
  `${moment.stage}:${moment.animation}${moment.still ? ':still' : ''} ${moment.scene} ` +
  `[${moment.layers.join(' ')}]`;

/** As `shape`, for where the contract does not say whether the sprite has `sprite-still`. */
export const plain = (moment: Moment) => shape({ ...moment, still: false });

/**
 * Notes each scene from now on. Call it before the touch. A new segment starts when the sprite, its
 * animation, the background, the layers or the screen change.
 */
export async function watchScene(page: Page, texts: string[] = [], buttons: string[] = []) {
  await page.evaluate(
    ([wanted, keys]) => {
      const moments: unknown[] = [];
      Object.assign(window, { sceneSeen: moments });
      const ids = new WeakMap<Element, number>();
      let given = 0;
      const idOf = (element: Element | null | undefined) => {
        if (!element) return 0;
        if (!ids.has(element)) ids.set(element, ++given);
        return ids.get(element) as number;
      };
      const motionOf = (element: Element | null | undefined) => {
        const animations = element?.getAnimations() ?? [];
        const timing = animations[0]?.effect?.getComputedTiming();
        const style = element ? getComputedStyle(element) : null;
        return {
          name: style?.animationName ?? '',
          duration: Number(timing?.duration ?? 0),
          iterations: timing?.iterations ?? 0,
          running: animations.length,
          x: style?.backgroundPositionX ?? '',
        };
      };
      const PARTS = '[data-scene], .pet-shadow, [data-testid="pet-sprite"], [data-layer]';
      let last = '';
      const look = () => {
        const screen = document.querySelector('.pet-screen');
        const sprite = screen?.querySelector<HTMLElement>('[data-testid="pet-sprite"]');
        const scene = screen?.querySelector<HTMLElement>('[data-scene]');
        const image = screen?.querySelector('[role="img"]');
        const button = image?.closest('button');
        const layers = [...(screen?.querySelectorAll<HTMLElement>('[data-layer]') ?? [])];
        const parts = [...(image?.querySelectorAll<HTMLElement>(PARTS) ?? [])];
        const text = document.body.textContent ?? '';
        const fields = {
          stage: sprite?.dataset.stage,
          animation: sprite?.dataset.animation,
          still: !!sprite?.classList.contains('sprite-still'),
          scene: scene?.dataset.scene,
          layers: layers.map((layer) => layer.dataset.layer ?? ''),
          heading: document.querySelector('h1')?.textContent ?? '',
          name: image?.getAttribute('aria-label') ?? '',
          said: wanted.filter((words) => text.includes(words)),
          off: [...document.querySelectorAll('button')]
            .filter((key) => key.disabled || key.getAttribute('aria-disabled') === 'true')
            .map((key) => (key.getAttribute('aria-label') ?? key.textContent ?? '').trim())
            .filter((label) => keys.includes(label)),
          ids: {
            sprite: idOf(sprite),
            layers: layers.map(idOf),
            scene: idOf(scene),
            image: idOf(image),
            button: idOf(button),
          },
          focused: !!button && document.activeElement === button,
          order: parts.map((part) => {
            if (part.dataset.scene) return 'scene';
            if (part.dataset.layer) return part.dataset.layer;
            return part.classList.contains('pet-shadow') ? 'shadow' : 'sprite';
          }),
          hidden: parts.every((part) => !!part.closest('[aria-hidden="true"]')),
          counts: [
            screen?.querySelectorAll('[role="img"]').length ?? 0,
            screen?.querySelectorAll('[data-testid="pet-sprite"]').length ?? 0,
            screen?.querySelectorAll('[data-scene]').length ?? 0,
          ],
        };
        const moving = motionOf(sprite);
        const key = JSON.stringify([fields, moving.name, moving.iterations]);
        if (key === last) return;
        last = key;
        moments.push({
          at: performance.now(),
          ...fields,
          sprite: moving,
          layerMotion: layers.map(motionOf),
        });
      };
      look();
      new MutationObserver(look).observe(document.body, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      });
    },
    [texts, buttons] as const,
  );
  return async (): Promise<Segment[]> => {
    const moments = await page.evaluate(
      () => (window as unknown as { sceneSeen: Moment[] }).sceneSeen,
    );
    const segments: Segment[] = [];
    let last = '';
    for (const moment of moments) {
      const key = JSON.stringify([
        shape(moment),
        moment.ids.sprite,
        moment.sprite.name,
        moment.sprite.iterations,
        moment.heading,
      ]);
      if (key !== last) segments.push({ ...moment, names: [] });
      last = key;
      const { names } = segments.at(-1) as Segment;
      if (names.at(-1) !== moment.name) names.push(moment.name);
    }
    return segments;
  };
}

/** What a person can tell apart: a new sprite, or `sprite-still`, changes nothing that is still. */
export function asSeen(segments: readonly Segment[]): Segment[] {
  const images: Segment[] = [];
  for (const segment of segments) {
    const before = images.at(-1);
    if (before?.heading === segment.heading && plain(before) === plain(segment)) {
      before.names.push(...segment.names);
    } else images.push({ ...segment, names: [...segment.names] });
  }
  return images;
}

/** What holds at every moment: one image, one sprite, one background, in order and hidden. */
export function expectSound(segments: readonly Segment[]) {
  for (const segment of segments) {
    expect(segment.counts, shape(segment)).toEqual([1, 1, 1]);
    expect(segment.order, shape(segment)).toEqual(['scene', 'shadow', 'sprite', ...segment.layers]);
    expect(segment.hidden, `${shape(segment)} is hidden from a screen reader`).toBe(true);
  }
}

/** A step never lasts less than its time. Timers are never early; how late depends on the machine. */
export function expectTook(took: number, ms: number, what = 'the step') {
  expect(took, `${what} lasts ${ms} ms`).toBeGreaterThanOrEqual(ms - 20);
  expect(took, `${what} lasts ${ms} ms`).toBeLessThanOrEqual(ms + 500);
}

/** From that segment to the next one. */
export const lasted = (segments: readonly Segment[], at: number) =>
  (segments[at + 1]?.at ?? Number.NaN) - (segments[at]?.at ?? Number.NaN);

/** The `responseEnd` of the last request whose path ends so, in ms of the page. */
export const answeredAt = (page: Page, ending: string) =>
  page.evaluate(
    (end) =>
      (performance.getEntriesByType('resource') as PerformanceResourceTiming[])
        .filter(({ name }) => name.endsWith(end))
        .at(-1)?.responseEnd ?? Number.NaN,
    ending,
  );

/** When the page asked for that sheet for the first time, in ms of the page. */
export const askedAt = (page: Page, png: string) =>
  page.evaluate(
    (name) =>
      performance.getEntriesByType('resource').find((entry) => entry.name.includes(`/${name}?`))
        ?.startTime ?? Number.NaN,
    png,
  );

/** When that sheet had come whole for the first time, in ms of the page. */
export const loadedAt = (page: Page, png: string) =>
  page.evaluate(
    (name) =>
      (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).find((entry) =>
        entry.name.includes(`/${name}?`),
      )?.responseEnd ?? Number.NaN,
    png,
  );

export const answerOf = (page: Page, ending: string) =>
  page.waitForResponse((response) => new URL(response.url()).pathname.endsWith(ending));

/**
 * Holds the next request to that path. `server` lets it reach the server at once and keeps the
 * answer back, with `change` as it says. `release` gives it to the page, and does not fail if the page gave up on it.
 */
export async function holdOne(
  page: Page,
  path: string,
  { server = false, change }: { server?: boolean; change?: (body: object) => object } = {},
) {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  let arrived = () => {};
  const reached = new Promise<void>((resolve) => {
    arrived = resolve;
  });
  await page.route(
    `**${path}`,
    async (route) => {
      const response = server ? await route.fetch() : null;
      arrived();
      await released;
      const changed = response && change ? { json: change(await response.json()) } : {};
      await (response ? route.fulfill({ response, ...changed }) : route.continue()).catch(() => {});
    },
    { times: 1 },
  );
  return { release, reached };
}

/**
 * Comes back to the app and keeps the answers of the server to that refresh until `release`. What
 * is played is short: the news is ready before it starts, and comes in the middle for sure. Without
 * `me` only the list of Carogotchis can tell that the session is not what it was.
 */
export async function holdNews(page: Page, { me = true } = {}) {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  let ready = 0;
  // Coming back also asks who it is, and that closes Casa too.
  const paths = [`**${LIST}`, '**/api/me'];
  for (const path of paths) {
    await page.route(path, async (route) => {
      // The one in flight when the connection goes and comes has nobody waiting.
      if (path !== paths[0] && !me) return route.abort();
      const response = await route.fetch().catch(() => null);
      if (path === paths[0]) ready += 1;
      await released;
      await (response ? route.fulfill({ response }) : route.abort()).catch(() => {});
    });
  }
  await comeBackToTheApp(page);
  // One for each way of coming back: seen, with the focus, and with a connection.
  await expect.poll(() => ready).toBeGreaterThanOrEqual(3);
  return {
    release: () => {
      release();
      return Promise.all(
        paths.filter((path) => me || path === paths[0]).map((p) => page.unroute(p)),
      );
    },
  };
}

/** Nothing scrolls sideways, no text is cut or leaves its button, and each target has 48 px. */
export async function expectRoom(page: Page) {
  const wrong = await page.evaluate(() => {
    const found: string[] = [];
    const width = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > width) found.push('the page scrolls sideways');
    for (const target of document.querySelectorAll('button')) {
      // What is hidden behind the screen has no size: the visit, under the scene of a date.
      if (!target.checkVisibility()) continue;
      const box = target.getBoundingClientRect();
      const name = target.getAttribute('aria-label') ?? target.textContent;
      if (Math.min(box.width, box.height) < 48) {
        found.push(`«${name}» is ${box.width} × ${box.height}`);
      }
    }
    const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      const text = words.currentNode;
      const parent = text.parentElement;
      if (!text.nodeValue?.trim() || !parent || parent.closest('.visually-hidden, script'))
        continue;
      const range = document.createRange();
      range.selectNode(text);
      const box = range.getBoundingClientRect();
      if (!box.width) continue;
      const button = parent.closest('button')?.getBoundingClientRect();
      const [left, right] = [button?.left ?? 0, button?.right ?? width];
      if (box.left < left || box.right > right) found.push(`«${text.nodeValue}» goes out`);
      for (let at: Element | null = parent; at; at = at.parentElement) {
        const { overflowX } = getComputedStyle(at);
        const clips = overflowX === 'hidden' || overflowX === 'clip';
        if (clips && at.scrollWidth > at.clientWidth) found.push(`«${text.nodeValue}» is cut`);
      }
    }
    return found;
  });
  expect(wrong).toEqual([]);
}

/**
 * Each PNG of `/sprites/` that comes from the server from now on, by file name. A browser that
 * paints one again may look for it in its cache, or ask the dev server, which answers `no-cache`,
 * whether it has changed: neither brings a byte of it, so neither counts.
 */
export function pngDownloads(page: Page) {
  const sent: string[] = [];
  page.on('requestfinished', async (request) => {
    const { pathname } = new URL(request.url());
    if (!pathname.startsWith('/sprites/') || !pathname.endsWith('.png')) return;
    const { responseBodySize } = await request.sizes();
    if (responseBodySize > 0) sent.push(pathname.slice('/sprites/'.length));
  });
  return sent;
}

/** Where the keys and the meters are, to see that nothing of what is played moves them. */
export const placesOfControls = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('button, [role="meter"]')]
      .filter((element) => !element.closest('.pet-screen'))
      .map((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return [x, y + window.scrollY, width, height].map(Math.round).join(',');
      }),
  );
