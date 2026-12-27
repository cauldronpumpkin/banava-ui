# For whoever works here next

Read `spec/README.md` first: it holds the rules. `docs/adding-a-set.md` is the way to add a set.

- **The root is fixed.** New work goes in `sets/<name>/`, or in the folder it already belongs to.
- **Never edit above `/* component */`** in a component. The marked blocks there come from `spec/core.js`, the set's `parts/` and `spec/shared/`, which draws 18 components, several options and the extra components once for all sets. Change them there and run `node tests/check.mjs --stamp`. `/* icons: plus minus */` copies only those two icons.
- **Tags, attributes and events come from `spec/contract.json`.** Changing one means changing every set, so ask the owner first.
- **Design from scratch.** The owner asked not to take ideas from their animations repo.
- **Keep the phone's clock readable.** Behind the clock and the gesture line it is light in light mode and dark in dark mode, in every set and palette. The owner asked for this in every set. `spec/README.md` says how; `node tests/clock.mjs` measures it in Chrome.
- Run `node tests/check.mjs` and `node tests/clock.mjs <set>` before you commit. Then look at the result at phone size, in light and dark.
- Work on a branch and open a pull request. The owner merges it.
- `pack.json` and `spec/agent.json` are made by `--stamp`. Change their sources, never them.
- **Taking a set out:** delete its folder and add its name to `publish/retired.json`. Never take its files or entries off the website: apps built with it need them, and Banava's admin page stops working without the entries.
- Don't change files in the Banava repo from here. `docs/banava.md` says how Banava uses the sets and what must not change shape; keep it true.

State on Dec 25, 2026: Fold 1.3.0, Etch 1.1.0, Inlay 1.2.0, Drape 1.1.1 and Fan 1.1.1 are complete, 54 components and 9 palettes each. `tests/behaviour.js` passes in desktop Chrome (289 of 289, light and dark) for all five, for each mixed half and half with another, and for Etch and Fan with less motion. Nothing of the 18 newest components has been tried on a phone, in Android WebView, or inside Banava.

Reed 1.0.0 is complete too, with the same tests passed: on its own, half and half with Fan and with Fold, and with less motion. It has not been on a phone yet either. It moves by `clip-path` polygons worked out for a few moments of each movement (`comb` in `sets/reed/parts/motion.js`), so nothing is laid out again while bars move.

The owner wants looks that are calm and easy to read, never very colourful or cartoony, and wants to see a new one as a picture before it is built.

Bead 1.0.0 is complete too, with the same tests passed: on its own, half and half with each of Fold, Etch, Inlay, Drape, Fan and Deck, and with less motion. It hasn't been on a phone. Its bead is placed by one registered number, `--bead-x`, on the row it glides along (`glide` in `sets/bead/parts/motion.js`); the words there read the same number, so each letter changes colour as the bead's edge passes it. It is the only set that carries a font: Arimo, as data in `theme.css`, for Latin letters, with its licence in `sets/bead/OFL.txt`. `publish/build.mjs` lets the page to try a style on load such a font, and leaves the policy of every other set's page as it was released.

Bead 1.1.0 adds 34 extra components (`"extra": true` in the contract), chosen by the owner on Dec 27, 2026; the other sets stay as they are until the owner asks. `tests/behaviour-more.js` passes for them (176 of 176) in Bead, light and dark, with less motion, and in a page of Fold, Etch, Inlay, Drape, Fan or Deck with half its components from Bead. Tried in desktop Chrome only: the recorder's microphone, sound, vibration and scrolling by finger need a phone. To give another set some of them: a file per component in its `components/`, entries and a new version in its `set.json`, and a `guide` version there that nobody has used.

Deck 1.0.0 is complete as well, with the same tests passed: on its own, half and half with each of Fold, Etch, Inlay, Drape and Fan, and with less motion. It hasn't been on a phone. A plate is one box: the side and the plate below are `box-shadow`s without blur (`sets/deck/parts/look.js`). A thing that moves uses `translate` for its place and `transform` for its hop, or the other way round (`hop` in `parts/motion.js`); on an SVG `<g>` Chrome loses the first while the second runs, so the plates of the chart are two groups, one in the other.

A trap: `--_l`, `--_r`, `--_t` and other names given to `@property` are registered and not inherited, so set them on the element that draws, never on its parent for a `::before`, and don't use such a name for something else: look for it with `grep -r "@property" sets spec` first.

Another: a panel, a month or a flap appears in several components, so its styles hang on an attribute with the set's name (`data-fold-panel`), not on a tag. Without the name, one set's styles land on the other's parts when an app mixes them.

And one on colour: `oklch(from grey … c h)` turns a nearly grey colour red, because the browser gives it no hue. Work such colours out with `oklab(from …)`, as `sets/inlay/parts/motion.js` does.
