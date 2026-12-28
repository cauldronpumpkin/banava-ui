# ui-action-bar
The one step that finishes a screen, when it has a price, a time or a place: book, order, send, start. For any other button use `ui-button`.

```html
<ui-action-bar id="book" label="Book for 5:00 PM" note="One hour, $18" after="Booked, Tuesday at 5"></ui-action-bar>
<script>
  book.addEventListener("click", async () => {
    book.loading = true;
    await save();
    book.loading = false;
    book.done = true;
  });
</script>
```
- `label`: what it does, `note`: what it costs or means. Both also properties: change them when a day or time is picked.
- `done`: it is finished: the circle fills the bar and shows a tick with the words of `after`. Take it off to start again.
- `loading`, `disabled`: it does nothing meanwhile
- `icon`: instead of the arrow

One on a screen, across the page's width, as the last thing or above the days it is about. For something that must not happen by mistake use `ui-slide-confirm`.
