# ui-segments
Picks one of a few short options. Tap, slide or use the arrow keys.

```html
<ui-segments id="range" value="week" label="Range">
  <button value="day">Day</button>
  <button value="week">Week</button>
</ui-segments>
```
- `value`: the chosen button's value, also a property
- `label`: what the choice is about, for screen readers
- From six options on, the row scrolls sideways and brings the chosen one into view; up to five share the width.
- `change`: `range.addEventListener("change", (e) => show(e.target.value))`

Test taps: `t.tap('#range button[value="day"]')`. For the app's main screens use `ui-tab-bar`.
