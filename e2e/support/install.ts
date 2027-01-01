/**
 * Steps of the browser tests of story 9.1, and what stands for a phone. Screens:
 * `apps/api/test/CONTRACTS-9.1.md`, whose R468 says how each thing is found. Chromium offers to install
 * nothing here: each way in is invented. What starts with `as` or `opened` comes before the first `goto`.
 */
import { expect, type Locator, type Page } from '@playwright/test';
import { button } from './entry';
import { LABELS } from './labels';

/** As the web has them in `features/install/install-state.ts`. */
export const OPEN_DAYS = 'install.openDays';
export const CARD_SEEN = 'install.cardSeen';
/** A day on which no test runs: with one of these days in the storage, today is the second one. */
export const EARLIER_DAY = '2026-01-05';

/* ---------- Which browser it is ---------- */

/** Safari on an iPhone or an iPad or, with `installed`, the game opened from its icon there. */
export const asIos = (page: Page, { installed = false } = {}) =>
  page.addInitScript((standalone) => {
    Reflect.deleteProperty(window, 'onbeforeinstallprompt');
    Object.defineProperty(navigator, 'standalone', { value: standalone, configurable: true });
    Object.defineProperty(navigator, 'maxTouchPoints', { value: 5, configurable: true });
  }, installed);

/** Safari on a Mac: as the one before, without a touch screen. */
export async function asMacSafari(page: Page) {
  await asIos(page);
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'maxTouchPoints', { value: 0, configurable: true }),
  );
}

/** The game opened from its icon, on Android or on a computer. Any other question is answered as always. */
export const asInstalled = (page: Page) =>
  page.addInitScript(() => {
    const ask = window.matchMedia.bind(window);
    window.matchMedia = (query) =>
      ask(query.replaceAll(/\(\s*display-mode:\s*standalone\s*\)/g, '(min-width: 0px)'));
  });

/** What the browser keeps from other days. A reload does not write it again over what is there. */
export const openedOn = (page: Page, ...days: string[]) =>
  page.addInitScript(
    ([key, value]) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    },
    [OPEN_DAYS, JSON.stringify(days.length ? days : [EARLIER_DAY])] as const,
  );

/** The browser refuses its storage, to read and to write. */
export const asWithoutStorage = (page: Page) =>
  page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get: () => {
        throw new DOMException('refused', 'SecurityError');
      },
    }),
  );

/** A notch and the bar of the system, in CSS px. Only Chromium. */
export async function withNotch(page: Page, { top = 47, right = 0, bottom = 34, left = 0 } = {}) {
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { top, right, bottom, left },
  });
}

/* ---------- The offer of the browser ---------- */

interface Offer {
  prompts: number;
  answer: (outcome: 'accepted' | 'dismissed') => void;
}
type WithOffers = Window & { installOffers?: Offer[] };

export interface InstallOffer {
  /** The page has called `preventDefault()`. */
  readonly prevented: boolean;
  /** How many times the page has opened its dialog. */
  readonly prompts: () => Promise<number>;
  /** What the person says in the dialog. Nothing comes after it by itself: `tellInstalled` does. */
  readonly answer: (outcome: 'accepted' | 'dismissed') => Promise<void>;
}

/**
 * The browser offers to install the game, as Chromium does, on the page that is open. A reload forgets
 * it. With `fails`, its dialog does not open. An offer throws if its dialog is opened twice, as there.
 */
export async function offerInstall(page: Page, { fails = false } = {}): Promise<InstallOffer> {
  const { index, prevented } = await page.evaluate((isBroken) => {
    const scope = window as WithOffers;
    scope.installOffers ??= [];
    let answer: Offer['answer'] = () => {};
    const userChoice = new Promise<{ outcome: string; platform: string }>((resolve) => {
      answer = (outcome) => resolve({ outcome, platform: 'web' });
    });
    const offer: Offer = { prompts: 0, answer };
    const prompt = async () => {
      offer.prompts += 1;
      if (isBroken || offer.prompts > 1) throw new DOMException('no dialog', 'InvalidStateError');
      return userChoice;
    };
    const event = new Event('beforeinstallprompt', { cancelable: true });
    Object.assign(event, { platforms: ['web'], prompt, userChoice });
    window.dispatchEvent(event);
    return { index: scope.installOffers.push(offer) - 1, prevented: event.defaultPrevented };
  }, fails);
  return {
    prevented,
    prompts: () =>
      page.evaluate((at) => (window as WithOffers).installOffers?.[at]?.prompts ?? 0, index),
    answer: (outcome) =>
      page.evaluate(([at, said]) => (window as WithOffers).installOffers?.[at]?.answer(said), [
        index,
        outcome,
      ] as const),
  };
}

/** The browser says that the game has just been installed. */
export const tellInstalled = (page: Page) =>
  page.evaluate(() => {
    window.dispatchEvent(new Event('appinstalled'));
  });

/* ---------- «Yo» ---------- */

/** The words of the row: beside «Instalar», or of the button that opens the steps. */
export const installWords = (page: Page) => page.getByText(LABELS.onHomeScreen, { exact: true });
export const installKey = (page: Page) => button(page, LABELS.install);
export const stepsKey = (page: Page) => button(page, LABELS.onHomeScreen);

/** Neither the row nor anything of it. */
export async function expectNoRow(page: Page) {
  await expect(installWords(page)).toHaveCount(0);
  await expect(installKey(page)).toHaveCount(0);
}

/* ---------- The steps of iOS ---------- */

export const installSheet = (page: Page) =>
  page.getByRole('dialog', { name: LABELS.installSheet, exact: true });
export const understoodKey = (page: Page) => button(installSheet(page), LABELS.understood);
export const stepRows = (page: Page) => installSheet(page).getByRole('listitem');
export const stepWords = (row: Locator) => row.locator('[data-install-step]');

/* ---------- The card of Casa ---------- */

export const installCard = (page: Page) =>
  page.getByRole('region', { name: LABELS.installCard, exact: true });
export const seeHowKey = (page: Page) => button(installCard(page), LABELS.seeHow);
export const notNowKey = (page: Page) => button(installCard(page), LABELS.notNow);

/** How much of the card can be seen, from 0 to 1: under the band and over the bar of the tabs (R461). */
export const cardInView = (page: Page) =>
  installCard(page).evaluate((card) => {
    const { top, bottom } = card.getBoundingClientRect();
    const band = document.querySelector('.band')?.getBoundingClientRect().bottom ?? 0;
    const bar = document.querySelector('nav')?.getBoundingClientRect().top ?? window.innerHeight;
    const shown = Math.min(bottom, bar, window.innerHeight) - Math.max(top, band, 0);
    return Math.max(0, shown) / (bottom - top);
  });

/** Scrolls to the end of Casa, where the whole card is over the bar. */
export async function scrollToCard(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(() => cardInView(page)).toBeGreaterThan(0.95);
}

/* ---------- What is kept, and waiting ---------- */

/** What the browser has of it, as it is written. */
export const installKept = (page: Page) =>
  page.evaluate(
    ([days, seen]) => ({
      openDays: localStorage.getItem(days),
      cardSeen: localStorage.getItem(seen),
    }),
    [OPEN_DAYS, CARD_SEEN] as const,
  );

/** The date of today where the page is. */
export const todayOf = (page: Page) =>
  page.evaluate(() => {
    const now = new Date();
    const two = (number: number) => String(number).padStart(2, '0');
    return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  });

/** Until the sheet, or what was under it or under the card, takes a touch (R452, R455, R460). */
export const touchReady = (page: Page) => page.waitForTimeout(500);
