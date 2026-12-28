# Contracts for both tracks – story 3.2

What the two tracks of story 3.2 share: «Se ve cómo está sin leer», E03-REQ-33 to 58 and 79 to 82. The design is `arch-epic-escena-pixel-art.md` (AD-50 to AD-56) and the drawings and times are in `DESIGN.md`, «Escena de la mascota (E03)», and `EXPERIENCE.md`, «Animaciones de la mascota (E03)». [CONTRACTS-3.1.md](./CONTRACTS-3.1.md) and those of E02 still hold except for «What changes of earlier stories». The test track does not read `apps/*/src` or `packages/*/src`, nor `apps/web/scripts` beyond `art/index.ts` and `art/types.ts`.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that both tracks agree. It was decided during the build and the product owner has yet to review it.

## What this story does not have

There is no route, request, schema, table, migration, policy row, error code, content, rule of care or security event. The web only paints what E02 already answers (INV-10). The only new visible text is «Más calentito», `LABELS.results.warm`. The manifest has no new field.

## What the contract commit has

- `apps/web/src/scene/look.ts`: the type `Playing`, now with `touch`; `TIMELINES`, the steps and times of everything that is played, which is complete; and `lookOf(pet, step)`, the pure function from the newest view and the step to what is painted. `PetScene` already paints with it, but until the build it gives the scene of story 3.1.
- In the generator, `MAX_PNG_BYTES`, `MAX_SPRITES_BYTES` and `overweight(sizes)`, which throws and nobody calls yet.
- `LABELS.results.warm`.

No screen changes. No art is drawn.

## The scene at rest

The first row that applies. Nothing of the others is painted.

| State                   | `data-animation` | Background, `data-scene` | State layers, from back to front | Sky     | Ground   | Shadow   | Badge         |
| ----------------------- | ---------------- | ------------------------ | -------------------------------- | ------- | -------- | -------- | ------------- |
| «Sin Carogotchi»        | `wobble`, still  | `sky-day`                | `nest`, still                    | `sky`   | `leaf`   | `forest` | None          |
| Egg                     | `wobble`         | `sky-day`                | None                             | `sky`   | `leaf`   | `forest` | `badge-egg`   |
| Egg with `hatchReady`   | `wobble`         | `sky-day`                | `crack`, still                   | `sky`   | `leaf`   | `forest` | `badge-egg`   |
| `asleep`, whatever else | `sleep`          | `sky-night`              | `zzz`                            | `night` | `forest` | `ink`    | `badge-sleep` |
| `wellbeing` is `sick`   | `ill`            | `sky-day`                | `blanket`, `thermometer`         | `sky`   | `leaf`   | `forest` | `badge-sick`  |
| `wellbeing` is `sad`    | `sad`            | `sky-rain`               | `rain`                           | `mist`  | `leaf`   | `forest` | `badge-sad`   |
| Any other baby or adult | `idle`           | `sky-day`                | None                             | `sky`   | `leaf`   | `forest` | None          |

- «Sky» is the `background-color` of `.pet-screen`; «Ground», that of `.pet-screen__ground`; «Shadow», that of `.pet-shadow`. The screen has the class `pet-screen--rain` or `pet-screen--night`, and none by day.
- **DOM**, inside the element with `role="img"` and in this order: `[data-scene]`, `.pet-shadow`, `[data-testid="pet-sprite"]`, the state layers and the action layer, each one a `[data-layer]`. There is one `[data-scene]` and one sprite at every moment. All of it is `aria-hidden`; the names are those of E02.
- The badge, the marked keys and the texts stay as in E02. Asleep and sick, «Curar» stays marked.
- «Still» is the class `sprite-still`, and `animation-name` is `none`.
- A refresh that brings another state changes the scene at once, without a transition.
- **«Sus Carogotchis»** (D-E03-17): the first frame of the row of the state, still, at ×2, without background or layers. An egg is `wobble`, also with `hatchReady`.
- A Species without a sheet has all of this too, with the sheet `unknown`.

