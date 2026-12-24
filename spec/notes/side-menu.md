# ui-side-menu
A drawer for more places than a tab bar holds.

```html
<ui-side-menu id="places" label="Notes" value="all">
  <button value="all" data-icon="file" data-badge="12">All notes</button>
  <hr>
  <button value="bin" data-icon="trash">Bin</button>
</ui-side-menu>
```
- `places.show()`, `places.close()`, or the `open` property
- `value`: the chosen place; `label`: the title at the top
- `change`: `places.addEventListener("change", (e) => go(e.target.value))`. Choosing closes it.
- `open` and `close` events; `e.detail.why` on `close` is `choice`, `back`, `outside`, `drag`, `escape` or `app`

Open it from a `ui-icon-button icon="menu"` in the header. Back closes it by itself.
