# ui-field
A text box with a label that lifts when you type. Your own input stays yours.

```html
<ui-field id="nameField" label="Name" hint="As on the ticket" icon="user">
  <input id="name" autocomplete="name">
</ui-field>
<ui-field label="Note"><textarea id="note"></textarea></ui-field>
```
- Read and listen on the input: `name.value`, `name.addEventListener("input", …)`
- `label`, `hint`: also properties
- `error`: `nameField.error = "Add a name"`; clear it with `nameField.error = ""`
- `icon` at the start; one control with `data-end` at the end, such as a `ui-icon-button`
- `reveal`: an eye at the end that shows a password; for `type="password"`
- `format="money"`: separators as somebody types, in the phone's own style. Read and set the number with `nameField.number`. `format="phone"`: digits in groups. With both, `name.value` is the text as shown.
- A textarea grows with its text.

Set `type`, `inputmode` and `autocomplete` on the input as usual. Test: type into `#name`.
