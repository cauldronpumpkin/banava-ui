# banava-ui

Ready-made interface components for the small web apps that Banava builds. The aim is faster builds and better-looking apps: Banava's agent writes one tag, and the finished component comes with it.

A **set** is a complete family of the same 36 components in one design. Every set has the same tags, options and events, so changing the set changes an app's look and nothing else.

| Set | Look | State |
| --- | --- | --- |
| [Drift](sets/drift) | Clean and neutral, one warm accent, shapes that stretch as they move | Complete, 1.3.1 |
| [Fold](sets/fold) | Folded paper: crisp sheets with a turned-up corner, and choices that turn over | Complete, 1.2.1 |
| [Etch](sets/etch) | Fine lines on a plain page, serif titles, one deep colour for what is chosen | Complete, 1.0.1 |
| [Inlay](sets/inlay) | A deep frame with a warm page let into it; what is chosen opens into the page | Complete, 1.1.0 |
| [Drape](sets/drape) | Soft fog-blue layers that lie over each other, with a light piece that glides to what is chosen | Complete, 1.0.1 |
| [Fan](sets/fan) | A hand fan: blades and curved bands instead of boxes, one deep colour, and a blade that swings to what is chosen | Complete, 1.0.1 |

![Fold in light and dark: a practice app, charts, a sheet and the basics](gallery/fold.png)

![Etch in light and dark: the basics, a date picker, lists and charts](gallery/etch.png)

![Inlay in light and dark: the basics, a date picker, a list with its actions, and charts](gallery/inlay.png)

![Drape in light and dark: the basics, a date picker, a list with its actions, and charts](gallery/drape.png)

![Fan in light and dark: the basics, a date picker, a list with its actions, and charts](gallery/fan.png)

Every set can be recoloured: it comes with 9 palettes, and `spec/colour.mjs` makes one from any colour, light and dark, with text that stays readable.

## Where things are

```
spec/      what every set has to follow: rules, the list of 36, usage notes, shared code
sets/      one folder per design; a new set adds a folder here and nothing else
gallery/   example screens to try a set on a phone, and the website made from them
publish/   sends the finished sets to the storage Banava reads
tests/     the same checks for every set
docs/      how to add a set, and how to plug the sets into Banava
.github/   publishes the website and uploads the sets on every merge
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

[docs/banava.md](docs/banava.md) says what to change in Banava, in what order, and how to test it. Banava needs two kinds of file from here: each set's `pack.json`, which is the whole set in one file, and `spec/agent.json`, which is what the AI model reads. The check makes both, so nobody edits them, and the upload below sends them to storage, where Banava reads them.

## Try it

`gallery/scenes/everything.html` shows all 36, live. `practice.html` is a small example app. Make either one file for a phone:

```
node gallery/bundle.mjs gallery/scenes/everything.html out.html
```

### The gallery website

`gallery/site.mjs` makes a small website: a first page with a live preview of every set, and a page per set with all 36 components and a strip on top to change sets and colours. **Colours** opens a second strip along the bottom, with the set's palettes in a row and a pencil for a colour of your own. The page changes at once, and all of it stays in view, also with a sheet or a menu open. The tab, the light or dark choice, the open strip and your own colour stay when you change sets. It reads `sets/`, so a new set appears by itself once its `set.json` says `"complete"`.

```
node gallery/site.mjs out-folder
```

`.github/workflows/gallery.yml` runs the check, makes the website and publishes it on GitHub Pages after every merge to `main`. On a pull request it only checks that the website can be made. It needs one setting, once: **Settings > Pages > Source: GitHub Actions**. Whatever the repo's own visibility, the published website is open to anyone with its address.

## Send the sets to Banava

After every merge to `main`, the workflow uploads each complete set to Firebase Storage; [docs/banava.md](docs/banava.md) has the details. Banava never reads this repo. A version that was uploaded never changes, so every change to a released set needs a new version.

If GitHub Actions is off, upload from a computer with Node 22 or newer, Chrome and the Google Cloud CLI, on an up-to-date `main`. In bash:

```
node tests/check.mjs && node publish/build.mjs publish/out
STYLES_TOKEN="$(gcloud auth print-access-token)" node publish/upload.mjs publish/out
```

In PowerShell:

```
node tests/check.mjs
node publish/build.mjs publish/out
$env:STYLES_TOKEN = gcloud auth print-access-token
node publish/upload.mjs publish/out
Remove-Item Env:STYLES_TOKEN
```

## Check it

```
node tests/check.mjs            # rules, without a browser
node tests/check.mjs --stamp    # after a change to shared code: copies it in, updates sizes, hashes, packs and spec/agent.json
node tests/upload.mjs           # the uploader, against a fake storage server
```

`tests/behaviour.js` taps through that page in a browser. Its first lines say how to run it.
