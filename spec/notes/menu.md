# ui-menu
A short list of actions that opens from a button.

```html
<ui-menu id="more" label="More">
  <ui-icon-button icon="more" label="More"></ui-icon-button>
  <button value="rename" data-icon="edit">Rename</button>
  <hr>
  <button value="delete" data-icon="trash" data-tone="danger">Delete</button>
</ui-menu>
```
- The first child opens it. The `<button value>` elements are its items, two to seven.
- `change`: `more.addEventListener("change", (e) => run(e.detail.value))`
- `hold`: it opens by a long press, at the finger, and the first child is the thing itself, such as a photo or a card, whose tap still works. Nobody sees that, so offer the same actions elsewhere too. For a buzz: `more.addEventListener("open", () => host.haptics.play("heavy"))`.
- `open`: also a property. `open` and `close` events.

It moves its items into a list when it starts, so set them all up in the HTML. In a test, tap the opener first. To pick a value and keep it, use `ui-select`.
