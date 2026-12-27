# banava-ui

Ready-made interface components for the small web apps that Banava builds. The aim is faster builds and better-looking apps: Banava's agent writes one tag, and the finished component comes with it.

A **set** is a complete family of the same 54 components in one design. Every set has the same tags, options and events, so changing the set changes an app's look and nothing else. A set may have extra components on top of the 54; only [Bead](sets/bead) has some now, 34 of them.

| Set | Look | State |
| --- | --- | --- |
| [Bead](sets/bead) | White cards with large corners on a pale page, light figures, and one near-black bead that glides to what is chosen | Complete, 1.1.0, with 34 extra components |
| [Fold](sets/fold) | Folded paper: crisp sheets with a turned-up corner, and choices that turn over | Complete, 1.3.0 |
| [Etch](sets/etch) | Fine lines on a plain page, serif titles, one deep colour for what is chosen | Complete, 1.1.0 |
| [Inlay](sets/inlay) | A deep frame with a warm page let into it; what is chosen opens into the page | Complete, 1.2.0 |
| [Drape](sets/drape) | Soft fog-blue layers that lie over each other, with a light piece that glides to what is chosen | Complete, 1.1.0 |
| [Deck](sets/deck) | Thin plates in stacks, near black and white, and movement as the main thing: what is chosen is lifted, carried and set down | Complete, 1.0.0 |
| [Fan](sets/fan) | A hand fan: blades and curved bands instead of boxes, one deep colour, and a blade that swings to what is chosen | Complete, 1.1.0 |
| [Reed](sets/reed) | Fine upright bars, and movement as the main thing: bars rise, ripple and close up from where the finger is | Complete, 1.0.0 |

![Bead in light and dark: the basics, a day plan, a table and a date picker](gallery/bead.png)

![Fold in light and dark: the basics, a day plan, a table and a date picker](gallery/fold.png)

![Etch in light and dark: the basics, a day plan, a table and a date picker](gallery/etch.png)

![Inlay in light and dark: the basics, a day plan, a table and a date picker](gallery/inlay.png)

![Drape in light and dark: the basics, a day plan, a table and a date picker](gallery/drape.png)

![Deck in light and dark: the basics, a day plan, a table and a date picker](gallery/deck.png)

![Fan in light and dark: the basics, a day plan, a table and a date picker](gallery/fan.png)

![Reed in light and dark: the basics, a day plan, a table and a date picker](gallery/reed.png)

Every set can be recoloured: it comes with 9 palettes, and `spec/colour.mjs` makes one from any colour, light and dark, with text that stays readable.

## Where things are

```
spec/      what every set has to follow: rules, the list of 54 and the extra ones, usage notes, shared code
sets/      one folder per design; a new set adds a folder here and nothing else
gallery/   example screens to try a set on a phone, and the website made from them
publish/   makes the files Banava reads from the website, and names the sets that were taken out
tests/     the same checks for every set
docs/      how to add a set, and how to plug the sets into Banava
.github/   publishes the website, with the finished sets, on every merge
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
node spec/join.mjs etch kit/ui.js header tab-bar row sheet
```

Each file in `sets/<set>/components/` also works alone, with `theme.css` beside it. `spec/notes/` says how to use each one, in few enough words to hand to an AI model, and `spec/start.md` is what it reads once, first. The notes are the same for every set.

## Plug it into Banava

Banava has this built in. [docs/banava.md](docs/banava.md) says how a style gets there, in what order to release one, and what has to stay as it is. Banava needs two kinds of file from here: each set's `pack.json`, which is the whole set in one file, and `spec/agent.json`, which is what the AI model reads. The check makes both, so nobody edits them, and Banava reads them from the website.

## Try it

`gallery/scenes/everything.html` shows all 54, live, and the extra ones of a set that has them (`more.html` beside it holds those). The magnifier at the top lists them and goes to the one you tap. `practice.html` is a small example app. Make either one file for a phone:

```
node gallery/bundle.mjs gallery/scenes/everything.html out.html
```

### The gallery website

`gallery/site.mjs` makes a small website: a first page with a live preview of every set, and a page per set with all of its components and a strip on top to change sets and colours. **Colours** opens a second strip along the bottom, with the set's palettes in a row and a pencil for a colour of your own. The page changes at once, and all of it stays in view, also with a sheet or a menu open. The tab, the light or dark choice, the open strip and your own colour stay when you change sets. It reads `sets/`, so a new set appears by itself once its `set.json` says `"complete"`.

```
node gallery/site.mjs out-folder
```

`.github/workflows/gallery.yml` runs the check, makes the website and publishes it on GitHub Pages after every merge to `main`. On a pull request it only checks that the website can be made. It needs one setting, once: **Settings > Pages > Source: GitHub Actions**. Whatever the repo's own visibility, the published website is open to anyone with its address.

## How Banava gets the sets

The website also has every finished set in `styles/`, where Banava reads them. A merge puts a new version there, and Banava's users get it once the owner publishes it on Banava's admin page. A released version never changes, so every change to a released set needs a new version; the check on a pull request says when one is missing. The `styles` branch keeps every version. Only the workflow writes to it. [docs/banava.md](docs/banava.md) has the details.

## Check it

```
node tests/check.mjs            # rules, without a browser
node tests/check.mjs --stamp    # after a change to shared code: copies it in, updates sizes, hashes, packs and spec/agent.json
```

`tests/behaviour.js` taps through the gallery's page in a browser and checks all 54; `tests/behaviour-more.js` does the same for the extra ones. Their first lines say how to run them.
