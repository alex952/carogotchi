# Contracts for the two tracks – story 9.2

What the tracks of story 9.2 share: «La aplicación instalada abre sola, se actualiza y avisa sin conexión», E09-REQ-21 to 45. The design is `arch-epic-caromagotchi-instalable.md` (AD-82 to AD-87, «Service worker», «Registro», «Carreras»), and the texts are in `EXPERIENCE.md` (the rows «Abrir sin red tras haber abierto con red», «Sin conexión» and «Código de Familia»). D-E09-01 to D-E09-24 hold here. The contracts of earlier stories still hold except for «What changes of earlier stories». The test track does not read `apps/*/src` nor `apps/web/scripts` beyond what this file names. That includes the code of the worker that the design prints: it is there for the web track, and where it differs from a rule here, the rule holds.

- **There is no API**: no route, table, action or schema is new, and there is no `contract.yaml`.
- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that the tracks agree.
- The rules go on from those of 9.1, **R482** to **R526**. Those of the convergence, **R527** to **R533**, and those of the fix pass, **R534** to **R544**, and the one of the check on `preview`, **R545**, are at the end, and where one of them says otherwise, the later one holds.
- The **worker** is the service worker, and the **Worker**, with a capital, the API of Cloudflare. The **shell** is the page with its scripts, styles, fonts, sheets and icons. The **list** is `precache`. To **leave alone** a request is not to call `respondWith`: the browser does as if there were no worker. To **come back** is `visibilitychange` with the page visible.

## The ruling

| Decision | What it says                                                                                                                                                                                       | Rules |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| D-E09-24 | The silent reload also waits for the connection, and until no «Reintentar» is on offer. Otherwise Casa would give way to the egg of «No hay conexión», or the button would vanish with its command | R504  |

Of 2027-01-01. Decidido por el orquestador; pendiente de revisión del responsable de producto. Built here too: D-E09-04, D-E09-10 to D-E09-13, D-E09-16, D-E09-17 and D-E09-22.

## Who writes what

No file is in two tracks. Each track formats only its own. **One implementation track, the web, is enough**: nothing of `apps/api` changes, because the switch-off belongs to the build (R516).

| Track      | Files                                                                                                                                                                                                                                                                              |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Web**    | `apps/web/src/**`, but for what the last row names, and `apps/web/scripts/sw/list.ts`                                                                                                                                                                                              |
| **Tests**  | `apps/api/test/**` (this file and `README.md` included) and `e2e/**`                                                                                                                                                                                                               |
| **Nobody** | `apps/api/src/**`, `apps/api/wrangler.jsonc`, `biome.json`, every `package.json` and `tsconfig.json`, `.github/**`, `apps/web/vite.config.ts`, `index.html`, everything in `apps/web/public/` and `apps/web/scripts/art/`, and what the next table calls complete: it is escalated |

**The test track works in its own worktree and runs no browser test** (`docs/process/epic-loop.md`): its spec files pass the type check and `playwright test --list`, and run for the first time when the tracks meet.

## What this commit has

| Complete: it only changes by escalation                                                                                                            | Stub: without logic                                                                                                |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `apps/web/scripts/sw/build-line.ts`: `SwBuild`, `PRECACHE_MAX_BYTES`, `CONTENT_TYPES`, `cacheNameOf`, `writeWorker`, `readWorker`                  | `apps/web/src/sw/sw.ts`: it listens for nothing                                                                    |
| `apps/web/scripts/sw/compile.ts` and `plugin.ts`, which `vite.config.ts` already uses                                                              | `apps/web/scripts/sw/list.ts`: `swBuild` gives version `000000000000` and the list `["/"]`, and throws for nothing |
| `apps/web/src/app/reload-rules.ts`: `mayReload`                                                                                                    | `apps/web/src/app/register-sw.ts`: it registers nothing. `main.tsx` already calls it                               |
| `isInstallUnderWay` and `INSTALL_WAIT_MS` of `features/install/install-state.ts`                                                                   | `apps/web/src/app/reload-gate.ts`: `canReload` is always false, and Casa does not call `letReload` yet             |
| The block `/sw.js` of `_headers`, `SW_DISABLED` in `ci.yml`, `src/sw/tsconfig.json`, both `typecheck` and the exception of `fetch` in `biome.json` | `pendingPosts` of `app/api-client.ts`: always 0                                                                    |
| `e2e/support/service-worker.ts`, `askForCode` of `LABELS`, `node/install/worker-support.ts` and the exception of `README.md`                       | `isInstalling` of `features/install/install-store.ts`: always false                                                |
|                                                                                                                                                    | `e2e/specs/service-worker.spec.ts`: three `test.fixme`, with their names, tags and skips                           |

Everything that is complete was tried with a whole implementation, in Node, against `wrangler dev` and against `vite preview`, since thrown away.

## The file

- **R482. `/sw.js`** (E09-REQ-21, 30; AD-84). The build publishes it at the root of `dist/client`, and the site serves it with `Content-Type: text/javascript`, `Cache-Control: no-cache` and `Service-Worker-Allowed: /`, besides the three headers of `/*`. Its scope is `/`, the one that it has by its place: `register` is given no `scope`. It is a classic script. A test reads its body with `readWorker`: a path that does not exist also answers 200, with the page.
- **R483. The policy does not change** (E09-REQ-30). There is no `worker-src`: it inherits `default-src 'self'`. In the built output, registering, installing and opening from the cache leave no error in the console.
- **R484. What it is made of** (E09-REQ-21; AD-82). One first line, `const BUILD = {…};`, with the JSON of `SwBuild` (`version`, `precache`, `disabled`, in this order), and then the code, which is that of `workerCode()`, the same in every build. The same sources give the same bytes: otherwise every deploy would be a new version. There is no new dependency, no other file is published, and the code imports nothing, neither with `import` nor with `importScripts`.

## Registering

