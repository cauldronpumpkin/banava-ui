  // Records the microphone, shows how loud it is, and plays the take before it is kept.
  const recorderStyle = `
ui-recorder{position:relative;display:grid;gap:16px;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);font-variant-numeric:tabular-nums;${STILL}}
ui-recorder [data-ui="top"]{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
ui-recorder [data-ui="time"]{${look.figure(44)}}
ui-recorder [data-ui="say"]{color:${look.quiet}}
ui-recorder[data-now="rec"] [data-ui="say"]::before{content:"";display:inline-block;width:10px;height:10px;margin-right:8px;border-radius:50%;background:${look.bad}}
ui-recorder [data-ui="wave"]{display:block;width:100%;height:72px}
ui-recorder [data-ui="keys"]{display:grid;grid-template-columns:minmax(0,1fr) 72px minmax(0,1fr);align-items:center;gap:14px}
ui-recorder button{${HIT};display:flex;align-items:center;justify-content:center;gap:9px;height:50px;padding:0 8px}
ui-recorder button::before{content:"";flex:none;width:22px;height:22px;${SIGN}}
${look.knob('ui-recorder [data-ui="keys"]>button')}
${look.solid('ui-recorder [data-ui="keys"]>[data-ui="go"]')}
ui-recorder [data-ui="keys"]>[data-ui="go"]{grid-column:2;grid-row:1;width:72px;height:72px;padding:0}
ui-recorder [data-ui="go"]::before{width:31px;height:31px}
ui-recorder [data-ui="keep"]{grid-column:3;grid-row:1}
ui-recorder button[hidden]{display:none}
@media (prefers-reduced-motion:reduce){ui-recorder *{transition:none!important}}`;

  class SharedRecorder extends UI {
    static observedAttributes = ["label", "max"];
    build() {
      this.setAttribute("role", "group");
      this.time = h("span", "time", { role: "timer" }, "0:00");
      this.say = h("span", "say", { "aria-live": "polite" });
      this.wave = h("canvas", "wave", { "aria-hidden": "true" });
      this.drop = h("button", "drop", { icon: "trash", hidden: true }, "Discard");
      this.main = h("button", "go", {});
      this.keep = h("button", "keep", { icon: "check", hidden: true }, "Keep");
      this.append(h("div", "top", {}, this.time, this.say), this.wave, h("div", "keys", {}, this.drop, this.main, this.keep));
      this.main.addEventListener("click", () => ({ rec: () => this.stop(), done: () => this.play(), play: () => this.sound.pause() }[this._now] || (() => this.start()))());
      this.drop.addEventListener("click", () => this.clear());
      this.keep.addEventListener("click", () => { this.tell("change", { blob: this._blob, seconds: this._long, peaks: this.peaks() }); this.clear(); });
      this.sound = new Audio();
      this.sound.addEventListener("ended", () => this.state("done"));
      this.sound.addEventListener("pause", () => this._now === "play" && this.state("done"));
      this._all = [];
      this.state("idle");
      new ResizeObserver(() => this.paint()).observe(this.wave);
    }
    state(now, words) {
      this._now = now;
      this.dataset.now = now;
      setIcon(this.main, { rec: "stop", done: "play", play: "pause" }[now] || "mic", 2, now !== "idle");
      this.main.setAttribute("aria-label", { rec: "Stop", done: "Play", play: "Pause" }[now] || "Record");
      this.drop.hidden = this.keep.hidden = !(now === "done" || now === "play");
      this.say.textContent = words || { rec: "Recording", done: "Your take", play: "Playing", ask: "Waiting for the microphone" }[now] || this.label || "Tap to record";
      this.beat();
    }
    async start() {
      this.state("ask");
      try { this.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { this.state("idle", e.name === "NotAllowedError" ? "The microphone is not allowed" : "No microphone found"); this.tell("error", { why: e.name }); return; }
      const kind = ["audio/webm;codecs=opus", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t)), parts = [];
      this.tape = new MediaRecorder(this.stream, kind ? { mimeType: kind } : {});
      this.tape.ondataavailable = (e) => parts.push(e.data);
      this.tape.onstop = () => { this._blob = new Blob(parts, { type: this.tape.mimeType }); this.sound.src = this._url = URL.createObjectURL(this._blob); this.state("done"); };
      this.ears = new AudioContext();
      this.ear = this.ears.createAnalyser();
      this.ear.fftSize = 1024;
      this.ears.createMediaStreamSource(this.stream).connect(this.ear);
      this._all = []; this._from = performance.now(); this._long = 0; this._last = 0;
      this.tape.start();
      this.state("rec");
    }
    stop() {
      if (this._now !== "rec") return;
      this._long = (performance.now() - this._from) / 1000;
      this.tape.stop();
      this.stream.getTracks().forEach((t) => t.stop());
      this.ears.close();
    }
    play() { this.sound.play()?.catch?.(() => {}); this.state("play"); }
    clear() { this.sound.pause(); if (this._url) URL.revokeObjectURL(this._url); this._url = this._blob = null; this._all = []; this._long = 0; this.state("idle"); }
    /** Loudness from 0 to 100, for ui-audio's `peaks`. */
    peaks(n = 48) { const all = this._all; return Array.from({ length: n }, (_, i) => Math.round(100 * Math.max(.02, ...all.slice(Math.floor(i * all.length / n), Math.max(Math.floor((i + 1) * all.length / n), Math.floor(i * all.length / n) + 1))))).join(","); }
    beat() {
      cancelAnimationFrame(this._next);
      const now = this._now, t = now === "rec" ? (performance.now() - this._from) / 1000 : now === "play" ? this.sound.currentTime : this._long || 0;
      if (now === "rec" && t - this._last > .06) {
        this._last = t;
        const d = new Uint8Array(this.ear.fftSize);
        this.ear.getByteTimeDomainData(d);
        this._all.push(Math.min(1, Math.sqrt(d.reduce((s, v) => s + (v - 128) ** 2, 0) / d.length) / 40));
        if (this.num("max", 0) && t >= this.num("max", 0)) { this.stop(); return; }
      }
      if (this.time.textContent !== clock(t)) this.time.textContent = clock(t);
      this.paint();
      if ((now === "rec" || now === "play") && this.isConnected) this._next = requestAnimationFrame(() => this.beat());
    }
    paint() {
      const c = this.wave, r = Math.min(3, devicePixelRatio || 1), w = c.clientWidth, H = c.clientHeight;
      if (!w) return;
      if (c.width !== Math.round(w * r)) { c.width = Math.round(w * r); c.height = Math.round(H * r); }
      const g = c.getContext("2d"), n = Math.floor(w / 7), live = this._now === "rec", all = live ? this._all.slice(-n) : this._all.length ? this.peaks(n).split(",").map((v) => v / 100) : [], css = (v) => { this.say.style.setProperty("outline-color", v); const x = getComputedStyle(this.say).outlineColor; this.say.style.removeProperty("outline-color"); return x; };
      if (!this._ink || this._mode !== getComputedStyle(this).color) { this._mode = getComputedStyle(this).color; this._ink = { on: css(look.ac), off: css(look.mid) }; }
      g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, H); g.lineWidth = 3; g.lineCap = "round";
      const part = this._now === "play" && this._long ? this.sound.currentTime / this._long : 1;
      for (let i = 0; i < n; i++) {
        const k = live ? i - (n - all.length) : i, v = all[k], tall = v === undefined ? 0 : Math.max(1, v * (H / 2 - 3));
        g.strokeStyle = v !== undefined && i / n < part ? this._ink.on : this._ink.off;
        g.beginPath(); g.moveTo(i * 7 + 3, H / 2 - tall); g.lineTo(i * 7 + 3, H / 2 + tall + .01); g.stroke();
      }
    }
    draw() { this.setAttribute("aria-label", this.label || "Voice recorder"); if (this._now === "idle") this.say.textContent = this.label || "Tap to record"; }
    disconnectedCallback() { cancelAnimationFrame(this._next); if (this._now === "rec") this.stop(); this.sound?.pause(); }
  }
  reflect(SharedRecorder, ["label", "max"]);