## What is played

Only after the right answer of the server (E03-REQ-45), or a touch. «Once» is the class `anim-once`.

| What           | With motion                                                                                                            | Total   | With less motion                                                                              | Text with less motion |
| -------------- | ---------------------------------------------------------------------------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------- | --------------------- |
| `feed`         | `eat` twice, `crumbs`                                                                                                  | 1600 ms | The state, and `crumbs` for 2000 ms                                                           | `results.feed`        |
| `clean`        | `happy` twice, `bubbles`                                                                                               | 1200 ms | The state, and `bubbles` for 2000 ms                                                          | `results.clean`       |
| `play`         | `happy` twice, `sparkle`                                                                                               | 1200 ms | The state, and `sparkle` for 2000 ms                                                          | `results.play`        |
| `heal`         | `happy` twice, `bandage`                                                                                               | 1200 ms | The state, and `bandage` for 2000 ms                                                          | `healed`              |
| `heal`, asleep | `sleep` goes on, `bandage` in the place of `zzz`                                                                       | 1200 ms | The same as `heal`                                                                            | `healed`              |
| `warm`         | `wobble` once                                                                                                          | 800 ms  | Nothing: the meter and the text                                                               | `results.warm`        |
| `sleep`        | Nothing: the scene changes                                                                                             | –       | Nothing                                                                                       | `results.sleep`       |
| `wake`         | Nothing: the scene changes                                                                                             | –       | Nothing                                                                                       | `results.wake`        |
| Touch          | `happy` once, without a layer                                                                                          | 600 ms  | Nothing                                                                                       | None                  |
| Hatching       | `hatch` of the egg                                                                                                     | 1200 ms | The egg with `crack` for 1000 ms, and the baby for 1000 ms, both still                        | None                  |
| Growing        | The baby in `idle`, still, 600 ms; the same with `sparkle`, 800 ms; the adult in `idle`, still, 600 ms; then its state | 2000 ms | The baby in `idle`, still, 1000 ms; the adult in the first frame of its state, still, 1000 ms | None                  |

**The scene of an action.** The background, the state layers, the badge, the meters and the name are, from its first frame, those of the newest view that the web has, which is normally that of the answer (E03-REQ-80). A Carogotchi that was sad and is well after eating eats under `sky-day`, without `rain`; one that is still sad eats under the rain. There is one exception: `zzz` is not painted while `bandage` is (see «Decided by the orchestrator»).

**The text.** It appears together with the first frame, not at the end. With motion only «¡Ya está bien!» does (D-E03-16), also asleep. It does not go with the layer: like every message of Casa, it stays until the next thing that the person does.

**Time (PINNED).** One timer for each step, started when it is painted, and not `animationend`: `heal` asleep has no end, and an animation that is cancelled never says so. A step never lasts less than its time. Less motion is read once, when the playing starts; if the system changes in the middle, the style sheet stops everything and the time goes on.

**A new stage waits for its sheet.** What first shows the baby of a hatching or the adult of a growing (Casa or the still baby, and the still adult) starts when it is due and the sheet has loaded or failed, or 2000 ms after it was due, whichever comes first. Until then what was seen goes on: the last frame of `hatch`, the cracked egg, or the baby with `sparkle`. The times of the table are those of a sheet that comes in time; with less motion it waits the same, and what comes after lasts as always. A sheet that failed shows `unknown`. «¡Vale!» works meanwhile. See «Settled in the convergence».

**Playing again** (E03-REQ-81). Each playing has a new sprite and a new action layer, so both start from the first frame. The button, the image, the background and the state layers are not replaced.

### Who goes first (PINNED unless a decision is named)