- **R485. When** (E09-REQ-22). Once, when the page has finished loading (`load`, or at once if it has), with `register('/sw.js')`, only in the built output: under `pnpm dev` there is never a registration. It does not wait for a session nor look at it, because nothing that the worker keeps depends on who is there (PINNED).
- **R486. Without it the game is the same** (PINNED). If `navigator.serviceWorker` is not there, if `register` rejects or if it gives `undefined`, as Playwright does with `serviceWorkers: 'block'`, and also if `update()` rejects: nothing throws, nothing is unhandled, nothing is written in the console by the game, nothing is sent and nobody is told. Coming back then reloads nothing. Playwright writes a warning of its own in that case: a test that forbids messages counts only errors, or admits that one.

## The list

- **R487. What it has** (E09-REQ-23, 37). `swBuild(files, code, disabled)` gets every file of the output by its path from it, and lists `index.html` as `/` and any other one as `/` and its name. Sorted by code unit, each once. So it has the page, the script, the styles, the three fonts, the sheets with `sprites.css`, the four icons and the manifest: 65 paths today, a number that no test writes.
- **R488. What it never has**: `_headers`, `sw.js`, `/index.html` (it answers 307, and a redirected answer cannot serve a navigation), whatever has a name or a folder that begins with `.` and anything of `/api`.
- **R489. What breaks the build** (PINNED: the table is `CONTENT_TYPES`). `swBuild` throws, with the name of the file, if one of the list has an extension that is not in `CONTENT_TYPES`, or none; and if there is no `index.html`. Otherwise the worker would never get installed in any device and nobody would know. What is not listed (R488) breaks nothing.
- **R490. The weight** (E09-REQ-21, D-E09-10). The files of the list add up to 786 432 bytes at most, without compression and with text in UTF-8. With 786 433, `swBuild` throws and says both figures (R531), and `pnpm build` fails.
- **R491. The version** (E09-REQ-24). 12 hexadecimal characters in lower case. The cache is `cacheNameOf(version)`, `caromagotchi-{version}`, and there is only that one.

| If this changes                                           | The version |
| --------------------------------------------------------- | ----------- |
| The content of a file of the list, or its name            | Changes     |
| A file of the list more, or one less                      | Changes     |
| The code of the worker                                    | Changes     |
| `_headers`, for a new policy has to reach the cached page | Changes     |
| `disabled`, a hidden file, or the order of `files`        | Stays       |

With `disabled` the bytes of `/sw.js` change all the same, and that is what the browser looks at (PINNED).

## Installing and taking over

- **R492. All or nothing** (E09-REQ-23, 28). `install` asks the network for every path of the list with `cache: 'reload'`, and keeps each one under its path. It fails if any of them cannot be kept (R499), if the network or Cache Storage fails, or if the page that it has kept names an `/assets/…` that is not in the list: a deploy half way through. Then it deletes its own cache, `skipWaiting` is not called, the worker of before and its cache stay as they were, and the browser tries again when it next looks.
- **R493. At once, and why** (E09-REQ-23, 24). Once everything is kept it calls `skipWaiting()`, and on activating, `clients.claim()`. An installed game can be open for weeks, and a version that waits for every window to close would never come. It is safe because the page never asks for a second piece of its code (R525) and no command goes through the worker.
- **R494. `activate`** (E09-REQ-24). It deletes every cache that begins with `caromagotchi-` but its own, leaves any other one alone, and then claims. A page that opened without a worker is controlled without reloading.

## What it does with each request

- **R495. The order** (E09-REQ-25 to 27). The first that holds:

| #   | The request                                                                      | What the worker does |
| --- | -------------------------------------------------------------------------------- | -------------------- |
| 1   | `disabled`                                                                       | Leaves it alone      |
| 2   | Its method is not `GET`, `HEAD` included                                         | Leaves it alone      |
| 3   | It goes to another origin                                                        | Leaves it alone      |
| 4   | Its path is `/api` or begins with `/api/`, **also a navigation**                 | Leaves it alone      |
| 5   | `mode` is `navigate`, whatever the path: `/`, `/anything`, `/icons/icon-192.png` | R496                 |
| 6   | `/assets/…`                                                                      | R497                 |
| 7   | `/manifest.webmanifest`, `/sw.js`, `/icons/…`, `/sprites/…`                      | R498, R545           |
| 8   | Anything else, `/apis` and `/favicon.ico` for example                            | Leaves it alone      |

So `/api/none` typed in the address bar gives the 404 of the Worker and, without connection, the page of the browser.

- **R496. A navigation** (E09-REQ-26) goes to the network, and its answer is given as it comes, with any status (500 or a limit of the edge too) and also if it is a redirect. It is never kept. The `/` of the cache answers, whatever the path, if the network fails, or if there is a copy and no answer has come after 4 s: at 3999 ms it still waits. What comes later is dropped. Without a copy it waits for the network for as long as it takes, and if that fails, it is a network error.
- **R497. With a hash in its name** (E09-REQ-27): the copy, without asking the network. If there is none, the network, and its answer is kept if R499 allows it. If it cannot be kept, the page gets it all the same.
- **R498. Network first** (E09-REQ-27): the answer of the network, with any status, and it is not kept (PINNED: what they have was kept on installing). If the network fails, or if there is a copy and no answer has come after 4 s, the copy, without looking at the query (`?v=`). What comes later is dropped. Without a copy it waits for the network for as long as it takes, and if that fails, it is a network error (R530). A page that has come from the cache does not ask the network for them: R545.
- **R499. What may be kept** (E09-REQ-28): an answer with status 200, of `type` `basic`, not redirected, and with a `Content-Type` that, without its parameters, is that of its extension in `CONTENT_TYPES`; or `text/html` for `/`, and only for `/`. An `/assets/` that does not exist answers 200 with HTML: it is given and not kept.
- **R500. Never, whatever else changes** (E09-REQ-25, 33; INV-10). A test for each:
  - Nothing of `/api` is read from a cache, written in one, repeated or answered by the worker.
  - No request that is not a `GET` is touched, repeated or queued. There is no background sync.
  - Nothing that depends on a cookie is kept. Outside `/api` no answer does: who publishes one that does outside it has to change this contract.
  - No cache holds a path that is neither of the list nor of `/assets/`.
