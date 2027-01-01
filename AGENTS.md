# For whoever works here next

Read `spec/README.md` first: it holds the rules. `docs/adding-a-set.md` is the way to add a set.

- **The root is fixed.** New work goes in `sets/<name>/`, or in the folder it already belongs to.
- **Never edit above `/* component */`** in a component. The marked blocks there come from `spec/core.js`, the set's `parts/` and `spec/shared/`, which draws 18 components, several options and the extra components once for all sets. Change them there and run `node tests/check.mjs --stamp`. `/* icons: plus minus */` copies only those two icons.
- **Forms, lists, dates and dialogs open and close through `layer()` in `spec/core.js`, never through code of a set's own.** `spec/README.md` lists what must keep working. A branch older than `main` has an old copy: merge `main` and stamp again before you finish a set.
- **Tags, attributes and events come from `spec/contract.json`.** Changing one means changing every set, so ask the owner first.
- **Design from scratch.** The owner asked not to take ideas from their animations repo.
- **Keep the phone's clock readable.** Behind the clock and the gesture line it is light in light mode and dark in dark mode, in every set and palette. The owner asked for this in every set. `spec/README.md` says how; `node tests/clock.mjs` measures it in Chrome.
- **Words keep clear, panels hold still, forms are sent once.** No label may meet a line or another label, whatever its length, at 320 to 430 wide and with large text. A panel with a field in it may not jump when the keyboard comes or goes: give it its height in `%`, never in `vh` or `dvh`, and use `spec/shared/still.js`. One tap sends a form once. `node tests/phone.mjs <set>` measures all of this in Chrome; `--words` still finds faults in Bead and Cove when four long labels share a bar.
- Run `node tests/check.mjs`, `node tests/clock.mjs <set>` and `node tests/phone.mjs <set>` before you commit. Then look at the result at phone size, in light and dark.
- Work on a branch and open a pull request. The owner merges it.
- `pack.json` and `spec/agent.json` are made by `--stamp`. Change their sources, never them.
- **Taking a set out:** delete its folder and add its name to `publish/retired.json`. Never take its files or entries off the website: apps built with it need them, and Banava's admin page stops working without the entries. Taken out so far, by the owner's choice: Drift on Dec 25, 2026, Fan, Drape and Deck on Dec 28, and Fold and Inlay on Jan 1, 2027.
- Don't change files in the Banava repo from here. `docs/banava.md` says how Banava uses the sets and what must not change shape; keep it true.

State on Dec 28, 2026: Etch 1.1.0 was complete, 54 components and 9 palettes. `tests/behaviour.js` passed in desktop Chrome (289 of 289, light and dark), also with less motion. Nothing of the 18 newest components has been tried on a phone, in Android WebView, or inside Banava.

The owner wants looks that are calm and easy to read, never very colourful or cartoony, and wants to see a new one as a picture before it is built.

Bead 1.0.0 is complete too, with the same tests passed: on its own, half and half with Etch, and with less motion. It hasn't been on a phone. Its bead is placed by one registered number, `--bead-x`, on the row it glides along (`glide` in `sets/bead/parts/motion.js`); the words there read the same number, so each letter changes colour as the bead's edge passes it. It carries a font: Arimo, as data in `theme.css`, for Latin letters, with its licence in `sets/bead/OFL.txt`. `publish/build.mjs` lets the page to try a style on load such a font, and leaves the policy of every other set's page as it was released.

Bead 1.1.0 adds 34 extra components (`"extra": true` in the contract), chosen by the owner on Dec 27, 2026; the other sets stay as they are until the owner asks. `tests/behaviour-more.js` passes for them (176 of 176) in Bead, light and dark, with less motion, and in a page of Etch with half its components from Bead. Tried in desktop Chrome only: the recorder's microphone, sound, vibration and scrolling by finger need a phone. To give another set some of them: a file per component in its `components/`, entries and a new version in its `set.json`, and a `guide` version there that nobody has used.

A trap in Chrome: on an SVG `<g>` it loses `translate` while `transform` is animated, so use two groups, one in the other.

Another: `--_l`, `--_r`, `--_t` and other names given to `@property` are registered and not inherited, so set them on the element that draws, never on its parent for a `::before`, and don't use such a name for something else: look for it with `grep -r "@property" sets spec` first.

Another: a panel, a month or a flap appears in several components, so its styles hang on an attribute with the set's name (`data-bead-panel`), not on a tag. Without the name, one set's styles land on the other's parts when an app mixes them.

And one on colour: `oklch(from grey … c h)` turns a nearly grey colour red, because the browser gives it no hue. Work such colours out with `oklab(from …)`, as `sets/bead/parts/motion.js` does.

Bead 1.2.0 made every button and bead one flat colour, with a thin shadow. The owner had found the gradient, the bright top edge at night and the glow below too glassy (Dec 28, 2026). Keep buttons solid in new sets too.

Bead 2.0.0 is a new look the owner chose from pictures on Jan 1, 2027: amounts are strings of beads that can be counted. It also has Cove's two extras, `cover` and `action-bar`, drawn its own way (round bites for the buttons, the title under the picture). What to know before changing it:

