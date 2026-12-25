# ui-photo-picker
Tiles to add pictures or files. The last tile is your own file input, which opens the phone's picker. It needs no permission.

```html
<ui-photo-picker id="shots" label="Photos of the receipt" max="6"><input id="shotFiles" type="file" accept="image/*" multiple></ui-photo-picker>
```
- `change`: files were added. `shots.files` is the list of all File objects now.
- `remove`: one was taken out; `e.detail.index`, and `.file` or the `.src` it was added with
- `shots.add({ src, name })`: shows one saved earlier; `shots.clear()` empties the tiles
- `shots.progress(file, 0.4)`: a bar on its tile while it is saved; `1` takes the bar away
- `max`: the most it takes, then the last tile goes; `text`: other words on that tile; `label`, `hint`, `error` as on `ui-field`

Without `accept="image/*"` it takes any file and shows its name. The app saves the files itself: `host.files.writeBytes(path, await file.arrayBuffer())`, then `host.files.url(path)` to show them again. The input can't open the camera; use `host.camera.takePhoto()` on a button of its own and pass its `url` to `shots.add`. To look at pictures use `ui-photos`.