- **R501. When something fails** (PINNED: the code that the design printed before gave a network error). **A failure of Cache Storage while answering counts as having no copy**: the network answers. That is so for the three kinds, R496 to R498. So with the storage refused, full, or emptied by the system with the page open, the game works with connection. If it fails while installing, R492. A copy that the browser gives damaged cannot be told apart: the next version, or the switch-off, replaces it.

| What fails                          | What happens                                                            |
| ----------------------------------- | ----------------------------------------------------------------------- |
| A private window without workers    | R486                                                                    |
| No room while installing            | It is not installed: the version of before stays, or none               |
| No room while keeping an `/assets/` | The page gets it; it is asked for again next time                       |
| The system has deleted the cache    | With connection, nothing. Without it, the page of the browser (A-E09-5) |

## A new version

- **R502. Looking for it** (E09-REQ-29). Each time that the person comes back, on any screen, with or without a session, the page calls `update()` of its registration, unless it is about to reload. There is no timer and no message between the page and the worker. Nothing is seen.
- **R503. It has changed** when the worker that controls the page is another one than since it loaded (`controllerchange`). The first one to control a page that had none is not a change (E09-REQ-42). It is one even if the page on the screen came from the network already new: then there is one reload that changes nothing (PINNED: telling them apart would need the page to know its version, and it costs one reload).
- **R504. When it reloads** (E09-REQ-42, D-E09-13, D-E09-24). As the person comes back, if it has changed and `canReload()`, which is `mayReload` with what holds at that moment. All of it has to hold:

| What                                                               | Where it comes from      |
| ------------------------------------------------------------------ | ------------------------ |
| Casa is on the screen, and not what opens over it or instead       | `home`, from `letReload` |
| Casa is free (R505)                                                | `home.free`              |
| «Reintentar» is not on offer in Casa                               | `home.retrying` false    |
| Everything won has been told, «¡Listo! Ya está en tu pantalla» too | `home.untold` 0          |
| The game is not being installed (R506)                             | `home.installing` false  |
| No `POST` waits for its answer (R507)                              | `pendingPosts` 0         |
| There is connection                                                | `navigator.onLine`       |

If any fails, nothing happens, nothing is queued for later, and it is looked at again the next time that the person comes back.

- **R505. Casa is free** with its Carogotchis on the screen, no sheet nor question over it, no command of its own on its way and no prize to show: its `isFree` of before, which does not change for its other uses. Nothing in Casa is typed outside a sheet, so there is no unsent text to lose. The card of 9.1 on the screen does not stop it: to reload is not to leave Casa (R462).
- **R506. While the game is being installed** (PINNED; from the review of 9.1). `home.installing` is `isInstalling()`, which is `isInstallUnderWay({ asking, acceptedAt, now })`:

| The moment                                                    | It waits                                                                                                       |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| The dialog of the browser is open (`asking`)                  | Yes: a reload would lose the offer and its answer                                                              |
| Accepted, and `appinstalled` has not come, for less than 60 s | Yes: a reload would lose «¡Listo!»                                                                             |
| Accepted 60 s ago or more, or with the clock put back         | No: some browsers never send it, and a page that is open for weeks has to update. Then «¡Listo!» may be missed |
| `appinstalled` has come                                       | No, but «¡Listo!» is then `untold` until it has been seen whole                                                |
| Closed without installing, or failed                          | No                                                                                                             |

`acceptedAt` is set when the answer is `accepted`, also for an offer that another one has replaced, and is forgotten with `appinstalled`. It lives in memory, and the time is that of `Date.now()`, without a timer. It counts for the page: who accepts in «Yo» and goes to Casa waits too.

- **R507. `pendingPosts()`** counts every `POST` of `apiPost` from the moment that it leaves until it is answered, refused, fails or is given up (aborted: R529), whichever screen sent it, also if that screen has closed. Reads do not count: they write nothing.
- **R508. Only by coming back.** `focus` and `online` neither look for a version nor reload (D-E09-13): in a window of a computer the focus comes with the click, which the reload would eat. The page listens before the screens do, and what would open by itself over Casa waits until it is known whether it reloads (R535). The reads that they send meanwhile are cut without effect.
- **R509. What is seen** (D-E09-22). No message, no button and no question, before or after. The game opens as always: with a session, «Mientras no estabas» if there is news and then Casa, with the **first** Carogotchi. Lost as in any opening: which one was chosen, the mark of news of Mochila, what was said in Casa and the scroll. On any other screen nothing happens until the person comes back in Casa.
- **R510. At most once for each version** (PINNED as the limit). One coming back reloads once at most, and after it nothing reloads until another version takes over. It never reloads in a loop, neither with a version that does not get installed (R492), nor with the switch-off (R518), nor without connection.
- **R511. Shell and API of different versions** (AD-19, AD-44). Nothing new is built for it.
  - **An old shell and a newer API**: with connection each opening brings the page of the network, and a page that is open updates in Casa. One deploy of compatibility is guaranteed. Who never comes back to Casa keeps the old one until they open the game again.
  - **A newer shell and an older API**, for the seconds of a deploy: an answer that the page does not understand is «No ha podido ser» with «Reintentar», as today.
  - **Two windows**: one worker for both. Each reloads by itself, when it is its turn.

## Without connection

