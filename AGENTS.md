# For whoever works here next

Read `spec/README.md` first: it holds the rules. `docs/adding-a-set.md` is the way to add a set.

- **The root is fixed.** New work goes in `sets/<name>/`, or in the folder it already belongs to.
- **Never edit above `/* component */`** in a component. The marked blocks there come from `spec/core.js` and the set's `parts/`. Change them there and run `node tests/check.mjs --stamp`. `/* icons: plus minus */` copies only those two icons.
- **Tags, attributes and events come from `spec/contract.json`.** Changing one means changing every set, so ask the owner first.
- **Design from scratch.** The owner asked not to take ideas from their animations repo.
- Run `node tests/check.mjs` before you commit. Then look at the result at phone size, in light and dark.
- Don't change files in the Banava repo from here.

State on Dec 24, 2026: Drift is complete, 36 components at 1.0.0. The owner approved the look from a sample of 9. `tests/behaviour.js` passes 121 of 121 in desktop Chrome: not yet on a phone, in Android WebView, or inside Banava.

A trap: `--_l`, `--_r`, `--_t` and `--_b` are registered and not inherited, so set them on the element that draws, never on its parent for a `::before`.
