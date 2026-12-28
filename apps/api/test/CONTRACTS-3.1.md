# Contracts for both tracks – story 3.1

What the two tracks of story 3.1 share: «El arte se escribe como texto y Musguín se ve en Casa», E03-REQ-01 to 32 and 76 to 78. The design is `arch-epic-escena-pixel-art.md` (AD-50 to AD-56) with its format, recipes, rules and sheets, and it holds in full except where this file says so. The drawings are in `DESIGN.md`, «Sprites de Carogotchi» and «Mapas base de Musguín». Casa is in [CONTRACTS-2.2.md](./CONTRACTS-2.2.md), [CONTRACTS-2.3.md](./CONTRACTS-2.3.md) and [CONTRACTS-2.4.md](./CONTRACTS-2.4.md), which still hold except for the last sections. The test track does not read `apps/*/src` or `packages/*/src`, nor `apps/web/scripts` beyond the signatures below.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that both tracks agree. It was decided during the build and the product owner has yet to review it.

## What this story does not have

It only paints what E02 already answers (INV-10). There is no route, request, schema, table, migration, policy row, error code, content, rule of care, security event or visible text, so nothing counts towards the 400 commands of the day, no command needs `memberActive`, there is no order of refusals and no race in the database, and `PENDING` and `e2e/support/labels.ts` do not change. The accessible names are those of E02: `nestAlt`, `eggAlt`, `babyAlt` and `petAlt`.

## What the contract commit has

- `pnpm art:build`, `art:check` and `art:sheet`, which do nothing and end with 0. `art:sheet` stays so until story 3.4.
- The signatures and types of the generator, in `apps/web/scripts/art/index.ts`. Each function throws.
- The sources that `DESIGN.md` gives in full: `species/musguin`, `faces`, `layers/crack` and `layers/nest`. Checked with a throwaway script against rules 2 to 7 and 9 and against the worked example of the design: they pass, and `sad#0` and `sleep#0` differ by exactly 12 pixels, the minimum, in the baby and in the adult. `layers/sky-day` and `unknown` are still to be drawn.
- `Sprite`, `SheetLayer` and `PetScene` with their props and their DOM, which no screen uses yet, and the types and times of `manifest.ts`, without any sheet.
- `sceneOf`, `eggText` and `petText`, moved to `apps/web/src/scene/`, because the scene cannot depend on Casa.

## The generator

Tests go in `apps/api/test/node/art/`, which Vitest already includes, and import only `../../../../web/scripts/art/index.ts`.

| Function                            | What it does                                                                                              |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `loadSources(artDir)`               | Reads `art/`. Throws one `ArtSourceError`, whose `problems` are all the errors of rule 1 in all the files |
| `composeFrame(body, recipe, faces)` | A `Grid` of 32×32                                                                                         |
| `composeSheet(sources, id, stage)`  | A `Grid` of 128×64 or 128×192                                                                             |
| `silhouetteOf(grid)`                | The same with every pixel that is not transparent in `K` (PINNED: the design has no signature for it)     |
| `validate(sources)`                 | The problems of rules 2 to 7 and 9. Rule 8 comes with story 3.3                                           |
| `encodePng(grid)`                   | The PNG, of any size                                                                                      |
| `buildArt(artDir)`                  | Every generated file by its path from `apps/web`, such as `public/sprites/musguin-baby.png`               |
| `writeArt(webDir)`                  | `art:build` on a folder with the layout of `apps/web`: gives the paths that it wrote or deleted (PINNED)  |
| `checkArt(webDir)`                  | `art:check` on such a folder: one line per problem, none if all is well (PINNED)                          |
| `problemLine(problem)`              | The line of a problem, as the design writes it. It is already written                                     |

A test that breaks something copies `art/`, `public/sprites/` and `src/scene/manifest.ts` of `apps/web` to a temporary folder and calls `writeArt` or `checkArt` there. The commands only call these two on the real folder, print the lines and end with 1 if there is any. `buildArt` and `writeArt` throw an `ArtSourceError` when a rule is broken, and then nothing is written.

### Where a problem is (PINNED)

`file` is always `apps/web/art/…`, also in a temporary folder. Rows and columns count from 0 inside the map. The words of a message are fixed only where the design gives them; a test checks the file, the section, the row, the column and the rule.

