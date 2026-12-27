# ui-long-list
A list of thousands of rows that stays quick, because only those in view exist.

```html
<ui-long-list id="words" label="Words" more></ui-long-list>
```
- Give it data, not elements: `words.items = [{ label: "Harbour", note: "noun", value: 12 }, …]`, or plain texts
- Your own rows: `words.row = (item, index) => element`, one element per row, all of the same height
- `size`: that height in pixels, normally 64
- `more`: there is more to load. Near the end it sends the event `more`; then set the longer list: `words.items = [...words.items, ...next]`. The place is kept. Take `more` away at the end.
- `words.go(400)`: jumps to a row
- `label`: read aloud

It scrolls by itself, so give it the height you have: `style="--ui-list-height: calc(100dvh - 220px)"`, normally 420px. For a tap, listen on it and find the row: `e.target.closest("[aria-posinset]").getAttribute("aria-posinset") - 1`. Under about 200 rows use `ui-row`s in a `ui-card`, which swipe too.
