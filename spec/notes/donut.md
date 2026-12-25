# ui-donut
The parts of a whole as a ring, with a list below: name, figure and share. A tap chooses a part, whose share stands in the middle.

```html
<ui-donut id="spent" label="Spent in May" unit="€" names="Rent,Food,Travel,Other" values="820,310,140,95"></ui-donut>
```
- `values`, `names`: separated by commas. From code: `spent.values = [820, 310]`
- `unit`: a currency sign stands before the figures, `%` close behind, a word after a space
- `selected`: the chosen part, counted from 0; without it the largest
- `label`: what the whole is, read aloud. Put the total in a title above.
- `change`: `e.target.selected`, `e.detail.value`

Up to 6 parts can be told apart; add the small ones together as Other. Height: `--ui-chart-height`. For amounts over time use `ui-chart`, for one goal `ui-ring`. Test taps: `t.tap('#spent button:nth-child(2)')`.
