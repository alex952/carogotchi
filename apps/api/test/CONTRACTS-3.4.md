# Contracts for both tracks – story 3.4

What the two tracks of story 3.4 share: «Las Especies de amistad y las pestañas tienen su arte», E03-REQ-68 to 75. The design is `arch-epic-escena-pixel-art.md` (AD-50 to AD-52, AD-55 and AD-56) and the drawings are in `DESIGN.md`: «Reglas de dibujo», «Fichas de Especie», «Capas de efecto» and «Iconos de pestaña». [CONTRACTS-3.1.md](./CONTRACTS-3.1.md), [CONTRACTS-3.2.md](./CONTRACTS-3.2.md) and [CONTRACTS-3.3.md](./CONTRACTS-3.3.md) still hold except for «What changes of earlier stories». The test track does not read `apps/*/src` or `packages/*/src`, nor `apps/web/scripts` beyond `art/index.ts` and `art/types.ts`. It may import one file more, which is only data: `apps/web/src/app/tab-icon-maps.ts`.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that both tracks agree. It was decided during the build and the product owner has yet to review it.

## What this story does not have

No screen, visible text, accessible name, route, table, migration, content or security event. There is no tab bar: the page has one tab, so nothing is painted (UXQ-53), and the ticket forbids a new one. E04 paints the first two icons. `packages/content` still knows only Musguín, so no Member sees Trenzo or Farolete yet.

## What the contract commit has

- `apps/web/scripts/art/contact-sheet.ts`, exported from `index.ts`: `CONTACT_SHEET`, which is complete, and `contactSheet` and `writeContactSheet`, which throw. `pnpm art:sheet` still does nothing and ends with 0.
- `apps/web/src/app/tab-icon-maps.ts`: the type `TabIconName` and `TAB_ICONS`, with five blank maps, and `apps/web/src/app/tab-icon.tsx`: `TabIcon({ name })`, which no screen uses.
- This file. No drawing and no generated file.

## The order with story 3.2

This branch does not have the layers, the skies or the weight of story 3.2. What needs them waits for that merge.

| Before the merge                                                                            | After it                                                                                                                                        |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `species/trenzo` and `species/farolete` with their sheets, the icons, the code of the sheet | `layers/gift`, the committed `docs/art/hoja-de-contacto.png`, and the tests of `layers.test.ts` and `scene.spec.ts` that count sheets or layers |

At the merge, `public/sprites/` and `manifest.ts` are never merged by hand: `pnpm art:build` writes them again.

## Trenzo and Farolete

They go in `apps/web/art/species/{trenzo,farolete}.art.txt`. «All five» of CONTRACTS-3.3 holds for both, with these figures: the nine rules, all the letters of the card, both holes of the face of its colour, the silhouette of the egg of Musguín, `K` only on the outline of the egg, the exact box, centred and on row 28, and one piece. «Component» and «run» are those of that file.

| Species    | Palette     | Holes | Egg                                                                                     | Baby  | Adult |
| ---------- | ----------- | ----- | --------------------------------------------------------------------------------------- | ----- | ----- |
| `trenzo`   | `K H V C E` | `C`   | Inside, `H` in columns 8 to 15 and `V` in 16 to 23; over them, one heart `C` (D-E03-28) | 18×14 | 24×18 |
| `farolete` | `K B Y C G` | `Y`   | `B`, one window `Y`, without bars (D-E03-28)                                            | 14×16 | 20×22 |

The heart and the window are one component each, touch no `K` by a side, and have the middle of their box at most 2 px from the middle of the egg across, as the central drawings of story 3.3.

What tells the baby and the adult (D-E03-27):

| Species    | Baby                                                                | Adult                                                                                                                                                                                            |
| ---------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `trenzo`   | 1 crossing. No `E`                                                  | 3 crossings. `E` is one component, the ribbon that ties the braid                                                                                                                                |
| `farolete` | 1 handle. Rows 27 and 28 have one run of opaque pixels each. No `G` | 1 handle. Rows 27 and 28 have two runs each, the tassels. `G` is two components, one in columns 0 to 15 and the other in 16 to 31, all of it below the last row with `Y`. More `Y` than the baby |

