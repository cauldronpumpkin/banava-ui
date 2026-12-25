# ui-slider
Picks a rough amount by dragging. Your own range input holds the value.

```html
<ui-slider label="Volume" unit="%"><input id="volume" type="range" min="0" max="100" step="5" value="40"></ui-slider>
```
- Read and listen on the input: `volume.valueAsNumber`, `volume.addEventListener("input", …)` while dragging, `change` at the end
- `label`: also what screen readers say; `unit`: shown after the number

- Two range inputs inside make a range, from and to: `<ui-slider id="price" label="Price" unit="€"><input id="from" type="range" max="500" value="80"><input id="to" type="range" max="500" value="240"></ui-slider>`, with the same `min`, `max` and `step`. `price.values` is both numbers, to read and to set.

Set it with `volume.value = 60`; `valueAsNumber` is only for reading. For an exact number, use `ui-stepper`. In a test, set `volume.value` and send `input`.
