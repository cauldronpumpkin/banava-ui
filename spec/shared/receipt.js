  // Lines with prices, the tax and the total, worked out from the app's own lines.
  const receiptStyle = `
ui-receipt{position:relative;display:grid;padding:20px 20px 26px;box-sizing:border-box;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.35 var(--ui-font);font-variant-numeric:tabular-nums;background:var(--ui-surface);border-radius:${look.round} ${look.round} 0 0;-webkit-mask:linear-gradient(#000 0 0) 0 0/100% calc(100% - 7px) no-repeat,radial-gradient(circle at 50% 0,#000 6.5px,#0000 7px) 50% 100%/14px 7px repeat-x;mask:linear-gradient(#000 0 0) 0 0/100% calc(100% - 7px) no-repeat,radial-gradient(circle at 50% 0,#000 6.5px,#0000 7px) 50% 100%/14px 7px repeat-x}
ui-receipt>[data-ui="head"]{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding-bottom:12px}
ui-receipt [data-ui="head"]>b{${look.title(23)}}
ui-receipt [data-ui="head"]>span{color:${look.quiet};text-align:end}
ui-receipt>:not([data-ui]){position:relative;padding:9px 96px 9px 34px;border-top:1px solid ${look.line}}
ui-receipt>:not([data-ui])::before{content:attr(data-shown);position:absolute;left:0;color:${look.quiet}}
ui-receipt>:not([data-ui])::after{content:attr(data-sum);position:absolute;right:0;top:9px}
ui-receipt>[data-ui="sums"]{display:grid;gap:7px;padding-top:14px;border-top:1px solid ${look.edge}}
ui-receipt [data-ui="sums"]>div{display:flex;justify-content:space-between;color:${look.quiet}}
ui-receipt [data-ui="sums"]>:last-child{align-items:baseline;margin-top:4px;color:var(--ui-ink)}
ui-receipt [data-ui="sums"]>:last-child>:last-child{${look.figure(34)}}
ui-receipt>[data-ui="share"]{${HIT};display:flex;align-items:center;justify-content:center;gap:10px;height:52px;margin-top:18px}
${look.knob('ui-receipt>[data-ui="share"]')}
ui-receipt>[data-ui="share"]{border-radius:${look.round};background:${look.slot};box-shadow:none}
ui-receipt>[data-ui="share"]::before{content:"";width:21px;height:21px;${SIGN}}
ui-receipt>[data-ui="share"][hidden]{display:none}`;

  class SharedReceipt extends UI {
    static observedAttributes = ["label", "note", "currency", "tax", "tip", "share", "included"];
    build() {
      this.setAttribute("role", "group");
      this.head = h("div", "head", {}, h("b"), h("span")); this.sums = h("div", "sums"); this.send = h("button", "share", { icon: "share" }, "Share");
      this.prepend(this.head); this.append(this.sums, this.send);
      this.send.addEventListener("click", () => this.tell("share", { text: this.text, total: this.total }));
      watch(this);
    }
    money(v) { try { return new Intl.NumberFormat(undefined, { style: "currency", currency: this.currency || "EUR" }).format(v); } catch { return v.toFixed(2); } }
    get lines() { return own(this).map((el) => ({ el, name: el.textContent.trim(), count: +(el.dataset.count || 1), price: +(el.dataset.price || 0) })); }
    get figures() { const cent = (v) => Math.round(v * 100) / 100, net = cent(this.lines.reduce((s, l) => s + l.count * l.price, 0)), rate = this.num("tax", 0), tax = cent(this.included ? net - net / (1 + rate / 100) : net * rate / 100), tip = cent(this.num("tip", 0)); return { net, rate, tax, tip, total: cent(net + (this.included ? 0 : tax) + tip) }; }
    get total() { return this.figures.total; }
    /** The whole receipt as plain text, to send. */
    get text() { const { net, rate, tax, tip, total } = this.figures; return [this.label, this.note, ...this.lines.map((l) => `${l.count} × ${l.name}: ${this.money(l.count * l.price)}`), ...(rate && !this.included ? [`Subtotal: ${this.money(net)}`] : []), ...(rate ? [`Tax ${rate} %: ${this.money(tax)}${this.included ? " (included)" : ""}`] : []), ...(tip ? [`Tip: ${this.money(tip)}`] : []), `Total: ${this.money(total)}`].filter(Boolean).join("\n"); }
    draw() {
      const { net, rate, tax, tip, total } = this.figures, row = (a, b) => h("div", "", {}, h("span", "", {}, a), h("span", "", {}, b));
      this.head.firstChild.textContent = this.label || "Receipt"; this.head.lastChild.textContent = this.note; this.setAttribute("aria-label", this.label || "Receipt");
      this.lines.forEach(({ el, count, price }) => { el.setAttribute("data-shown", count); el.setAttribute("data-sum", this.money(count * price)); });
      const last = this.sums.lastChild?.lastChild, was = last?.textContent;
      this.sums.replaceChildren(...(rate && !this.included || tip ? [row("Subtotal", this.money(net))] : []), ...(rate ? [row(`${this.included ? "Includes tax" : "Tax"}, ${rate} %`, this.money(tax))] : []), ...(tip ? [row("Tip", this.money(tip))] : []), row("Total", was || this.money(total)));
      roll(this.sums.lastChild.lastChild, this.money(total));
      this.send.hidden = !this.share;
    }
  }
  reflect(SharedReceipt, ["label", "note", "currency", "tax", "tip"], ["share", "included"]);
