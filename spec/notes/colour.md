# ui-colour
Picks a colour: swatches first, and a free choice that opens under them.

```html
<ui-colour id="tag" label="Label colour" value="#2f6f6b"></ui-colour>
```
- `value`: the colour as `#rrggbb`, also a property
- `change`: `e.detail.value`; on a free choice it comes when the finger is lifted
- `colours`: your own swatches, hex with commas; normally twelve calm ones
- `fixed`: only the swatches, no free choice
- `label`: the words above

For the colour of a list, a label or a chart. Don't use it to change the look of the whole app; `kit/colours.css` or the theme variables do that. Put it in a `ui-card` or a `ui-sheet`. Test taps: `t.tap('#tag [value="#a8452f"]')`.
