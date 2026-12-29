/**
 * Serves the game once per worker of Playwright, each on its own port and with an empty database of
 * its own, and says `READY` when all of them answer. Playwright stops it with its whole process
 * group.
 */
import { type ChildProcess, execFile, execFileSync, spawn } from 'node:child_process';
import { copyFileSync, existsSync, rmSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { promisify } from 'node:util';
import { builtOutput, localServer, READY, workerCount } from './support/local-server.ts';

const API = path.resolve(import.meta.dirname, '../apps/api');
const WEB = path.resolve(import.meta.dirname, '../apps/web');
const DEV_VARS = path.join(API, '.dev.vars');

const env = { ...process.env, WRANGLER_HIDE_BANNER: 'true' };

type Server = ReturnType<typeof localServer>;

const migrate = async ({ state }: Server) => {
  rmSync(state, { recursive: true, force: true });
  const flags = ['d1', 'migrations', 'apply', 'DB', '--local', '--persist-to', state];
  await promisify(execFile)('node_modules/.bin/wrangler', flags, { cwd: API, env });
};

const serveDev = ({ port, state }: Server) =>
  spawn('node_modules/.bin/vite', ['--logLevel', 'warn'], {
    cwd: WEB,
    env: { ...env, CARO_DEV_PORT: String(port), CARO_STATE: state },
    stdio: 'inherit',
  });

// `vite preview` takes the origin from the build. Wrangler takes it from here, so one build is
// enough for all, and applies `_headers` too.
const servePreview = ({ port, url, state }: Server) =>
  spawn(
    'node_modules/.bin/wrangler',
    [
      ...['dev', '--config', 'dist/caromagotchi/wrangler.json', '--no-bundle'],
      ...['--port', String(port), '--inspector-port', '0', '--persist-to', state],
      ...['--var', `PUBLIC_ORIGIN:${url}`, '--log-level', 'warn'],
    ],
    // With a terminal at its input, Wrangler would listen to the keyboard.
    { cwd: WEB, env, stdio: ['ignore', 'inherit', 'inherit'] },
  );

const answers = ({ url }: Server) =>
  fetch(`${url}/api/health`).then(
    ({ ok }) => ok,
    () => false,
  );

const servers = Array.from({ length: workerCount }, (_, worker) => localServer(worker));

for (const server of servers) {
  if (await answers(server)) throw new Error(`Something already listens on ${server.url}`);
}
if (!existsSync(DEV_VARS)) copyFileSync(`${DEV_VARS}.example`, DEV_VARS);
if (builtOutput) execFileSync('node_modules/.bin/vite', ['build'], { cwd: WEB, stdio: 'pipe' });

const running: ChildProcess[] = [];
// If one fails, or this process is told to stop, the others must not stay behind.
process.on('exit', () => {
  for (const one of running) one.kill();
});
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => process.exit(1));

await Promise.all(servers.map(migrate));
for (const server of servers) {
  const one = (builtOutput ? servePreview : serveDev)(server);
  running.push(one);
  one.on('exit', (code) => {
    console.error(`The server of ${server.url} stopped with code ${code}`);
    process.exit(1);
  });
}
for (const server of servers) while (!(await answers(server))) await wait(100);
console.log(READY);
