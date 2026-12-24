# For whoever works here next

Read `spec/README.md` first: it holds the rules. `docs/adding-a-set.md` is the way to add a set.

- **The root is fixed.** New work goes in `sets/<name>/`, or in the folder it already belongs to.
- **Never edit above `/* component */`** in a component. The marked blocks there come from `spec/core.js` and the set's `parts/`. Change them there and run `node tests/check.mjs --stamp`. `/* icons: plus minus */` copies only those two icons.
- **Tags, attributes and events come from `spec/contract.json`.** Changing one means changing every set, so ask the owner first.
- **Design from scratch.** The owner asked not to take ideas from their animations repo.
- Run `node tests/check.mjs` before you commit. Then look at the result at phone size, in light and dark.
- Work on a branch and open a pull request. The owner merges it.
- `pack.json` and `spec/agent.json` are made by `--stamp`. Change their sources, never them.
- Don't change files in the Banava repo from here. `docs/banava.md` holds the changes it needs; keep it true when a pack, a kit or the notes change shape.

State on Dec 24, 2026: Drift 1.3.0, Fold 1.2.0, Etch 1.0.0, Inlay 1.0.0, Drape 1.0.0 and Fan 1.0.0 are complete, 36 components and 9 palettes each. `tests/behaviour.js` passes in desktop Chrome (145 of 145, light and dark) for all six, and for Etch, Inlay, Drape and Fan mixed half and half with each of the others. Nothing has been tried on a phone, in Android WebView, or inside Banava.

The owner wants looks that are calm and easy to read, never very colourful or cartoony, and wants to see a new one as a picture before it is built.

A trap: `--_l`, `--_r`, `--_t` and `--_b` are registered and not inherited, so set them on the element that draws, never on its parent for a `::before`.

Another: a panel, a month or a flap appears in several components, so its styles hang on an attribute with the set's name (`data-fold-panel`), not on a tag. Without the name, one set's styles land on the other's parts when an app mixes them.

And one on colour: `oklch(from grey … c h)` turns a nearly grey colour red, because the browser gives it no hue. Work such colours out with `oklab(from …)`, as `sets/inlay/parts/motion.js` does.
