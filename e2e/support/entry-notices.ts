/** Checks of the browser tests of story 1.7. */
import { expect, type Locator, type Page } from '@playwright/test';
import { LABELS } from './labels';

/** The band at the top that says there is no connection. */
export const offlineBand = (page: Page) =>
  page.getByRole('status').filter({ hasText: LABELS.offline });

/**
 * E01-REQ-159: the band holds its text and an icon. The icon is provisional art: it is an `svg`
 * hidden from assistive technology, because the text already says it (CONTRACTS-1.7.md).
 */
export async function expectOfflineBand(page: Page) {
  const band = offlineBand(page);
  await expect(band).toBeVisible();
  const icon = band.locator('svg');
  await expect(icon).toHaveCount(1);
  await expect(icon).toBeVisible();
  await expect(icon).toHaveAttribute('aria-hidden', 'true');
  // DESIGN.md: icons are 16×16, shown at twice their size.
  await expect(icon).toHaveAttribute('viewBox', '0 0 16 16');
  expect(await icon.boundingBox()).toMatchObject({ width: 32, height: 32 });
}

/** DESIGN.md, «Deshabilitado»: no shadow, `mist` and a dashed border; and said to assistive tech. */
export async function expectDisabledStyle(control: Locator) {
  await expect(control).toHaveAttribute('aria-disabled', 'true');
  await expect(control).toHaveCSS('border-top-style', 'dashed');
  await expect(control).toHaveCSS('background-color', 'rgb(201, 189, 184)');
  await expect(control).toHaveCSS('box-shadow', 'none');
}

/**
 * E01-REQ-160: nothing on the screen is see-through or filtered, and nothing lies over the
 * headings, the fields or the buttons.
 */
export async function expectNothingDimmed(page: Page) {
  const found = await page.evaluate(() => {
    const dimmed: string[] = [];
    const name = (e: Element) => `${e.tagName} ${e.getAttribute('class') ?? ''}`.trim();
    const elements = [document.documentElement, ...document.body.querySelectorAll('*')];
    elements.push(document.body);
    for (const element of elements) {
      const { width, height } = element.getBoundingClientRect();
      if (width <= 1 || height <= 1) continue;
      const style = getComputedStyle(element);
      if (style.visibility === 'hidden') continue;
      if (Number(style.opacity) < 1) dimmed.push(`${name(element)}: opacity ${style.opacity}`);
      if (style.filter !== 'none') dimmed.push(`${name(element)}: filter ${style.filter}`);
      if (style.backdropFilter !== 'none') dimmed.push(`${name(element)}: backdrop filter`);
    }
    for (const target of document.querySelectorAll('h1, button, input')) {
      const box = target.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      if (box.width <= 1 || y < 0 || y > window.innerHeight) continue;
      const top = document.elementFromPoint(x, y);
      if (top && top !== target && !target.contains(top) && !top.contains(target)) {
        dimmed.push(`${name(target)} is covered by ${name(top)}`);
      }
    }
    return dimmed;
  });
  expect(found).toEqual([]);
}

/** Whole above the other: the line goes over the pad (E01-REQ-155). */
export async function expectAbove(upper: Locator, lower: Locator) {
  const [a, b] = [await upper.boundingBox(), await lower.boundingBox()];
  if (!a || !b) throw new Error('one of the two is not on screen');
  expect(a.y + a.height).toBeLessThanOrEqual(b.y);
}
