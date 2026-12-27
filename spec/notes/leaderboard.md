# ui-leaderboard
Places and scores. When a score changes, the rows travel to their new places.

```html
<ui-leaderboard id="week" label="This week" unit="points">
  <div data-score="1840">Mara Lund</div><div data-score="1690" data-you>You</div>
</ui-leaderboard>
```
- One element with `data-score` per person, their name inside, in any order; `data-you` on the person's own; `data-src`: a picture instead of initials
- Change `data-score` and it sorts again and says who moved: "up 2". The same score is the same place.
- `low`: the lowest wins, as in golf or a race
- `unit`: the word over the scores; `label`: the title

Show the first ten or so and always the person's own row. Other people's scores need a Cloud app. For the person's own progress use `ui-ring` or `ui-year`.
