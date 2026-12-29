/** Steps and checks of the browser tests of story 1.4. */
import { expect, type Locator, type Page } from '@playwright/test';
import { DIGITS, key, typePin } from './entry';
import { LABELS } from './labels';

/** The live region of the screen, where the messages about a PIN or a code go. */
export const message = (page: Page, text: string | RegExp) =>
  page.getByRole('status').filter({ hasText: text });

/** Types a PIN and returns once the page has its answer. */
export async function attemptPin(page: Page, pin: string) {
  const answered = page.waitForResponse('**/api/session/login');
  await typePin(page, pin);
  await answered;
}

const padKeys = (page: Page) => [...DIGITS, LABELS.erase].map((name) => key(page, name));

export async function expectPadEnabled(page: Page) {
  for (const button of padKeys(page)) {
    await expect(button).not.toHaveAttribute('aria-disabled', 'true');
  }
}

/** Disabled for assistive technology, and visibly so by more than its colour. */
export async function expectPadDisabled(page: Page) {
  for (const button of padKeys(page)) {
    await expect(button).toHaveAttribute('aria-disabled', 'true');
  }
  // DESIGN.md, «Deshabilitado»: no shadow, `mist` and a dashed border.
  await expect(key(page, '1')).toHaveCSS('border-top-style', 'dashed');
}

/** The focus is on a key of the pad, or on a part of the screen that holds the whole pad. */
export async function expectFocusInPad(page: Page) {
  const names = [...DIGITS, LABELS.erase];
  await expect
    .poll(
      async () => {
        for (const name of names) {
          if (await key(page, name).evaluate((e) => e === document.activeElement)) return true;
        }
        const one = await key(page, '1').elementHandle();
        const zero = await key(page, '0').elementHandle();
        return page.evaluate(
          ([first, last]) => {
            const active = document.activeElement;
            if (!active || active === document.body || !first || !last) return false;
            return active.contains(first) && active.contains(last) && !active.querySelector('h1');
          },
          [one, zero],
        );
      },
      { message: 'the focus stays inside the pad' },
    )
    .toBe(true);
}

/** DESIGN.md, Typography: every figure on screen is in Atkinson Hyperlegible bold. */
export const expectLegibleFigures = (page: Page) => expectFigures(page, false);

/**
 * The same, also inside a name or a title, whose font stack begins with the face that gives the
 * display font its figures.
 */
export const expectNumericFigures = (page: Page) => expectFigures(page, true);

