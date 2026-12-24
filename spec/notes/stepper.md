# ui-stepper
An exact, small number. Hold a button to run on.

```html
<ui-stepper id="length" label="length" value="25" min="5" max="120" step="5" unit="min"></ui-stepper>
```
- `value`, `min`, `max`, `step`, `unit`, `disabled`; `length.value` is a number
- `size="large"`: one big number across the full width, for the main choice of a sheet
- `change`: `length.addEventListener("change", (e) => save(e.target.value))`

Test taps: `t.tap('#length [data-ui="more"]')` and `[data-ui="less"]`.