- **R512. Opening** (E09-REQ-32). On a device where the game has been opened once with connection, opening or reloading without it shows the loading screen: the egg, the band «No hay conexión», «No ha podido ser» and «Reintentar». No page of the browser, no data of the game, no tab bar. With the connection back, it goes on by itself to where it would have gone: Casa, the profiles or the code. What it repeats are reads.
- **R513. With the game open** nothing changes of what is built: the band, and each tab with what it had and its actions disabled, as `EXPERIENCE.md` says of each. The worker is not in the way of it. **A login is never sent again**, neither by the worker nor by the page: each one that reaches the server is one that the person sent.
- **R514. With a connection that does not answer**, the shell opens 4 s later (R496) with everything that it needs to be painted (R545): the egg and «Un momento…» are on the screen at about 4 s, and stay while its reads wait, as today. To have them in the document is not enough: a style sheet that does not come leaves the screen blank.
- **R515. Not promised**: the first opening without connection, also the first one of the game just installed on iOS, which keeps its data apart (D-E09-03, A-E09-5).

## The switch-off

- **R516. Where it is** (E09-REQ-31, 44; AD-83). `SW_DISABLED=1` in the environment of `pnpm build`: exactly `1`; without it, empty, `0` or `true`, the worker is the usual one. Only `vite.config.ts` reads it, which gives `serviceWorker(disabled)` a boolean. It is not a key of `AppConfig` nor of `wrangler.jsonc`: `/sw.js` is a static file, for which the Worker does not even run. The deploy of `preview` gets it from the variable of the repository. That of `production` is of story 1.6 (D-E09-16).
- **R517. What that worker does**: it asks for nothing, keeps nothing, calls `skipWaiting`, and on activating deletes **every** cache of the origin, whatever its name, and unregisters. It does not claim. It leaves every request alone. It goes away also if Cache Storage fails (R528).
- **R518. What is seen.** Nothing: the page that is open goes on, with the network. It takes a few navigations, from one to three with no worker changing meanwhile and more if one is (the review needed four), or coming back to the page with connection. In Casa there may be one reload, as with any version. The page still registers `/sw.js` each time that it loads, and that worker goes away again: in the end there are 0 caches and 0 registrations. Without connection the game does not open any more. With a later deploy without the variable everything is back.
- **R519. Every deploy publishes `/sw.js`**, for ever. Taking it away removes nothing from any device: the browser would get the page, refuse it and keep the worker that it has.

## The installed game

- **R520. The line under the code** (E09-REQ-34, 35; D-E09-05). `askForCode`, as text, right under the field and over its notice and «Entrar», while the screen is «Código de Familia» and the game was opened from its icon: the signal `standalone` of R445, in any system. Not in a tab, also if the game has just been installed from it (PINNED). It stays with an error, with a limit and without connection. It is part of the description of the field (`aria-describedby`), is not a live region and is not a control. At 360×740, 320×480 and with less motion, nothing is cut or scrolls sideways. Nowhere else does it appear.
- **R521. The session** (E09-REQ-35, 36; AD-85). With a session, the installed game opens in Casa, or first in «Mientras no estabas», without asking for a code or a PIN. Being installed only changes what is painted: it is never sent.

## What is kept, and what never is

- **R522. On the device** (E09-REQ-33; INV-6). One cache, with the files of a public build, the same for everybody: no name, code, PIN, session, Carogotchi or day. «Salir», another profile or another Family change nothing in it, and there is nothing to delete then. The worker uses neither IndexedDB nor messages, and the page writes no new key anywhere.
- **R523. Nothing is told** (AD-86): neither to the server nor to the console, of the worker, its version, its failures or its switch-off.
- **R524. Portable** (AD-22). `src/sw/` and `scripts/sw/` use web standards, Node and Vite. Nothing of Cloudflare is named in them.
- **R525. No `import()`** in `apps/web/src`, but one that deals with its failure (E09-REQ-45). Today there is none, and a test says so.

## For the tests

- **R526 (PINNED). Texts and names.** `LABELS.askForCode` is «¿No tienes el código? Pídelo a quien lleva el clan». The rest are of before: `offline`, `actionFailed`, `retry`, `familyCodeField`. The two tests with `@ci` are called «el service worker no guarda ni sirve respuestas de `/api`» and «la aplicación abre sin red y muestra la banda», with those words.

## The seams

**Pure, in Node.** From `../../../../web/` of `node/install/`:

```ts
// scripts/sw/build-line.ts
interface SwBuild { version: string; precache: readonly string[]; disabled: boolean }
PRECACHE_MAX_BYTES: 786432
CONTENT_TYPES: Record<string, readonly string[]>
cacheNameOf(version: string): string
writeWorker(build: SwBuild, code: string): string
readWorker(text: string): { build: SwBuild; code: string }
// scripts/sw/list.ts, compile.ts and plugin.ts
swBuild(files: ReadonlyMap<string, string | Uint8Array>, code: string, disabled: boolean): SwBuild
workerCode(): Promise<string>
serviceWorker(disabled: boolean): Plugin
// src/app/reload-rules.ts
interface HomeNow { free: boolean; retrying: boolean; untold: number; installing: boolean }
mayReload(signals: { home: HomeNow | undefined; pendingPosts: number; online: boolean }): boolean
// src/features/install/install-state.ts
INSTALL_WAIT_MS: 60000
isInstallUnderWay(state: { asking: boolean; acceptedAt: number | undefined; now: number }): boolean
```

**For the web**: `registerServiceWorker(canReload: () => boolean): void`, `letReload(homeNow: () => HomeNow): () => void`, `canReload(): boolean`, `pendingPosts(): number` and `isInstalling(): boolean`. The worker is one script without imports, so it has its own copy of `CONTENT_TYPES`: a test installs a file of each extension.

**The worker in Node**, `node/install/worker-support.ts`. It runs the very code that the build publishes, with a false `self`, `caches` and `fetch`:

