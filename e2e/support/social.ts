/**
 * Steps of the browser tests of E06. Screens: `apps/api/test/CONTRACTS-6.1.md` to `CONTRACTS-6.3.md`.
 */
import { expect, type Locator, type Page, type Route } from '@playwright/test';
import { back, home, LIST } from './adoption';
import { clanTab, ITEMS_PATH } from './backpack';
import { MIDDLE } from './care';
import { reading, taken } from './carodex';
import { localRow, localSql, type PetSeed } from './database';
import { button, profile, redeemCode, typePin } from './entry';
import { headingOne } from './families';
import { INVENTED_CLAN_NAME } from './invented-names';
import { LABELS } from './labels';

/** The Families that these tests create and remove, with their invented codes and Members. */
export const FAMILY = { name: 'Olivo Veinticinco', code: '2525HMES25' };
export const OTHER_FAMILY = { name: 'Olivo Veintiséis', code: '2626HMES26' };
/** They visit. */
export const NOA = 'Noa 25';
export const GIL = 'Gil 25';
/** Of the other Family. They are visited. */
export const IRIS = 'Iris 26';
export const PIN = '4071';

export const CLAN = '/api/clan';
export const PAGE = /\/api\/carogotchis\/[0-9a-f-]{36}$/;
export const VISIT = '/api/carogotchis/*/visit';
export const HELP = '/api/carogotchis/*/help';
export const GIFT = '/api/carogotchis/*/gift';
export const EMOTE = '/api/carogotchis/*/emote';

/* ---------- Who they have ---------- */

/** One stat empty, for as long as that has been so. */
const NEGLECTED = { ...MIDDLE, food: 0 };
export const sick = (name: string, seed: PetSeed = {}): PetSeed => ({
  name,
  stats: NEGLECTED,
  wellbeing: 'sick',
  ...seed,
});
export const sad = (name: string, seed: PetSeed = {}): PetSeed => ({
  name,
  stats: NEGLECTED,
  wellbeing: 'sad',
  ...seed,
});
/** An adult whose energy is low, so that it goes on sleeping. */
export const asleep = (name: string, seed: PetSeed = {}): PetSeed => ({
  name,
  stage: 'adult',
  stats: { ...MIDDLE, energy: 2000 },
  asleep: true,
  ...seed,
});
export const well = (name: string, seed: PetSeed = {}): PetSeed => ({
  name,
  stats: MIDDLE,
  ...seed,
});

const idOf = (member: string) => `(SELECT id FROM members WHERE display_name = '${member}')`;

export const petIdNamed = (name: string) =>
  String(localRow(`SELECT id FROM carogotchis WHERE name = '${name}'`)?.id);

/** As if its owner had cared for it from another device. */
export const changeNamed = (name: string, assignments: string) =>
  localSql(`UPDATE carogotchis SET ${assignments}, version = version + 1 WHERE name = '${name}'`);

/** As if another device had sent it to rest. */
export const sendAway = (name: string) =>
  changeNamed(
    name,
    `stage = 'adult', evolved_at = ${Date.now()}, resting = 1, rested_at = ${Date.now()}`,
  );

/** What the server has written down of the visits of that Member. */
export const visitsWritten = (member: string) => {
  const count = (query: string) => Number(localRow(query)?.n);
  return {
    rows: count(`SELECT COUNT(*) AS n FROM visits WHERE visitor_member_id = ${idOf(member)}`),
    facts: count(
      `SELECT COUNT(*) AS n FROM activity WHERE type = 'visit.made' AND actor_member_id = ${idOf(member)}`,
    ),
  };
};

/* ---------- Entering ---------- */

/**
 * From a first visit to Casa of that Member, with its two reads answered: what a test changes in the
 * database after it does not reach them.
 */
export async function enter(page: Page, name = NOA, code = FAMILY.code) {
  await page.goto('/');
  await redeemCode(page, code);
  await profile(page, name).click();
  const reads = Promise.all([taken(page, LIST), taken(page, ITEMS_PATH)]);
  // If the PIN is refused, what fails is the wait for Casa and not this one.
  reads.catch(() => {});
  await typePin(page, PIN);
  await expect(home(page)).toBeVisible();
  await reads;
  // Casa says nothing in its first 100 ms, so that a live region announces it.
  await page.waitForTimeout(150);
}

