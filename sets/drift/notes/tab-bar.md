# ui-tab-bar
The app's 2 to 5 main screens, in a bar that floats at the bottom and stays clear of the phone's own bar.

```html
<ui-tab-bar id="tabs" value="today" label="Main">
  <button value="today" data-icon="today">Today</button>
  <button value="settings" data-icon="settings">Settings</button>
</ui-tab-bar>
```
- `value`: the current tab, also a property
- `data-icon`; `data-badge="3"` for a count
- `change`: `tabs.addEventListener("change", (e) => go(e.target.value))`

Give the page `padding-bottom: var(--ui-tab-bar-room)`, so its end isn't behind the bar. Don't add history entries for tabs.
Test taps: `t.tap('#tabs button[value="settings"]')`.
