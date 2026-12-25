# ui-chart
Bars or a line over time, with the chosen one's figure large above them. Tap or slide across.

```html
<ui-chart id="week" label="of 30 min goal" unit="min" goal="30" selected="3"
  values="32,18,45,38" labels="M,T,W,T" names="Monday,Tuesday,Wednesday,Today"></ui-chart>
```
- `type="line"`: a smooth line instead of bars, for weight, prices or temperature
- `type="area"`: a line with the space under it filled; `type="stacked"`: bars on top of each other, with their sum as the figure
- `values`: numbers with commas, or set the property to an array: `week.values = [32, 18]`
- Two or three series: `values="32,18,45;20,25,30" series="This week,Last week"`, or an array of arrays. They have a legend that shows the chosen place's values.
- `labels` under the bars; `names` in full, for the heading and screen readers
- `goal`: a dashed line; bars that reach it are darker
- `selected`: which bar, from 0; the last one if left out
- `max`: the top of the scale, if it must stay put
- `change`: `e.target.selected`

Put it in a `<ui-card>`. Up to 31 values. Height: `--ui-chart-height` (132px). Bars start at zero; so does a line, unless its numbers are far from it, then take a starting amount off yourself and say so.
