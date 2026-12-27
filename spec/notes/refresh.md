# ui-refresh
Pull a list down to load it again.

```html
<ui-refresh id="news"><div id="list"></div></ui-refresh>
```
- Put it round what is loaded, normally a whole page's content under the header. It works while the page is at its top.
- `refresh`: pulled far enough. Load, then say so: `news.busy = false`
- `busy`: the ring turns; also a property. `news.start()` does what a pull does.
- `label`: read aloud while it loads, normally "Loading"

Only for things that come from elsewhere, such as the cloud or the web: what lives on the phone is always fresh. When it scrolls inside a box of its own, set `--ui-refresh-height`. Offer a button in a `ui-menu` as well, for those who don't pull. Test it with `news.start()`.
