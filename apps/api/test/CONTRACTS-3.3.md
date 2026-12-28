# Contracts for both tracks – story 3.3

What the two tracks of story 3.3 share: «Las Especies comunes y raras tienen su arte», E03-REQ-59 to 67. The design is `arch-epic-escena-pixel-art.md` (AD-50 to AD-52 and AD-55) and the drawings are described in `DESIGN.md`, «Reglas de dibujo» and «Fichas de Especie». The generator is that of [CONTRACTS-3.1.md](./CONTRACTS-3.1.md), which still holds, and the weight that of [CONTRACTS-3.2.md](./CONTRACTS-3.2.md). The test track does not read `apps/*/src` or `packages/*/src`, nor `apps/web/scripts` beyond `art/index.ts` and `art/types.ts`.

- **PINNED**: not written in the documents in so many words. This file fixes it so that both tracks agree. It was decided during the build and the product owner has yet to review it.

## What this story does not have

No screen, text, route, table, migration, command or content. `packages/content` still knows only Musguín: the sheets go by the id of the file (E03-REQ-59), and stories of other epics add the Species. So no Member sees the five new ones yet, and there is nothing to test in the browser.

## What the contract commit has

- `checkDistinct` in `apps/web/scripts/art/validate.ts`, the place of rule 8. `validate` already calls it and it finds nothing, so every test of rule 8 that expects a problem is red until the implementation.
- This file. No drawing and no generated file: the five sources come with the implementation.

`index.ts` and `types.ts` do not change. Rule 8 is reached through `validate(sources)`, `buildArt`, `writeArt` and `checkArt`.

## Rule 8

For each pair of Species with a file, once for `baby` and once for `adult`: the number of positions of the 32×32 grid that are opaque in one body and transparent in the other.

| Stage   | Passes     | Fails               |
| ------- | ---------- | ------------------- |
| `baby`  | 16 or more | 15 or fewer         |
| `adult` | 30 or more | 29 or fewer         |
| `egg`   | Always     | Never: it is shared |

- **What is compared** is the base body, `[baby]` or `[adult]`, as it is drawn: neither the frames nor the faces, and without moving or mirroring it (PINNED, D-E03-22). The colours do not count.
- **Who is compared:** every Species in `species/`, Musguín included, and `unknown` never. A file with an error of rule 1 is left out, as with the other rules, and the rest are still compared. A mistake in `faces.art.txt` does not stop rule 8 (PINNED).
- No Species is excused (AD-52).

**Where the problem is (PINNED).** One problem for each pair and stage at fault, in the Species whose id comes later in alphabetical order, whatever the order of the map of `sources`:

| Field           | Value                                                                      |
| --------------- | -------------------------------------------------------------------------- |
| `file`          | `apps/web/art/species/{later id}.art.txt`                                  |
| `section`       | `baby` or `adult`                                                          |
| `row`, `column` | The top left corner of the box of that body                                |
| `rule`          | 8                                                                          |
| `message`       | `silhouette differs from nubelo by 15 px, minimum 16`, with the earlier id |

With three equal bodies there are three problems in that stage: one in the second id and two in the third.

The check of the story: with the `[baby]` and `[adult]` of Nubelo, anchors included, in the file of Rocalín, `checkArt` gives exactly two lines, `baby` and `adult`, in `rocalin`, by 0 px. Colours do not interfere, because `K C S M H` and the egg of Rocalín, `K M T`, are 6 letters.

## The sheets

Six files for each of `nubelo`, `rocalin`, `chispin`, `caracola` and `lunilla`: `{id}-egg.png` (128×64), `{id}-baby.png` and `{id}-adult.png` (128×192), each with its `-silhouette`. With Musguín, `unknown`, `layers.png` and `scenes.png` they are 41 PNG, and with `sprites.css` 42 files in `public/sprites/`. The manifest has six Species, and `nestSpecies` is still `musguin`.

**Weight.** The limits of story 3.2, 4096 bytes for each PNG and 153 600 in all, hold for these sheets as soon as the two branches are together. Here `checkArt` does not weigh yet, so the tests of this story compare the sizes of the files with those two figures. The six sheets of Musguín weigh about 3.5 KB and none reaches 1 KB.

## The five Species

What a test can measure is in the tables. Boxes are width × height and include every feature. «Component» is a group of pixels that touch by a side or by a corner.

### All five

