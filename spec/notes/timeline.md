# ui-timeline
Things in order down a line: a parcel's way, a day's plan, the history of an order.

```html
<ui-timeline label="Parcel"><div data-time="Mon, 9:10 AM" data-state="done">Packed</div><div data-time="Today" data-state="now">On its way<small>Leaves Porto at noon</small></div><div data-state="next">Delivered</div></ui-timeline>
```
- `data-state`: `done`, `now` or `next`. Without it all look the same, as in a history.
- `data-time`: any text above it; `data-icon`: one of the kit's names in place of the dot
- `<small>` inside is a quieter line. Anything else may stand inside too: a picture, a `ui-chip`, a `ui-button`.

Write it again with `innerHTML` or change `data-state` on one; it redraws itself. For steps that somebody goes through in a form use `ui-steps`.
