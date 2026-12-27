  // One to three columns that spin. Each is the app's own <select>, so its value and its events stay ordinary.
  const wheelStyle = `
ui-wheel{position:relative;display:block;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);font-variant-numeric:tabular-nums;${STILL}}
ui-wheel>select{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
ui-wheel>[data-ui="label"]{margin:0 3px 8px}
ui-wheel>[data-ui="label"]:empty{display:none}
ui-wheel>[data-ui="box"]{position:relative;display:flex;justify-content:center;gap:4px;height:220px;padding:0 10px;overflow:hidden}
${look.group('ui-wheel>[data-ui="box"]')}
ui-wheel [data-ui="mark"]{position:absolute;left:10px;right:10px;top:88px;height:44px;border-radius:${look.small};background:${look.pick}}
ui-wheel [data-ui="column"]{all:unset;position:relative;flex:1;min-width:0;height:220px;box-sizing:border-box;overflow:hidden auto;scroll-snap-type:y mandatory;overscroll-behavior:contain;scrollbar-width:none;padding:88px 0;text-align:center;-webkit-mask:linear-gradient(transparent,#000 34%,#000 66%,transparent);mask:linear-gradient(transparent,#000 34%,#000 66%,transparent)}
ui-wheel [data-ui="column"]:focus-visible{${look.focus};outline-offset:-4px;border-radius:${look.small}}
ui-wheel [data-ui="column"]>span{display:block;height:44px;line-height:44px;font-size:20px;scroll-snap-align:center;cursor:pointer;white-space:nowrap;transition:color .12s}
ui-wheel [data-ui="column"]>[data-on]{color:${look.onPick}}
@media (prefers-reduced-motion:reduce){ui-wheel *{transition:none!important}}`;

  class SharedWheel extends UI {
    static needs = "select";
    static observedAttributes = ["label"];
    get selects() { return own(this).filter((el) => el.localName === "select"); }
    get value() { return this.selects.map((s) => s.value).join(" "); }
    build() {
      this.setAttribute("role", "group");
      this.labelText = h("div", "label");
      this.box = h("div", "box");
      this.append(this.labelText, this.box);
      watch(this);
    }
    mended() { this._made = ""; }
    column(select) {
      const el = h("div", "column", { role: "spinbutton", tabindex: 0, "aria-label": select.getAttribute("aria-label") || select.name || "Choice" }, ...[...select.options].map((o) => h("span", "", {}, o.textContent)));
      let still = 0, mine = 0;
      const light = () => { const at = clamp(Math.round(el.scrollTop / 44), 0, el.children.length - 1); if (at !== el._at) { el.children[el._at]?.removeAttribute("data-on"); el.children[at]?.toggleAttribute("data-on", true); el._at = at; el.setAttribute("aria-valuetext", el.children[at]?.textContent || ""); } return at; };
      const rest = () => { const at = light(); if (select.selectedIndex === at) return; mine = 1; select.selectedIndex = at; select.dispatchEvent(new Event("input", { bubbles: true })); select.dispatchEvent(new Event("change", { bubbles: true })); mine = 0; };
      el.addEventListener("scroll", () => { light(); clearTimeout(still); still = setTimeout(rest, 130); }, { passive: true });
      el.go = (at, soft) => { el.scrollTo({ top: at * 44, behavior: soft && !calm.matches ? "smooth" : "instant" }); if (!soft) light(); };
      el.addEventListener("click", (e) => { const at = [...el.children].indexOf(e.target); if (at >= 0) el.go(at, true); });
      el.addEventListener("keydown", (e) => { const by = { ArrowDown: 1, ArrowUp: -1, PageDown: 5, PageUp: -5 }[e.key]; if (by) { e.preventDefault(); el.go(clamp(el._at + by, 0, el.children.length - 1), true); } });
      // Drag with a mouse as with a finger.
      drag(el, { down: (e) => e.pointerType === "mouse", move: (e, it) => { el.style.scrollSnapType = "none"; el.scrollTop = (it.top ??= el.scrollTop) - it.dy; }, up: (e, it) => { if (it.moved) el.go(clamp(Math.round((el.scrollTop - it.vy * 120) / 44), 0, el.children.length - 1), true); setTimeout(() => { el.style.scrollSnapType = ""; }, 400); } });
      select.addEventListener("change", () => { if (!mine) el.go(select.selectedIndex); });
      return el;
    }
    draw() {
      this.labelText.textContent = this.label;
      this.setAttribute("aria-label", this.label || "Picker");
      const now = this.selects.map((s) => [...s.options].map((o) => o.textContent).join("|")).join("||");
      if (now !== this._made) { this._made = now; this.selects.forEach((s) => { s.tabIndex = -1; }); this.box.replaceChildren(h("i", "mark"), ...this.selects.map((s) => this.column(s))); this._look?.disconnect(); this._look = new ResizeObserver(() => this.place()); this._look.observe(this.box); }
      this.place();
    }
    place() { [...this.box.children].slice(1).forEach((el, i) => el.go(Math.max(0, this.selects[i]?.selectedIndex ?? 0))); }
  }
  reflect(SharedWheel, ["label"]);
