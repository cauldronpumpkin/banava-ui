# ui-crop
Frames a picture: move it with a finger, zoom with two or the slider, turn it by quarters.

```html
<ui-crop id="face" round label="Your picture"><img src="photo.jpg" alt=""></ui-crop>
<ui-button id="use" wide>Use it</ui-button>
```
- The `<img>` is your own; set its `src` to frame another. From the phone: `host.camera.takePhoto()`, or a file from `ui-photo-picker` through `URL.createObjectURL(file)`
- `face.picture(800)`: what is in the frame, 800 pixels wide, as a JPEG `data:` address. `face.picture(800, "image/png")` keeps what is clear. Call it on your button.
- `ratio`: `1`, `4/3`, `16/9` …; `round`: a round frame for a face; the picture itself stays square
- `change`: it was moved, zoomed or turned
- `label`: read aloud

The picture has to come from the app, or the browser won't give it back. Put it on a screen of its own or in a full `ui-sheet`, with your button under it. Its height is `--ui-crop-height`.
