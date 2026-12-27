  // Long text to read: size, contents from its headings, and the place kept.
  const readerStyle = `
ui-reader{position:relative;display:grid;grid-template-rows:auto minmax(0,1fr);height:var(--ui-reader-height,520px);overflow:hidden;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font)}
${look.group("ui-reader")}
ui-reader{background:var(--ui-surface)}
ui-reader>[data-ui="bar"]{position:relative;z-index:3;display:flex;align-items:center;gap:2px;padding:7px 8px 7px 16px;border-bottom:1px solid ${look.line}}
ui-reader>[data-ui="bar"]::after{content:"";position:absolute;left:0;right:0;bottom:-2px;height:3px;background:${look.ac};transform-origin:0 0;transform:scaleX(var(--_part,0))}
ui-reader [data-ui="now"]{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:${look.quiet};${STILL}}
ui-reader [data-ui="bar"]>button{${HIT};display:grid;place-items:center;width:44px;height:44px}
${look.bare('ui-reader [data-ui="bar"]>button')}
ui-reader [data-ui="bar"]>button::before{content:"";width:22px;height:22px;${SIGN}}
ui-reader [data-ui="bar"]>[data-ui="size"]::before{display:none}
ui-reader [data-ui="bar"]>button:disabled{opacity:.42;pointer-events:none}
ui-reader>:not([data-ui]){grid-area:2/1;overflow:hidden auto;overscroll-behavior:contain;scrollbar-width:none;padding:22px 24px 60px;font-size:calc(18px*var(--_size,1));line-height:1.62;overflow-wrap:break-word;hyphens:auto}
ui-reader>:not([data-ui])>:is(h1,h2,h3){margin:1.5em 0 .5em;${look.title(25)};font-size:1.4em}
ui-reader>:not([data-ui])>:first-child{margin-top:0}
ui-reader>:not([data-ui])>p{margin:0 0 1em}
ui-reader>[data-ui="contents"]{grid-area:2/1;z-index:2;display:grid;align-content:start;gap:2px;padding:12px;overflow:hidden auto;background:var(--ui-surface);clip-path:inset(0 0 100%);visibility:hidden;transition:clip-path .4s ${look.ease},visibility 0s .4s}
ui-reader[data-open]>[data-ui="contents"]{clip-path:none;visibility:visible;clip-path:inset(0);transition:clip-path .4s ${look.ease}}
ui-reader [data-ui="contents"]>button{${HIT};display:flex;justify-content:space-between;gap:12px;align-items:center;min-height:50px;padding:0 16px;font-size:17px}
${look.key('ui-reader [data-ui="contents"]>button', '[aria-current="true"]')}
ui-reader [data-ui="contents"]>button:not([aria-current="true"]){background:none;box-shadow:none}
@media (prefers-reduced-motion:reduce){ui-reader>[data-ui="contents"]{transition:none!important}}`;

  class SharedReader extends UI {
    static observedAttributes = ["value", "size", "label"];
    get text() { return own(this)[0]; }
    build() {
      this.now = h("span", "now"); const key = (name, label, ...kids) => h("button", name, { "aria-label": label }, ...kids);
      this.small = key("size", "Smaller text", "A"); this.big = key("size", "Larger text", "A"); this.small.style.fontSize = "15px"; this.big.style.fontSize = "24px"; this.toc = key("toc", "Contents"); setIcon(this.toc, "list"); this.toc.setAttribute("aria-expanded", "false");
      this.list = h("div", "contents");
      this.prepend(h("div", "bar", {}, this.now, this.small, this.big, this.toc)); this.append(this.list);
      const STEPS = [.85, 1, 1.15, 1.3, 1.5, 1.75], size = (by) => { const i = clamp(STEPS.indexOf(this.num("size", 1)) + by, 0, STEPS.length - 1); this.size = STEPS[i]; this.tell("resize", { size: STEPS[i] }); };
      this.steps = STEPS; this.small.addEventListener("click", () => size(-1)); this.big.addEventListener("click", () => size(1));
      this.toc.addEventListener("click", () => this.contents()); this.wire();
      new ResizeObserver(() => { if (!this._done) this.back(); }).observe(this);
      watch(this);
    }
    contents(open = !this.hasAttribute("data-open")) { this.flag("data-open", open); this.toc.setAttribute("aria-expanded", open); setIcon(this.toc, open ? "close" : "list"); }
    get heads() { return [...this.text.querySelectorAll("h1,h2,h3")]; }
    wire() {
      const t = this.text; if (!t || t === this._wired) return; this._wired = t; t.tabIndex = 0; let still = 0;
      t.addEventListener("scroll", () => { this.see(); clearTimeout(still); still = setTimeout(() => { if (this._quiet) { this._quiet = false; return; } this._mine = true; this.value = this.part.toFixed(4); this._mine = false; this.tell("change", { value: this.part }); }, 220); }, { passive: true });
    }
    get part() { const t = this.text, room = t.scrollHeight - t.clientHeight; return room > 0 ? clamp(t.scrollTop / room, 0, 1) : 0; }
    /** To the place kept in `value`, 0 to 1. */
    back() { const t = this.text; if (!t?.clientHeight) return; this._done = true; this._quiet = true; t.scrollTop = this.num("value", 0) * (t.scrollHeight - t.clientHeight); setTimeout(() => { this._quiet = false; }, 300); this.see(); }
    see() {
      const t = this.text, all = this.heads, at = all.findLastIndex((el) => el.offsetTop - t.offsetTop <= t.scrollTop + 60);
      this.style.setProperty("--_part", this.part); this.now.textContent = `${all[Math.max(0, at)]?.textContent || this.label}, ${Math.round(this.part * 100)} %`;
      [...this.list.children].forEach((b, i) => b.setAttribute("aria-current", i === Math.max(0, at)));
    }
    draw(name) {
      if (this._mine) return; this.wire();
      if (name === "value") { this.back(); return; }
      const was = this.part; this.style.setProperty("--_size", this.num("size", 1)); this.text.setAttribute("aria-label", this.label || "Text");
      if (name === "size") { this.text.scrollTop = was * (this.text.scrollHeight - this.text.clientHeight); this._quiet = false; }
      this.small.disabled = this.num("size", 1) <= this.steps[0]; this.big.disabled = this.num("size", 1) >= this.steps.at(-1);
      this.list.replaceChildren(...this.heads.map((el) => { const b = h("button", "", {}, el.textContent); b.addEventListener("click", () => { this.contents(false); this.text.scrollTo({ top: el.offsetTop - this.text.offsetTop - 18, behavior: calm.matches ? "instant" : "smooth" }); }); return b; }));
      this.toc.hidden = this.heads.length < 2; this.toc.style.display = this.toc.hidden ? "none" : ""; this.see();
    }
  }
  reflect(SharedReader, ["value", "size", "label"]);
