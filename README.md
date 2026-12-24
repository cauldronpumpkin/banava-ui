# banava-ui

Ready-made interface components for the small web apps that Banava builds. The aim is faster builds and better-looking apps: Banava's agent writes one tag, and the finished component comes with it.

A **set** is a complete family of the same 36 components in one design. Every set has the same tags, options and events, so changing the set changes an app's look and nothing else.

| Set | Look | State |
| --- | --- | --- |
| [Drift](sets/drift) | Clean and neutral, one warm accent, shapes that stretch as they move | Complete, 1.1.0 |
| [Fold](sets/fold) | Folded paper: crisp sheets with a turned-up corner, and choices that turn over | Complete, 1.0.0 |

![Fold in light and dark: a practice app, charts, a sheet and the basics](gallery/fold.png)

## Where things are

```
spec/      what every set has to follow: rules, the list of 36, usage notes, shared code
sets/      one folder per design; a new set adds a folder here and nothing else
gallery/   example screens to try a set on a phone
tests/     the same checks for every set
docs/      how to add a set
```

The root stays like this. `tests/check.mjs` complains about anything new in it.

## Use a component

```html
<link rel="stylesheet" href="theme.css">
<script src="switch.js"></script>

<ui-switch id="remind" label="Reminder" checked></ui-switch>
```

The component file goes in `<head>`, before the app's own scripts.

Each file in `sets/<set>/components/` is complete: its HTML and CSS are inside, and it needs no other file. `spec/notes/` says how to use each one, in few enough words to hand to an AI model, and `spec/start.md` is what it reads once, first. The notes are the same for every set.

An app that uses several can take them as one file, with the shared code in it once:

```
node spec/join.mjs drift out.js header tab-bar row sheet
```

## Try it

`gallery/scenes/everything.html` shows all 36, live. `practice.html` is a small example app. Make either one file for a phone:

```
node gallery/bundle.mjs gallery/scenes/everything.html out.html
```

## Check it

```
node tests/check.mjs            # rules, without a browser
node tests/check.mjs --stamp    # after a change to shared code: copies it in, updates sizes and hashes
```

`tests/behaviour.js` taps through that page in a browser. Its first lines say how to run it.