| While something is played                                | What happens                                                                                                                                |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Another care is confirmed                                | It takes the place of what is played, a touch included                                                                                      |
| `sleep` or `wake` is confirmed                           | What is played ends there and the scene of the state is seen                                                                                |
| A touch                                                  | Nothing, whether a care (D-E03-13) or another touch is played (D-E03-18). It does not clear the message either. Afterwards it answers again |
| A key is touched                                         | It sends its command as always. What is played goes on until the answer                                                                     |
| A command is refused, fails or has no answer in 10 s     | What is played goes on to its end. The refused one plays nothing                                                                            |
| A refresh brings another state                           | Background, state layers, badge and name change at once; the animation and the action layer go on for the time they have left               |
| … and in that state it is asleep                         | The same, but the animation is `sleep`, as in `heal` (D-E03-21)                                                                             |
| … and the animation is not in the sheet of its new stage | An egg being warmed that was born on another device: the scene of the state, without the action                                             |
| A refresh finds the session over, or of another profile  | Casa goes, with its timers. Nothing is left over the PIN or «Elegir perfil», and coming back plays nothing                                  |
| The person leaves for «Yo», or grows it                  | The same: coming back shows the state                                                                                                       |

### Answers

- **Slow.** Nothing is played, and no text, meter or layer changes, until the answer. The key stays sunken, as in E02.
- **Refused** (`state_changed`, the daily limit), **no connection, a failure:** nothing is played. The texts are those of E02.
- **After 10 s** the web no longer waits: an answer that comes later plays nothing. «Reintentar» sends the same `commandId`, and its right answer does play.
- **An answer older than what is known** (E02-REQ-91): it is played, over the newest view.
- **An answer after leaving Casa** plays nothing, there or later.

### Touching

- It is a button only for a baby or an adult, in every state, as in E02. When it is not well, a touch does nothing.
- Well, it plays, clears a message and never a «Reintentar» on offer, and calls nobody. With less motion it only clears the message.
- While a key waits for its answer, a touch does play.
- With Enter and Space it is the same. The focus stays on the button before, during and after anything that is played.

### Hatching

- «Ponle nombre» shows the egg still, in `wobble`, with `crack` still, before and during the command. If it fails, nothing changes.
- Confirmed, `hatch` starts and `crack` is no longer a layer: the sheet has it. When its 1200 ms are over, Casa opens with the baby in `idle` and says `hello`. The naming screen shows no baby (D-E03-20).
- With less motion, the egg and the baby are two still images in the naming screen, and then Casa opens.
- «Listo» and «Atrás» stay off until Casa opens, as in E02.
- The name of the image is `egg`, «Huevo», from the answer until the baby is painted; then `babyAlt` (PINNED: the answer has no warmth).

### Growing

- «¡{nombre} ha crecido!» and «¡Vale!» are there from the start, and «¡Vale!» works at once: it opens Casa with the state.
- The background and the state layers are those of the adult in the answer during the whole sequence (D-E03-19): asleep, all of it happens at night, and at the end it sleeps.
- The name of the image says `cría` while the baby is painted and `adulto` from the adult on, with the state of the answer.
- At the end the sprite of the adult loses `sprite-still` and plays its state, also when it is `idle`.

## Asking for sheets

- `PetScene` asks for `layers.png` when it is mounted, in every screen that has it, so the first action is not without its layer (arch-epic, «Performance and budget»). Once a page: neither a refresh nor an action asks for a PNG again.
- `scenes.png` has the three skies: changing the state asks for nothing.
- When hatching starts, not before, it asks for the sheet of the baby; when growing starts, for those of the baby and the adult (PINNED: they are seen in what is being played, so E03-REQ-31 holds).
- Neither a silhouette nor `unknown` is asked for unless needed. If `layers.png` fails, the layers are not seen and everything else works.

## The art to draw

Files of `apps/web/art/layers/`, with the grammar of story 3.1, which already accepts all these names. No new section or key.