| What              | Constraint                                                                                                                                     |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Rules             | All nine, with `validate` giving nothing                                                                                                       |
| Palette           | The letters of the three sections together are exactly the five of its card (PINNED: all are used, as in Musguín)                              |
| Holes of the face | Both all of the colour of its card, in the baby and in the adult                                                                               |
| Egg, silhouette   | Exactly that of the egg of Musguín, pixel by pixel                                                                                             |
| Egg, inside       | Two letters besides `K`: the background and the drawing. The drawing is one component. `K` is only on the outline of rule 3 (PINNED, D-E03-24) |
| Baby and adult    | Exactly the box of its card, on row 28, and centred: as many empty columns on the left as on the right (PINNED, D-E03-22; every width is even) |
| One piece         | The opaque pixels of a baby or an adult are one component (PINNED)                                                                             |

### Each one

| Species    | Palette     | Holes | Egg: background, drawing                                                               | Baby  | Adult |
| ---------- | ----------- | ----- | -------------------------------------------------------------------------------------- | ----- | ----- |
| `nubelo`   | `K C S M H` | `C`   | `C`, a level band `S`: the same rows in every column inside the outline                | 18×15 | 24×16 |
| `rocalin`  | `K T M L C` | `M`   | `M`, a slanted stripe `T` from one side of the outline to the other, higher at one end | 16×15 | 22×16 |
| `chispin`  | `K G Y B C` | `G`   | `G`, one flame `Y` that does not touch the outline by a side                           | 14×16 | 20×22 |
| `caracola` | `K P R C H` | `C`   | `P`, one spiral `R` that does not touch the outline by a side                          | 20×15 | 24×18 |
| `lunilla`  | `K V H C Y` | `C`   | `V`, one half moon `C` that does not touch the outline by a side                       | 16×14 | 24×18 |

The three central drawings have the middle of their box at most 2 px from the middle of the egg across, which is between columns 15 and 16 (PINNED).

What tells the baby and the adult (PINNED where the card gives no measure; D-E03-23):

| Species    | Baby                                                                                                | Adult                                                                                             |
| ---------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `nubelo`   | 3 peaks. Row 28 has exactly two runs of opaque pixels, the feet. No `S`                             | 4 peaks. Two feet too. `S` is one component, the drop                                             |
| `rocalin`  | The row with most runs of `L` has 3                                                                 | The row with most runs of `L` has 5. A short crack `K` inside the stone                           |
| `chispin`  | 1 peak. No `Y`                                                                                      | 3 peaks. `Y` is one component, all of it below the last row of the hole of the mouth              |
| `caracola` | The middle of the hole of the eyes is 2 px or more right of the middle of the box. 4 lines of shell | The same with the hole of the eyes. 6 lines of shell. Two antennae                                |
| `lunilla`  | No `Y`                                                                                              | `Y` is two components, one in columns 0 to 15 and the other in 16 to 31, of 6 pixels at most each |

- **Peak:** in the outline seen from above, that is, the first opaque row of each column of the box, a run of columns of equal height that is higher than what it has on both sides. Outside the box there is nothing, so an end counts as lower.
- **Lines of shell:** in some row or some column of the body there are at least that many runs of `R` or `K`, each separated from the next by `P` only. A line through the middle of a spiral crosses each turn twice. So the adult, with one turn more, has at least two lines more than the baby.
- **Feet of Nubelo:** 2 px high, rows 27 and 28, which are the rows that the recipes leave still. In both rows they are the only two runs of opaque pixels, and row 26 is a single run that joins them. So the drop of the adult ends on row 25 at the latest.

### Only seen, not measured

The turns read as one spiral and not as stripes; the antennae of Lunilla are half moons and its wings, `H`, small in the baby and open in the adult; the crack of Rocalín, of 3 to 6 pixels; the cheeks `H` of Nubelo and Caracola; round low bodies without long limbs; and the «No dibujar» of each card. Whoever draws looks at each one enlarged, and a person approves them in the end.

### Decided by the orchestrator

«Decidido por el orquestador; pendiente de revisión del responsable de producto»:

- **Feet of Nubelo:** the strict reading above. The adult was redrawn for it: its drop hangs two rows higher, from a fourth lobe two rows shorter.
- **Band of the egg of Nubelo:** level means the same `S` rows in every column inside the outline.
- **Stripe of the egg of Rocalín:** there is `T` in every column inside the outline, and its top row in the first column is not that of the last. The stripe was moved down two rows to reach the last column.
- **By eye and not by a test:** the antennae of Caracola and Lunilla and the crack of Rocalín.

### Where it is tight

