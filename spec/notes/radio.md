# ui-radio
Picks one of a few options that are all in view.

```html
<ui-radio id="plan" label="Plan" value="slow">
  <button value="slow" data-note="Two sessions a week">Slow</button>
  <button value="fast" data-note="Five sessions a week">Fast</button>
</ui-radio>
```
- `value`: the chosen button's value, also a property; leave it out for no choice yet
- `data-note`: a second line
- `label`: what the choice is about, for screen readers
- `disabled`
- `change`: `plan.addEventListener("change", (e) => save(e.target.value))`

Two to six options. For more, use `ui-select`; for short words side by side, `ui-segments`.