| File          | Frames, `ms` | Letters | Where its pixels are                                                                                   |
| ------------- | ------------ | ------- | ------------------------------------------------------------------------------------------------------ |
| `rain`        | 2, 400       | `T K E` | Rows 0 to 11, or columns 0 to 5 and 26 to 31                                                           |
| `blanket`     | 1, 200       | `R C K` | Rows 22 to 29. Above row 26, only columns 0 to 5 and 26 to 31                                          |
| `thermometer` | 1, 200       | `C B K` | Columns 27 to 31, rows 9 to 20                                                                         |
| `zzz`         | 2, 600       | `C`     | Rows 0 to 10, columns 19 to 31                                                                         |
| `bubbles`     | 2, 300       | `S E C` | Rows 0 to 11, or columns 0 to 5 and 26 to 31                                                           |
| `bandage`     | 1, 200       | `P M K` | Rows 2 to 9, columns 20 to 31                                                                          |
| `crumbs`      | 2, 200       | `G Y K` | Columns 0 to 5 and 26 to 31                                                                            |
| `sparkle`     | 4, 200       | `Y C`   | Rows 0 to 11, or columns 0 to 5 and 26 to 31                                                           |
| `sky-rain`    | 1, 200       | `M L`   | `L` on rows 29 to 31, `M` on the rest                                                                  |
| `sky-night`   | 1, 200       | `N F C` | `F` on rows 29 to 31, `N` on the rest, and one moon `C` inside rows 1 to 8 and columns 1 to 8 (PINNED) |

- The maps of `DESIGN.md` are taken letter by letter: `blanket`, `thermometer`, `zzz` 0 and `rain` 0. Musguín, the faces and the art of story 3.1 do not change.
- Every frame has something drawn, the first one enough to be understood on its own, and no two frames of a layer are the same.
- **`rain` 1 (PINNED):** the same cloud, and every drop 2 pixels lower. `DESIGN.md` would take the middle drop of column 22 to row 12, over the body: what leaves the zone is not drawn.
- **`zzz` 1 (PINNED):** both letters 1 pixel higher, and the small one also 1 to the left. The top row of the big one leaves the grid.
- **No flashing** (E03-REQ-53): in no layer does a pixel turn on more than 3 times a second, counting its loop. One turn on per loop is always within that.
- `bandage` takes the place of `zzz` when it heals asleep: both are in the same corner. It lies over the body of a tall adult that jumps, and that is meant.
- No skull, tombstone, ghost, cross or countdown (E03-REQ-56).

`layers.png` still measures 128×352 and `scenes.png`, 96×32. The row of `gift` stays empty until story 3.4. The number of files does not change.

## The weight

E03-REQ-57, from this story on.

| What is weighed                                                     | Maximum, still allowed | In `index.ts`       |
| ------------------------------------------------------------------- | ---------------------- | ------------------- |
| Each PNG of `public/sprites/`                                       | 4096 bytes             | `MAX_PNG_BYTES`     |
| All the files of `public/sprites/` together, `sprites.css` included | 153 600 bytes          | `MAX_SPRITES_BYTES` |

- `overweight(sizes)` takes the bytes of each file by its path from `apps/web`, such as `public/sprites/layers.png`, and gives one line for each PNG that is too heavy, in the order of the map, and one more, the last, if the total is. `sprites.css` has no limit of its own.
- `apps/web/public/sprites/layers.png: weighs 5120 bytes, maximum 4096` and `apps/web/public/sprites: weighs 160000 bytes, maximum 153600`.
- `checkArt` weighs the files on disk, which are what is served, orphans included (PINNED), and adds those lines after its own. So a file can have two lines. With a broken rule it does not weigh, as it does not compare.
- `writeArt` does not weigh (PINNED: the requirement is of `art:check`): the art is written so that it can be looked at, and CI refuses it.
- To go over 4 KiB in a test, a layer with noise in its frames is enough.

## Focus and layout

