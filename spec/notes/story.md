# ui-story
Pages that move on by themselves, for a recap such as "your year". Tap right for the next, left for the one before, hold to stop.

```html
<ui-story id="recap" label="Your year" seconds="6">
  <section><img src="hills.jpg" alt=""><h2>412 km on foot</h2><p>That is Lisbon to the border.</p></section>
  <section><h2>June was the big one</h2></section>
</ui-story>
```
- One `<section>` per page, three to eight: a picture first if it has one, a heading, one sentence. A `ui-button` inside works.
- `seconds`: how long a page stays, normally 6; `data-seconds` on a section for one of its own
- `done`: past the last page, or the cross; `e.detail.why` is `end` or `close`. Leave the screen here.
- `value`: the page, from 0; `change`: another one, `e.detail.value`
- `paused`: stops the time, also a property
- `label`: read aloud

Its height is `--ui-story-height`; give it a screen of its own without a tab bar. It only runs while it is in view. For cards to compare use `ui-carousel`.