- **Crossings.** `H` and `V` are only the two tails, in both stages: the body is `C`, so there are no cheeks `H`. In each column with both letters, the order is `H` over `V` if every `H` is above every `V`, `V` over `H` if it is the reverse, and none otherwise. The crossings across are the times that the order changes from one column with an order to the next one with an order. The same down the rows, with left and right. The crossings of a body are the greater of the two figures.
- **Handle.** A group of transparent pixels, joined by their sides, from which the outside of the drawing cannot be reached by sides. It is above the first row of the hole of the eyes.
- **Light.** `Y` is one component in each stage and holds both holes of the face. The paper around it is `B`.

### Decided by the orchestrator

«Decidido por el orquestador; pendiente de revisión del responsable de producto»:

- **Light of Farolete:** what shares a side with a `Y` and is not `Y` is `B` or `K`, and there is at least one `B`. So the shine `C` does not touch the light. The paper over the face of the baby is one row high, so only the adult has the shine.
- **Handle:** exactly one group in the whole body, all of it above the first row of the hole of the eyes.
- **Crossings:** a column or a row without an order is skipped, and the count goes on from the last one with an order.
- **Egg of Trenzo:** apart from `K` and `C`, all is `H` up to column 15 and `V` from column 16.
- **Window of the egg of Farolete:** «without bars» means that no `B` is strictly inside the box of its `Y`. Only the edges of that box may have some, to round the window.
- **Tails of the baby of Trenzo:** one tip stands apart from the body, with transparent pixels between them, and the other comes out along the floor, so that the silhouette shows two tails. By eye and not by a test.

### Where it is tight

A throwaway sketch with blocks, not kept, met every line above and the nine rules with the six Species of today. What it showed:

- **Farolete and Chispín, as babies,** are the closest pair: both are 14×16 and 14 wide on the rows of the face. With a handle 6 px wide they differ by 14 px and rule 8 fails; with one 8 to 10 px wide, by 20. The next is Farolete and Lunilla, 24. Trenzo is 35 or more from all of them.
- **As adults** none of the new pairs is under 70, and the minimum is 30.
- **The baby of Trenzo** has rows 15 to 28. With the eyes on row 17 and the mouth on 21, the tails have rows 24 to 28, that is, 3 inside the outline. In the adult, with the eyes on row 13, the braid has rows 20 to 28.
- `sleep` discards rows 25 and 26: look at the crossing of the baby of Trenzo and at the tassels in those frames. The tassels keep rows 27 and 28.
- Today the six existing Species keep at least 22 px between babies (Rocalín and Lunilla) and 55 between adults (Musguín and Rocalín).

### Only seen, not measured

The tails read as tails and not as snakes or a second head; the ribbon; the shine `C` of Farolete; that Farolete is a paper lantern and not a pumpkin, a candle, a ghost or a flame (`B` is the paper and `G` is only the tassels for that reason), and the rest of each «No dibujar».

## The layer `gift`

`apps/web/art/layers/gift.art.txt`: 1 frame, `ms = 200`, letters `R Y K`, all of them. Its pixels are on rows 2 to 11 and columns 0 to 11 (PINNED: the document says «arriba a la izquierda»), and are one component. A box `R` with a bow `Y` and outline `K`.

- It is not the icon `gift` of 16×16 of E06, which is 14 rows high and does not fit.
- It fills the first cell of row 10 of `layers.png`, which keeps its size. In `manifest.ts` only the `?v=` of `layers.png` changes: the row was already there.
- No screen paints it: no module of `apps/web/src` names it but the generated `manifest.ts`.

## The tab icons

| Name           | Word    | Painted by |
| -------------- | ------- | ---------- |
| `tab-home`     | Casa    | E04        |
| `tab-backpack` | Mochila | E04        |
| `tab-clan`     | Clan    | E06        |
| `tab-wall`     | Muro    | E08        |
| `tab-carodex`  | Carodex | E05        |

