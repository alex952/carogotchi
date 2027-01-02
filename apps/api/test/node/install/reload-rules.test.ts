/**
 * Story 9.2: when the page may reload by itself to change to a new version (CONTRACTS-9.2.md, R504 and
 * R506). That it does so, and only on coming back, is in `e2e/specs/service-worker.spec.ts`.
 */
import { describe, expect, it } from 'vitest';
import {
  type HomeNow,
  mayReload,
  type ReloadSignals,
} from '../../../../web/src/app/reload-rules.ts';
import {
  INSTALL_WAIT_MS,
  isInstallUnderWay,
} from '../../../../web/src/features/install/install-state.ts';

const HOME: HomeNow = { free: true, retrying: false, untold: 0, installing: false };
const ALL: ReloadSignals = { home: HOME, pendingPosts: 0, online: true };

describe('whether the page may reload (R504)', () => {
  it('E09-REQ-42 (R504): with Casa free and nothing half way', () => {
    expect(mayReload(ALL)).toBe(true);
  });

  it.each([
    ['another screen', { home: undefined }],
    ['Casa with something over it or on its way', { home: { ...HOME, free: false } }],
    ['«Reintentar» on offer', { home: { ...HOME, retrying: true } }],
    ['something won that has not been told', { home: { ...HOME, untold: 1 } }],
    ['two of them', { home: { ...HOME, untold: 2 } }],
    ['the game being installed', { home: { ...HOME, installing: true } }],
    ['a `POST` without its answer', { pendingPosts: 1 }],
    ['several', { pendingPosts: 3 }],
    ['no connection', { online: false }],
  ] as [string, Partial<ReloadSignals>][])(
    'E09-REQ-42, E09-REQ-43 (R504, R505, R507, D-E09-24): not with %s, which is enough by itself',
    (_, signal) => {
      expect(mayReload({ ...ALL, ...signal })).toBe(false);
    },
  );

  it('E09-REQ-42 (R504): of all the combinations, only one may', () => {
    const allowed = Array.from({ length: 64 }, (_, bits) => {
      const is = (at: number) => (bits & (1 << at)) !== 0;
      const home = { free: !is(0), retrying: is(1), untold: is(2) ? 1 : 0, installing: is(3) };
      return mayReload({ home, pendingPosts: is(4) ? 1 : 0, online: !is(5) }) ? [bits] : [];
    }).flat();

    expect(allowed).toEqual([0]);
  });
});

describe('whether the game is being installed (R506)', () => {
  const ACCEPTED = Date.parse('2027-01-04T10:00:00Z');

  it.each([
    ['nothing has been asked', false, undefined, 0, false],
    ['the dialog is open', true, undefined, 0, true],
    ['the dialog is open again long after', true, ACCEPTED, 3_600_000, true],
    ['it has just been accepted', false, ACCEPTED, 0, true],
    ['59 999 ms ago', false, ACCEPTED, 59_999, true],
    ['60 000 ms ago', false, ACCEPTED, 60_000, false],
    ['a week ago', false, ACCEPTED, 7 * 86_400_000, false],
    ['the clock put back by 1 ms', false, ACCEPTED, -1, false],
    ['the clock put back by a day', false, ACCEPTED, -86_400_000, false],
  ] as const)('E09-REQ-42, E09-REQ-43 (R506): %s', (_, asking, acceptedAt, later, underWay) => {
    expect(INSTALL_WAIT_MS).toBe(60_000);
    expect(isInstallUnderWay({ asking, acceptedAt, now: ACCEPTED + later })).toBe(underWay);
  });
});