- The order is that of story 3.1, in every state.
- **The ring of the drawing is `sun` at night** and `ink` in the other states, 4 px wide; that of everything else in the `device-frame` stays `ink`. It changes with the state while it has the focus.
- The sizes are those of story 3.1, in every state and while something is played: the background, the sprite and every layer have the same side and the same place. At 320 px, 160; at 360 px, 192; at 360 px with text at 200 %, 160. No sideways scroll, also with «Más calentito» or another text on the page.
- No layer covers the badge, and nothing that is played moves a key or a meter. The text of the result has the room of any other message.

## Reading it in a test

No test compares pixels.

- **What is seen:** `data-animation`, `data-stage` and the classes of the sprite; the list of `[data-layer]`; `data-scene`.
- **What moves:** the computed `animation-name`, and `getAnimations()[0]` for its duration, its iterations and, paused at `(k + 0.5) × ms`, its frame. With less motion `getAnimations()` is empty and `background-position-x` is `0%`. Read a playing in a single `evaluate`: it lasts under 2 s.
- **How long:** a `MutationObserver` in the page that notes each scene with `performance.now()`, set before the touch. No less than the time minus 20 ms, and no more than the time plus 500. The instant of the answer is its `responseEnd`.
- **That it starts again:** the sprite is another element than before; the button is the same.
- **What does not happen:** the observer noted nothing else.
- Do not use `page.clock`: it also stops the effects that start what is played.
- The states are seeded with `givePet`, with stats that agree with them. What another device does, with `changePet` and `comeBackToTheApp`.

## Decided by the orchestrator

«Decidido por el orquestador; pendiente de revisión del responsable de producto», in the epic:

- **D-E03-18:** a touch does not start another touch again.
- **D-E03-19:** growing happens in the scene of the resulting state, with both still images in `idle`; with less motion the adult is already in its state.
- **D-E03-20:** the birth ends in Casa, without an image more, and the egg shows its crack while it is given a name.
- **D-E03-21:** an animation never wakes one that is asleep, and «Dormir» and «Arriba» end what is played.

Settled in the convergence, and now D-E03-29 to D-E03-32 and D-E03-35 in [the epic](../../../_bmad-output/initiative-caromagotchi/tickets/epic-escena-pixel-art/epic-escena-pixel-art.md). «Decidido por el orquestador; pendiente de revisión del responsable de producto»:

- **D-E03-29:** `zzz` goes while `bandage` is seen. The plaster covered most of both letters and left loose cream pieces around it, which looked like a broken drawing. `zzz` comes back when the step ends. The pet stays asleep (D-E03-21): `sleep`, the night, `badge-sleep` and the name do not change. It is the same if it falls asleep on another device while it is healed. The other action layers do not hide `zzz`.
- **D-E03-30:** A pixel «turns on» only when it goes from transparent to opaque. A change of colour is not a flash.
- **D-E03-31:** «Letters» are exactly those: a layer uses all the letters of its row and no other.
- **D-E03-35:** A new stage waits for its sheet, 2000 ms at most. On a slow connection the scene was empty after the birth, and the adult was missing during its still image. The 2000 ms count from the instant when the new stage was due, not from the answer.
- **D-E03-32:** With less motion `warm` plays nothing at all: the sprite is not replaced either.

What it does and no test asserts (PINNED as built):

- `sleep` during a `heal` does not have `anim-once`: it goes on in its loop.
- When a playing ends, the sprite is not replaced. The same element goes back to the animation of the state.

## Where the documents disagree (PINNED)

| What                                | Which holds                                                                        |
| ----------------------------------- | ---------------------------------------------------------------------------------- |
| The sky of a sick one               | `sky-day` (E03-REQ-35), not the `paper` of E02                                     |
| «Ninguna se dibuja sobre el cuerpo» | `blanket` does cover the feet, from row 26 (E03-REQ-79)                            |
| The end of growing                  | The state (D-E03-14), not always `idle` as `EXPERIENCE.md` says                    |
| When what is played ends            | A timer, not the `animationend` of the design. `Sprite` keeps its `onEnd` as it is |
| `Playing`                           | It gains `touch`, which the design does not have                                   |
| Who has the weight limit            | Story 3.2, not 3.1 as AD-55 says                                                   |

