import { expect, type Page, test } from '@playwright/test';
import { parseCsp } from '../support/csp';

/** Loads `/` and records everything that must stay clean while it does. */
async function open(page: Page) {
  const consoleErrors: string[] = [];
  const requested: string[] = [];
  page.on('console', (message) => {
    // A first visit has no session and no pass: both reads answer 401 and Chromium logs them.
    const expected =
      /\/api\/(me|profiles)$/.test(message.location().url) && message.text().includes('401');
    if (message.type() === 'error' && !expected) consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => consoleErrors.push(error.message));
  page.on('request', (request) => requested.push(request.url()));
  const response = await page.goto('/', { waitUntil: 'load' });
  if (!response) throw new Error('no response for /');
  await expect(page.locator('body')).toContainText(/\S/);
  return { response, consoleErrors, requested };
}

test('E01-REQ-01: the placeholder page loads from the Worker in Spanish', { tag: '@ci' }, async ({
  page,
}) => {
  const { response, consoleErrors } = await open(page);

  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('text/html');
  await expect(page.locator('html')).toHaveAttribute('lang', /^es/);
  await expect(page.locator('body')).toContainText(
    /[áéíóúñ¿¡]|\b(el|la|los|las|tu|de|en|pronto|hola|juego|estamos)\b/i,
  );
  expect(consoleErrors).toEqual([]);
});

test('E01-REQ-01, E01-REQ-148: /api/health answers through the same origin', {
  tag: '@ci',
}, async ({ page }) => {
  await open(page);

  const health = await page.evaluate(async () => {
    const response = await fetch('/api/health');
    return {
      status: response.status,
      url: response.url,
      type: response.headers.get('content-type'),
      origin: location.origin,
    };
  });

  expect(health.status).toBe(200);
  expect(health.type).toContain('application/json');
  expect(new URL(health.url).origin).toBe(health.origin);
});

test('E01-REQ-01: navigating to an unknown /api path does not return the web shell', {
  tag: '@ci',
}, async ({ page }) => {
  const response = await page.goto('/api/does-not-exist');

  expect(response?.status()).toBe(404);
  const body = await response?.json();
  expect(body.error.code).toBe('not_found');
  expect(body.error.requestId).toBeTruthy();
});

test("E01-REQ-40: CSP is default-src 'self' and admits no third party", { tag: '@ci' }, async ({
  page,
}) => {
  const { response, consoleErrors } = await open(page);

  const header = response.headers()['content-security-policy'];
  expect(header, 'Content-Security-Policy header on /').toBeTruthy();
  const csp = parseCsp(header as string);
  expect(csp.get('default-src')).toEqual(["'self'"]);
  expect(csp.get('base-uri')).toEqual(["'none'"]);
  expect(csp.get('form-action')).toEqual(["'self'"]);
  expect(csp.get('frame-ancestors')).toEqual(["'none'"]);
  expect(response.headers()['x-content-type-options']).toBe('nosniff');
  expect(response.headers()['referrer-policy']).toBe('same-origin');
  for (const [directive, sources] of csp) {
    expect(
      sources.filter((s) => s.includes('*') || /^(https?|wss?):/.test(s)),
      `${directive} admits another origin`,
    ).toEqual([]);
  }
  const scripts = csp.get('script-src') ?? csp.get('default-src') ?? [];
  expect(scripts).not.toContain("'unsafe-inline'");
  expect(scripts).not.toContain("'unsafe-eval'");
  expect(consoleErrors, 'CSP violations are reported as console errors').toEqual([]);
});

test('E01-REQ-40: every script, style and font comes from the same origin', { tag: '@ci' }, async ({
  page,
}) => {
  const { requested } = await open(page);
  await page.evaluate(() => document.fonts.ready);

  const origin = new URL(page.url()).origin;
  const foreign = requested.filter((url) => /^https?:/.test(url) && new URL(url).origin !== origin);
  expect(foreign).toEqual([]);
});
