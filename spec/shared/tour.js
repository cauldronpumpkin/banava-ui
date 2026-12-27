  // Points at parts of a screen one after the other. The rest of the page steps back; Next goes on, Back or Skip ends it.
  style("tour-layer", `
[data-ui-tour]:not(#_){display:none;position:fixed;z-index:78;inset:0;width:auto;height:auto;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:hidden;background:none;color:var(--ui-ink);font:400 16px/1.45 var(--ui-font);outline:0}
[data-ui-tour]:not(#_)[data-shown]{display:block}
[data-ui-tour]:not(#_)::backdrop{background:transparent}
[data-ui-tour]:not(#_)>[data-ui="hole"]{position:absolute;left:0;top:0;box-shadow:0 0 0 200vmax color-mix(in srgb,var(--ui-bg) 84%,transparent),0 0 0 2.5px var(--ui-ink);transition:transform .5s,width .5s,height .5s;transition-timing-function:cubic-bezier(.3,.1,.2,1)}
[data-ui-tour]:not(#_)>[data-ui="bubble"]{position:absolute;left:16px;right:16px;max-width:400px;margin:0 auto;box-sizing:border-box;padding:18px 18px 14px 20px}
[data-ui-tour]:not(#_) [data-ui="bubble"]>b{display:block;font-size:19px;font-weight:600;line-height:1.3}
[data-ui-tour]:not(#_) [data-ui="bubble"]>p{margin:4px 0 14px}
[data-ui-tour]:not(#_) [data-ui="foot"]{display:flex;align-items:center;gap:6px}
[data-ui-tour]:not(#_) [data-ui="foot"]>span{flex:1;font-variant-numeric:tabular-nums}
@media (prefers-reduced-motion:reduce){[data-ui-tour]:not(#_)>[data-ui="hole"]{transition:none}}`);
  const tourStyle = `
ui-tour{display:none}
${look.float('[data-ui-tour]:not(#_)>[data-ui="bubble"]')}
[data-ui-tour]:not(#_) button{${HIT};min-width:44px;height:46px;padding:0 16px;line-height:46px;text-align:center}
${look.solid('[data-ui-tour]:not(#_) [data-ui="next"]')}
${look.bare('[data-ui-tour]:not(#_) [data-ui="skip"]')}`;

  class SharedTour extends UI {
    static observedAttributes = ["open", "value"];
    get steps() { return [...this.children].filter((el) => !el.dataset.ui); }
    build() {
      this.hole = h("div", "hole");
      this.heading = h("b"); this.words = h("p"); this.count = h("span"); this.skip = h("button", "skip", { "data-ui-exit": "" }, "Skip"); this.next = h("button", "next");
      this.bubble = h("div", "bubble", {}, this.heading, this.words, h("div", "foot", {}, this.count, this.skip, this.next));
      this.box = h("div", "tour", { "data-ui-tour": "", role: "dialog", "aria-modal": "true", tabindex: "-1" }, this.hole, this.bubble);
      if (this.box.showPopover) this.box.popover = "manual";
      this.skip.addEventListener("click", () => this.end("skip"));
      this.next.addEventListener("click", () => { if (this.at >= this.steps.length - 1) this.end("done"); else { this.value = this.at + 1; this.tell("change", { value: this.at }); } });
      this._place = () => this.open && this.point();
    }
    get at() { return clamp(this.num("value", 0), 0, Math.max(0, this.steps.length - 1)); }
    show(at = 0) { this.value = at; this.open = true; }
    end(why = "app") { if (!this.open) return; this._why = why; this.open = false; }
    point() {
      const step = this.steps[this.at], el = doc.querySelector(step?.dataset.for || "none");
      if (!step) return;
      this.heading.textContent = step.dataset.title || ""; this.heading.style.display = step.dataset.title ? "" : "none"; this.words.textContent = step.textContent.trim();
      this.count.textContent = `${this.at + 1} of ${this.steps.length}`; this.next.textContent = this.at >= this.steps.length - 1 ? "Done" : "Next"; this.skip.style.visibility = this.at >= this.steps.length - 1 ? "hidden" : "";
      if (!el) { console.error(`<ui-tour> finds nothing at "${step.dataset.for}"`); return; }
      const b = el.getBoundingClientRect(), pad = 7, H = this.bubble.offsetHeight, low = b.bottom + pad + 14 + H < innerHeight - bar("bottom") - 8, top = low ? b.bottom + pad + 14 : Math.max(bar("top") + 8, b.top - pad - 14 - H);
      Object.assign(this.hole.style, { width: `${b.width + pad * 2}px`, height: `${b.height + pad * 2}px`, transform: `translate(${b.left - pad}px,${b.top - pad}px)`, borderRadius: `${Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) + pad || 14, 34)}px` });
      this.bubble.style.top = `${top}px`;
    }
    draw(name) {
      if (this.open === !!this._end) { if (this.open && name === "value") this.reach(true); return; }
      if (this.open) {
        doc.body.append(this.box); this.box.toggleAttribute("data-shown", true);
        try { this.box.showPopover?.(); } catch { /* shown */ }
        this._end = layer(this.box, (why) => this.end(why));
        this.box.focus({ preventScroll: true });
        move(this.box, [{ opacity: 0 }, { opacity: 1 }], 300);
        addEventListener("resize", this._place); addEventListener("scroll", this._place, { capture: true, passive: true });
        this.reach(); this.tell("open");
      } else {
        this._end(this._why === "back"); this._end = null;
        removeEventListener("resize", this._place); removeEventListener("scroll", this._place, { capture: true });
        const off = () => { this.box.toggleAttribute("data-shown", false); try { this.box.hidePopover?.(); } catch { /* hidden */ } this.box.remove(); }, m = move(this.box, [{ opacity: 1 }, { opacity: 0 }], 200);
        if (m) m.onfinish = off; else off();
        this.tell("close", { why: this._why || "app" }); this._why = "";
      }
    }
    reach(soft) {
      const el = doc.querySelector(this.steps[this.at]?.dataset.for || "none"), b = el?.getBoundingClientRect();
      if (b && (b.top < bar("top") + 70 || b.bottom > innerHeight - bar("bottom") - 90)) el.scrollIntoView({ block: "center", behavior: "instant" });
      this.point();
      if (soft) move(this.bubble, [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], 420, { delay: 160, fill: "backwards" });
    }
  }
  reflect(SharedTour, ["value"], ["open"]);
