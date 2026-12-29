# The rules every set follows

## Names

- A component's tag is `ui-` and its name in `contract.json`: `card` is `<ui-card>`. The list of 54, with attributes, events and what goes inside, is there. After them come the ones marked `"extra": true`, which only some sets have.
- **An extra component is one that not every set needs to have.** A complete set has the 54; what it has beyond them is up to it. Its tag, attributes, events and note are the same in every set that has it, and a set that gets it later takes it from `spec/shared/` with its own `look.js`. Such a set names a guide of its own in `set.json` (`"guide": "1.4.0"`), because the model must read of just the components that the app's set has.
- The tag is the same in every set. A component from a certain set is named `<set>/<name>`, with a version when it matters: `etch/card`, `etch/card@1.0.0`. That is the name for a list, a server or an agent. It never appears in an app's HTML.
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

`theme` in `contract.json` lists them, and each set's `theme.css` says what each one is for. Every component has defaults for all of them, so it also works without a theme file. A kit brings its set's theme at no weight, so an app's own `:root` rule wins, in dark too.

Four of them give an app its colour:

- `--ui-primary` and `--ui-on-primary`: main buttons and what is chosen, and the text on them. Fold uses its text colour until an app sets another.
- `--ui-accent` and `--ui-on-accent`: the one thing to look at. Etch also writes what is chosen in the accent, and keeps the primary colour for its main button. It makes an accent that would be hard to read darker on a light page and lighter on a dark one.

Inlay draws its header, tab bar and other pieces of its frame in the primary colour too, made darker when white text would be hard to read on it. On a dark page the frame is a deep shade of the same colour.

Bead uses the primary colour for the bead, which marks what is chosen, and for main buttons. The accent is for live things: the chosen value of a chart, a goal that is reached, a ring round what you write in. It is made darker on a light page, and lighter on a dark one, where it would be hard to see.

Cove uses the primary colour for what is chosen and for main buttons, and the accent as a full, flat colour for one thing on a screen: the round button, the circle in a main button, the chosen value of a chart, a dot for what is new. On its grey cards the accent alone is not strong enough to read, so words and signs on it take `--ui-on-accent`, and it is never the only sign. Lines and shares of a chart have a calm colour worked out from the accent, on the far side of the wheel.

Set all four together, light and dark. Whatever sits on the primary colour takes `--ui-on-primary`, never the page's colour.

## Palettes

Every set comes with 8 or more palettes. `sets/<set>/palettes.json` names them and gives each a main colour and, if it isn't the same, an accent. The first is the set's own look and has no colours there. `spec/colour.mjs` works out the rest: the text on each colour, the dark versions, and in a set with tinted paper such as Fold the paper and text too. The pack holds the finished values.

`coloursFrom(pack.colours, main, accent)` does the same for any colour a person picks. It keeps the hue and changes the lightness until text on it can be read: 7 to 1 on the main colour, and at least 4.5 to 1 on the accent. The check measures every palette the same way, light and dark.

Palettes are calm: one deep colour and one soft one, never two loud ones.

`--ui-display` is optional: a font for titles and large figures. A set that doesn't use it needs no change, and a component that does falls back to `--ui-font`. `--ui-round` is optional too: the corner radius for panels the app draws itself, so they match the set. Components don't read it.

