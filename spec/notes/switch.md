# ui-switch
Turns one thing on or off, at once.

```html
<ui-switch id="remind" label="Reminder" checked></ui-switch>
```
- `checked`, `disabled`: also properties
- `label`: for screen readers. In a `ui-row` it takes the row's.
- `change`: `remind.addEventListener("change", (e) => save(e.target.checked))`. Setting `remind.checked` yourself sends nothing.

Put it in a row with `data-end`; a tap anywhere on the row then turns it.
