# ui-icon-button
A small action shown as an icon. Listen for `click`.

```html
<ui-icon-button id="find" icon="search" label="Search"></ui-icon-button>
```
- `icon`; `label` says what it does, for screen readers, always give one
- `kind`: leave out for a bare icon; `quiet`, `main`, `accent` give it a background
- `badge="3"` for a count, `badge=""` for a dot
- `pressed="true"` or `"false"`: for one that stays down, such as a favourite. Change it yourself: `find.pressed = !find.pressed`
- `disabled`

For an action people must not miss, use `ui-button` with words.
