# How Banava uses the components

For a coding agent, or a person, who has not seen the two repos together. It says how a style from here reaches an app that Banava builds, in what order to release one, what has to stay as it is, and which small changes in Banava are still open. Checked against Banava's `main` at `9bf2d89` (Dec 25, 2026), and what is said of extra components at `0e72552` (Dec 27, 2026).

Banava has this built in: pull requests 69, 72, 73, 74 and 75. Its own notes are decision 0077 and the "App styles" line in its `docs/ARCHITECTURE.md`. **Change nothing in Banava from here**; its owner asked for that, and does those changes on their own.

## The way of a style

1. A merge to `main` here puts every new set version on the website, in `styles/`.
2. The owner publishes a version on Banava's admin page, `/admin` > Styles. That saves its entry, with the hash of every file, in Firestore `config/styles`.
3. Phones read only that list. They download each file once, refuse one with another hash, and keep it.
4. Somebody starts a new app and picks a style and its colours, on the style's own page.
5. The first message to the model has the list of components. The model calls `ui_components` with the names it wants; Banava writes their code into the app as `kit/ui.js` and answers with the rules and the notes for those names.
6. The model writes the page with tags such as `<ui-sheet>`. It never reads, sends or changes the kit.

The rule behind it, in the owner's words: components "are not to be used as reference and then replicated by banava agent. as much copy and paste or plugging in we can do, the better."

What the model is told with the list is Banava's text, not ours (`UiKit.listing`, since pull request 75). In short: plan the app first, as if there were no list; use a component wherever one fits the plan, as it is and never rebuilt; where none fits, build that part in the app's own files with the look's colours and corners; and never drop or shrink a feature because the list lacks it. Asking for a name that doesn't exist gets the answer to build it. `spec/start.md` and the notes must not say otherwise.

## The files

Banava reads `https://cauldronpumpkin.github.io/banava-ui/styles/`. `.github/workflows/gallery.yml` runs `publish/build.mjs` after every merge, which adds the new version of every complete set. The `styles` branch keeps every version, so the one an app was built with stays available.

| In `styles/` | What it is |
| --- | --- |
| `<set>-<version>.json` | The pack: shared code once, each component's own code, the theme, 9 palettes |
| `<set>-<version>-page.txt` | The page to try the style on: the gallery with all components, and `window.look.pick` for its colours |
| `<set>-<version>-light.webp`, `-dark.webp` | Its pictures |
| `guide-<version>.json` | The list, the rules and a note for each component: `spec/agent.json` for sets with the 54, and a version of its own for a set with more |
| `catalog.json` | Every version released so far |

```json
{
  "format": 1,
  "guides": [ { "version": "1.4.0", "file": FILE }, { "version": "1.3.0", "file": FILE } ],
  "styles": [ {
    "name": "etch", "title": "Etch", "look": "...", "version": "1.1.0",
    "guide": "1.3.0",
    "palettes": [ { "name": "Wine", "primary": "#7a2540", "accent": "#7a2540" } ],
    "pack": FILE, "page": FILE, "picture": FILE, "pictureDark": FILE
  } ],
  "retired": [ "drift", "drape", "deck", "fan", "fold", "inlay" ]
}
```

`FILE` is `{ "path": "etch-1.1.0.json", "sha256": "<hex>", "bytes": 123 }`, where `path` is the name inside `styles/`. `guide` is the guide version made together with that style. Entries are added and never change. Styles are in name order, and within a set the newest version comes first.

A kit is made by joining text, with nothing to parse:

```
first line    /* Banava UI kit: etch 1.1.0: header button card */
+ pack.open
+ the code of each pack.parts entry that any chosen component lists in its uses, in pack order
+ the code of each chosen component, in pack order
+ pack.close
```

The same pack and names always give the same bytes, whatever order they were asked in. That is how Banava tells its own file from a changed one: it reads the first line, makes the kit again and compares. `kit` in `spec/pack.mjs` does the same in JavaScript.

## Releasing a change

**A set gets a new version for every change, and the guide gets one whenever the list, a note or `spec/start.md` changes.** The check on a pull request says when one is missing. Each style is published with its own guide, so an app built with an older version keeps the list and notes that fit it. All guides share one row of numbers, so a set takes a number that no other set has, also none in an open pull request; `tests/check.mjs` stops two sets with the same number and other text. Bead 2.1.0 names guide 1.8.0.

