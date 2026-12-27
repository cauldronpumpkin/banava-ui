# ui-qr
Text or an address as a QR code, for another phone to read.

```html
<ui-qr value="https://example.com/join/4071" note="Garden club"></ui-qr>
```
- `value`: what it holds, up to 666 bytes; short is quicker to read. An address with `https://` opens; Wi-Fi is `WIFI:T:WPA;S:Name;P:password;;`
- `note`: a line under it; `label`: read aloud
- `ready`: it was drawn; `e.detail.fits` is false when the text is too long

It is always dark on white, or many phones can't read it. Its width is `--ui-qr-size`; under 200px is hard to read. Works without internet. To read a code use `host.camera`'s scanner; for a ticket with its facts use `ui-ticket`.
