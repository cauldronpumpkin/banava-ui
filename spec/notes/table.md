# ui-table
Rows and columns that sort by a tap on a column's name. The first column stays in view while the rest scrolls sideways.

```html
<ui-table id="costs" label="Costs in May" sortable sort="2 down">
  <table>
    <thead><tr><th>What</th><th>Day</th><th>Cost</th></tr></thead>
    <tbody><tr><td>Train</td><td data-value="2027-05-03">3 May</td><td>€42.50</td></tr></tbody>
    <tfoot><tr><td>Total</td><td></td><td>€42.50</td></tr></tfoot>
  </table>
</ui-table>
```
- `sortable`: every column sorts; `data-fixed` on a `<th>` leaves one out
- `sort`: the column, counted from 0, with `down` for the largest first; also a property
- `data-value` on a cell: what it sorts by when its words don't, such as a date as 2027-05-03
- Columns of figures line up at the right by themselves.
- `sort` event, after a tap: `e.detail.column` and `.down`. The rows are in order already.

Write the rows again with `innerHTML` whenever the data changes: `costs.querySelector("tbody").innerHTML = …`. For a list of things with one figure each, use `ui-row`. Test taps: `t.tap('#costs th:nth-child(3) button')`.
