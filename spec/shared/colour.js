  // A colour: swatches first, and a free choice that opens under them.
  const colourStyle = `
ui-colour{position:relative;display:grid;gap:10px;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);${STILL}}
ui-colour [data-ui="label"]:empty{display:none}
ui-colour [data-ui="label"]{margin:0 3px}
ui-colour [data-ui="swatches"]{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;justify-items:center}
ui-colour [data-ui="swatch"]{${HIT};position:relative;display:grid;place-items:center;width:50px;height:50px;color:var(--_on)}
ui-colour [data-ui="swatch"]::before{content:"";position:absolute;inset:5px;border-radius:${look.small};background:var(--_c);box-shadow:inset 0 0 0 1px rgb(128 128 128/.4);transition:inset .3s ${look.ease}}
ui-colour [data-ui="swatch"]::after{content:"";position:relative;width:22px;height:22px;${SIGN};scale:0;transition:scale .3s ${look.ease}}
ui-colour [data-ui="swatch"][aria-checked="true"]::before{inset:1px}
ui-colour [data-ui="swatch"][aria-checked="true"]::after{scale:1}
ui-colour [data-ui="swatch"]:focus-visible{${look.focus};border-radius:${look.small}}
ui-colour [data-ui="own"]{${HIT};display:flex;align-items:center;gap:12px;min-height:54px;padding:0 16px 0 10px}
${look.knob('ui-colour [data-ui="own"]')}
ui-colour [data-ui="own"]{border-radius:${look.round}}
ui-colour [data-ui="own"]>i{width:34px;height:34px;border-radius:${look.small};background:var(--_c);box-shadow:inset 0 0 0 1px rgb(128 128 128/.4)}
ui-colour [data-ui="own"]>span{flex:1}
ui-colour [data-ui="own"]>b{font-weight:${look.plain};color:${look.quiet};font-variant-numeric:tabular-nums}
ui-colour [data-ui="own"]::after{content:"";width:20px;height:20px;${SIGN};transition:rotate .3s ${look.ease}}
ui-colour [data-ui="own"][aria-expanded="true"]::after{rotate:180deg}
ui-colour [data-ui="free"]{display:grid;gap:14px;padding-top:4px}
ui-colour [data-ui="free"][hidden]{display:none}
ui-colour [data-ui="field"]{${HIT};position:relative;height:170px;border-radius:${look.round};background:linear-gradient(transparent,#000),linear-gradient(90deg,#fff,transparent),hsl(var(--_nh) 100% 50%);touch-action:none}
ui-colour [data-ui="hue"]{${HIT};position:relative;height:44px;touch-action:none}
ui-colour [data-ui="hue"]::before{content:"";position:absolute;inset:9px 0;border-radius:13px;background:linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00) content-box;padding:0;box-shadow:inset 0 0 0 1px rgb(128 128 128/.4);filter:saturate(.72) brightness(.94)}
ui-colour [data-ui="dot"]{position:absolute;width:30px;height:30px;margin:-15px;box-sizing:border-box;border-radius:50%;border:4px solid #fff;box-shadow:0 0 0 1.5px #0009,inset 0 0 0 1px #0006;pointer-events:none}
ui-colour :is([data-ui="field"],[data-ui="hue"]):focus-visible{${look.focus}}
@media (prefers-reduced-motion:reduce){ui-colour *,ui-colour *::before,ui-colour *::after{transition:none!important}}`;

  class SharedColour extends UI {
    static observedAttributes = ["label", "value", "colours", "fixed"];
    build() {
      this.setAttribute("role", "group");
      this.labelText = h("div", "label");
      this.list = h("div", "swatches", { role: "radiogroup" });
      this.own = h("button", "own", { icon: "down", "aria-expanded": "false" }, h("i"), h("span", "", {}, "Another colour"), h("b"));
      this.field = h("div", "field", { role: "slider", tabindex: 0, "aria-label": "Strength and lightness" }, h("span", "dot"));
      this.hue = h("div", "hue", { role: "slider", tabindex: 0, "aria-label": "Colour", "aria-valuemin": 0, "aria-valuemax": 360 }, h("span", "dot"));
      this.free = h("div", "free", { hidden: true }, this.field, this.hue);
      this.append(this.labelText, this.list, this.own, this.free);
      this.own.addEventListener("click", () => { const open = this.free.hidden; this.free.hidden = !open; this.own.setAttribute("aria-expanded", open); if (open) look.arrive(this.free); });
      this.list.addEventListener("click", (e) => { const s = e.target.closest("button"); if (s) this.take(s.value); });
      const on = (el, go) => { const at = (e) => { const b = el.getBoundingClientRect(); go(clamp((e.clientX - b.left) / b.width, 0, 1), clamp((e.clientY - b.top) / b.height, 0, 1)); }; el.addEventListener("pointerdown", at); drag(el, { move: at, up: () => this.tell("change", { value: this.value }), slack: 0 }); };
      on(this.field, (x, y) => this.set3(this._hsv[0], x, 1 - y));
      on(this.hue, (x) => this.set3(Math.min(359.9, x * 360), this._hsv[1] || .6, this._hsv[2] || .7));
      const keys = (el, go) => el.addEventListener("keydown", (e) => { const by = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (by) { e.preventDefault(); go(...by); this.tell("change", { value: this.value }); } });
      keys(this.field, (x, y) => this.set3(this._hsv[0], clamp(this._hsv[1] + x * .04, 0, 1), clamp(this._hsv[2] + y * .04, 0, 1)));
      keys(this.hue, (x, y) => this.set3((this._hsv[0] + (x || y) * 6 + 360) % 360, this._hsv[1], this._hsv[2]));
    }
    take(value) { if (value === this.value) return; this.value = value; this.tell("change", { value }); }
    set3(H, s, v) {
      const f = (n) => { const k = (n + H / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, "0"); };
      this._mine = true; this._hsv = [H, s, v];
      this.value = `#${f(5)}${f(3)}${f(1)}`;
      this._mine = false;
    }
    draw() {
      const list = (this.colours || "#1f2326,#5b6770,#8a5a44,#a8452f,#b07a2a,#4f7a4a,#2f6f6b,#2a5d8f,#44508f,#6d4a7e,#8f4562,#c9c4b8").split(",").map((c) => c.trim().toLowerCase()), value = (/^#[0-9a-f]{6}$/i.test(this.value) ? this.value : list[0]).toLowerCase();
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16) / 255), light = .2126 * r + .7152 * g + .0722 * b;
      if (!this._mine) { const v = Math.max(r, g, b), d = v - Math.min(r, g, b); this._hsv = [d ? 60 * ((v === r ? (g - b) / d + 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4) % 6) : this._hsv?.[0] || 0, v ? d / v : 0, v]; }
      const [H, s, v] = this._hsv;
      this.labelText.textContent = this.label;
      this.setAttribute("aria-label", this.label || "Colour");
      if (this._list !== list.join()) { this._list = list.join(); this.list.replaceChildren(...list.map((c) => { const el = h("button", "swatch", { role: "radio", value: c, "aria-label": c, icon: "check" }), l = [1, 3, 5].reduce((sum, i, k) => sum + parseInt(c.slice(i, i + 2), 16) / 255 * [.2126, .7152, .0722][k], 0); el.style.setProperty("--_c", c); el.style.setProperty("--_on", l > .55 ? "#111" : "#fff"); return el; })); }
      [...this.list.children].forEach((el) => el.setAttribute("aria-checked", el.value === value && !!this.value));
      this.own.hidden = this.fixed;
      this.own.style.setProperty("--_c", value);
      this.own.querySelector("b").textContent = value.toUpperCase();
      this.style.setProperty("--_nh", H.toFixed(1));
      const [d1, d2] = [this.field.firstChild, this.hue.firstChild];
      d1.style.left = `${s * 100}%`; d1.style.top = `${(1 - v) * 100}%`; d1.style.background = value;
      d2.style.left = `clamp(15px,${H / 3.6}%,calc(100% - 15px))`; d2.style.top = "50%"; d2.style.background = `hsl(${H} 72% 47%)`;
      this.hue.setAttribute("aria-valuenow", Math.round(H)); this.field.setAttribute("aria-valuetext", value); this.field.setAttribute("aria-valuenow", Math.round(v * 100)); this.toggleAttribute("data-light", light > .55);
    }
  }
  reflect(SharedColour, ["label", "value", "colours"], ["fixed"]);
