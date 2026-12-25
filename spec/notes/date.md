# ui-date
Picks a date, a time or both, in a panel. Your own input holds the value.

```html
<ui-date id="dayField" label="Day"><input id="day" type="date" value="2027-01-08" min="2027-01-01"></ui-date>
<ui-date label="Reminder"><input id="at" type="time" step="300"></ui-date>
```
- `type`: `date`, `time` or `datetime-local`. Values are the usual ones: `2027-01-08`, `18:30`, `2027-01-08T18:30`
- Read and listen on the input: `day.value`, `day.addEventListener("change", …)`
- `min`, `max` (days); `step` in seconds sets the minutes offered, 5 minutes if left out
- `required` on the input takes the Clear button away
- Two inputs of type `date` inside make a range: `<ui-date label="Stay"><input id="from" type="date"><input id="to" type="date"></ui-date>`. Each keeps its own value and sends its own `change`.
- `label`, `hint`, `error`: also properties

To show a month all the time, use `ui-calendar`. In a test, set the input's value and send `change`.
