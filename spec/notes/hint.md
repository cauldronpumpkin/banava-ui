# ui-hint
A small bubble that explains a word or a control. It opens on a tap and goes on the next one, or when the page scrolls.

```html
Resting heart rate <ui-hint label="Resting heart rate" text="Beats per minute after ten calm minutes."></ui-hint>
<ui-hint text="Only you see this"><ui-badge label="Private"></ui-badge></ui-hint>
```
- `text`: one or two sentences; `label`: a title over them
- Empty, it is a round "i" to tap. With one element of your own inside, a tap on that opens it.
- `open`: shows it, also a property

Back closes it. Only explain with it: what someone must know to go on belongs on the page, and what they can do belongs in a `ui-menu`. To lead through a new screen use `ui-tour`.