## What changes of earlier stories

The test track changes these, and nothing else of them.

| Test                                                                                                                              | Why                                                                                                      |
| --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `care.spec.ts`, «four states told by the badge and the name, under one sky» and the three of the priority                         | The skies are `sky`, `mist`, `sky` for sick and `night`                                                  |
| `care.spec.ts`, «an accepted action makes it hop twice in 2 s at most» and «a touch on a well one makes it hop twice»             | They play `eat` and `happy`. The image does not move: only the sprite changes its frames                 |
| `care.spec.ts`, «the icon of the action is beside the drawing for 2 s», two tests                                                 | The layer takes its place (D-E03-12): `hasIconOf` stays false. With less motion `crumbs` is seen for 2 s |
| `care.spec.ts`, «a touch on one that is … does nothing», «asleep, an accepted action does not make it hop» and «it stays sunken…» | `followDrawing` can no longer fail. They look at the sprite and the layers instead                       |
| `care.spec.ts`, «nothing moves and each result is said in words», two tests                                                       | The same                                                                                                 |
| `care.spec.ts`, «“Calor” says nothing extra»                                                                                      | It says «Más calentito» with less motion, and nothing with motion                                        |
| `care.spec.ts`, «the focus is seen over the sky of a sleeper»                                                                     | The ring is `sun`                                                                                        |
| `scene.spec.ts`, «… it keeps `idle` and the sky of the day until story 3.2», three tests                                          | The table of «The scene at rest»                                                                         |
| `scene.spec.ts`, «hatching and growing», six tests                                                                                | The images of this file: with motion `egg:hatch` is not still, and the adult ends without `sprite-still` |
| `adoption.spec.ts`, «the egg is seen for … ms after the answer and the baby for … ms», two tests                                  | With motion, 1200 ms and then the baby, already in Casa; with less, 1000 and 1000                        |
| `growth-names.spec.ts`, «the adult comes … ms after the answer», three tests                                                      | 1400 ms with motion and 1000 with less                                                                   |
| `check.test.ts`, «a PNG with the same pixels, compressed otherwise, is left alone»                                                | Level 0 leaves a PNG of 24 KB, over the limit: level 1 gives other bytes and passes                      |

`followDrawing` and `hasIconOf` may go if nobody uses them. The rest of the suite stays as it is and has to pass.

## Browser tests

In `e2e/specs/scene-states.spec.ts`, with its steps in `e2e/support/scene-states.ts`, which may import from `scene.ts` and `care.ts`. Its Family is «Olivo Dieciocho», with the code `1818STATE8` and the Members «Noa 18» and «Gil 18».

**No test of this story is `@ci`:** that of story 3.1 is the only one of the epic (arch-epic, «Test strategy»), and nothing here is an access rule or needs the built output. The subset stays at 56 on `mobile`.

Those of the generator go in `apps/api/test/node/art/`: `weight.test.ts` and `layers.test.ts`. There are no unit tests in `apps/web`, as in story 3.1.

## Not testable here

- That a child of about 6 tells the four states apart and finds the key to feed (E03-REQ-58): a person. Until then the story stays `built`.
- That the drawings are clear, kind and original: a person, with the contact sheet of story 3.4.
- Two real phones, Safari included: `preview`.

## Requirement → where it is tested

The test track completes the third column.

