  // Hands to read, or with `set` to turn. Without a time it shows the present, for another place too.
  const clockFaceStyle = `
ui-clock-face{position:relative;display:inline-grid;justify-items:center;gap:8px;width:var(--ui-clock-size,220px);max-width:100%;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.25 var(--ui-font);font-variant-numeric:tabular-nums;text-align:center;${STILL}}
ui-clock-face>svg{display:block;width:100%;overflow:visible;font:400 19px var(--ui-font);text-anchor:middle}
ui-clock-face[set]>svg{touch-action:none;cursor:grab}
ui-clock-face [data-part="face"]{fill:var(--ui-surface);stroke:${look.line};stroke-width:1.5}
ui-clock-face [data-part="tick"]{stroke:${look.mid};stroke-width:1.6;stroke-linecap:round}
ui-clock-face [data-part="tick"][data-hour]{stroke:var(--ui-ink);stroke-width:2.4}
ui-clock-face text{fill:var(--ui-ink)}
ui-clock-face [data-part="hand"]{stroke:var(--ui-ink);stroke-linecap:round;transform-origin:100px 100px}
ui-clock-face [data-part="hand"][data-h]{stroke-width:7}
ui-clock-face [data-part="hand"][data-m]{stroke-width:4.5}
ui-clock-face [data-part="hand"][data-s]{stroke:${look.ac};stroke-width:2}
ui-clock-face[set] [data-part="hand"][data-on]{stroke:${look.ac}}
ui-clock-face [data-part="pin"]{fill:${look.ac}}
ui-clock-face>[data-ui="label"]{color:${look.quiet}}
ui-clock-face>[data-ui="label"]>b{display:block;color:var(--ui-ink);font-weight:${look.plain};font-size:19px}
ui-clock-face>[data-ui="label"][hidden]{display:none}`;

  class SharedClockFace extends UI {
    static observedAttributes = ["value", "label", "zone", "numbers", "set", "seconds"];
    build() {
      this.svg = art("face", "0 0 200 200"); this.labelText = h("div", "label"); this.append(this.svg, this.labelText);
      const angle = (e) => { const b = this.svg.getBoundingClientRect(); return (Math.atan2(e.clientX - b.left - b.width / 2, -(e.clientY - b.top - b.height / 2)) * 180 / Math.PI + 360) % 360; };
      const far = (a, b) => Math.abs((a - b + 540) % 360 - 180);
      drag(this.svg, { slack: 0,
        down: (e, it) => { if (!this.hasAttribute("set")) return false; const a = angle(e), [H, M] = this.time, b = this.svg.getBoundingClientRect(), r = Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) / b.width; it.hand = far(a, (H % 12 + M / 60) * 30) + (r > .3 ? 40 : 0) < far(a, M * 6) ? "h" : "m"; this.svg.querySelectorAll('[data-part="hand"]').forEach((x) => x.toggleAttribute("data-on", x.hasAttribute(`data-${it.hand}`))); it.was = this.value; },
        move: (e, it) => { const a = angle(e); let [H, M] = this.time; if (it.hand === "m") { const m = Math.round(a / 6) % 60; if (M > 44 && m < 16) H++; if (M < 16 && m > 44) H--; M = m; } else { const x = Math.round((a / 30 - M / 60 + 12) % 12) % 12; if (H % 12 === 11 && !x) H++; else if (H % 12 === 0 && x === 11) H--; else H = Math.floor(H / 12) * 12 + x; } H = (H + 24) % 24; this.value = `${String(H).padStart(2, "0")}:${String(M).padStart(2, "0")}`; },
        up: (e, it) => { this.svg.querySelectorAll("[data-on]").forEach((x) => x.removeAttribute("data-on")); if (it.was !== this.value) this.tell("change", { value: this.value }); } });
      this.addEventListener("keydown", (e) => { const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 60, PageDown: -60 }[e.key]; if (!by || !this.hasAttribute("set")) return; e.preventDefault(); const [H, M] = this.time, t = (H * 60 + M + by + 1440) % 1440; this.value = `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; this.tell("change", { value: this.value }); });
    }
    /** Hours, minutes, seconds shown. */
    get time() { const m = /^(\d{1,2}):(\d\d)/.exec(this.value); if (m) return [+m[1], +m[2], 0]; const now = new Date(); if (this.zone) { try { const p = new Intl.DateTimeFormat("en-GB", { timeZone: this.zone, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(now), g = (t) => +p.find((x) => x.type === t).value; return [g("hour"), g("minute"), g("second")]; } catch { console.error(`No place in time is called "${this.zone}"`); } } return [now.getHours(), now.getMinutes(), now.getSeconds()]; }
    face() {
      let out = '<circle data-part="face" cx="100" cy="100" r="97"/>';
      for (let i = 0; i < 60; i++) { const hour = i % 5 === 0; out += `<path data-part="tick" ${hour ? "data-hour" : ""} d="M100 ${hour ? 9 : 10}V${hour ? 17 : 14}" transform="rotate(${i * 6} 100 100)"/>`; }
      if (this.hasAttribute("numbers")) for (let i = 1; i < 13; i++) { const a = i * Math.PI / 6; out += `<text x="${(100 + 70 * Math.sin(a)).toFixed(1)}" y="${(106 - 70 * Math.cos(a)).toFixed(1)}">${i}</text>`; }
      return `${out}<path data-part="hand" data-h d="M100 100V56"/><path data-part="hand" data-m d="M100 100V30"/>${!this.value && this.hasAttribute("seconds") ? '<path data-part="hand" data-s d="M100 114V22"/>' : ""}<circle data-part="pin" cx="100" cy="100" r="5.500"/>`;
    }
    tick() {
      clearTimeout(this._next);
      const [H, M, S] = this.time, set = (k, a) => { const el = this.svg.querySelector(`[data-${k}]`); if (el) el.style.transform = `rotate(${a}deg)`; };
      set("h", (H % 12 + M / 60) * 30); set("m", (M + S / 60) * 6); set("s", S * 6);
      const words = new Date(2027, 0, 1, H, M).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }), show = this.label || this.hasAttribute("set");
      this.labelText.hidden = !show; if (show) this.labelText.replaceChildren(h("b", "", {}, words), this.label);
      this.setAttribute("aria-label", `${this.label ? `${this.label}, ` : ""}${words}`); if (this.hasAttribute("set")) { this.setAttribute("role", "slider"); this.setAttribute("aria-valuetext", words); this.setAttribute("aria-valuenow", H * 60 + M); this.tabIndex = 0; } else this.setAttribute("role", "img");
      if (!this.value && this.isConnected) this._next = setTimeout(() => this.tick(), 1000 - Date.now() % 1000 + 5);
    }
    draw(name) { if (name !== "value" || !this._drawn) { this.svg.innerHTML = this.face(); this._drawn = true; } this.tick(); }
    connectedCallback() { if (this._ready) this.tick(); else super.connectedCallback(); }
    disconnectedCallback() { clearTimeout(this._next); }
  }
  reflect(SharedClockFace, ["value", "label", "zone"], ["numbers", "set", "seconds"]);
