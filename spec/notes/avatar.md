# ui-avatar
A person or thing as a picture or initials.

```html
<ui-avatar label="Maya Chen" src="maya.jpg" size="56" status="online"></ui-avatar>
```
- `label`: the name; gives the initials and what screen readers say
- `src`: a picture; if it fails, the initials stay
- `size`: in pixels, 44 if left out
- `status`: `online`, `busy` or `away`

Several next to each other overlap as a stack. Put them in a `display:flex` element.
