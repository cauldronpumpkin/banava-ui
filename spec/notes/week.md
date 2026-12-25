# ui-week
Seven days in a row. One tap picks a day; the arrows or a swipe show the week before or after.

```html
<ui-week id="week" value="2027-05-05" marks="2027-05-03,2027-05-04"></ui-week>
```
- `value`: the chosen day, also a property
- `marks`: days with a dot; from code also a list, `week.marks = days`
- `min`, `max`: the first and last day that can be chosen; `label`: what it is for, read aloud
- `change`: `week.addEventListener("change", (e) => show(e.target.value))`
- `week` event: another week is in view, `e.detail.from` and `.to`. Load its marks then. `week.week = "2027-06-01"` shows a week without picking a day.

Days are the phone's own, written YYYY-MM-DD. For a whole month use `ui-calendar`. Test taps: `t.tap('#week [data-day="2027-05-06"]')`.