**A set may have components that others lack.** Bead 1.1.0 has 88, the others 54, and its entry names guide 1.4.0 while theirs name 1.3.0. The model of a Bead app reads of all 88. In an app of another style it never reads of the 34, and if it asks for one all the same, `ui_components` answers that there is none by that name and to build it.

Cove 1.0.0 has 90, those 88 and `cover` and `action-bar`, and names guide 1.5.0. Bead 2.0.0 has the same 90 and names guide 1.6.0, which ends with `sets/bead/guide.md`. Etch 2.0.0 has them too and names guide 1.7.0, with `sets/etch/guide.md`. The rules in that guide end with `sets/cove/guide.md`, a page on how a Cove screen is put together. `ui_components` hands it over with the rules, so nothing in Banava has to change for it.

**A change that adds a component needs this order:**

1. Banava's hosting has the admin page from pull request 74, and the owner's phone has an app version with it. Before that, every phone reads one guide for all styles, the oldest one, and the model never hears of the new components.
2. Merge here. The website has the new versions a few minutes later.
3. Publish the new version of every set on `/admin` > Styles. An app version from before pull request 74 goes by the oldest guide among them, so do all sets at once.
4. Build an app on a phone and look at it.

Apps that exist keep the version they were built with. Nothing moves them to a newer one.

**A set that is taken out** stands in `publish/retired.json`. Its entries and files stay in the catalog, because apps built with it need its pack, and the admin page looks every version up there. The admin page leaves a retired set out of its list once it is unpublished; while it is published it still shows, so it can be unpublished. Drift is one, since Dec 25, 2026, and so are Fan, Drape and Deck, since Dec 28, and Fold and Inlay, since Jan 1, 2027.

## What has to stay as it is

Banava checks these, and refuses a style or a kit that breaks one:

- `format` is 1 in the pack, the guide and the catalog.
- Every file is at most 2,000,000 bytes. The largest pack is 0.7 MB now, the largest try-out page 0.8 MB, both of Bead and Cove.
- File names: `[a-z0-9][a-z0-9.-]{0,80}`. Set names: small letters, digits and dashes. Component names: small letters and dashes.
- A palette's two colours are six-digit hex.
- The text checks Banava runs on every app also run on the kit, in its own tests with all components of every set. So no component may use `fetch`, `XMLHttpRequest`, `WebSocket`, `localStorage` or other storage, `window.open`, an address to load something from, `alert`, `confirm` or `prompt`, or call `host` itself. A component tells the app what happened, and the app calls `host`; the note says which part of `host` that is.
- `drift-1.3.0.json` and `fold-1.2.0.json` stay on the website: Banava's `UiKitTest` reads them.
- The try-out page runs in a WebView without network, files or `host`. It must work with only what is in it.

What components meet inside an app, so nobody has to look it up again:

- `<input type="file">` opens the phone's picker, with `accept` and `multiple`. `capture` does nothing, so a photo comes from `host.camera.takePhoto()`.
- `getUserMedia` for sound works once the app declares `microphone`; `ui-recorder` needs it, and its note says so. Sound from `data:`, `blob:` and the app's own files plays.
- Pictures may come from the app's own files, `data:` and `blob:` addresses.
- Android draws its clock and gesture line over an app that has `viewport-fit=cover`, dark in light mode and light in dark mode. Every set keeps the page's colour behind them. They follow the phone, not the app: an app with its own light and dark switch has to call `host.screen.setStatusBar`, and `spec/start.md` tells the model so.

## Open in Banava

Small, and nothing depends on them. Each needs the owner's yes first.

- **Two names for the contents list.** `KIT_CONTROLS` in `agent/contents/ContentsParsers.kt` has the extra components of Bead but not `action-bar` and `cover`, which Cove has, and Bead and Etch from 2.0.0. It matters only for an app too large to send whole. Its test reads the published packs, so add them once Cove is published.
- **The tap test.** It taps a sheet's Close button before what is inside. Every Close and Back here carries `data-ui-exit`; sorting those last lets the test reach the form.

## Keep the repo public

On GitHub Free, a repo's website goes offline when the repo becomes private, and then no phone can download a style.

A pack is code that runs in people's apps, so read a contributor's code before merging it. Never load a pack from an address that an app or a message gives.
