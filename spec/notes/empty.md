# ui-empty
What a list shows before it has anything.

```html
<ui-empty icon="list" label="Nothing to do yet" note="Things you add show up here.">
  <ui-button icon="plus">Add the first</ui-button>
</ui-empty>
```
- `icon`, `label`, `note`: also properties
- `tone="good"` or `"bad"`: how something ended, on a page of its own, such as Order placed or Payment failed. It has its own icon and colour; leave `icon` out.
- One button inside, if there is something to do

Every list in an app needs one. Say what will be here and how to start. For a search with no result, say what was searched and leave the button out.
