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

State on Dec 24, 2026: Drift 1.2.0 and Fold 1.1.0 are complete, 36 components each. `tests/behaviour.js` passed in desktop Chrome for both sets and for two mixes, before the fixes that came out of Fold's review. Those fixes, and the ones for plugging into Banava, ran only in jsdom, so run it once more on both sets. Nothing has been tried on a phone, in Android WebView, or inside Banava.

A trap: `--_l`, `--_r`, `--_t` and `--_b` are registered and not inherited, so set them on the element that draws, never on its parent for a `::before`.

Another: a panel, a month or a flap appears in several components, so its styles hang on an attribute with the set's name (`data-fold-panel`), not on a tag. Without the name, one set's styles land on the other's parts when an app mixes them.