- **Source.** The five maps of `DESIGN.md`, letter by letter, in `TAB_ICONS` and in that order of keys, which is that of the bar. They are 16×16 and use only the single legend. Nobody redraws them.
- **How they are painted.** With `PixelArt`, an SVG in the page, as every icon: no sprite sheet, no request and no weight in `public/sprites/`. `TabIcon` is always ×2, 32×32 px, `aria-hidden` and without a name: the word of the tab names it.
- **Letters (PINNED).** The legend of the art and that of `pixel-art.tsx` give some letters another colour: there `S` is `sun`, `T` `tangerine`, `B` `blush`, `Y` `sky` and `R` `brick`. `TabIcon` translates, and the maps do not change. The colours are those of the single legend: `R` `coral`, `B` `brick`, `S` `sky`, `Y` `sun`, `G` `tangerine`, `T` `stone`, `H` `blush`, `V` `grape`; `K`, `C`, `L` and `F` are already the same. `stone` is the only colour that `pixel-art.tsx` lacks. The existing letters of that file do not change.
- **Active or not (PINNED).** The same drawing: the background `sun` and the underline tell the active one (`DESIGN.md`, `tab-bar`). The outline `ink` has a contrast of 11.7 with `paper` and of 10.7 with `sun`.
- **Layout.** They measure px, so text at 200 % does not make them grow, and at 320 px five tabs of 64 px hold one each. Whoever builds the bar tests it.
- `Shell`, `home-screen.tsx`, `styles.css` and `icon.tsx` do not change.

## The contact sheet

`pnpm art:sheet` writes `docs/art/hoja-de-contacto.png`, a PNG as the others (`encodePng`), and it is committed. A person opens it from the repository, on GitHub or with an image viewer.

| Function                           | What it does                                                                                                                                                                                                      |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `contactSheet(sources, icons)`     | The sheet at ×1, one letter for each pixel of the drawings, without any `.`                                                                                                                                       |
| `writeContactSheet(webDir, icons)` | Judges the sources, enlarges the sheet ×4 and writes it in `../../docs/art/` from `webDir`, with the folder if it is missing. Gives `['docs/art/hoja-de-contacto.png']`, or `[]` if the pixels were already those |

`icons` are grids of 16×16, and the command gives it `Object.values(TAB_ICONS)`. With a broken rule, `writeContactSheet` throws the `ArtSourceError` of `writeArt` and writes nothing; the command prints the lines and ends with 1. It neither reads nor writes `public/sprites/` or `manifest.ts`.

### What it shows, and where (PINNED)

The background is `P`. Cells of 32×32 go in lines of 16, with 2 px around each: cell `c` of line `l`, from 0, has its corner in column `2 + 34 × c` and row `2 + 34 × l`. So at ×1 it is 546 wide and `2 + 34 × lines` high. What is transparent shows the `P`. An empty cell is `P`.

1. **Species**, by id in alphabetical order, three lines each: `egg`, `baby` and `adult`.
   - `egg`: `wobble` 0 to 3, `hatch` 0 to 3 and the silhouettes, all in `K`, of the first frame of the egg, the baby and the adult. 11 cells.
   - `baby` and `adult`: the 16 frames in the order of the sheet: `idle` 2, `eat` 4, `sleep` 2, `happy` 4, `sad` 2 and `ill` 2.
2. **Skies**, in the order `sky-day`, `sky-rain`, `sky-night`. Each starts a line: the sky alone and then every frame of every layer over it, in the order of `layers.png`, `gift` the last. What does not fit goes on in the next line.
3. **The last line:** `unknown` in `egg`, `baby` and `adult`, and the icons, each in the middle of its cell, 8 px from its sides.

A layer without a source takes no cell and a sky without a source, no line. With all the art there are 21 cells for each sky and 31 lines: 24, 6 and 1. The PNG measures 2184×4224.

There is no text on it: who is who is told by the order, `caracola`, `chispin`, `farolete`, `lunilla`, `musguin`, `nubelo`, `rocalin` and `trenzo`.

### What it is not

- **Not deployed** (E03-REQ-73). `docs/` is outside `apps/web`, no file of `public/`, `src/` or `index.html` names it, and it does not count in the 150 KiB.
- **Not a gate** (arch-epic, «No se compara»). `art:check` neither reads nor compares it, and passes without it. So it can fall behind the sources: whoever changes a drawing runs `pnpm art:sheet` too, and the person does it before looking (D-E03-26).
- `art:check` and `art:build` do not need `tab-icon-maps.ts`: the command loads it only with `--sheet`, because the tests run the other two in a copy without `src/app`.

## What a person approves

E03-REQ-74, E03-REQ-75 and R-E03-01: step 5 of E03 in `docs/process/pasos-humanos.md`. The state of that step is the record: the date and the commit that was looked at, or the list of changes. No name of a person is written, because the repository is public. Until then the story is `built`, not `done`.

## What changes of earlier stories

