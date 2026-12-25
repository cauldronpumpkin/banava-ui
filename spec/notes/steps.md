# ui-steps
Where somebody is in a form or a set-up with several pages. Three to five steps.

```html
<ui-steps id="way" label="Set up" value="size"><button value="name">Name</button><button value="size">Size</button><button value="check">Check</button></ui-steps>
```
- `value`: the step in view; those before it are done. `value="done"` ticks them all.
- `way.next()` goes one on, `way.next(-1)` one back; both return the new value and send no event
- `change`: a step that is done was tapped, to go back to it; `e.detail.value`. Steps still to come can't be tapped.

The pages are yours: show one `<section>` at a time, for instance with `ui-screens`, and a `ui-button` for Next. Names of one word fit best.
