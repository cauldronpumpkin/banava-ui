# ui-checkbox
Ticks one thing.

```html
<ui-checkbox id="milk" label="Milk"></ui-checkbox>
```
- `checked`, `disabled`: also properties
- `mixed`: some but not all, for a box that stands for a group
- `label`: the words beside it; tapping them ticks too
- `change`: `milk.addEventListener("change", (e) => save(e.target.checked))`

In a list, put it at the end of a `ui-row` with `data-end` and no label; a tap anywhere on the row ticks it. For a setting that works at once, use `ui-switch`.
