# ui-board
Cards in columns, such as To do, Doing and Done. Hold a card and carry it, at the screen's edge into the next column.

```html
<ui-board id="plan" label="Kitchen works">
  <section data-name="To do"><div data-id="1">Order tiles<small>By Friday</small></div></section>
  <section data-name="Doing"></section>
</ui-board>
```
- One `<section data-name>` per column, two to five. Each child is a card: your own element, with a `<small>` for a second line. The count beside the name is made for you.
- `move`: a card was put down somewhere else. `e.detail.card`, `from` and `to` (names of columns), `index`. The page has changed already; save it.
- A tap on a card is an ordinary `click`: open a `ui-sheet` with it.
- Add or remove cards as usual, `column.append(card)`
- `label`: read aloud

It runs to the screen's edges and shows the next column's start. Columns are at least `--ui-board-height` high. Arrow keys move a card too. For one list in an order of its own use `ui-reorder`.
