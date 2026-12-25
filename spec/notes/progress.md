# ui-progress
Shows how far something is.

```html
<ui-progress id="done" label="Packing" value="8" max="12"></ui-progress>
```
- `done.value = 9`: the bar moves and the percentage rolls
- `max`: 100 if left out. At the end the bar turns green.
- Without `value` it shows that something runs, for a length you don't know
- `values="42,18,9" names="Photos,Videos,Music" unit="GB" max="128"`: several parts in one bar, with their names under it; also the property `values`, a list
- Without `label` it is only the bar

It has no surface of its own: put it on the page or in a `<ui-card>`. For a daily goal, `ui-ring` is nicer.
