# ui-poll
A question to vote on. After the vote every answer fills up to its share.

```html
<ui-poll id="where" label="Where shall we meet?">
  <button value="park" data-votes="7">In the park</button>
  <button value="cafe" data-votes="4">Garden cafe</button>
</ui-poll>
```
- One `<button value data-votes>` per answer, two to six
- `change`: a vote; `e.detail.value`, empty when it was taken back. The count changed already; save it.
- `value`: the person's vote, also a property. Until there is one, only the answers show.
- `closed`: no more votes, only the result
- `label`: the question

When others vote, change `data-votes` and it moves. Votes from other people need a Cloud app. For a question of a form use `ui-radio`. Test taps: `t.tap('#where [value="park"]')`.
