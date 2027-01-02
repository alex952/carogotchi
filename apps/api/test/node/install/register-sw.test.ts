/**
 * Story 9.2: when and how the page changes to a new version (CONTRACTS-9.2.md, R503, R504, R510 and R534
 * to R536 and R542), with a browser that stands for the real one. That the real one does the same is in
 * `e2e/specs/service-worker.spec.ts`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiPost } from '../../../../web/src/app/api-client.ts';
import { registerServiceWorker } from '../../../../web/src/app/register-sw.ts';
import { canReload, letReload } from '../../../../web/src/app/reload-gate.ts';
import type { HomeNow } from '../../../../web/src/app/reload-rules.ts';

declare global {
  /** What Vite gives to the code of the web, which this project type-checks without Vite. */
  interface ImportMeta {
    readonly env: { readonly PROD: boolean };
  }
}

/** More than the page waits for the server, and for the new page. */
const LONG_MS = 10_000;
const HOME: HomeNow = { free: true, retrying: false, untold: 0, installing: false };
let home = HOME;
let stop = () => {};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv('PROD', true);
  home = HOME;
  stop = letReload(() => home);
});
afterEach(() => {
  stop();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

interface Start {
  /** The worker that answers for the page as it opens. */
  readonly controller?: object | null;
  /** The one that the registration has, which a forced reload passes by. */
  readonly active?: object | null;
}

const OLD = { of: 'the version of before' };
const NEW = { of: 'the new version' };

/** A page that has loaded and registered its worker. */
async function open({ controller = OLD, active = controller }: Start = {}) {
  const documentEvents = new EventTarget();
  const windowEvents = new EventTarget();
  const container = Object.assign(new EventTarget(), {
    controller,
    register: vi.fn(async () => registration),
  });
  const registration = { active, update: vi.fn(async (): Promise<void> => {}) };
  const focused = { focus: vi.fn() };
  const page = {
    documentElement: { inert: false },
    activeElement: focused,
    readyState: 'complete',
    visibilityState: 'visible',
    addEventListener: documentEvents.addEventListener.bind(documentEvents),
    removeEventListener: documentEvents.removeEventListener.bind(documentEvents),
  };
  const reload = vi.fn();
  const giveUp = vi.fn();
  const fetched = vi.fn(async (_: string): Promise<Response> => Response.json({}));
  vi.stubGlobal('navigator', { onLine: true, serviceWorker: container });
  vi.stubGlobal('document', page);
  vi.stubGlobal('location', { reload });
  vi.stubGlobal('fetch', fetched);
  vi.stubGlobal('window', {
    addEventListener: windowEvents.addEventListener.bind(windowEvents),
    removeEventListener: windowEvents.removeEventListener.bind(windowEvents),
    stop: giveUp,
  });
  registerServiceWorker(canReload);
  await vi.advanceTimersByTimeAsync(0);
  return {
    container,
    registration,
    reload,
    giveUp,
    fetched,
    focused,
    isInert: () => page.documentElement.inert,
    touch: (type: string) => windowEvents.dispatchEvent(new Event(type)),
    changeTo: (worker: object) => {
      container.controller = worker;
      container.dispatchEvent(new Event('controllerchange'));
    },
    comeBack: async () => {
      documentEvents.dispatchEvent(new Event('visibilitychange'));
      await vi.advanceTimersByTimeAsync(0);
    },
  };
}
/** The API answers, so much later. */
const answersIn = (ms: number) => () =>
  new Promise<Response>((resolve) => setTimeout(() => resolve(Response.json({})), ms));
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);

describe('whether there is a new version (R503)', () => {
  it('E09-REQ-42: another worker than the one of before is; the first one of a page without any is not', async () => {
    const first = await open({ controller: null });
    first.changeTo(OLD);
    await first.comeBack();
    expect(first.reload).not.toHaveBeenCalled();
    expect(first.registration.update).toHaveBeenCalledTimes(1);

    first.changeTo(NEW);
    await first.comeBack();
    expect(first.reload).toHaveBeenCalledTimes(1);
  });

  it('E09-REQ-42 (R542): also if a forced reload had left the page without the worker that there was', async () => {
    const page = await open({ controller: null, active: OLD });
    page.changeTo(NEW);
    await page.comeBack();

    expect(page.reload).toHaveBeenCalledTimes(1);
  });

  it('E09-REQ-42 (R542): and not if the one that takes the page is that same one', async () => {
    const page = await open({ controller: null, active: OLD });
    page.changeTo(OLD);
    await page.comeBack();

    expect(page.reload).not.toHaveBeenCalled();
  });
});

describe('the server has to be there (R535)', () => {
  it('E09-REQ-42: the page asks the API and reloads when it answers, and not before', async () => {
    const page = await open();
    page.changeTo(NEW);
    page.fetched.mockImplementation(answersIn(1000));
    await page.comeBack();
    await wait(999);
    expect(page.fetched.mock.calls.map(([path]) => path)).toEqual(['/api/health']);
    expect(page.reload).not.toHaveBeenCalled();
    expect(page.isInert(), 'nothing has been decided').toBe(false);

    await wait(1);
    expect(page.reload).toHaveBeenCalledTimes(1);
    expect(
      page.registration.update,
      'the one that reloads does not look for another',
    ).not.toHaveBeenCalled();
  });

  it.each([
    ['does not answer', () => new Promise<Response>(() => {})],
    ['cannot be reached', () => Promise.reject(new TypeError('cut'))],
    ['answers 503', async () => new Response('out of order', { status: 503 })],
    ['is the page of another network', async () => new Response('<html>sign in</html>')],
  ])(
    'E09-REQ-42: if it %s, nothing changes, and the next return tries again',
    async (_, answer) => {
      const page = await open();
      page.changeTo(NEW);
      page.fetched.mockImplementation(answer);
      await page.comeBack();
      await wait(LONG_MS);
      expect(page.reload).not.toHaveBeenCalled();
      expect(page.isInert()).toBe(false);

      page.fetched.mockImplementation(answersIn(0));
      await wait(LONG_MS);
      expect(page.reload, 'not by itself').not.toHaveBeenCalled();
      await page.comeBack();
      await wait(0);
      expect(page.reload).toHaveBeenCalledTimes(1);
    },
  );

  it.each(['pointerdown', 'keydown'])(
    'E09-REQ-42, E09-REQ-43: not if there is a `%s` meanwhile: the reload never eats a touch',
    async (type) => {
      const page = await open();
      page.changeTo(NEW);
      page.fetched.mockImplementationOnce(answersIn(500));
      await page.comeBack();
      page.touch(type);
      await wait(1000);
      expect(page.reload).not.toHaveBeenCalled();

      await page.comeBack();
      expect(page.reload).toHaveBeenCalledTimes(1);
    },
  );

  it('E09-REQ-42, E09-REQ-43 (R504): Casa is asked again at the moment of reloading', async () => {
    const page = await open();
    page.changeTo(NEW);
    page.fetched.mockImplementation(answersIn(500));
    await page.comeBack();
    home = { ...HOME, free: false };
    await wait(1000);

    expect(page.reload).not.toHaveBeenCalled();
    expect(page.isInert()).toBe(false);
  });

  it('E09-REQ-42: two returns while it asks are one', async () => {
    const page = await open();
    page.changeTo(NEW);
    page.fetched.mockImplementation(answersIn(500));
    await page.comeBack();
    await page.comeBack();
    await wait(1000);

    expect(page.fetched).toHaveBeenCalledTimes(1);
    expect(page.reload).toHaveBeenCalledTimes(1);
  });
});

describe('from the decision until the new page comes (R534)', () => {
  it('E09-REQ-42, E09-REQ-43: nothing can be touched nor typed, and no `POST` leaves', async () => {
    const page = await open();
    page.changeTo(NEW);
    await page.comeBack();

    expect(page.reload).toHaveBeenCalledTimes(1);
    expect(page.isInert()).toBe(true);
    page.fetched.mockClear();
    await expect(apiPost('/api/x', {})).rejects.toThrow();
    expect(page.fetched).not.toHaveBeenCalled();
  });

  it('E09-REQ-42, E09-REQ-43: if the new page does not come, this one is given back as it was, and the next return tries again', async () => {
    const page = await open();
    page.changeTo(NEW);
    await page.comeBack();
    await wait(LONG_MS);

    expect(page.giveUp, 'a page that came now would take what is typed').toHaveBeenCalledTimes(1);
    expect(page.isInert()).toBe(false);
    expect(page.focused.focus).toHaveBeenCalledWith({ preventScroll: true });
    page.fetched.mockClear();
    await apiPost('/api/x', {});
    expect(page.fetched).toHaveBeenCalledTimes(1);

    await page.comeBack();
    expect(page.reload).toHaveBeenCalledTimes(2);
  });
});