A set may bring its own font: an `@font-face` in `theme.css` with the file inside it as `data:`, never an address. Keep it to the letters it needs (Bead's is 29 KB before it is written as text) and end `--ui-font` with ordinary fonts for the rest. An app whose Content-Security-Policy has a `font-src` needs `data:` in it; without that, the app shows the next font in the list.

Light and dark follow the phone. `data-theme="light"` or `"dark"` on `<html>` fixes one.

## The files

- `spec/start.md`: what an AI model reads once for an app, such as where the component file goes.
- `spec/notes/<name>.md`: how to use a component, under 1,600 characters. With `start.md`, this is all an AI model gets to read, and it is written once for all sets.
- `sets/<set>/components/<name>.js`: one plain script, no dependencies, no build step for whoever uses it.
- `sets/<set>/parts/<name>.js`: code that several components of the set share, such as motion, icons and the panel. It is copied into each file that names it in a `/* name */` mark.
- `spec/shared/<name>.js`: a component, or an option of one, that is drawn once for all sets. See [One drawing for every set](#one-drawing-for-every-set).
- `sets/<set>/set.json`: name, look, and each component's version, one-line description, size and SHA-256.
- `sets/<set>/theme.css`: the set's colours.
- `sets/<set>/palettes.json`: other colours that suit the set, by name. `spec/colour.mjs` makes them whole.
- `sets/<set>/pack.json`: the whole set in one file, for Banava: the shared code once, each component's own code, the theme and the palettes. Made by the check.
- `spec/agent.json`: `start.md`, the notes and the list in one file, for the model: the 54 every set has. Made by the check. For a set with extra components `makeAgent(set)` in `spec/pack.mjs` makes one with those too, when the set is published.
- `sets/<set>/guide.md`: only for a set with a guide version of its own, and optional: how to put a screen together so that it has the look of this set. The model reads it after `start.md`.
- `spec/pack.mjs`, `spec/join.mjs`: make packs and kits. A kit is the one file an app loads. The same set version and names always give the same bytes.

A released version never changes. A fix gets a new number.

## One drawing for every set

The first 36 components were drawn by hand in every set. The 18 after them, the options that came with them and the extra components are written once, in `spec/shared/`:

- `tools.js` has small helpers the extra components share, and `qr-code.js` draws the code of `qr` and `ticket`.
- `<name>.js` has the behaviour as `class Shared<Name>` and the common CSS as `<name>Style`. `more-<name>.js` adds an option to one of the first 36: the CSS and the functions that the set's own component calls.
- `sets/<set>/parts/look.js` is the set's hand. It says what a thing to choose looks like (`key`), a main button (`solid`), a small control (`knob`), a box to write in (`box`), a list over the page (`float`), how something arrives, the points along a ring, and the set's colours and type. The shared CSS asks it for all of those.
- `sets/<set>/components/<name>.js` puts the two together, and adds what only that set does: a bar that folds, a ring with twelve sides, a bead that glides. **A shared drawing that looks like the same component in five colours isn't finished.** Give it something of the set.

A mark such as `/* week */` takes the text from the set's `parts/` first and from `spec/shared/` otherwise.

Traps:

- `core.js` watches a component's children and draws it again when they change. So code that draws must not move or rewrite a child that is already right, or it never stops.
- What is measured, such as a place to lay something on, may be measured while the page is hidden, on another tab. Watch the size with a `ResizeObserver`.
- An attribute with a dash gets no property. Use one word.

## Inside a component

These come from what Banava accepts and tests (read in its code on Dec 24, 2026):

- **No shadow root.** Banava's test taps find things with `document.querySelector`, and it can't see inside one.
- **Everything you can tap is a real button, or has `role="button"`**, with a tap area of at least 44 px. The drawing can be smaller: extend it with a pseudo-element.
- **A button that only leaves carries `data-ui-exit`:** Close on a panel, Back in the header. Banava's tap test can then try what is inside first.
- **The app's own elements stay where the app put them.** A component adds its own parts, marked `data-ui`, and never moves or wraps the app's children, so ids and listeners keep working. One exception: `ui-menu` moves its buttons into a list, once, when it starts.
- **Whatever is typed or picked stays in an ordinary input.** `field`, `search`, `select`, `date`, `slider`, `suggest`, `message-box` and `photo-picker` hold the app's own `<input>` or `<select>`, reachable and on top, so forms, listeners and Banava's typing work as usual. A value set by code shows at once.
- **It can be copied, cut and refilled.** A component made from a `<template>`, cloned, or written again with `innerHTML` draws itself once. One whose `innerHTML` the app replaces puts its parts back. `core.js` does this for whatever carries `data-ui`; listeners on the app's own input go in `wire()`.
- **It says what is missing.** A component that can't work without the app's own input names it in `static needs`; `core.js` waits for it and writes a console error if it doesn't come. Banava hands console errors to its agent.
- **Parts outside the tag carry the set's name.** A panel or a month appears in several components, and two sets can be on one page, so their styles hang on an attribute like `data-fold-panel`.
- **An app's own CSS can't break the inside.** `style()` in `core.js` gives rules for the inside more weight than an app's `button { … }`. The tag itself is easy to restyle on purpose.
- **No internet, browser storage, `alert`, or leaving the page.** Banava refuses apps that do these.
- **Whatever opens over the page uses `layer()` in `core.js`.** It adds one history entry, so Android's Back closes it, keeps the page behind out of reach, and puts focus back. Never write your own version of this in a set or a component: every set shares this code, so a fault in it is a fault in all of them, as in Dec 2026, and is fixed once, in `core.js`. What has to keep working:
  - A list or date panel stays in the page after it closes. It must still take taps when its form is closed and opened again.
  - Done, ✕, Back or a tap outside closes only what is on top. The form below stays open, with what was typed.
  - On a touch screen, focus never goes back to a date or time input: iPhone opens Apple's own picker on focus, also on a read-only one. No desktop browser shows this.
- **Clear of the phone's bars:** use `--safe-top` and `--safe-bottom`, which Banava sets, with a fallback. What may be behind them is the next section.
- **Reduced motion:** no movement, same result.
- **Nothing runs while nothing moves:** no timers, no endless animation except a loader.
- **Built for Android WebView 111 or newer.** Anything newer needs a fallback. The sets use `linear()` springs, the popover layer and scroll-driven animation this way.

## The phone's clock and gesture line

Android draws its clock, battery and gesture line over the app: dark in light mode, light in dark mode. **Whatever is behind them must be light in light mode and dark in dark mode, in every set, every palette and every colour a person picks.** The dark ones are black at 60%, so in light mode that means a colour about as light as `#b8b8b8` or lighter.

- **The page takes care of itself.** `core.js` keeps a strip of `--ui-bg` behind each bar, and whatever scrolls goes under it. It covers an app without a header or a tab bar too.
- **A header, tab bar or side menu that reaches the edge** needs a light colour there in light mode. A set with a dark frame starts it below the clock and ends it above the gesture line, as Inlay does, and gives the frame an end of its own there, so it looks meant.
- **A panel or menu that scrolls** gives the bars a `border` as wide as `--safe-top` or `--safe-bottom`, not padding: what scrolls passes under padding, and stops at a border.
- **What dims the page behind a sheet or dialog** comes from `veil(what, dark)` in `core.js`: a light veil in light mode, the set's own dark one in dark mode.
- **What code puts on the screen**, such as a menu beside its button, keeps `bar("top")` and `bar("bottom")` clear.

`node tests/clock.mjs` opens every complete set in Chrome and measures this: 54 screens, and 7 more in a set with extra components, light and dark, in the set's palettes and in hard colours. It asks for a contrast of 4.5 to 1. A pull request that breaks the rule fails.

## Icons

All sets answer to the same names. A set draws them its own way. The 59 of today:

`play plus minus check close right today list chart settings clock bell trash edit music book beat eye left up down more menu search home user people heart star flag tag folder file image camera mic phone mail chat send share download link copy lock info warn refresh filter pin cart money bolt drop fire moon sun pause stop undo`

To add one, add its name here and its drawing to every set's `parts/icons.js`.
