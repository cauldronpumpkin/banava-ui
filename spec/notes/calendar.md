# ui-calendar
A month in view, with marked days.

```html
<ui-card><ui-calendar id="days" value="2026-12-24" marks="2026-12-03,2026-12-12"></ui-calendar></ui-card>
```
- `value`: the chosen day, also a property; `change`: `days.addEventListener("change", (e) => show(e.target.value))`
- `marks`: days with a dot; as a property it takes an array: `days.marks = ["2026-12-03"]`
- `month`: the month in view, `2026-12`; the event `month` says when the person turns to another
- `range`: picks from a day to a day; `from` and `to` in place of `value`. `change` comes after each tap, with `e.detail.from` and `.to`, which is empty after the first.
- `days.events = [{ from: "2026-12-03", to: "2026-12-05", label: "Trip", tone: "good" }]`: bars under the days, up to three at once. Tones: `good`, `warn`, `bad`, `quiet`. Names are only read aloud, so list the chosen day's events under the calendar.
- `min`, `max`: first and last day that can be tapped

Swiping turns the month. Days are written `YYYY-MM-DD` in the phone's own time zone; make them from `getFullYear()`, `getMonth()` and `getDate()`, not from `toISOString()`.
Test taps: `t.tap('#days [data-day="2026-12-12"]')`.
