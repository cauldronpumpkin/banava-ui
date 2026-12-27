# ui-selection
Holding one thing starts selecting: taps pick more, and a bar of actions lies at the bottom.

```html
<ui-selection id="pictures" label="Pictures" corner>
  <div data-items><div><img src="1.jpg" alt=""></div><div><img src="2.jpg" alt=""></div></div>
  <button value="share" data-icon="share">Share</button>
  <button value="delete" data-icon="trash" data-tone="danger">Delete</button>
</ui-selection>
```
- `data-items` holds the things: rows, cards or tiles. Each needs room for a tick, so wrap an `<img>` in an element.
- One to four `<button value data-icon>` for the bar; `data-tone="danger"` for one that deletes
- `action`: `e.detail.value` is the button, `e.detail.items` your elements. End it with `pictures.selecting = false`.
- `change`: another choice; `e.detail.items`, also `pictures.picked`
- `selecting`: on or off, also a property; a "Select" button can set it
- `open`, `close`: selecting began or ended. Back ends it too.
- `corner`: the tick at the top right, for pictures; otherwise at the end of a row
- `label`: read aloud

While nothing is selected, taps reach your own listeners. For one action on one row, swipe with `ui-row`.
