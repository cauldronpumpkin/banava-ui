# ui-fab
The one main action of a screen, floating above it. It keeps clear of the tab bar.

```html
<ui-fab id="add" icon="plus" label="Add"></ui-fab>

<ui-fab id="new" icon="plus" label="New">
  <button value="note" data-icon="edit">Note</button>
  <button value="photo" data-icon="camera">Photo</button>
</ui-fab>
```
- Without buttons inside: listen for `click`
- With up to five: they fan out, and `change` has the choice: `new.addEventListener("change", (e) => make(e.detail.value))`
- `open`: also a property; Back closes it

Put it after `ui-screens`, and set `add.hidden = true` on screens without it. Leave room at the end of the page so it covers nothing.
