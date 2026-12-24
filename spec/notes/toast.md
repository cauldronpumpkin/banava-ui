# ui-toast
A short message that goes away by itself. One per app, at the end of the body.

```html
<ui-toast id="toast"></ui-toast>
```
- `toast.show("Saved")`
- `toast.show("Milk deleted", { action: "Undo" })`, then `toast.addEventListener("action", () => putBack())`
- `tone`: `toast.show("Couldn't save", { tone: "bad" })`, or `"good"`
- `close` event; `e.detail.why` is `time`, `action`, `swipe` or `app`. Delete for good on `close` unless it was `action`.
- It can also be written out with `label`, `action` and `open`.

It sits above the tab bar, stays in front of sheets, and waits while touched. A second one replaces the first. In a test: `t.tap('#toast [data-ui="action"]')`.
