# ui-ring
Progress to one goal, as a circle.

```html
<ui-ring id="water" label="Water" value="5" max="8" unit="cups"></ui-ring>
```
- `water.value = 6`: the ring fills and the number rolls. At the goal it turns to the accent.
- `max`, `unit`: shown as "of 8 cups". Without them it shows a percentage with `label` under it.
- `values="420,25,9" maxes="500,30,12" names="Move,Exercise,Stand"`: two or three goals as rings, one inside the other, with their names beside them; also the property `values`, a list. Without `maxes` they are percentages.
- Its size is its CSS `width`, 156px if left out: `style="width:96px"`

It has no surface of its own: put it on the page or in a `<ui-card>`. One ring per screen has the most effect. For more than three things, use `ui-progress` in rows.
