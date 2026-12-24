# The rules every set follows

## Names

- A component's tag is `ui-` and its name in `contract.json`: `card` is `<ui-card>`. The list of 36, with attributes, events and what goes inside, is there.
- The tag is the same in every set. A component from a certain set is named `<set>/<name>`, with a version when it matters: `drift/card`, `drift/card@1.0.0`. That is the name for a list, a server or an agent. It never appears in an app's HTML.
- `value`, `checked`, `open`, `disabled` and `selected` are attributes and properties, and so is every other attribute in the contract. A change by the person sends `change`; a change by code sends nothing.
- `change` bubbles, so one listener on a list hears all of its switches. What holds other components has an event of its own instead: `screen`, `slide` and `section`. `open` and `close` never bubble.
- `label` is always the main words, `note` the second line, `icon` a name from the icon list below.

## Mixing sets

An app can take its card from one set and its tab bar from another. Three rules make that work:

1. **One set for each tag.** A browser accepts a tag name once per page, so an app has one `ui-card`, from one set. Two card designs in one app are not possible, and wouldn't look good. If two files define the same tag, the first wins and the console says so.
2. **One theme for the app.** Colours, font and text size come from the theme variables, whichever set drew the component. An app uses one `theme.css`, normally from the set most of its components come from.
3. **Shape and motion belong to the set.** Corners, shadows, springs and icon drawings are inside the component. Mixed pieces share colours and keep their own character.

Swapping `ui-tab-bar` for another set's is therefore one changed file. The HTML and the app's code stay as they are.

For an agent: start from one set, and swap in at most two or three pieces from others.

## Theme variables

`theme` in `contract.json` lists them, and each set's `theme.css` says what each one is for. Every component has defaults for all of them, so it also works without a theme file. A kit brings its set's theme at no weight, so an app's own `:root` rule wins, in dark too. An app usually changes `--ui-accent` and `--ui-on-accent` only.

`--ui-display` is optional: a font for titles and large figures. A set that doesn't use it needs no change, and a component that does falls back to `--ui-font`. `--ui-round` is optional too: the corner radius for panels the app draws itself, so they match the set. Components don't read it.

Light and dark follow the phone. `data-theme="light"` or `"dark"` on `<html>` fixes one.

## The files

- `spec/start.md`: what an AI model reads once for an app, such as where the component file goes.
- `spec/notes/<name>.md`: how to use a component, under 1,600 characters. With `start.md`, this is all an AI model gets to read, and it is written once for all sets.
- `sets/<set>/components/<name>.js`: one plain script, no dependencies, no build step for whoever uses it.
- `sets/<set>/parts/<name>.js`: code that several components of the set share, such as motion, icons and the panel. It is copied into each file that names it in a `/* name */` mark.
- `sets/<set>/set.json`: name, look, and each component's version, one-line description, size and SHA-256.
- `sets/<set>/theme.css`: the set's colours.
- `sets/<set>/pack.json`: the whole set in one file, for Banava: the shared code once, each component's own code, and the theme. Made by the check.
- `spec/agent.json`: `start.md`, the notes and the list in one file, for the model. Made by the check.
- `spec/pack.mjs`, `spec/join.mjs`: make packs and kits. A kit is the one file an app loads. The same set version and names always give the same bytes.

A released version never changes. A fix gets a new number.

## Inside a component

These come from what Banava accepts and tests (read in its code on Dec 24, 2026):

- **No shadow root.** Banava's test taps find things with `document.querySelector`, and it can't see inside one.
- **Everything you can tap is a real button, or has `role="button"`**, with a tap area of at least 44 px. The drawing can be smaller: extend it with a pseudo-element.
- **A button that only leaves carries `data-ui-exit`:** Close on a panel, Back in the header. Banava's tap test can then try what is inside first.
- **The app's own elements stay where the app put them.** A component adds its own parts, marked `data-ui`, and never moves or wraps the app's children, so ids and listeners keep working. One exception: `ui-menu` moves its buttons into a list, once, when it starts.
- **Whatever is typed or picked stays in an ordinary input.** `field`, `search`, `select`, `date` and `slider` hold the app's own `<input>` or `<select>`, reachable and on top, so forms, listeners and Banava's typing work as usual. A value set by code shows at once.
- **It can be copied, cut and refilled.** A component made from a `<template>`, cloned, or written again with `innerHTML` draws itself once. One whose `innerHTML` the app replaces puts its parts back. `core.js` does this for whatever carries `data-ui`; listeners on the app's own input go in `wire()`.
- **It says what is missing.** A component that can't work without the app's own input names it in `static needs`; `core.js` waits for it and writes a console error if it doesn't come. Banava hands console errors to its agent.
- **Parts outside the tag carry the set's name.** A panel or a month appears in several components, and two sets can be on one page, so their styles hang on an attribute like `data-fold-panel`.
- **An app's own CSS can't break the inside.** `style()` in `core.js` gives rules for the inside more weight than an app's `button { … }`. The tag itself is easy to restyle on purpose.
- **No internet, browser storage, `alert`, or leaving the page.** Banava refuses apps that do these.
- **Whatever opens over the page uses `layer()` in `core.js`.** It adds one history entry, so Android's Back closes it, keeps the page behind out of reach, and puts focus back.
- **Clear of the phone's bars:** use `--safe-top` and `--safe-bottom`, which Banava sets, with a fallback.
- **Reduced motion:** no movement, same result.
- **Nothing runs while nothing moves:** no timers, no endless animation except a loader.
- **Built for Android WebView 111 or newer.** Anything newer needs a fallback. The sets use `linear()` springs, the popover layer and scroll-driven animation this way.

## Icons

All sets answer to the same names. A set draws them its own way. The 59 of today:

`play plus minus check close right today list chart settings clock bell trash edit music book beat eye left up down more menu search home user people heart star flag tag folder file image camera mic phone mail chat send share download link copy lock info warn refresh filter pin cart money bolt drop fire moon sun pause stop`

To add one, add its name here and its drawing to every set's `parts/icons.js`.
