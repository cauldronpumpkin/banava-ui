# ui-cover
A picture at the top of a screen: a place, a person, a dish, a trip. Its corners are cut out for Back, for one or two round buttons and for the title, so nothing lies on the picture and all of it can be read.

```html
<ui-cover id="room" label="Room two" note="quiet, first floor" back>
  <img src="room.jpg" alt="A room with a tall window">
  <ui-icon-button id="keep" icon="heart" label="Keep"></ui-icon-button>
</ui-cover>
```
- `label`: the title, one to three words. `note`: a second line in grey, up to about 20 letters. Both also properties.
- `back`: shows Back; listen for the `back` event: `room.addEventListener("back", () => screens.back())`
- Your own `<img>`, directly inside. Another `src` shows at once.
- At most two `ui-icon-button`
- `--ui-cover-height`: how tall it is, 400px unless you say; at least 260px

It takes the place of `ui-header` on such a screen, inside the page's side padding. It has no bar of its own, so give that screen `padding-top: calc(var(--safe-top, 0px) + 8px)`. Facts, days and the `ui-action-bar` come under it.
