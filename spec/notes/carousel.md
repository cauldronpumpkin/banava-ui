# ui-carousel
Cards to swipe through sideways, with dots.

```html
<ui-carousel id="tips" label="Tips" bleed>
  <ui-card>One</ui-card>
  <ui-card>Two</ui-card>
</ui-carousel>
```
- One child per slide, two to eight; the next one peeks in
- `value`: the slide in view, from 0, also a property: `tips.value = 1` moves there
- `change`: after a swipe; `e.target.value`
- `bleed`: runs to the screen's edges, when the page has `--ui-gap` (16px) on both sides
- `label`: for screen readers

Nothing important should be only on a later slide.
