# ui-rating
Stars, or the set's own shape for them, to give or to show.

```html
<ui-rating id="film" label="How was the film?"></ui-rating>
<ui-rating readonly value="4.3" label="4.3, 128 reviews"></ui-rating>
```
- `value`: how many; empty or 0 for none yet. A `readonly` one may be part full, as 4.3.
- `change` event with `e.detail.value`; a tap on the same star again takes the answer back, with 0
- `max`: how many there are, normally 5, at most 10
- `readonly`: small, only to show, with the label beside it
- `label`: the question, or what stands beside a shown one

For how somebody feels use `ui-scale` with faces. Test: `t.tap('#film [value="4"]')`.