- The holes of the face need 12 columns inside the outline and end on row 24, so with the eyes over the mouth the eyes start on row 18 at the latest and row 17 is already body. Above it the baby of Lunilla has 2 rows for the antennae, Rocalín 3 for the grass and Nubelo 3 for what separates the lobes.
- The baby of Chispín is 14 wide: `eyes` can only be at `x = 10`.
- The belly of the adult of Chispín needs room under the mouth: put the face higher than in the others.
- `sleep` lowers the body by up to 2 rows and discards rows 25 and 26. A feature there, disappears: look at that frame. The drop of Nubelo ends on row 25 and keeps its `S` in every frame.
- On a face `C` the shine of the open eye does not show: only the three `K` of each eye are seen. The glyphs are shared and do not change.
- `crack` is `K` over the egg, and on the `V` of Lunilla it has little contrast. The layer is of story 3.1 and does not change here either.
- The babies most alike in size are Musguín, Rocalín and Lunilla, all 16 wide. In story 3.4 Farolete will have the boxes of Chispín, 14×16 and 20×22, and Trenzo, 18×14 and 24×18, that of the adults of Caracola and Lunilla.

## How a person reviews the art

`art:sheet` still does nothing: the contact sheet, `docs/art/hoja-de-contacto.png`, is of story 3.4, and there a person approves the look and the originality of all 8 (E03-REQ-75, R-E03-01). Until then the review is the text of each map in the diff and the PNG, enlarged without smoothing. Nobody but a person can say that a drawing does not resemble the character of another product: the tests only check what is measurable.

## What changes of earlier stories

Checked by running the whole of `test/node/art` with a throwaway rule 8: only these four tests of Node fail, because they use the body of Musguín for two Species.

| Test                                                                                                                   | Who and when          | Why                                                                                                             |
| ---------------------------------------------------------------------------------------------------------------------- | --------------------- | --------------------------------------------------------------------------------------------------------------- |
| `build.test.ts`, «E03-REQ-30: a Species that is in `art/` has its sheets, by the name of its file»                     | Test track            | The second Species needs bodies of its own                                                                      |
| `rules.test.ts`, «E03-REQ-14: with an error of rule 1 in …, the other files are still judged», three of its four cases | Test track            | The same: it expects exactly two lines                                                                          |
| `e2e/specs/scene.spec.ts`, «E03-REQ-01, E03-REQ-31: every sheet that the style sheet names is served as image/png»     | At the merge with 3.2 | 41 sheets instead of 11, and its comment. Story 3.2 is changing that file now, so neither track touches it here |

At that merge, `public/sprites/`, `sprites.css` and `manifest.ts` are not merged by hand: `pnpm art:build` writes them again. `pnpm art:check` then weighs the new sheets too.

## Where the documents disagree (PINNED)

| What                                                                       | Which holds                                                                       |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| E03-REQ-67 asks for a row and a column, and a silhouette has none at fault | The corner of the box, as the design says of the rules without a pixel at fault   |
| «Dos patitas de 2 px»                                                      | 2 px high. The card of the adult does not name them, and it keeps them (D-E03-23) |
| `egg` of Lunilla without `H` nor `Y`                                       | The palette is that of the three stages together, not of each                     |
| The design has rule 8 «texto» with the other Species                       | The other is the earlier id                                                       |

## Tests

In `apps/api/test/node/art/`, importing only `../../../../web/scripts/art/index.ts` and what is in that folder. No browser test: no screen shows these Species, and `scene.spec.ts` already asks for every sheet that the style sheet names.

| File               | What                                                                   |
| ------------------ | ---------------------------------------------------------------------- |
| `distinct.test.ts` | Rule 8, on invented bodies in temporary folders                        |
| `species.test.ts`  | The five Species of the repository against «The five Species»          |
| `shapes.ts`        | Peaks, runs and components. `support.ts` is not changed: 3.2 may do so |

## Requirement → where it is tested

The test track completes the last column.

| E03-REQ  | What is checked                                                                                     | Where                                                                                                 |
| -------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 59       | The 30 PNG with their sizes, the manifest and the content that still knows only Musguín; the weight | `species`: «the sheets»; `checkArt` on a copy of the real folder is there too                         |
| 60       | Silhouette, letters and single drawing of each egg                                                  | `species`: «inside, the egg…», the silhouette, «the drawing of … is central»; `shapes` measures first |
| 61       | Boxes, holes and anchors; that the frames carry the shared glyphs                                   | `species`: for each of the five, the rules, holes, boxes, one piece and every frame                   |
| 62 to 66 | The tables of «Each one»                                                                            | `species`: palette, «the eggs», «what tells the baby and the adult»; `shapes.ts`                      |
| 67       | 15 and 16, 29 and 30; the place; the order; three Species; the eggs; Nubelo over Rocalín            | `distinct`; `build` and `rules` give their second Species bodies of its own                           |

## Not testable here

- That each one is seen as what it is, and that it is original (R-E03-01): a person, with the contact sheet of story 3.4.
