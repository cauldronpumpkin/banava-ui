# ui-notice
A message that stays in its place on the page while it matters: no connection, not saved, something new. For a short word that goes by itself use `ui-toast`; for a question `ui-dialog`.

```html
<ui-notice id="offline" tone="warn" label="No connection" note="Changes are kept on this phone."><button>Try again</button></ui-notice>
```
- `label` and `note`; either may be left out
- `tone`: `good`, `warn`, `bad`, or none for something to know. Each has its own icon; `icon` takes another.
- One `<button>` inside for what to do about it; listen for its `click`
- `closable`: a cross that takes it away. `close` tells it, `e.detail.why` is `button` or `app`; keep that it was closed if it shouldn't come back.
- `offline.close()` folds it away and out of the page. To show and hide one again and again, use `offline.hidden = true`.

Put it at the top of what it is about.
