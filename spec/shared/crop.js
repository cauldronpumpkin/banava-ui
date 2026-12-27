  // Frames a picture: move it with a finger, zoom with two or the slider, turn it by quarters.
  const cropStyle = `
ui-crop{position:relative;display:grid;gap:14px;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);${STILL}}
ui-crop>img{display:none}
ui-crop>[data-ui="view"]{position:relative;overflow:hidden;height:var(--ui-crop-height,330px);border-radius:${look.round};background:${look.slot};touch-action:none;cursor:grab}
ui-crop [data-ui="view"]>img{position:absolute;left:50%;top:50%;max-width:none;pointer-events:none;transform-origin:50% 50%}
ui-crop [data-ui="frame"]{position:absolute;left:50%;top:50%;translate:-50% -50%;box-sizing:border-box;border-radius:6px;box-shadow:0 0 0 999px color-mix(in srgb,var(--ui-bg) 78%,transparent),0 0 0 2px var(--ui-ink);pointer-events:none}
ui-crop[round] [data-ui="frame"]{border-radius:50%}
ui-crop [data-ui="frame"]::before{content:"";position:absolute;inset:0;opacity:0;background:linear-gradient(90deg,transparent calc(33.3% - .5px),#fff9 0 calc(33.3% + .5px),transparent 0 calc(66.6% - .5px),#fff9 0 calc(66.6% + .5px),transparent 0),linear-gradient(transparent calc(33.3% - .5px),#fff9 0 calc(33.3% + .5px),transparent 0 calc(66.6% - .5px),#fff9 0 calc(66.6% + .5px),transparent 0);transition:opacity .2s}
ui-crop[data-hold]:not([round]) [data-ui="frame"]::before{opacity:1}
ui-crop [data-ui="bar"]{display:grid;grid-template-columns:minmax(0,1fr) 48px;gap:14px;align-items:center}
ui-crop [data-ui="zoom"]{all:unset;height:44px;box-sizing:border-box;cursor:pointer;background:linear-gradient(${look.ac} 0 0) 0 50%/calc(var(--_z)*(100% - 28px) + 14px) 6px no-repeat,linear-gradient(${look.mid} 0 0) 0 50%/100% 6px no-repeat;-webkit-mask:none;border-radius:3px}
ui-crop [data-ui="zoom"]::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;border-radius:50%;background:${look.pick};border:0}
ui-crop [data-ui="zoom"]:focus-visible{${look.focus};border-radius:10px}
ui-crop [data-ui="turn"]{${HIT};display:grid;place-items:center;width:48px;height:48px}
${look.knob('ui-crop [data-ui="turn"]')}
ui-crop [data-ui="turn"]::before{content:"";width:23px;height:23px;${SIGN}}`;

  class SharedCrop extends UI {
    static needs = "img";
    static observedAttributes = ["label", "ratio", "round"];
    get img() { return own(this).find((el) => el.localName === "img"); }
    build() {
      this.setAttribute("role", "group");
      this.shown = h("img", "", { alt: "", draggable: "false" });
      this.frame = h("div", "frame");
      this.view = h("div", "view", {}, this.shown, this.frame);
      this.zoom = h("input", "zoom", { type: "range", min: 0, max: 1, step: .001, "aria-label": "Zoom" });
      this.turn_ = h("button", "turn", { icon: "refresh", "aria-label": "Turn" });
      this.append(this.view, h("div", "bar", {}, this.zoom, this.turn_));
      this._at = { x: 0, y: 0, z: 0, turn: 0 };
      this.zoom.addEventListener("input", (e) => { e.stopPropagation(); this.put({ z: +this.zoom.value }); this.say(); });
      this.zoom.addEventListener("change", (e) => e.stopPropagation());
      this.turn_.addEventListener("click", () => this.turn());
      const on = new Map(); let last = null;
      const mid = () => { const a = [...on.values()], n = a.length; return { x: a.reduce((s, p) => s + p.x, 0) / n, y: a.reduce((s, p) => s + p.y, 0) / n, far: n > 1 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0 }; };
      this.view.addEventListener("pointerdown", (e) => { on.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.view.setPointerCapture?.(e.pointerId); last = mid(); this.flag("data-hold", true); });
      this.view.addEventListener("pointermove", (e) => { if (!on.has(e.pointerId)) return; on.set(e.pointerId, { x: e.clientX, y: e.clientY }); const now = mid(), a = this._at; this.put({ x: a.x + now.x - last.x, y: a.y + now.y - last.y, z: now.far && last.far ? clamp(a.z + Math.log2(now.far / last.far) / 2, 0, 1) : a.z }); last = now; });
      const up = (e) => { if (!on.delete(e.pointerId)) return; if (on.size) last = mid(); else { this.flag("data-hold", false); this.say(); } };
      this.view.addEventListener("pointerup", up); this.view.addEventListener("pointercancel", up);
      this.shown.addEventListener("load", () => this.put({}));
      new ResizeObserver(() => this.put({})).observe(this.view);
      watch(this);
    }
    say() { this.tell("change", {}); }
    turn() { const { x, y, turn } = this._at; this.put({ turn: turn + 1, x: -y, y: x }, true); this.say(); }
    /** The size of the frame and how much the picture is scaled. */
    sizes(at = this._at) {
      const W = this.view.clientWidth - 36, H = this.view.clientHeight - 36, [a, b] = (this.ratio || "1").split(/[/:]/).map(Number), k = this.round ? 1 : a / (b || 1) || 1, w = Math.min(W, H * k), v = w / k;
      const side = at.turn % 2, iw = this.shown.naturalWidth || 1, ih = this.shown.naturalHeight || 1, base = Math.max(w / (side ? ih : iw), v / (side ? iw : ih)), s = base * 4 ** at.z;
      return { w, v, s, pw: (side ? ih : iw) * s, ph: (side ? iw : ih) * s };
    }
    put(change, soft) {
      const at = Object.assign(this._at, change);
      if (!this.view.clientWidth || !this.shown.naturalWidth) return;
      const { w, v, s, pw, ph } = this.sizes(), mx = Math.max(0, (pw - w) / 2), my = Math.max(0, (ph - v) / 2);
      if (change.z !== undefined && this._s) { at.x *= s / this._s; at.y *= s / this._s; }
      this._s = s;
      at.x = clamp(at.x, -mx, mx); at.y = clamp(at.y, -my, my);
      Object.assign(this.frame.style, { width: `${w}px`, height: `${v}px` });
      const was = this.shown.style.transform, to = `translate(-50%,-50%) translate(${at.x}px,${at.y}px) rotate(${at.turn * 90}deg) scale(${s})`;
      this.shown.style.transform = to;
      if (soft && was) move(this.shown, [{ transform: was }, { transform: to }], 420);
      this.zoom.value = at.z; this.zoom.style.setProperty("--_z", at.z);
    }
    /** What is in the frame, as a picture address, `width` pixels wide. */
    picture(width = 800, type = "image/jpeg") {
      const { w, v, s } = this.sizes(), c = doc.createElement("canvas"), k = width / w, g = c.getContext("2d"), at = this._at;
      c.width = width; c.height = Math.round(v * k);
      g.translate(c.width / 2 + at.x * k, c.height / 2 + at.y * k); g.rotate(at.turn * Math.PI / 2); g.scale(s * k, s * k);
      g.drawImage(this.shown, -this.shown.naturalWidth / 2, -this.shown.naturalHeight / 2);
      return c.toDataURL(type, .9);
    }
    draw() {
      this.view.setAttribute("aria-label", this.label || "Picture to crop");
      const src = this.img?.currentSrc || this.img?.src;
      if (src && this._src !== src) { this._src = src; Object.assign(this._at, { x: 0, y: 0, z: 0, turn: 0 }); this.shown.src = src; }
      this.put({});
    }
  }
  reflect(SharedCrop, ["label", "ratio"], ["round"]);
