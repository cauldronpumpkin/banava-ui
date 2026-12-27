# ui-answer
An AI's text as it arrives: headings, lists, tables, links and code from Markdown.

```html
<ui-answer id="reply"></ui-answer>
```
- `reply.busy = true`, then `reply.add(piece)` for each piece that comes in, and `reply.busy = false` at the end
- `reply.text`: the whole Markdown, to set or to read. Markdown written between the tags is shown at the start.
- `link`: a link was tapped; `e.detail.href`. Nothing opens by itself: call `host.intent.openUrl(e.detail.href)`, or go to a place in the app.
- `busy`: also an attribute; shows that more is coming

Everything goes in as text, never as HTML, so an answer can't bring code into the app. Put it in a `ui-card`, or straight on the page. For a conversation use `ui-chat`; for text of your own write ordinary HTML.
