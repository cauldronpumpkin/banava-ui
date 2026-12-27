# ui-code-block
Code to read and copy, with line numbers and calm colours.

```html
<ui-code-block language="js" name="timer.js" marks="3,7-9"><pre>const left = (end) => end - Date.now();</pre></ui-code-block>
```
- The code stands in your own `<pre>`, as text: write `&lt;` for `<`. In code: `block.text = "…"`, which needs no escaping
- `language`: `js`, `py`, `sql`, `sh`, `html` …; it colours words, texts, numbers and comments, and knows no language in depth
- `name`: a file name for the bar; without it the language stands there
- `marks`: lines to point at, `3,7-9`
- `wrap`: long lines break; otherwise they scroll sideways
- `copy`: it was copied; `e.detail.text`, `e.detail.copied`

Only to read. For code to write use a `<textarea>` in a `ui-field`.
