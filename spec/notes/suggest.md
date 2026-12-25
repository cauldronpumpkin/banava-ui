# ui-suggest
A text box that suggests while somebody types. For lists too long for `ui-select`: foods, places, people, tags.

```html
<ui-suggest id="food" label="Ingredient"><input id="foodName"><datalist><option value="Red lentils" data-note="350 kcal"></option><option value="Leek"></option></datalist></ui-suggest>
<ui-suggest id="tags" label="Tags" multiple free><input id="tagName"></ui-suggest>
```
- Suggestions: the `<option>`s, or from code `food.options = ["Leek", { value: "17", label: "Red lentils", note: "350 kcal" }]`. To look them up as somebody types, listen for `input` and set `options` again.
- One choice: the words end up in your input, with its usual `input` and `change`; `pick` also gives `e.detail.value`. Text that is no suggestion stays too.
- `multiple`: several, shown as tags that a tap takes away. `tags.values` is the list, to read and to set; `change` when it changes
- `free`: with `multiple`, also takes words that aren't suggested
- `label`, `hint`, `error`: as on `ui-field`

It needs the `<input>` directly inside. Test: `t.type('#foodName', 'le')`, then `t.tap('#food [data-ui="option"]')`.
