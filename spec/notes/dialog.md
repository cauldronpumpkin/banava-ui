# ui-dialog
A short question that needs an answer first.

```html
<ui-dialog id="sure" label="Delete this list?" note="Its 12 items go too.">
  <button value="">Keep it</button>
  <button value="delete" data-tone="danger">Delete</button>
</ui-dialog>
```
- `if (await sure.ask() === "delete") remove();` It gives the pressed button's `value`, or `""` when dismissed.
- `label`, `note`: also properties, so one dialog can ask several things
- The last button is the main one. `data-tone`: `danger` or `quiet`
- A `ui-field` between the note and the buttons makes it ask for a word.
- Also `show()`, `close()`, `open`, and the events `open` and `close` with `e.detail.value`

One or two buttons that say what they do, not OK. If the action can be undone, skip the question and show a `ui-toast` with Undo.
