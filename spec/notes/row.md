# ui-row
One line of a list. Put rows in `<ui-card flush>`.

```html
<ui-row id="r1" icon="music" label="Scales" note="Slowly" value="10 min" pressable>
  <button data-swipe data-icon="edit">Edit</button>
  <button data-swipe="danger" data-icon="trash">Delete</button>
</ui-row>
<ui-row icon="bell" label="Reminder"><ui-switch data-end id="remind"></ui-switch></ui-row>
```
- `label`, `note`, `icon`, `value` (text at the end), all also properties. A long label takes two lines (one in a `ui-long-list`); note and value stay on one.
- `src`: a picture in place of the icon; for a person put `<ui-avatar data-start>` in the row, or anything else with `data-start`; a `<ui-checkbox data-start>` is ticked by a tap anywhere on the row
- `pressable`: the row opens something; listen for `click`. A tap on an action or on the `data-end` control passes the row too, so start that listener with `if (e.target.closest("[data-swipe],[data-end]")) return;`
- One control with `data-end` at the end
- Up to three `data-swipe` buttons, shown by pulling left or by a long press. A long pull runs the last one. Listen for their `click`; the event `swipe` says when the row is pulled open or shut.
- `await row.leave()` closes the gap and removes the row. Offer Undo.

Swiping is easy to miss, so also offer delete where the row opens. In a test, set `row.open = true` before tapping an action.
