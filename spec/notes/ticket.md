# ui-ticket
A ticket or a pass: what it is for, its facts, and under the tear line a code to scan.

```html
<ui-ticket label="Night train to Vienna" note="Sleeper, one way" code="NX-4471-0928">
  <span data-name="Leaves">Fri, 21:40</span><span data-name="Coach">23</span>
</ui-ticket>
```
- `label`: what it is for; `note`: a line under it
- One `<span data-name>` per fact, two to six, the most needed first
- `code`: what the QR code holds; a short one also stands beside it. Without it there is no lower part.
- `hint`: words beside the code, normally "Show this at the door"
- `used`: greyed, and says so

The code stays dark on white at night, so that it can be scanned. Keep one to a screen when it is shown at a door. Several lie well in a `ui-carousel`.
