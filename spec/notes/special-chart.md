# ui-special-chart
Charts for special jobs. For bars, lines and areas use `ui-chart`, for a ring of parts `ui-donut`.

```html
<ui-special-chart id="skills" type="radar" label="Skills" max="10"></ui-special-chart>
```
Give it `skills.data`, by `type`:
- `radar`, for 3 to 8 sides of one thing: `[{ name: "Ear", value: 7, second: 6 }]`; `second` is before; `max`: the outer line
- `scatter`, whether two things go together: `[{ name: "Day 1", x: 7.5, y: 6.2 }]`; `x`, `y`: words for the two sides
- `candles`, prices: `[{ name: "3 Mar", open: 42, high: 45, low: 41, close: 44 }]`
- `funnel`, how many remain after each step: `[{ name: "Visits", value: 4200 }]`
- `treemap`, parts of a whole by size: `[{ name: "Rent", value: 940 }]`, up to about 12
- `flow`, what goes from where to where: `[{ from: "Roof", to: "Car", value: 4 }]`

`unit`: after a value; `label`: the title. `change`: a part was tapped, `e.detail.item`; its words stand beside the title. Put it in a `ui-card`. Data can also stand inside as `<script type="application/json">`.
