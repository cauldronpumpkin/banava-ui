# ui-card
A surface that groups things.

```html
<ui-card>Anything</ui-card>
<ui-card flush><ui-row label="One"></ui-row><ui-row label="Two"></ui-row></ui-card>
<ui-card id="trip" pressable>…</ui-card>
```
- `flush`: no side padding, for `ui-row` and full-width pictures
- `pressable`: the whole card is one button; listen for `click`

Don't put a card in a card. On a sheet or dialog, group rows with `background: var(--ui-fill); border-radius: var(--ui-round, 16px)` instead.