/* ---------- Clan ---------- */

/** Its title is the name of the Clan. */
export const clanTitle = (page: Page) => headingOne(page, INVENTED_CLAN_NAME);
export const clanMain = (page: Page) =>
  page.getByRole('main', { name: INVENTED_CLAN_NAME, exact: true });

export const strip = (page: Page) => page.getByRole('list', { name: LABELS.needHelp, exact: true });
export const cards = (page: Page) => strip(page).getByRole('button');
type Need = Parameters<typeof LABELS.needHelpCard>[2];
export const card = (page: Page, name: string, owner = IRIS, state: Need = 'está malito') =>
  button(strip(page), LABELS.needHelpCard(name, owner, state));

export const families = (page: Page) =>
  page.getByRole('list', { name: LABELS.families, exact: true });
/** A Family, a Member or a Carogotchi of the lists: each one is a button with its name. */
export const listed = (page: Page, name: string) => button(families(page), name);
/** What is under the button of a Family, and that of no other. */
export const insideFamily = (page: Page, name: string) =>
  families(page)
    .getByRole('listitem')
    .filter({ has: button(page, name) })
    .first();

export const petNamed = (
  name: string,
  state: Parameters<typeof LABELS.petAlt>[2] = 'está bien',
  stage: 'cría' | 'adulto' = 'cría',
) => LABELS.petAlt(name, stage, state);

export const expectOpen = (one: Locator, open = true) =>
  expect(one).toHaveAttribute('aria-expanded', String(open));

export async function unfold(page: Page, ...names: string[]) {
  for (const name of names) {
    await listed(page, name).click();
    await expectOpen(listed(page, name));
  }
}

/** Touches the tab and waits for the Clan with what it reads. */
export async function openClan(page: Page) {
  await reading(page, CLAN, () => clanTab(page).click());
  await expect(clanTitle(page)).toBeVisible();
  await expect(families(page)).toBeVisible();
}

export async function atClan(page: Page, name = NOA, code = FAMILY.code) {
  await enter(page, name, code);
  await openClan(page);
}

/* ---------- Visita ---------- */

export const visitMain = (page: Page, name: string) =>
  page.getByRole('main', { name, exact: true });
export { back };

/** The next answer to that `GET` of one Carogotchi, once the page has taken it in. */
export async function pageTaken(page: Page) {
  const response = await page.waitForResponse(
    (answer) => answer.request().method() === 'GET' && PAGE.test(new URL(answer.url()).pathname),
  );
  await response.finished();
}

/** The next answer to a visit, whatever it is. */
export async function visitTaken(page: Page) {
  const response = await page.waitForResponse((answer) => /\/visit$/.test(answer.url()));
  await response.finished();
}

/**
 * Touches it and waits for its screen, with both answers: the visit has been written down, so what a
 * test changes in the database next is not overtaken by it.
 */
export async function openVisit(page: Page, target: Locator, name: string) {
  const answers = Promise.all([pageTaken(page), visitTaken(page)]);
  answers.catch(() => {});
  await target.click();
  await expect(visitMain(page, name)).toBeVisible();
  await answers;
  await expect(row(page, 'emote')).toBeVisible();
}

export const drawn = (page: Page, name: string) =>
  page
    .locator('.pet-screen')
    .getByRole('img', { name, exact: true })
    .or(page.locator('.pet-screen').getByRole('button', { name, exact: true }));

export type Limit = 'help' | 'gift' | 'emote';
const ROWS = { help: LABELS.helpsToday, gift: LABELS.giftRow, emote: LABELS.emoteRow } as const;
export const row = (page: Page, limit: Limit) => page.locator(`[data-limit="${limit}"]`);
export const squares = (page: Page, limit: Limit) => row(page, limit).locator('[data-full]');

