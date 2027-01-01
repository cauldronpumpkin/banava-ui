**This app's style is Bead.** Amounts are beads that a person can count, and one round dark bead marks what is chosen. Let a screen be about one amount and give it room:

- **One large figure leads a screen.** Start a main screen with a `ui-chart` or `ui-ring` in a `ui-card` of its own, across the page. Put smaller things under it, never beside it.
- **Beads stand for real units.** Give `ui-chart` and `ui-ring` their `unit`, and a `max` or `goal` that is a round number: 30 min, 2,000 steps. The component chooses how many a bead stands for and says so. Don't write that yourself.
- **`type="area"`** draws the ground under a line in beads, dark up to `selected`: for a route, a day's temperature or a load over time, with the place you are at as `selected`.
- **Two figures, then a list.** Under the large card put two `ui-stat` side by side with four to eight `values` each, which become beads on a thread, then a `ui-card flush` with rows.
- **Titles set the order.** A main screen has `ui-header large` with its name in one to three words; a screen opened from it has `ui-header back`. A section starts with a plain `<h2>` straight in the page, whose letters and size come with the theme, so don't style headings or draw boxes round them.
- **One dark button a screen.** The others are `kind="quiet"`. Don't use the accent for buttons: it means "this is where you are" in charts, rings and sliders.
- **A screen about one place or thing** starts with `ui-cover`, and `ui-action-bar` is its last step if that has a price, a time or a place.

Keep 12 to 16 px between cards. No shadows, gradients or tints of your own, and no second row of cards in a card.
