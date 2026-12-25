# ui-sheet
A panel that slides up for a task or details. Put it straight in `<body>`.

```html
<ui-sheet id="add" label="New session">…</ui-sheet>
```
- `add.show()`, `add.close()`; `open` tells which it is
- It closes with its button, a pull, a tap outside and Android's Back, and adds and removes its own history entry. Don't call `history` for it.
- `open` and `close` events; `e.detail.why` of `close` is `button`, `drag`, `outside`, `back`, `escape` or `app`
- `label`: the title
- `peek`, or `peek="60"`: it rests at 45, or 60, percent of the screen, and the page above stays usable, as over a map or a player. Pulled up, or with `add.full = true`, it is full; pulled down it closes. Leave room at the end of the page.

Without `peek` the page behind can't be tapped while it's open. Give what's inside a gap of 16 to 20 px and end with one main button.
