# ui-year
A year of days at a glance, stronger the more was done: practice, runs, pages. It opens at the end; a tap reads a day.

```html
<ui-year id="practice" label="Practice" unit="min"></ui-year>
```
- `practice.days = { "2027-05-03": 25, "2027-05-04": 40 }`: amounts by day; a day that is missing had nothing. Short ones fit in HTML: `values="2027-05-03:25,2027-05-04:40"`
- `unit`: the word after an amount; `max`: the amount that is a full day, normally the largest there is
- `to`: the last day shown, normally today; `weeks`: how many, normally 53
- `change`: a day was tapped; `e.detail.value` and `e.detail.amount`
- `label`: the title. Beside it stands the sum, or the day that was tapped.

It scrolls sideways inside a `ui-card`. For one month with events use `ui-calendar`, for amounts to compare `ui-chart`.
