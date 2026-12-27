  // One card at a time, thrown to the left or the right. The two buttons do the same, and Undo brings the last one back.
  const swipeDeckStyle = `
ui-swipe-deck{position:relative;display:grid;gap:18px;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.4 var(--ui-font);${STILL}}
ui-swipe-deck>:not([data-ui]){grid-area:1/1;z-index:calc(9 - var(--_i,9));box-sizing:border-box;min-height:var(--ui-deck-height,300px);padding:22px;overflow:hidden;translate:0 calc(var(--_i,3)*10px);scale:calc(1 - var(--_i,3)*.045);transition:translate .42s ${look.ease},scale .42s ${look.ease};touch-action:pan-y;cursor:grab}
${look.group("ui-swipe-deck>:not([data-ui])")}
ui-swipe-deck>:not([data-ui]){background:var(--ui-surface)}
ui-swipe-deck>[data-gone]:not([data-ui]),ui-swipe-deck>[data-deep]:not([data-ui]){visibility:hidden;pointer-events:none}
ui-swipe-deck>[data-ui="none"]{grid-area:1/1;display:grid;place-items:center;align-content:center;min-height:var(--ui-deck-height,300px);color:${look.quiet};font-size:17px}
ui-swipe-deck>[data-ui="none"][hidden]{display:none}
ui-swipe-deck>[data-ui="keys"]{grid-row:2;display:grid;grid-template-columns:minmax(0,1fr) 50px minmax(0,1fr);gap:12px;align-items:center;margin-top:12px}
ui-swipe-deck [data-ui="keys"]>button{${HIT};display:flex;align-items:center;justify-content:center;gap:10px;height:56px;padding:0 10px}
${look.knob('ui-swipe-deck [data-ui="keys"]>button')}
${look.solid('ui-swipe-deck [data-ui="keys"]>[data-ui="yes"]')}
ui-swipe-deck [data-ui="keys"]>button::before{content:"";flex:none;width:23px;height:23px;${SIGN}}
ui-swipe-deck [data-ui="keys"]>[data-ui="back"]{height:50px;padding:0}
ui-swipe-deck [data-ui="keys"]>button:disabled{opacity:.42;pointer-events:none}
@media (prefers-reduced-motion:reduce){ui-swipe-deck *{transition:none!important}}`;

  class SharedSwipeDeck extends UI {
    static observedAttributes = ["label", "yes", "no", "empty"];
    get cards() { return own(this); }
    get left() { return this.cards.filter((el) => !el.hasAttribute("data-gone")); }
    build() {
      this.setAttribute("role", "group");
      this._done = [];
      const key = (name, icon, go) => { const el = h("button", name, { icon }); el.addEventListener("click", go); return el; };
      this.no_ = key("no", "close", () => this.throw_("no")); this.yes_ = key("yes", "check", () => this.throw_("yes")); this.back = key("back", "undo", () => this.undo());
      this.back.setAttribute("aria-label", "Bring the last one back");
      this.none = h("div", "none", { hidden: true });
      this.append(this.none, h("div", "keys", {}, this.no_, this.back, this.yes_));
      drag(this, {
        down: (e, it) => { it.card = this.left[0]; return !!it.card?.contains(e.target); },
        move: (e, it) => { if (it.way ??= Math.abs(it.dx) > Math.abs(it.dy)) { it.card.style.transform = `translateX(${it.dx}px) rotate(${it.dx / 26}deg)`; } },
        up: (e, it, lost) => { if (!it.way) return; const far = !lost && (Math.abs(it.dx) > this.clientWidth * .32 || Math.abs(it.vx) > .5 && it.vx * it.dx > 0); if (far) this.throw_(it.dx > 0 ? "yes" : "no", it); else { const was = it.card.style.transform; it.card.style.transform = ""; move(it.card, [{ transform: was }, { transform: "none" }], 380); } },
      });
      watch(this);
    }
    throw_(side, from) {
      const card = this.left[0];
      if (!card) return;
      const way = side === "yes" ? 1 : -1, was = card.style.transform || "none", far = this.clientWidth * 1.25;
      card.style.transform = "";
      card.toggleAttribute("data-gone", true);
      card.dataset.side = side;
      this._done.push(card);
      card.style.visibility = "visible"; card.style.zIndex = 20;
      const end = () => { card.style.visibility = card.style.zIndex = ""; }, m = move(card, [{ transform: was, opacity: 1 }, { transform: `translate(${way * far}px,${(from?.dy || 0) + 20}px) rotate(${way * 16}deg)`, opacity: 1, offset: .92 }, { transform: `translate(${way * far}px,20px) rotate(${way * 16}deg)`, opacity: 0 }], from ? 340 : 480);
      if (m) m.onfinish = m.oncancel = end; else end();
      this.draw();
      this.tell("swipe", { side, card, left: this.left.length });
      if (!this.left.length) this.tell("done");
    }
    undo() {
      const card = this._done.pop();
      if (!card) return;
      const way = card.dataset.side === "yes" ? 1 : -1;
      card.getAnimations?.().forEach((a) => a.cancel());
      card.toggleAttribute("data-gone", false); delete card.dataset.side;
      this.draw();
      move(card, [{ transform: `translateX(${way * this.clientWidth}px) rotate(${way * 14}deg)` }, { transform: "none" }], 460);
      this.tell("undo", { card });
    }
    draw() {
      this.setAttribute("aria-label", this.label || "Cards");
      const left = this.left;
      left.forEach((el, i) => { el.style.setProperty("--_i", Math.min(i, 3)); el.toggleAttribute("data-deep", i > 2); el.inert = i > 0; });
      this.no_.textContent = this.no || "No"; this.yes_.textContent = this.yes || "Yes"; this.none.textContent = this.empty || "That was the last one";
      this.none.hidden = !!left.length; this.no_.disabled = this.yes_.disabled = !left.length; this.back.disabled = !this._done.length;
    }
  }
  reflect(SharedSwipeDeck, ["label", "yes", "no", "empty"]);
