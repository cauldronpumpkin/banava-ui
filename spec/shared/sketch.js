  // A place to draw with a finger, or to sign. Lines are kept as points, so undo is exact and a turn of the phone loses nothing.
  const sketchStyle = `
ui-sketch{position:relative;display:grid;gap:12px;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);${STILL}}
ui-sketch>[data-ui="pad"]{position:relative;overflow:hidden;height:var(--ui-sketch-height,280px)}
${look.group('ui-sketch>[data-ui="pad"]')}
ui-sketch[signature]>[data-ui="pad"]{--ui-sketch-height:180px}
ui-sketch canvas{display:block;width:100%;height:100%;touch-action:none;cursor:crosshair}
ui-sketch [data-ui="line"]{display:none;position:absolute;left:20px;right:20px;bottom:44px;border-top:1.5px solid ${look.edge};pointer-events:none}
ui-sketch [data-ui="line"]::after{content:attr(data-text);position:absolute;top:8px;left:0;color:${look.quiet};font-size:15px}
ui-sketch[signature] [data-ui="line"]{display:block}
ui-sketch [data-ui="bar"]{display:flex;align-items:center;gap:4px}
ui-sketch [data-ui="bar"] button{${HIT};position:relative;flex:0 1 44px;min-width:36px;display:grid;place-items:center;height:44px}
ui-sketch [data-ui="ink"]::before{content:"";width:26px;height:26px;border-radius:50%;background:var(--_c);box-shadow:0 0 0 1px ${look.edge};transition:scale .3s ${look.ease}}
ui-sketch [data-ui="ink"][aria-checked="true"]::before{scale:.72}
ui-sketch [data-ui="ink"]::after{content:"";position:absolute;left:calc(50% - 16px);top:6px;width:32px;height:32px;box-sizing:border-box;border-radius:50%;border:2.5px solid transparent;transition:border-color .2s}
ui-sketch [data-ui="ink"][aria-checked="true"]::after{border-color:var(--ui-ink)}
ui-sketch [data-ui="ink"]:focus-visible{${look.focus};border-radius:22px}
ui-sketch [data-ui="room"]{flex:1}
${look.knob('ui-sketch [data-ui="tool"]')}
ui-sketch [data-ui="tool"]::before{content:"";width:21px;height:21px;${SIGN}}
ui-sketch [data-ui="tool"]:disabled{opacity:.42;pointer-events:none}
ui-sketch [data-ui="wide"]>i{display:block;width:var(--_w);height:var(--_w);border-radius:50%;background:currentColor}
${look.knob('ui-sketch [data-ui="wide"]')}
@media (prefers-reduced-motion:reduce){ui-sketch *,ui-sketch *::before{transition:none!important}}`;

  class SharedSketch extends UI {
    static observedAttributes = ["label", "signature", "colours"];
    build() {
      this.lines = []; this.gone = [];
      this._w = 1;
      this.canvas = h("canvas", "", { role: "img" });
      this.pad = h("div", "pad", {}, this.canvas, h("span", "line"));
      this.bar = h("div", "bar");
      this.append(this.pad, this.bar);
      const at = (e) => { const b = this.canvas.getBoundingClientRect(); return [+((e.clientX - b.left) / b.width).toFixed(4), +((e.clientY - b.top) / b.width).toFixed(4)]; };
      let id = null;
      this.canvas.addEventListener("pointerdown", (e) => { if (id !== null || e.button) return; id = e.pointerId; this.canvas.setPointerCapture?.(id); this.gone = []; this.lines.push({ c: this.signature ? "" : this._c, w: this.signature ? 2.6 : [3, 6, 12][this._w], p: [at(e)] }); this.paint(); });
      this.canvas.addEventListener("pointermove", (e) => { if (e.pointerId !== id) return; const line = this.lines.at(-1); for (const one of e.getCoalescedEvents?.() || [e]) line.p.push(at(one)); this.paint(); });
      const up = (e) => { if (e.pointerId !== id) return; id = null; this.keys(); this.tell("change", { empty: this.empty }); };
      this.canvas.addEventListener("pointerup", up); this.canvas.addEventListener("pointercancel", up);
      new ResizeObserver(() => this.paint()).observe(this.pad);
    }
    get empty() { return !this.lines.length; }
    undo() { const line = this.lines.pop(); if (line) this.gone.push(line); this.paint(); this.keys(); this.tell("change", { empty: this.empty }); }
    redo() { const line = this.gone.pop(); if (line) this.lines.push(line); this.paint(); this.keys(); this.tell("change", { empty: this.empty }); }
    clear() { this.lines = []; this.gone = []; this.paint(); this.keys(); this.tell("change", { empty: true }); }
    /** The drawing as a PNG address, dark lines on white; `clear` leaves the ground out. */
    picture({ width = 1200, clear = false } = {}) {
      const c = doc.createElement("canvas"), k = this.canvas.clientHeight / (this.canvas.clientWidth || 1);
      c.width = width; c.height = Math.round(width * k);
      const g = c.getContext("2d");
      if (!clear) { g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); }
      this.ink(g, width, "#111");
      return c.toDataURL("image/png");
    }
    ink(g, W, plain) {
      const k = W / (this.canvas.clientWidth || W);
      g.lineCap = g.lineJoin = "round";
      for (const { c, w, p } of this.lines) {
        g.strokeStyle = g.fillStyle = c && c !== "ink" ? c : plain; g.lineWidth = w * k;
        g.beginPath();
        if (p.length < 2) { g.arc(p[0][0] * W, p[0][1] * W, w * k / 2, 0, 7); g.fill(); continue; }
        g.moveTo(p[0][0] * W, p[0][1] * W);
        for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0] * W, p[i][1] * W, (p[i][0] + p[i + 1][0]) / 2 * W, (p[i][1] + p[i + 1][1]) / 2 * W);
        g.lineTo(p.at(-1)[0] * W, p.at(-1)[1] * W);
        g.stroke();
      }
    }
    paint() {
      const c = this.canvas, r = Math.min(3, devicePixelRatio || 1), w = c.clientWidth, H = c.clientHeight;
      if (!w) return;
      if (c.width !== Math.round(w * r) || c.height !== Math.round(H * r)) { c.width = Math.round(w * r); c.height = Math.round(H * r); }
      const g = c.getContext("2d");
      g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, H);
      this.ink(g, w, getComputedStyle(this).color);
    }
    keys() { for (const [el, off] of [[this.back, !this.lines.length], [this.fore, !this.gone.length], [this.bin, !this.lines.length]]) if (el) el.disabled = off; }
    draw() {
      const list = (this.colours || "ink,#2a5d8f,#a8452f,#3b7a57").split(",").map((c) => c.trim());
      this._c = list.includes(this._c) ? this._c : list[0];
      this.canvas.setAttribute("aria-label", this.label || (this.signature ? "Sign here" : "Drawing"));
      this.pad.lastChild.dataset.text = this.label || "Sign here";
      const tool = (icon, label, go) => { const el = h("button", "tool", { icon, "aria-label": label }); el.addEventListener("click", go); return el; };
      this.back = tool("undo", "Undo", () => this.undo()); this.fore = tool("undo", "Do again", () => this.redo()); this.bin = tool("trash", "Clear", () => this.clear());
      this.fore.style.transform = "scaleX(-1)";
      const inks = list.map((c) => { const el = h("button", "ink", { role: "radio", "aria-label": c === "ink" ? "Black" : c, "aria-checked": c === this._c }); el.style.setProperty("--_c", c === "ink" ? "var(--ui-ink)" : c); el.addEventListener("click", () => { this._c = c; inks.forEach((o) => o.setAttribute("aria-checked", o === el)); }); return el; });
      const wide = h("button", "wide", { "aria-label": "Line width" }, h("i")), size = () => wide.style.setProperty("--_w", `${[5, 9, 16][this._w]}px`);
      wide.addEventListener("click", () => { this._w = (this._w + 1) % 3; size(); });
      size();
      this.bar.replaceChildren(...(this.signature ? [] : [...inks, wide]), h("span", "room"), this.back, ...(this.signature ? [] : [this.fore]), this.bin);
      this.keys(); this.paint();
    }
  }
  reflect(SharedSketch, ["label", "colours"], ["signature"]);
