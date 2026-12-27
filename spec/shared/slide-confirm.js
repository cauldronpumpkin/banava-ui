  // A slide that is hard to do by mistake: the whole way over, or nothing happens.
  const slideConfirmStyle = `
ui-slide-confirm{position:relative;display:block;box-sizing:border-box;height:66px;padding:6px;border-radius:33px;background:${look.slot};color:var(--ui-ink);font:${look.plain} calc(var(--ui-text)*1.0625)/54px var(--ui-font);text-align:center;touch-action:pan-y;container-type:inline-size;${STILL}}
ui-slide-confirm>[data-ui="fill"]{position:absolute;inset:6px auto 6px 6px;width:calc(54px + var(--_at,0)*(100% - 66px));border-radius:27px;background:var(--_tone,${look.pick});opacity:calc(var(--_at,0)*3)}
ui-slide-confirm>[data-ui="text"]{position:absolute;inset:6px 20px 6px 66px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:calc(1 - var(--_at,0)*2.2)}
ui-slide-confirm>[data-ui="ok"]{position:absolute;inset:6px 66px 6px 20px;color:var(--ui-bg);opacity:calc(var(--_at,0)*4 - 3)}
ui-slide-confirm>[data-ui="knob"]{${HIT};position:absolute;z-index:1;left:6px;top:6px;display:grid;place-items:center;width:54px;height:54px;cursor:grab;translate:calc(var(--_at,0)*(100cqw - 66px)) 0;touch-action:none}
${look.solid('ui-slide-confirm>[data-ui="knob"]')}
ui-slide-confirm>[data-ui="knob"]{border-radius:27px;background:var(--_tone,${look.pick});color:var(--ui-bg)}
ui-slide-confirm>[data-ui="knob"]::before{content:"";width:24px;height:24px;${SIGN}}
ui-slide-confirm[tone="danger"]{--_tone:${look.bad}}
ui-slide-confirm:not([data-hold])>*{transition:translate .42s ${look.ease},width .42s ${look.ease},opacity .3s,scale .3s}
ui-slide-confirm[done]>[data-ui="knob"]{cursor:auto}
@media (prefers-reduced-motion:reduce){ui-slide-confirm>*{transition:none!important}}`;

  class SharedSlideConfirm extends UI {
    static observedAttributes = ["label", "after", "done", "tone"];
    build() {
      this.fill = h("span", "fill"); this.text = h("span", "text", { "aria-hidden": "true" }); this.ok = h("span", "ok", { role: "status" }); this.knob = h("button", "knob", { icon: "right", role: "slider", "aria-valuemin": 0, "aria-valuemax": 100 });
      this.append(this.fill, this.text, this.ok, this.knob);
      drag(this.knob, { down: () => !this.done, slack: 2, move: (e, it) => { this.flag("data-hold", true); this.put(clamp(it.dx / (this.clientWidth - 66), 0, 1)); }, up: () => { this.flag("data-hold", false); if (this._at > .92) this.finish(); else this.put(0); } });
      this.knob.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" && !this.done) { e.preventDefault(); this.put(Math.min(1, this._at + .25)); if (this._at >= 1) this.finish(); } if (e.key === "ArrowLeft") this.put(0); });
      this.put(0);
    }
    put(at) { this._at = at; this.style.setProperty("--_at", at); this.knob.setAttribute("aria-valuenow", Math.round(at * 100)); }
    finish() { if (this.done) return; this.done = true; navigator.vibrate?.(18); this.tell("done"); }
    /** Slides back, for the next time. */
    reset() { this.done = false; }
    draw() { this.text.textContent = this.label; this.knob.setAttribute("aria-label", `${this.label}, slide to the end`); this.put(this.done ? 1 : 0); setIcon(this.knob, this.done ? "check" : "right", 2.2); this.ok.textContent = this.done ? this.after || "Done" : ""; }
  }
  reflect(SharedSlideConfirm, ["label", "after", "tone"], ["done"]);
