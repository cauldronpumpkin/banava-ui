# ui-keypad
Large keys for an amount or a code, with the figure above them. The phone's keyboard stays away.

```html
<ui-keypad id="amount" label="Amount to split" unit="€" decimals="2" done="Split it"></ui-keypad>
<ui-keypad id="lock" label="Your code" length="4"></ui-keypad>
```
- `value`: what was typed, as text with a point: `"48.5"`. Also a property.
- `change`: after every key; `e.detail.value`
- `done`, the attribute: words for a button under the keys. `done`, the event: that button, or with `length` the last digit; `e.detail.value`
- `decimals`: how many places after the point; without it, whole numbers
- `max`: the largest amount it takes
- `length`: a code of so many digits, shown as dots. After a wrong one call `lock.wrong()`: it shakes and starts again.
- `unit`, `label`

One keypad on a screen, low down where a thumb reaches. For a figure in a form use `ui-field` with `format="money"`. A code here keeps curious eyes out; it doesn't encrypt anything. Test taps: `t.tap('#amount [value="4"]')`.
