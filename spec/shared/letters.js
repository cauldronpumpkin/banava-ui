  // An A to Z edge beside a long list: slide a finger along it and the list jumps there.
  const lettersStyle = `
ui-letters{position:relative;display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr) 34px;height:var(--ui-letters-height,440px);overflow:hidden;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font)}
${look.group("ui-letters")}
ui-letters>:not([data-ui]){grid-area:1/1;height:100%;box-sizing:border-box;overflow:hidden auto;overscroll-behavior:contain;scrollbar-width:none;padding:0 4px 10px 18px}
ui-letters [data-ui="head"]{position:sticky;z-index:2;top:0;margin:0 -4px 0 -18px;padding:9px 18px 7px;background:var(--ui-surface);color:${look.ac};font-size:16px;font-weight:${look.strong}}
ui-letters>[data-ui="edge"]{${HIT};grid-area:1/2;z-index:3;display:flex;flex-direction:column;justify-content:center;align-items:center;touch-action:none;${STILL};padding:8px 0;font-size:14px;line-height:1}
ui-letters>[data-ui="edge"]:focus-visible{${look.focus};outline-offset:-4px;border-radius:12px}
ui-letters [data-ui="edge"]>span{display:grid;place-items:center;flex:0 1 26px;width:26px;min-height:0;border-radius:9px;transition:background .2s,color .2s}
ui-letters [data-ui="edge"]>[data-on]{background:${look.pick};color:${look.onPick}}
ui-letters>[data-ui="big"]{position:absolute;z-index:4;right:46px;top:0;display:grid;place-items:center;width:64px;height:64px;margin-top:-32px;border-radius:${look.round};background:${look.pick};color:${look.onPick};${look.figure(34)};letter-spacing:0;opacity:0;scale:.6;transition:opacity .15s,scale .3s ${look.ease};pointer-events:none}
ui-letters[data-hold]>[data-ui="big"]{opacity:1;scale:1}
@media (prefers-reduced-motion:reduce){ui-letters *{transition:none!important}}`;

  class SharedLetters extends UI {
    static observedAttributes = ["label"];
    get list() { return own(this)[0]; }
    build() {
      this.edge = h("div", "edge", { role: "slider", tabindex: 0, "aria-label": "Letter", "aria-orientation": "vertical" }); this.big = h("span", "big", { "aria-hidden": "true" });
      this.append(this.edge, this.big);
      const at = (e) => { const all = [...this.edge.children], i = all.findIndex((s) => e.clientY < s.getBoundingClientRect().bottom); if (!all.length) return; this.go(i < 0 ? all.length - 1 : i); this.big.style.top = `${clamp(e.clientY - this.getBoundingClientRect().top, 36, this.clientHeight - 36)}px`; };
      this.edge.addEventListener("pointerdown", (e) => { this.flag("data-hold", true); at(e); });
      drag(this.edge, { move: at, up: () => this.flag("data-hold", false), slack: 0 });
      this.edge.addEventListener("pointerup", () => this.flag("data-hold", false));
      this.edge.addEventListener("keydown", (e) => { const by = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (by) { e.preventDefault(); this.go(clamp((this._at || 0) + by, 0, this.edge.childElementCount - 1)); } });
      this.wire();
      // Nothing can be measured while the page is on another tab.
      new ResizeObserver(() => { if (this.clientHeight) { this._at = -1; this.see(); } }).observe(this);
      watch(this);
    }
    wire() { const list = this.list; if (!list || list === this._wired) return; this._wired = list; list.addEventListener("scroll", () => this.see(), { passive: true }); }
    word(el) { return (el.dataset.letter || el.getAttribute("label") || el.textContent).trim(); }
    get heads() { return [...this.list.querySelectorAll(':scope>[data-ui="head"]')]; }
    go(i) { const head = this.heads[i]; if (!head || i === this._at && this.hasAttribute("data-hold") && this._went === i) return; this._went = i; this.list.scrollTop = head.nextElementSibling.offsetTop - this.list.offsetTop - head.offsetHeight; this.see(i); }
    see(force) {
      if (!this.list?.clientHeight) return;
      const heads = this.heads, top = this.list.scrollTop + 2, i = force ?? Math.max(0, heads.findLastIndex((el) => el.nextElementSibling.offsetTop - this.list.offsetTop - el.offsetHeight <= top));
      if (i === this._at) return;
      this._at = i;
      [...this.edge.children].forEach((s, k) => s.toggleAttribute("data-on", k === i));
      this.big.textContent = heads[i]?.textContent || ""; this.edge.setAttribute("aria-valuetext", this.big.textContent); this.edge.setAttribute("aria-valuenow", i);
    }
    draw() {
      const list = this.list; if (!list) return;
      this.wire();
      list.setAttribute("aria-label", this.label || "List");
      list.querySelectorAll(':scope>[data-ui="head"]').forEach((el) => el.remove());
      const letter = (el) => { const c = this.word(el).normalize("NFD")[0]?.toUpperCase() || "#"; return /[A-Z\u0370-\uffff]/.test(c) ? c : "#"; };
      const all = [...list.children], sorted = [...all].sort((a, b) => { const x = letter(a), y = letter(b); return x === y ? this.word(a).localeCompare(this.word(b)) : x === "#" ? 1 : y === "#" ? -1 : x.localeCompare(y); });
      if (all.some((el, i) => el !== sorted[i])) list.append(...sorted);
      let was = ""; const names = [];
      sorted.forEach((el) => { const c = letter(el); if (c !== was) { was = c; names.push(c); el.before(h("div", "head", { role: "heading", "aria-level": 3 }, c)); } });
      this.edge.replaceChildren(...names.map((c) => h("span", "", {}, c)));
      this._at = -1; this.see();
    }
  }
  reflect(SharedLetters, ["label"]);
