  // The parts of a whole around their figure, with a list of them below. A tap on either chooses a part.
  const donutStyle = `
ui-donut{display:block;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none}
ui-donut>[data-ui="plot"]{position:relative;display:grid;place-items:center;width:min(100%,var(--ui-chart-height,232px));margin:0 auto 18px;container-type:inline-size;touch-action:manipulation}
ui-donut svg{display:block;width:100%;overflow:visible}
ui-donut path{fill:none;stroke:var(--_tone);stroke-width:var(--_band);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:stroke-width .36s ${look.ease},stroke .2s}
ui-donut path[data-on]{stroke:${look.ac};stroke-width:var(--_thick)}
ui-donut [data-ui="text"]{position:absolute;inset:0;display:grid;align-content:center;justify-items:center;gap:1.6cqw;padding:0 22%;text-align:center;pointer-events:none}
ui-donut [data-ui="name"]{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:${look.quiet};font-size:max(14px,6.4cqw);line-height:1.2}
ui-donut [data-ui="figure"]{white-space:nowrap;${look.figure(40)};font-size:calc(var(--_size,18)*1cqw)}
ui-donut>[data-ui="legend"]{display:grid}
ui-donut [data-ui="part"]{all:unset;position:relative;box-sizing:border-box;display:grid;grid-template-columns:auto minmax(0,1fr) auto 3.2em;align-items:center;gap:12px;min-height:46px;padding:4px 10px;border-radius:${look.small};cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
ui-donut [data-ui="part"]+[data-ui="part"]{border-top:1px solid ${look.line}}
ui-donut [data-ui="part"]>i{width:18px;height:18px;border-radius:50%;background:var(--_tone);transition:scale .3s ${look.ease}}
ui-donut [data-ui="part"]>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-donut [data-ui="part"]>span~span{text-align:end}
ui-donut [data-ui="part"]>span:last-child{color:${look.quiet}}
ui-donut [data-ui="part"][aria-pressed="true"]{font-weight:${look.strong}}
ui-donut [data-ui="part"][aria-pressed="true"]>span:last-child{color:inherit}
ui-donut [data-ui="part"][aria-pressed="true"]>i{background:${look.ac};scale:1.2}
ui-donut [data-ui="part"]:active{background:var(--ui-fill)}
ui-donut [data-ui="part"]:focus-visible{${look.focus};outline-offset:-3px}
@media (prefers-reduced-motion:reduce){ui-donut *{transition:none!important}}`;

  class SharedDonut extends UI {
    static observedAttributes = ["label", "values", "names", "unit", "selected"];
    get values() { return this.hasAttribute("values") ? this.getAttribute("values").split(",").map((v) => Math.max(0, Number(v) || 0)) : []; }
    set values(values) { this.setAttribute("values", values.join(",")); }
    get selected() { const at = this.num("selected", -1); return at >= 0 && at < this.values.length ? at : this.values.indexOf(Math.max(...this.values)); }
    set selected(at) { this.setAttribute("selected", at); }
    build() {
      this.setAttribute("role", "group");
      this.plot = this.part("div", "plot");
      this.svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
      this.svg.setAttribute("aria-hidden", "true");
      const text = this.part("span", "text", { "aria-live": "polite" });
      this.figure = this.part("span", "figure");
      this.word = this.part("span", "name");
      text.append(this.figure, this.word);
      this.plot.append(this.svg, text);
      this.legend = this.part("div", "legend");
      this.append(this.plot, this.legend);
      this.svg.addEventListener("click", (e) => { const at = [...this.svg.children].indexOf(e.target.closest("[data-at]")); if (at >= 0) this.choose(+this.svg.children[at].dataset.at); });
      this.legend.addEventListener("click", (e) => { const part = e.target.closest("button"); if (part) this.choose(+part.dataset.at); });
    }
    choose(at) {
      if (at === this.selected) return;
      this.selected = at;
      this.tell("change", { selected: at, value: this.values[at] });
    }
    /** Shades of one colour, the largest part the strongest, so the parts stay calm together. */
    /** From dark to light, all of them clear of the page: the lightest keeps most of its strength. */
    tone(rank, count) { const t = count < 2 ? 0 : rank / (count - 1); return `color-mix(in oklab,color-mix(in oklab,var(--ui-ink) ${Math.round(34 - t * 34)}%,${look.mid}) ${Math.round(100 - t * 40)}%,${look.page})`; }
    /** The lines of the parts, on the shape the set draws rings on. */
    paint(shares, at) {
      const f = (p) => p.map((v) => v.toFixed(2)).join(" "), many = shares.filter(Boolean).length > 1, air = many ? (this.air || 1.1) / 200 : 0;
      this.svg.setAttribute("viewBox", "0 0 200 200");
      this.svg.style.setProperty("--_band", look.band);
      this.svg.style.setProperty("--_thick", look.thick);
      let from = 0;
      return shares.map((share) => {
        const a = from + Math.min(air, share / 3), b = from + share - Math.min(air, share / 3), steps = Math.max(2, Math.ceil(share * 180)), stops = Array.from({ length: steps + 1 }, (_, i) => a + (b - a) * i / steps);
        // A shape with corners needs a stop at each of them.
        if (look.corners) for (let i = Math.ceil(a * look.corners); i < b * look.corners; i++) stops.push(i / look.corners);
        from += share;
        return share ? `M${stops.sort((x, y) => x - y).map((t) => f(look.ring(t))).join("L")}` : "";
      });
    }
    draw() {
      const values = this.values, total = values.reduce((sum, v) => sum + v, 0), at = this.selected, names = (this.getAttribute("names") || "").split(",").map((name) => name.trim());
      const word = this.unit, before = /^[€$£¥₹]$/.test(word), tight = before || /^[°%]$/.test(word), say = (v) => `${before ? word : ""}${v.toLocaleString()}${before || !word ? "" : tight ? word : ` ${word}`}`;
      const share = (v) => total ? Math.round(v / total * 100) : 0, order = values.map((_, i) => i).sort((a, b) => values[b] - values[a]), rank = (i) => order.indexOf(i);
      if (this.legend.childElementCount !== values.length) {
        this._fresh = true;
        this.legend.replaceChildren(...values.map((_, i) => { const part = this.part("button", "part"); part.dataset.at = i; part.append(...["i", "span", "span", "span"].map((tag) => doc.createElement(tag))); return part; }));
        this.svg.replaceChildren(...values.map((_, i) => { const path = doc.createElementNS("http://www.w3.org/2000/svg", "path"); path.dataset.at = i; path.setAttribute("pathLength", 1); return path; }));
      }
      [...this.legend.children].forEach((part, i) => {
        const [, name, value, percent] = part.children;
        name.textContent = names[i] || i + 1;
        value.textContent = say(values[i]);
        percent.textContent = `${share(values[i])}%`;
        part.style.setProperty("--_tone", this.tone(rank(i), values.length));
        part.setAttribute("aria-pressed", i === at);
      });
      const lines = this.paint(values.map((v) => total ? v / total : 0), at);
      for (const path of this.svg.children) {
        const i = +path.dataset.at;
        if (lines[i] !== undefined) path.setAttribute("d", lines[i]);
        path.style.setProperty("--_tone", this.tone(rank(i), values.length));
        path.toggleAttribute("data-on", i === at);
      }
      // The chosen part lies over its neighbours.
      const on = this.svg.querySelector("[data-on]");
      if (on && on !== this.svg.lastElementChild) this.svg.append(on);
      const shown = `${share(values[at] || 0)}%`;
      this.figure.textContent = shown;
      this.word.textContent = names[at] || "";
      this.setAttribute("aria-label", `${this.label || "Parts"}: ${say(total)}`);
      if (this._fresh && !calm.matches && this.svg.animate) this.open();
      this._fresh = false;
    }
    /** At first the parts are drawn one after the other, all the way round. */
    open() {
      this.svg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
      for (const path of this.svg.children) path.animate([{ strokeDasharray: "0 2" }, { strokeDasharray: "1 2" }], { duration: 640, easing: "cubic-bezier(.3,.8,.3,1)" });
    }
  }
  reflect(SharedDonut, ["label", "names", "unit"]);
