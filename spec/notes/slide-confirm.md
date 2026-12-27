# ui-slide-confirm
A slide for what mustn't happen by mistake: the whole way over, or nothing.

```html
<ui-slide-confirm id="go" label="Slide to start the ride" after="Ride started"></ui-slide-confirm>
```
- `done`: it was slid to the end. Do the thing here.
- `label`: what it does, starting with "Slide to"; `after`: the words once it is done
- `tone="danger"`: for one that deletes
- `done` is also an attribute and a property; `go.reset()` slides it back for the next time

For what can be undone, a plain button and a `ui-toast` with Undo is kinder. For a question with two answers use `ui-dialog`. A tap does nothing here, so in a test call `document.querySelector("#go").finish()`.
