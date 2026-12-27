  // A small bubble that points at what it explains. Without a thing of the app's own inside, it brings a round "i" to tap.
  style("hint-bubble", `
[data-ui-bubble]:not(#_){display:none;position:fixed;z-index:80;inset:auto;margin:0;box-sizing:border-box;width:max-content;max-width:min(280px,calc(100vw - 24px));padding:13px 16px;border:0;overflow:visible;background:var(--ui-ink);color:var(--ui-bg);font:400 16px/1.4 var(--ui-font);outline:0}
[data-ui-bubble]:not(#_)[data-shown]{display:block}
[data-ui-bubble]:not(#_)::backdrop{background:transparent}
[data-ui-bubble]:not(#_)::after{content:"";position:absolute;left:calc(var(--_x) - 7px);bottom:-5px;width:14px;height:14px;rotate:45deg;border-radius:0 0 3px 0;background:inherit}
[data-ui-bubble]:not(#_)[data-under]::after{bottom:auto;top:-5px;border-radius:3px 0 0 0}
[data-ui-bubble]:not(#_) b{display:block;font-weight:600}`);
  const hintStyle = `
ui-hint{position:relative;display:inline-flex;align-items:center;vertical-align:middle;color:var(--ui-ink)}
ui-hint>[data-ui="i"]{${HIT};display:grid;place-items:center;width:44px;height:44px;margin:-10px}
ui-hint>[data-ui="i"]::before{content:"";width:22px;height:22px;${SIGN}}
${look.bare('ui-hint>[data-ui="i"]')}
ui-hint>[data-ui="i"]{color:${look.quiet}}
ui-hint[open]>[data-ui="i"]{color:var(--ui-ink)}`;

  class SharedHint extends UI {
    static observedAttributes = ["text", "label", "open"];
    build() {
      if (!own(this).length) this.append(this.sign = h("button", "i", { icon: "info" }));
      this.bubble = h("div", "", { role: "tooltip", "data-ui-bubble": "" });
      this.bubble.style.borderRadius = look.round;
      if (this.bubble.showPopover) this.bubble.popover = "manual";
      this.addEventListener("click", () => { this.open = !this.open; });
      const gone = () => { if (this.open) this.open = false; };
      addEventListener("scroll", gone, { capture: true, passive: true });
      addEventListener("resize", gone);
    }
    draw(name) {
      this.sign?.setAttribute("aria-label", this.label || "What is this?");
      this.bubble.textContent = this.text;
      if (this.label) this.bubble.prepend(h("b", "", {}, this.label));
      if (this.open === !!this._end) return;
      if (!this.open) { this._end(this._back); this._end = this._back = null; const b = this.bubble, off = () => { b.toggleAttribute("data-shown", false); try { b.hidePopover?.(); } catch { /* hidden */ } b.remove(); }; const m = move(b, [{ opacity: 1 }, { opacity: 0 }], 140); if (m) m.onfinish = off; else off(); return; }
      const b = this.bubble, at = (this.sign || own(this)[0]).getBoundingClientRect(), x = at.left + at.width / 2;
      b.toggleAttribute("data-shown", true); this.append(b);
      b.dataset.ui = "bubble";
      try { b.showPopover?.(); } catch { /* shown */ }
      const w = b.offsetWidth, H = b.offsetHeight, left = clamp(x - w / 2, 12, innerWidth - w - 12), pad = this.sign ? 2 : 12, under = at.top - H - pad < bar("top") + 8;
      b.toggleAttribute("data-under", under);
      Object.assign(b.style, { left: `${left}px`, top: `${under ? at.bottom + pad : at.top - H - pad}px` });
      b.style.setProperty("--_x", `${clamp(x - left, 18, w - 18)}px`);
      b.style.transformOrigin = `${x - left}px ${under ? 0 : 100}%`;
      this._end = step((why) => { this._back = why === "back"; this.open = false; }, this);
      move(b, [{ transform: "scale(.6)", opacity: 0 }, { transform: "none", opacity: 1 }], 280);
    }
  }
  reflect(SharedHint, ["text", "label"], ["open"]);
