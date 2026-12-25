# ui-editor
Text with bold, italic, a heading, a list and a checklist, for notes, a journal or recipes. For plain text use `ui-field` with a `<textarea>`.

```html
<ui-editor id="note" label="Note" placeholder="Write something"><div contenteditable="true"></div></ui-editor>
```
- `note.value`: the text as clean HTML (`p h3 ul li strong em` only), to save and to set again. Set it by code with `note.value = saved`, not with `innerHTML`.
- `note.text`: only the words, for a preview or a search
- `input` from your own `<div>`, on every change, also when a thing in a checklist is ticked: `note.addEventListener("input", () => save(note.value))`
- `tools="bold list undo"`: only these buttons, in this order. All: `bold italic heading list check undo`
- `note.do("heading")`: what a button does
- `lines`: how many lines there is room for at the start, normally 5; it grows with the text. `hint`: a line under it

To show saved text without editing, put `note.value` into an element of your own. The value is clean, so it may go into `innerHTML`. Pasted text comes in as words only. Test: `t.type('#note [contenteditable]', 'Milk')`, then `t.tap('#note [data-do="check"]')`.