- `sets/bead/parts/beads.js` draws every string and ring. `beadUnit` picks what one bead stands for (1, 2, 5, 10, 20, 25, 50 and so on, the smallest that fits), and the last bead is as large as what is left over. `beadKey` writes it out, as in "= 250 steps". Show that line wherever a bead isn't one unit.
- Nothing may cut a bead. A chart's goal line has room of its own between two rows, with the beads up to the goal under it and the rest above it, and `fit` prefers a bead that makes the goal full rows (2.0.1).
- Beads that aren't reached use `--bead-rest`, kept above 3 to 1 on the card and the page in all nine palettes, light and dark, because pale looks are hard to read for people with weak eyes. Don't make them fainter.
- Its transitions are a third shorter than they were in 2.0 (2.1.0), because the owner found them slow. Times in its own code are written out; `"pace": 0.667` in `set.json` shortens the ones in `spec/shared/` as they are stamped in (`paced` in `spec/parts.mjs`), except in `ui-slide-confirm`. What loops, a finger's hold and a message's reading time keep their length.
- In `ui-tab-bar` only transforms move, and `change` is sent a frame after the tap. Before that, the bead waited until the next screen was laid out, which took longer than the glide itself on a slow phone.
- The font is Instrument Sans with somewhat wider spaces, as data in `theme.css`, named "Bead Sans"; the signs for rupee, lira and rouble come from Arimo. Both licences are in `sets/bead/OFL.txt`.
- Titles have letters of their own, Bricolage Grotesque at one weight, named "Bead Title" and reached through `--ui-display`. The owner turned down three headings with a device in them (a bead, a capsule, a string) and asked for a good font at a good size, so keep it at that. `ui-header` picks the size in `fit`: 54 px on one line, two lines for a long title, smaller only when a word would break, and it says in `--_more` how far below it the page starts. Section titles are the app's plain `h2`, styled at the end of `theme.css`. Figures and everything else stay in Bead Sans.
- `sets/bead/guide.md` tells the model how to put a screen together, like Cove's.
- `ui-slide-confirm` has the new look only. More movement and a height option are for later, when the owner asks.

`tests/behaviour.js` (508 of 508) and `tests/behaviour-more.js` (230 of 230) pass in desktop Chrome, light and dark, with less motion, and the first half and half with Cove and Etch. It hasn't been on a phone or in Banava.

Etch 2.0.0 is a new look the owner chose from pictures on Jan 1, 2027: one line runs down the screen, through everything that stands in a column. It has all 90 components. What to know before changing it:

- `sets/etch/parts/line.js` draws the line. A component that takes part has `_rail(side, lone, first, last)`, the points where the line crosses it from left to right, or `_room`: the line goes over it, down one side and back under it. `"soft"` is a room that draws nothing when it stands alone. The column they stand in draws one path for each stretch, in the first component of it, and sets `--etch-al`, `-ar`, `-bl` and `-br` (room at each side, above and below where it crosses). Words or pieces of another set between two components end a stretch.
- A card that holds only such pieces lets the line through (`data-through`), and so does a wrapper of the app's own with pieces side by side. A component that could not be built doesn't take part, so it can't stop the line of the others.
- The line comes last in its component, under its heavy parts by `z-index`, so that an app that reads `children` finds its own first. What is heavy and what the thin line leaves beside it move together: `glide` steps one number and draws both in the same frame.
- A goal in `ui-chart` stops short of the line on both sides (the path `air`), so the two never run into each other.
- Colours are tinted from the accent, in `theme.css`. The thin line (`--ui-ink-3`) has more than 4.5 to 1 on the page in all nine palettes. Keep it there: it carries the layout.
- The fonts are Hepta Slab and Schibsted Grotesk, as data in `theme.css`, with their licences in `sets/etch/OFL.txt`. In the second the even figures leave points and colons alone.
- `ui-header` is what the owner picked from two drawings ("round the title"): the line goes round the title, heavy, as round a chosen tab. The bar in the layout always has its small size and the rest is its margin, so nothing in the page moves; `size()` works out the line at the top of the page and in the bar, and `follow()` goes from one to the other with the scrolling. With less motion it changes at once.
- Section titles are the app's own `h2` and `h3`. `theme.css` sets them in the slab font, with `:where()`, so anything the app writes wins.
- `ui-slide-confirm` has the new look only, as in Bead.

`tests/behaviour.js` (508 of 508) and `tests/behaviour-more.js` (218 of 218) pass in desktop Chrome, light and dark, with less motion, and half and half with Cove and Bead. It hasn't been on a phone or in Banava.

Cove 1.0.0 is complete: the 54, Bead's 34 extra components, and two of its own, `cover` (a picture with its corners cut out) and `action-bar` (the one step that finishes a screen). The owner approved it as a picture and asked for no generic look, so what makes it itself is inside the components: the bay in a pressable `ui-card` and in `ui-cover` (`path()` and masks, not pieces laid on top, so any page colour shows through), two-tone titles in `ui-header`, the lines of `ui-gauge`, and circles that swell into capsules (`swell` in `sets/cove/parts/motion.js`). `sets/cove/guide.md` tells the model how to put a screen together with them; `makeAgent` adds such a file to the rules of a set that has a guide version of its own, so changing it needs a new version too. `tests/behaviour.js` (289 of 289) and `tests/behaviour-more.js` (218 of 218) pass in desktop Chrome, light and dark, with less motion, and the first half and half with Etch. It hasn't been on a phone or in Banava. Its font is Manrope, as data in `theme.css`, with the licence in `sets/cove/OFL.txt`. Its blue for data is worked out from the accent, so a palette needs no third colour.
