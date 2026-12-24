# Before the first component

What an AI model reads once per app, ahead of the notes for the components it uses.

- **Load the component file in `<head>`, before the app's own scripts.** Then `sheet.show()` and every property work from the app's first line.

```html
<link rel="stylesheet" href="theme.css">
<script src="components.js"></script>
```

- Write the tags as the notes show them. Don't copy, restyle or rebuild what is inside: the colours come from the theme, and `--ui-accent` with `--ui-on-accent` changes the app's own colour.
- For the app's own parts: `--ui-bg`, `--ui-surface`, `--ui-fill`, `--ui-ink`, `--ui-ink-2`, `--ui-accent`, and `border-radius: var(--ui-round, 16px)`, which gives a panel the set's corners. Text: `--ui-font`, and `--ui-display` for a large title where the set has one: `font-family: var(--ui-display, var(--ui-font))`. Light and dark follow the phone.
- Attributes are properties too: `el.label = "Tea"`. A change by the person sends an event, a change by code sends none.
- `ui-field`, `ui-search`, `ui-select`, `ui-slider` and `ui-date` need your own `<input>` or `<select>` directly inside. If it is missing, the console says so.
- Lists can be written again with `innerHTML` or filled from a `<template>`; components draw themselves.
- One file per tag: a page can hold one set's `ui-card`, not two.

Names for `icon` and `data-icon`, the same in every set (another name draws nothing and writes a console error):

`play plus minus check close right today list chart settings clock bell trash edit music book beat eye left up down more menu search home user people heart star flag tag folder file image camera mic phone mail chat send share download link copy lock info warn refresh filter pin cart money bolt drop fire moon sun pause stop`