| Rule | Problem                                                                             | Section, row and column                                                                                       |
| ---- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 1    | The first line is not the header of its type                                        | `header`, 0, 0                                                                                                |
| 1    | A section or a key that is missing, unknown or repeated, or a key that is not valid | That section, 0, 0. A key of a whole layer is in `header`                                                     |
| 1    | A row with more or fewer columns                                                    | The row; the first column that is missing or that is too many                                                 |
| 1    | More or fewer rows                                                                  | The first row that is missing or that is too many; column 0                                                   |
| 1    | A character that is not allowed in that type of file                                | That of the character. Each one is a problem                                                                  |
| 1    | A transparent pixel in a background                                                 | The first one                                                                                                 |
| 2    | A seventh colour                                                                    | Where it first appears, reading `egg`, `baby` and `adult` in that order, row by row. Once per Species         |
| 3, 5 | A pixel                                                                             | That pixel. Each one is a problem                                                                             |
| 4, 7 | The drawing as a whole                                                              | The top left corner of its box                                                                                |
| 6    | A hole over the outline, over the other hole or too low                             | The first pixel at fault of that hole, row by row                                                             |
| 6    | The colour of a hole (E03-REQ-76)                                                   | The first pixel that is not allowed or, if all are, the first that differs from the first one                 |
| 9    | Two first frames that are too alike                                                 | `baby sad#0`, the later of the two in the order `idle`, `sleep`, `sad`, `ill`; the top left corner of its box |

A file with an error of rule 1 is not judged by the others. The other files are, in the same run.

What the convergence fixed besides (PINNED):

- **A layer with an unknown name**, one that has neither a row in `layers.png` nor a column in `scenes.png`, is an orphan: a problem of rule 1 in `header`, 0, 0.
- **Rules 3 and 5 in the frames.** What the base map already breaks is not said again for each frame: rule 3 if its outline is wrong, and rule 5 if it has pixels in columns 0, 1, 30 or 31. A pixel in column 2 or 29 is a problem of the map and, in the frames that take it to column 1 or 30, of each of them too (E03-REQ-18).
- **Rule 5** gives one problem for each pixel, also when its column and its row are both at fault.
- **`unknown.art.txt`** keeps rules 4 and 5, and none of the others from 2 to 9.
- **With any broken rule,** `checkArt` does not compare the generated files.

### The format, where the design leaves a doubt (PINNED)

- `ms = N` of a layer goes after the header and before `[0]`, as the table of the design says and its grammar does not.
- A background is also a `layer`, with `ms = 200` and only `[0]`. A layer has 1 to 4 frames.
- «En el borde de su caja» of E03-REQ-16 and «en el borde de la rejilla» of rule 3 are the same: the edge of the box always has a transparent neighbour or is the edge of the grid.
- `hatch` 3: the baby goes up 6 pixels, feet included; over it go rows 19 to 28 of the egg, with every opaque pixel of row 19 in `K`; then the outline is gone over once.
- The hash of `?v=` is taken from the width and the height, as 32-bit integers with the most significant byte first, and the lines of the PNG before compressing, each with its filter byte.

### What it writes

With Musguín alone, 12 files in `public/sprites/`: `musguin-{egg,baby,adult}.png` and their `-silhouette`, `unknown-{egg,baby,adult}.png`, `layers.png`, `scenes.png` and `sprites.css`. Besides, `src/scene/manifest.ts`.

- `layers.png` measures 128×352 and `scenes.png`, 96×32, from this story on. What has no source yet is transparent.
- `manifest.nestSpecies` is the Species of the nest, `musguin` (PINNED). No production source may name a Species (E02-REQ-24), so the generator writes it, and the scan of `care-rules-boundaries.test.ts` leaves out `manifest.ts`, which is generated data.
- `art:check` also names the file when it is missing, is not generated, differs or has another chunk (E03-REQ-13 and 77). The weight is E03-REQ-57, of story 3.2 (PINNED: AD-55 says 3.1 to 3.4), so no test of this story asks for it.
- Biome neither formats nor checks what is generated. CI runs `pnpm art:check` as a step of its own of the job `checks`.

## `Sprite` and `PetScene`

