# ui-slots
The free and taken times of one day, sorted into morning, afternoon and evening.

```html
<ui-slots id="times" label="Times on Friday">
  <button value="09:00" data-taken></button><button value="09:30"></button><button value="13:00"></button>
</ui-slots>
```
- One `<button value="09:30">` per time, in 24 hours; it writes the time the way the phone does. Words of your own inside stay.
- `data-taken`: can't be chosen
- `value`: the chosen one, also a property; `change`: `e.detail.value`
- `label`: read aloud

Write the buttons again with `innerHTML` for another day. Put a `ui-week` or `ui-calendar` above to choose the day. For any time at all use `ui-date` with `type="time"`; for a day with events `ui-day-plan`. Test taps: `t.tap('#times [value="09:30"]')`.
