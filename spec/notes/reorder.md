# ui-reorder
A list to put in order. Each thing gets a handle at its right end; pull it up or down and the others make room.

```html
<ui-card flush><ui-reorder id="songs" label="Set list">
  <ui-row label="Scales in D minor" note="10 min"></ui-row>
  <ui-row label="Prelude in C" note="25 min"></ui-row>
</ui-reorder></ui-card>
```
- `order` event, after a move: `e.detail.from` and `.to`, counted from 0, `.item`, and `.items` in the new order. The elements stand in that order already; save it.
- `disabled`: no handles, for a list that is only put in order in an Edit mode; also a property
- `label`: what the list is, read aloud

Any element works, also cards. Rows keep their swipe and their taps. For a list with sections use one `ui-reorder` for each; things don't move between two. Rewrite the list with `innerHTML` as usual. The arrow keys on a handle move its thing too. Test it with a key: `t.key` isn't needed, call `songs.put(0, 2)` and check what you saved.
