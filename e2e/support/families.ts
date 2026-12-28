/** Steps and checks of the browser tests of slice A of story 1.2. */
import { expect, type Locator, type Page } from '@playwright/test';
import { button, chooseTwice, codeField, heading, profile, redeemCode, typePin } from './entry';
import { LABELS } from './labels';

/** The Family that these tests create and remove, with its invented code. */
export const FAMILY = { name: 'Olivo Tres', code: '3333TRES33' };

export const nameField = (page: Page) =>
  page.getByRole('textbox', { name: LABELS.yourName, exact: true });
export const meButton = (page: Page) => button(page, LABELS.me);
export const headingOne = (page: Page, name: string) =>
  page.getByRole('heading', { level: 1, name, exact: true });

/** ASSUMED: the chooser is a group or radio group, and its choices are radios or buttons. */
export function avatarOptions(page: Page, label: string): Locator {
  const group = page
    .getByRole('radiogroup', { name: label })
    .or(page.getByRole('group', { name: label }));
  return group.getByRole('radio').or(group.getByRole('button'));
}

/** With the keyboard, so that a radio drawn by its label works too. */
export async function pickAvatar(page: Page, label: string, index: number) {
  await avatarOptions(page, label).nth(index).focus();
  await page.keyboard.press('Space');
}

export const isChosen = (option: Locator) =>
  option.evaluate(
    (element) =>
      (element as HTMLInputElement).checked === true ||
      element.getAttribute('aria-checked') === 'true' ||
      element.getAttribute('aria-pressed') === 'true',
  );

/**
 * A message of a screen: its whole text, after the icon that DESIGN.md asks of every notice
 * («El color nunca es la única señal»), which is hidden from assistive technology.
 */
