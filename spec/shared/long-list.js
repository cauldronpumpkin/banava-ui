  // Thousands of rows, of which only those in view exist. Asks for more before its end is reached.
  const longListStyle = `
ui-long-list{position:relative;display:block;height:var(--ui-list-height,420px);overflow:hidden auto;overscroll-behavior:contain;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);scrollbar-width:none;padding:0 16px}
${look.group("ui-long-list")}
ui-long-list>[data-ui="all"]{position:relative;overflow:clip}
ui-long-list [data-ui="one"]{position:absolute;left:0;right:0;top:0;display:grid;align-items:center;box-sizing:border-box;border-bottom:1px solid ${look.line}}
ui-long-list [data-ui="plain"]{display:flex;align-items:center;justify-content:space-between;gap:12px;min-width:0}
ui-long-list [data-ui="plain"]>span{min-width:0;display:grid;gap:2px}
ui-long-list [data-ui="plain"] small{color:${look.quiet};font-size:15px}
ui-long-list [data-ui="plain"]>b{font-weight:${look.plain};font-variant-numeric:tabular-nums}
ui-long-list>[data-ui="where"]{position:sticky;z-index:2;top:10px;display:block;width:max-content;height:0;margin-left:auto;pointer-events:none;opacity:0;transition:opacity .3s .5s}
ui-long-list[data-moving]>[data-ui="where"]{opacity:1;transition:opacity .15s}
ui-long-list>[data-ui="where"]>span{display:block;padding:9px 14px;border-radius:18px;background:${look.pick};color:${look.onPick};font-size:15px;font-variant-numeric:tabular-nums}
ui-long-list>[data-ui="end"]{display:flex;align-items:center;justify-content:center;gap:5px;height:64px;color:${look.quiet}}
ui-long-list>[data-ui="end"][hidden]{display:none}
ui-long-list [data-ui="end"]>i{width:8px;height:8px;border-radius:50%;background:currentColor;animation:ui-long-wait 1s calc(var(--_i)*.14s) infinite}
@keyframes ui-long-wait{0%,60%,100%{opacity:.3}30%{opacity:1}}
@media (prefers-reduced-motion:reduce){ui-long-list [data-ui="end"]>i{animation:none}}`;

  class SharedLongList extends UI {
    static observedAttributes = ["label", "size", "more"];
    build() {
      this.setAttribute("role", "list");
      this.tabIndex = 0;
      this.where = h("div", "where", { "aria-hidden": "true" }, h("span"));
      this.all = h("div", "all");
      this.end = h("div", "end", { role: "status", "aria-label": "Loading more", hidden: true }, ...[0, 1, 2].map((i) => { const dot = h("i"); dot.style.setProperty("--_i", i); return dot; }));
      this.append(this.where, this.all, this.end);
      this.rows = new Map();
      this._items ||= [];
      let still = 0;
      this.addEventListener("scroll", () => { this.show(); this.flag("data-moving", true); clearTimeout(still); still = setTimeout(() => this.flag("data-moving", false), 500); }, { passive: true });
      new ResizeObserver(() => this.show()).observe(this);
    }
    /** What the list shows. Set it again when it has grown: the place is kept. */
    get items() { return this._items || []; }
    set items(list) { this._items = list; this._asked = false; if (this._ready) this.draw(); }
    /** (item, index) => an element for one row. Without it, items are texts or { label, note, value }. */
    set row(make) { this._row = make; if (this._ready) { this.rows.forEach((el) => el.remove()); this.rows.clear(); this.show(); } }
    plain(item) { const it = typeof item === "object" ? item : { label: item }; return h("div", "plain", {}, h("span", "", {}, it.label, ...(it.note ? [h("small", "", {}, it.note)] : [])), ...(it.value != null ? [h("b", "", {}, String(it.value))] : [])); }
    go(at) { this.scrollTo({ top: at * this.num("size", 64), behavior: "instant" }); }
    show() {
      const size = this.num("size", 64), list = this.items, first = Math.max(0, Math.floor(this.scrollTop / size) - 4), last = Math.min(list.length, Math.ceil((this.scrollTop + this.clientHeight) / size) + 4);
      this.rows.forEach((el, i) => { if (i < first || i >= last || el._item !== list[i]) { el.remove(); this.rows.delete(i); } });
      for (let i = first; i < last; i++) if (!this.rows.has(i)) {
        const el = h("div", "one", { role: "listitem", "aria-setsize": list.length, "aria-posinset": i + 1 }, (this._row || this.plain)(list[i], i));
        el._item = list[i];
        el.style.height = `${size}px`; el.style.transform = `translateY(${i * size}px)`;
        this.rows.set(i, el); this.all.append(el);
      }
      this.where.firstChild.textContent = `${Math.min(list.length, Math.floor((this.scrollTop + this.clientHeight / 2) / size) + 1).toLocaleString()} of ${list.length.toLocaleString()}`;
      if (this.more && !this._asked && last >= list.length - 6 && this.clientHeight) { this._asked = true; this.tell("more", { count: list.length }); }
    }
    draw() {
      this.setAttribute("aria-label", this.label || "List");
      this.all.style.height = `${this.items.length * this.num("size", 64)}px`;
      this.end.hidden = !this.more;
      this.show();
    }
  }
  reflect(SharedLongList, ["label", "size"], ["more"]);