async function expectFigures(page: Page, inDisplayFont: boolean) {
  const wrong = await page.evaluate((displayFontToo) => {
    const found: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const element = node.parentElement;
      const text = node.textContent ?? '';
      if (!element || !/\d/.test(text)) continue;
      const { width, height } = element.getBoundingClientRect();
      // Text for screen readers only is at most one pixel.
      if (width <= 1 || height <= 1) continue;
      const { fontFamily, fontWeight, visibility } = getComputedStyle(element);
      if (visibility === 'hidden') continue;
      if (displayFontToo && /^["']?Caromagotchi Digits/.test(fontFamily)) continue;
      if (!/^["']?Atkinson Hyperlegible/.test(fontFamily) || Number(fontWeight) < 700) {
        found.push(`«${text.trim()}» in ${fontFamily} ${fontWeight}`);
      }
    }
    return found;
  }, inDisplayFont);
  expect(wrong).toEqual([]);
}

export async function expectNoSidewaysScroll(page: Page) {
  const before = page.viewportSize();
  await page.setViewportSize({ width: 360, height: 740 });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, 'horizontal scroll at 360 px').toBeLessThanOrEqual(0);
  if (before) await page.setViewportSize(before);
}

/** What holds in every state of the PIN pad. */
export async function expectPadState(page: Page) {
  await expectFocusInPad(page);
  await expectLegibleFigures(page);
  await expectNoSidewaysScroll(page);
}

/** The icon of a state, as a character of the message or as a picture inside it. */
export async function expectIcon(page: Page, text: string, glyph: string) {
  const region = message(page, text);
  await expect
    .poll(
      () =>
        region.evaluate(
          (element, icon) =>
            (element.textContent ?? '').replace(/¡[^!]*!/g, '').includes(icon) ||
            !!element.querySelector('svg, img'),
          glyph,
        ),
      { message: `the icon ${glyph} beside «${text}»` },
    )
    .toBe(true);
}

/** The message, whole and without scrolling: what the person has in front of them. */
export const expectInView = (page: Page, text: string | RegExp) =>
  expectInSight(message(page, text));

/** Inside the window, and with nothing over it: neither the offline band nor the PIN pad. */
export async function expectInSight(target: Locator) {
  await expect(target).toBeInViewport({ ratio: 1 });
  const hidden = () =>
    target.evaluate((element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      const over: string[] = [];
      // Clear of the rounded corners.
      for (const y of [top + 4, (top + bottom) / 2, bottom - 4]) {
        for (const x of [left + 4, (left + right) / 2, right - 4]) {
          const found = document.elementFromPoint(x, y);
          if (!element.contains(found)) over.push(`${found?.className} at ${x}, ${y}`);
        }
      }
      return over;
    });
  await expect.poll(hidden, { message: 'nothing lies over it' }).toEqual([]);
}

/** The label of a key does not touch its border. */
export async function expectLabelInsideKey(page: Page, name: string) {
  const { room, size } = await key(page, name).evaluate((button) => {
    const range = document.createRange();
    range.selectNodeContents(button);
    const label = range.getBoundingClientRect();
    const box = button.getBoundingClientRect();
    const style = getComputedStyle(button);
    const border = Number.parseFloat(style.borderLeftWidth);
    return {
      room: Math.min(label.left - box.left, box.right - label.right) - border,
      size: Number.parseFloat(style.fontSize),
    };
  });
  expect(room, `room between «${name}» and the border of its key`).toBeGreaterThanOrEqual(2);
  // DESIGN.md, Typography: «Mínimo 14 px».
  expect(size).toBeGreaterThanOrEqual(14);
}

/** The server deals with the request and the page never learns the answer. */
export const loseAnswers = (page: Page, path: string) =>
  page.route(`**${path}`, async (route) => {
    await route.fetch();
    await route.abort();
  });

/** A login answer that the page receives without the server having seen the attempt. */
export const answerPinLocked = (page: Page, retryAfterSeconds: number) =>
  page.route('**/api/session/login', (route) =>
    route.fulfill(pinLocked({ reason: 'wait', retryAfterSeconds })),
  );

export const pinLocked = (details: object) => ({
  status: 423,
  json: { error: { code: 'pin_locked', requestId: 'invented', details } },
});

export const RATE_LIMITED = {
  status: 429,
  json: {
    error: { code: 'rate_limited', requestId: 'invented', details: { retryAfterSeconds: 60 } },
  },
};

/** An answer of the edge in front of the Worker: no error envelope. */
export const fromTheEdge = (status: 403 | 429) => ({
  status,
  contentType: 'text/html',
  body: '<!doctype html><title>Blocked</title><p>Too many requests</p>',
});

/**
 * ASSUMED. Casa has nothing to tap that calls the API, and no document says when
 * an open screen notices that its session expired. These are the moments at which a web page can
 * look again: it becomes visible, it gets the focus, the connection comes back.
 */
export async function comeBackToTheApp(page: Page) {
  const visibility = (state: 'hidden' | 'visible') =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value });
      Object.defineProperty(document, 'hidden', {
        configurable: true,
        get: () => value === 'hidden',
      });
      document.dispatchEvent(new Event('visibilitychange'));
    }, state);
  await visibility('hidden');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await visibility('visible');
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.context().setOffline(true);
  await page.context().setOffline(false);
}

/** Console errors, except the failed answers that the step in course expects. */
export function watchAnswers(page: Page) {
  const errors: string[] = [];
  let expected: readonly string[] = [];
  page.on('console', (entry) => {
    if (entry.type() !== 'error') return;
    const { url } = entry.location();
    const status = /^Failed to load resource: .*status of (\d{3})\b/.exec(entry.text())?.[1];
    if (status && expected.includes(`${status} ${new URL(url).pathname}`)) return;
    errors.push(`${entry.text()} ${url}`);
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return {
    errors,
    /** Each as «status path». Replaces the previous list. */
    expect: (...answers: string[]) => {
      expected = answers;
    },
  };
}

/** Both reads of a visit without a session and without a pass. */
export const NOBODY_YET = ['401 /api/me', '401 /api/profiles'];

/** What Casa reads when the person comes back to it, once its session is over («Refresco»). */
export const CASA_CLOSED = ['401 /api/me', '401 /api/carogotchis', '401 /api/items'];
