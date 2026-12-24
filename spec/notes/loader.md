# ui-loader
Shows that something of unknown length runs.

```html
<ui-loader label="Reading the file"></ui-loader>
```
- `label`: words under it; without them, screen readers say Loading
- `size`: in pixels, 40 if left out

Only for waits over half a second, and take it off the page afterwards. Inside a button, use the button's `loading`. For a list on its way, use `ui-skeleton`; when you know how far it is, `ui-progress`.
