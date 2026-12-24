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
- `label`, `hint`, `error` (`""` clears it): also properties
- `<optgroup label>` makes headings. Options can change at any time.

For 2 to 5 short options use `ui-segments`; for a few with explanations, `ui-radio`. In a test, set `list.value` and send `change`.
