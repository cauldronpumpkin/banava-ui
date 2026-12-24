# banava-ui

Ready-made interface components for the small web apps that Banava builds. The aim is faster builds and better-looking apps: Banava's agent writes one tag, and the finished component comes with it.

A **set** is a complete family of the same 36 components in one design. Every set has the same tags, options and events, so changing the set changes an app's look and nothing else.

| Set | Look | State |
| --- | --- | --- |
| [Drift](sets/drift) | Clean and neutral, one warm accent, shapes that stretch as they move | Complete, 1.2.0 |
| [Fold](sets/fold) | Folded paper: crisp sheets with a turned-up corner, and choices that turn over | Complete, 1.1.0 |

![Fold in light and dark: a practice app, charts, a sheet and the basics](gallery/fold.png)

## Where things are

```
spec/      what every set has to follow: rules, the list of 36, usage notes, shared code
sets/      one folder per design; a new set adds a folder here and nothing else
gallery/   example screens to try a set on a phone
tests/     the same checks for every set
docs/      how to add a set, and how to plug the sets into Banava
```

The root stays like this. `tests/check.mjs` complains about anything new in it.

## Use a component

An app loads one file, a **kit**, with the components it uses and the set's theme:

```html
<script src="kit/ui.js"></script>

<ui-switch id="remind" label="Reminder" checked></ui-switch>
```

It goes in `<head>`, before the app's own scripts. To make one:

```
node spec/join.mjs drift kit/ui.js header tab-bar row sheet
```

Each file in `sets/<set>/components/` also works alone, with `theme.css` beside it. `spec/notes/` says how to use each one, in few enough words to hand to an AI model, and `spec/start.md` is what it reads once, first. The notes are the same for every set.

## Plug it into Banava

[docs/banava.md](docs/banava.md) says what to change in Banava, in what order, and how to test it. Banava needs two kinds of file from here: each set's `pack.json`, which is the whole set in one file, and `spec/agent.json`, which is what the AI model reads. The check makes both, so nobody edits them.

## Try it

`gallery/scenes/everything.html` shows all 36, live. `practice.html` is a small example app. Make either one file for a phone:

```
node gallery/bundle.mjs gallery/scenes/everything.html out.html
```

## Check it

```
node tests/check.mjs            # rules, without a browser
node tests/check.mjs --stamp    # after a change to shared code: copies it in, updates sizes, hashes, packs and spec/agent.json
```

`tests/behaviour.js` taps through that page in a browser. Its first lines say how to run it.
