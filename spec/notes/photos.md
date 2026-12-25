# ui-photos
Pictures in a grid. A tap opens one over the whole screen: swipe for the next, two fingers or two quick taps to zoom, pull down or Back to close.

```html
<ui-photos id="trip" label="Lisbon"><img src="photos/tram.jpg" alt="Tram 28" data-note="Tuesday morning"><img src="photos/tiles.jpg" alt="Tile museum"></ui-photos>
```
- `alt` is the title under the open picture, `data-note` a second line, `data-full` the address of a larger file
- `columns`: 1 to 6, normally 3
- `action="Delete"`: a button with that word beside Close; `trip.addEventListener("action", (e) => remove(e.detail.image))`. Take the `<img>` out and the next one shows.
- `trip.show(2)`, `trip.close()`, or the `open` property; `value`: the picture in view, counted from 0
- `open`, `close` (`e.detail.why`) and `slide` (`e.detail.index`) events

Pictures come from the app: `host.files.url(path)` for saved ones, or a data address. Small copies in the grid keep long lists quick. To add pictures use `ui-photo-picker`. Test taps: `t.tap('#trip img:nth-of-type(2)')`.