/** That row, seen and heard: `left` full squares on the left, and the others empty. */
export async function expectUses(page: Page, limit: Limit, left: number, max: number) {
  await expect(row(page, limit)).toBeVisible();
  await expect(row(page, limit).getByText(ROWS[limit], { exact: true }).first()).toBeVisible();
  await expect(squares(page, limit)).toHaveCount(max);
  await expect
    .poll(() =>
      squares(page, limit).evaluateAll((all) => all.map((one) => one.getAttribute('data-full'))),
    )
    .toEqual(Array.from({ length: max }, (_, at) => String(at < left)));
  const hidden = await squares(page, limit).evaluateAll((all) =>
    all.every((one) => !!one.closest('[aria-hidden="true"]')),
  );
  expect(hidden, 'no square is heard').toBe(true);
  // What a screen reader has of the row, with its own name if it has one.
  expect(await row(page, limit).ariaSnapshot()).toContain(LABELS.usesLeft(ROWS[limit], left, max));
}

/* ---------- What goes to the server ---------- */

export interface Request {
  readonly method: string;
  readonly path: string;
  readonly refresh: string | undefined;
  readonly body: string | null;
}

/** Each request to the API from now on. */
export function requestsOf(page: Page) {
  const sent: Request[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (!pathname.startsWith('/api/')) return;
    sent.push({
      method: request.method(),
      path: pathname,
      refresh: request.headers()['x-refresh'],
      body: request.postData(),
    });
  });
  const of = (method: string, path: RegExp) =>
    sent.filter((one) => one.method === method && path.test(one.path));
  return {
    sent,
    posts: () => sent.filter(({ method }) => method === 'POST'),
    visits: () => of('POST', /\/visit$/),
    clans: () => of('GET', /^\/api\/clan$/),
    pages: () => of('GET', PAGE),
  };
}

/** Changes every answer to that path before the page reads it, until `unroute`. */
export const altering = (
  page: Page,
  to: string | RegExp,
  change: (body: Record<string, unknown>) => unknown,
) =>
  page.route(typeof to === 'string' ? `**${to}` : to, async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    const response = await route.fetch();
    await route.fulfill({ response, json: change(await response.json()) });
  });

/** Scrolls the window there at once, and gives where it has come to. */
export const scrollTo = (target: Locator) =>
  target.evaluate((element) => {
    element.scrollIntoView({ block: 'center', behavior: 'instant' });
    return window.scrollY;
  });

/** The sizes that count (D-E06-26). */
export const SIZES = [
  [360, 740],
  [320, 480],
  [1280, 800],
] as const;

export const boxOf = async (target: Locator) => {
  const box = await target.boundingBox();
  if (!box) throw new Error('it is not on screen');
  return box;
};

/** What forced colours leave of a control and what is in it: lines and underlines, not shadows. */
export const linesLeft = (control: Locator) =>
  control.evaluate((element) =>
    [element, ...element.querySelectorAll('*:not(svg, svg *)')]
      .map((part) => {
        const style = getComputedStyle(part);
        return [
          style.borderTopWidth,
          style.borderBottomWidth,
          style.borderTopStyle,
          style.textDecorationLine,
        ].join(' ');
      })
      .join('|'),
  );

/* ---------- A help (story 6.2) ---------- */

export type Help = keyof typeof LABELS.helps;
/** In the order of the screen. */
export const HELPS = Object.keys(LABELS.helps) as Help[];
const HEARD = { feed: 'dar comida', clean: 'limpiar', cheer: 'animar' } as const;
export const helpName = (help: Help, left: number) => LABELS.helpButton(HEARD[help], left);
/** Found by its name, which says how many are left today. */
export const helpKey = (page: Page, help: Help, left = 3) => button(page, helpName(help, left));
/** The same one whatever its name is by now, for what is on its way. */
export const helpOf = (page: Page, help: Help) => page.locator(`button[data-help="${help}"]`);

/** The three buttons and the squares, with `left` uses. */
export async function expectHelps(page: Page, left: number, max = 3) {
  await expectUses(page, 'help', left, max);
  for (const help of HELPS) await expect(helpKey(page, help, left)).toBeVisible();
}

