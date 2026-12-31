/** Steps of the browser tests of story 2.6. Screens: `apps/api/test/CONTRACTS-2.6.md`. */
import { expect, type Locator, type Page, type Route } from '@playwright/test';
import { metricsResponseSchema } from '../../packages/contracts/src/metrics';
import type { Credentials } from './clan';
import { openClan } from './clan-admin';
import { button, chooseTwice, home, reachPinPad, typePin } from './entry';
import { headingOne } from './families';
import { LABELS } from './labels';

/** The Family that these tests create and remove, with its invented code and Member. */
export const FAMILY = { name: 'Olivo Catorce', code: '1414CATR14' };
export const KID = 'Noa Catorce';
export const PIN = '4071';

export const PATH = '**/api/admin/metrics*';

export const weekHeading = (page: Page, week: number) =>
  page.getByRole('heading', { level: 2, name: LABELS.week(week), exact: true });
export const progressHeading = (page: Page) => headingOne(page, LABELS.clanProgress);
export const previousWeek = (page: Page) => button(page, LABELS.previousWeek);
export const nextWeek = (page: Page) => button(page, LABELS.nextWeek);
export const progressButton = (page: Page) => button(page, LABELS.clanProgress);
export const text = (page: Page, value: string) => page.getByText(value, { exact: true });

/** The clan admin, signed in with `PIN`, on Clan (administración). */
export async function atClan(page: Page, credentials: Credentials, clanName: string) {
  await reachPinPad(page, credentials);
  await typePin(page, credentials.temporaryPin);
  await chooseTwice(page, PIN);
  await expect(home(page)).toBeVisible();
  await openClan(page, clanName);
}

export async function openProgress(page: Page) {
  await progressButton(page).click();
  await expect(progressHeading(page)).toBeVisible();
}

export interface Figures {
  readonly families?: [active: number, all: number];
  readonly members?: [constant: number, all: number];
  readonly singleAlarm?: boolean;
  readonly sickAlarm?: boolean;
}

/** The figures of an invented week, different in each one so that a change shows. */
export const figuresOf = (week: number) => ({
  families: [week, week + 1] as [number, number],
  members: [10 + week, 30] as [number, number],
});

/** An invented closed week that passes the contract. Its days are of no week of the game. */
export function inventedWeek(week: number, latestClosedWeek: number, figures: Figures = {}) {
  const { families, members } = { ...figuresOf(week), ...figures };
  return metricsResponseSchema.parse({
    week,
    latestClosedWeek,
    firstDay: '2001-01-01',
    lastDay: '2001-01-07',
    okr1: { activeFamilies: families[0], families: families[1] },
    okr2: { constantMembers: members[0], members: members[1] },
    counters: {
      okr1SingleMemberFamilies: {
        count: figures.singleAlarm ? families[0] : 0,
        activeFamilies: families[0],
        alarm: figures.singleAlarm ?? false,
      },
      okr2LongSick: {
        count: figures.sickAlarm ? 3 : 0,
        carogotchis: 10,
        alarm: figures.sickAlarm ?? false,
      },
      okr3TopMember: { topCount: 0, total: 0, alarm: false },
      okr4TopFamilyPair: { topCount: 0, total: 0, alarm: false },
    },
    okr3: { crossFamilyInteractions: 0, members: members[1] },
    okr4: { friendshipEggsHatched: 0 },
  });
}

export const NO_WEEK = metricsResponseSchema.parse({ week: null, latestClosedWeek: null });

export const ok = (json: unknown) => ({ status: 200, json });
export const refusal = (status: number, code: string) => ({
  status,
  json: { error: { code, requestId: 'invented' } },
});

type Handler = (week: number | null, route: Route) => Promise<void>;

/**
 * Answers every read of the figures with `handle`. `asked` has the query of each one, such as
 * `?week=2`, and `''` without a week.
 */
export async function serveMetrics(page: Page, handle: Handler) {
  const asked: string[] = [];
  await page.route(PATH, async (route) => {
    const url = new URL(route.request().url());
    asked.push(url.search);
    const week = url.searchParams.get('week');
    await handle(week === null ? null : Number(week), route);
  });
  return asked;
}

/** A server with that many closed weeks, each with its figures. */
export const serveWeeks = (page: Page, latest: number, figures: Figures = {}) =>
  serveMetrics(page, (week, route) =>
    route.fulfill(ok(inventedWeek(week ?? latest, latest, figures))),
  );

/** Holds an answer until `release` is called. */
export function gate() {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { released, release };
}

/** The week in sight is that one, with its figures. */
export async function expectWeek(page: Page, week: number) {
  const { families, members } = figuresOf(week);
  await expect(weekHeading(page, week)).toBeVisible();
  await expect(text(page, LABELS.activeFamilies(...families))).toBeVisible();
  await expect(text(page, LABELS.constantMembers(...members))).toBeVisible();
}

/** What a read of the real server gives to the page that asks, without renewing its session. */
export const readFromPage = (page: Page) =>
  page.evaluate(async () => {
    const response = await fetch('/api/admin/metrics', { headers: { 'x-refresh': 'auto' } });
    return { status: response.status, body: (await response.json()) as unknown };
  });

/** The card around a text: the closest ancestor that has a border. */
export const cardOf = (target: Locator) =>
  target.evaluate((element) => {
    let card: Element | null = element;
    while (card && Number.parseFloat(getComputedStyle(card).borderTopWidth) === 0) {
      card = card.parentElement;
    }
    if (!card) return null;
    const cards = [...document.querySelectorAll('*')];
    return {
      index: cards.indexOf(card),
      text: card.textContent ?? '',
      picture: !!card.querySelector('svg, img'),
      background: getComputedStyle(card).backgroundColor,
    };
  });

export async function top(target: Locator): Promise<number> {
  const box = await target.boundingBox();
  if (!box) throw new Error('not on screen');
  return box.y;
}

/** On one line, whatever the width. */
export const lines = (target: Locator) =>
  target.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return new Set([...range.getClientRects()].map(({ top: y }) => Math.round(y))).size;
  });
