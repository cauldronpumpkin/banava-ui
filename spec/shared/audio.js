  // A player for sound. With `peaks` it shows the loudness as bars, otherwise a line. `mini` is the small bar that stays.
  const audioStyle = `
ui-audio{position:relative;display:grid;gap:14px;color:var(--ui-ink);font:${look.plain} var(--ui-text)/1.3 var(--ui-font);font-variant-numeric:tabular-nums;${STILL}}
ui-audio>audio{display:none}
ui-audio [data-ui="words"]{min-width:0;display:grid;gap:3px}
ui-audio [data-ui="words"]>*{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
ui-audio [data-ui="words"]>b{${look.title(21)}}
ui-audio [data-ui="words"]>small{color:${look.quiet};font-size:16px}
ui-audio [data-ui="words"]>small:empty{display:none}
ui-audio [data-ui="seek"]{${HIT};position:relative;display:block;height:52px;touch-action:pan-y}
ui-audio [data-ui="seek"]>svg{display:block;width:100%;height:100%;overflow:visible}
ui-audio [data-ui="seek"] path{fill:none;stroke-linecap:round;stroke:${look.mid};vector-effect:non-scaling-stroke}
ui-audio [data-ui="seek"] path+path{stroke:${look.ac};clip-path:inset(-6px calc(100% - var(--_part,0)*100%) -6px -6px)}
ui-audio [data-ui="seek"]>i{position:absolute;top:50%;left:calc(var(--_part,0)*100%);width:18px;height:18px;margin:-9px;border-radius:50%;background:${look.ac};box-shadow:0 0 0 3px ${look.page}}
ui-audio[data-bars] [data-ui="seek"]>i{display:none}
ui-audio [data-ui="seek"]:focus-visible{${look.focus};border-radius:10px}
ui-audio [data-ui="times"]{display:flex;justify-content:space-between;margin-top:-10px;color:${look.quiet};font-size:15px}
ui-audio [data-ui="keys"]{display:grid;grid-template-columns:56px 1fr 64px 1fr 56px;align-items:center;justify-items:center}
ui-audio button{${HIT};display:grid;place-items:center;width:50px;height:50px}
ui-audio button::before{content:"";width:25px;height:25px;${SIGN}}
ui-audio [data-ui="go"]{width:64px;height:64px}
${look.solid('ui-audio [data-ui="go"]')}
ui-audio [data-ui="go"]::before{width:30px;height:30px}
${look.bare('ui-audio [data-ui="skip"]')}
ui-audio [data-ui="skip"]::before{display:none}
ui-audio [data-ui="skip"]{position:relative;font-size:14px;font-weight:500}
ui-audio [data-ui="skip"]>svg{position:absolute;inset:7px;overflow:visible;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
ui-audio [data-ui="speed"]{width:56px;height:44px;font-size:16px}
ui-audio [data-ui="speed"]::before{display:none}
${look.knob('ui-audio [data-ui="speed"]')}
ui-audio[mini]{grid-template-columns:48px minmax(0,1fr) auto;align-items:center;gap:0 12px;min-height:64px;box-sizing:border-box;padding:8px 14px 12px 8px}
${look.group("ui-audio[mini]")}
ui-audio[mini]>[data-ui="keys"]{display:contents}
ui-audio[mini] :is([data-ui="skip"],[data-ui="speed"]){display:none}
ui-audio[mini] [data-ui="go"]{order:-1;width:48px;height:48px}
ui-audio[mini] [data-ui="go"]::before{width:23px;height:23px}
ui-audio[mini] [data-ui="words"]>b{font:${look.strong} 16px/1.25 var(--ui-font)}
ui-audio[mini] [data-ui="words"]>small{font-size:14px}
ui-audio[mini] [data-ui="times"]{margin:0;order:3}
ui-audio[mini] [data-ui="times"]>:first-child{display:none}
ui-audio[mini] [data-ui="seek"]{position:absolute;left:68px;right:16px;bottom:5px;height:4px;border-radius:2px;background:${look.slot};pointer-events:none}
ui-audio[mini] [data-ui="seek"]>svg,ui-audio[mini] [data-ui="seek"]>i{display:none}
ui-audio[mini] [data-ui="seek"]::after{content:"";position:absolute;inset:0;border-radius:2px;background:${look.ac};transform-origin:0 0;transform:scaleX(var(--_part,0))}
@media (prefers-reduced-motion:reduce){ui-audio *{transition:none!important}}`;

  class SharedAudio extends UI {
    static needs = "audio";
    static observedAttributes = ["label", "note", "peaks", "mini"];
    get audio() { return this.querySelector(":scope>audio"); }
    build() {
      this.setAttribute("role", "group");
      this.words = h("div", "words");
      this.seek = h("div", "seek", { role: "slider", tabindex: 0, "aria-label": "Place", "aria-valuemin": 0 });
      this.times = h("div", "times", {}, h("span"), h("span"));
      const turn = (by) => { const el = h("button", "skip", { "aria-label": by < 0 ? "Back 15 seconds" : "On 15 seconds" }, "15"); el.append(art("", "0 0 36 36", by < 0 ? '<path d="M11 7.2A13.5 13.5 0 1 0 18 4.5h-3M18.5 1l-4 3.5 4 3.5"/>' : '<path d="M25 7.2A13.5 13.5 0 1 1 18 4.5h3M17.500 1l4 3.500-4 3.500"/>')); el.addEventListener("click", () => this.go(this.audio.currentTime + by)); return el; };
      this.play_ = h("button", "go", { "aria-label": "Play" });
      this.speed = h("button", "speed", { "aria-label": "Speed 1" }, "1×");
      this.append(this.words, this.seek, this.times, h("div", "keys", {}, this.speed, turn(-15), this.play_, turn(15)));
      this.play_.addEventListener("click", () => { const a = this.audio; if (a.paused) a.play()?.catch?.(() => this.beat()); else a.pause(); });
      this.speed.addEventListener("click", () => { const all = [1, 1.25, 1.5, 2, .75], a = this.audio; a.playbackRate = all[(all.indexOf(a.playbackRate) + 1) % all.length]; });
      const to = (e) => { const box = this.seek.getBoundingClientRect(); this.go(clamp((e.clientX - box.left) / box.width, 0, 1) * this.long); };
      this.seek.addEventListener("click", to);
      drag(this.seek, { move: to });
      this.seek.addEventListener("keydown", (e) => { const by = { ArrowRight: 5, ArrowLeft: -5 }[e.key]; if (by) { e.preventDefault(); this.go(this.audio.currentTime + by); } });
      this.wire();
    }
    mended() { this.wire(); }
    wire() {
      const a = this.audio;
      if (!a || a === this._wired) return;
      this._wired = a;
      for (const what of ["play", "pause", "ended", "timeupdate", "durationchange", "ratechange", "seeked", "error"]) a.addEventListener(what, () => this.beat());
      a.addEventListener("ended", () => this.tell("done"));
      if (a.preload !== "auto") a.preload = "metadata";
    }
    get long() { const d = this.audio?.duration; return Number.isFinite(d) ? d : this.num("seconds", 0); }
    go(s) { const a = this.audio; a.currentTime = clamp(s, 0, this.long); this.beat(); }
    beat() {
      cancelAnimationFrame(this._next);
      const a = this.audio, long = this.long, now = a.currentTime, on = !a.paused && !a.ended;
      this.style.setProperty("--_part", long ? (now / long).toFixed(4) : 0);
      const [x, y] = this.times.children, left = this.mini ? clock(long - now) : `-${clock(long - now)}`;
      if (x.textContent !== clock(now)) x.textContent = clock(now);
      if (y.textContent !== left) y.textContent = left;
      this.seek.setAttribute("aria-valuemax", Math.round(long)); this.seek.setAttribute("aria-valuenow", Math.round(now)); this.seek.setAttribute("aria-valuetext", `${clock(now)} of ${clock(long)}`);
      if (on !== this._on) { this._on = on; setIcon(this.play_, on ? "pause" : "play", 2, true); this.play_.setAttribute("aria-label", on ? "Pause" : "Play"); this.flag("data-on", on); }
      const rate = `${a.playbackRate}×`;
      if (this.speed.textContent !== rate) { this.speed.textContent = rate; this.speed.setAttribute("aria-label", `Speed ${a.playbackRate}`); }
      if (on && this.isConnected) this._next = requestAnimationFrame(() => this.beat());
    }
    draw() {
      this.setAttribute("aria-label", this.label || "Player");
      this.words.replaceChildren(h("b", "", {}, this.label), h("small", "", {}, this.note));
      const all = (this.peaks || "").split(",").map(Number).filter(Number.isFinite), top = Math.max(...all, .01), n = all.length;
      this.flag("data-bars", n);
      const d = n ? all.map((v, i) => { const y = Math.max(1.5, v / top * 24); return `M${((i + .5) / n * 100).toFixed(2)} ${26 - y}V${26 + y}`; }).join("") : "M0 26H100";
      if (d !== this._d) { this._d = d; this.seek.replaceChildren(art("", "0 0 100 52", `<path d="${d}"/><path d="${d}"/>`), h("i")); this.seek.firstChild.setAttribute("preserveAspectRatio", "none"); this.seek.querySelectorAll("path").forEach((p) => p.setAttribute("stroke-width", n ? 3 : 6)); }
      this.beat();
    }
    disconnectedCallback() { cancelAnimationFrame(this._next); }
  }
  reflect(SharedAudio, ["label", "note", "peaks", "seconds"], ["mini"]);
