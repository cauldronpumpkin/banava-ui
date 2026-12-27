  // A year of days, a square each, darker the more was done. It opens at today's end; a tap reads a day.
  const yearStyle = `
ui-year{position:relative;display:grid;gap:10px;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);font-variant-numeric:tabular-nums;${STILL}}
ui-year [data-ui="head"]{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
ui-year [data-ui="head"]>b{${look.title(20)}}
ui-year [data-ui="head"]>span{color:${look.quiet}}
ui-year [data-ui="roll"]{all:unset;display:block;overflow:auto hidden;scrollbar-width:none;margin:0 -4px;padding:0 4px;touch-action:pan-x pan-y}
ui-year [data-ui="roll"]:focus-visible{${look.focus};border-radius:8px}
ui-year svg{display:block;overflow:visible;font:14px var(--ui-font);cursor:pointer}
ui-year svg text{fill:${look.quiet}}
ui-year svg [data-day]{fill:var(--_nf)}
ui-year svg [data-ui="pick"]{fill:none;stroke:var(--ui-ink);stroke-width:2}
ui-year [data-ui="key"]{display:flex;align-items:center;justify-content:flex-end;gap:4px;color:${look.quiet};font-size:14px}
ui-year [data-ui="key"]>svg{width:92px;height:18px;margin:0 4px}`;

  class SharedYear extends UI {
    static observedAttributes = ["label", "to", "unit", "max", "values", "weeks"];
    /** Amounts by day: { "2027-05-03": 2 }. */
    get days() { if (this._days) return this._days; return Object.fromEntries((this.getAttribute("values") || "").split(",").map((p) => p.trim().split(":")).filter((p) => p[1]).map(([d, v]) => [d, +v])); }
    set days(all) { this._days = all; if (this._ready) this.draw(); }
    build() {
      this.heading = h("b"); this.said = h("span", "", { "aria-live": "polite" });
      this.roll = h("div", "roll", { tabindex: 0, role: "group" });
      this.key = h("div", "key", { "aria-hidden": "true" });
      this.append(h("div", "head", {}, this.heading, this.said), this.roll, this.key);
      this.roll.addEventListener("click", (e) => { const d = e.target.closest?.("[data-day]"); if (d) this.pick(d.dataset.day); });
      this.roll.addEventListener("keydown", (e) => { const by = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[e.key]; if (by) { e.preventDefault(); this.pick(dayPlus(this._at || this.last, by)); } });
      new ResizeObserver(() => { if (this.roll.clientWidth && !this._seen) { this._seen = true; this.roll.scrollLeft = 1e5; } }).observe(this.roll);
    }
    get last() { return this.to || dayText(new Date()); }
    /** One day's mark, `part` from 0 to 1, in a square of 16. */
    mark(x, y, part) { return `x="${x}" y="${y}" width="16" height="16" rx="4.5" style="--_nf:${this.tone(part)}"`; }
    tag() { return "rect"; }
    tone(part) { return part > 0 ? `color-mix(in oklab,${look.ac} ${[34, 56, 78, 100][Math.min(3, Math.floor(part * 3.999))]}%,${look.page})` : look.slot; }
    pick(day) { if (day > this.last || day < this._first) return; this._at = day; this.say(); this.tell("change", { value: day, amount: this.days[day] || 0 }); }
    say() {
      const d = this._at, v = d && this.days[d], n = this._sum;
      this.said.textContent = d ? `${dayName(d, { weekday: "short", day: "numeric", month: "short" })}: ${v ? `${v} ${this.unit}` : "nothing"}` : `${n.toLocaleString()} ${this.unit || "in all"}`;
      const on = this.svg?.querySelector(`[data-day="${d}"]`), ring = this.svg?.querySelector('[data-ui="pick"]');
      if (on && ring) { ring.setAttribute("transform", `translate(${on.dataset.x} ${on.dataset.y})`); ring.removeAttribute("visibility"); }
    }
    draw() {
      const days = this.days, all = Object.values(days), top = this.num("max", 0) || Math.max(1, ...all), last = this.last, weeks = this.num("weeks", 53), end = dayFrom(last), over = (end.getDay() - weekStart() + 7) % 7, first = this._first = dayPlus(last, -over - (weeks - 1) * 7), step = 20;
      this._sum = all.reduce((s, v) => s + v, 0);
      let out = "", month = "";
      for (let i = 0; i < weeks * 7; i++) {
        const day = dayPlus(first, i); if (day > last) break;
        const x = Math.floor(i / 7) * step, y = 24 + i % 7 * step;
        if (i % 7 === 0 && day.slice(0, 7) !== month) { const was = month; month = day.slice(0, 7); if ((was || day.slice(8) < "15") && x < (weeks - 1) * step) out += `<text x="${x}" y="12">${safe(dayName(day, { month: "short" }))}</text>`; }
        out += `<${this.tag()} data-day="${day}" data-x="${x}" data-y="${y}" ${this.mark(x, y, (days[day] || 0) / top)}/>`;
      }
      this.svg = art("", `0 0 ${weeks * step - 4} ${24 + 7 * step}`, `${out}<rect data-ui="pick" visibility="hidden" x="-1.500" y="-1.500" width="19" height="19" rx="6"/>`);
      this.svg.setAttribute("width", weeks * step - 4); this.svg.setAttribute("height", 24 + 7 * step);
      this.svg.removeAttribute("aria-hidden");
      this.svg.setAttribute("role", "img"); this.svg.setAttribute("aria-label", `${this.label}: ${this._sum} ${this.unit} in ${weeks} weeks`);
      this.roll.replaceChildren(this.svg);
      this.heading.textContent = this.label;
      this.key.replaceChildren("Less", art("", "0 0 92 18", [0, .1, .4, .7, 1].map((p, i) => `<${this.tag()} data-day="" ${this.mark(i * 19, 1, p)}/>`).join("")), "More");
      if (this._seen) this.roll.scrollLeft = 1e5;
      this.say();
    }
  }
  reflect(SharedYear, ["label", "to", "unit", "max", "values", "weeks"]);