```ts
startWorker({ build, network, storage }): Promise<WorkerWorld>
network: (path: string) => Answer | Promise<Answer> // throws: a network error; never ends: silence
Answer: { status?; contentType?; body?; type?; redirected? } // 200, HTML, '', 'basic' and false
storage?: 'refused' | 'full'
WorkerWorld: {
  kept: Map<cache, Map<path, text>>; asked: { method; path; cache }[]; calls: string[];
  install(): Promise<void>; activate(): Promise<void>;
  request(path, { method, mode, client }): Promise<Response | 'untouched'>;
}
```

`request` takes a whole address for another origin. `client` is the page that asks or, in a navigation, the one that it opens (R545). For the 4 s, `vi.useFakeTimers()`. It has no lifecycle of its own: it does not start `activate` after `install`, and who installs a second version passes it what the first one kept.

**In the browser**, `e2e/support/service-worker.ts`. Only against the built output:

| Helper                                                                | What it does                                                                                                                                                                                                        |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `waitForWorker(page)`                                                 | Until an active worker controls the page and none is on its way. Before anything else, also before going offline                                                                                                    |
| `workerState(page)`, `cachesOf(page)`                                 | The controller and the registrations; each cache with its paths                                                                                                                                                     |
| `watchApi(page)`                                                      | Each answer of `/api` from then on, with `fromWorker`                                                                                                                                                               |
| `withRegister(page, 'absent' \| 'undefined' \| 'rejects')`            | R486. Before the first `goto`                                                                                                                                                                                       |
| `comeBack(page)`                                                      | Coming back and nothing else. `comeBackToTheApp` sends `focus` and `online` too: it is for R508. It leaves `visibilityState` as the browser has it: redefined, in WebKit the `register` of the next page never ends |
| `countLoads(page)`                                                    | `now()` and `expect(count)`: how many documents have loaded from then on                                                                                                                                            |
| `deployTest`                                                          | The `test` with `deployments`, whose `baseURL` is that of the deploys. It needs its own `deployTest.use({ serviceWorkers: 'allow' })`                                                                               |
| `deployments.deploy({ letter, disabled, missing, halfWay })`          | From then on there is another version: that letter, from `a` to `f`, 12 times                                                                                                                                       |
| `deployments.holdNavigations(held)`                                   | Navigations without an answer: the 4 s                                                                                                                                                                              |
| `deployments.hold(which)`                                             | The same for what `which` says: with `() => true`, a network that never answers anything                                                                                                                            |
| `deployments.arrivals`                                                | What has reached the server, in order: how to tell that nothing is sent twice, or that the network was not asked                                                                                                    |
| `deployShown(page)`, `cacheOf(letter)`, `waitForDeploy(page, letter)` | Which deploy the page on the screen is of (`null`: the built one), the cache of each one, and waiting for it to take over                                                                                           |
| `reloadUntilGone(page)`                                               | The switch-off: reloads, 5 times at most and never with a worker changing, and gives how many                                                                                                                       |

Without connection, `page.context().setOffline(true)`: it cuts the requests of the worker too. Do not open a CDP session in the same test.

**A new version with one build.** `deployments` is a server of Node in front of the real one: pages, files, headers and `/api` are those of the built output, with its cookies. It changes only the first line of `/sw.js` (`readWorker`, `writeWorker`) and puts `<meta name="deploy">` in the page, which is how a test sees which page it has. `missing` makes a path of the list answer the page, and `halfWay` makes the page name an asset that is not in the list: two versions that must not get installed. Nothing is built twice, and the database is that of the worker of Playwright, so `freshClanAdmin`, `enterAs` and the seeds work as always.

**What does not work**: `page.route` sees the requests to `/api`, and none that the worker sends. The emulation of `display-mode` by CDP does nothing: `asInstalled`. Going back to Casa after «Instalar» waits with `touchReady` (R478).

## Where each rule can be tested

| Only in Node, with the false browser                                                                                                                                                                     | Only in the browser, on the built output                                                                                    | Only a person                                                            |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| R487 to R491; the calls and their order of R492 to R494; `opaque`, redirected and each type of R499; the 3999 ms of R496; R501; the tables of R504 and R506; R516 by the text of `ci.yml`; R524 and R525 | R482 and R483 as they are served; R485, R486; that it takes over (R493), R502, R503, R508 to R510; R512 to R514; R518; R522 | The two phones, a real deploy, the edge, Safari: see «Not testable here» |

## Tests to write

### Node

| File                                 | What it has                                                                                                                                                                  | E09-REQ          |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `node/install/precache-list.test.ts` | R484 with `writeWorker` and `readWorker`; R487 to R491, every row, with 786 432 and 786 433 bytes and an accent, which has two; each file of `apps/web/public` has its type  | 21, 24, 37       |
| `node/install/worker.test.ts`        | R492 to R501, R517 and R545 with `startWorker`: each row of R495 with a neighbour (`/api`, `/apis`, `/api/x` as a navigation, `HEAD`); each refusal of R499; every extension | 23 to 28, 31, 33 |
| `node/install/reload-rules.test.ts`  | R504: all that holds, and each signal alone against it; R506: 0, 59 999 and 60 000 ms, and the clock put back                                                                | 42               |
| `node/install/pending-posts.test.ts` | Of the convergence. R507 and R529: each way in which a `POST` ends, and no read; R504: the gate asks at that moment                                                          | 42, 43           |
| `node/install/web-files.test.ts`     | R482 by the text of `_headers`, R483; R524, R525                                                                                                                             | 30, 45           |
| `node/ci-workflow.test.ts`           | R516: the step that builds `preview` gets `vars.SW_DISABLED`, and it comes before the deploy                                                                                 | 44               |

**Mutations worth trying** once it is built: `/api` checked after the navigation; `startsWith('/api')` without the bar; a `HEAD` answered; the answer of a navigation kept; the type of `/assets/` not checked; `skipWaiting` before the list is whole; the cache of before deleted on installing; no `claim`; the failure of `caches.open` not caught; `_headers` out of the version; the first `controllerchange` counted; the count of `POST` not taken down when one fails; `letReload` not stopped as Casa closes; `asking` forgotten; reloading with `focus`.