| E03-REQ            | What is checked                                                                                        | Where                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| 33, 35, 36, 37, 55 | The table of «The scene at rest», asleep and sick and asleep and sad included, for a baby and an adult | Browser: `scene-states` («at rest», «the ring of the focus»), `care`, `scene`, `layers.test` |
| 34, 54             | The order of the DOM, one image, one button, everything else hidden                                    | Browser: `scene-states` («at rest», every playing, keyboard touch)                           |
| 38                 | `crack` still over `wobble-pause`                                                                      | Browser: `scene-states` («at rest»)                                                          |
| 39 to 44           | Each action: animation, iterations, layer, time and return                                             | Browser: `scene-states` («each action with motion»), `care` («the drawing»)                  |
| 45, 46             | Slow, refused, failed and late answers; 2 s at most; «Yo» works meanwhile                              | Browser: `scene-states` («only after the right answer», «what is asked for», «layout»)       |
| 47, 48, 52         | Hatching and growing, with motion and with less; growing asleep, sick and sad                          | Browser: `scene-states` («hatching», «growing»), `scene`, `adoption`, `growth-names`         |
| 49                 | A touch, twice in a row, during a care, in each state, with the keyboard                               | Browser: `scene-states` («touching», «a second action and touches»), `care`                  |
| 50, 51, 82         | Less motion by the system and by «Menos movimiento»: each state, action and text                       | Browser: `scene-states` («less motion», «layout»), `care` («less motion»)                    |
| 53, 56, 79         | Zones, letters and loops of each layer                                                                 | Node: `layers.test`                                                                          |
| 57                 | 4096 and 4097 bytes, 153 600 and 153 601, and `checkArt` on a heavy sheet                              | Node: `weight.test`                                                                          |
| 58                 | –                                                                                                      | A person                                                                                     |
| 80, 81             | The resulting scene, a second action during the first, two `happy` in a row                            | Browser: `scene-states` («each action», «another device», «a second action»)                 |

## What these tests take for granted

Nothing above says it, or not in these words. If one is wrong, the test is to be changed, not loosened.

**Generator**

- `overweight` takes a `Map` from path to bytes and gives an array of lines. The map has only the files of `public/sprites/`: `checkArt` gives it no other.
- The layers of the repository are exactly the ten of «The art to draw» and `sky-day`, `crack` and `nest`, and each uses all the letters of its row and no other.
- «Turns on» is a pixel that goes from transparent to opaque, the last frame before the first included. A change of colour is not counted.
- «One moon» is one group of `C` pixels that touch, also by a corner. Every other pixel of the sky of the night is `N` or `F`.
- In `zzz` 0 the big letter is rows 0 to 6 and the small one, rows 7 to 10.

**Screens**

- One commit of the page paints the whole of a change: between the rest scene and what is played there is no other scene, and the text is there with the first frame.
- A `heal` with motion that is over asleep or awake ends in the rest scene. Its sprite has 2 iterations awake and loops while asleep.
- In a playing that is replaced, the new sprite and the new action layer are other elements. A refresh keeps both.
- The button of a baby or an adult is around the element with `role="img"`, which holds `[data-scene]`, `.pet-shadow`, the sprite and the layers; each has `aria-hidden` on itself or on an ancestor inside the image.
- The buttons that are off while it hatches say so with `disabled` or `aria-disabled`, and are named «Listo» and «Atrás» by their text or their `aria-label`.
- The «1000 ms» of the egg with less motion count from the answer of `hatch`.
- «¡Vale!» and the heading of the grown screen are there in under 2 s of the touch.
- A sheet comes from the server once a page. When a layer is painted again the browser may look in its own cache, or ask the dev server whether the file has changed (it answers `no-cache`): no byte of it comes, so it does not count.
- Casa says nothing in its first 100 ms, so that a live region announces it. «¡Hola, {nombre}!» comes then and not with the first frame, and the tests touch nothing before.
- With less motion a new sprite, or one that loses `sprite-still`, looks the same: what is counted is what a person can tell apart.
- A session that is of another profile in the middle of a playing is as one that is over: the page goes, with its timers, and nothing is played afterwards.
- No layer covers the badge: their boxes do not touch, in any state or action.

**Not covered:** the loops of the one-frame layers in the browser.