`Sprite` is as the design says, with `data-testid="pet-sprite"`. `data-species` is always the id that it was given, also when it is drawn as `unknown`: the class `sheet-…` tells the sheet. A sprite or a layer that is `still` has the class `sprite-still` (PINNED), and its `animation-name` is `none`.

`PetScene` has three more props than the design (PINNED), because Casa of E02 needs them:

| Prop       | What it is for                                                                                               |
| ---------- | ------------------------------------------------------------------------------------------------------------ |
| `still`    | The first frame, without moving: the egg while it is given a name, and the images of hatching and growing    |
| `onTouch`  | Makes a baby or an adult a button. It is called only when it is well. An egg and the nest are never a button |
| `children` | What Casa puts over the scene: the badge, and the icon of a confirmed care until story 3.2                   |

**Where each goes (PINNED).** E03-REQ-28 asks for `PetScene` in Casa and `Sprite` everywhere else, and the design gives `PetScene` the nest, hatching and growing. So every `pet-screen` is a `PetScene`, which paints with `Sprite`: Casa, the nest, hatching and growing. A `Sprite` alone is only in «Sus Carogotchis», at ×2 and still, inside an image with the name of E02.

| Where                 | Animation                 | Sheet of                | Background and layers |
| --------------------- | ------------------------- | ----------------------- | --------------------- |
| «Sin Carogotchi»      | `wobble`, still           | The Species of the nest | `sky-day`, `nest`     |
| Egg in Casa           | `wobble`, with its pause  | Its Species             | `sky-day`             |
| Baby or adult in Casa | `idle`, in any state      | Its Species             | `sky-day`             |
| Hatching and growing  | `wobble` or `idle`, still | Its Species             | `sky-day`             |
| «Sus Carogotchis»     | `wobble` or `idle`, still | Its Species             | None                  |

- There is one `img` inside `.pet-screen`, as in E02, and its name is that of E02 and changes with the state. Everything inside it is hidden from a screen reader.
- **The image that fails.** Without a sheet in the manifest, or if the sheet does not load, `sheet-unknown-{stage}`. Everything else works the same. It does not try again by itself, nor with a refresh: only when the connection comes back (see «Decided by the orchestrator»). The API answers `internal` to a Species that the content does not know, and the only one that it knows has a sheet. So a browser test changes the `speciesId` in the answer of `GET /api/carogotchis`, or aborts `**/musguin-baby.png*`.
- **Requests.** Only what is seen and is in the manifest, always with `?v=` and 8 hexadecimal figures. `unknown` and the silhouettes are not requested unless needed. `layers.png` may be requested without a nest: no test forbids it, and story 3.2 does it on purpose.
- **Loading.** The screen «Un momento…» keeps its plain egg of E02 as an `svg`, without any sheet (D-E03-11). So the map of that egg stays in `provisional-art.ts`, and those of the baby and the adult go with `ProvisionalPet`.
- **Icons and badges** stay as they are, with the letters that they have in `pixel-art.tsx`. «La leyenda provisional» of E03-REQ-28 is that of the creatures (PINNED: the story also says that the icons of E02 do not change).

### What stays of E02 until story 3.2 (PINNED)

Both stories go in one pull request, and nobody plays between them.

- **After a confirmed care, and after a touch,** the image inside the button hops twice, as in CONTRACTS-2.3, and the icon of the action is beside it for 2 s. The hop is of the element with `role="img"`: the button does not move and keeps the focus. Asleep, or with less motion, it does not hop. «Arriba» no longer hops: E03-REQ-44 gives it no animation.
- **Hatching** shows the egg for 900 ms and the baby for 300 ms. **Growing** shows the baby for 900 ms and then the adult. With less motion, the egg 300 ms and the baby 1000 ms, and the baby 300 ms before the adult. Every image is still. The images moved by one pixel go with `ProvisionalPet`.
- **The state** is told by the badge, the name and the marked keys. The sky is that of the day in every state, as the notes of the story say, and the ring of the focus is `ink`.

### Decided by the orchestrator

«Decidido por el orquestador; pendiente de revisión del responsable de producto»:

- Until story 3.2, the hop moves the whole element with `role="img"`, the sky included.
- Until story 3.2, a touch plays as `play` does, without the icon of the action.
- **A sheet that failed is asked for again on the `online` event of the window,** if it is needed then or later. `unknown` stays until it loads, and then the real sprite takes its place without a reload. The rule of the style sheet keeps the image that failed, so from then on that sprite, and no other, has its `background-image` in `style`. If it fails again, it waits for the next `online`. Before, it did not try again while the page lasted.