/** The buttons that say «Mañana»: those that are spent. */
export const spentKeys = (page: Page) =>
  page.getByRole('button').filter({ hasText: LABELS.tomorrow });

/** Where each line of that text is, whichever element of the button has it; none if it is not there. */
export const linesOfText = (scope: Locator, text: string) =>
  scope.evaluate((element, wanted) => {
    const words = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      if (words.currentNode.nodeValue?.trim() !== wanted) continue;
      const range = document.createRange();
      range.selectNodeContents(words.currentNode);
      return [...range.getClientRects()].map(({ top, bottom, width }) => ({ top, bottom, width }));
    }
    return [];
  }, text);

/** That text is seen in it: it has a size, and nobody has clipped it for a screen reader only. */
export async function expectWritten(scope: Locator, text: string) {
  const lines = await linesOfText(scope, text);
  expect(lines.length, `«${text}» is written`).toBeGreaterThan(0);
  for (const { width } of lines) expect(width).toBeGreaterThan(10);
  return lines;
}

/** How long the three buttons, and the bar, take no touch after an answer. */
export const HOLD_MS = 400;
/** After an answer, until they take one again. Nothing on the page shows it. */
export const helpsReady = (page: Page) => page.waitForTimeout(HOLD_MS + 100);

export interface SentHelp {
  readonly commandId: string;
  readonly memberId: string;
  readonly kind: string;
}

/** The body of each help that the page sends from now on, and the id in its path. */
export function helpsSent(page: Page) {
  const sent: (SentHelp & { id: string })[] = [];
  page.on('request', (request) => {
    const id = /^\/api\/carogotchis\/([^/]+)\/help$/.exec(new URL(request.url()).pathname)?.[1];
    if (request.method() !== 'POST' || !id) return;
    sent.push({ id, ...(JSON.parse(request.postData() ?? '{}') as SentHelp) });
  });
  return sent;
}

/** The next answer to a help, once the page has it. */
export async function helpAnswered(page: Page) {
  const response = await page.waitForResponse((answer) => /\/help$/.test(answer.url()));
  await response.finished();
}

/** Changes the next answer to a help before the page reads it: the server does what it is asked. */
export const alterHelp = (page: Page, change: (body: HelpAnswer) => object) =>
  page.route(
    `**${HELP}`,
    async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, json: change((await response.json()) as HelpAnswer) });
    },
    { times: 1 },
  );
export interface HelpAnswer {
  readonly serverNow: number;
  readonly carogotchi: Readonly<Record<string, unknown>>;
  readonly transitions: readonly object[];
  readonly interactions: { readonly help: object };
}

/** The next help gets that answer, and the server is not asked. */
export const refuseHelp = (page: Page, answer: Parameters<Route['fulfill']>[0] | null) =>
  page.route(`**${HELP}`, (route) => (answer ? route.fulfill(answer) : route.abort()), {
    times: 1,
  });

export const storedNamed = (name: string) =>
  localRow(
    'SELECT food, hygiene, happiness, energy, wellbeing, sick_help_count, version ' +
      `FROM carogotchis WHERE name = '${name}'`,
  );

/** What the server has of the helps that Member gave: the uses of today and the facts. */
export function helpsWritten(member: string) {
  const count = (query: string) => Number(localRow(query)?.n ?? 0);
  return {
    uses: count(
      `SELECT SUM(count) AS n FROM daily_usage WHERE usage_type = 'help' AND member_id = ${idOf(member)}`,
    ),
    facts: count(
      `SELECT COUNT(*) AS n FROM activity WHERE type = 'interaction.help' AND actor_member_id = ${idOf(member)}`,
    ),
  };
}

/** As if a new Clan day had begun for them: nothing used yet. */
export const forgetUses = (member: string) =>
  localSql(`DELETE FROM daily_usage WHERE member_id = ${idOf(member)}`);

export const sessionsOf = (member: string) =>
  Number(localRow(`SELECT COUNT(*) AS n FROM sessions WHERE member_id = ${idOf(member)}`)?.n);
