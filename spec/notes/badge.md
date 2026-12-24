# ui-badge
A count or a short status, to read and not to tap.

```html
<ui-badge id="state" label="Paid" tone="good" dot></ui-badge>
```
- `label`: one or two words, or a number; also a property. It moves when it changes.
- `tone`: leave out for neutral; `good`, `warn`, `bad`, `main`, `accent`
- `dot`: a dot before the words; with no label, only the dot

For something to tap, use `ui-chip`. Tabs and icon buttons have a badge of their own.
