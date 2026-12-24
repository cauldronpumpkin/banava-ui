# ui-accordion
Sections that open and close. It uses ordinary `<details>`.

```html
<ui-accordion id="help" single>
  <details open><summary>How do I start?</summary><p>Tap the plus.</p></details>
  <details><summary>Can I undo?</summary><p>Yes, for a few seconds.</p></details>
</ui-accordion>
```
- `single`: opening one closes the others
- `section`: one opened or closed; `e.detail` is `{ index, open }`
- Add or remove `<details>` at any time
- It has its own surface, so don't put it in a card

Good for questions, settings and long details. Not for things people need every time.
