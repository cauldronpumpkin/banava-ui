# ui-clock-face
A clock with hands: the time now, here or elsewhere, or with `set` one to turn.

```html
<ui-clock-face label="Tokyo" zone="Asia/Tokyo" seconds></ui-clock-face>
<ui-clock-face id="learn" set numbers value="10:08"></ui-clock-face>
```
- Without `value` it shows the present and goes on by itself; `zone`: of another place; `seconds`: a third hand
- `value`: a fixed time, `HH:MM` in 24 hours, also a property
- `set`: the hands can be turned, for learning to read a clock; `change`: `e.detail.value`, when the finger is lifted
- `numbers`: 1 to 12 on the face; `label`: words under it, after the time

It is as wide as its box, up to `--ui-clock-size`; put two side by side in a grid. To pick a time in an app use `ui-date` with `type="time"`, which is quicker. For a countdown use `ui-timer`.
