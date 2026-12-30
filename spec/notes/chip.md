# ui-chip
A small filter or tag. Its words go inside.

```html
<ui-chip id="open" selected>Open</ui-chip>
<ui-chip id="tag" icon="tag" removable>Garden</ui-chip>
```
- `selected`: also a property; a tap turns it and sends `change`: `open.addEventListener("change", (e) => filter(e.target.selected))`
- `removable`: shows a cross and sends `remove`. It doesn't go by itself: `tag.addEventListener("remove", () => tag.remove())`
- `icon`, `disabled`
- Words too long for the room end in "…"

Put several in a flex row with `gap: 8px` and `flex-wrap: wrap`. To pick exactly one, use `ui-segments`.
