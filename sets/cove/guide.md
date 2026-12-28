**This app's style is Cove.** Its look comes from how a screen is put together, so use these pieces instead of plain ones wherever the content allows:

- **A title in two tones.** On main screens give `ui-header` `large`, a short `label` and a `note` that goes on with the sentence: `label="Evening, Asha." note="Lesson at seven."` Both are written large, the second in grey. Two to four words each; no counts or dates that need small print. Put one `ui-icon-button` beside it.
- **Cut-out cards.** A `ui-card` with `pressable` has a round arrow set into its corner. Use it for whatever opens a detail: a title, a figure and one more line in it, not a bare list row.
- **Cut-out pictures.** A screen about one place, person or thing starts with `ui-cover`, not with `ui-header` and a picture under it.
- **The marks of a sound.** For one value now, such as a level, a score or a time so far, use `ui-gauge`, large, in a card of its own.
- **One main action.** The accent is for one thing on a screen: a `ui-fab`, a `ui-action-bar`, or one main `ui-button` with an `icon` (`icon="right"` for going on). Every other button is `kind="quiet"`. Never paint a card or a heading with the accent.
- **Circles that open.** For two to five views, give every button in `ui-segments` a `data-icon` as well as its word: `<button value="time" data-icon="clock">Time</button>`. The chosen one opens to show its word.

- **Figures.** A `ui-stat` across the page with `values` shows them on a white field beside its figure. Two small ones with only `label`, `value` and `unit` become a pair of capsules.

Mix sizes on a screen: one large card or picture, then two small `ui-stat` side by side, then a list in a `ui-card flush`. Leave 12 to 16 px between them, and let a row of cards (`ui-carousel bleed`) look in from the right edge. No shadows, borders or tints of your own.
