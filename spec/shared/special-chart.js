  // Charts for special jobs: radar, scatter, candles, funnel, treemap and flow. A tap on a part reads it.
  const specialChartStyle = `
ui-special-chart{position:relative;display:grid;gap:10px;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);font-variant-numeric:tabular-nums;${STILL}}
ui-special-chart>[data-ui="head"]{display:flex;justify-content:space-between;align-items:baseline;gap:12px;min-height:26px}
ui-special-chart [data-ui="head"]>b{${look.title(20)}}
ui-special-chart [data-ui="head"]>span{color:${look.quiet};text-align:end}
ui-special-chart>svg{display:block;width:100%;overflow:visible;font:15px var(--ui-font)}
ui-special-chart text{fill:${look.quiet}}
ui-special-chart text[data-in]{fill:var(--ui-ink);font-size:16px;pointer-events:none}
ui-special-chart [data-part="grid"]{fill:none;stroke:${look.line};stroke-width:1.2}
ui-special-chart [data-i]{cursor:pointer;outline:0;transition:opacity .25s}
ui-special-chart [data-i]:focus-visible{stroke:var(--ui-ink);stroke-width:2.5}
ui-special-chart[data-some] [data-i]:not([data-on]){opacity:.5}
ui-special-chart [data-part="area"]{fill:${look.ac};fill-opacity:.16;stroke:${look.ac};stroke-width:2.5;stroke-linejoin:round}
ui-special-chart [data-part="area"][data-second]{fill:none;stroke:var(--ui-ink);stroke-width:2;stroke-dasharray:2 6;stroke-linecap:round}
ui-special-chart [data-part="dot"]{fill:${look.ac}}
ui-special-chart [data-part="up"]{fill:${look.page};stroke:${look.ac};stroke-width:2}
ui-special-chart [data-part="down"]{fill:var(--ui-ink);stroke:var(--ui-ink);stroke-width:2}
ui-special-chart [data-part="hit"]{fill:transparent}`;

  class SharedSpecialChart extends UI {
    static observedAttributes = ["type", "label", "unit", "x", "y", "max"];
    /**
     * radar: [{ name, value, second }] of `max`; scatter: [{ name, x, y, size }]; candles: [{ name, open, high, low, close }];
     * funnel and treemap: [{ name, value }]; flow: [{ from, to, value }]
     */
    get data() { if (this._data) return this._data; const own_ = this.querySelector(':scope>script[type="application/json"]'); try { return own_ ? JSON.parse(own_.textContent) : []; } catch { console.error("<ui-special-chart> can't read its data"); return []; } }
    set data(list) { this._data = list; if (this._ready) this.draw(); }
    build() {
      this.heading = h("b"); this.said = h("span", "", { "aria-live": "polite" }); this.append(h("div", "head", {}, this.heading, this.said));
      const tap = (e) => { const g = e.target.closest?.("[data-i]"); this.pick(g ? +g.dataset.i : -1); };
      this.addEventListener("click", tap); this.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(e); } });
    }
    n(v) { return `${(+v).toLocaleString()}${this.unit ? ` ${this.unit}` : ""}`; }
    pick(i) {
      if (i === this._on) i = -1;
      this._on = i; const d = this._list[i];
      this.flag("data-some", !!d); this.svg.querySelectorAll("[data-i]").forEach((g) => g.toggleAttribute("data-on", +g.dataset.i === i));
      this.said.textContent = d ? this._words(d) : this._rest || "";
      if (d) this.tell("change", { index: i, item: d });
    }
    draw() {
      const type = this.type || "radar", data = this._list = this.data, on = (i, words) => `data-i="${i}" role="button" tabindex="0" aria-label="${safe(words)}"`, cut = (s, n) => s.length > n ? `${s.slice(0, n - 1)}…` : s;
      let out = "", W = 340, H = 250; this._rest = ""; if (!data.length) return; this._words = (d) => `${d.name}: ${this.n(d.value)}`;
      if (type === "radar") {
        H = 290; const top = this.num("max", 0) || Math.max(...data.map((d) => Math.max(d.value, d.second || 0))), n = data.length, at = (i, p) => [170 + 104 * p * Math.sin(i / n * 2 * Math.PI), 146 - 104 * p * Math.cos(i / n * 2 * Math.PI)], poly = (f) => data.map((d, i) => at(i, f(d)).map((v) => v.toFixed(1)).join(" ")).join("L");
        for (const p of [.25, .5, .75, 1]) out += `<path data-part="grid" d="M${poly(() => p)}Z"/>`;
        data.forEach((d, i) => { const [x, y] = at(i, 1); out += `<path data-part="grid" d="M170 146L${x} ${y}"/>`; });
        if (data.some((d) => d.second != null)) out += `<path data-part="area" data-second d="M${poly((d) => (d.second || 0) / top)}Z"/>`;
        out += `<path data-part="area" d="M${poly((d) => d.value / top)}Z"/>`;
        data.forEach((d, i) => { const [x, y] = at(i, d.value / top), [a, b] = at(i, 1.13); out += `<g ${on(i, this._words(d))}><circle data-part="hit" cx="${x}" cy="${y}" r="20"/><circle data-part="dot" cx="${x}" cy="${y}" r="5"/><text x="${a}" y="${b + 5}" text-anchor="${Math.abs(a - 170) < 12 ? "middle" : a > 170 ? "start" : "end"}">${safe(d.name)}</text></g>`; });
        this._words = (d) => `${d.name}: ${this.n(d.value)}${d.second != null ? `, before ${this.n(d.second)}` : ""}`;
      } else if (type === "scatter" || type === "candles") {
        const nice = (lo, hi) => { const step = 10 ** Math.floor(Math.log10((hi - lo) / 3 || 1)), s = [1, 2, 5, 10].map((k) => k * step).find((k) => (hi - lo) / k <= 4.5); const a = Math.floor(lo / s) * s, b = Math.ceil(hi / s) * s; return { a, b, all: Array.from({ length: Math.round((b - a) / s) + 1 }, (_, i) => +(a + i * s).toFixed(6)) }; };
        const candle = type === "candles", ys = nice(Math.min(...data.map((d) => candle ? d.low : d.y)), Math.max(...data.map((d) => candle ? d.high : d.y))), xs = candle ? null : nice(Math.min(...data.map((d) => d.x)), Math.max(...data.map((d) => d.x))), left = 40, low = H - 44, X = (v) => left + (v - xs.a) / (xs.b - xs.a) * (W - left - 12), Y = (v) => low - (v - ys.a) / (ys.b - ys.a) * (low - 10);
        ys.all.forEach((v) => { out += `<path data-part="grid" d="M${left} ${Y(v)}H${W}"/><text x="${left - 8}" y="${Y(v) + 5}" text-anchor="end">${v.toLocaleString()}</text>`; });
        if (candle) {
          const s = (W - left) / data.length, w = Math.min(16, s * .56); data.forEach((d, i) => { const x = left + s * (i + .5), up = d.close >= d.open; out += `<g ${on(i, `${d.name}: ${d.open} to ${d.close}`)}><rect data-part="hit" x="${x - s / 2}" y="0" width="${s}" height="${low}"/><path d="M${x} ${Y(d.high)}V${Y(d.low)}" stroke="${up ? look.ac : "var(--ui-ink)"}" stroke-width="2" stroke-linecap="round"/><rect data-part="${up ? "up" : "down"}" x="${x - w / 2}" y="${Y(Math.max(d.open, d.close))}" width="${w}" height="${Math.max(2, Math.abs(Y(d.open) - Y(d.close)))}" rx="3.500"/></g>`; });
          [0, data.length >> 1, data.length - 1].forEach((i, k) => { if (data[i]) out += `<text x="${left + (W - left) / data.length * (i + .5)}" y="${low + 22}" text-anchor="${k === 2 ? "end" : k ? "middle" : "start"}">${safe(data[i].name)}</text>`; });
          this._words = (d) => `${d.name}: ${d.open} to ${d.close}`; this._rest = "outline up, solid down";
        } else {
          xs.all.forEach((v) => { out += `<text x="${X(v)}" y="${low + 22}" text-anchor="middle">${v.toLocaleString()}</text>`; });
          out += `<text x="${W}" y="${H - 2}" text-anchor="end">${safe(this.x)}</text>`;
          data.forEach((d, i) => { out += `<g ${on(i, `${d.name}: ${d.x}, ${d.y}`)}><circle data-part="hit" cx="${X(d.x)}" cy="${Y(d.y)}" r="18"/><circle data-part="dot" cx="${X(d.x)}" cy="${Y(d.y)}" r="${d.size || 6}" fill-opacity=".8" stroke="${look.page}" stroke-width="1.500"/></g>`; });
          this._words = (d) => `${d.name}: ${d.x} ${this.x}, ${d.y} ${this.y}`; this._rest = this.y;
        }
      } else if (type === "funnel") {
        const top = data[0]?.value || 1, high = 46, gap = 5; H = data.length * (high + gap); data.forEach((d, i) => { const w = Math.max(.05, d.value / top) * W; out += `<g ${on(i, `${d.name}: ${this.n(d.value)}`)}><rect data-part="hit" x="0" y="${i * (high + gap)}" width="${W}" height="${high}"/><rect x="${(W - w) / 2}" y="${i * (high + gap)}" width="${w}" height="${high}" rx="14" style="fill:color-mix(in oklab,${look.ac} ${Math.round(34 - i * 22 / Math.max(1, data.length - 1))}%,${look.page})"/><text data-in ${`${d.name} ${d.value}`.length * 8.6 > w ? `x="${(W + w) / 2 + 10}"` : `x="${W / 2}" text-anchor="middle"`} y="${i * (high + gap) + 28.5}">${safe(d.name)}  ${(+d.value).toLocaleString()}</text></g>`; });
        this._words = (d) => { const i = data.indexOf(d); return i ? `${Math.round(d.value / data[i - 1].value * 100)} % of ${data[i - 1].name.toLowerCase()}` : this.n(d.value); };
      } else if (type === "treemap") {
        const all = data.map((d, i) => ({ d, i, v: d.value })).sort((a, b) => b.v - a.v), sum = all.reduce((s, o) => s + o.v, 0), boxes = [];
        const cutUp = (list, x, y, w, H_) => { if (list.length === 1) { boxes.push({ ...list[0], x, y, w, h: H_ }); return; } const total = list.reduce((s, o) => s + o.v, 0); let acc = 0, k = 0; while (k < list.length - 1 && (acc + list[k].v <= total / 2 || !k)) acc += list[k++].v; const p = acc / total; if (w > H_) { cutUp(list.slice(0, k), x, y, w * p, H_); cutUp(list.slice(k), x + w * p, y, w * (1 - p), H_); } else { cutUp(list.slice(0, k), x, y, w, H_ * p); cutUp(list.slice(k), x, y + H_ * p, w, H_ * (1 - p)); } };
        cutUp(all, 0, 0, W, H); const big = all[0].v;
        boxes.forEach((b) => { out += `<g ${on(b.i, this._words(b.d))}><rect x="${b.x + 2}" y="${b.y + 2}" width="${b.w - 4}" height="${b.h - 4}" rx="12" style="fill:color-mix(in oklab,${look.ac} ${Math.round(8 + 28 * b.v / big)}%,${look.page})"/>${b.w > 54 && b.h > 30 ? `<text data-in x="${b.x + 13}" y="${b.y + 25}">${safe(cut(b.d.name, Math.floor((b.w - 18) / 7.8)))}</text>${b.h > 54 ? `<text x="${b.x + 13}" y="${b.y + 44}" style="fill:var(--ui-ink)">${Math.round(b.v / sum * 100)} %</text>` : ""}` : ""}</g>`; });
      } else if (type === "flow") {
        H = 260; const from = [...new Set(data.map((d) => d.from))], to = [...new Set(data.map((d) => d.to))], sum = data.reduce((s, d) => s + +d.value, 0), side = (names, key, x) => { const gap = 16, k = (H - gap * (Math.max(from.length, to.length) - 1)) / sum, used = names.length - 1; let y = (H - sum * k - used * gap) / 2; return Object.fromEntries(names.map((n) => { const v = data.filter((d) => d[key] === n).reduce((s, d) => s + +d.value, 0), o = { x, y, h: v * k, at: y, k, v }; y += v * k + gap; return [n, o]; })); };
        const L = side(from, "from", 0), R = side(to, "to", W - 9);
        data.forEach((d, i) => { const a = L[d.from], b = R[d.to], t = d.value * a.k, y0 = a.at + t / 2, y1 = b.at + t / 2; a.at += t; b.at += t; out += `<path ${on(i, `${d.from} to ${d.to}: ${this.n(d.value)}`)} d="M10 ${y0}C${W / 2} ${y0} ${W / 2} ${y1} ${W - 10} ${y1}" style="fill:none;stroke:color-mix(in oklab,${look.ac} 24%,${look.page});stroke-width:${t}"/>`; });
        for (const [names, end] of [[L, 0], [R, 1]]) for (const n in names) { const o = names[n]; out += `<rect x="${o.x}" y="${o.y}" width="9" height="${o.h}" rx="4.500" style="fill:${end ? look.ac : "var(--ui-ink)"}"/><text data-in x="${end ? W - 18 : 18}" y="${o.y + o.h / 2 + 5}" text-anchor="${end ? "end" : "start"}">${safe(n)}</text>`; }
        this._words = (d) => `${d.from} to ${d.to}: ${this.n(d.value)}`;
      }
      const next = art("plot", `0 0 ${W} ${H}`, out); next.removeAttribute("aria-hidden"); next.setAttribute("role", "group");
      if (this.svg) this.svg.replaceWith(next); else this.append(next);
      this.svg = next; this._on = -1; this.flag("data-some", false);
      this.heading.textContent = this.label; this.said.textContent = this._rest; this.setAttribute("aria-label", this.label || type); this.setAttribute("role", "group");
      if (!this._shown) { this._shown = true; [...next.querySelectorAll("[data-i]")].forEach((g, i) => move(g, [{ opacity: 0 }, { opacity: 1 }], 420, { delay: i * 35, fill: "backwards" })); }
    }
  }
  reflect(SharedSpecialChart, ["type", "label", "unit", "x", "y", "max"]);
