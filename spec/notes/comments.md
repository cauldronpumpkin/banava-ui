# ui-comments
Comments with replies, hearts and times.

```html
<ui-comments id="talk" label="Comments">
  <div data-id="1" data-name="Mara Lund" data-time="2027-05-03T09:12" data-likes="4"><p>It set well with oat milk.</p></div>
  <div data-id="2" data-to="1" data-name="Theo" data-time="2027-05-03T10:00" data-liked data-likes="1"><p>Same amount?</p></div>
</ui-comments>
```
- One element per comment, with the text inside. `data-id`, `data-name`, `data-time`; `data-to`: the comment it answers, right after that one; `data-likes`, and `data-liked` when it is the person's own; `data-src`: a picture instead of initials
- `reply`: Reply was tapped; `e.detail.id` and `name`. Open your own box, such as `ui-message-box`, then `talk.add({ id, name, text, time, to })`
- `like`: `e.detail.id`, `e.detail.liked`. The count changed already; save it.
- `fixed`: only to read, without Reply and hearts
- `label`: read aloud

Times read as "3 hr. ago". For a conversation between a few people use `ui-chat`.
