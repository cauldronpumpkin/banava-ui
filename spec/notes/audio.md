# ui-audio
A player for sound: the place in it, 15 seconds back or on, and the speed.

```html
<ui-audio id="talk" label="Rain on the roof" note="Field notes, part 3"><audio src="rain.m4a"></audio></ui-audio>
```
- The `<audio>` is your own, with `src` from the app's files (`host.files.url(path)`), a `data:` or a `blob:` address. Use it as usual: `talk.audio.play()`
- `peaks`: loudness as numbers with commas (`"12,40,88,…"`, about 48), drawn as bars; `ui-recorder` gives them. Without it there is a line.
- `mini`: a slim bar with only play, title and time, to keep at the bottom while the app is used
- `seconds`: the length, when the file doesn't say it, as with a fresh recording
- `done`: played to the end. For the rest listen to the `<audio>` itself.
- `label`, `note`: title and second line

Give a list one `<ui-audio>` for what plays, and rows with a play icon that change its `src`. Test taps: `t.tap('#talk [data-ui="go"]')`.
