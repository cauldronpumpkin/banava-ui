# ui-select
Picks one from a list that slides up. Your own `<select>` holds the value.

```html
<ui-select id="listField" label="List" hint="Where it goes">
  <select id="list">
    <option value="home">Home</option>
    <option value="work" selected>Work</option>
  </select>
</ui-select>
```
- Read and listen on the select: `list.value`, `list.addEventListener("change", …)`
- `<select multiple>`: several, ticked one by one, with Done at the end. The closed box names them. `listField.values` is the list of values, to read and to set.
- A list of more than 12 options gets a box to search in.
- `label`, `hint`, `error` (`""` clears it): also properties
- `<optgroup label>` makes headings. Options can change at any time.

For 2 to 5 short options use `ui-segments`; for a few with explanations, `ui-radio`. In a test, set `list.value` and send `change`.
