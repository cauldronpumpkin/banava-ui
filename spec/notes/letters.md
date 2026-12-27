# ui-letters
An A to Z edge beside a long list of names. Slide a finger along it and the list jumps there.

```html
<ui-letters id="people" label="People" style="--ui-letters-height: 70vh"><div>
  <ui-row label="Ana Reis"></ui-row><ui-row label="Bo Lind"></ui-row>
</div></ui-letters>
```
- One element inside, whose children are the rows: `ui-row`, or your own
- It sorts them by name and puts a letter before each group. A row's name is its `label`, or its text; `data-letter="Lind"` sorts it under other words.
- Add and remove rows as usual
- `label`: read aloud

It scrolls by itself, so give it the height you have with `--ui-letters-height`. Worth it from about 40 names. Under that a plain list with `ui-search` is quicker; for thousands use `ui-long-list`.
