# ui-award
A shelf of badges, and a calm moment when one is reached.

```html
<ui-award id="badges" label="Badges">
  <button value="week" data-icon="fire" data-done data-note="Seven days">Warm week</button>
  <button value="far" data-icon="flag" data-part=".62" data-note="62 of 100 km">Long way</button>
</ui-award>
```
- One `<button value data-icon>` per badge with its name; `data-note` a line under it. `data-done`: reached. `data-part`: how far, 0 to 1.
- `badges.celebrate("far", "You walked 100 km this month.")`: marks it as reached and shows it large; a tap on Go on, or Back, ends it
- `open`, `close`: that moment came and went; `e.detail.value`
- A tap on a badge is its ordinary `click`
- `label`: the title; how many are reached stands beside it

Celebrate rarely, and only right after what was done. A sound or `host.haptics.play("success")` is yours to add. For everyday success a `ui-toast` is enough. 
