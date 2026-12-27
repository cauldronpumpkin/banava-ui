# ui-receipt
Lines with prices, tax, tip and the total, added up for you.

```html
<ui-receipt id="bill" label="Corner cafe" note="27 Dec, 10:12" currency="EUR" tax="10" included share>
  <span data-price="3.20" data-count="2">Flat white</span><span data-price="6.50">Mushroom toast</span>
</ui-receipt>
```
- One `<span data-price>` per line, with `data-count` for more than one. Change, add or remove them, and the sums follow.
- `currency`: `EUR`, `USD` …; written the way the phone does
- `tax`: percent. With `included` the prices hold it already; otherwise it comes on top.
- `tip`: an amount
- `share`: a button that sends the event `share`; `e.detail.text` is the whole receipt as text, for `host.share.send({ text })` (needs `share.send`)
- `bill.total`: the sum as a number
- `label`: the shop or the occasion; `note`: the date

For an overview of many costs use `ui-table`.
