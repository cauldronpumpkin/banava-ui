# ui-welcome
The first screens of a new app: two to four pages to swipe through, with dots, Skip and a button.

```html
<ui-welcome id="hello" start="Start walking">
  <section><img src="one.svg" alt=""><h2>Find a quiet way</h2><p>Paths near you, by how few people walk them.</p></section>
  <section><h2>Works off the grid</h2><p>Every path you open stays on this phone.</p></section>
</ui-welcome>
```
- One `<section>` per page: a picture if you have one, a heading, one sentence
- `done`: Skip or the last button; `e.detail.why` is `skip` or `end`. Keep that it was seen in `host.db`, and show the app: `$("hello").hidden = true`.
- `start`: the words on the last button
- `change`: another page; `e.detail.value`. `value`: the page in view, from 0
- `label`: read aloud

Show it once, before anything else, without a header or tab bar. It fills `--ui-welcome-height`, normally the screen. Say what the app is good for, not how it works; for that use `ui-tour`. Ask for a permission where it is needed, not here.
