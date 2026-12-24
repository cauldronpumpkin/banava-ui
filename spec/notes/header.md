# ui-header
The top of a screen. It sticks, and stays clear of the status bar.

```html
<ui-header id="top" label="Today" note="3 tasks left" large>
  <ui-icon-button id="find" icon="search" label="Search"></ui-icon-button>
</ui-header>
```
- `label`, `note` (second line): also properties
- `large`: a big title that tucks into the bar on scroll. For main screens.
- `back`: shows a back button; listen for the `back` event: `top.addEventListener("back", () => screens.back())`
- Children go at the end: one to three `ui-icon-button`

Make it the first thing in its screen, with no padding around it. Test taps: `t.tap('#top [data-ui="back"]')`.