### Browser, `e2e/specs/service-worker.spec.ts`

| Test                                                                                                                                                                                                     | Tag   | E09-REQ        |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | -------------- |
| «el service worker no guarda ni sirve respuestas de `/api`»: with a session and `waitForWorker`, `/api/me` and `/api/health` answer 200, `fromWorker` is false in all, and no cache has a path of `/api` | `@ci` | 25, 33, 38     |
| «la aplicación abre sin red y muestra la banda»: R512, from the first visit, and the code after the connection comes back                                                                                | `@ci` | 32, 39         |
| `/sw.js` as it is served, and no error in the console                                                                                                                                                    | –     | 30             |
| One cache, by its name, and its paths are those of `readWorker`; the first load is controlled without reloading                                                                                          | –     | 23, 24, 40     |
| The three ways of `withRegister`, with a care done and coming back                                                                                                                                       | –     | 22             |
| An asset that does not exist is not kept; a `POST` reaches the server once, and a login refused or cut, too; `/api/none` in the address bar                                                              | –     | 25, 28         |
| A navigation without an answer, and `sprites.css` neither, is painted at 4 s, and does not open before 3.5 s; with nothing answered at all too, and with its own files once the network is back (R545)   | –     | 26             |
| A new version: the first return changes the cache, and the second one reloads, once, and shows the first Carogotchi; `focus` and `online` do not                                                         | –     | 24, 29, 40, 42 |
| It does not reload with a `POST` held, in «Yo», in Mochila, with a sheet open, with «Reintentar», without connection, with the dialog open and just accepted; and it does once that is over              | –     | 42, 43         |
| `missing` and `halfWay`: the version of before stays, and it still opens without connection                                                                                                              | –     | 23, 28         |
| The switch-off: with reloads and by coming back, and a later deploy brings it back                                                                                                                       | –     | 31, 40         |
| With a session and without connection: no name on the screen; back with connection, Casa. After «Salir» the cache is the same                                                                            | –     | 32, 33, 36     |
| In the dev server nothing is registered. `test.skip(builtOutput)`                                                                                                                                        | –     | 22             |

In `e2e/specs/install.spec.ts`, against the dev server too: the line of R520 with `asInstalled` and `asIos(page, { installed: true })`, not in a tab, not with a pass, with an error and without connection; and R521 with a session. Its layout at the three sizes has `@desktop`.

## The tags and the gates

- **`@ci`: two, and no more** (the whole quota of the epic). They need only one visit and one session: about 1 s and 0.5 s, measured. They run in `pnpm e2e:ci` with the others, on the server of `pnpm preview`, in whichever shard gets the file, and use no `deployments`.
- **`@desktop`**: none in `service-worker.spec.ts`. The layout of R520 has it.
- **The gate of this story** is `pnpm e2e` **and**, because that one skips almost all of this file (D-E09-12):

```bash
E2E_TARGET=preview pnpm --filter @caromagotchi/e2e exec playwright test specs/service-worker.spec.ts
```

It serves the built output on the ports that follow `CARO_PREVIEW_PORT`. One suite at a time. A run of CI by hand with `full` runs it too, in both projects.

## What changes of earlier stories

| What                                                                                 | Who   | Why                                                                                                    |
| ------------------------------------------------------------------------------------ | ----- | ------------------------------------------------------------------------------------------------------ |
| `README.md`, «Which browser tests run»: the exception of the offline band            | Done  | E09-REQ-39                                                                                             |
| `node/art/repository.test.ts`, «the generator has no dependencies»                   | Done  | It looked at all of `apps/web/scripts`. What E03-REQ-12 says is of the art: `scripts/sw/` imports Vite |
| `node/install/web-files.test.ts`, «no service worker comes before story 9.2»         | Tests | It still passes, because `sw.js` is never in `public/`: its name has to say that                       |
| `node/portability.test.ts`, E01-REQ-125: «only one module of the web sends requests» | Done  | R527: the worker is not the page                                                                       |
| R442 of 9.1, «no service worker», and R464, «a cache»                                | –     | The page still has no script for it. A cache has the shell, and still nothing of installing            |

No other test should change: all of them block the worker. One that breaks and is not here is a fault of the track that broke it.

## Where the documents disagree (PINNED)

As they were before this commit, which also puts the design in line with the first five rows.

| Where                                                                | What holds here                                                                                  |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| The design: `SwBuild` and the maximum are in `list.ts`               | In `build-line.ts`, which is complete and which the browser tests import too                     |
| The design: `swBuild` looks at the types «of `sw.ts`»                | A script without exports cannot give them: `CONTENT_TYPES`, and a test that both agree           |
| The design: `letReload` gets a boolean                               | It gets `HomeNow`, so that the rule is in one pure function                                      |
| The design: a test serves `dist/client` with a server of its own     | It goes in front of the real one, so that the headers, the fallback and the API are not imitated |
| The design: a failure of the cache while answering is not dealt with | R501                                                                                             |
| E09-REQ-42: «ninguna acción ni entrada con PIN en curso»             | R504. A PIN is never asked for in Casa                                                           |

## Requirement → who builds it and who tests it

| E09-REQ        | Rules                  | Built by              | Tested in     |
| -------------- | ---------------------- | --------------------- | ------------- |
| 21, 37         | R484, R487 to R490     | Done; web (`swBuild`) | Node          |
| 22             | R485, R486             | Web                   | Browser       |
| 23, 24         | R491 to R494           | Web                   | Node; browser |
| 25, 28, 33, 38 | R495, R499, R500, R522 | Web                   | Node; browser |
| 26, 27         | R496 to R498           | Web                   | Node; browser |
| 29, 42, 43     | R502 to R510           | Web                   | Node; browser |
| 30             | R482, R483             | Done                  | Node; browser |
| 31, 40         | R516 to R518           | Web                   | Node; browser |
| 32, 39         | R512 to R514           | Web                   | Browser       |
| 34 to 36       | R520, R521             | Web                   | Browser       |
| 41             | –                      | –                     | A person      |
| 44             | R516                   | Done                  | Node          |
| 45             | R525                   | Done                  | Node          |

