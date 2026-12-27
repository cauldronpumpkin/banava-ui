# ui-reader
Long text to read, with its size, its contents and the place kept.

```html
<ui-reader id="book" label="Field guide" style="--ui-reader-height: calc(100dvh - 160px)"><article><h2>The shore</h2><p>…</p></article></ui-reader>
```
- One element inside with ordinary HTML. Its `<h1>` to `<h3>` make the contents.
- `value`: the place, 0 to 1. Keep it: `book.addEventListener("change", (e) => save(e.detail.value))`, and set it when the text opens again
- `size`: how large the text is, from .85 to 1.75; `resize`: the person changed it, `e.detail.size`. Keep that too.
- `label`: the name shown until the first heading

It scrolls by itself, so give it the height you have. For a page of short text write ordinary HTML; for an AI's words use `ui-answer`.
