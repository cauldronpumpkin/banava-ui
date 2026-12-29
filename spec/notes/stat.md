# ui-stat
One figure on its own small tile.

```html
<ui-stat label="Distance" icon="pin" value="42.5" unit="km" change="+12%" values="3,5,4,8,6,9"></ui-stat>
```
- `label`, `value`, `unit`: `stat.value = 43` rolls the number
- `change`: a leading + or − draws the arrow; + is green and − is red
- `tone`: `good`, `bad` or `none`, when less is better
- `values`: draws a small line under it
- `icon`
- A long figure or unit gets smaller to fit the tile

Put two side by side: `display:grid; grid-template-columns:1fr 1fr; gap:12px`. It has its own surface, so don't put it in a card.
