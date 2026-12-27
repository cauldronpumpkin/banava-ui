  // A half dial with a needle. Zones say in words what a value means, so colour is never the only sign.
  const gaugeStyle = `
ui-gauge{position:relative;display:grid;justify-items:center;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);font-variant-numeric:tabular-nums;text-align:center}
ui-gauge>svg{display:block;width:min(100%,300px);overflow:visible}
ui-gauge path{fill:none;stroke-width:16}
ui-gauge [data-part="way"]{stroke:${look.slot}}
ui-gauge [data-part="on"]{stroke:var(--_tone,${look.ac})}
ui-gauge [data-part="needle"]{transform-origin:110px 110px;rotate:calc(var(--_part,0)*180deg - 90deg);transition:rotate .8s ${look.ease}}
ui-gauge [data-part="needle"]>*{fill:var(--ui-ink)}
ui-gauge>[data-ui="figure"]{margin-top:6px;${look.figure(46)}}
ui-gauge>[data-ui="figure"]>small{font-size:19px;letter-spacing:0;color:${look.quiet}}
ui-gauge>[data-ui="zone"]{margin-top:6px;font-size:17px;color:var(--_tone,inherit)}
ui-gauge>[data-ui="zone"]:empty{display:none}
ui-gauge>[data-ui="label"]{margin-top:2px;color:${look.quiet}}
ui-gauge>[data-ui="ends"]{display:flex;justify-content:space-between;width:min(100%,300px);margin-top:-2px;color:${look.quiet};font-size:14px}
ui-gauge [data-ui="ends"]>*{width:17%;text-align:center}
@media (prefers-reduced-motion:reduce){ui-gauge *{transition:none!important}}`;

  class SharedGauge extends UI {
    static observedAttributes = ["label", "value", "min", "max", "unit", "zones"];
    build() {
      this.setAttribute("role", "meter");
      this.svg = art("dial", "0 0 220 122");
      this.ends = h("div", "ends", {}, h("span"), h("span")); this.figure = h("div", "figure", {}, h("span")); this.zone = h("div", "zone"); this.labelText = h("div", "label");
      this.append(this.svg, this.ends, this.figure, this.zone, this.labelText);
    }
    arc(from, to, r = 96) { const at = (t) => `${(110 - r * Math.cos(t * Math.PI)).toFixed(2)} ${(110 - r * Math.sin(t * Math.PI)).toFixed(2)}`; return `M${at(from)}A${r} ${r} 0 0 1 ${at(to)}`; }
    needle() { return '<path data-part="hand" d="M107.500 108L110 30l2.500 78z" style="stroke:none"/><circle cx="110" cy="110" r="8"/>'; }
    draw() {
      const low = this.num("min", 0), high = this.num("max", 100), value = clamp(this.num("value", low), low, high), part = (v) => clamp((v - low) / (high - low || 1), 0, 1);
      // zones="40 good Quiet, 70 warn Loud, 100 bad Harmful": each up to its number.
      let from = low;
      const zones = (this.zones || "").split(",").map((z) => /^\s*([\d.-]+)\s+(good|warn|bad|main)?\s*(.*)$/.exec(z)).filter(Boolean).map(([, to, tone, name]) => { const z = { from, to: +to, tone, name }; from = +to; return z; });
      const on = zones.find((z) => value <= z.to) || zones.at(-1), colour = { good: look.good, warn: look.warn, bad: look.bad };
      if (this._zones !== this.zones + low + high) {
        this._zones = this.zones + low + high;
        const gap = .012;
        this.svg.innerHTML = `${zones.length ? zones.map((z, i) => `<path data-part="way" data-i="${i}" d="${this.arc(part(z.from) + (i ? gap : 0), part(z.to) - (i < zones.length - 1 ? gap : 0))}"/>`).join("") : `<path data-part="way" d="${this.arc(0, 1)}"/><path data-part="on" pathLength="1" d="${this.arc(0, 1)}"/>`}<g data-part="needle">${this.needle()}</g>`;
      }
      this.svg.querySelectorAll("[data-i]").forEach((p, i) => { p.style.stroke = zones[i] === on ? colour[on.tone] || look.ac : ""; });
      this.svg.querySelector('[data-part="on"]')?.setAttribute("stroke-dasharray", `${part(value)} 2`);
      this.style.setProperty("--_part", part(value));
      if (on) this.style.setProperty("--_tone", colour[on.tone] || "inherit"); else this.style.removeProperty("--_tone");
      roll(this.figure.firstChild, value.toLocaleString());
      this.figure.querySelector("small")?.remove(); if (this.unit) this.figure.append(h("small", "", {}, ` ${this.unit}`));
      this.zone.textContent = on?.name || ""; this.labelText.textContent = this.label;
      const [a, b] = this.ends.children; a.textContent = low; b.textContent = high;
      for (const [k, v] of [["label", this.label || "Gauge"], ["valuemin", low], ["valuemax", high], ["valuenow", value], ["valuetext", `${value} ${this.unit}${on?.name ? `, ${on.name}` : ""}`]]) this.setAttribute(`aria-${k}`, v);
    }
  }
  reflect(SharedGauge, ["label", "value", "min", "max", "unit", "zones"]);