## Not testable here

In `docs/process/pasos-humanos.md`, E09, steps 6 to 10 and 13:

- That a phone keeps the session after installing and after a deploy (E09-REQ-41).
- The update, the opening without connection and the switch-off on a real Android and a real iPhone. The automatic tests are of Chromium.
- That the edge of Cloudflare serves `/sw.js` with `no-cache`.
- How long the browser takes to send `appinstalled` on a real Android (the 60 s of R506), and a private window.

## For the product owner

- **D-E09-24** has to be reviewed.
- **Who never comes back in Casa.** Somebody who always leaves the game open on the Muro or the Clan keeps the old version until they open it again or come back in Casa. **A**: as it is (D-E09-04). **B**: reload on the other tabs too, which would take the person to Casa and lose their place. Recommendation: A, because Casa is where almost everybody comes back to. Nothing waits for it. Built as A (the orchestrator, 2027-01-01); the question stays open.
- **The way back after the system has emptied the cache** (R532) is not a question: it is accepted, and is here to be known.

## Rulings of the convergence

R527 to R531 by the orchestrator, on 2027-01-01. Decidido por el orquestador; pendiente de revisión del responsable de producto. R532 and R533 come from the convergence itself, on architecture grounds. The orchestrator has confirmed R532 and overruled R533, which R537 replaces.

- **R527. `fetch` has two places in the web** (E01-REQ-125). The worker is not code of the page, sends no `POST` and has to call `fetch`. So the scan of `portability.test.ts` leaves out `apps/web/src/sw/`, as `biome.json` does, and nothing else. Another test says that `fetch(` is only in `app/api-client.ts` and in `sw/sw.ts`.
- **R528. A storage that fails does not keep a worker alive** (R494, R517). If Cache Storage is refused, or one cache cannot be deleted, the switched-off worker deletes those that it can and unregisters all the same. Otherwise a device with a broken storage could never be switched off. In the same way a usual worker takes the pages (`claim`) although it cannot delete the caches of before.
- **R529. Which `POST` hold the reload** (R507). Every one that is on its way, whatever screen sent it: also one whose answer nobody waits for any more, as a care after its 10 s or a visit that has been left, because the web does not cut those. One that the web has cut (`AbortSignal`), as an adoption when Casa closes, does not count from that moment, whether or not the server has carried it out.
- **R530. The same 4 s for what has no hash** (R496, R498). Amended after the check on `preview`. It said that only a navigation had the 4 s, because only it would leave the screen blank, and that was wrong: `/sprites/sprites.css` holds up everything that is painted. An icon, a sheet, the styles of the sheets and the manifest have the 4 s of a navigation too, each from the moment that it is asked for, whatever page asks. It is for a page that the network has given before going silent, and for one of the cache of which the worker has lost the memory (R545).
- **R531. What the build says as it breaks** (R489, R490). Without `index.html` it throws, and its words are free. With too much weight both figures are in the text, with or without a separator of thousands.
- **R532. An emptied cache comes back with the next version** (R496, R500, R501). If the cache is deleted with the worker still there, what is under `/assets/` is kept again as it is asked for, but neither `/` nor the icons and the sheets are, so the game does not open without connection until the next version. It stays so. `/` is the same for everybody and has no cookie, but the page that the network gives can be of a newer version than the worker: kept in its cache, it would name files that the cache does not have, and a page that opens without its code is worse than that of the browser. Keeping it alone would not bring the sheets back either. And when a browser makes room it usually takes away the worker with its cache, and the next opening with connection installs both.
- **R533. What an old shell takes of a newer API** (R511). **Replaced by R537**: what follows is how it was until the fix pass. The answers made since E02 leave out a key that they do not know (AD-44), so a page that is open goes on. Those of E01 are strict: with one key more in `Me`, in the profiles or in the lists of the admins, a page of before says «No ha podido ser» until it changes. AD-44 says so of `Me`, and nothing changes here. But an installed game stays open for weeks: who adds a field to one of them first deploys a web that accepts it, and the field in a later deploy.

## Rulings of the fix pass

Of 2027-01-01, after the security review and the browser QA. Decidido por el orquestador; pendiente de revisión del responsable de producto, but for R543, which is a decision of the product owner.

