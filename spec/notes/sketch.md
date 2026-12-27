# ui-sketch
A place to draw with a finger: pens, line width, undo, clear. With `signature` a place to sign.

```html
<ui-sketch id="plan" label="Garden plan"></ui-sketch>
<ui-sketch id="sign" signature label="Sign here"></ui-sketch>
```
- `change`: after every line, undo or clear; `e.detail.empty`, also `plan.empty`
- `plan.picture({ width: 1200 })`: a PNG as a `data:` address, dark on white, for an `<img>` or a file; `clear: true` leaves the white out
- `plan.lines`: the lines themselves, plain data to keep in `host.db`. To show them again: `plan.lines = saved; plan.draw()`
- `plan.undo()`, `plan.redo()`, `plan.clear()`
- `colours`: pens as hex with commas; `ink` is black in light mode and white in dark. Normally four calm ones.
- `signature`: one pen and a line to sign on, without tools
- `label`: read aloud; under the line of a signature it shows

The height is `--ui-sketch-height`. The page doesn't scroll from inside it, so leave some page beside or under it.
