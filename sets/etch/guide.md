**This app's style is Etch.** One line runs down the screen. Components that stand under each other join it by themselves: it becomes the chart, the slider and the edge of a list, and it ends in the main button. Nothing has to be drawn or set for that; put the pieces under each other and leave the line alone.

- **Put pieces straight under each other.** Charts, `ui-stat`, `ui-segments`, `ui-week`, `ui-slider`, `ui-progress`, fields and cards share the line when they are equally wide with 12 to 20 px between them (`display:grid;gap:12px`). Don't put each one into a card of its own, and don't add boxes, borders, rules, tints or shadows.
- **Start with what matters now.** One `ui-chart` or one `ui-ring` across the whole page (`style="width:100%"`) at the top of a main screen; then two `ui-stat` side by side; then a list in a `ui-card flush`.
- **End in the main button.** Put the one main `ui-button` right under the last piece: `wide`, or first in a row with a `kind="quiet"` one beside it. The line runs into it.
- **Large slab titles and figures.** Main screens use `ui-header large` with one or two words; the line goes round them. A longer title takes two lines at the top of the page. Figures are large by themselves; keep the words beside them short and plain.
- **Section titles are plain `<h2>`**, or `<h3>` for a smaller one. They have their font and size already; don't style them.
- **Words between pieces end the line.** A heading or a paragraph of the app's own starts a new stretch, so use few: a `label` on the component itself is better.
- **One colour.** It means chosen, so far, or go. Never paint headings, icons, rows or backgrounds with it.

A main button, a picture, a chat or a map needs no line, and a screen of text needs none either.
