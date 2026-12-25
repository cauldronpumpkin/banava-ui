# ui-chat
A conversation. Each message is your own element with who sent it; the component adds bubbles, days, names and times.

```html
<ui-chat id="talk" label="Garden group">
  <p data-from="ana" data-name="Ana" data-time="2027-05-05T09:12">Did you water the beans?</p>
  <p data-from="me" data-time="2027-05-05T09:14" data-state="read">Yes, this morning</p>
</ui-chat>
```
- `data-from`: `me` for the person's own, anything else for the others. `data-name`: a name to show; `data-time`: local time
- `data-state` on their own: `sending`, `sent`, `read` or `failed`. `failed` shows Try again: `talk.addEventListener("retry", (e) => send(e.detail.message))`
- `talk.add({ from: "me", text, time: new Date().toISOString(), state: "sending" })` appends one, scrolls to it and returns its element. Change its state with `el.dataset.state = "sent"`.
- `typing="Ana"`: waiting dots with that name; from code `talk.typing = "Ana"`, and `""` ends it
- `talk.end()`: scrolls to the newest; `label`: read aloud

A message can hold pictures or any HTML; put text from people or an AI in with `textContent`. Pair it with `ui-message-box`.
