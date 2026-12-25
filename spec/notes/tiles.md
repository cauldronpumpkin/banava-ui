# ui-tiles
Large choices side by side: a plan, a room, a kind of sport. For a plain list of choices use `ui-radio`.

```html
<ui-tiles id="place" label="Where?" value="home"><button value="home" data-icon="home" data-note="4 devices">Home</button><button value="cabin" data-icon="tag">Cabin</button></ui-tiles>
<ui-tiles id="likes" multiple columns="3"><button value="soup"><img src="soup.jpg" alt="">Soup</button><button value="bread"><img src="bread.jpg" alt="">Bread</button></ui-tiles>
```
- `value`: the chosen one. With `multiple` several can be chosen: `likes.values` is a list, to read and to set, and `value` the same with commas.
- `change` event with `e.detail.value` and `.values`
- `columns`: 1 to 4, normally 2
- `data-icon`: one of the kit's names; or an `<img>` first in the button. `data-note`: a second line. `disabled` on a button.

Keep names to one or two words, and all tiles of one kind: icons, pictures or neither. Test: `t.tap('#place [value="cabin"]')`.
