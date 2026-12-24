# ui-search
A search box with a clear button. Your own input stays yours.

```html
<ui-search label="Search recipes"><input id="find" type="search"></ui-search>
```
- `find.addEventListener("input", () => show(find.value))`. Clearing sends `input` too.
- `label`: the words shown while it is empty

Filter while the person types. When nothing matches, show `ui-empty`.
