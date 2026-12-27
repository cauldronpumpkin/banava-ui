# ui-swipe-deck
Cards on a stack, thrown to the right for yes and to the left for no. Two buttons do the same, and one brings the last card back.

```html
<ui-swipe-deck id="names" label="Names" yes="Keep" no="Pass">
  <div data-id="1"><h2>Isla</h2><p>Scottish, an island</p></div>
  <div data-id="2"><h2>Mira</h2><p>Latin, wonder</p></div>
</ui-swipe-deck>
```
- One element per card, the first on top; anything inside. For a picture up to the edge give the card `style="padding:0"`.
- `swipe`: `e.detail.side` is `yes` or `no`, `e.detail.card` your element, `e.detail.left` how many remain. Save it here.
- `undo`: the last card came back, `e.detail.card`: take the answer back too
- `done`: that was the last one. `empty` is what it then says.
- `yes`, `no`: words on the buttons; `label`: read aloud
- Add cards at the end with `append` at any time

Cards are `--ui-deck-height` high. For a list to go through once use rows. Test taps: `t.tap('#names [data-ui="yes"]')`.
