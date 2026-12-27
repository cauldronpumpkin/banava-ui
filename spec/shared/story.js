  // Pages that move on by themselves. Tap the right side for the next, the left for the last; hold to stop the time.
  const storyStyle = `
ui-story{position:relative;display:block;overflow:hidden;height:var(--ui-story-height,calc(100dvh - var(--safe-top,0px) - var(--safe-bottom,0px)));border-radius:${look.round};color:var(--ui-ink);font:${look.plain} calc(var(--ui-text)*1.0625)/1.45 var(--ui-font);touch-action:pan-y;${STILL};-webkit-touch-callout:none}
${look.group("ui-story")}
ui-story{background:var(--ui-surface)}
ui-story>section{position:absolute;inset:0;display:grid;align-content:end;gap:8px;box-sizing:border-box;padding:64px 24px 30px;visibility:hidden}
ui-story>section[data-on]{visibility:visible}
ui-story>section>*{margin:0;position:relative}
ui-story>section>img:first-child{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
ui-story>section[data-picture]::after{content:"";position:absolute;z-index:0;inset:40% 0 0;background:linear-gradient(transparent,var(--ui-surface) 62%)}
ui-story>section[data-picture]>:not(img){z-index:1}
ui-story>section>:is(h1,h2,h3){${look.title(34)}}
ui-story>section>p{color:var(--ui-ink)}
ui-story>[data-ui="top"]{position:absolute;z-index:3;left:14px;right:8px;top:0;display:flex;align-items:center;gap:8px;height:58px}
ui-story [data-ui="bars"]{flex:1;display:flex;gap:5px;padding:7px 9px;border-radius:12px;background:var(--ui-surface)}
ui-story [data-ui="bars"]>i{flex:1;height:5px;border-radius:3px;background:linear-gradient(${look.pick} 0 0) 0 0/calc(var(--_nf,0)*100%) 100% no-repeat ${look.mid}}
ui-story [data-ui="shut"]{${HIT};display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--ui-surface)}
ui-story [data-ui="shut"]::before{content:"";width:21px;height:21px;${SIGN}}
ui-story>[data-ui="tap"]{${HIT};position:absolute;z-index:2;top:58px;bottom:0;touch-action:pan-y}
ui-story>[data-ui="tap"][data-way="-1"]{left:0;width:32%}
ui-story>[data-ui="tap"][data-way="1"]{right:0;width:68%}
ui-story>[data-ui="tap"]:focus-visible{outline:3px solid ${look.ac};outline-offset:-5px;border-radius:${look.round}}
ui-story>section :is(button,ui-button,a){z-index:4}`;

  class SharedStory extends UI {
    static observedAttributes = ["value", "seconds", "label", "paused"];
    get pages() { return own(this).filter((el) => el.localName === "section"); }
    build() {
      this.setAttribute("role", "group");
      this.bars = h("div", "bars", { "aria-hidden": "true" }); this.shut = h("button", "shut", { icon: "close", "aria-label": "Close", "data-ui-exit": "" });
      const tap = (way) => { const b = h("button", "tap", { "data-way": way, "aria-label": way < 0 ? "Page before" : "Next page" }); let down = 0; b.addEventListener("pointerdown", (e) => { down = e.timeStamp; this._held = true; }); b.addEventListener("click", (e) => { if (e.detail && e.timeStamp - down > 420) return; this.go(this.at + way); }); return b; };
      this.append(tap(-1), tap(1), h("div", "top", {}, this.bars, this.shut));
      this.shut.addEventListener("click", () => this.tell("done", { why: "close" }));
      const free = () => { this._held = false; };
      addEventListener("pointerup", free); addEventListener("pointercancel", free);
      this.addEventListener("contextmenu", (e) => e.preventDefault());
      this._part = 0;
      new IntersectionObserver(([e]) => { this._seen = e.isIntersecting; this.beat(); }).observe(this);
      watch(this);
    }
    get at() { return clamp(this.num("value", 0), 0, Math.max(0, this.pages.length - 1)); }
    go(at) { if (at >= this.pages.length) { this._part = 1; this.fill(); this._over = true; this.tell("done", { why: "end" }); return; } at = Math.max(0, at); this._over = false; this._part = 0; if (at === this.at) { this.fill(); this.beat(); return; } this.value = at; this.tell("change", { value: at }); }
    fill() { [...this.bars.children].forEach((b, i) => b.style.setProperty("--_nf", i < this.at ? 1 : i > this.at ? 0 : this._part)); }
    beat() {
      cancelAnimationFrame(this._next);
      if (!this._seen || !this.isConnected || this._over || this.paused) return;
      let last = performance.now();
      const step = (now) => { if (!this._held && !doc.hidden) { this._part += Math.min(100, now - last) / 1000 / (+this.pages[this.at]?.dataset.seconds || this.num("seconds", 6)); this.fill(); if (this._part >= 1) { this.go(this.at + 1); if (this._over) return; } } last = now; this._next = requestAnimationFrame(step); };
      this._next = requestAnimationFrame(step);
    }
    draw(name) {
      const all = this.pages, at = this.at, was = this._was;
      this.setAttribute("aria-label", this.label || "Story");
      if (this.bars.childElementCount !== all.length) this.bars.replaceChildren(...all.map(() => h("i")));
      all.forEach((p, i) => { p.toggleAttribute("data-on", i === at); p.toggleAttribute("data-picture", p.firstElementChild?.localName === "img"); p.inert = i !== at; });
      if (name === "value" && was !== at && all[at]) [...all[at].children].forEach((el, i) => move(el, el.localName === "img" ? [{ opacity: .2, transform: "scale(1.05)" }, { opacity: 1, transform: "none" }] : [{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], 520, { delay: i * 70, fill: "backwards" }));
      this._was = at; this.fill(); this.beat();
    }
    disconnectedCallback() { cancelAnimationFrame(this._next); }
  }
  reflect(SharedStory, ["value", "seconds", "label"], ["paused"]);
