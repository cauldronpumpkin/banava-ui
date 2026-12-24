# ui-button
A main action. Listen for `click`, as on any button.

```html
<ui-button id="save" icon="check">Save</ui-button>
```
- `kind`: leave out for the main action; `accent` for the one thing to notice, `quiet`, `plain`, `danger`
- `size="small"`, `wide` (full width), `icon`, `type="submit"` (sends its form)
- `disabled`, `loading`: also properties, `save.loading = true`. Both stop taps.
- Change the words with `save.textContent = "Saved"`.

One main button per screen. Keep the words to one to three.
