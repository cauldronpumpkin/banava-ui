# ui-scale
How somebody feels, or how strong something is. One tap answers it.

```html
<ui-scale id="mood" type="faces" label="How was today?"></ui-scale>
<ui-scale id="pain" label="How bad is the pain?" min="0" max="10" low="None" high="Worst"></ui-scale>
```
- `type="faces"`: five faces from very bad, 1, to very good, 5. Without it numbers from `min` to `max`, normally 1 to 10, at most eleven; more than seven stand in two rows.
- `value`: a number, or empty while nothing is chosen
- `change` event with `e.detail.value`
- `low`, `high`: words under the two ends

The faces are drawn by the component, so use no emoji beside them. For stars use `ui-rating`; for a value that can be anything between two ends `ui-slider`. Test: `t.tap('#mood [value="4"]')`.
