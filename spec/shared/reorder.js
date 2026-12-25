  // A list whose things are dragged into a new order by a handle beside each. The things are the app's own.
  const reorderStyle = `
ui-reorder{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;color:var(--ui-ink)}
ui-reorder>:not([data-ui]){grid-column:1;box-sizing:border-box;min-width:0}
ui-reorder:not([disabled])>ui-row{grid-column:1/-1;padding-right:50px}
ui-reorder>[data-ui="grip"]{all:unset;grid-column:2;position:relative;z-index:1;box-sizing:border-box;display:grid;place-items:center;width:48px;height:48px;color:${look.quiet};cursor:grab;touch-action:none;-webkit-tap-highlight-color:transparent}
ui-reorder>[data-ui="grip"][data-away]{visibility:hidden}
ui-reorder>[data-ui="grip"]::before{content:"";width:24px;height:24px;${SIGN}}
ui-reorder>[data-ui="grip"]:focus-visible{${look.focus};outline-offset:-3px;border-radius:${look.small}}
ui-reorder>[data-ui="held"]{position:absolute;z-index:2;left:0;right:0;top:0;pointer-events:none}
ui-reorder[data-drag]{-webkit-user-select:none;user-select:none}
ui-reorder[data-drag]>:not([data-ui="held"]){transition:transform .24s ${look.ease}}
ui-reorder>[data-lifted]{z-index:3;transition:none!important}
ui-reorder>[data-ui="grip"][data-lifted]{z-index:4;color:var(--ui-ink);cursor:grabbing}
ui-reorder[data-drag]>ui-row::before{opacity:var(--_calm,0)}
ui-reorder[disabled]{grid-template-columns:minmax(0,1fr)}
ui-reorder[disabled]>[data-ui="grip"]{display:none}
ui-reorder>[data-ui="said"]{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media (prefers-reduced-motion:reduce){ui-reorder>*{transition:none!important}}`;

  class SharedReorder extends UI {
    static observedAttributes = ["label", "disabled"];
    get items() { return [...this.children].filter((el) => !el.dataset.ui && !el.matches("script,style,template")); }
    build() {
      this.setAttribute("role", "group");
      this.held = this.part("span", "held", { "aria-hidden": "true" });
      this.held.style.display = "none";
      this.said = this.part("span", "said", { "aria-live": "assertive" });
      this.append(this.held, this.said);
      this._grips = [];
      new MutationObserver((list) => {
        if (list.some((one) => one.target === this) && !this._drag) this.draw();
        this.items.forEach((item, i) => this._grips[i]?.toggleAttribute("data-away", item.hasAttribute("data-pulled"))); // A row's own actions need the place.
      }).observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-pulled"] });
      this.addEventListener("pointerdown", (e) => { const at = this._grips.indexOf(e.target.closest?.('[data-ui="grip"]')); if (at >= 0 && !e.button) this.lift(at, e); });
      this.addEventListener("keydown", (e) => {
        const at = this._grips.indexOf(e.target), by = { ArrowUp: -1, ArrowDown: 1 }[e.key];
        if (at < 0 || !by) return;
        e.preventDefault();
        const to = at + by;
        if (to < 0 || to >= this.items.length) return;
        this.put(at, to);
        this._grips[to].focus();
        this.said.textContent = `${to + 1} of ${this.items.length}`;
      });
    }
    /** Follows a finger: the others make room, and the page scrolls at its edges. */
    lift(at, e) {
      e.preventDefault();
      const items = this.items, item = items[at], grip = this._grips[at], tops = items.map((el) => el.offsetTop), highs = items.map((el, i) => (tops[i + 1] ?? el.offsetTop + el.offsetHeight) - tops[i]);
      const high = highs[at], start = e.clientY, scroller = this.scroller, from = scroller.scrollTop;
      let y = e.clientY, to = at, frame = 0;
      this._drag = true;
      this.flag("data-drag", true);
      for (const el of [item, grip]) el.toggleAttribute("data-lifted", true);
      Object.assign(this.held.style, { display: "", top: `${tops[at]}px`, height: `${item.offsetHeight}px` });
      grip.setPointerCapture?.(e.pointerId);
      const place = () => {
        const by = Math.min(tops.at(-1) + highs.at(-1) - high - tops[at] + 14, Math.max(-tops[at] + tops[0] - 14, y - start + scroller.scrollTop - from)), middle = tops[at] + by + high / 2;
        for (const el of [item, grip, this.held]) el.style.transform = `translateY(${by}px)`;
        to = items.findIndex((_, i) => middle < tops[i] + highs[i]);
        if (to < 0) to = items.length - 1;
        items.forEach((el, i) => {
          if (i === at) return;
          const off = i > at && i <= to ? -high : i < at && i >= to ? high : 0;
          for (const one of [el, this._grips[i]]) one.style.transform = off ? `translateY(${off}px)` : "";
        });
      };
      const edge = () => {
        const low = innerHeight - bar("bottom") - 90, top = bar("top") + 90, by = y > low ? (y - low) / 6 : y < top ? (y - top) / 6 : 0;
        if (by) { scroller.scrollTop += Math.max(-16, Math.min(16, by)); place(); }
        frame = requestAnimationFrame(edge);
      };
      frame = requestAnimationFrame(edge);
      const move = (m) => { if (m.pointerId === e.pointerId) { y = m.clientY; place(); } };
      const drop = (m) => {
        if (m.pointerId !== e.pointerId) return;
        cancelAnimationFrame(frame);
        for (const [type, what] of [["pointermove", move], ["pointerup", drop], ["pointercancel", drop]]) grip.removeEventListener(type, what);
        const box = item.getBoundingClientRect().top;
        this.flag("data-drag", false);
        this._grips.concat(items).forEach((el) => { el.style.transform = ""; el.toggleAttribute("data-lifted", false); });
        this.held.style.transform = "";
        this.held.style.display = "none";
        if (m.type === "pointerup" && to !== at) this.put(at, to);
        this._drag = false;
        this.draw();
        const by = box - item.getBoundingClientRect().top;
        if (by && !calm.matches && item.animate) { item.style.zIndex = 3; item.animate([{ transform: `translateY(${by}px)` }, { transform: "none" }], { duration: 240, easing: "cubic-bezier(.22,.8,.2,1)" }).onfinish = () => { item.style.zIndex = ""; }; }
      };
      grip.addEventListener("pointermove", move);
      grip.addEventListener("pointerup", drop);
      grip.addEventListener("pointercancel", drop);
    }
    get scroller() {
      for (let el = this.parentElement; el && el !== doc.body; el = el.parentElement) if (/auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight) return el;
      return doc.scrollingElement || root;
    }
    put(from, to) {
      const items = this.items, item = items[from], next = to > from ? items[to].nextElementSibling : items[to];
      this.insertBefore(item, next);
      this.draw();
      this.tell("order", { from, to, item, items: this.items });
    }
    draw() {
      const items = this.items, grips = this._grips;
      while (grips.length > items.length) grips.pop().remove();
      while (grips.length < items.length) { const grip = this.part("button", "grip"); setIcon(grip, "menu"); grips.push(grip); }
      // Handles stand behind the things in the page and beside them on the screen.
      const last = items.at(-1);
      let after = last;
      for (const grip of grips) { if (after?.nextElementSibling !== grip) after ? after.after(grip) : this.append(grip); after = grip; }
      items.forEach((item, i) => { item.style.gridRow = grips[i].style.gridRow = i + 1; grips[i].setAttribute("aria-label", `Move ${item.label || item.textContent.trim().slice(0, 40) || i + 1}`); });
      this.setAttribute("aria-label", this.label || "List to put in order");
    }
  }
  reflect(SharedReorder, ["label"], ["disabled"]);
