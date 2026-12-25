# ui-message-box
A box to write a message in. It grows with the text, and Send wakes up once there is some.

```html
<ui-message-box id="write" label="Message to Ana" attach mic fixed><textarea id="words"></textarea></ui-message-box>
```
- `send`: `write.addEventListener("send", (e) => talk.add({ from: "me", text: e.detail.text }))`. The box is empty again by then.
- `attach`, `mic`: show those buttons. Each sends an event of its name when tapped; the app does the rest, such as a file input or `host.speech` (needs `microphone`). The microphone stands there while the box is empty.
- `busy`: an answer is on its way, so Send becomes Stop and sends `stop`; also a property
- `fixed`: stays at the bottom of the page, clear of the phone's bar. Put it last in the page, after `ui-chat`.
- `disabled`; `label`: the grey words in the empty box

Enter starts a new line, as on any phone. For a form with a few boxes use `ui-field`. Test taps: `t.tap('#write [data-ui="send"]')`.
