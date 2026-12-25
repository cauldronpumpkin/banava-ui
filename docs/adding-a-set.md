# Adding a set

1. Make `sets/<name>/` with `components/`, `parts/`, `theme.css`, `palettes.json` and `set.json`. Copy all but the components from Etch as a start.
2. Decide the look before you write code: one sentence on shape, depth and colour, and one on how things move. Put both in `set.json`. Start `look` with a few words and a colon, such as "Folded paper:", at most 45 characters before it: Banava's gallery shows only those. A set should be recognisable from its tab bar alone. It should also be calm and easy to read, also for people with weak eyesight: solid surfaces, strong contrast, no text under 14 px, little colour. The owner turned down looks that were see-through, very colourful or cartoony. Draw it as a picture first and build it once the owner has said yes. Put a phone's clock and gesture line in that picture, dark in the light one and light in the dark one: what is behind them must be light in light mode and dark in dark mode (`spec/README.md`).
3. Draw the parts: the motion curves, the icons under the names in `spec/README.md`, how panels and months look, and `look.js`, from which the shared components take their corners, colours and movement (`spec/README.md` says what is in it). A set can have parts of its own; a component names the ones it needs.
4. Build the components that show the look best: button, card, segments, row, sheet and tab bar. Look at them in light and dark beside the other sets: it should be plain without colours that this is another design. Give main buttons and chosen things `--ui-primary`, and what stands on them `--ui-on-primary`.
5. Pick 8 or more palettes for `palettes.json`, the set's own look first. Two calm colours each are enough; `spec/colour.mjs` makes the rest, and the check says when one is hard to read.
6. Build the rest. The components in `spec/shared/` work as soon as `look.js` does; give each one something of the set all the same, as the other sets do. Keep `"status": "sample"` until all 54 are there, then write `"complete"`, and the check insists on every one.
7. Run `node tests/check.mjs --stamp`. Then bundle `gallery/scenes/everything.html` with the set's name, look at it in light and dark, and run `tests/behaviour.js` on it. Do the same with half of the components taken from another set.
8. Run `node tests/clock.mjs <name> --all`: the phone's clock and gesture line have to be readable on every screen, in every palette, light and dark. Then look at the screens with them drawn on, at rest, scrolled, and with each pop-up open. The gallery page draws them: `node gallery/site.mjs <folder>`. A set that fails isn't complete, and its pull request fails too.
9. Add the set to the table in `README.md`, and open a pull request. The gallery website picks the set and its palettes up by itself after the merge, once its status is `"complete"`.

## After the merge

The merge puts the set on the website, where Banava reads it ([banava.md](banava.md)). Users only get it after the owner presses **Publish** on Banava's admin page.

Every change to a released set needs a new `version` in its `set.json`, also when the change is in shared code that goes into its pack. A change to `spec/start.md`, a note or the list of components needs a new `version` in `spec/contract.json`. Otherwise the pull request's check fails. The pictures and the page to try a set on are made once per version, so a change to `gallery/scenes/` shows in Banava with the set's next version.

The usage notes are in `spec/notes/` and serve every set. Tags, options, events and the names of parts that tests tap (`data-ui="more"`, `"bar"`, `"action"`) stay the same.