## Layout

Everything is in px and depends on the inner width of `.pet-screen`, which is `container: pet / inline-size`. No JavaScript.

| Window and text           | Side of the drawing |
| ------------------------- | ------------------- |
| 320 px                    | 160 px (×5)         |
| 360 px                    | 192 px (×6)         |
| 360 px with text at 200 % | 160 px (×5)         |
| 1024 px                   | 256 px (×8)         |
| Inner width under 240 px  | 128 px (×4)         |

- The sprite, the background and the layers have the same side and the same place, centred and against the bottom of the square. At the sides go the colours of the sky and of the ground, whose top is that of row 29.
- There is no sideways scroll in any of them. The page may scroll down.
- The texts, the keys, the meters and what shrinks first at 320 px with text at 200 % are those of E02.
- The badge stays over the scene, at the top left.

**Focus order**, that of CONTRACTS-2.4: «Yo», the name, the drawing, the meters and the keys. In the nest and with an egg, the drawing does not take the focus. A new sprite, a refresh or a sheet that fails does not move the focus.

**With less motion,** by the system or by «Menos movimiento», no sprite or layer has an animation and the first frame is seen.

## Served files

`apps/web/public/_headers` gains the two blocks of the design, «Performance and budget», and the security headers do not change. Only the built output applies them, so the test of `Cache-Control` runs with `E2E_TARGET=preview` and is skipped otherwise. A PNG that does not exist is answered with the page, as HTML: the type has to be checked, not only the status.

## Browser tests

In `e2e/specs/scene.spec.ts`, with their steps in `e2e/support/scene.ts` and a Family of their own: «Olivo Diecisiete» is free.

`@ci`, and no other in the whole epic: the sheet of Musguín is served as `image/png` and Casa paints it, 192 px wide at 360 px, without a violation of the CSP (E03-REQ-32). To keep the subset at 56 on `mobile`, `members.spec.ts`, «E01-REQ-64: renames a Member, without a dialog, and the name stays after a reload», loses the tag: it is neither an access rule nor a check of the platform, and `members/rename.test.ts` covers its API.

There are no unit tests in `apps/web`: it has no Vitest (PINNED: the plan of the epic names some). The generator is tested in Node and the components in the browser.

## What changes of earlier stories

The test track changes these, and nothing else of them:

| Test                                                                                                | Why                                                                                              |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `adoption.spec.ts`, «the egg is plain cream with a band of moss, and the nest is under it»          | The drawing has no `rect`: check the sheet and the layer `nest`. The colours are checked in Node |
| `care.spec.ts`, «four states told by the sky, the badge and the name» and the three of the priority | The sky is `sky` in the four until story 3.2, which gives each its own                           |
| `care.spec.ts`, «the focus is seen on the night»                                                    | The ring is `ink` until story 3.2                                                                |
| `ci-workflow.test.ts`                                                                               | It gains the step `art:check` (E03-REQ-22)                                                       |
| `growth-names.spec.ts`, «one row for each»                                                          | The drawing is a `span` with `role="img"`, neither `svg` nor `img`: find it by its role          |

`followDrawing`, `hasIconOf`, `watchBirth`, `watchGrowth` and the egg of the loading screen stay as they are.

## Not testable here

- That Musguín looks like a ball of moss, and that nothing looks like the character of another product (R-E03-01): a person judges it on the contact sheet of story 3.4.
- That the edge applies the two rules of `Cache-Control`, a real phone and Safari: `preview`.
- That CI goes red with broken art: only a real run shows it. The tests check the step and the exit code.

## Requirement → test

Files without a folder are in `apps/api/test/node/art/`; «scene» is `e2e/specs/scene.spec.ts`.

