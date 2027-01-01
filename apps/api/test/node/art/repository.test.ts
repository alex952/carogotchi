/** Story 3.1: the art of this repository, and the commands that CI runs on it. */
import { spawnSync } from 'node:child_process';
import { cpSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { buildArt, checkArt, loadSources, validate } from '../../../../web/scripts/art/index.ts';
import { ROOT, walk } from '../../support/repo';
import { ADULT_MAP, BABY_MAP, EGG_MAP } from './musguin';
import { boundingBox, FACES, pngGrid, realWebCopy, removeTempDirs, stageOf, WEB } from './support';

afterAll(removeTempDirs);

const sources = () => loadSources(path.join(WEB, 'art'));
const letters = (...grids: (readonly string[])[]) =>
  [...new Set(grids.flat().join(''))].filter((letter) => letter !== '.').sort();

describe('the art of the repository', () => {
  it('E03-REQ-13, E03-REQ-14: passes every rule and what is committed is up to date', () => {
    expect(validate(sources())).toEqual([]);
    expect(checkArt(WEB)).toEqual([]);
  });

  it('E03-REQ-01, E03-REQ-12, E09-REQ-05 (R439): `public/sprites/`, `public/icons/` and the manifest are what it generates', () => {
    const built = buildArt(path.join(WEB, 'art'));
    const committed = [
      ...walk('apps/web/public/sprites'),
      ...walk('apps/web/public/icons'),
      'apps/web/src/scene/manifest.ts',
    ];

    expect([...built.keys()].map((name) => `apps/web/${name}`).sort()).toEqual(committed.sort());
    for (const [name, content] of built) {
      const file = path.join(WEB, name);
      if (name.endsWith('.png')) {
        expect(pngGrid(readFileSync(file)), name).toEqual(pngGrid(content));
      } else {
        expect(readFileSync(file, 'utf8'), name).toBe(content);
      }
    }
  });

  it('E03-REQ-27: Musguín is the three maps of DESIGN.md, with its faces', () => {
    const { species, faces } = sources();

    expect(species.get('musguin')).toEqual({
      egg: EGG_MAP,
      baby: stageOf(BABY_MAP),
      adult: stageOf(ADULT_MAP),
    });
    expect(faces).toEqual(FACES);
  });

  it('E03-REQ-27: a baby of 16×16, an adult of 22×18, `K L F C H` and an egg without spots', () => {
    const musguin = sources().species.get('musguin');
    if (!musguin) throw new Error('no Musguín');
    const { egg, baby, adult } = musguin;

    expect(boundingBox(baby.body)).toMatchObject({ width: 16, height: 16 });
    expect(boundingBox(adult.body)).toMatchObject({ width: 22, height: 18 });
    expect(letters(egg, baby.body, adult.body)).toEqual(['C', 'F', 'H', 'K', 'L']);
    // The moss is only in the lower rows: above them there is plain cream.
    expect(letters(egg.slice(0, 22))).toEqual(['C', 'K']);
    expect(letters(egg.slice(22))).toContain('L');
  });

  it('E03-REQ-05, E03-REQ-07, E03-REQ-78: the layers `crack` and `nest` and the sky of the day', () => {
    const { layers } = sources();
    const [crack, nest, sky] = ['crack', 'nest', 'sky-day'].map((name) => layers.get(name));

    expect([crack?.ms, crack?.frames.length]).toEqual([300, 3]);
    expect([nest?.ms, nest?.frames.length]).toEqual([200, 1]);
    expect(letters(...(nest?.frames ?? []))).toEqual(['B', 'G', 'K']);
    expect(sky?.frames).toHaveLength(1);
    const day = sky?.frames[0] ?? [];
    expect(letters(day)).toEqual(['L', 'S', 'Y']);
    expect(letters(day.slice(29))).toEqual(['L']);
  });

  it('E03-REQ-09: the reserve is a silhouette of `T` with a «?» of `C`', () => {
    const { unknown } = sources();

    for (const grid of Object.values(unknown)) expect(letters(grid)).toEqual(['C', 'T']);
  });
});

describe('the commands', () => {
  /** `pnpm art:check` as the root script runs it, from the folder of a repository. */
  const check = (root: string) =>
    spawnSync(process.execPath, ['apps/web/scripts/build-art.ts', '--check'], {
      cwd: root,
      encoding: 'utf8',
    });

  /** A copy of the folder, scripts included, so that the command can be run on broken art. */
  function repositoryCopy() {
    const web = realWebCopy();
    for (const name of ['scripts', 'package.json']) {
      cpSync(path.join(WEB, name), path.join(web, name), { recursive: true });
    }
    return { web, root: path.resolve(web, '../..') };
  }

  it('E03-REQ-22: `art:check` ends with 0 on the repository', () => {
    const run = check(ROOT);

    expect(run.status, run.stdout + run.stderr).toBe(0);
  });

  it('E03-REQ-13, E03-REQ-22: it ends with 1 and names the file when one is out of date', () => {
    const { web, root } = repositoryCopy();
    const whole = check(root);
    expect(whole.status, whole.stdout + whole.stderr).toBe(0);

    rmSync(path.join(web, 'public/sprites/musguin-baby.png'));
    const run = check(root);

    expect(run.status).toBe(1);
    expect(run.stdout + run.stderr).toContain('musguin-baby.png');
  });

  it('E03-REQ-12, E03-REQ-23: the generator has no dependencies: only `node:` and its own files', () => {
    const imported = walk('apps/web/scripts')
      // That folder is of the build of the web, which needs Vite (story 9.2).
      .filter((file) => file.endsWith('.ts') && !file.startsWith('apps/web/scripts/sw/'))
      .flatMap((file) => {
        const code = readFileSync(path.join(ROOT, file), 'utf8');
        return [...code.matchAll(/^(?:import|export)(?! type)[^;]*?\bfrom '([^']+)'/gm)].map(
          (match) => match[1] as string,
        );
      });

    expect(imported.filter((name) => !/^(node:|\.)/.test(name))).toEqual([]);
  });
});
