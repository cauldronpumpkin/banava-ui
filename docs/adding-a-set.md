# Adding a set

1. Make `sets/<name>/` with `components/`, `notes/`, `theme.css`, `shared.js` and `set.json`. Copy the last three from Drift as a start.
2. Decide the look before you write code: one sentence on shape, depth and colour, and one on how things move. Put both in `set.json`. A set should be recognisable from its tab bar alone.
3. Draw `shared.js`: the motion curves and the icons, under the names in `spec/README.md`.
4. Build the components that show the look best: button, card, segments, row, sheet and tab bar. Show the owner a picture in light and dark, and wait for their answer.
5. Build the rest. Keep `"status": "sample"` until all 36 are there, then write `"complete"`, and the check insists on every one.
6. Run `node tests/check.mjs --stamp`, then `tests/behaviour.js` on a gallery page that uses the set.

Notes can start as a copy of another set's, because tags and options are the same. Change only what a person would see differently.
