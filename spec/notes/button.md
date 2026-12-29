# ui-button
A main action. Listen for `click`, as on any button.

```html
<ui-button id="save" icon="check">Save</ui-button>
```
- `kind`: leave out for the main action; `accent` for the one thing to notice, `quiet`, `plain`, `danger`
- `size="small"`, `wide` (full width), `icon`, `type="submit"` (sends its form)
- `disabled`, `loading`: also properties, `save.loading = true`. Both stop taps.
- `side="down"`: a second, smaller key at its right end with that icon, for other ways to do the same; it sends `side`, and `click` stays the main action. `more`: what it does, read aloud.
- Change the words with `save.textContent = "Saved"`.

One main button per screen. Keep the words to one to three; longer ones take two lines, then end in "…".
