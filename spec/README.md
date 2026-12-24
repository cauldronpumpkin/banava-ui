# The rules every set follows

## Names

- A component's tag is `ui-` and its name in `contract.json`: `card` is `<ui-card>`. The list of 36, with attributes, events and what goes inside, is there.
- The tag is the same in every set. A component from a certain set is named `<set>/<name>`, with a version when it matters: `drift/card`, `drift/card@0.1.0`. That is the name for a list, a server or an agent. It never appears in an app's HTML.
- `value`, `checked`, `open`, `disabled` and `selected` are attributes and properties. A change by the person sends `change`; a change by code sends nothing.
- `label` is always the main words, `note` the second line, `icon` a name from the icon list below.

## Mixing sets

An app can take its card from one set and its tab bar from another. Three rules make that work:

1. **One set for each tag.** A browser accepts a tag name once per page, so an app has one `ui-card`, from one set. Two card designs in one app are not possible, and wouldn't look good. If two files define the same tag, the first wins and the console says so.
2. **One theme for the app.** Colours, font and text size come from the theme variables, whichever set drew the component. An app uses one `theme.css`, normally from the set most of its components come from.
3. **Shape and motion belong to the set.** Corners, shadows, springs and icon drawings are inside the component. Mixed pieces share colours and keep their own character.

Swapping `ui-tab-bar` for another set's is therefore one changed file. The HTML and the app's code stay as they are.

For an agent: start from one set, and swap in at most two or three pieces from others.

## Theme variables

`theme` in `contract.json` lists them, and each set's `theme.css` says what each one is for. Every component has defaults for all of them, so it also works without a theme file. An app usually changes `--ui-accent` and `--ui-on-accent` only.

Light and dark follow the phone. `data-theme="light"` or `"dark"` on `<html>` fixes one.

## The files

- `components/<name>.js`: one plain script, no dependencies, no build step for whoever uses it.
- `notes/<name>.md`: how to use it, under 1,600 characters. This is all an AI model gets to read.
- `set.json`: name, look, and each component's version, one-line description, size and SHA-256.
- `theme.css` and `shared.js`: the set's colours, and the motion and icons its components share.

A released version never changes. A fix gets a new number.

## Inside a component

These come from what Banava accepts and tests (read in its code on Dec 24, 2026):

- **No shadow root.** Banava's test taps find things with `document.querySelector`, and it can't see inside one.
- **Everything you can tap is a real button, or has `role="button"`**, with a tap area of at least 44 px. The drawing can be smaller: extend it with a pseudo-element.
- **The app's own elements stay where the app put them.** A component adds its own parts, marked `data-ui`, and never moves or wraps the app's children, so ids and listeners keep working.
- **No internet, browser storage, `alert`, or leaving the page.** Banava refuses apps that do these.
- **Whatever opens over the page uses `layer()` in `core.js`.** It adds one history entry, so Android's Back closes it, keeps the page behind out of reach, and puts focus back.
- **Clear of the phone's bars:** use `--safe-top` and `--safe-bottom`, which Banava sets, with a fallback.
- **Reduced motion:** no movement, same result.
- **Nothing runs while nothing moves:** no timers, no endless animation except a loader.
- **Built for Android WebView 111 or newer.** Anything newer needs a fallback. Drift uses `linear()` springs, the popover layer and squircle corners this way.

## Icons

All sets answer to the same names. A set draws them its own way. So far: `play plus minus check close right today list chart settings clock bell trash edit music book beat eye`. The full set needs about 60; add names here first.
