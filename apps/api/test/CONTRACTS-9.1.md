# Contracts for the three tracks – story 9.1

What the tracks of story 9.1 share: «El juego se instala desde el navegador», E09-REQ-01 to 20. The design is `arch-epic-caromagotchi-instalable.md` (AD-80, AD-81, AD-84 to AD-86), the texts are in `EXPERIENCE.md` («Poner en la pantalla de inicio», «Hoja "Ponlo en tu pantalla"», «Tarjeta para instalar», «Después de instalar» and the rows and bullets with E09) and the anatomy and the drawings in `DESIGN.md`, «Instalación (E09)». D-E09-01 to D-E09-23 hold here. The contracts of earlier stories still hold except for «What changes of earlier stories». The test track does not read `apps/*/src` nor `apps/web/scripts` beyond what this file names.

- **There is no API**: no route, table, action or schema is new, and there is no `contract.yaml`. This file is here because the other ones are.
- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that the tracks agree.
- The rules go on from those of 8.3, **R436** to **R481**, so that a number names one rule in the whole project. A rule that says «amended» is not as it was in the first commit of these contracts: [«Rulings of the convergence»](#rulings-of-the-convergence) and [«Rulings of the fix pass»](#rulings-of-the-fix-pass) say why.
- The **offer** is a `beforeinstallprompt` of the browser, and its **dialog**, what `prompt()` opens. The **row** is that of «Yo», the **card** that of Casa and the **sheet** the one with the steps of iOS. The **mode** is what `installModeOf` gives. The **view** is what can be seen of the page (R461). To **hold** is to drop touches for 400 ms, never the keyboard (`holdTabs`, `HELD_WITH_TABS`).

Of story 9.2: the service worker, its block of `_headers`, opening without connection, the silent reload and the line under «Código de Familia». Text at 200 % is not a requirement (D-E05-47).

## The rulings

Of 2027-01-01. Their whole text is in the design. Each one: Decidido por el orquestador; pendiente de revisión del responsable de producto.

| Decision | What it says                                                                                      | Rules      |
| -------- | ------------------------------------------------------------------------------------------------- | ---------- |
| D-E09-21 | The card counts as seen only when at least half of it has been in the window (UXQ-162)            | R461, R462 |
| D-E09-22 | After the silent reload the first Carogotchi shows (UXQ-163). Only recorded: 9.2 pins it          | –          |
| D-E09-23 | Installing is offered from the first day in production (UXQ-164). Nothing here waits for a switch | R450, R458 |

Decided before and built here: D-E09-14 (what opens by itself does not spend the card), D-E09-15 (the sheet without «Cerrar»), D-E09-18 (the art), D-E09-19 (where the card goes) and D-E09-20 (where it is told that it is installed).

## Who writes what

No file is in two tracks. Each track formats only its own.

| Track      | Files                                                                                                                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Art**    | `apps/web/scripts/**`, `apps/web/art/**`, `apps/web/public/icons/**` and `docs/art/hoja-de-contacto.png`                                                                                                                                    |
| **Web**    | `apps/web/src/**`, but for the two files of the last row                                                                                                                                                                                    |
| **Tests**  | `apps/api/test/**` (this file and `README.md` included) and `e2e/**`                                                                                                                                                                        |
| **Nobody** | `index.html`, `public/_headers`, `public/manifest.webmanifest`, `public/sprites/**`, `src/scene/manifest.ts` and `src/app/install-icon-maps.ts` of `apps/web`, every `package.json` and what the next table calls complete: it is escalated |

**The test track works in its own worktree and runs no browser test** (`docs/process/epic-loop.md`): its spec files pass the type check and `playwright test --list`, and run for the first time when the tracks meet. The product owner approved the art (UXQ-95) on 2027-01-01, before the push.

## What this commit has

| Complete: it only changes by escalation                                                                                            | Without logic                                                                                           |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| The manifest, the metadata of `index.html` and the two blocks of `_headers` (R436, R441, R442)                                     | `useInstall` and `onInstalled` of `features/install/install-store.ts`: the mode is always `unsupported` |
| `features/install/install-state.ts`: every function and `INSTALL_KEYS`                                                             | `buildArt`, `writeArt` and `checkArt`: they do not know `public/icons/` yet (R439)                      |
| `app-icon.art.txt`, which `loadSources` demands and gives as `icon`, `scaleIcon`, `APP_ICONS` and the four PNG, made with them     | `art:sheet`: it does not show the three drawings yet (R440)                                             |
| `app/install-icon-maps.ts`: `INSTALL_SHARE` and `INSTALL_ADD`                                                                      |                                                                                                         |
| The `LABELS` of story 9.1, `e2e/support/install.ts`, `serviceWorkers: 'block'` and the `app-icon.art.txt` of `node/art/support.ts` |                                                                                                         |

## The files

- **R436. The manifest** (E09-REQ-01, 02; AD-80). `/manifest.webmanifest` has exactly these keys: `name` and `short_name` «Caromagotchi», `lang` `es`, `start_url` and `scope` `/`, `display` `standalone`, `theme_color` `#E4685D`, `background_color` `#F3DFC1` and `icons`. There is no `orientation`. Its icons are the first three of R437, each with `type` `image/png` and `sizes` as its PNG measures: `any`, `any` and `maskable`.
- **R437. The icons** (E09-REQ-05). `scaleIcon(grid, scale, size)` enlarges each pixel to a square of `scale`, without mixing colours, puts it in the middle of a square of `size` and fills with `R` every `.` and the margin. It throws if the margin is negative or not whole. `APP_ICONS` has the four, in this order. None has a transparent pixel.

| File in `public/icons/`    | `scale` | `size` | Margin |
| -------------------------- | ------- | ------ | ------ |
| `icon-192.png`             | 6       | 192    | 0      |
| `icon-512.png`             | 16      | 512    | 0      |
| `icon-maskable-512.png`    | 12      | 512    | 64     |
| `apple-touch-icon-180.png` | 5       | 180    | 10     |

- **R438. The drawing** (E09-REQ-02, 04). `app-icon.art.txt` is the map of `DESIGN.md`, letter by letter: header `# art v1 icon`, one section `[icon]`, 32×32, with `K C L F G B` and `.`. The corner of a pixel that is not `.` which is farthest from the point (16, 16) is at 17 or less, and some corner is at exactly 17. A test says so, and not `art:check`, whose rules 2 to 9 are of the Species (PINNED). Without the file, or with another size or a letter that is not of the legend, `loadSources` throws an `ArtSourceError` of rule 1, and `art:check` fails.
- **R439. The generator** (E09-REQ-05 to 07; AD-81). `buildArt` also gives the four files, by their path from `apps/web`, and twice the same bytes. `writeArt` writes them in `public/icons/`, creates the folder and removes from it what is not generated. `checkArt` says `apps/web/public/icons/<file>: ` and, as for the sheets, `is missing`, `differs from what is generated` (by its pixels) or `is not generated`. Its budget of weight still counts only `public/sprites/`. On this repository `pnpm art:build` changes no file.
- **R440. The contact sheet** (D-E09-18). `pnpm art:sheet` adds one line of cells at the end, after that of the Muro: `scaleIcon(icon, 1, 32)`, so that it is seen on its coral, `INSTALL_SHARE` and `INSTALL_ADD`, each in the middle of its cell. `contactSheet` and `writeContactSheet` keep their signatures: the line is one more of `more`, which the command gives (PINNED). The committed sheet has it. The two maps are those of `DESIGN.md`, letter by letter, 16×16.
- **R441. The headers** (E09-REQ-08; AD-84), which only the built output applies:

| Path                    | `Cache-Control`         | `Content-Type`              |
| ----------------------- | ----------------------- | --------------------------- |
| `/manifest.webmanifest` | `no-cache`              | `application/manifest+json` |
| `/icons/*`              | `public, max-age=86400` | `image/png`                 |

Both keep those of `/*`, and the CSP is the one of before: it has no `manifest-src`, because no browser asks for it. A path that does not exist answers 200 with the page, and here with the type of the manifest: a test reads the body, never only the status or the type.

- **R442. The page** (E09-REQ-03). In the `head`: `viewport` with `width=device-width, initial-scale=1, viewport-fit=cover`, `theme-color` `#E4685D`, `mobile-web-app-capable` `yes`, `apple-mobile-web-app-title` «Caromagotchi», `link rel="manifest"` to `/manifest.webmanifest` and `link rel="apple-touch-icon"` to `/icons/apple-touch-icon-180.png`. Nothing else is new: there is no script, no start image of iOS (D-E09-06) and no service worker.
- **R443. Safe areas** (amended by R473; E09-REQ-09), with `withNotch(page)`, 47 px above and 34 below:

| What                             | Where it is                                                                                                            |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| A screen without the band        | Its first control starts at 47 px or lower                                                                             |
| The band «No hay conexión»       | It starts at 0 and its background covers the 47; its words and its icon are under them. It is 47 px taller than before |
| A screen with the band           | Its first control is as far under the band as without a notch, 12 px at least                                          |
| The segments, with the page down | Right under the band or, without it, at 47 px                                                                          |
| The bar of the tabs              | At the bottom; its five buttons end 34 px over the edge or higher                                                      |
| The pad of the PIN               | Its last row of keys ends 34 px over the edge or higher                                                                |
| The sheet                        | «Entendido» ends 34 px over the edge or higher                                                                         |
| With 47 px at the left and right | No control and no word of any of them is in those 47 px                                                                |

Without insets nothing moves by a pixel from where it was.

## Which browser it is

- **R444. The mode** (E09-REQ-10, 13, 15). `installModeOf` gives the first that holds:

| Mode          | When                           | The row                           | The card     |
| ------------- | ------------------------------ | --------------------------------- | ------------ |
| `installed`   | `standalone` or `installedNow` | None                              | None         |
| `available`   | `hasPrompt`                    | The words and «Instalar»          | If it is due |
| `ios`         | `isIos`                        | One button, which opens the sheet | If it is due |
| `dismissed`   | `refused`                      | None                              | None         |
| `unsupported` | Anything else                  | None                              | None         |

- **R445. Where each signal comes from.** `standalone` and `isIos` are read once, as the page starts (PINNED: only a new page changes them).
  - `standalone`: `matchMedia('(display-mode: standalone)').matches`, asked with those very words, or `navigator.standalone === true`.
  - `isIos`: `'standalone' in navigator`, `!('onbeforeinstallprompt' in window)` and `navigator.maxTouchPoints > 0`, all three. Neither the `User-Agent` nor the size of the window is looked at. So Safari on a Mac is `unsupported`. In Safari on an iPhone the row stays also when the game is already installed: the web cannot know.
  - The offer and `appinstalled` are listened for from the moment that `install-store.ts` loads, which `main.tsx` imports before it paints, so also before anybody has a session.
- **R446. The offer** (E09-REQ-11). The web calls `preventDefault()` on each one and keeps only the last, in memory: a reload forgets it. It comes at any moment, and the row or the card come in with it, without taking the focus or being announced. A new one after `dismissed` makes it `available` again.
- **R447. `install()`** (amended by R479), only with an offer. It forgets the offer, calls its `prompt()` once and then waits for its `userChoice`, which is what says the answer: what `prompt()` itself gives is not looked at.

| What happens                                     | It gives    | Then the mode is | It says                              |
| ------------------------------------------------ | ----------- | ---------------- | ------------------------------------ |
| Accepted                                         | `accepted`  | `installed`      | Nothing until R449                   |
| Closed without installing                        | `dismissed` | `dismissed`      | Nothing                              |
| `prompt()` or `userChoice` throws or rejects     | `failed`    | `dismissed`      | `actionFailed`, without «Reintentar» |
| There is no offer, or its dialog is already open | `ignored`   | The same         | Nothing                              |

**While the dialog is open** (`asking`) the mode is still `available` (PINNED: `hasPrompt` also holds until the person answers; otherwise the row would go while «Instalar» has to be sunken). An offer that comes meanwhile takes the place of the one that is open (R479).

- **R448. Installed is for good**, as long as the page is open: with `accepted` or `appinstalled`, a later offer changes nothing (PINNED). A reload looks again.
- **R449. «¡Listo! Ya está en tu pantalla»** (amended by R480; E09-REQ-12, D-E09-20). Only `appinstalled` says it, once for each one, whether or not it came from `install()`: who accepted and has no such event is told nothing. It is a `toast` with its «✓» in a polite live region, for 3 s, as the others.
  - In **Casa**, in its notice and its queue: with something over Casa it waits until that closes.
  - In **«Yo»**, in a notice of its own, the last thing of the page, after «Salir», which comes into view (PINNED: «Guardado» is said far over the row, and here nothing moves when it goes). `actionFailed` of R447 is said there too.
  - With **any other screen** nothing is said, neither then nor on coming back.

## «Yo»

- **R450. The row** (E09-REQ-10, 15). It is right before «Salir», and after everything else. `onHomeScreen` is on the screen once in both modes, and in the other three there is no row, no gap and no explanation. It is for every role.
  - `available`: the words, as text, and «Instalar», a secondary button, whose description (`aria-describedby`) is those words. It goes under them if both do not fit.
  - `ios`: one secondary button, as wide as the page, named by the words. There is no «Instalar».
  - It sends nothing, so it works without connection. It is disabled only while the rest of «Yo» is, which is while an answer of the server is awaited (PINNED).
- **R451. «Instalar»** opens the dialog. Until the person answers, or another offer comes (R479), it is sunken, with `aria-disabled="true"`, and a second touch or key opens nothing. It keeps the focus.
- **R452. Where the focus goes when the row goes away** (amended by R471), only if the button of the row had it: to the control before the row, never to «Salir», and without scrolling. Otherwise it stays where it is. That is «Administrar el clan» for the clan admin, «Mi Familia» for a family admin and the box «Menos movimiento» for anybody else. «Salir» moves up into the place of the row, so «Yo» holds its touches as the row goes (PINNED).

## The sheet

- **R453. What it has** (E09-REQ-13, 14). A modal `dialog` named «Ponlo en tu pantalla», which is its `h2`. Then an `ol` with the three of `installSteps`, in order; `ownDevice`; and «Entendido», primary, as wide as the sheet, **its only button**: there is no «Cerrar».
  - The numbers are those of the list, by its own marker or by a counter (R472), and the text of a step does not have them. Each step has its whole text, and beside it, on the left, a drawing ×2 hidden from the screen reader: `INSTALL_SHARE` in the first and `INSTALL_ADD` in the second. The third has the same gap, empty, so the three texts start at the same place, ±1 px.
  - It never says that the game is installed, nor asks.
- **R454. The ways out.** «Entendido», Esc and the back of the browser close it and do nothing else: the screen is the same one, and the row stays. A touch outside does not close it. It opens with the focus on «Entendido», without scrolling, and the focus does not leave it. On closing, the focus goes back to the row or, if it came from the card, to «Yo» of the header.
- **R455. The double touch** (D-E09-15). «Entendido» holds what was under the sheet, in «Yo» and in Casa, and the bar of the tabs: the second touch neither leaves the session nor cares for anybody. Opening the sheet holds «Entendido» in the same way, because the card was where it is (PINNED): the second touch on «Ver cómo» does not close it unseen. The keyboard never waits, and nothing has `aria-disabled` because of it. Esc and back hold nothing.
- **R456. Layout** (amended by R481) at 360×740, 320×480 and 1280×800: nothing scrolls sideways, each text breaks into lines beside its drawing, every button is 48 px high at least, and «Entendido» can be reached. What does not fit scrolls inside the sheet.

## The card

- **R457. The days** (E09-REQ-16, 18). As the page starts, and each time that it becomes visible again, `install.openDays` becomes `nextOpenDays(readOpenDays(stored), localDay(new Date()))`, in any mode and also without a session: it counts days on which the game was open, by the date of the device and not by the Clan day. It is written only if it changes. What cannot be read counts as no day, and is written over (PINNED).

| Stored                                                             | Today      | Stored after                  | Card, in `ios` and not seen |
| ------------------------------------------------------------------ | ---------- | ----------------------------- | --------------------------- |
| Nothing                                                            | 2027-01-04 | `["2027-01-04"]`              | No                          |
| `["2027-01-04"]`                                                   | 2027-01-04 | The same                      | No                          |
| `["2027-01-04"]`                                                   | 2027-01-09 | `["2027-01-04","2027-01-09"]` | Yes                         |
| `["2027-01-04","2027-01-09"]`                                      | 2027-01-10 | The same                      | Yes                         |
| `["2027-01-04","2027-01-09"]`                                      | 2027-01-09 | The same                      | Yes                         |
| `["2027-01-09"]`                                                   | 2027-01-04 | `["2027-01-09","2027-01-04"]` | Yes: it is another day      |
| `no`, `{}`, `[1]`, `["4 de enero"]`, three days, or twice the same | 2027-01-04 | `["2027-01-04"]`              | No                          |

- **R458. When it is there** (E09-REQ-16): in Casa, with the mode `available` or `ios`, two days and no `install.cardSeen`, whatever that key holds. Also with an egg or without a Carogotchi, and for every role. It comes and goes as those change, also with Casa open. It is not there while Casa has nothing to show yet.
- **R459. Where** (D-E09-19): the last thing of Casa, after the keys, the notice and «Reintentar», in the flow, and before the bar of the tabs also for Tab. No key, nor anything else over it, moves by a pixel when it comes or goes. It does not take the focus, is not announced and does not scroll the page.
- **R460. What it has**: a region named by its `h2`, «Pon el juego en tu pantalla», «Ver cómo», primary, and «Ahora no», secondary, in this order: side by side, or one under the other and as wide as the card if they do not fit. There is no «✕» and no drawing. Both work without connection.
  - **«Ver cómo»** writes `install.cardSeen`, takes the card away at once and does what the row does: the dialog, or the sheet. While a command of Casa is awaited, or an egg is about to be shown, it does nothing and writes nothing, as «Todos» (PINNED).
  - **«Ahora no»** writes it and takes the card away. It always works.
  - With both, the focus goes to «Yo» of the header without scrolling, or to the sheet, and Casa and the bar hold their touches (PINNED: the page gets shorter under the finger).
- **R461. Seen** (D-E09-21). The card has been seen once at least half of its height has been in the view, for an instant, since this Casa opened: `isHalfSeen(card, view)`. The **view** goes from the bottom of the band, or 0 without it, to the top of the bar of the tabs or the bottom of the window, whichever is higher. What is under the bar is not seen (PINNED). It is looked at as the card comes and each time that the page scrolls or the window changes, and not while a sheet or a question is open. Being seen writes nothing by itself and changes nothing on the screen.

| Card       | View      | `isHalfSeen`   |
| ---------- | --------- | -------------- |
| 500 to 600 | 0 to 672  | Yes            |
| 622 to 722 | 0 to 672  | Yes: 50 of 100 |
| 623 to 723 | 0 to 672  | No             |
| 676 to 848 | 0 to 672  | No             |
| -50 to 50  | 0 to 672  | Yes            |
| -10 to 90  | 40 to 672 | Yes: 50 of 100 |
| -11 to 89  | 40 to 672 | No             |
| 100 to 100 | 0 to 672  | No             |

- **R462. Leaving Casa** (E09-REQ-17, D-E09-14). `install.cardSeen` is written if the person leaves Casa with the card there and seen. They leave it only to what `isLeavingHome` says, by a tab, by «Yo» or forward with the browser.

| From Casa to                                                                                                   | Seen | Written                        |
| -------------------------------------------------------------------------------------------------------------- | ---- | ------------------------------ |
| `backpack`, `clan`, `wall`, `carodex`, `me`                                                                    | Yes  | Yes                            |
| The same                                                                                                       | No   | No: it is there on coming back |
| `while-away`, `prize`, `hatch`, `grown`, `new-species`, and the end of the session (`pin`, `profiles`, `code`) | Any  | No                             |
| A reload, closing the page, or another app                                                                     | Any  | No                             |

When Casa opens again with the card still due, it has to be seen again: what was seen before something opened over it does not count (PINNED). So with «Mientras no estabas» over Casa the card is still there after it.

## What is kept, and what never is

- **R463. Storage** (E09-REQ-18). Two keys of `localStorage`, `INSTALL_KEYS`: `install.openDays`, the JSON of R457, and `install.cardSeen`, which is written as `1`. Nobody removes them, neither «Salir» nor another profile: they are of the device. If the browser refuses its storage, to read or to write, there is no card (but for one that was there, which goes once it is answered or spent), nothing fails and the row is as always.
- **R464. Never** (INV-6, AD-86): a request to the server because of installing, its days, its mode or its card; anything of it in an address, a header, a cookie, `sessionStorage`, IndexedDB, a cache or the state of the history; who installed, when, or on what; the offer, or the mode. No word about it goes to the console either.

## Layout, colours and movement

- **R465. Layout** of the row and the card at 360×740, 320×480 and 1280×800: nothing scrolls sideways, no word is cut, and every button is 48 px high at least. Scrolled to its end, Casa shows the whole card over the bar. At 360×740, with two Carogotchis, the card opens out of the view.
- **R466. Forced colours**: the edges of the card, of the sheet and of their buttons are seen, and on a dark page the outline of both drawings has the colour of the text (`inTextColour="outline"`; amended by R476).
- **R467. Less motion** (amended by R477). The row, the card and the `toast` come and go at once with and without it. The sheet comes as every other one: it rises in 200 ms by steps and, with less motion, it is there at once.

## For the tests

- **R468 (PINNED).** How each thing is found:

| What                     | How                                                                                                                  |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| The row                  | The text `onHomeScreen`, whole, in an element of its own or as the name of the button. Once                          |
| «Instalar», «Ver cómo» … | Buttons, by their name                                                                                               |
| The sheet                | The `dialog` of its name                                                                                             |
| A step                   | `listitem` of the only `list` of the sheet. Its text, `[data-install-step]` in it; its drawing, the only `svg` in it |
| The card                 | The `region` of its name                                                                                             |
| The toast                | Its text, in a live region                                                                                           |

- **R469. Texts.** All of them are in `LABELS`, «Story 9.1».

| Label          | Text                                                                                                |
| -------------- | --------------------------------------------------------------------------------------------------- |
| `onHomeScreen` | Poner en la pantalla de inicio                                                                      |
| `install`      | Instalar                                                                                            |
| `installSheet` | Ponlo en tu pantalla                                                                                |
| `installSteps` | Toca Compartir (si no lo ves, toca antes “…”) · Elige “Añadir a pantalla de inicio” · Toca “Añadir” |
| `ownDevice`    | Mejor en tu propio móvil o tableta                                                                  |
| `understood`   | Entendido                                                                                           |
| `installCard`  | Pon el juego en tu pantalla                                                                         |
| `seeHow`       | Ver cómo                                                                                            |
| `installed`    | ¡Listo! Ya está en tu pantalla                                                                      |

`me`, `signOut`, `notNow` «Ahora no», `actionFailed`, `offline`, `lessMotion`, `myFamily` and `administerClan` are those of before. The quotes inside the steps are “ and ”, and none of these texts has a full stop.

- **R470. The real Chromium of the tests is `unsupported`**: it offers nothing by itself. So no test of an earlier story meets the row or the card.

## The seams

**Without a browser.** `apps/api/test/node/install/*.test.ts`, which the project `node` already includes, imports `../../../../web/src/features/install/install-state.ts`, which imports nothing:

```ts
INSTALL_KEYS: { openDays: 'install.openDays'; cardSeen: 'install.cardSeen' }
installModeOf(signals: { standalone; installedNow; hasPrompt; refused; isIos }): InstallMode
localDay(now: Date): string
readOpenDays(stored: string | null): readonly string[]
nextOpenDays(days: readonly string[], today: string): readonly string[]
isCardDue({ mode, days, seen }): boolean
isHalfSeen(card: Span, view: Span): boolean // Span: { top, bottom }
isLeavingHome(to: string): boolean
```

From `../../../../web/scripts/art/index.ts`: `APP_ICONS`, `scaleIcon(grid, scale, size): Grid`, `loadSources(dir).icon`, `buildArt`, `writeArt`, `checkArt` and `encodePng`. In `node/art/support.ts`, `artFiles()` has an `app-icon.art.txt`, `iconText(grid)` writes another one and `realWebCopy()` copies `public/icons`. `INSTALL_SHARE` and `INSTALL_ADD` are in `web/src/app/install-icon-maps.ts`.

**For the web**, `install-store.ts`: `useInstall(): { mode, asking, cardDue, install(), markCardSeen() }` and `onInstalled(listener): () => void`. How Casa tells `Entry` that the card has been seen, and the names of the components, are of the web track. So is the optional property of `Sheet` that leaves out «Cerrar».

**In the browser**, `e2e/support/install.ts`. It was tried against Chromium. The first five come before the first `goto`, and last through a reload:

| Helper                                          | What it stands for                                                                                                                            |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `asIos(page, { installed })`                    | Safari on an iPhone: `navigator.standalone` `false`, 5 touch points and no `onbeforeinstallprompt`. With `installed`, opened from its icon    |
| `asMacSafari(page)`                             | The same without a touch screen                                                                                                               |
| `asInstalled(page)`                             | Opened from its icon on Android or a computer: `matchMedia` says yes to `(display-mode: standalone)`, and any other question is as always     |
| `openedOn(page, ...days)`                       | The days of before; without any, `EARLIER_DAY`, so that today is the second. It does not write over what is there                             |
| `asWithoutStorage(page)`                        | `localStorage` throws                                                                                                                         |
| `offerInstall(page, { fails })`                 | The offer, on the page that is open: `prevented`, `prompts()` and `answer('accepted' \| 'dismissed')`. After a reload it has to be made again |
| `tellInstalled(page)`                           | `appinstalled`. `answer('accepted')` does not bring it                                                                                        |
| `withNotch(page, { top, right, bottom, left })` | The insets, by CDP. Only Chromium                                                                                                             |
| `cardInView(page)`, `scrollToCard(page)`        | How much of the card is in the view, from 0 to 1, and the end of Casa                                                                         |
| `installKept(page)`, `todayOf(page)`            | What is in the two keys, as it is written, and the date there                                                                                 |
| `touchReady(page)`                              | Waits until what is held takes a touch                                                                                                        |

The locators are there too: `installWords`, `installKey`, `stepsKey`, `expectNoRow`, `installSheet`, `understoodKey`, `stepRows`, `stepWords`, `installCard`, `seeHowKey` and `notNowKey`. To come back to the page, `comeBackToTheApp` of `pin-session.ts`. For another day with the page open, `page.clock.setFixedTime` before `comeBackToTheApp`, and never a date of this month written by hand in `openedOn`: a test runs on any day.

## Tests to write

### Node

| File                                 | What it has                                                                                                                                                          | E09-REQ          |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `node/install/install-state.test.ts` | R444: the 32 combinations of the signals; R457, R461 and R462: every row; R458 with each mode; `localDay` in January and in December, just before and after midnight | 10, 13, 15 to 17 |
| `node/install/icons.test.ts`         | R437 to R439: sizes, margins, colours, no transparency, the radius, the map of `DESIGN.md`, the same bytes twice, a pixel changed, a file missing and one too many   | 02, 04 to 07     |
| `node/install/web-files.test.ts`     | R436 against the PNG, R441 and R442 by their text; no service worker and no `manifest-src`                                                                           | 01 to 03, 08     |
| `node/art/install-icons.test.ts`     | R440: both maps against `DESIGN.md`. The line of the contact sheet goes in `contact-sheet.test.ts`                                                                   | 13               |

**Mutations worth trying** once it is built: the order of `ios` and `available`; `isIos` without the touch points; `>` for `>=` in the half; the card measured against the window and not the bar; the date in UTC; `prompt()` called twice; the offer forgotten only after the answer; the key written as the card comes; written by `while-away`; «Salir» with the focus; «Entendido» without holding.

### Browser, `e2e/specs/install.spec.ts`

| Test                                                                                                                                            | Tag        | E09-REQ    |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------- |
| The manifest and the icons as they are served, with their types, fields and headers. `test.skip(!builtOutput)`                                  | –          | 01, 08, 19 |
| The row in the five modes, a Mac and an iPhone with the game installed; an offer after `dismissed`                                              | –          | 10, 13, 15 |
| «Instalar»: sunken, once, accepted, closed and failed; the toast, and where the focus goes for each role                                        | –          | 11, 12     |
| The sheet from «Yo»: what it has, the keyboard, Esc, back, the focus and the double touch over «Salir»                                          | –          | 13, 14     |
| The card: the first day no, the second yes, also on coming back; after a reload it stays; «Ver cómo» in both modes, «Ahora no», and never again | –          | 16, 17     |
| Seen and not: each way out of Casa of R462, with the card under the bar and scrolled to; «Mientras no estabas» over it                          | –          | 17         |
| Nothing is sent nor kept but the two keys; without storage                                                                                      | –          | 18         |
| The row, the card and the sheet at 360×740, 320×480 and 1280×800, and that no key moves                                                         | `@desktop` | 10, 13, 16 |
| Forced colours, and the order of Tab in Casa and in «Yo»                                                                                        | `@desktop` | 14, 16     |
| Safe areas: every row of R443                                                                                                                   | –          | 09         |

**None has `@ci`.** The epic has two at most, and both are of 9.2, which is where only the built output can tell. `pnpm e2e:ci` stays as it was.

## What changes of earlier stories

| Test                                                                                                                        | Who   | Why                                               |
| --------------------------------------------------------------------------------------------------------------------------- | ----- | ------------------------------------------------- |
| `node/art/support.ts`                                                                                                       | Done  | `app-icon.art.txt` is obligatory                  |
| `node/art/repository.test.ts`, «`public/sprites/` and the manifest are what it generates»                                   | Tests | `buildArt` also gives the four of `public/icons/` |
| `node/art/build.test.ts`, «with one Species, 12 files in `public/sprites/` and the manifest»                                | Tests | The same                                          |
| `node/art/check.test.ts`, «two folders get the same bytes in PNG, manifest and style sheet»                                 | Tests | The same                                          |
| `node/art/contact-sheet.test.ts`, what `--sheet` writes, the size of the committed sheet and the lines counted from the end | Tests | One more line at the end (R440): 2184×4768        |

The list comes from a run with a trial of the art track, since thrown away: `art:build` changed no file with it, and no other test of the project `node` failed. These fail from when the art track lands until the tracks meet. One that breaks and is not here is a fault of the track that broke it: `node/art/weight.test.ts` does if the icons count in the budget of the sprites (R439). `node/worker-config.test.ts` stays as it is, because the CSP does not change.

## Where the documents disagree (PINNED)

As they were when this was pinned: the design has said the same as the first two rows since the story was built.

| Where                                                                              | What holds here                                                                                                    |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| The design: `install()` opens the sheet in `ios`, and gives `{ mode, cardDue, … }` | The screen opens it, because the sheet needs the button that takes the focus back. There is `asking` too, for R451 |
| The design: `hasPrompt` is an offer «not yet used»                                 | Also while its dialog is open (R447)                                                                               |
| The design: «Firma de `scaleIcon`»                                                 | It is whole: the four PNG of this commit are made with it                                                          |
| `DESIGN.md`: the centre is the pixel (15.5, 15.5); the design, (16, 16)            | The same point: one counts pixels and the other one their corners                                                  |
| `prd-caromagotchi.md`, «Más adelante» and A-5: E09 comes with the game in use      | D-E09-23. The PRD has not been touched: it is for the product owner                                                |

## Requirement → who builds it and who tests it

| E09-REQ  | Rules                    | Built by | Tested in                          |
| -------- | ------------------------ | -------- | ---------------------------------- |
| 01, 03   | R436, R442               | Done     | Node; browser                      |
| 02, 04   | R436 to R438             | Done     | Node                               |
| 05 to 07 | R437, R439, R440         | Art      | Node                               |
| 08, 19   | R436, R441               | Done     | Node; browser, on the built output |
| 09       | R443                     | Web      | Browser                            |
| 10, 15   | R444, R445, R450         | Web      | Node; browser                      |
| 11, 12   | R446 to R449, R451, R452 | Web      | Browser                            |
| 13, 14   | R445, R453 to R456       | Web      | Browser                            |
| 16, 17   | R457 to R462             | Web      | Node; browser                      |
| 18       | R463, R464               | Web      | Browser                            |
| 20       | –                        | –        | A person                           |

## Not testable here

- The real dialog, the real icon on a launcher that cuts it, and the name under it (E09-REQ-20).
- That the words of the steps are those of the iPhone that somebody has in their hand.
- A real notch, and Safari: the insets are those of Chromium.
- That the edge of Cloudflare applies `_headers` as the local server does: the first `preview` tells.
- What a real screen reader says of the numbers of the list.

## For the product owner

- **UXQ-95**: the icon and the two pictograms. Approved by the product owner on 2027-01-01.
- **UXQ-165 to UXQ-167**, of the browser QA: whether something says that the row is in «Yo» after «Ahora no», that only an icon appears, and where «Compartir» is. Nothing waits for them.
- **D-E09-21 to D-E09-23** have to be reviewed, and the PRD still says that E09 waits until the game is in use.

## Rulings of the convergence

By the orchestrator, on 2027-01-01. Decidido por el orquestador; pendiente de revisión del responsable de producto.

- **R471. Nobody loses the focus that they have** (amends R452). As the row goes, the focus moves only if the button of the row had it at that moment. With it on another control, on the screen itself (`main`) or on nothing (`body`) no control takes it, whether the row goes because of an answer or because of `appinstalled`. `body` and `main` are the same here: nobody has it.
- **R472. The numbers of the steps** (R453). Any way of numbering is valid if the steps are an ordered list for a screen reader and the numbers are seen: the marker of the list or a counter. They are never text of the step.
- **R473. Measuring the safe areas** (amends R443). «Starts under the band» is measured on the first control of the screen: at 12 px at least, and as far from the band as without a notch, ±1 px. With the page down, the segments move by exactly the upper inset or, with the band, are as far under it as they were from the edge. The words of the band are measured, and not the box that holds them, which starts at 0.
- **R474. How long «No ha podido ser» is there** (R447, R449). In Casa, as its other refusals: until the next message or action. In «Yo», 3 s.
- **R475. Seen without a scroll** (R461). A card that the page moves into the view, because the band goes or because what is over it is shorter, counts as seen as if somebody had scrolled to it.
- **R476. The drawings with forced colours** (amends R466), as R254 and R259 say of the icons of E07 and E06: on a dark page the outline takes the colour of the text. What is inside it, the «+» too, stays `ink`, because it is on `cream`. On a light page, and without forced colours, all of it is `ink`.
- **R477. The sheet moves as the others** (amends R467). `EXPERIENCE.md` says of the `sheet` that it rises in 200 ms by steps and, with less motion, comes at once, and neither it nor `DESIGN.md` asks for anything else of this one. A test waits until it has stopped (`stopped`) before it measures it.
- **R478. The hold is shared** (R452, R455, R460). What goes from «Yo» or from Casa holds the whole screen and the bar for 400 ms, and not only what was under the finger: also «Atrás» of «Yo» and «Yo» of the header. A browser test calls `touchReady` before its next touch.

## Rulings of the fix pass

By the orchestrator, on 2027-01-01, after the independent review and the browser QA. Decidido por el orquestador; pendiente de revisión del responsable de producto.

- **R479. «Instalar» never stays sunken for good** (amends R447 and R451). The answer is that of `userChoice` alone, also if `prompt()` never ends: of `prompt()` only its failure counts. A new offer while a dialog is open takes its place: `asking` ends, «Instalar» can be used and opens the new one. What the replaced one says later counts only if it is `accepted`. Anything else gives `ignored`, says nothing and changes nothing. Before, both had to end, and the button stayed sunken until a reload, also for the next profile.
- **R480. «¡Listo!» holds what it moves** (amends R449). In «Yo», what is said after «Salir» comes into view by scrolling the page, long after the hold of the row (R452) is over, and «Salir» may come under the finger. So the screen and the bar are held for 400 ms each time that it comes into view. The keyboard never waits. In Casa nothing more is held: none of its controls leaves the session or deletes anything, and its other messages scroll in the same way.
- **R481. With the phone on its side, the third step is seen to be there** (amends R456). In a window lower than 480 px the steps are closer to each other and to the title, so that at 568×320, with the insets of a notch, at least 12 px of the third one are over «Entendido», cut. The 80 % of `DESIGN.md` stays. In a higher window nothing moves by a pixel.

## Accepted, and noted

Of the review and of the browser QA. Nothing changes because of them.

- **A missing file under `/icons/` answers 200 with the page**, and the browser may keep it for a day, as under `/sprites/`. The design of 9.2 already checks the type and reads with `cache: 'reload'`.
- **`writeArt` and symbolic links** (`apps/web/scripts/art/files.ts`). If `public/icons` itself were a link, it would delete files of its target, as `public/sprites` has always done. It takes a deliberate link in the checkout.
- **One answer decides for the whole device** (R463). On a tablet that several siblings share, the first one to answer the card, or to leave Casa with it seen, spends it for all. The row in «Yo» stays.
- **A changed icon can take a day to arrive** (R441): its address has no version. The comment of `_headers` says so.
- **With an upper inset, what scrolls is seen through it** in Casa and over the segments of the Carodex. An installed iPhone with the usual status bar should give an inset of 0 there: it has to be looked at on a real one.
- **Who closes the dialog by mistake on Android loses the card and the row** until the browser offers again, which is usually with a reload (R447, R460). It is UXQ-93.
