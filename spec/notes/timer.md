# ui-timer
A countdown, or a stopwatch without `seconds`. It has its own Start, Pause and Start again, and is right again after the app was away.

```html
<ui-timer id="tea" label="Green tea" seconds="180"></ui-timer>
<ui-timer id="run" label="Lap time" laps></ui-timer>
```
- `seconds`: how long it counts down; `label`: a word under the time; `laps`: a button that notes laps in a list
- `tea.start()`, `tea.pause()`, `tea.reset()`, or the `running` property
- `tea.elapsed` and `tea.left`, in seconds; setting `elapsed` goes on from there
- `done`: the countdown reached 0. `change`: the person started, paused or reset it. `lap`: `e.detail.lap` and `.total`

For rounds, set `seconds` and call `start()` again on `done`. A sound or a buzz at the end is yours to add on `done` (`host.haptics.play("success")`). To ring while the app is closed, schedule a notification with `host.notify` on `change`, and cancel it on a pause. Test taps: `t.tap('#tea [data-ui="go"]')`.
