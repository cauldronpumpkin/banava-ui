  // Stars to give or to show. A shown one may be part full: 4.3 of 5.
  const ratingStyle = `
ui-rating{display:inline-grid;justify-items:start;gap:4px;max-width:100%;color:var(--ui-ink);font:400 var(--ui-text)/1.3 var(--ui-font);--_star:34px}
ui-rating[readonly]{--_star:20px;grid-auto-flow:column;align-items:center;justify-content:start;gap:8px}
ui-rating>[data-ui="label"]{margin:0 3px;font-weight:600}
ui-rating>[data-ui="label"]:empty{display:none}
ui-rating[readonly]>[data-ui="label"]{order:2;margin:0;font-weight:500}
ui-rating>[data-ui="stars"]{display:flex}
ui-rating [data-ui="star"]{all:unset;position:relative;box-sizing:border-box;flex:0 1 auto;display:grid;place-items:center;width:calc(var(--_star) + 16px);height:calc(var(--_star) + 16px);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-rating[readonly] [data-ui="star"]{width:calc(var(--_star) + 2px);height:calc(var(--_star) + 4px);cursor:auto}
ui-rating [data-ui="star"]>svg{display:block;width:var(--_star);height:var(--_star);overflow:visible;stroke-linejoin:round;transition:scale .3s ${look.ease}}
ui-rating svg [data-part="empty"]{fill:none;stroke:${look.mid};stroke-width:1.8}
ui-rating svg [data-part="full"]{fill:${look.ac};stroke:${look.ac};stroke-width:1.8;clip-path:inset(-2px calc(100% - var(--_full)*100%) -2px -2px);transition:clip-path .22s}
ui-rating [data-ui="star"]:active>svg{scale:.82}
ui-rating [data-ui="star"]:focus-visible{${look.focus};outline-offset:-3px;border-radius:${look.small}}
@media (prefers-reduced-motion:reduce){ui-rating *{transition:none!important}}`;

  class SharedRating extends UI {
    static observedAttributes = ["label", "value", "max", "readonly"];
    /** The outline of one, in a picture of 24 by 24. */
    shape() {
      const points = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 4.9 : 10.4, a = i * Math.PI / 5; return `${(12 + r * Math.sin(a)).toFixed(2)} ${(12.6 - r * Math.cos(a)).toFixed(2)}`; });
      return `M${points.join("L")}Z`;
    }
    build() {
      this.stars = this.part("div", "stars");
      this.labelText = this.part("div", "label");
      this.append(this.labelText, this.stars);
      this.stars.addEventListener("click", (e) => { const star = e.target.closest("button"); if (star) this.pick(+star.value); });
      this.stars.addEventListener("keydown", (e) => {
        const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
        if (!by || this.readonly) return;
        e.preventDefault();
        const to = Math.min(this.stars.childElementCount, Math.max(1, (+this.value || 0) + by));
        this.pick(to);
        this.stars.children[to - 1].focus();
      });
    }
    pick(value) {
      if (this.readonly) return;
      if (value === +this.value) value = 0; // The same star again takes the answer back.
      this.value = value || "";
      this.tell("change", { value });
    }
    draw() {
      const max = Math.min(10, Math.max(1, Math.round(this.num("max", 5)))), value = Math.min(max, Math.max(0, this.num("value", 0))), show = this.readonly, key = `${max} ${show}`;
      this.labelText.textContent = this.label;
      if (key !== this._key) {
        this._key = key;
        this.stars.replaceChildren(...Array.from({ length: max }, (_, i) => {
          const star = this.part(show ? "span" : "button", "star", show ? {} : { role: "radio", "aria-label": `${i + 1} of ${max}` });
          if (!show) star.value = i + 1;
          star.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path data-part="empty" d="${this.shape(i, max)}"/><path data-part="full" d="${this.shape(i, max)}"/></svg>`;
          return star;
        }));
      }
      this.stars.setAttribute("role", show ? "img" : "radiogroup");
      this.stars.setAttribute("aria-label", show ? `${value} of ${max}` : this.label || "Rating");
      [...this.stars.children].forEach((star, i) => {
        star.style.setProperty("--_full", Math.min(1, Math.max(0, value - i)));
        if (show) return;
        star.setAttribute("aria-checked", i + 1 === value);
        star.tabIndex = i + 1 === value || !value && !i ? 0 : -1;
      });
    }
  }
  reflect(SharedRating, ["label", "value", "max"], ["readonly"]);
