# ui-ring
Progress to one goal, as a circle.

```html
<ui-ring id="water" label="Water" value="5" max="8" unit="cups"></ui-ring>
```
- `water.value = 6`: the ring fills and the number rolls. At the goal it turns to the accent.
- `max`, `unit`: shown as "of 8 cups". Without them it shows a percentage with `label` under it.
- Its size is its CSS `width`, 156px if left out: `style="width:96px"`

It has no surface of its own: put it on the page or in a `<ui-card>`. One ring per screen has the most effect. For several things at once, use `ui-progress` in rows.