- **R534. The old page takes nothing once it has been decided** (R504, D-E09-26). From the instant that the page decides to reload until the new one comes, up to some 4 s, it is `inert`: no touch, no key and no focus. No `POST` leaves either: `apiPost` fails without sending. Nothing of it is seen. If the new page has not come after 8 s (without a copy, R532, the worker waits for as long as it takes), the page stops asking for it, with `window.stop()`, goes back to how it was, its focus included, and the next return tries again.
- **R535. The server has to be there** (R504, D-E09-25). `navigator.onLine` is also true on a network without internet. So before it reloads the page asks for `/api/health`, which the worker never answers, through `api-client.ts` as any read (R527). It reloads only if that answers well within 4 s. No answer, no connection, any error and a page of somebody else in its place count as the server not being there: nothing changes and the next return tries again. Without the API the new page could not show Casa either. `canReload()` is asked again at the instant of reloading. If there is a touch or a key meanwhile it does not reload, because it would eat the touch or show Casa as it was before that care. What would open by itself over Casa (R349) waits for the answer, and if the page reloads it is the new one that opens it. Not covered: a site that gives the API and fails only with the page.
- **R536. The loading screen that has failed may reload too** (R504, D-E09-27). When the game cannot find out who is there («No ha podido ser» with «Reintentar»), coming back reloads as in Casa if there is a new version: nothing has been written there. With the same conditions, and not while a login or a new profile without an answer may have left a session open, which has to be closed first. The first read of Casa that fails is not this.
- **R537. The web leaves out what it does not know in every answer** (R511, AD-44; in the place of R533). The schemas of E01 in `packages/contracts` stay strict, and with them the tests hold the API to what it sends. The web reads those answers, and the `details` of a refusal, with `tolerant(schema)` (`packages/contracts/src/tolerant.ts`): the same rules without refusing a key more, however deep. Requests are strict, as always. `node/web-answers.test.ts` fails if the web reads an answer with a schema that is strict anywhere.
- **R538. An install that fails costs little** (R492). It goes in order: the room, the page, and the rest in groups of six that stop at the first failure. With less room than 786 432 bytes, as `navigator.storage.estimate()` says it, nothing is asked for. A browser that cannot say, or that fails to, tries. It is still all or nothing, and it is still tried again at each return.
- **R539. A page that names no file of `/assets/` is not that of the game** (R492): a network with a page of its own, or a filter, can answer 200 with HTML. It is not installed.
- **R540. The storage has 3 s** (R494, R501, R517, R528). On activating, the switched-off worker unregisters at once and deletes the caches at the same time. A usual one deletes first and then takes the pages. A storage that never answers holds neither of them for more than 3 s.
- **R541. A cache deleted while it is being filled is not taken for whole** (R492, R494). With two deploys seconds apart, the one that takes over deletes the cache of the one that is being installed. That one looks for its cache before it ends and, if it is not there, fails, and the browser tries again at the next return.
- **R542. After a forced reload the next version counts** (R503). The page has no worker then, although there is one: the page takes that one as the one of before. If it is that same one that takes the page, nothing has changed.
- **R543. The sign of a warning is a drawing** (D-E09-28, of the product owner). Where the web painted a «!» as text it paints `warning` of DESIGN.md at ×1, 6 px before the words, hidden from a screen reader as before: in `WarningCard` and the toasts, in «Solo se ve ahora», in a low meter and in «Código sin cambiar». «✓» and «✕» are still text.
- **R544. The line under the code is balanced** (R520): where it takes two lines, neither is left with its last words alone.

## Ruling of the check on `preview`

Of 2027-01-01, after the defect of the blank screen. The orchestrator asked for the fix and the rule was chosen in it; pendiente de revisión del responsable de producto.

- **R545. A page of the cache takes its files from the cache** (R496, R498, R514). When the worker answers a navigation with its copy of `/`, because the network has failed or has said nothing in 4 s, it remembers which page it was (`resultingClientId`). From then on what that page asks for of row 7 of R495 is the copy, at once and without asking the network. What has no copy goes on as in R498. No other page is touched by it. It is kept in the memory of the worker and nowhere else.

What each page gets, and why it cannot be of two versions:

| The request                             | From a page of the network                                                                            | From a page of the cache                                                           |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `/assets/…`                             | The copy or, without it, the network. The hash is the version: they cannot be mixed                   | The same                                                                           |
| `/sprites/sprites.css`, `/sprites/…png` | The network, as the page. The copy, which may be of the version before, only if it fails or after 4 s | The copy: one install has kept it with the page, and both go together (R492, R494) |
| `/icons/…`, the manifest                | The same. They hold nothing up and the game paints none                                               | The copy                                                                           |
| `/sw.js`                                | The network. It is never kept, and the browser looks for a new worker without going through this one  | The same                                                                           |

- **Why not the copy first for every page.** The first opening after a deploy has the page of the network and still the worker of before: its new code would be painted with the old sheets, with a healthy connection, at every deploy that changes one.
- **Why not only the 4 s for each file.** They would start once the page has used up its own: 8 s without anything on the screen and up to 12 s with the sheets. It is what is left where R545 cannot be: a browser that does not say `resultingClientId`.
- **What can still be mixed**, as before this rule: a page of the network that is newer than the worker, if one of these files fails or takes more than 4 s; and a page of the cache, if another version takes over or the browser stops the worker while the page is open. It lasts until the next opening.
- **What is seen that was not**: a page opened from the cache goes on with its own drawings when the connection comes back, although there are newer ones, until it is opened again or reloads (R504).

## Accepted, and noted

- **A sheet, an icon or a policy of another version in the cache** (review L2). Half way through a deploy the new `/sw.js` can meet an old `/sprites/…` or `/icons/…`, whose names have no hash, or the page with the old `_headers`. It is kept under the new version, is seen only without connection, and lasts until the next version. To tell them apart the list would need a hash of each file, and the edge may rewrite the page: not a small fix.
- **Two deploys seconds apart** (review L8). After R541 what is left is the instant between that last look and the end of the other worker's deletion. Then the game does not open without connection until the next version, as in R532.
- **The silent reload renews the 30 minutes of the session** (review L5; R509, AD-14), because it opens the game as anybody would. Once for each version at most.
- **An address of the API written in another way** (review I1), `/%61pi/health`, goes through the worker and is never kept: it is redirected and JSON has no type in the table. R500 speaks of the path as it is written.
- **`Service-Worker-Allowed: /`** (review I4) adds nothing to the scope that `/sw.js` has by its place, and widens nothing.
- **A late `keep` of an old worker** (review I5) can create its cache again. The next version deletes it.
- **«Regalar» without connection** in the sheet of an item stays enabled (QA). It only leads to «Ir al Clan». It is of before this story.
- **The worker costs no time that can be measured** (QA). With each request held for 150 ms in the server, which delays the page and the worker alike, the medians of a warm reload are those of a page without a worker: first answer at 165 ms, `DOMContentLoaded` at 344 ms against 347 ms and the last read of the API at 682 ms against 678 ms. The 100 ms of the QA came from looking at the page from outside, or from an emulation that slows the two in different ways.
