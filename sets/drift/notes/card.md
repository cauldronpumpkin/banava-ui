# ui-card
Groups things that belong together. Put anything inside.

```html
<ui-card>…</ui-card>
<ui-card flush><ui-row …></ui-row><ui-row …></ui-row></ui-card>
```
- `flush`: no padding, for lists of `ui-row`
- `pressable`: the whole card is one button; listen for `click` and give it an `aria-label`
