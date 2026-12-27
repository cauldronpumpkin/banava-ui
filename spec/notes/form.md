# ui-form
Goes round your own `<form>`. When it is sent, it checks every field, writes what is wrong at each, and leads to the first.

```html
<ui-form id="booking" count label="Booking"><form>
  <ui-field label="Name"><input name="name" required></ui-field>
  <ui-field label="Email"><input name="mail" type="email" required></ui-field>
  <ui-button type="submit" wide>Send</ui-button>
</form></ui-form>
```
- Say what each field needs with ordinary attributes: `required`, `type`, `min`, `max`, `minlength`, `pattern`. Give each a `name`.
- `send`: everything is right; `e.detail.values` has them by name. The page doesn't reload.
- `missing`: something isn't; `e.detail.fields`. The list on top shows it already, and a tap there goes to the field.
- `data-error="Use your work address"` on an input: your own words for it
- A check of your own: `input.setCustomValidity("That name is taken")`, and `""` when it is right
- `count`: a line for how many of the required ones are filled
- `booking.check()`: checks without sending; `label`: read aloud

Works with `ui-field`, `ui-select`, `ui-date`, `ui-suggest`, and with plain inputs. For more than about eight fields make steps with `ui-steps`.
