# ui-wheel
One to three columns that spin, for a value people know by heart: weight, height, a duration.

```html
<ui-wheel label="Weight">
  <select id="kilos" aria-label="Kilos"><option>69</option><option selected>70</option></select>
  <select id="tenths" aria-label="Tenths"><option>.0</option><option>.5</option></select>
</ui-wheel>
```
- Each column is your own `<select>`, with options in the order they spin. Read and set `kilos.value` as usual; its own `change` and `input` tell of a new one.
- Fill a long one in code: `kilos.innerHTML = Array.from({ length: 150 }, (_, i) => `<option>${i + 30}</option>`).join("")`
- `aria-label` on each `<select>` names it; `label` is the words above all

For a time or a date use `ui-date`, for a rough amount `ui-slider`, for a few steps `ui-stepper`. In a `ui-sheet` put a button under it.