| Test                                                                                                     | Who and when            | Why                                                |
| -------------------------------------------------------------------------------------------------------- | ----------------------- | -------------------------------------------------- |
| `species.test.ts`, «the generator makes the six PNG of each of the five»                                 | Test track              | 53 PNG and 54 files instead of 41 and 42           |
| `species.test.ts`, «no committed PNG weighs over 4096 bytes…»                                            | Test track              | 54 files instead of 42                             |
| `species.test.ts`, «the manifest has the six Species…» and «what is committed is what the sources give…» | Test track              | Eight Species                                      |
| `layers.test.ts`, «every layer and every sky has its source, and `gift` none yet»                        | Whoever merges with 3.2 | `gift` has one: 14 sources                         |
| `layers.test.ts`, «the sheets keep their size and files, with the row of `gift` empty»                   | Whoever merges with 3.2 | No row is empty. 54 files; 42 with story 3.3 only  |
| `scene.spec.ts`, «every sheet that the style sheet names is served as image/png»                         | Whoever merges with 3.2 | 53 sheets, and its comment; 41 with story 3.3 only |

The rest of the suite stays as it is and has to pass.

## Where the documents disagree (PINNED)

| What                                                                                | Which holds                                                                                        |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| D-E03-15 approves the icons on the maps of `DESIGN.md`                              | They are on the sheet too (D-E03-25): letters are not a drawing that a person can judge            |
| The files of the story are `icon.tsx` and `pixel-art.tsx`                           | The maps go in `tab-icon-maps.ts`, because Node does not load a `.tsx`. `icon.tsx` does not change |
| «Una fila por Especie y etapa» and E03-REQ-72, which names Species, stages and rows | One line of cells, with the frames of all its rows in order                                        |
| D-E03-24, one drawing of a single colour in each egg                                | The heart of Trenzo is that drawing, over a background in two halves                               |
| The cards do not say what `E`, `C` and `G` are for                                  | D-E03-27                                                                                           |

## Tests

In `apps/api/test/node/art/`. There is no browser test and no new `@ci`: no screen shows anything of this story, and `scene.spec.ts` already asks for every sheet. The subset stays at 56 on `mobile`.

| File                    | What                                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------------------- |
| `friendship.test.ts`    | Trenzo and Farolete, and first its measures, crossings and handles, on invented grids                   |
| `tab-icons.test.ts`     | `TAB_ICONS` against the maps of `DESIGN.md`                                                             |
| `contact-sheet.test.ts` | Layout on invented sources and on those of the repository; the file, twice; the command; what it is not |
| `gift.test.ts`          | The layer. Red until the commit that comes after the merge with story 3.2                               |

To run the command in a copy, copy also `apps/web/src/app/tab-icon-maps.ts`. The sheet of the repository is only checked to exist and to be a PNG of that size, also after that commit: that it is up to date is not asserted.

## Requirement → where it is tested

The test track completes the last column.

| E03-REQ | What is checked                                                                                                  | Where                                                                                                                                                   |
| ------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 68, 69  | The two tables of «Trenzo and Farolete», the 12 PNG, every frame with the shared glyphs                          | `friendship`: «the sheets», each Species, «the eggs», «what tells the baby and the adult», with the measures first (`shapes.ts`). `species`: the counts |
| 70      | «The layer `gift`»                                                                                               | `gift`: the source, the cell of `layers.png`, the row of the manifest and no other module naming it                                                     |
| 71      | The five maps, their size, letters and order, and that no two are the same                                       | `tab-icons`, which reads the maps from `DESIGN.md`                                                                                                      |
| 72      | «The contact sheet»                                                                                              | `contact-sheet`: «the layout», «`writeContactSheet`», «the command» and the committed sheet                                                             |
| 73      | The path, that nothing of `apps/web/public`, `apps/web/src` or `index.html` names it, and `art:check` without it | `contact-sheet`: «the command», `art:check` and `art:build`, and «the sheet of the repository»; and the build                                           |
| 74, 75  | –                                                                                                                | A person                                                                                                                                                |

## Not testable here

- That the drawings are what they say and are original: a person, with the sheet.
- The colours with which `TabIcon` paints, until E04 shows one. Whoever builds it looks at the five on a throwaway page.
- That the build does not have the sheet: `pnpm build` and then `find apps/web/dist -name '*contacto*'`, which finds nothing. The suites of Node do not build.
