# ui-tour
Points at parts of a screen, one after the other, with a sentence for each. The rest of the page steps back.

```html
<ui-tour id="tour">
  <div data-for="#span" data-title="Choose a span">Look at one day, a week or a month.</div>
  <div data-for="#steps" data-title="Your day so far">Tap it to see each hour.</div>
</ui-tour>
```
- One `<div data-for>` per step, two to four; `data-for` is a selector for something on the screen in view, `data-title` a few words
- `tour.show()` starts it. Do so once, a moment after the screen is there, and keep in `host.db` that it was seen.
- `close`: `e.detail.why` is `done`, `skip`, `back`, or `app` after your own `tour.end()`
- `open`: started, also a property; `value`: the step, from 0; `change`: the next one

It scrolls to what it points at. Only point at what isn't plain; a good screen needs no tour. For a single word use `ui-hint`, for the first screens `ui-welcome`.
