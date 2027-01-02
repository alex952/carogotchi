/**
 * Static checks of the workflow text. They do not replace a real CI run
 * (see test/README.md).
 */
import { describe, expect, it } from 'vitest';
import { parseJsonc, read } from '../support/repo';

const workflow = () => read('.github/workflows/ci.yml').replace(/(^|\s)#.*$/gm, '$1');

const DEPLOY = /wrangler(-action)?\b[^\n]*\bdeploy\b|\bpnpm\b[^\n]*\bdeploy\b|command:\s*deploy\b/;

/** Job blocks, split on the two-space indented keys under `jobs:`. */
function jobs(): string[] {
  const body = workflow().split(/^jobs:\s*$/m)[1] ?? '';
  return body.split(/^(?= {2}[\w-]+:\s*$)/m).filter((block) => block.trim());
}

const rootScripts = () =>
  parseJsonc<{ scripts?: Record<string, string> }>(read('package.json')).scripts ?? {};

describe('CI workflow', () => {
  it('E01-REQ-03: the root defines the gate scripts', () => {
    expect(Object.keys(rootScripts())).toEqual(
      expect.arrayContaining(['lint', 'typecheck', 'test', 'e2e', 'e2e:ci', 'dev']),
    );
  });

  it('E03-REQ-22: the job `checks` runs `art:check` as a step of its own', () => {
    expect(rootScripts()['art:check']).toBe('node apps/web/scripts/build-art.ts --check');
    const checks = jobs().find((job) => job.startsWith('  checks:'));
    expect(checks).toMatch(/^ {6}- run: pnpm art:check$|^ {8}run: pnpm art:check$/m);
  });

  it('E01-REQ-03: runs on pull requests', () => {
    expect(workflow()).toMatch(/\bpull_request\b/);
  });

  it.each(['lint', 'typecheck', 'test', 'e2e'])('E01-REQ-03: runs the %s gate', (script) => {
    expect(workflow()).toMatch(new RegExp(`pnpm\\s+(run\\s+)?${script}\\b`));
  });

  it('E01-REQ-04: deploys the preview environment after every gate', () => {
    const text = workflow();
    const deployAt = text.search(DEPLOY);
    expect(deployAt, 'a deploy step').toBeGreaterThan(-1);
    expect(text).toMatch(/--env[ =]preview|environment:\s*preview|CLOUDFLARE_ENV:\s*preview/);
    for (const script of ['lint', 'typecheck', 'test', 'e2e']) {
      const gateAt = text.search(new RegExp(`pnpm\\s+(run\\s+)?${script}\\b`));
      expect(gateAt, `${script} comes before the deploy`).toBeLessThan(deployAt);
    }
  });

  it('E01-REQ-05: a failing gate stops the deploy', () => {
    expect(workflow()).not.toMatch(/continue-on-error:\s*true/);
    const deploying = jobs().filter((job) => DEPLOY.test(job));
    expect(deploying.length).toBeGreaterThan(0);
    for (const job of deploying) {
      expect(job, 'deploy must not ignore failures').not.toMatch(
        /\b(always|failure)\(\)|!cancelled\(\)/,
      );
      expect(job, 'the deploy job needs the gates').toMatch(/^ {4}needs: \[checks, e2e\]$/m);
    }
  });

  it('E01-REQ-05: a pull request from a fork is not deployed', () => {
    for (const job of jobs().filter((block) => DEPLOY.test(block))) {
      expect(job).toMatch(
        /^ {4}if: github\.event\.pull_request\.head\.repo\.full_name == github\.repository$/m,
      );
    }
  });

  it('E01-REQ-04: a newer commit cancels the run of an older one', () => {
    const header = workflow().split(/^jobs:\s*$/m)[0] ?? '';
    expect(header).toMatch(
      /^concurrency:\n {2}group: .*github\.event\.pull_request\.number.*\n {2}cancel-in-progress: true$/m,
    );
  });

  it('only the steps that call Wrangler receive the Cloudflare secrets', () => {
    // The first block of each job is everything before its first step.
    const blocks = jobs().flatMap((job) => job.split(/^(?= {6}- )/m));
    const withSecrets = blocks.filter((block) => /\bsecrets\b/.test(block));
    const callsWrangler = (block: string) =>
      /^ {6}- /.test(block) && /\bwrangler\b|empty-d1\.sh/.test(block);

    expect(withSecrets.length).toBeGreaterThan(0);
    expect(withSecrets.filter((block) => !callsWrangler(block))).toEqual([]);
    expect(blocks.filter(callsWrangler)).toEqual(withSecrets);
    expect(workflow().split(/^jobs:\s*$/m)[0]).not.toMatch(/\bsecrets\b/);
  });

  it('E01-REQ-40: runs the smoke suite against the built output too', () => {
    expect(rootScripts()['e2e:preview']).toContain('E2E_TARGET=preview');
    const scripts = parseJsonc<{ scripts: Record<string, string> }>(read('e2e/package.json'));
    expect(scripts.scripts['e2e:ci']).toContain('E2E_TARGET=preview');
    expect(workflow()).toMatch(
      /^ {8}run: pnpm e2e:ci --shard=\$\{\{ matrix\.shard \}\}\/\$\{\{ strategy\.job-total \}\}$/m,
    );
    expect(read('e2e/specs/platform-smoke.spec.ts')).toContain("{ tag: '@ci' }");
  });

  it('E01-REQ-03: every shard of the browser tests runs, whatever another does', () => {
    expect(workflow()).toContain("fromJSON(inputs.full && '[1,2,3,4,5,6]' || '[1,2,3]')");
    expect(workflow()).toMatch(/^ {6}fail-fast: false$/m);
  });

  it('E01-REQ-06: applies the migrations before deploying', () => {
    const text = workflow();
    const migrateAt = text.search(/d1\s+migrations\s+apply|pnpm\b[^\n]*migrat/);
    expect(migrateAt, 'a migration step').toBeGreaterThan(-1);
    expect(migrateAt).toBeLessThan(text.search(DEPLOY));
  });

  it('E09-REQ-44 (R516): the build of `preview` gets the switch-off from the repository, and comes before the deploy', () => {
    const preview = jobs().find((job) => job.startsWith('  preview:')) ?? '';
    const steps = preview.split(/^(?= {6}- )/m);
    const building = steps.findIndex((step) => /\brun: pnpm build$/m.test(step));

    expect(steps[building]).toMatch(/^ {8}env:\n {10}SW_DISABLED: \$\{\{ vars\.SW_DISABLED \}\}$/m);
    const deploying = steps.findIndex((step) => DEPLOY.test(step));
    expect(building).toBeGreaterThan(-1);
    expect(deploying).toBeGreaterThan(building);
    // No other build is switched off by it, nor is it a variable of the deploy.
    expect(workflow().match(/SW_DISABLED:/g)).toHaveLength(1);
    expect(steps[deploying]).not.toContain('SW_DISABLED');
  });
});
