# ui-screens
Holds the app's screens, shows one and moves between them.

```html
<ui-screens id="screens" value="home">
  <section data-screen="home">…</section>
  <section data-screen="settings">…</section>
  <section data-screen="detail" data-over>…</section>
</ui-screens>
```
- `screens.go("detail")`, or set `value`
- `data-over`: a screen that opens on top of another. Android's Back, or `screens.back()`, returns to the one before.
- `change`: sent when Back changed the screen; `e.target.value` is its name
- Each screen keeps its scroll position.

Fill a screen before you show it. Put `ui-tab-bar` and `ui-fab` after `ui-screens`, not inside. With tabs: `tabs.addEventListener("change", (e) => screens.go(e.target.value))`.
