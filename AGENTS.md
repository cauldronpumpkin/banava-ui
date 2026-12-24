# For whoever works here next

Read `spec/README.md` first: it holds the rules. `docs/adding-a-set.md` is the way to add a set.

- **The root is fixed.** New work goes in `sets/<name>/`, or in the folder it already belongs to.
- **Never edit between `/* core */` and `/* end core */`, or `/* set */` and `/* end set */`**, in a component. That text comes from `spec/core.js` and the set's `shared.js`. Change it there and run `node tests/check.mjs --stamp`.
- **Tags, attributes and events come from `spec/contract.json`.** Changing one means changing every set, so ask the owner first.
- **Design from scratch.** The owner asked not to take ideas from their animations repo.
- Run `node tests/check.mjs` before you commit. Then look at the result at phone size, in light and dark.
- Don't change files in the Banava repo from here.

State on Dec 24, 2026: Drift has 9 sample components (0.1.0). The owner sees a picture of them before the other 27 are built.
