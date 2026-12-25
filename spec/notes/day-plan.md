# ui-day-plan
One day from morning to evening. Events lie at their times, those that overlap side by side, and a line shows the present.

```html
<ui-day-plan id="day" date="2027-05-03"><button data-start="09:00" data-end="10:30" data-note="Room 4">Team meeting</button><button data-start="12:15" data-end="13:00" data-tone="good">Lunch with Ana</button></ui-day-plan>
```
- `data-start`, `data-end`: `09:00`, or a full time like `2027-05-03T09:00`; `data-note` a second line
- `data-tone`: `strong` for the one that matters, `good`, `warn`, `bad`; normally none
- Each event is your own button: listen for its `click`, or on `day` with `e.target.closest("button")`
- `slot`: an empty place was tapped; `e.detail.time` is the half hour, as `14:30`. Offer a normal button to add an event too.
- `label`: read aloud, normally the date; `date`: normally today; `from`, `to`: the hours shown, normally 8 to 18; it grows when an event lies outside
- `day.show()` scrolls to the present, `day.show("14:30")` to a time

Write the buttons again with `innerHTML` for another day. Put a `ui-week` above to choose the day; for a whole month use `ui-calendar`.
