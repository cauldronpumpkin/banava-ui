  // Pick several things, then do one thing with all of them. A long press starts it, or code; a bar at the bottom holds the actions.
  const selectionStyle = `
ui-selection{position:relative;display:block;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font)}
ui-selection>[data-items]>*{position:relative;-webkit-touch-callout:none}
ui-selection[selecting]>[data-items]{${STILL}}
ui-selection[selecting]>[data-items]>*{cursor:pointer}
ui-selection[selecting]>[data-items]>*>*{pointer-events:none}
ui-selection>[data-items]>[data-picked]{background:${look.slot}}
ui-selection [data-ui="tick"]{position:absolute;z-index:3;right:12px;top:50%;margin-top:-14px;display:grid;place-items:center;width:28px;height:28px;box-sizing:border-box;border-radius:50%;border:2px solid ${look.edge};background:var(--ui-surface);color:${look.onPick};pointer-events:none}
ui-selection[corner] [data-ui="tick"]{top:8px;right:8px;margin:0}
ui-selection:not([selecting]) [data-ui="tick"]{display:none}
ui-selection [data-ui="tick"]::before{content:"";width:18px;height:18px;scale:0;transition:scale .3s ${look.ease};${SIGN}}
ui-selection [data-picked]>[data-ui="tick"]{background:${look.pick};border-color:${look.pick}}
ui-selection [data-picked]>[data-ui="tick"]::before{scale:1}
ui-selection>[data-ui="bar"]{position:sticky;z-index:6;bottom:calc(var(--ui-tab-bar-room,var(--safe-bottom,0px)) + 8px);margin-top:12px;height:68px;pointer-events:none}
ui-selection:not([selecting])>[data-ui="bar"],ui-selection>button{display:none!important}
ui-selection>[data-ui="bar"]{display:flex;align-items:center;gap:4px;box-sizing:border-box;padding:0 8px 0 6px;pointer-events:auto}
${look.float('ui-selection>[data-ui="bar"]')}
ui-selection [data-ui="off"]{${HIT};display:grid;place-items:center;width:46px;height:46px}
ui-selection [data-ui="off"]::before{content:"";width:21px;height:21px;${SIGN}}
${look.bare('ui-selection [data-ui="off"]')}
ui-selection [data-ui="many"]{flex:1;font-size:17px;font-variant-numeric:tabular-nums}
ui-selection [data-ui="do"]{${HIT};display:grid;justify-items:center;align-content:center;gap:4px;min-width:58px;height:54px;padding:0 6px;font-size:14px}
ui-selection [data-ui="do"]::before{content:"";width:22px;height:22px;${SIGN}}
${look.bare('ui-selection [data-ui="do"]')}
ui-selection [data-ui="do"]{border-radius:${look.small}}
ui-selection [data-ui="do"][data-tone="danger"]{color:${look.bad}}
ui-selection [data-ui="do"]:disabled{opacity:.42;pointer-events:none}
@media (prefers-reduced-motion:reduce){ui-selection *{transition:none!important}}`;

  class SharedSelection extends UI {
    static observedAttributes = ["label", "selecting"];
    get list() { return this.querySelector(":scope>[data-items]"); }
    get items() { return [...(this.list?.children || [])]; }
    get picked() { return this.items.filter((el) => el.hasAttribute("data-picked")); }
    get actions() { return own(this).filter((el) => el.localName === "button"); }
    build() {
      this.off = h("button", "off", { icon: "close", "aria-label": "Stop selecting", "data-ui-exit": "" }); this.many = h("span", "many", { "aria-live": "polite" });
      this.bar = h("div", "bar", { role: "toolbar" }, this.off, this.many);
      this.append(this.bar);
      this.off.addEventListener("click", () => { this.selecting = false; });
      const item = (e) => this.items.find((el) => el.contains(e.target));
      let hold = 0, at = null, just = false;
      this.addEventListener("pointerdown", (e) => { const el = item(e); just = false; if (!el || this.selecting || e.button) return; at = { x: e.clientX, y: e.clientY }; hold = setTimeout(() => { just = true; navigator.vibrate?.(12); this.selecting = true; this.toggle(el, true); }, 480); });
      this.addEventListener("pointermove", (e) => { if (at && Math.hypot(e.clientX - at.x, e.clientY - at.y) > 9) clearTimeout(hold); });
      for (const what of ["pointerup", "pointercancel"]) this.addEventListener(what, () => clearTimeout(hold));
      this.addEventListener("contextmenu", (e) => { if (item(e)) e.preventDefault(); });
      this.addEventListener("click", (e) => { const el = item(e); if (!el || !(this.selecting || just)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!just) this.toggle(el); just = false; }, true);
      this.addEventListener("keydown", (e) => { const el = item(e); if (el && this.selecting && (e.key === " " || e.key === "Enter") && e.target === el) { e.preventDefault(); this.toggle(el); } });
      watch(this); if (this.list) watch(this, () => this.draw(), this.list);
    }
    toggle(el, on = !el.hasAttribute("data-picked")) { el.toggleAttribute("data-picked", on); el.setAttribute("aria-selected", on); this.count(); this.tell("change", { items: this.picked }); }
    count() { const n = this.picked.length; this.many.textContent = n ? `${n} selected` : "Select"; this.bar.querySelectorAll('[data-ui="do"]').forEach((b) => { b.disabled = !n; }); }
    draw(name) {
      const on = this.selecting;
      this.bar.setAttribute("aria-label", this.label || "Actions for what is selected");
      this.items.forEach((el) => { if (on && !el.querySelector(':scope>[data-ui="tick"]')) el.append(h("span", "tick", { icon: "check" })); if (!on) { el.removeAttribute("data-picked"); el.removeAttribute("aria-selected"); } else el.setAttribute("aria-selected", el.hasAttribute("data-picked")); });
      const now = this.actions.map((a) => a.outerHTML).join("");
      if (now !== this._acts) { this._acts = now; this.bar.replaceChildren(this.off, this.many, ...this.actions.map((a) => { const b = h("button", "do", { icon: a.dataset.icon || "more", "data-tone": a.dataset.tone, "data-value": a.value }, a.textContent.trim()); b.addEventListener("click", () => { const items = this.picked; a.click(); this.tell("action", { value: a.value, items }); }); return b; })); }
      if (name === "selecting") { this.tell(on ? "open" : "close"); if (on) look.arrive(this.bar); if (on && !this._end) this._end = step((why) => { this._back = why === "back"; this.selecting = false; }); if (!on && this._end) { this._end(this._back); this._end = this._back = null; } }
      this.count();
    }
  }
  reflect(SharedSelection, ["label"], ["selecting", "corner"]);
