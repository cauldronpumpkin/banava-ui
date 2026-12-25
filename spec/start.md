# Before the first component

What an AI model reads once per app, ahead of the notes for the components it uses.

- **Load `kit/ui.js` once, in `<head>` and before the app's own scripts:** `<script src="kit/ui.js"></script>`. It holds the components and the theme. Then `sheet.show()` and every property work from the app's first line. Don't read, change or copy that file.
- Write the tags as the notes show them, each with its closing tag. Don't copy, restyle or rebuild what is inside.
- Every attribute is a property too: `Object.assign(document.createElement("ui-row"), { label: "Tea", icon: "drop", pressable: true })`. A change by the person sends an event, a change by code sends none.
- The page's background, text colour and font are set already. If the app has `kit/colours.css`, the person chose those colours: load it after the kit and leave colours alone unless they ask. Otherwise, to change the colours, set all four of `--ui-primary` (main buttons and what is chosen), `--ui-on-primary` (text on it), `--ui-accent` (the one thing to look at) and `--ui-on-accent` on `:root` in the app's own CSS, and give all four again for dark in `@media (prefers-color-scheme: dark)`: deep colours with white text in light, soft pale ones with near-black text in dark. Keep them calm, one hue or two. A background or text colour you change needs its dark value too.
- With `viewport-fit=cover`, Android draws its clock and gesture line over the app: dark in light mode, light in dark mode. The kit keeps the page's colour behind them, so put no picture or colour of your own there, and keep `--ui-bg` light in light mode and dark in dark. They follow the phone: if the app has its own switch for light and dark, set `data-theme` on `<html>` and call `host.screen.setStatusBar("light")` for a dark app, `"dark"` for a light one.
- For the app's own parts: `--ui-bg`, `--ui-surface`, `--ui-raised`, `--ui-fill`, `--ui-line`, `--ui-ink`, `--ui-ink-2`, `--ui-primary`, `--ui-on-primary`, `--ui-accent`, `--ui-on-accent`, `--ui-good`, `--ui-warn`, `--ui-bad`, `--ui-gap`, and `border-radius: var(--ui-round, 16px)`, which gives a panel the set's corners. Text: `--ui-text`, `--ui-font`, and `--ui-display` for a large title where the set has one: `font-family: var(--ui-display, var(--ui-font))`. Space at the end of a page with a tab bar: `var(--ui-tab-bar-room, 20px)`.
- `ui-field`, `ui-search`, `ui-select`, `ui-slider` and `ui-date` need your own `<input>` or `<select>` directly inside. If it is missing, the console says so.
- Lists can be written again with `innerHTML` or filled from a `<template>`; components draw themselves.
- Write your own HTML and CSS for what no component does, under your own names.

Names for `icon` and `data-icon`, the same in every set (another name draws nothing and writes a console error):

`play plus minus check close right today list chart settings clock bell trash edit music book beat eye left up down more menu search home user people heart star flag tag folder file image camera mic phone mail chat send share download link copy lock info warn refresh filter pin cart money bolt drop fire moon sun pause stop undo`
