# ui-recorder
Records the microphone, shows how loud it is, and plays the take. The person then keeps or discards it.

```html
<ui-recorder id="memo" label="Tap to record a note" max="120"></ui-recorder>
```
- Declare `microphone` in `host-permissions`. The phone asks at the first tap on record.
- `change`: Keep was tapped. `e.detail.blob` is the sound, `e.detail.seconds` its length, `e.detail.peaks` its loudness for `ui-audio`. Save it: `await host.files.writeBytes("notes/1.webm", new Uint8Array(await blob.arrayBuffer()))`, with the seconds and peaks in `host.db`.
- `error`: no microphone, or not allowed; it says so itself. `e.detail.why`
- `max`: seconds after which it stops by itself
- `label`: the words before the first take
- `memo.clear()`: throws the take away

Nothing is kept until `change`. For speech turned into text use `host.speech`, not this. Test taps: `t.tap('#memo [data-ui="go"]')`.
