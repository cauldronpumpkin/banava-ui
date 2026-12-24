# Adding a set

1. Make `sets/<name>/` with `components/`, `parts/`, `theme.css`, `palettes.json` and `set.json`. Copy all but the components from Drift as a start.
2. Decide the look before you write code: one sentence on shape, depth and colour, and one on how things move. Put both in `set.json`. A set should be recognisable from its tab bar alone. It should also be calm and easy to read, also for people with weak eyesight: solid surfaces, strong contrast, no text under 14 px, little colour. The owner turned down looks that were see-through, very colourful or cartoony. Draw it as a picture first and build it once the owner has said yes.
3. Draw the parts: the motion curves, the icons under the names in `spec/README.md`, and how panels and months look. A set can have parts of its own; a component names the ones it needs.
4. Build the components that show the look best: button, card, segments, row, sheet and tab bar. Look at them in light and dark beside the other sets: it should be plain without colours that this is another design. Give main buttons and chosen things `--ui-primary`, and what stands on them `--ui-on-primary`.
5. Pick 8 or more palettes for `palettes.json`, the set's own look first. Two calm colours each are enough; `spec/colour.mjs` makes the rest, and the check says when one is hard to read.
6. Build the rest. Keep `"status": "sample"` until all 36 are there, then write `"complete"`, and the check insists on every one.
7. Run `node tests/check.mjs --stamp`. Then bundle `gallery/scenes/everything.html` with the set's name, look at it in light and dark, and run `tests/behaviour.js` on it. Do the same with half of the components taken from another set.
8. Add the set to the table in `README.md`, and open a pull request. The gallery website picks the set and its palettes up by itself after the merge, once its status is `"complete"`.

The usage notes are in `spec/notes/` and serve every set. Tags, options, events and the names of parts that tests tap (`data-ui="more"`, `"bar"`, `"action"`) stay the same.