export const notice = (page: Page | Locator, text: string) =>
  page.getByText(new RegExp(`^(?:[✕!✓] )?${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));

/** What a control looks like with everything in its label, leaving every colour out. */
export const shapeOf = (control: Locator) =>
  control.evaluate((element) => {
    (document.activeElement as HTMLElement | null)?.blur();
    const label = element.closest('label');
    const parts = [element, label, ...(label?.querySelectorAll('*') ?? [])];
    parts.push(element.nextElementSibling);
    return parts
      .filter((part): part is Element => !!part)
      .map((part) => {
        const style = getComputedStyle(part);
        const pseudo = ['::before', '::after'].map((name) => {
          const drawn = getComputedStyle(part, name);
          return [drawn.content, drawn.width, drawn.transform, drawn.borderTopWidth].join(' ');
        });
        return [
          style.display,
          style.borderTopStyle,
          style.borderTopWidth,
          style.outlineStyle,
          style.outlineStyle === 'none' ? '' : style.outlineWidth,
          style.boxShadow.replace(/rgba?\([^)]*\)/g, ''),
          style.transform,
          style.textDecorationLine,
          part.textContent,
          ...pseudo,
        ].join('|');
      })
      .join('#');
  });

/** From a first visit to «Elegir perfil» of the Family of these tests. */
export async function reachProfiles(page: Page) {
  await page.goto('/');
  await expect(codeField(page)).toBeVisible();
  await redeemCode(page, FAMILY.code);
  await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
}

export async function reachNewProfile(page: Page) {
  await reachProfiles(page);
  await button(page, LABELS.newProfile).click();
  await expect(headingOne(page, LABELS.newProfileTitle)).toBeVisible();
}

/** Fills «Soy nuevo» with the third avatar and goes on. */
export async function writeNewProfile(page: Page, name: string) {
  await nameField(page).fill(name);
  await pickAvatar(page, LABELS.chooseAvatar, 2);
  await button(page, LABELS.goOn).click();
}

/** Creates a profile from «Elegir perfil» and ends on Casa. */
export async function join(page: Page, name: string, pin: string) {
  await button(page, LABELS.newProfile).click();
  await writeNewProfile(page, name);
  await chooseTwice(page, pin);
  await expect(heading(page, LABELS.home)).toBeVisible();
}

export async function enter(page: Page, name: string, pin: string) {
  await profile(page, name).click();
  await typePin(page, pin);
  await expect(heading(page, LABELS.home)).toBeVisible();
}

export async function openMe(page: Page) {
  await meButton(page).click();
  await expect(headingOne(page, LABELS.me)).toBeVisible();
}

/** Who the browser is signed in as, as the API says it. */
export const whoAmI = (page: Page) =>
  page.evaluate(async () => {
    const response = await fetch('/api/me', { headers: { 'x-refresh': 'auto' } });
    return (await response.json()) as { displayName: string; avatarId: string; role: string };
  });

/** DESIGN.md, Typography: headings and names are in the display font, without ligatures. */
export async function expectDisplayFont(text: Locator) {
  await expect(text).toHaveCSS('font-family', /^"Caromagotchi Digits", "Jersey 20"/);
  await expect(text).toHaveCSS('font-variant-ligatures', 'none');
  await expect(text).toHaveCSS('font-weight', '400');
}

/** The whole text is on the page: it goes to more lines and is never cut. */
export async function expectUncut(text: Locator) {
  await expect(text).toBeVisible();
  const found = await text.evaluate((element) => {
    const cut: string[] = [];
    for (let at: Element | null = element; at; at = at.parentElement) {
      const style = getComputedStyle(at);
      if (style.textOverflow === 'ellipsis') cut.push(`ellipsis on ${at.tagName}`);
      const clips = style.overflowX === 'hidden' || style.overflowX === 'clip';
      if (clips && at.scrollWidth > at.clientWidth) cut.push(`${at.tagName} clips its width`);
    }
    const { left, right } = element.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    if (left < 0 || right > width) cut.push(`from ${left} to ${right} in ${width}`);
    if (document.documentElement.scrollWidth > width) cut.push('the page scrolls sideways');
    return cut;
  });
  expect(found).toEqual([]);
}

/** Nothing inside is wider than it, so it neither cuts nor scrolls sideways. */
export async function expectFitsInside(box: Locator) {
  await expect(box).toBeVisible();
  const spare = await box.evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(spare, 'wider than its box').toBeLessThanOrEqual(0);
}

export const scrollTop = (page: Page) => page.evaluate(() => window.scrollY);

/** How much wider than its window the page is, at the width that the test chose. */
export const sidewaysScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

export const scrollDown = (page: Page) =>
  page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

/** No word of the text is broken over two lines. */
export async function expectWholeWords(text: Locator) {
  await expect(text).toBeVisible();
  const lines = await text.evaluate((element) => {
    const node = document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode() as Text;
    return [...node.data.matchAll(/\S+/g)].map(({ 0: word, index }) => {
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + word.length);
      return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
    });
  });
  expect(lines, 'lines that each word takes').toEqual(lines.map(() => 1));
}

/** The person who uses a keyboard or a screen reader is not left at the start of the document. */
export const expectFocusSomewhere = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(() => !!document.activeElement && document.activeElement !== document.body),
    )
    .toBe(true);

/** The focus is on something that says `text`, inside the window and with its ring. */
export const expectFocusOn = (page: Page, text: string) =>
  expect
    .poll(() =>
      page.evaluate((expected) => {
        const element = document.activeElement;
        if (!element || element === document.body) return 'the start of the document';
        const { width, height, top, bottom } = element.getBoundingClientRect();
        if (!element.textContent?.includes(expected)) return `«${element.textContent}»`;
        if (width === 0 || height === 0) return 'something of no size';
        if (top < 0 || bottom > window.innerHeight) return 'something out of sight';
        const { outlineStyle, outlineWidth } = getComputedStyle(element);
        if (outlineStyle === 'none' || outlineWidth === '0px') return 'something without a ring';
        return element.matches('main') ? 'the whole screen' : 'there';
      }, text),
    )
    .toBe('there');

/** E01-REQ-104: nothing runs, and nothing has a transition. */
export async function expectStill(page: Page) {
  const moving = () =>
    page.evaluate(() => {
      const found: string[] = [];
      for (const animation of document.getAnimations()) {
        if (animation.playState === 'running') found.push('a running animation');
      }
      for (const element of document.querySelectorAll('*')) {
        for (const pseudo of [null, '::before', '::after']) {
          const style = getComputedStyle(element, pseudo);
          if (style.transitionDuration.split(',').some((time) => Number.parseFloat(time) > 0.001)) {
            found.push(`a transition on ${element.tagName} ${pseudo ?? ''}`);
          }
        }
      }
      return found;
    });
  expect(await moving()).toEqual([]);
}
