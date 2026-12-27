  // First-run pages to swipe through, with dots, Skip and a button that says Start on the last one.
  const welcomeStyle = `
ui-welcome{position:relative;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;box-sizing:border-box;height:var(--ui-welcome-height,calc(100dvh - var(--safe-top,0px) - var(--safe-bottom,0px)));color:var(--ui-ink);font:${look.plain} calc(var(--ui-text)*1.0625)/1.45 var(--ui-font);${STILL}}
ui-welcome>[data-ui="skip"]{${HIT};justify-self:end;height:44px;padding:0 14px;line-height:44px;color:${look.quiet}}
${look.bare('ui-welcome>[data-ui="skip"]')}
ui-welcome>[data-ui="skip"][data-off]{visibility:hidden}
ui-welcome>[data-ui="track"]{display:contents}
ui-welcome>[data-ui="pages"]{display:none}
ui-welcome>section{grid-area:2/1;min-width:0;min-height:0;display:grid;grid-template-rows:minmax(0,1fr) auto auto;gap:10px;align-content:end;padding:8px 6px 12px;visibility:hidden;touch-action:pan-y;transition:visibility 0s .4s}
ui-welcome>section[data-on]{visibility:visible;transition:none}
ui-welcome>section>*{margin:0;min-width:0;max-width:100%}
ui-welcome>section>:first-child:is(img,svg,div){place-self:center;max-height:100%;border-radius:${look.round}}
ui-welcome>section>img:first-child{width:100%;height:100%;object-fit:cover}
ui-welcome>section>:is(h1,h2,h3){${look.title(32)}}
ui-welcome>section>p{color:${look.quiet};min-height:3em}
ui-welcome>[data-ui="dots"]{display:flex;justify-content:center;gap:9px;padding:14px 0 18px}
ui-welcome [data-ui="dots"]>i{width:8px;height:8px;border-radius:4px;background:${look.mid};transition:width .4s ${look.ease},background .3s}
ui-welcome [data-ui="dots"]>[data-on]{width:28px;background:${look.pick}}
ui-welcome>[data-ui="next"]{${HIT};display:block;height:56px;line-height:56px;text-align:center}
${look.solid('ui-welcome>[data-ui="next"]')}
@media (prefers-reduced-motion:reduce){ui-welcome *{transition:none!important}}`;

  class SharedWelcome extends UI {
    static observedAttributes = ["value", "label", "start"];
    get pages() { return own(this); }
    build() {
      this.setAttribute("role", "group");
      this.skip = h("button", "skip", {}, "Skip"); this.dots = h("div", "dots", { "aria-hidden": "true" }); this.next = h("button", "next");
      this.prepend(this.skip); this.append(this.dots, this.next);
      this.skip.addEventListener("click", () => this.tell("done", { why: "skip" }));
      this.next.addEventListener("click", () => { if (this.at >= this.pages.length - 1) this.tell("done", { why: "end" }); else this.go(this.at + 1); });
      drag(this, { down: (e) => !e.target.closest("button"), move: (e, it) => { const page = this.pages[this.at]; if (it.way ??= Math.abs(it.dx) > Math.abs(it.dy)) { const edge = it.dx > 0 && !this.at || it.dx < 0 && this.at === this.pages.length - 1; [...page.children].forEach((el, i) => { el.style.transform = `translateX(${it.dx * (edge ? .2 : .55 + i * .2)}px)`; }); } },
        up: (e, it) => { const page = this.pages[this.at], from = it.way ? it.dx : 0; [...page.children].forEach((el) => { const was = el.style.transform; el.style.transform = ""; if (was && !(Math.abs(from) > 60)) move(el, [{ transform: was }, { transform: "none" }], 320); }); if (Math.abs(from) > 60) this.go(this.at + (from < 0 ? 1 : -1)); } });
      watch(this);
    }
    get at() { return clamp(this.num("value", 0), 0, Math.max(0, this.pages.length - 1)); }
    go(at) { at = clamp(at, 0, this.pages.length - 1); if (at === this.at) return; this.value = at; this.tell("change", { value: at }); }
    draw() {
      const at = this.at, all = this.pages, was = this._was;
      this.setAttribute("aria-label", this.label || "Welcome");
      all.forEach((p, i) => { p.toggleAttribute("data-on", i === at); p.inert = i !== at; });
      if (this.dots.childElementCount !== all.length) this.dots.replaceChildren(...all.map(() => h("i")));
      [...this.dots.children].forEach((d, i) => d.toggleAttribute("data-on", i === at));
      const last = at === all.length - 1;
      this.next.textContent = last ? this.start || "Start" : "Next";
      this.skip.toggleAttribute("data-off", last);
      if (was !== undefined && was !== at) {
        const way = at > was ? 1 : -1;
        [...all[at].children].forEach((el, i) => move(el, [{ transform: `translateX(${way * (90 + i * 50)}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], 520, { delay: i * 40, fill: "backwards" }));
        if (all[was]) [...all[was].children].forEach((el, i) => move(el, [{ transform: "none", opacity: 1 }, { transform: `translateX(${-way * (70 + i * 30)}px)`, opacity: 0 }], 300, { fill: "forwards" })?.finished.then((a) => a.cancel(), () => {}));
      }
      this._was = at;
    }
  }
  reflect(SharedWelcome, ["value", "label", "start"]);
