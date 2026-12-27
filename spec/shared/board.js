  // Cards in columns. Hold a card and carry it: to another place, or to the edge for the next column.
  const boardStyle = `
ui-board{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:min(78%,300px);gap:12px;align-items:start;overflow:auto hidden;scroll-snap-type:x mandatory;scroll-padding:0 var(--ui-gap,16px);margin:0 calc(var(--ui-gap,16px)*-1);padding:2px var(--ui-gap,16px) 18px;scrollbar-width:none;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.35 var(--ui-font);${STILL}}
ui-board[data-carry]{scroll-snap-type:none}
ui-board>section{scroll-snap-align:start;display:grid;gap:8px;align-content:start;box-sizing:border-box;min-height:var(--ui-board-height,300px);padding:0 8px 8px;border-radius:${look.round};background:${look.slot};transition:box-shadow .2s}
ui-board>section[data-over]{box-shadow:inset 0 0 0 2px ${look.ac}}
ui-board>section::before{content:attr(data-name) "  " attr(data-count);display:block;padding:15px 8px 6px;font-size:17px;font-weight:${look.strong};white-space:pre}
ui-board>section>*{position:relative;box-sizing:border-box;min-height:52px;padding:14px 16px;border-radius:${look.small};background:var(--ui-surface);cursor:grab;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none}
ui-board>section>*:focus-visible{${look.focus};outline-offset:-2px}
ui-board>section>* small{display:block;margin-top:3px;color:${look.quiet};font-size:15px}
ui-board [data-held]{z-index:5;box-shadow:0 14px 26px -10px rgb(var(--ui-shade)/.5),0 0 0 1px ${look.line};cursor:grabbing}`;

  class SharedBoard extends UI {
    static observedAttributes = ["label"];
    get columns() { return own(this).filter((el) => el.localName === "section"); }
    build() {
      this.setAttribute("role", "group");
      let held = null, wait = 0, start = null, frame = 0, from = null;
      const lift = () => {
        held = start.card; from = { column: held.parentNode, at: [...held.parentNode.children].indexOf(held) };
        const b = held.getBoundingClientRect();
        start.ox = start.x - b.left; start.oy = start.y - b.top;
        this.flag("data-carry", true); held.toggleAttribute("data-held", true);
        navigator.vibrate?.(12);
        const go = () => { const box = this.getBoundingClientRect(), edge = start.nx < box.left + 46 ? -1 : start.nx > box.right - 46 ? 1 : 0; if (edge) { this.scrollLeft += edge * 7; carry(); } frame = requestAnimationFrame(go); };
        carry(); go();
      };
      const carry = () => {
        const { nx, ny } = start, column = this.columns.find((c) => { const b = c.getBoundingClientRect(); return nx > b.left - 6 && nx < b.right + 6; });
        if (column) {
          const next = [...column.children].filter((el) => el !== held).find((el) => { const b = el.getBoundingClientRect(); return ny < b.top + b.height / 2; }) || null;
          if (held.parentNode !== column || held.nextElementSibling !== next) { held.style.transform = ""; const end = travel(this.columns.flatMap((c) => [...c.children]).filter((el) => el !== held)); column.insertBefore(held, next); end(); this.count(); }
          this.columns.forEach((c) => c.toggleAttribute("data-over", c === column));
        }
        held.style.transform = "";
        const b = held.getBoundingClientRect();
        held.style.transform = `translate(${nx - start.ox - b.left}px,${ny - start.oy - b.top}px) rotate(1.5deg)`;
      };
      this.addEventListener("pointerdown", (e) => {
        const card = e.button ? null : this.columns.flatMap((c) => [...c.children]).find((el) => el.contains(e.target));
        if (!card || start) return;
        start = { card, x: e.clientX, y: e.clientY, nx: e.clientX, ny: e.clientY, id: e.pointerId };
        clearTimeout(wait);
        wait = setTimeout(lift, e.pointerType === "mouse" ? 140 : 320);
      });
      const moved = (e) => {
        if (!start || e.pointerId !== start.id) return;
        start.nx = e.clientX; start.ny = e.clientY;
        if (held) carry(); else if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 9) { clearTimeout(wait); start = null; }
      };
      addEventListener("pointermove", moved);
      // While a card is carried, the finger mustn't scroll the page.
      this.addEventListener("touchmove", (e) => { if (held) e.preventDefault(); }, { passive: false });
      const up = (e) => {
        if (!start || e.pointerId !== start.id) return;
        clearTimeout(wait); cancelAnimationFrame(frame);
        const card = held;
        start = held = null;
        if (!card) return;
        const was = card.style.transform;
        card.style.transform = "";
        card.toggleAttribute("data-held", false); this.flag("data-carry", false);
        this.columns.forEach((c) => c.toggleAttribute("data-over", false));
        move(card, [{ transform: was }, { transform: "none" }], 320);
        const eat = (c) => { c.stopImmediatePropagation(); c.preventDefault(); };
        this.addEventListener("click", eat, { capture: true, once: true });
        setTimeout(() => this.removeEventListener("click", eat, true), 60);
        this.say(card, from);
      };
      addEventListener("pointerup", up); addEventListener("pointercancel", up);
      this.addEventListener("contextmenu", (e) => { if (start || held) e.preventDefault(); });
      this.addEventListener("keydown", (e) => {
        const card = e.target, column = card.parentNode, all = this.columns, c = all.indexOf(column), side = { ArrowRight: 1, ArrowLeft: -1 }[e.key], up = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (c < 0 || !(side || up)) return;
        e.preventDefault();
        const was = { column, at: [...column.children].indexOf(card) }, end = travel(all.flatMap((x) => [...x.children]));
        if (side && all[c + side]) all[c + side].prepend(card);
        if (up === 1 && card.nextElementSibling) card.nextElementSibling.after(card);
        if (up === -1 && card.previousElementSibling) card.previousElementSibling.before(card);
        end(); card.focus(); card.scrollIntoView({ block: "nearest", inline: "center" });
        this.say(card, was);
      });
      watch(this);
    }
    say(card, from) {
      this.count();
      const to = card.parentNode, at = [...to.children].indexOf(card);
      if (to !== from.column || at !== from.at) this.tell("move", { card, from: from.column.dataset.name, to: to.dataset.name, index: at });
    }
    count() { this.columns.forEach((c) => { if (c.dataset.count !== String(c.children.length)) c.dataset.count = c.children.length; }); }
    draw() {
      this.setAttribute("aria-label", this.label || "Board");
      this.count();
      this.columns.forEach((c) => { c.setAttribute("aria-label", c.dataset.name); [...c.children].forEach((el) => { if (!el.hasAttribute("tabindex")) el.tabIndex = 0; el.setAttribute("aria-roledescription", "card, arrow keys move it"); }); });
    }
  }
  reflect(SharedBoard, ["label"]);