| E03-REQ | Where                                                                                        |
| ------- | -------------------------------------------------------------------------------------------- |
| 01      | `repository`, `build` (the 12 files and the manifest), scene («served files»)                |
| 02      | `png` (the palette), `rules` (rule 1)                                                        |
| 03      | `rules` (rule 1, what is read)                                                               |
| 04      | `compose`, `rules` (rule 1, the faces)                                                       |
| 05      | `compose` (`wobble`, `hatch`), `repository` (`crack`)                                        |
| 06      | `compose` (the worked example and every recipe)                                              |
| 07      | `build` (manifest), `compose` (the rows), scene («the style sheet»)                          |
| 08      | `compose`, `build`, `png`, scene (layers and skies)                                          |
| 09      | `compose` (silhouettes), `build` (`unknown`, silhouettes), `repository`                      |
| 10      | `build` (manifest), scene (layers and skies)                                                 |
| 11      | `build` (`sprites.css`), scene (the order of the two sheets)                                 |
| 12      | `check` (two runs), `png`, `repository` (no dependencies)                                    |
| 13      | `check`, `repository`                                                                        |
| 14      | `rules` (rule 1 and «several errors at once»)                                                |
| 15 – 21 | `rules`, one `describe` for each rule; 21 also in `compose`                                  |
| 22      | `node/ci-workflow`, `repository` («the commands»)                                            |
| 23      | scene (Casa, «Sus Carogotchis», less motion, `anim-once`), `repository`                      |
| 24      | `build` (`sprites.css`), scene (a baby, «the style sheet»)                                   |
| 25      | `build` (`.sprite-x*`), scene («sizes», scales, «Sus Carogotchis»)                           |
| 26      | scene («sizes»)                                                                              |
| 27      | `repository`                                                                                 |
| 28      | scene (Casa and the nest, «Sus Carogotchis», hatching and growing, focus), `adoption` (egg)  |
| 29      | scene (the egg, the baby, each state, less motion)                                           |
| 30      | `build` (a second Species), scene («a Species without a sheet»)                              |
| 31      | `build`, scene («what is asked for», «served files»; `Cache-Control` only against the build) |
| 32      | scene (`@ci`)                                                                                |
| 76      | `rules` (rule 6)                                                                             |
| 77      | `check` (orphan, missing, chunks), `png`, `build`                                            |
| 78      | scene (the nest), `adoption` (egg), `repository`                                             |

## What these tests take for granted

Nothing above says it, or not in these words. If one is wrong, the test is to be changed, not loosened.

**Generator**

- The sources are `species/{id}.art.txt`, `faces.art.txt`, `layers/{name}.art.txt` and `unknown.art.txt`. An `art/` with only Musguín, `sky-day`, `crack` and `nest` is whole.
- The Species, the faces, `crack` and `nest` of the repository stay as `DESIGN.md` draws them, letter by letter.
- `manifest.ts` exports the constant `manifest`, with `nestSpecies`, and loads on its own from a temporary folder: it imports nothing but types.
- The paths that `writeArt` gives are compared by their last part. From an empty folder they are 13.
- `checkArt` gives exactly one line for each generated file that is missing, extra, different or has another chunk.
- `build-art.ts` finds `apps/web` from its own place or from the root of the repository, and runs in a copy that has only `apps/web/{art,public/sprites,scripts,src/scene/manifest.ts,package.json}`.
- Sections of a problem: `header`, `egg`, `eyes open`, `0`. «Not 3 px larger» (rule 7) is a problem of `adult`. Overlapping holes are one problem at their first shared pixel.
- In `sprites.css` the images are asked for as `/sprites/{name}.png?v=…`, by selectors `.sheet-…`, `.layer…` and `.scene…`; what moves is under `html:not(.less-motion) ` inside the media query; and the classes of a sprite, a layer and a background work on a bare `span`.
- `index.html` links it as `href="/sprites/sprites.css"`.

**Screens**

- The DOM of the design: `.pet-shadow` and `.pet-screen__ground`, which paint with `background-color`, `.scene`, `.sprite` and one `data-scene` on the page.
- Hatching and growing show no other image between those listed, and each still one has `sprite-still`, also with less motion.
- The images of «Sus Carogotchis» are named `petAlt` for a baby or an adult and `eggAlt` for an egg.
- Sideways scroll is not asserted under 240 px of inner width: its window there is 240 px, under the 320 px that the screens are designed for.

**Not covered:** rule 8, the weight limit, state poses, layers of state and animations of actions (stories 3.2 and 3.3). Nor that only `manifest.ts` knows the layout of a sheet (E03-REQ-10), which needs `src`.
